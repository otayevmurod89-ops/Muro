// Garments and hands that read as real objects rather than print: hands with fingers, cloth that hangs away from the
// body (shirt hems, flared cuffs, coat tails, aprons, sashes), fabric shading (sheen) and folds.
// Units are studs; feet at y = 0, facing +Z, the left of the character = +X (see build.ts).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { taperTube } from "./beard";
import { ctex, rnd } from "./hair";

/** fabric: matte with a soft sheen at grazing angles, a woven bump and (optionally) a print */
const weaveCache = new Map<string, THREE.Texture>();
const weave = (fine: boolean) => {
  const k = fine ? "f" : "c"; let t = weaveCache.get(k);
  if (t) return t;
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!; g.fillStyle = "#808080"; g.fillRect(0, 0, S, S); const r = rnd(fine ? 41 : 43);
  const st = fine ? 2 : 3;
  for (let y = 0; y < S; y += st) for (let x = 0; x < S; x += st) { const on = (Math.floor(x / st) + Math.floor(y / st)) % 2; const v = 128 + (on ? 22 : -22) + (r() - 0.5) * 20; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, st, st); }
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); weaveCache.set(k, t); return t;
};
export const fabric = (color: string, o: { map?: THREE.Texture; fine?: boolean; rough?: number; side?: THREE.Side; tint?: string } = {}) => {
  const c = new THREE.Color(o.tint ?? color), hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl);
  return new THREE.MeshPhysicalMaterial({
    color: o.map ? "#ffffff" : color, map: o.map, roughness: o.rough ?? 0.88, metalness: 0,
    bumpMap: weave(o.fine ?? true), bumpScale: 0.6,
    sheen: 0.3, sheenRoughness: 0.8, sheenColor: new THREE.Color().setHSL(hsl.h, hsl.s * 0.8, Math.min(0.7, hsl.l * 1.15 + 0.05)),
    side: o.side ?? THREE.FrontSide,
  });
};
/** fabric with a faint grain print in the cloth colour (so large panels are not flat colour) */
const clothTex = (base: string, seed = 7) => ctex("cloth" + base + seed, 256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256); const r = rnd(seed);
  for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1); }
  for (let i = 0; i < 10; i++) { g.fillStyle = "rgba(40,25,10,0.05)"; g.beginPath(); g.arc(r() * 256, r() * 256, 10 + r() * 30, 0, Math.PI * 2); g.fill(); } // wear
});

const sh = <T extends THREE.Object3D>(m: T) => { m.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };

// ---------------------------------------------------------------- hands
/** a hand hanging from the wrist (origin), fingers pointing down (-Y), palm facing the body (-sx in X) */
export const buildHand = (skin: THREE.Material, sx: number, scale = 1.35) => {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.36, 0.52, 4, 0.11), skin);
  palm.position.y = -0.2; g.add(palm);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 20), skin); wrist.scale.set(0.95, 1, 1.25); wrist.position.y = -0.02; g.add(wrist);
  const len = [0.24, 0.28, 0.26, 0.2]; // index (front) to little finger (back)
  for (let i = 0; i < 4; i++) {
    const z = 0.18 - i * 0.12, f = new THREE.Group();
    f.position.set(0, -0.36, z);
    const prox = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, len[i] * 0.5, 4, 10), skin); prox.position.y = -len[i] * 0.25 - 0.03; f.add(prox);
    const dist = new THREE.Group(); dist.position.y = -len[i] * 0.5 - 0.04; dist.rotation.z = -sx * 0.45; // middle joint curls toward the palm
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.057, len[i] * 0.42, 4, 10), skin); tip.position.y = -len[i] * 0.21 - 0.02; dist.add(tip);
    f.add(dist); f.rotation.z = -sx * (0.18 + 0.05 * i); f.rotation.x = (i - 1.5) * 0.04; // a relaxed curl, spreading slightly
    g.add(f);
  }
  const th = new THREE.Group(); th.position.set(-sx * 0.04, -0.16, 0.25); th.rotation.set(0.55, 0, -sx * 0.5);
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.14, 4, 10), skin); t1.position.y = -0.1; th.add(t1);
  const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.1, 4, 10), skin); t2.position.set(0, -0.24, 0.02); t2.rotation.x = 0.3; th.add(t2);
  g.add(th);
  g.scale.setScalar(scale);
  return sh(g);
};

// ---------------------------------------------------------------- folds
/** displace a garment surface along its normals: soft wrinkles that gather where cloth bunches (waist, elbows) */
export const wrinkle = (geo: THREE.BufferGeometry, amp: number, seed: number, gather?: (y: number) => number) => {
  geo = geo.clone(); geo.computeVertexNormals();
  const p = geo.getAttribute("position"), n = geo.getAttribute("normal");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const gth = gather ? gather(y) : 1;
    const w = Math.sin(y * 9 + Math.sin(x * 3 + seed) * 1.7 + seed) * 0.6 + Math.sin(y * 5.3 - x * 2.1 + z * 1.3 + seed * 2) * 0.4;
    const d = amp * gth * w;
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  geo.computeVertexNormals();
  return geo;
};

