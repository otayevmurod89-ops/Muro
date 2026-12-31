// Shared film toolkit: camera, hands, faces, light rigs, crowds. Every shot is a function of its own local time. Metres; characters face +Z.
import * as THREE from "three";
import * as C from "./cast"; import * as S from "./sets"; import { V, clamp01, smooth, inPalm, walk, type Human, type Pose, type Hand } from "./human"; import type { FaceSpec } from "./face"; import { makeScreen, cameraUI } from "./screens"; import type { Look } from "./post";
export type V3 = [number, number, number];
export type Ctx = { scene: THREE.Scene; cam: THREE.PerspectiveCamera; dur: number; env: (k: string, i?: number) => void; talk: (t: number) => number; word: (i: number) => number; H: number; look: Look };
export type Update = (t: number, u: number, f: number) => void | ((g: CanvasRenderingContext2D, w: number, h: number) => void);
export type Shot = { id: string; cue: number; /** height of the word caption, of 960 (682 when left out): lower it when a face is that low */ cap?: number; make: (c: Ctx) => Update };
export const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const io = (u: number) => u * u * (3 - 2 * u);
export const out = (u: number) => 1 - (1 - u) ** 3;
export const wob = (t: number, s: number) => Math.sin(t * 1.7 + s) * 0.6 + Math.sin(t * 2.9 + s * 2.3) * 0.4;
/** camera: moves the whole shot, with a breath of hand-held life and optional shake */
export const shoot = (c: Ctx, t: number, k: number, p0: V3, p1: V3, a0: V3, a1: V3, f0 = 40, f1 = f0, hand = 0.006, shake = 0) => {
  const p = mix(p0, p1, k), a = mix(a0, a1, k), d = Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
  c.cam.fov = f0 + (f1 - f0) * k; c.cam.position.set(p[0] + wob(t, 1) * hand * d * 0.5, p[1] + wob(t, 4) * hand * d * 0.5, p[2]);
  c.cam.lookAt(a[0] + wob(t * 1.3, 7) * hand * d + shake * Math.sin(t * 71) * d, a[1] + wob(t * 1.2, 9) * hand * d + shake * Math.sin(t * 83 + 1) * d, a[2]); c.cam.updateProjectionMatrix();
};
export const blink = (t: number, s = 0) => { let b = 0; for (const x of [0.55, 2.35, 4.4]) { const q = Math.abs(t + s - x); b = Math.max(b, 1 - smooth(0.03, 0.1, q)); } return b; };
export const face = (t: number, s: number, f: FaceSpec = {}): FaceSpec => ({ ...f, blink: Math.max(f.blink ?? 0, blink(t, s)), lookX: (f.lookX ?? 0) + 0.06 * Math.sign(Math.sin(t * 2.1 + s)), lookY: f.lookY ?? 0 });
export const alive = (t: number, s: number, p: Pose): Pose => ({ ...p, spine: mix(p.spine ?? [0, 0, 0], [Math.sin(t * 2.4 + s) * 1.4 + (p.spine?.[0] ?? 0), Math.sin(t * 0.9 + s) * 1.6 + (p.spine?.[1] ?? 0), p.spine?.[2] ?? 0], 1), head: [(p.head?.[0] ?? 0) + wob(t, s) * 1.6, (p.head?.[1] ?? 0) + wob(t * 0.8, s + 3) * 2.2, (p.head?.[2] ?? 0) + wob(t * 0.7, s + 5) * 1.2] });
export const lerpHand = (a: Hand, b: Hand, k: number): Hand => { const v = (x?: V3, y?: V3) => (x && y ? mix(x, y, k) : k < 0.5 ? x : y); return { at: mix(a.at, b.at, k), pole: v(a.pole, b.pole), fingers: v(a.fingers, b.fingers), palm: v(a.palm, b.palm), rot: v(a.rot, b.rot), curl: (a.curl ?? 0.35) + ((b.curl ?? 0.35) - (a.curl ?? 0.35)) * k, thumb: a.thumb ?? b.thumb, point: k > 0.35 ? b.point : a.point }; };
// hands
export const REST_L: Hand = { at: [0.28, 0.83, 0.06], curl: 0.4 }, REST_R: Hand = { at: [-0.28, 0.83, 0.06], curl: 0.4 };
/** reading the phone in the right hand, chest height */
export const READ = (y = 1.2, z = 0.34, x = -0.06): Hand => ({ at: [x - 0.05, y, z], fingers: [0.45, 0.85, 0.12], palm: [0.05, 0.42, -1], curl: 0.2, thumb: 0.9, pole: [-0.7, -0.8, -0.1] });
export const UP = (y = 1.98, z = 0.36): Hand => ({ at: [-0.24, y, z], fingers: [0.2, 1, -0.05], palm: [0.15, 0.1, -1], curl: 0.2, thumb: 0.9, pole: [-1, 0.1, 0.2] });
/** adds the phone to a hand; returns its screen and a small light it throws on the face */
export const hold = (h: Human, s: "L" | "R" = "R", glow = 1.5, lum = 0.5, along = 10.5, off = 2.3) => { const scr = makeScreen(), ph = C.phone(scr.texture, glow), g = inPalm(h.rig.d, s, ph, along, off, s === "R" ? -14 : 14); h.attach("hand" + s, g); const l = new THREE.PointLight("#bcd8ff", lum * 0.13, 1.6, 1.6); l.position.set(0, 0.05, 0.16); ph.add(l); return { ...scr, phone: ph, light: l }; };
export const place = (c: Ctx, h: Human, x: number, z: number, yaw: number, y = 0) => { h.object.position.set(x, y, z); h.object.rotation.y = yaw * Math.PI / 180; c.scene.add(h.object); return h; };
export const deg = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z) * 180 / Math.PI;

