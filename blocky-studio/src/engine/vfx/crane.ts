// A modern crawler crane with a lattice boom, built for the Egypt story. Pure function of the local frame.
//   crane { pos:[x,y,z], yaw, path [{f, pos:[x,z]}],
//           slew  [{f, v}]  degrees the upper works turn (0 = boom over the front of the tracks, +Z),
//           boom  [{f, v}]  boom angle above horizontal (degrees, default 55),
//           cable [{f, v}]  hanging cable length from the boom tip to the hook (studs, default 14),
//           swing [{f, v}]  hook pendulum amplitude (studs), the hook swinging across the boom,
//           tip   [{f, v}]  the whole crane tipping forward over its track front (degrees, 0..90),
//           load: "none" | "block" | "capstone"   what hangs on the hook,
//           fuel: true      the dashboard fuel light blinks red,
//           cough [f, ...]  frames the engine coughs out a puff of black smoke,
//           beacon: true    the orange roof beacon flashes }
//   About 16 studs long over the tracks; the cab (front left) is tall enough for an avatar standing at y = 3.4.
//   object.userData.hook (THREE.Vector3) holds the hook's world position after each update.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { vfx } from "./index";
import { taperTube } from "../avatar/beard";
import { rubbleMaterial } from "../tex/relief";

const d2r = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
type K = { f: number; v: number };
/** smooth keyed value: eased between keys, held before the first and after the last */
const keyed = (ks: K[] | undefined, f: number, def: number) => {
  if (!ks?.length) return def;
  const s = [...ks].sort((a, b) => a.f - b.f);
  if (f <= s[0].f) return s[0].v;
  for (let i = 1; i < s.length; i++) if (f < s[i].f) { const u = (f - s[i - 1].f) / (s[i].f - s[i - 1].f), e = u * u * (3 - 2 * u); return s[i - 1].v + (s[i].v - s[i - 1].v) * e; }
  return s[s.length - 1].v;
};
const shadeAll = <T extends THREE.Object3D>(o: T) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o;
};
const rbox = (w: number, h: number, d: number, r = 0.15, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
/** a cylinder strut from a to b */
const strut = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 6) => {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), seg, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
};