// ---------------------------------------------------------------- hanging cloth
/** an open skirt-like tube of cloth: from radius r0 at the top (y = 0) to r1 at the hem (y = -h), with folds.
 *  `gapFront` leaves the front open (radians either side of +Z). Returns geometry in a unit ellipse (scale x/z after). */
export const drape = (r0: number, r1: number, h: number, folds: number, foldDepth: number, gapFront = 0, seed = 1, segA = 160, segY = 10) => {
  const a0 = gapFront, a1 = Math.PI * 2 - gapFront;
  const g = new THREE.CylinderGeometry(r0, r1, h, segA, segY, true, Math.PI / 2 + a0 - Math.PI / 2, a1 - a0);
  // CylinderGeometry theta starts at +Z when thetaStart = 0 (x = sin, z = cos); we start just past the gap
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i) - h / 2, a = Math.atan2(x, z), v = -y / h; // v: 0 top, 1 hem
    const fold = (0.35 + 0.65 * v) * foldDepth * (Math.abs(Math.sin(a * folds + seed)) * 0.75 + 0.25 * Math.sin(a * folds * 2.3 + seed * 3));
    const k = 1 + fold, hem = v > 0.98 ? 0.035 * Math.sin(a * 4 + seed) : 0;
    p.setXYZ(i, x * k, y - hem, z * k);
  }
  g.computeVertexNormals();
  return g;
};

// ---------------------------------------------------------------- hats
const hatFelt = (base: string) => ctex("felt" + base, 256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256); const r = rnd(61);
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * 256, r() * 256, 1, 1 + r() * 2); }
  for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(120,100,80,0.06)"; g.beginPath(); g.arc(r() * 256, r() * 256, 12 + r() * 28, 0, Math.PI * 2); g.fill(); } // dust
});
/** a pirate's tricorn: a felt crown with the brim turned up into three points, gold braid on the edge */
export const tricorn = (felt: string, trim: string) => {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ map: hatFelt(felt), roughness: 0.92, sheen: 0.5, sheenRoughness: 0.8, sheenColor: new THREE.Color("#8a8070"), side: THREE.DoubleSide });
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.66, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), m); crown.scale.set(1, 0.7, 1.02); crown.position.y = 0.92; g.add(crown);
  // brim: a ring whose outer edge rises between three points (front, back-left, back-right), points stay low
  const N = 180, M = 6, pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, t = j / M;
    const pts = Math.cos(3 * a); // +1 at the three points (a = 0 front, ±120°)
    const rOut = 1.22 + 0.16 * pts, r = 0.64 + (rOut - 0.64) * t;
    const up = t * t * 0.62 * (1 - pts) * 0.5 + t * 0.06;
    pos.push(Math.sin(a) * r, 0.9 + up - 0.02 * t, Math.cos(a) * r); uv.push(i / N * 4, t);
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals();
  g.add(new THREE.Mesh(bg, m));
  // gold braid along the brim's outer edge
  const edge: THREE.Vector3[] = []; for (let i = 0; i <= N; i += 2) { const k = (M) * (N + 1) + i; edge.push(new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); }
  const braid = new THREE.Mesh(taperTube(edge, [0.035, 0.035], 8, true, 240), new THREE.MeshStandardMaterial({ color: trim, roughness: 0.4, metalness: 0.55 }));
  g.add(braid);
  return sh(g);
};
/** a knotted bandana tied at the back, its two tails hanging down */
export const bandana = (cloth: string, dots = "#f2efe6") => {
  const g = new THREE.Group();
  const t = ctex("bandana" + cloth + dots, 256, 256, (c) => {
    c.fillStyle = cloth; c.fillRect(0, 0, 256, 256);
    c.fillStyle = dots; for (let y = 8; y < 256; y += 32) for (let x = (y / 32) % 2 ? 24 : 8; x < 256; x += 32) { c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill(); }
    const r = rnd(9); for (let i = 0; i < 500; i++) { c.fillStyle = "rgba(0,0,0,0.06)"; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1);
  const m = fabric("#ffffff", { map: t, side: THREE.DoubleSide, tint: cloth });
  const capG = wrinkle(new THREE.SphereGeometry(0.665, 48, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), 0.012, 3);
  const cap = new THREE.Mesh(capG, m); cap.scale.set(1, 0.82, 1.03); cap.position.y = 0.8; g.add(cap);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.06, 10, 48), m); band.rotation.x = Math.PI / 2 + 0.1; band.position.set(0, 0.84, -0.02); band.scale.set(1, 1.05, 1); g.add(band);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), m); knot.position.set(0, 0.82, -0.68); g.add(knot);
  for (const sx of [-1, 1]) {
    const pts = [new THREE.Vector3(0, 0.82, -0.7), new THREE.Vector3(sx * 0.08, 0.6, -0.76), new THREE.Vector3(sx * 0.14, 0.38, -0.72)];
    const tail = new THREE.Mesh(taperTube(pts, [0.07, 0.06, 0.035], 8, false, 20), m); tail.scale.set(1.6, 1, 0.45); tail.userData.tail = sx; g.add(tail);
  }
  return sh(g);
};
/** a navy sailor's flat-topped cap with a dark band */
export const sailorCap = (top: string, band: string) => {
  const g = new THREE.Group();
  const m = fabric(top, { fine: true }), b = fabric(band);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.64, 0.24, 48), m); crown.position.y = 1.0; g.add(crown);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.655, 0.655, 0.2, 48, 1, true), b); rim.position.y = 0.84; g.add(rim);
  const top2 = new THREE.Mesh(new THREE.SphereGeometry(0.72, 48, 8, 0, Math.PI * 2, 0, 0.3), m); top2.scale.set(1, 0.4, 1); top2.position.y = 1.04; g.add(top2);
  for (const sx of [-1, 1]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.015), b); rib.position.set(sx * 0.08, 0.66, -0.655); rib.rotation.z = sx * 0.12; g.add(rib); }
  return sh(g);
};
/** a black eye patch over the narrator's right eye (character's right = -X) with its strap round the head */
export const eyePatch = (side: 1 | -1 = -1) => {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: "#16120f", roughness: 0.55 });
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.32), m);
  p.rotation.x = Math.PI / 2; p.scale.set(1.15, 0.5, 1); p.position.set(side * 0.2, 0.68, 0.535); p.rotation.y = side * 0.38; g.add(p);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.615, 0.022, 8, 64), m); strap.rotation.set(Math.PI / 2, side * 0.38, 0); strap.position.y = 0.74; g.add(strap);
  return sh(g);
};

