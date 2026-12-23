import json,gzip,glob
from multiprocessing import Pool
def one(f):
    out=[]
    for uid,m in json.load(gzip.open(f)).items():
        tags=' '.join(t.get('name','') for t in m.get('tags',[]))
        cats=' '.join(c.get('name','') for c in m.get('categories',[]))
        d=(m.get('description') or '')[:200].replace('\n',' ').replace('\t',' ')
        out.append('\t'.join(map(str,[m.get('likeCount',0),m.get('animationCount',0),m.get('faceCount',0),m.get('license'),uid,(m.get('name') or '').replace('\t',' ').replace('\n',' ')[:80],(m.get('user') or {}).get('username'),tags,cats,d])))
    return out
if __name__=='__main__':
    with Pool(4) as p, open('idx.tsv','w') as o:
        for r in p.imap(one,sorted(glob.glob('meta/*.json.gz'))): o.write('\n'.join(r)+'\n')
