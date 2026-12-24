# narrate.py lines.json out.wav   lines: [[voice, text, speed, pause seconds], ...]
import json, os, sys, numpy as np, onnxruntime as ort, soundfile as sf
from kokoro_onnx.tokenizer import Tokenizer
args=[os.path.abspath(a) for a in sys.argv[1:]]; os.chdir(os.environ.get('TTS','/tmp/claude-0/s/609987261483/scratchpad/tts'))
SR=24000; S=ort.InferenceSession('model.onnx'); inp=[i.name for i in S.get_inputs()]; T=Tokenizer(); VO={}
def say(v,t,sp):
    if v not in VO: VO[v]=np.fromfile(v+'.bin',np.float32).reshape(-1,1,256)
    k=T.tokenize(T.phonemize(t,'en-gb' if v[0]=='b' else 'en-us')); a=S.run(None,{inp[0]:np.array([[0,*k,0]],np.int64),inp[1]:VO[v][len(k)].astype(np.float32),inp[2]:np.array([sp],np.float32)})[0].ravel()
    e=np.sqrt(np.convolve(a*a,np.ones(240)/240,'same')); q=np.nonzero(e>.008)[0]; a=a[max(0,q[0]-300):q[-1]+800].copy(); a[-300:]*=np.linspace(1,0,300); return a*(.13/np.sqrt((a[np.abs(a)>.02]**2).mean()))
def fft_eq(a,g): F=np.fft.rfft(a,len(a)+4096); f=np.fft.rfftfreq(len(a)+4096,1/SR); return np.fft.irfft(F*g(f))[:len(a)]
def phone(a): b=fft_eq(a,lambda f:(1/(1+(420/np.maximum(f,1))**6))*(1/(1+(f/3600)**8))*(1+1.2*np.exp(-((f-1900)/700)**2))); b=np.tanh(b*5)/3.6; return b*1.05
def shout(a): b=fft_eq(a,lambda f:1+.9*np.exp(-((f-2600)/1300)**2)); return np.tanh(b*3.2)/2.3
N='am_fenrir'; P='af_bella'; B='bm_fable'
L=json.load(open(args[0]))
A=[]
for v,t,sp,p in L:
    a=say(v,t,sp); a=phone(a) if v==P or (v=='bm_george' and 'PHONE' in os.environ) else shout(a) if v==B else a; A+=[a,np.zeros(int(SR*p))]
a=np.concatenate(A); a=fft_eq(a,lambda f:(1/(1+(75/np.maximum(f,1))**4))*(1+.35*np.exp(-((f-3800)/1800)**2)+.25*np.exp(-((f-160)/70)**2)))
env=np.sqrt(np.convolve(a*a,np.ones(480)/480,'same'))+1e-5; g=np.minimum(1,(.11/env)**.35); a=a*np.convolve(g,np.ones(480)/480,'same'); a*=.89/np.abs(a).max(); sf.write(args[1],a.astype(np.float32),SR); print(round(len(a)/SR,2),'s')