// ------------------------------------------------------------------ materials (built once)
const M = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!M.has(k)) M.set(k, f()); return M.get(k) as T; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return { c, g: c.getContext("2d")! }; };
const tex = (c: HTMLCanvasElement, rep: [number, number] = [1, 1], srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; };
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** worn industrial yellow: chipped edges, dust from below, streaks, fine orange peel; roughness varies with the grime */
const paint = (base: string, key: string, rep: [number, number] = [1, 1]) => once("paint" + key + base, () => {
  const S = 512, { c, g } = canvas(S, S), R = rnd(17 + key.length), col = new THREE.Color(base);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 3000; i++) { g.fillStyle = R() < 0.5 ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.05)"; g.fillRect(R() * S, R() * S, 2, 2); }
  for (let i = 0; i < 40; i++) { // soft grime patches
    const x = R() * S, y = R() * S, r = 20 + R() * 70, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(90,70,40,0.16)"); gr.addColorStop(1, "rgba(90,70,40,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 40; i++) { // streaks running down
    const x = R() * S, y = R() * S, l = 30 + R() * 140; const gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, "rgba(60,45,30,0.1)"); gr.addColorStop(1, "rgba(60,45,30,0)"); g.fillStyle = gr; g.fillRect(x, y, 1 + R() * 2, l);
  }
  for (let i = 0; i < 45; i++) { // chips showing dark primer / bare steel
    const x = R() * S, y = R() * S, r = 0.6 + R() * 1.8; g.fillStyle = R() < 0.6 ? "#3a3632" : "#8a8a88"; g.beginPath(); g.ellipse(x, y, r, r * (0.4 + R()), R() * 3, 0, Math.PI * 2); g.fill();
  }
  const dust = g.createLinearGradient(0, S * 0.65, 0, S); dust.addColorStop(0, "rgba(180,140,90,0)"); dust.addColorStop(1, "rgba(180,140,90,0.45)"); g.fillStyle = dust; g.fillRect(0, 0, S, S);
  const m = new THREE.MeshStandardMaterial({ map: tex(c, rep), roughness: 0.38, metalness: 0.1, color: "#ffffff" });
  void col; return m;
});
const steel = () => once("steel", () => new THREE.MeshStandardMaterial({ color: "#5a5c60", roughness: 0.45, metalness: 0.7 }));
const darkSteel = () => once("dsteel", () => new THREE.MeshStandardMaterial({ color: "#26282c", roughness: 0.6, metalness: 0.5 }));
const rubber = () => once("rubber", () => new THREE.MeshStandardMaterial({ color: "#1c1c1e", roughness: 0.85 }));
const glass = () => once("glass", () => new THREE.MeshStandardMaterial({ color: "#1e3040", roughness: 0.06, metalness: 0.6, transparent: true, opacity: 0.45, envMapIntensity: 1.5 }));
const cableM = () => once("cable", () => new THREE.MeshStandardMaterial({ color: "#2a2a2c", roughness: 0.5, metalness: 0.6 }));
/** track shoes: heavy steel plates with grousers, sand packed in between */
const trackTex = () => once("track", () => {
  const { c, g } = canvas(256, 64);
  for (let i = 0; i < 8; i++) {
    const x = i * 32; g.fillStyle = "#3a3734"; g.fillRect(x, 0, 32, 64);
    g.fillStyle = "#57524c"; g.fillRect(x + 2, 4, 26, 56); g.fillStyle = "#1a1816"; g.fillRect(x + 28, 0, 4, 64);
    g.fillStyle = "#6e665c"; g.fillRect(x + 12, 2, 6, 60);                             // grouser bar
    g.fillStyle = "rgba(190,150,100,0.5)"; g.fillRect(x + 20, 30 + (i % 3) * 8, 7, 14); // sand
  }
  return new THREE.MeshStandardMaterial({ map: tex(c, [10, 1]), roughness: 0.75, metalness: 0.4 });
});
/** black and yellow hazard chevrons on the counterweight */
const hazard = () => once("hazard", () => {
  const { c, g } = canvas(512, 128); g.fillStyle = "#f2b51c"; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#151515"; for (let x = -128; x < 640; x += 64) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 32, 128); g.lineTo(x + 160, 0); g.lineTo(x + 128, 0); g.fill(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(80,60,40,${Math.random() * 0.2})`; g.fillRect(Math.random() * 512, Math.random() * 128, 3, 3); }
  return new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.5, metalness: 0.2 });
});
/** the model plate painted on the boom and the counterweight */
const decal = () => once("decal", () => {
  const { c, g } = canvas(512, 128); g.clearRect(0, 0, 512, 128);
  g.fillStyle = "#151515"; g.font = "bold 92px Arial, Helvetica, sans-serif"; g.textBaseline = "middle"; g.fillText("CX-420", 18, 68);
  g.fillStyle = "#b8231c"; g.fillRect(400, 26, 90, 80); g.fillStyle = "#ffffff"; g.font = "bold 44px Arial"; g.fillText("50t", 410, 68);
  return new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: 0.45, metalness: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
});
/** dashboard: two dials, a screen, a row of warning lamps with the fuel pump symbol */
const dashTex = () => once("dash", () => {
  const { c, g } = canvas(512, 256); g.fillStyle = "#1e2024"; g.fillRect(0, 0, 512, 256);
  for (const [x, lab] of [[90, "RPM"], [250, "LOAD"]] as const) {
    g.fillStyle = "#0c0d0f"; g.beginPath(); g.arc(x, 110, 62, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#9aa4ae"; g.lineWidth = 4; g.stroke();
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.8 + 1.4 * i / 10); g.strokeStyle = i > 7 ? "#e04030" : "#e8eef2"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + Math.cos(a) * 46, 110 + Math.sin(a) * 46); g.lineTo(x + Math.cos(a) * 56, 110 + Math.sin(a) * 56); g.stroke(); }
    g.strokeStyle = "#ff7a20"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 110); const a = Math.PI * (x < 200 ? 1.3 : 1.9); g.lineTo(x + Math.cos(a) * 44, 110 + Math.sin(a) * 44); g.stroke();
    g.fillStyle = "#c8d0d8"; g.font = "bold 18px Arial"; g.fillText(lab, x - 20, 150);
  }
  g.fillStyle = "#103040"; g.fillRect(340, 50, 150, 110); g.fillStyle = "#58d0f0"; g.font = "bold 20px Arial"; g.fillText("BOOM 55°", 352, 84); g.fillText("HOOK 14m", 352, 112); g.fillText("WIND 2", 352, 140);
  for (let i = 0; i < 5; i++) { g.fillStyle = "#2a2c30"; g.fillRect(40 + i * 60, 196, 44, 40); }
  return tex(c);
});
/** the fuel lamp: a fuel-pump symbol that glows when lit */
const fuelTex = () => once("fuelT", () => {
  const { c, g } = canvas(128, 128); g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#fff";
  g.fillRect(30, 30, 44, 70); g.fillRect(24, 96, 56, 10); g.fillStyle = "#000"; g.fillRect(38, 40, 28, 20); g.fillStyle = "#fff";
  g.fillRect(74, 44, 18, 6); g.fillRect(88, 44, 6, 40); g.fillRect(82, 80, 12, 6);
  return tex(c);
});
const limestone = () => once("lime", () => rubbleMaterial({ seed: 31, size: 512, light: "#f4e4c0", dark: "#c8aa7c", mortar: "#cdb58c", grain: 0.55, variation: 1.1, courses: { rows: 2, width: [1.4, 2.4], rowVar: 0, joint: 0.06, round: 0.14, wobble: 0.05 }, repeat: [1, 1], strength: 2.6, cavity: 0.28, roughness: 0.9 }).material);
const goldM = () => once("gold", () => new THREE.MeshStandardMaterial({ color: "#f0c050", metalness: 0.85, roughness: 0.22, emissive: "#6a4a10", emissiveIntensity: 0.35 }));

