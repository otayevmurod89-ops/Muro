// Swim-school things for "I opened a swim school for pirates".
//
//   rubberDuck  { pos, yaw, scale, bob, fly: { f0, to:[x,y,z], spin } }   a glossy yellow bath duck (floats when bob)
//   swimRing    { pos, scale, color, color2, bob, t0 }                    a striped inflatable ring (waist height of a swimmer)
//   armFloaty   { pos, scale, color }                                     one small inflatable arm band
//   poolEdge    { pos, width, depth }                                     white tiled pool coping with a chrome ladder
import * as THREE from "three";
import { vfx } from "./index";
import { studioEnv } from "./pirate";

const d2r = Math.PI / 180;
const put = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
};
const vinyl = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMap: studioEnv(), envMapIntensity: 0.9 });

/** a rubber duck about 1.4 long at scale 1 */
export const duck = () => {
  const g = new THREE.Group(), y = vinyl("#ffd21a"), o = vinyl("#ff8a12"), k = new THREE.MeshStandardMaterial({ color: "#111", roughness: 0.3 });
  const body = put(g, new THREE.SphereGeometry(0.6, 28, 20), y, 0, 0.45, 0); body.scale.set(1, 0.78, 1.3);
  const tail = put(g, new THREE.ConeGeometry(0.28, 0.5, 18), y, 0, 0.7, -0.75, -1.0);
  put(g, new THREE.SphereGeometry(0.4, 24, 18), y, 0, 1.15, 0.42);
  const beak = put(g, new THREE.SphereGeometry(0.2, 16, 12), o, 0, 1.08, 0.82); beak.scale.set(1.2, 0.45, 1.1);
  for (const s of [-1, 1]) put(g, new THREE.SphereGeometry(0.07, 10, 8), k, s * 0.2, 1.28, 0.72);
  void tail;
  return g;
};

vfx.add("rubberDuck", (p) => {
  const root = new THREE.Group(), d = duck(); root.add(d);
  const pos = (p.pos ?? [0, 0, 0]) as number[], S = p.scale ?? 1; root.scale.setScalar(S); root.rotation.y = (p.yaw ?? 0) * d2r;
  const fly = p.fly as { f0: number; to: number[]; spin?: number } | undefined;
  const update = (f: number) => {
    let x = pos[0], y = pos[1] ?? 0, z = pos[2];
    if (p.bob) { y += Math.sin(f * 0.12) * 0.08; d.rotation.z = Math.sin(f * 0.09) * 0.08; }
    if (fly && f >= fly.f0) {
      const t = Math.min(1, (f - fly.f0) / 18);
      x += (fly.to[0] - pos[0]) * t; z += (fly.to[2] - pos[2]) * t; y += (fly.to[1] - (pos[1] ?? 0)) * t + Math.sin(t * Math.PI) * 3;
      d.rotation.x = (f - fly.f0) * (fly.spin ?? 0.4);
    }
    root.position.set(x, y, z);
  };
  update(0);
  return { object: root, update };
});

/** red/white striped ring texture */
let RING: THREE.Texture | null = null;
const ringTex = (a: string, b: string) => {
  if (RING) return RING;
  const c = document.createElement("canvas"); c.width = 256; c.height = 16; const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 16); }
  RING = new THREE.CanvasTexture(c); RING.colorSpace = THREE.SRGBColorSpace; return RING;
};
vfx.add("swimRing", (p) => {
  const root = new THREE.Group(), pos = (p.pos ?? [0, 0, 0]) as number[];
  const m = new THREE.MeshPhysicalMaterial({ map: ringTex(p.color ?? "#ff5a1f", p.color2 ?? "#fff6ea"), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12, envMap: studioEnv(), envMapIntensity: 0.8 });
  const ring = put(root, new THREE.TorusGeometry(1.35, 0.42, 20, 48), m, 0, 0, 0, Math.PI / 2);
  root.scale.setScalar(p.scale ?? 1);
  const update = (f: number) => {
    const b = p.bob ? Math.sin(f * 0.11 + pos[0]) * 0.12 : 0;
    root.position.set(pos[0], (pos[1] ?? 0) + b, pos[2]); ring.rotation.y = Math.sin(f * 0.05 + pos[2]) * 0.08;
  };
  update(0);
  return { object: root, update };
});

vfx.add("armFloaty", (p) => {
  const root = new THREE.Group(), m = vinyl(p.color ?? "#ff7a1a");
  put(root, new THREE.TorusGeometry(0.42, 0.26, 16, 32), m, 0, 0, 0, Math.PI / 2);
  const pos = (p.pos ?? [0, 0, 0]) as number[]; root.position.set(pos[0], pos[1] ?? 0, pos[2]); root.scale.setScalar(p.scale ?? 1);
  return { object: root, update: () => {} };
});

vfx.add("poolEdge", (p) => {
  const root = new THREE.Group(), W = p.width ?? 16, D = p.depth ?? 10;
  const tile = new THREE.MeshStandardMaterial({ color: "#f4f6f8", roughness: 0.35 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#e4e8ee", metalness: 1, roughness: 0.15, envMap: studioEnv() });
  put(root, new THREE.BoxGeometry(W + 2, 0.5, 1.0), tile, 0, 0.25, D / 2 + 0.5);
  put(root, new THREE.BoxGeometry(W + 2, 0.5, 1.0), tile, 0, 0.25, -D / 2 - 0.5);
  put(root, new THREE.BoxGeometry(1.0, 0.5, D), tile, W / 2 + 0.5, 0.25, 0);
  put(root, new THREE.BoxGeometry(1.0, 0.5, D), tile, -W / 2 - 0.5, 0.25, 0);
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(W / 2 - 1.5 + s * 0.5, -2.5, D / 2 - 0.2), new THREE.Vector3(W / 2 - 1.5 + s * 0.5, 1.6, D / 2 - 0.1), new THREE.Vector3(W / 2 - 1.5 + s * 0.5, 2.0, D / 2 + 0.6), new THREE.Vector3(W / 2 - 1.5 + s * 0.5, 1.2, D / 2 + 1.0)]);
    put(root, new THREE.TubeGeometry(curve, 24, 0.09, 10), chrome);
  }
  // the water: a bright turquoise surface with moving ripples (normal-mapped), the pool floor tiles shading through
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!;
  g.fillStyle = "#808080"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const x = Math.random() * S, y = Math.random() * S, r = 6 + Math.random() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const bump = new THREE.CanvasTexture(c); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 2);
  const water = new THREE.MeshPhysicalMaterial({ color: "#3ec4e8", roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, bumpMap: bump, bumpScale: 1.2, envMap: studioEnv(), envMapIntensity: 0.9, emissive: "#0a5a80", emissiveIntensity: 0.35 });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(W, D), water); surf.rotation.x = -Math.PI / 2; surf.position.y = 0.12; surf.receiveShadow = true; root.add(surf);
  const pos = (p.pos ?? [0, 0, 0]) as number[]; root.position.set(pos[0], pos[1] ?? 0, pos[2]);
  return { object: root, update: (f) => { bump.offset.set(f * 0.0025, f * 0.0017); } };
});
