// the Instagram picture: the rubber duck that hides in every film, dressed for the wrong century
import * as THREE from "three";
import * as C from "./cast"; import { V } from "./human"; import { place, shoot, sun, face, type Shot, type Ctx } from "./kit"; import { duck } from "./duck"; import { helmet } from "./avatar_shots";
type K = { bg: string; ring: string; yaw: number; hs: number; hp: [number, number, number]; hr: number; look: [number, number]; man?: boolean };
const KS: K[] = [
  { bg: "#4a0a96", ring: "#6a12c8", yaw: 18, hs: 0.0245, hp: [0, 1.0, -0.03], hr: -0.7, look: [0.92, 24] },
  { bg: "#0b7f9c", ring: "#19b9d4", yaw: 18, hs: 0.0245, hp: [0, 1.0, -0.03], hr: -0.7, look: [0.92, 24] },
  { bg: "#c81446", ring: "#ff3d6e", yaw: 18, hs: 0.0245, hp: [0, 1.0, -0.03], hr: -0.7, look: [0.92, 24] }];
const one = (c: Ctx, k: K) => {
  const g = new THREE.Group(), d = duck(1); d.traverse((m: any) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set("#ffdc3c"); m.material.roughness = 0.22; } }); g.add(d); const h = new THREE.Group(); const he = helmet(); he.traverse((m: any) => { if (m.isMesh && m.material.name !== "browhair") m.material.color.setRGB(2, 1.75, 1.35); }); h.add(he); const dark = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshStandardMaterial({ color: "#1a0f08", roughness: 0.95 })); dark.scale.set(9, 11, 11); dark.position.set(0, -4, 0); h.add(dark); h.scale.setScalar(k.hs); h.position.set(...k.hp); h.rotation.x = k.hr; g.add(h); g.rotation.y = k.yaw * Math.PI / 180; c.scene.add(g);
  const flat = (col: string) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }), w = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), flat(k.bg)); w.position.set(0, 0.6, -6); const disc = new THREE.Mesh(new THREE.CircleGeometry(1.95, 128), flat(k.ring)); disc.position.set(0, k.look[0], -5.9); c.scene.add(w, disc);
  c.env("lobby", 0.45); sun(c, "#fff1dd", 3.0, [-0.5, 0.22, 1], 3, [0, 0.6, 0]); const r = new THREE.DirectionalLight("#ffffff", 1.6); r.position.set(2.4, 2.4, -1); const f = new THREE.DirectionalLight("#fff6ea", 0.9); f.position.set(1.4, 1, 3); c.scene.add(r, f); Object.assign(c.look, { exposure: 1.1, bloom: 0.05, sat: 1.15, contrast: 1.05, vignette: 0, ev: 0.4 });
  return () => shoot(c, 0, 0, [0, k.look[0] + 0.1, 6], [0, k.look[0] + 0.1, 6], [0, k.look[0], 0], [0, k.look[0], 0], k.look[1], k.look[1], 0); };
export const SHOTS: Shot[] = KS.map((k, i) => ({ id: "v" + i, cue: i, make: (c) => one(c, k) }));
