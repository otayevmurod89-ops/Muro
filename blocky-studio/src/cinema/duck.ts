// The hidden rubber duck: one in every film, small, never pointed at. Viewers are asked at the end where it was.
import * as THREE from "three";
import * as S from "./sets"; import { V } from "./human";
export const duck = (size = 0.13) => S.put("duck", size, 0, 0, 0, 0, "h", (m) => { m.material.roughness = 0.35; });
/** sets the duck down on whatever is at (x, z), as seen from above */
export const duckOn = (scene: THREE.Scene, x: number, z: number, yaw = 0, size = 0.13, from = 60) => { scene.updateMatrixWorld(true); const r = new THREE.Raycaster(V(x, from, z), V(0, -1, 0)), list: THREE.Object3D[] = []; scene.traverse((o: any) => { if (o.isMesh && !o.isSkinnedMesh && o.visible && !(o.material?.side === THREE.BackSide)) list.push(o); }); const h = r.intersectObjects(list, false)[0], d = duck(size); d.position.set(x, h ? h.point.y - size * 0.02 : 0, z); d.rotation.y = yaw * Math.PI / 180; scene.add(d); return d; };
