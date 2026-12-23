import sys,glob,json,numpy as np; from PIL import Image; from multiprocessing import Pool
def g(f): return np.asarray(Image.open(f).convert('RGB').resize((54,96)),float)
if __name__=='__main__':
    fs=sorted(glob.glob('out/pm/f*.jpg')); info=json.load(open('out/pm/info.json')); st={s['start'] for s in info}
    with Pool(4) as p: A=np.stack(p.map(g,fs,16))
    m=A.mean((1,2,3)); d=np.abs(np.diff(A,axis=0)).mean((1,2,3)); print('luma',m.min().round(),m.max().round(),'missing',[i for i,f in enumerate(fs) if int(f[-9:-4])!=i][:3])
    print('frozen',[i+1 for i,x in enumerate(d) if x<0.12]); print('jumps inside shots',[(i+1,round(x,1)) for i,x in enumerate(d) if i+1 not in st and x>14]); print('median change',np.median(d).round(2))
