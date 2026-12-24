import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, zoom
Q='/tmp/claude-0/s/609987261483/scratchpad/'
e=np.load(Q+'ves/dem.npy'); e=np.where(e<0,0,e); print('summit',np.unravel_index(e.argmax(),e.shape),e.max())
a=np.asarray(Image.open(Q+'ves/tci.png')).astype(np.float32)/255
# towns, roads and roofs of today: anything pale or red below 900 m gives way to the forest around it
lum=a.mean(2); town=((lum>.36)|((a[...,0]>a[...,1]*1.12)&(lum>.25)))&(e<930); w=1-np.clip(G(town.astype(np.float32),2.5)*3,0,1)
for s in (6,20,60):
    f=np.stack([G(a[...,i]*w,s)/np.maximum(G(w,s),1e-3) for i in range(3)],2); ok=np.clip(G(w,s)*4,0,1)[...,None]; base=f if s==6 else base*pk+f*(1-pk); pk=ok if s==6 else np.maximum(pk,ok)
rng=np.random.default_rng(1); n=G(rng.random(e.shape),1.2); n=(n-n.mean())/n.std(); b=a*w[...,None]+np.clip(base*(1+.16*n[...,None]),0,1)*(1-w[...,None])
low=np.clip((420-e)/220,0,1)[...,None]; fl=G(rng.random(e.shape),14); fl=(fl-fl.mean())/fl.std(); green=(np.array([.15,.19,.085])+np.array([.035,.022,.008])*fl[...,None])*(1+.2*n[...,None]); b=b*(1-low*.75)+green*low*.75
y=b.mean(2,keepdims=True); b=np.clip(y+(b-y)*1.15,0,1); b=np.clip(b*1.4,0,1)**.92
# bare rock near the top: grey-brown (the satellite's colour bands do not line up on steep rims)
hi=np.clip((e-880)/200,0,1)[...,None]; ly=G(b.mean(2),.8)[...,None]; rock=np.clip(ly*np.array([.98,.80,.66])*.86,0,1); bare=np.clip((b[...,0]-b[...,1]*.98)*9,0,1)[...,None]; m_=np.maximum(hi,bare*.75); b=b*(1-m_)+rock*m_
Image.fromarray((b*255).astype(np.uint8)).resize((2800,2800),Image.LANCZOS).save(Q+'ves/color.jpg',quality=95)
np.savez_compressed('/home/user/Muro/blocky-studio/public/cinema/terrain/vesuvius.npz',e=e[::2,::2].astype(np.float32),summit=np.array([687,724])/2,step=20.0); Image.fromarray((b*255).astype(np.uint8)).resize((2800,2800),Image.LANCZOS).save('/home/user/Muro/blocky-studio/public/cinema/terrain/vesuvius.jpg',quality=93); Image.fromarray((b*255).astype(np.uint8)).resize((800,800)).save(Q+'ves/c.png')
# skyline seen from each side, 3.4 km from the summit
iy,ix=np.unravel_index(e.argmax(),e.shape)