// ---------------------------------------------------------------- light
export const sun = (c: Ctx, col: string, I: number, dir: V3, ext: number, focus: V3 = [0, 0, 0], map = 2048) => { const l = new THREE.DirectionalLight(col, I); l.position.set(focus[0] + dir[0] * 60, focus[1] + dir[1] * 60, focus[2] + dir[2] * 60); l.target.position.set(...focus); l.castShadow = true; l.shadow.mapSize.set(map, map); const k = l.shadow.camera; k.left = k.bottom = -ext; k.right = k.top = ext; k.near = 1; k.far = 160; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 3; c.scene.add(l, l.target); return l; };
export const inSalon = (c: Ctx, key: V3 = [0.5, 0.75, 0.9], focus: V3 = [0, 1, -1]) => { const s = S.salon(); c.scene.add(s.group); c.env("lobby", 0.62); sun(c, "#fff1de", 2.8, key, 5.5, focus); const f = new THREE.DirectionalLight("#cfe0ff", 0.9); f.position.set(-5, 3, 2); c.scene.add(f); Object.assign(c.look, { exposure: 1.2, bloom: 0.16, sat: 1.14, contrast: 1.06, tint: [0.98, 1, 1.02], vignette: 0.24 }); return s; };
export const inField = (c: Ctx, o: any = {}, ext = 22, focus: V3 = [0, 0, 0]) => { const s = S.field(o); c.scene.add(s.group); c.scene.fog = new THREE.FogExp2("#c8dbe6", 0.0028); c.env("park", 0.85); sun(c, "#fff0d2", 4.1, [0.55, 0.72, 0.5], ext, focus); Object.assign(c.look, { exposure: 1.12, bloom: 0.16, sat: 1.14, contrast: 1.05, tint: [1.02, 1, 0.97], vignette: 0.22 }); return s; };
export const inWinter = (c: Ctx, o: { towers?: boolean; flakes?: number; wind?: V3; fog?: number; ext?: number; focus?: V3; seed?: number } = {}) => { const s = S.winter({ towers: o.towers, seed: o.seed }); c.scene.add(s.group); const col = "#8fa3ba"; c.scene.background = new THREE.Color(col); c.scene.fog = new THREE.FogExp2(col, o.fog ?? 0.015); c.env("park", 1.0); sun(c, "#fff4e6", 3.1, [0.42, 0.55, 0.9], o.ext ?? 9, o.focus ?? [0, 0, 0]); const r = new THREE.DirectionalLight("#9fc4ff", 1.5); r.position.set(-4, 3, -6); c.scene.add(r);
  const f1 = S.snowfall(o.flakes ?? 9000, o.wind ?? [-3.2, -1.7, 1.2], 0.045), f2 = S.snowfall(1100, o.wind ?? [-3.2, -1.7, 1.2], 0.03, 5, 8); c.scene.add(f1.object, f2.object); Object.assign(c.look, { exposure: 0.95, bloom: 0.1, sat: 1.16, contrast: 1.1, tint: [0.96, 1, 1.06], vignette: 0.3 }); return { ...s, tick: (t: number) => { f1.tick(t + 3, c.cam, c.H); f2.tick(t + 5, c.cam, c.H); } }; };