// ------------------------------------------------------------------ parts
/** one crawler track: a rounded-end belt of shoes round drive sprocket, idler and rollers, on a side frame */
const crawler = (L: number, W: number, H: number) => {
  const grp = new THREE.Group(), r = H / 2;
  // the belt: a stadium outline extruded across the track width
  const sh = new THREE.Shape(); sh.moveTo(-L / 2 + r, -r); sh.lineTo(L / 2 - r, -r); sh.absarc(L / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(-L / 2 + r, r); sh.absarc(-L / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  const hole = new THREE.Path(); const ri = r - 0.32; hole.moveTo(-L / 2 + r, -ri); hole.lineTo(L / 2 - r, -ri); hole.absarc(L / 2 - r, 0, ri, -Math.PI / 2, Math.PI / 2, false); hole.lineTo(-L / 2 + r, ri); hole.absarc(-L / 2 + r, 0, ri, Math.PI / 2, Math.PI * 1.5, false); sh.holes.push(hole);
  const belt = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 20 });
  // UVs: u along the belt, so the shoe texture runs round it
  const p = belt.getAttribute("position"), uv = belt.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, (Math.atan2(y, x) / (Math.PI * 2) + 0.5) * 3 + x / L, p.getZ(i) / W); }
  belt.translate(0, 0, -W / 2); belt.rotateY(Math.PI / 2);
  grp.add(mesh(belt, trackTex()));
  // side frame inside the belt, sprocket, idler and bottom rollers
  const frame = paint("#2b2b2e", "frame");
  grp.add(mesh(rbox(W * 0.7, H - 0.9, L - H * 0.6, 0.2), frame));
  for (const z of [L / 2 - r, -L / 2 + r]) { // sprocket (with teeth) and idler wheels
    const wheel = new THREE.CylinderGeometry(ri - 0.05, ri - 0.05, W * 0.86, 24); wheel.rotateZ(Math.PI / 2);
    grp.add(mesh(wheel, darkSteel(), 0, 0, z));
    const hub = new THREE.CylinderGeometry(0.45, 0.45, W * 0.9, 12); hub.rotateZ(Math.PI / 2); grp.add(mesh(hub, steel(), 0, 0, z));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = rbox(W * 0.6, 0.3, 0.3, 0.06, 1); grp.add(mesh(b, darkSteel(), 0, Math.sin(a) * (ri - 0.1), z + Math.cos(a) * (ri - 0.1), a)); }
  }
  for (let i = 0; i < 6; i++) { const z = -L / 2 + r + 0.9 + i * ((L - 2 * r - 1.8) / 5); const g = new THREE.CylinderGeometry(0.42, 0.42, W * 0.6, 14); g.rotateZ(Math.PI / 2); grp.add(mesh(g, darkSteel(), 0, -r + 0.72, z)); }
  return grp;
};

