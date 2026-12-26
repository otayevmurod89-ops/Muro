"""write meshes to a GLB with smooth normals, box-mapped UVs (tile s metres) and vertex colours: glb([(name, verts, tris, colours, s), ...], out)"""
import numpy as np,json,struct
def glb(parts,out):
    bufs=[];views=[];acc=[];meshes=[];nodes=[];off=0
    def add(a,tg,ty,ct):
        nonlocal off; b=a.tobytes(); b+=b'\0'*(-len(b)%4); views.append(dict(buffer=0,byteOffset=off,byteLength=len(b),target=tg)); d=dict(bufferView=len(views)-1,componentType=ct,count=len(a) if ty!='SCALAR' else a.size,type=ty)
        if ty=='VEC3': d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        acc.append(d); bufs.append(b); off+=len(b); return len(acc)-1
    for nm,v,t,c,s in parts:
        NN=np.zeros_like(v); f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); [np.add.at(NN,t[:,k],f) for k in range(3)]; NN/=np.linalg.norm(NN,axis=1,keepdims=True)+1e-9
        fn=np.abs(NN[t].mean(1)); ax=np.where(fn[:,1]>0.75,1,np.where(fn[:,0]>fn[:,2],0,2)); V=v[t].reshape(-1,3); M=NN[t].reshape(-1,3); A=np.repeat(ax,3); uv=np.where((A==1)[:,None],V[:,[0,2]],np.where((A==0)[:,None],V[:,[2,1]],V[:,[0,1]]))/s; cc=c[t].reshape(-1,3)
        k,inv=np.unique(np.c_[V,uv].round(5),axis=0,return_index=True,return_inverse=True)[1:]; at=dict(POSITION=add(V[k].astype(np.float32),34962,'VEC3',5126),NORMAL=add(M[k].astype(np.float32),34962,'VEC3',5126),TEXCOORD_0=add(uv[k].astype(np.float32),34962,'VEC2',5126),COLOR_0=add(cc[k].astype(np.float32),34962,'VEC3',5126)); ii=add(inv.ravel().astype(np.uint32),34963,'SCALAR',5125)
        meshes.append(dict(name=nm,primitives=[dict(attributes=at,indices=ii,material=0)])); nodes.append(dict(mesh=len(meshes)-1,name=nm)); print(nm,len(t),len(k),v.min(0).round(2),v.max(0).round(2))
    j=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=list(range(len(nodes))))],nodes=nodes,meshes=meshes,accessors=acc,bufferViews=views,buffers=[dict(byteLength=off)],materials=[dict(name='limestone',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.9))])).encode(); j+=b' '*(-len(j)%4); B=b''.join(bufs)
    open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(B))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(B),b'BIN\0')+B)
