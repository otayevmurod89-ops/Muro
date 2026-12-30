// the Instagram picture: the narrator himself, close, on one bright colour
import * as THREE from "three";
import * as C from "./cast"; import { face, place, shoot, sun, type Shot, type Ctx } from "./kit";
type K = { bg: string; yaw: number; head: [number, number, number]; f: any; lx: number };
const KS: K[] = [
  { bg: "#0540b4", yaw: 14, head: [7, -8, 4], f: { smile: 1.5, jaw: 0.32, browUp: 0.7, wide: 0.3 }, lx: 0.1 },
  { bg: "#0540b4", yaw: -16, head: [8, 10, -6], f: { smile: 1.4, browUp: 0.9, wide: 0.25 }, lx: -0.1 },
  { bg: "#0540b4", yaw: 10, head: [6, -6, 5], f: { smile: 1.1, jaw: 0.6, browUp: 1.2, wide: 0.7 }, lx: 0.05 }];
const one = (c: Ctx, k: K) => { const m = place(c, C.narrator(), 0, 0, k.yaw);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: k.bg, roughness: 0.85 })); w.position.set(0, 1.6, -2.4); c.scene.add(w);
  c.env("lobby", 0.55); sun(c, "#fff1dd", 3.0, [-0.55, 0.35, 1], 2, [0, 1.6, 0]); const r = new THREE.DirectionalLight("#bfe4ff", 2.6); r.position.set(2.2, 2.4, -1); const f = new THREE.DirectionalLight("#fff6ea", 1.0); f.position.set(1.4, 1.4, 3); c.scene.add(r, f); Object.assign(c.look, { exposure: 1.1, bloom: 0.05, sat: 1.15, contrast: 1.05, vignette: 0, ev: 0.4 });
  return () => { m.pose({ head: k.head, face: { ...face(0, 0, k.f), blink: 0, lookX: k.lx } }); shoot(c, 0, 0, [0, 1.7, 2.6], [0, 1.7, 2.6], [0, 1.655, 0], [0, 1.655, 0], 15.6, 15.6, 0); }; };
export const SHOTS: Shot[] = KS.map((k, i) => ({ id: "v" + i, cue: i, make: (c) => one(c, k) }));