/** the lattice boom along +Z: four chords tapering to the tip, laced with diagonals on every face */
const latticeBoom = (L: number, w0: number, w1: number) => {
  const gs: THREE.BufferGeometry[] = [], n = Math.round(L / 1.7);
  const corner = (t: number, sx: number, sy: number) => { const w = w0 + (w1 - w0) * Math.max(0, (t - 0.12) / 0.88) * 1; const wf = t < 0.08 ? w0 * (0.6 + 5 * t) : w; return new THREE.Vector3(sx * wf / 2, sy * wf / 2, t * L); };
  const C: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sy] of C) for (let i = 0; i < n; i++) gs.push(strut(corner(i / n, sx, sy), corner((i + 1) / n, sx, sy), 0.17, 8));
  for (let f = 0; f < 4; f++) {
    const [ax, ay] = C[f], [bx, by] = C[(f + 1) % 4];
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      gs.push(strut(i % 2 ? corner(t0, ax, ay) : corner(t0, bx, by), i % 2 ? corner(t1, bx, by) : corner(t1, ax, ay), 0.07, 5));
      if (i % 4 === 0) gs.push(strut(corner(t0, ax, ay), corner(t0, bx, by), 0.06, 5));
    }
  }
  return mergeGeometries(gs, false);
};

/** the hook block: a rounded yellow block with two sheave cheeks, a swivel and a forged hook with a safety latch */
const hookBlock = () => {
  const g = new THREE.Group(), y = paint("#f2b51c", "hook");
  g.add(mesh(rbox(1.5, 1.6, 0.9, 0.3), y, 0, -0.8, 0));
  for (const s of [-1, 1]) { const ch = new THREE.CylinderGeometry(0.62, 0.62, 0.12, 24); ch.rotateZ(Math.PI / 2); g.add(mesh(ch, darkSteel(), s * 0.78, -0.55, 0)); }
  g.add(mesh(new THREE.PlaneGeometry(1.3, 0.35), hazard(), 0, -1.35, 0.46));
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.5, 12), steel(), 0, -1.85, 0));
  const hk = taperTube([new THREE.Vector3(0, -2.05, 0), new THREE.Vector3(0, -2.7, 0), new THREE.Vector3(0.25, -3.25, 0), new THREE.Vector3(0.75, -3.3, 0), new THREE.Vector3(0.95, -2.9, 0), new THREE.Vector3(0.85, -2.55, 0)], [0.2, 0.22, 0.2, 0.16, 0.12, 0.1], 10, false, 30);
  g.add(mesh(hk, steel()));
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.6, 0.12), darkSteel(), 0.42, -2.35, 0, 0, 0, -0.9)); // safety latch
  return g;
};

