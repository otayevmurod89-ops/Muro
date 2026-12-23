import json,struct,numpy as np
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32,5120:np.int8,5122:np.int16}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,p):
        f=open(p,'rb').read(); l=struct.unpack('<I',f[12:16])[0]; s.j=json.loads(f[20:20+l]); s.b=f[20+l+8:]
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; n=NC[a['type']]; dt=np.dtype(CT[a['componentType']]); st=v.get('byteStride',0) or dt.itemsize*n; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        r=np.lib.stride_tricks.as_strided(np.frombuffer(s.b,np.uint8,offset=o)[:],(a['count'],dt.itemsize*n),(st,1)).copy().view(dt).reshape(a['count'],n)
        return r
