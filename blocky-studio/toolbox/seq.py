import sys,json; from PIL import Image,ImageDraw
d,o,ids,n,W=sys.argv[1],sys.argv[2],sys.argv[3].split(','),int(sys.argv[4]),int(sys.argv[5]); info={s['id']:s for s in json.load(open(d+'/info.json'))}
S=None
for r,i in enumerate(ids):
    s=info[i]
    for k in range(n):
        f=round(s['start']+(s['end']-1-s['start'])*k/(n-1)); m=(Image.open(f'{d}/f{f:05d}.jpg') if __import__('os').path.exists(f'{d}/f{f:05d}.jpg') else Image.new('RGB',(432,768))); H=int(W*m.height/m.width)
        if S is None: S=Image.new('RGB',(W*n,H*len(ids)))
        S.paste(m.resize((W,H)),(k*W,r*H)); ImageDraw.Draw(S).text((k*W+3,r*H+2),f'{f} {i}',fill='yellow')
S.save(o,quality=87)
