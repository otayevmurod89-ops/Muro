import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplify,prune,dedup,textureCompress,flatten,join} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);await MeshoptSimplifier.ready;
const jobs=JSON.parse(process.argv[2]);
await Promise.all(jobs.map(async([src,dst,ratio,err,tex,drop])=>{const d=await io.read(src);
 if(drop)for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(m){const mats=m.listPrimitives().map(p=>p.getMaterial()?.getName()||'');if(drop.some(x=>n.getName().includes(x)||mats.includes(x)))n.setMesh(null);}}
 await d.transform(prune(),dedup(),weld());if(ratio<1)await d.transform(simplify({simplifier:MeshoptSimplifier,ratio,error:err,lockBorder:false}));
 if(tex)await d.transform(textureCompress({encoder:sharp,resize:[tex,tex],targetFormat:'jpeg',quality:88,formats:/jpeg|webp|png/,slots:/^(?!.*baseColor).*$/}),textureCompress({encoder:sharp,resize:[tex,tex]}));
 await d.transform(prune());await io.write(dst,d);let t=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())t+=(p.getIndices()?.getCount()||0)/3;console.log(dst.split('/').pop(),'tris',t|0);}));
