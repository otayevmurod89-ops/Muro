import sys,glob,json; from PIL import Image,ImageDraw
d,o,W,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); info=json.load(open(d+'/info.json')); fs=sorted(glob.glob(d+'/f*.jpg')); sel=sys.argv[5].split(',') if len(sys.argv)>5 else None
if sel: fs=[f for f in fs if any(s['id'] in sel and s['start']<=int(f[-9:-4])<s['end'] for s in info)]
im=[Image.open(f) for f in fs]; H=int(W*im[0].height/im[0].width); S=Image.new('RGB',(cols*W,((len(im)+cols-1)//cols)*H)); D=ImageDraw.Draw(S)
for i,(f,m) in enumerate(zip(fs,im)): S.paste(m.resize((W,H)),((i%cols)*W,(i//cols)*H)); n=int(f[-9:-4]); D.text(((i%cols)*W+4,(i//cols)*H+3),f"{n} {[s['id'] for s in info if s['start']<=n<s['end']][0]}",fill='yellow')
S.save(o,quality=88)