vfx.add("crane", (p, seed) => {
  const container = new THREE.Group(), root = new THREE.Group(), tipper = new THREE.Group(), body = new THREE.Group();
  container.add(root); root.add(tipper); tipper.add(body);
  const S = p.scale ?? 1; root.scale.setScalar(S);
  const TL = 16, TW = 3, TH = 2.6, GAUGE = 9;               // tracks
  tipper.position.set(0, 0, TL / 2); body.position.set(0, 0, -TL / 2); // tipping pivots on the front of the tracks
  const yellow = paint("#f2b51c", "body"), grey = paint("#3a3c40", "grey");

  // undercarriage: two crawlers and the carbody between them
  for (const s of [-1, 1]) { const c = crawler(TL, TW, TH); c.position.set(s * GAUGE / 2, TH / 2, 0); body.add(c); }
  body.add(mesh(rbox(GAUGE - TW, 1.4, 5, 0.3), grey, 0, TH * 0.6, 0));
  body.add(mesh(new THREE.CylinderGeometry(3, 3, 0.6, 40), darkSteel(), 0, TH + 0.1, 0)); // slewing ring

  // upper works, turning on the ring
  const upper = new THREE.Group(); upper.position.y = TH + 0.4; body.add(upper);
  upper.add(mesh(rbox(8.4, 1.0, 13, 0.25), yellow, 0, 0.5, -1));                          // deck
  upper.add(mesh(rbox(4.6, 3.2, 7.2, 0.45), yellow, -1.8, 2.6, -2.6));                     // engine house
  for (let i = 0; i < 8; i++) upper.add(mesh(new THREE.BoxGeometry(0.06, 1.6, 0.5), darkSteel(), -4.13, 2.7, -5.4 + i * 0.72)); // louvres
  upper.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.4, 12), darkSteel(), -2.6, 5.2, -4.6)); // exhaust stack
  upper.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 12), darkSteel(), -2.6, 6.45, -4.6));
  // counterweight: stacked rounded slabs with hazard chevrons on the back
  for (let i = 0; i < 3; i++) upper.add(mesh(rbox(8.0, 1.2, 2.4, 0.35), yellow, 0, 1.6 + i * 1.25, -8.4));
  upper.add(mesh(new THREE.PlaneGeometry(7.4, 1.0), hazard(), 0, 1.6, -9.62, 0, Math.PI, 0));
  upper.add(mesh(new THREE.PlaneGeometry(5, 1.25), decal(), 0, 4.1, -9.62, 0, Math.PI, 0));
  // walkway rails along the deck
  for (const s of [-1, 1]) { upper.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 9, 6), steel(), s * 4.1, 2.0, -3.5, Math.PI / 2)); for (let i = 0; i < 4; i++) upper.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), steel(), s * 4.1, 1.5, -7.5 + i * 2.7)); }
  // A-frame gantry behind the boom foot, carrying the boom hoist
  for (const s of [-1, 1]) { upper.add(mesh(strut(new THREE.Vector3(s * 2.6, 1, -6.4), new THREE.Vector3(s * 1.2, 8.5, -4.2), 0.24, 8), yellow)); upper.add(mesh(strut(new THREE.Vector3(s * 2.6, 1, -1.4), new THREE.Vector3(s * 1.2, 8.5, -4.2), 0.2, 8), yellow)); }
  const sheaveG = new THREE.CylinderGeometry(0.55, 0.55, 2.8, 18); sheaveG.rotateZ(Math.PI / 2); upper.add(mesh(sheaveG, darkSteel(), 0, 8.6, -4.2));
  const gantryTop = new THREE.Object3D(); gantryTop.position.set(0, 8.6, -4.2); upper.add(gantryTop);

  // the cab: front left, rounded, big tinted windows, a door, wipers, a roof beacon, and inside a seat, levers and a dashboard
  const cab = new THREE.Group(); cab.position.set(2.15, 1.0, 3.0); upper.add(cab);
  const CW = 3.6, CH = 5.8, CD = 4.6;
  cab.add(mesh(rbox(CW, 0.4, CD, 0.15), grey, 0, 0.2, 0));                               // floor
  cab.add(mesh(rbox(CW, 0.4, CD, 0.18), yellow, 0, CH - 0.2, 0));                         // roof
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) cab.add(mesh(rbox(0.3, CH, 0.3, 0.12), yellow, x * (CW / 2 - 0.15), CH / 2, z * (CD / 2 - 0.15))); // pillars
  cab.add(mesh(rbox(CW - 0.3, CH * 0.45, 0.15, 0.06), yellow, 0, CH * 0.25, -CD / 2 + 0.08)); // back wall (lower)
  const gl = glass();
  cab.add(mesh(new THREE.PlaneGeometry(CW - 0.5, CH - 0.9), gl, 0, CH / 2 + 0.05, CD / 2 - 0.05));                  // windscreen
  for (const s of [-1, 1]) cab.add(mesh(new THREE.PlaneGeometry(CD - 0.5, CH - 2.2), gl, s * (CW / 2 - 0.05), CH * 0.6, 0, 0, s * Math.PI / 2)); // side windows
  for (const s of [-1, 1]) cab.add(mesh(rbox(0.12, 1.8, CD - 0.4, 0.05), yellow, s * (CW / 2 - 0.06), 1.1, 0)); // lower side panels
  cab.add(mesh(new THREE.PlaneGeometry(CW - 0.5, CH * 0.5), gl, 0, CH * 0.72, -CD / 2 + 0.05, 0, Math.PI, 0));
  cab.add(mesh(new THREE.BoxGeometry(0.06, 1.8, 0.06), rubber(), 0.4, CH * 0.45, CD / 2 + 0.02, 0, 0, 0.5)); // wiper
  // the door handle and grab rails up the side, steps below
  cab.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), steel(), CW / 2 + 0.15, 2.2, 1.4));
  for (let i = 0; i < 3; i++) cab.add(mesh(rbox(1.2, 0.12, 0.6, 0.04), darkSteel(), CW / 2 + 0.4, -1.4 + i * 0.7, 1.4));
  // inside: dashboard under the windscreen, a seat and two joysticks
  const dash = mesh(rbox(CW - 0.6, 1.2, 0.8, 0.12), [grey, grey, grey, grey, new THREE.MeshStandardMaterial({ map: dashTex(), roughness: 0.4 }), grey], 0, 1.4, CD / 2 - 0.6, -0.35); cab.add(dash);
  const fuelMat = new THREE.MeshStandardMaterial({ color: "#2a0a08", emissive: "#ff2a10", emissiveMap: fuelTex(), emissiveIntensity: 0, roughness: 0.3 });
  const fuelLamp = mesh(new THREE.PlaneGeometry(0.5, 0.5), fuelMat, -0.3, -0.3, 0.42); dash.add(fuelLamp); // in the row of warning lamps under the dials
  const seat = new THREE.Group(); seat.position.set(0, 0.4, -0.8); cab.add(seat);
  seat.add(mesh(rbox(1.6, 0.5, 1.4, 0.2), rubber(), 0, 0.9, 0)); seat.add(mesh(rbox(1.6, 2.0, 0.4, 0.2), rubber(), 0, 2.0, -0.6, -0.12));
  const sticks: THREE.Group[] = [];
  for (const s of [-1, 1]) { const st = new THREE.Group(); st.position.set(s * 1.25, 1.4, 0.1); st.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), darkSteel(), 0, 0.45, 0)); st.add(mesh(new THREE.SphereGeometry(0.17, 12, 10), rubber(), 0, 0.95, 0)); st.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: "#e03020", emissive: "#601008" }), 0, 1.1, 0.05)); seat.add(st); sticks.push(st); }
  const beaconM = new THREE.MeshStandardMaterial({ color: "#ff8a1a", emissive: "#ff6a00", emissiveIntensity: 0, transparent: true, opacity: 0.9, roughness: 0.2 });
  cab.add(mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.45, 16), beaconM, -0.9, CH + 0.22, -1.2));
  cab.add(mesh(new THREE.BoxGeometry(1.6, 0.3, 0.3), darkSteel(), 0.6, CH + 0.12, CD / 2 - 0.3));               // roof work lights
  for (const s of [0, 1]) cab.add(mesh(new THREE.CircleGeometry(0.11, 12), new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff6d0", emissiveIntensity: 0.6 }), 0.2 + s * 0.8, CH + 0.12, CD / 2 - 0.14));

  // the boom: its foot pins at the deck front, between the cab and the engine house
  const boomPivot = new THREE.Group(); boomPivot.position.set(-1.6, 2.4, 3.6); upper.add(boomPivot);
  const BL = p.boomLength ?? 46;
  boomPivot.add(mesh(latticeBoom(BL, 2.2, 1.2), yellow));
  boomPivot.add(mesh(new THREE.PlaneGeometry(5, 1.25), decal(), 1.16, 0, 4.5, 0, Math.PI / 2, 0));
  const head = new THREE.Group(); head.position.set(0, 0, BL); boomPivot.add(head);
  head.add(mesh(rbox(1.4, 1.4, 1.8, 0.3), yellow, 0, 0, 0.3));
  const tipSheave = new THREE.CylinderGeometry(0.75, 0.75, 0.7, 22); tipSheave.rotateZ(Math.PI / 2); head.add(mesh(tipSheave, darkSteel(), 0, -0.4, 1.2));
  head.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: "#ff2010", emissive: "#ff2010", emissiveIntensity: 2 }), 0, 0.85, 0.6)); // aviation light
  const boomTip = new THREE.Object3D(); boomTip.position.set(0, -1.1, 1.2); head.add(boomTip);
  const pendantAnchor = new THREE.Object3D(); pendantAnchor.position.set(0, 0.7, 0); head.add(pendantAnchor);

  // ropes and hook live in world space (they hang under gravity, whatever the crane does)
  const unit = new THREE.CylinderGeometry(1, 1, 1, 8); unit.translate(0, 0.5, 0);
  const rope = (r: number) => { const m = new THREE.Mesh(unit, cableM()); m.userData.r = r; container.add(m); return m; };
  const pendants = [rope(0.07), rope(0.07)], hoist = [rope(0.06), rope(0.06)];
  const hook = hookBlock(); container.add(hook);
  const loadG = new THREE.Group(); hook.add(loadG);
  if (p.load === "block") {
    loadG.add(mesh(new RoundedBoxGeometry(3.2, 1.8, 2.2, 2, 0.12), limestone(), 0, -5.2, 0));
    for (const s of [-1, 1]) loadG.add(mesh(strut(new THREE.Vector3(0.75, -3.25, 0), new THREE.Vector3(s * 1.4, -4.3, 0), 0.05, 5), cableM()));
  } else if (p.load === "capstone") {
    const cs = mesh(new THREE.ConeGeometry(1.9, 2.4, 4), goldM(), 0, -5.0, 0, 0, Math.PI / 4, 0); loadG.add(cs);
    for (const s of [-1, 1]) loadG.add(mesh(strut(new THREE.Vector3(0.75, -3.25, 0), new THREE.Vector3(s * 1.0, -4.2, 0), 0.05, 5), cableM()));
  }
  // engine smoke: dark puffs that swell and fade
  const puffMat = new THREE.MeshStandardMaterial({ color: "#1c1a18", roughness: 1, transparent: true, opacity: 0.8, depthWrite: false });
  const puffs = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), puffMat.clone()); m.visible = false; container.add(m); return m; });
  const exhaust = new THREE.Object3D(); exhaust.position.set(-2.6, 6.7, -4.6); upper.add(exhaust);

  shadeAll(container);
  for (const pf of puffs) pf.castShadow = false;
  const place = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
    const r = m.userData.r as number, d = b.clone().sub(a), l = d.length();
    m.position.copy(a); m.scale.set(r, Math.max(0.001, l), r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  const v = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
  container.userData.hook = new THREE.Vector3();

  const update = (f: number) => {
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    let x = pos[0], z = pos[2], head: number | null = null;
    const path = p.path as { f: number; pos: [number, number] }[] | undefined;
    if (path && path.length > 1) for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], u = b.f === a.f ? 1 : clamp01((f - a.f) / (b.f - a.f));
      x = a.pos[0] + (b.pos[0] - a.pos[0]) * u; z = a.pos[1] + (b.pos[1] - a.pos[1]) * u; head = Math.atan2(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1]); if (u < 1) break;
    }
    root.position.set(x, (pos[1] ?? 0) + keyed(p.height, f, 0), z); // height keys: dropping in from the sky
    root.rotation.y = p.yaw !== undefined ? p.yaw * d2r : head ?? 0;
    const tip = keyed(p.tip, f, 0);
    tipper.rotation.x = tip * d2r;                       // falls forward over the track front
    upper.rotation.y = keyed(p.slew, f, 0) * d2r;
    boomPivot.rotation.x = -keyed(p.boom, f, 55) * d2r;
    // the joysticks twitch with any motion
    const ds = keyed(p.slew, f, 0) - keyed(p.slew, f - 1, 0), db = keyed(p.boom, f, 55) - keyed(p.boom, f - 1, 55);
    sticks[0].rotation.set(Math.max(-0.5, Math.min(0.5, db * 0.3)), 0, 0); sticks[1].rotation.set(0, 0, Math.max(-0.5, Math.min(0.5, -ds * 0.3)));
    container.updateMatrixWorld(true);
    // ropes: pendants from the gantry to the boom head, the hoist rope from the tip sheave down to the hook
    const g0 = v(gantryTop), pa = v(pendantAnchor), side = new THREE.Vector3(0.5, 0, 0).applyQuaternion(upper.getWorldQuaternion(new THREE.Quaternion()));
    place(pendants[0], g0.clone().add(side), pa.clone().add(side)); place(pendants[1], g0.clone().sub(side), pa.clone().sub(side));
    const t = v(boomTip), len = keyed(p.cable, f, 14), amp = keyed(p.swing, f, 0);
    const across = new THREE.Vector3(1, 0, 0).applyQuaternion(upper.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
    const ang = amp / Math.max(4, len) * Math.sin(f * (2 * Math.PI) / (30 * Math.sqrt(Math.max(4, len) / 14)) + seed);
    const hk = t.clone().add(new THREE.Vector3(0, -len * Math.cos(ang), 0)).addScaledVector(across, len * Math.sin(ang));
    hk.y = Math.max(hk.y, 3.4 + (p.load === "block" || p.load === "capstone" ? 2.9 : 0)); // never through the ground
    hook.position.copy(hk); hook.rotation.set(0, root.rotation.y + upper.rotation.y, -ang);
    const sh = new THREE.Vector3(0.3, 0, 0).applyQuaternion(hook.quaternion);
    place(hoist[0], t.clone().add(sh), hk.clone().add(sh)); place(hoist[1], t.clone().sub(sh), hk.clone().sub(sh));
    (container.userData.hook as THREE.Vector3).copy(hk).add(new THREE.Vector3(0, -3.3, 0));
    // lights
    fuelMat.emissiveIntensity = p.fuel ? (Math.floor(f / 8) % 2 === 0 ? 3.2 : 0.15) : 0.05;
    beaconM.emissiveIntensity = p.beacon !== false ? 0.6 + 2.4 * Math.max(0, Math.sin(f * 0.5)) : 0;
    // coughs: each puts out a burst of puffs that rise, swell and fade over 36 frames
    const coughs = ((p.cough ?? []) as number[]).filter((c) => f >= c && f < c + 36);
    const ex = v(exhaust);
    puffs.forEach((m, i) => {
      const c = coughs[Math.floor(i / 5)];
      if (c === undefined) { m.visible = false; return; }
      const age = f - c - (i % 5) * 2; if (age < 0) { m.visible = false; return; }
      const u = age / 30; m.visible = u < 1;
      m.position.set(ex.x + Math.sin(i * 2.1) * u * 1.5, ex.y + u * 5 + (i % 5) * 0.3, ex.z + Math.cos(i * 1.7) * u * 1.5);
      m.scale.setScalar(0.4 + u * 1.6); (m.material as THREE.MeshStandardMaterial).opacity = 0.85 * (1 - u);
    });
  };
  update(0);
  return { object: container, update };
});