export const frosty = (h: Human, amt = 0.75) => { h.meshes.forEach((m) => { const k = (m.material as THREE.Material).name + (m.material as any).type; void k; if (m.geometry.userData.morphs) return; const q = (m.material as THREE.Material).clone(); S.snowy(q, amt, 0.62); m.material = q; }); const hat = (h as any).hat as THREE.Object3D | undefined; hat?.traverse((m: any) => { if (m.isMesh) m.material = S.snowy(m.material.clone(), amt, 0.55); }); return h; };
export const breath = (c: Ctx) => { const p = Array.from({ length: 5 }, () => { const s = S.puff(0.2, 0); c.scene.add(s); return s; }); return (t: number, at: THREE.Vector3, dir: THREE.Vector3, amt = 1) => p.forEach((s, i) => { const a = ((t * 0.9 + i / 5) % 1); s.position.copy(at).addScaledVector(dir, 0.05 + a * 0.2).add(V(-0.02 - a * 0.26, -0.03 - a * 0.05, 0)); s.scale.setScalar(0.05 + a * 0.2); s.material.opacity = 0.24 * (1 - a) * amt * smooth(0, 0.1, a); }); };
export const mouthOf = (h: Human) => { const m = h.rig.d.map, b = h.rig.d.bind[m.head]; return h.object.localToWorld(h.rig.point(m.head, b.clone().add(V(0, 2, 12)))); };
/** soldiers standing in ranks */
export const ranks = (c: Ctx, xs: number[], zs: number[], yaw: number, hgt: (x: number, z: number) => number, snow = 0, sway = 0.02) => { const at: [number, number, number][] = []; const r = S.rnd(21); for (const z of zs) for (const x of xs) at.push([x + (r() - 0.5) * 0.35, z + (r() - 0.5) * 0.4, r()]); const a = S.army(at.length, (i, t) => ({ x: at[i][0], z: at[i][1], y: hgt(at[i][0], at[i][1]), yaw: yaw * Math.PI / 180 + (at[i][2] - 0.5) * 0.25 + Math.sin(t * 1.3 + i) * sway, ph: 0.32 + at[i][2] * 0.08, s: 0.95 + at[i][2] * 0.1 }), snow); c.scene.add(a.object); return a; };
export const sol = (snow = 0) => { const h = C.soldier(); return snow ? frosty(h, snow) : h; };
export const STAND = (r = 0): Pose => ({ R: { at: [-0.2, 0.93, 0.13], rot: [-97, 0, 4], curl: 0.55, pole: [-0.5, -0.4, -0.9] }, L: { at: [0.26, 0.82, 0.05 + r * 0.05], curl: 0.4 } });