// ---------------------------------------------------------------- body garments
export type Coat = { color: string; trim: string; lining?: string };
/** long coat tails from the waist to the knees, open at the front, with turned-back gold-trimmed cuffs */
export const coatTails = (c: Coat) => {
  const geo = drape(1.08, 1.3, 1.5, 7, 0.05, 0.95, 2);
  const m = fabric("#ffffff", { map: clothTex(c.color, 13), side: THREE.DoubleSide, fine: false, tint: c.color });
  const tails = new THREE.Mesh(geo, m); tails.scale.set(0.98, 1, 0.66);
  const edgeM = new THREE.MeshStandardMaterial({ color: c.trim, roughness: 0.4, metalness: 0.5 });
  return { tails: sh(tails), edgeM };
};
/** a turned-back cuff at the end of a sleeve: a flared band (sleeve end at y = 0, wrist below) */
export const cuff = (color: string, trim?: string) => {
  const g = new THREE.Group();
  const geo = drape(0.5, 0.6, 0.36, 7, 0.03, 0, 5, 64, 3);
  const c = new THREE.Mesh(geo, fabric(color, { side: THREE.DoubleSide })); c.position.y = -0.18 + 0.12; c.scale.set(1, 1, 1); g.add(c);
  if (trim) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.03, 8, 48), new THREE.MeshStandardMaterial({ color: trim, roughness: 0.4, metalness: 0.5 })); t.rotation.x = Math.PI / 2; t.position.y = 0.06; g.add(t); }
  return sh(g);
};
/** the shirt hem: a short band of cloth hanging over the waistband, slightly flared, with soft folds */
export const shirtHem = (color: string, h = 0.32) => {
  const geo = drape(1.06, 1.12, h, 11, 0.025, 0, 4, 120, 4);
  const m = new THREE.Mesh(geo, fabric("#ffffff", { map: clothTex(color, 17), side: THREE.DoubleSide, tint: color }));
  m.scale.set(0.98, 1, 0.55);
  return sh(m);
};
/** a waist apron (cloth panel to the knees) with a bib, pocket and ties */
export const apron = (color: string, strap = "#3a2616") => {
  const g = new THREE.Group();
  const m = fabric("#ffffff", { map: clothTex(color, 23), side: THREE.DoubleSide, fine: false, tint: color });
  // skirt panel: part of a wide shallow cylinder in front of the hips, falling to just below the knee
  const skirt = new THREE.Mesh(drape(1.2, 1.34, 1.45, 6, 0.04, 0, 6, 60, 10), m);
  (skirt.geometry as THREE.CylinderGeometry).dispose();
  skirt.geometry = (() => { const gg = new THREE.CylinderGeometry(1.2, 1.34, 1.45, 60, 10, true, -0.85, 1.7); const p = gg.getAttribute("position");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i) - 0.725, a = Math.atan2(x, z), v = -y / 1.45, k = 1 + (0.2 + 0.8 * v) * 0.035 * Math.abs(Math.sin(a * 9 + 1)); p.setXYZ(i, x * k, y, z * k); }
    gg.computeVertexNormals(); return gg; })();
  skirt.scale.set(0.82, 1, 0.48); skirt.position.y = 2.12; g.add(skirt);
  // bib: follows the curve of the chest, stitched round the edge, with a patch pocket
  const bt = ctex("bib" + color, 256, 256, (c) => {
    c.fillStyle = color; c.fillRect(0, 0, 256, 256); const r = rnd(5);
    for (let i = 0; i < 600; i++) { c.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)"; c.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1); }
    c.strokeStyle = "rgba(255,235,200,0.55)"; c.lineWidth = 2; c.setLineDash([7, 5]); c.strokeRect(9, 9, 238, 238); // top-stitching
    c.strokeRect(58, 120, 140, 74); c.setLineDash([]); c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(58, 120, 140, 4); // pocket opening
  });
  const bg = new THREE.PlaneGeometry(1.12, 1.25, 14, 14), bp = bg.getAttribute("position");
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setZ(i, -0.12 * x * x); }
  const bib = new THREE.Mesh(wrinkle(bg, 0.01, 8), fabric("#ffffff", { map: bt, side: THREE.DoubleSide, tint: color })); bib.position.set(0, 2.8, 0.64); g.add(bib);
  const sm = new THREE.MeshStandardMaterial({ color: strap, roughness: 0.7 });
  const tie = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.045, 8, 64), sm); tie.rotation.x = Math.PI / 2; tie.scale.set(1.03, 0.58, 1); tie.position.y = 2.12; g.add(tie);
  for (const sx of [-1, 1]) { // neck straps: flat bands from the bib's top corners over the shoulders to the back of the neck
    const st = new THREE.Mesh(taperTube([new THREE.Vector3(sx * 0.5, 3.4, 0.6), new THREE.Vector3(sx * 0.46, 3.85, 0.52), new THREE.Vector3(sx * 0.42, 4.06, 0.2), new THREE.Vector3(sx * 0.36, 4.06, -0.2)], [0.06, 0.06], 8, false, 20), sm);
    g.add(st);
  }
  for (const sx of [-1, 1]) { const end = new THREE.Mesh(taperTube([new THREE.Vector3(sx * 0.1, 2.1, -0.57), new THREE.Vector3(sx * 0.16, 1.85, -0.6), new THREE.Vector3(sx * 0.2, 1.62, -0.58)], [0.04, 0.03], 6, false, 14), sm); end.userData.tail = sx; g.add(end); }
  return { group: sh(g), skirt };
};
/** a wide cloth sash round the waist, knotted at the left hip with two hanging ends */
export const sash = (color: string) => {
  const g = new THREE.Group();
  const m = fabric(color, { side: THREE.DoubleSide });
  const band = new THREE.Mesh(drape(1.09, 1.11, 0.34, 14, 0.02, 0, 9, 96, 3), m); band.scale.set(0.98, 1, 0.6); band.position.y = 2.22; g.add(band);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), m); knot.scale.set(1, 1.1, 0.7); knot.position.set(0.7, 2.06, 0.42); g.add(knot);
  const ends: THREE.Mesh[] = [];
  for (const [dx, len] of [[0, 0.75], [0.14, 0.6]] as const) {
    const pts = [new THREE.Vector3(0.7 + dx * 0.3, 2.02, 0.44), new THREE.Vector3(0.76 + dx, 2.02 - len * 0.5, 0.46), new THREE.Vector3(0.8 + dx, 2.02 - len, 0.42)];
    const e = new THREE.Mesh(taperTube(pts, [0.1, 0.12, 0.13], 8, false, 18), m); e.scale.set(1, 1, 0.35); ends.push(e); g.add(e);
  }
  return { group: sh(g), ends };
};
/** tall boot tops with a folded cuff over the shin (leg hangs from the hip; y is in hip space, 0 at the hip) */
export const bootTop = (color: string) => {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.54, 0.95, 32, 1, true), m); shaft.scale.set(1, 1, 1.02); shaft.position.y = -1.5; g.add(shaft);
  const fold = new THREE.Mesh(drape(0.6, 0.66, 0.26, 6, 0.03, 0, 2, 48, 2), m); fold.position.y = -0.94; g.add(fold);
  return sh(g);
};
