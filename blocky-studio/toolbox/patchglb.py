import json,struct,sys,os
def patch(src,dst):
    f=open(src,'rb').read()
    if f[:4]!=b'glTF': return 'NOT GLB'
    l=struct.unpack('<I',f[12:16])[0]; j=json.loads(f[20:20+l]); rest=f[20+l:]
    sg=0
    for m in j.get('materials',[]):
        e=m.get('extensions',{})
        s=e.pop('KHR_materials_pbrSpecularGlossiness',None); e.pop('KHR_materials_unlit',None)
        if s:
            sg+=1; p={'metallicFactor':0.0,'roughnessFactor':max(0.35,1-s.get('glossinessFactor',0.5)*0.6)}
            if 'diffuseTexture' in s: p['baseColorTexture']=s['diffuseTexture']
            if 'diffuseFactor' in s: p['baseColorFactor']=s['diffuseFactor']
            m['pbrMetallicRoughness']=p
        if not e: m.pop('extensions',None)
    for k in ('extensionsUsed','extensionsRequired'):
        if k in j:
            j[k]=[x for x in j[k] if x not in('KHR_materials_pbrSpecularGlossiness','KHR_materials_unlit')]
            if not j[k]: del j[k]
    b=json.dumps(j,separators=(',',':')).encode(); b+=b' '*(-len(b)%4)
    out=struct.pack('<4sII',b'glTF',2,12+8+len(b)+len(rest))+struct.pack('<I4s',len(b),b'JSON')+b+rest
    open(dst,'wb').write(out)
    sk=[len(s['joints']) for s in j.get('skins',[])]
    return f"skins{sk} anims{[a.get('name') for a in j.get('animations',[])][:4]} mats{len(j.get('materials',[]))} imgs{len(j.get('images',[]))} sg{sg} morph{sum(1 for m in j.get('meshes',[]) for p in m['primitives'] if p.get('targets'))} {len(f)//1024}K"
if __name__=='__main__':
    d,o=sys.argv[1:3]; os.makedirs(o,exist_ok=True)
    for x in sorted(os.listdir(d)):
        if not os.path.exists(f'{o}/{x}'): print(x[:8],patch(f'{d}/{x}',f'{o}/{x}'))
