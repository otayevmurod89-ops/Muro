// SET — a Cretaceous jungle clearing, 66 million years ago.
//   A round clearing of mossy soil and leaf litter round the origin (actors stand here). Giant trees with buttress
//   roots, mossy bark, hanging vines and layered leaf canopies stand round its edge; tree ferns, cycads and dense
//   ferns fill the gaps; mossy boulders sit in the litter. Beyond, more trees fade into a green haze.
//   A smoking volcano stands far away on -Z (seen over the trees in wide shots).
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeRng } from "../tex/pocRng";
import { noiseCanvas, scatterStrokes } from "../tex/textures";
import { fieldFromCanvas, groundRelief, reliefMaterial } from "../tex/relief";
import { taperTube } from "../avatar/beard";
import { fitHeight, hasModel, instance, shadowAll } from "../assets";

export type JungleParams = {
  /** radius of the open clearing */
  clearing: number;
  /** number of big trees round the clearing */
  trees: number;
  /** fern clumps scattered outside the clearing */
  ferns: number;
  volcano: boolean;
  /** dim, warmer leaf light for the sunset end */
  evening?: boolean;
  /** circles [x, z, r] kept free of trees, tree ferns, ferns and boulders (where the dinosaurs stand) */
  keepOut?: [number, number, number][];
  /** dress the clearing with real textured plant models (jungle trees, ferns, banana plants, palms) */
  real?: boolean;
};
export const JUNGLE_DEFAULTS: JungleParams = { clearing: 26, trees: 16, ferns: 260, volcano: true };

const M = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!M.has(k)) M.set(k, f()); return M.get(k) as T; };
const shade = <T extends THREE.Mesh>(m: T, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m; };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ------------------------------------------------------------------ materials
/** bark: deep vertical fissures, green moss creeping up from below */
const barkMat = () => once("bark", () => {
  const S = 512, c = noiseCanvas({ size: S, seed: 401, dark: "#3e3226", light: "#7a6650", baseCells: 5, octaves: 5, contrast: 1.2, grain: 0.2 });
  const g = c.getContext("2d")!, R = makeRng(402);
  for (let i = 0; i < 260; i++) { // fissures running up the trunk
    const x = R() * S, w = 2 + R() * 5, y0 = R() * S, len = 60 + R() * 220;
    g.strokeStyle = `rgba(22,16,10,${0.5 + R() * 0.4})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y0);
    g.bezierCurveTo(x + (R() - 0.5) * 20, y0 + len * 0.33, x + (R() - 0.5) * 20, y0 + len * 0.66, x + (R() - 0.5) * 14, y0 + len); g.stroke();
  }
  for (let i = 0; i < 900; i++) { const x = R() * S, y = R() * S, r = 2 + R() * 9; g.fillStyle = `rgba(${70 + R() * 30},${100 + R() * 40},${40 + R() * 20},${0.25 + R() * 0.35})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  const m = reliefMaterial(c, fieldFromCanvas(c), { repeat: [2, 5], strength: 4.5, cavity: 0.45, roughness: 0.95 });
  return m;
});
/** forest floor: dark soil, moss and fallen leaves */
const floorMat = () => once("floor", () => {
  const S = 1024, c = noiseCanvas({ size: S, seed: 411, dark: "#2c2a18", light: "#5e6a30", baseCells: 6, octaves: 6, contrast: 1.25, grain: 0.25 });
  const R = makeRng(412), g = c.getContext("2d")!;
  for (let i = 0; i < 2600; i++) { // fallen leaves: small ovals in browns, olives and yellows
    const x = R() * S, y = R() * S, a = R() * Math.PI, l = 4 + R() * 9, hue = R();
    g.fillStyle = hue < 0.4 ? `rgba(${110 + R() * 60},${70 + R() * 40},${30 + R() * 20},0.8)` : hue < 0.8 ? `rgba(${70 + R() * 40},${90 + R() * 40},${30 + R() * 20},0.75)` : `rgba(${160 + R() * 40},${130 + R() * 40},${50},0.7)`;
    g.beginPath(); g.ellipse(x, y, l, l * 0.42, a, 0, Math.PI * 2); g.fill();
  }
  scatterStrokes(c, R, 500, "#1e1a10", [8, 26], [1, 2.5], [0.4, 0.8]); // twigs
  for (let i = 0; i < 160; i++) { const x = R() * S, y = R() * S, r = 10 + R() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(90,130,40,0.55)"); gr.addColorStop(1, "rgba(90,130,40,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  return groundRelief(c, 413, { repeat: [60, 60], strength: 3.2, roughness: 0.95, cells: 48 });
});
/** a cluster of broad tropical leaves (alpha-cut), several greens with pale midribs */
const leafMat = (kind: "broad" | "small", evening: boolean) => once(`leaf:${kind}:${evening}`, () => {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!, R = makeRng(kind === "broad" ? 421 : 431);
  const n = kind === "broad" ? 26 : 90;
  for (let i = 0; i < n; i++) {
    const x = S * (0.15 + R() * 0.7), y = S * (0.15 + R() * 0.7), a = R() * Math.PI * 2, L = kind === "broad" ? 70 + R() * 80 : 22 + R() * 26, W = L * (kind === "broad" ? 0.42 : 0.36);
    const col = new THREE.Color().setHSL(0.24 + R() * 0.09, 0.45 + R() * 0.25, (evening ? 0.16 : 0.2) + R() * 0.16);
    g.save(); g.translate(x, y); g.rotate(a);
    const grd = g.createLinearGradient(0, -W, 0, W); grd.addColorStop(0, "#" + col.clone().multiplyScalar(0.75).getHexString()); grd.addColorStop(0.5, "#" + col.clone().multiplyScalar(1.25).getHexString()); grd.addColorStop(1, "#" + col.clone().multiplyScalar(0.8).getHexString());
    g.fillStyle = grd; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.45, -W, L, 0); g.quadraticCurveTo(L * 0.45, W, 0, 0); g.fill();
    g.strokeStyle = "rgba(200,220,150,0.5)"; g.lineWidth = kind === "broad" ? 2 : 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.95, 0); g.stroke();
    if (kind === "broad") { g.strokeStyle = "rgba(200,220,150,0.25)"; g.lineWidth = 1; for (let k = 1; k < 7; k++) { const t = k / 7; g.beginPath(); g.moveTo(L * t, 0); g.lineTo(L * t + 10, -W * 0.7 * Math.sin(Math.PI * t)); g.moveTo(L * t, 0); g.lineTo(L * t + 10, W * 0.7 * Math.sin(Math.PI * t)); g.stroke(); } }
    g.restore();
  }
  const t = tex(c);
  return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0 });
});
/** a fern frond: a midrib with many leaflets (alpha-cut) */
const frondMat = (evening: boolean) => once("frond:" + evening, () => {
  const c = document.createElement("canvas"); c.width = 128; c.height = 512;
  const g = c.getContext("2d")!, R = makeRng(441);
  for (let y = 16; y < 504; y += 6) {
    const t = y / 512, len = 58 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 1.0)) + 4;
    for (const s of [-1, 1]) {
      const col = new THREE.Color().setHSL(0.25 + R() * 0.05, 0.55 + R() * 0.2, (evening ? 0.17 : 0.22) + R() * 0.13);
      g.fillStyle = "#" + col.getHexString(); g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * len * 0.55, y - 9, 64 + s * len, y - 14); g.quadraticCurveTo(64 + s * len * 0.5, y - 1, 64, y + 3); g.fill();
    }
  }
  g.strokeStyle = "#556a2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 512); g.stroke();
  return new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 });
});
/** one arching frond strip: rises, arcs out and droops; length 1 */
const frondGeo = () => once("frondGeo", () => {
  const N = 14, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = t, y = Math.sin(t * Math.PI * 0.62) * 0.42 - t * t * 0.32, w = 0.34 * (0.2 + 0.8 * Math.sin(Math.PI * Math.min(1, 0.1 + t)));
    for (const [s, u] of [[-1, 0], [0, 0.5], [1, 1]] as const) { pos.push(x, y + (s === 0 ? 0.03 : -0.05 * w), s * w * 0.5); uv.push(u, 1 - t); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
});
const mossRock = () => once("rock", () => {
  const c = noiseCanvas({ size: 512, seed: 451, dark: "#3e4232", light: "#7f8a5a", baseCells: 5, octaves: 6, contrast: 1.3, grain: 0.25 });
  return reliefMaterial(c, fieldFromCanvas(c), { repeat: [2, 2], strength: 4, cavity: 0.4, roughness: 0.92 });
});

// ------------------------------------------------------------------ plants
/** a fern clump: 9-14 fronds radiating from one point (instanced by the caller via merged geometry) */
const fernClump = (r: () => number, size: number) => {
  const geo: THREE.BufferGeometry[] = [], n = 9 + Math.floor(r() * 6), base = frondGeo();
  for (let i = 0; i < n; i++) {
    const g = base.clone(), m = new THREE.Matrix4(), s = size * (0.7 + r() * 0.5);
    m.makeRotationFromEuler(new THREE.Euler(0, (i / n) * Math.PI * 2 + r() * 0.4, (0.2 + r() * 0.7), "YZX"));
    m.premultiply(new THREE.Matrix4().makeScale(1, 1, 1)); g.applyMatrix4(new THREE.Matrix4().makeScale(s, s, s)); g.applyMatrix4(m);
    geo.push(g);
  }
  return geo;
};
const merge = (gs: THREE.BufferGeometry[]) => {
  // small local merge (avoids importing BufferGeometryUtils' strict attribute checks)
  let vCount = 0, iCount = 0; for (const g of gs) { vCount += g.getAttribute("position").count; iCount += g.getIndex()!.count; }
  const pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2), idx = new Uint32Array(iCount);
  let vo = 0, io = 0;
  for (const g of gs) {
    const p = g.getAttribute("position"), n = g.getAttribute("normal"), u = g.getAttribute("uv"), ix = g.getIndex()!;
    pos.set(p.array as Float32Array, vo * 3); nor.set(n.array as Float32Array, vo * 3); uv.set(u.array as Float32Array, vo * 2);
    for (let i = 0; i < ix.count; i++) idx[io + i] = ix.getX(i) + vo;
    vo += p.count; io += ix.count;
  }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); out.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
};
/** a canopy blob: many leaf cards facing every way inside an ellipsoid */
const canopyCards = (r: () => number, cx: number, cy: number, cz: number, rx: number, ry: number, n: number, card: number) => {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const u = r() * Math.PI * 2, v = Math.acos(2 * r() - 1), k = Math.pow(r(), 0.4);
    const g = new THREE.PlaneGeometry(card * (0.7 + r() * 0.6), card * (0.7 + r() * 0.6));
    g.rotateX(-Math.PI / 2 + (r() - 0.5) * 1.6); g.rotateY(r() * Math.PI * 2); g.rotateZ((r() - 0.5) * 0.8);
    g.translate(cx + Math.cos(u) * Math.sin(v) * rx * k, cy + Math.cos(v) * ry * k * 0.8, cz + Math.sin(u) * Math.sin(v) * rx * k);
    gs.push(g);
  }
  return gs;
};
/** a giant rainforest tree: buttressed, slightly leaning trunk, a few big limbs, layered canopy blobs and vines */
const bigTree = (x: number, z: number, h: number, seed: number, leaves: THREE.BufferGeometry[], small: THREE.BufferGeometry[], vines: THREE.BufferGeometry[]) => {
  const r = rng(seed), grp = new THREE.Group(), bark = barkMat();
  const lean = (r() - 0.5) * 0.12, dir = r() * Math.PI * 2, lx = Math.cos(dir) * lean * h, lz = Math.sin(dir) * lean * h;
  const R0 = h * 0.045 + 0.8;
  const pts = [V(0, -1, 0), V(lx * 0.1, h * 0.25, lz * 0.1), V(lx * 0.45, h * 0.55, lz * 0.45), V(lx * 0.8, h * 0.82, lz * 0.8), V(lx, h, lz)];
  grp.add(shade(new THREE.Mesh(taperTube(pts, [R0 * 1.25, R0, R0 * 0.82, R0 * 0.62, R0 * 0.4], 20, false, 28), bark)));
  // buttress roots: tall thin fins flaring from the trunk to the soil
  const nb = 4 + Math.floor(r() * 3);
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + r() * 0.5, d = R0 * (2.6 + r() * 1.6), hgt = R0 * (2.4 + r() * 1.8);
    const ca = Math.cos(a), sa = Math.sin(a);
    const fin = taperTube([V(ca * R0 * 0.6, hgt, sa * R0 * 0.6), V(ca * R0 * 1.4, hgt * 0.45, sa * R0 * 1.4), V(ca * d, 0.1, sa * d), V(ca * (d + 1.5), -0.6, sa * (d + 1.5))], [R0 * 0.38, R0 * 0.34, R0 * 0.22, 0.1], 10, false, 14);
    const m = shade(new THREE.Mesh(fin, bark)); m.scale.set(1, 1, 1); grp.add(m);
  }
  // limbs and canopy blobs at their ends
  const nl = 3 + Math.floor(r() * 3);
  for (let i = 0; i < nl; i++) {
    const a = r() * Math.PI * 2, y0 = h * (0.6 + r() * 0.3), L = h * (0.22 + r() * 0.18), up = 0.4 + r() * 0.5;
    const s = V(lx * (y0 / h), y0, lz * (y0 / h)), e = s.clone().add(V(Math.cos(a) * L, L * up, Math.sin(a) * L));
    const mid = s.clone().lerp(e, 0.5).add(V(0, L * 0.15, 0));
    grp.add(shade(new THREE.Mesh(taperTube([s, mid, e], [R0 * 0.45, R0 * 0.3, R0 * 0.15], 10, false, 12), bark)));
    const br = h * (0.13 + r() * 0.07);
    leaves.push(...canopyCards(r, x + e.x, e.y + br * 0.2, z + e.z, br * 1.2, br * 0.6, 40, br * 0.55));
    small.push(...canopyCards(r, x + e.x, e.y, z + e.z, br * 1.35, br * 0.7, 26, br * 0.4));
    for (let k = 0; k < 3; k++) { // vines hanging from the limb
      const vp = s.clone().lerp(e, 0.4 + r() * 0.6), vl = h * (0.25 + r() * 0.45);
      const vg = taperTube([V(vp.x, vp.y, vp.z), V(vp.x + (r() - 0.5) * 1.5, vp.y - vl * 0.5, vp.z + (r() - 0.5) * 1.5), V(vp.x + (r() - 0.5) * 2, vp.y - vl, vp.z + (r() - 0.5) * 2)], [0.12, 0.1, 0.08], 6, false, 10);
      vg.translate(x, 0, z); vines.push(vg);
    }
  }
  const crown = h * 0.2;
  leaves.push(...canopyCards(r, x + lx, h + crown * 0.15, z + lz, crown * 1.3, crown * 0.7, 60, crown * 0.6));
  small.push(...canopyCards(r, x + lx, h, z + lz, crown * 1.5, crown * 0.8, 40, crown * 0.42));
  // epiphyte ferns on the limbs
  grp.position.set(x, 0, z);
  return grp;
};
const treeFern = (x: number, z: number, h: number, seed: number, fronds: THREE.BufferGeometry[]) => {
  const r = rng(seed), grp = new THREE.Group();
  const pts = [V(0, 0, 0), V((r() - 0.5) * 0.8, h * 0.5, (r() - 0.5) * 0.8), V((r() - 0.5) * 1.4, h, (r() - 0.5) * 1.4)];
  grp.add(shade(new THREE.Mesh(taperTube(pts, [0.75, 0.55, 0.5], 12, false, 12), barkMat())));
  for (const g of fernClump(r, 5.5 + r() * 2)) { g.translate(x + pts[2].x, h, z + pts[2].z); fronds.push(g); }
  grp.position.set(x, 0, z);
  return grp;
};

export const buildJungle = (scene: THREE.Scene, p: JungleParams, seed: number) => {
  const r = rng(seed + 77), ev = !!p.evening;
  // ground: a gently rolling forest floor, flat in the clearing
  const ground = new THREE.PlaneGeometry(900, 900, 160, 160); ground.rotateX(-Math.PI / 2);
  const gp = ground.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), d = Math.hypot(x, z), k = Math.min(1, Math.max(0, (d - p.clearing - 10) / 60));
    gp.setY(i, k * (Math.sin(x * 0.03) * 3 + Math.cos(z * 0.025) * 3 + Math.sin((x + z) * 0.011) * 6) - 0.02);
  }
  ground.computeVertexNormals();
  scene.add(shade(new THREE.Mesh(ground, floorMat()), false));
  // trees: a ring of giants round the clearing, a second ring behind, a hazy far wall
  const leaves: THREE.BufferGeometry[] = [], small: THREE.BufferGeometry[] = [], vines: THREE.BufferGeometry[] = [], fronds: THREE.BufferGeometry[] = [];
  const spots: [number, number][] = [];
  for (let i = 0; i < p.trees; i++) { const a = (i / p.trees) * Math.PI * 2 + r() * 0.25, d = p.clearing + 6 + r() * 14; spots.push([Math.cos(a) * d, Math.sin(a) * d]); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + r() * 0.2, d = p.clearing + 30 + r() * 40; spots.push([Math.cos(a) * d, Math.sin(a) * d]); }
  const ko = p.keepOut ?? [], free = (x: number, z: number, pad: number) => ko.every(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) > kr + pad);
  const real = !!p.real && hasModel("jtree");
  const putModel = (name: string, x: number, z: number, h: number, yaw: number, cast = true) => {
    const { object } = instance(name); shadowAll(object, cast);
    object.traverse((m: any) => { if (m.isMesh && m.material) { const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const mt of ms) { if (mt.transparent || mt.alphaTest > 0 || mt.map) { mt.alphaTest = Math.max(mt.alphaTest ?? 0, 0.4); mt.transparent = false; mt.depthWrite = true; } mt.side = THREE.DoubleSide; if (ev && mt.color) mt.color.multiply(new THREE.Color("#e0c8a0")); } } });
    const w = fitHeight(object, h); w.position.set(x, 0, z); w.rotation.y = yaw; scene.add(w);
  };
  spots.forEach(([x, z], i) => {
    const h = 34 + r() * 30;
    if (!free(x, z, 7)) return;
    if (real && i < p.trees) putModel("jtree", x, z, h * 1.05, r() * Math.PI * 2);
    else scene.add(bigTree(x, z, h, seed + i * 31, leaves, small, vines));
  });
  if (real) {
    for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, d = p.clearing - 2 + r() * 12, x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 3)) putModel("banana", x, z, 6 + r() * 5, r() * 6.28); }
    for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = p.clearing + 4 + r() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 4)) putModel("palm", x, z, 22 + r() * 14, r() * 6.28); }
    if (hasModel("fern")) for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = p.clearing * 0.75 + r() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 2.5)) putModel("fern", x, z, 2.2 + r() * 1.8, r() * 6.28, false); }
  }
  for (let i = 0; i < 40; i++) { // far wall: canopy masses only, on hidden trunks
    const a = (i / 40) * Math.PI * 2, d = 150 + r() * 60, h = 30 + r() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, h, 10), barkMat()); t.position.set(x, h / 2, z); scene.add(t);
    leaves.push(...canopyCards(r, x, h, z, 22, 12, 50, 12));
  }
  // tree ferns and cycads at the clearing edge, ferns everywhere outside the middle
  for (let i = 0; i < 22; i++) { const a = r() * Math.PI * 2, d = p.clearing - 3 + r() * 16, h = 5 + r() * 7; if (free(Math.cos(a) * d, Math.sin(a) * d, 3)) scene.add(treeFern(Math.cos(a) * d, Math.sin(a) * d, h, seed + 500 + i, fronds)); }
  for (let i = 0; i < p.ferns; i++) {
    const a = r() * Math.PI * 2, d = p.clearing * 0.55 + Math.pow(r(), 0.7) * 70, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const ok = free(x, z, 1.5);
    for (const g of fernClump(r, 1.6 + r() * 2.2 * Math.min(1, d / p.clearing))) { g.translate(x, 0, z); if (ok) fronds.push(g); }
  }
  const leafM = leafMat("broad", ev), smallM = leafMat("small", ev), frondM = frondMat(ev);
  const add = (gs: THREE.BufferGeometry[], m: THREE.Material, cast = true) => { for (let i = 0; i < gs.length; i += 900) { const me = new THREE.Mesh(merge(gs.slice(i, i + 900)), m); me.castShadow = cast; me.receiveShadow = true; scene.add(me); } };
  add(leaves, leafM); add(small, smallM); add(fronds, frondM);
  const vineM = new THREE.MeshStandardMaterial({ color: "#4a5a2a", roughness: 0.85 }); add(vines.map((g) => { const n = g.clone(); if (!n.getAttribute("normal")) n.computeVertexNormals(); return n; }), vineM);
  // mossy boulders
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2, d = p.clearing * 0.7 + r() * 20, s = 1.2 + r() * 2.8;
    const g = new THREE.IcosahedronGeometry(s, 4), q = g.getAttribute("position") as THREE.BufferAttribute;
    for (let k = 0; k < q.count; k++) { const v = V(q.getX(k), q.getY(k), q.getZ(k)), n = 1 + Math.sin(v.x * 1.7 + i) * 0.12 + Math.cos(v.z * 2.1 + v.y) * 0.1; q.setXYZ(k, v.x * n, v.y * n * 0.62, v.z * n); }
    g.computeVertexNormals();
    const m = shade(new THREE.Mesh(g, mossRock())); m.position.set(Math.cos(a) * d, s * 0.25, Math.sin(a) * d); m.rotation.y = r() * 6; if (free(m.position.x, m.position.z, s)) scene.add(m);
  }
  if (p.volcano) { // a distant smoking cone over the trees on -Z
    const vg = new THREE.ConeGeometry(260, 210, 64, 8, true), vp = vg.getAttribute("position") as THREE.BufferAttribute;
    for (let k = 0; k < vp.count; k++) { const y = vp.getY(k); if (y > 95) { vp.setY(k, 95); } const n = 1 + Math.sin(vp.getX(k) * 0.05) * 0.04; vp.setX(k, vp.getX(k) * n); }
    vg.computeVertexNormals();
    const vm = new THREE.Mesh(vg, new THREE.MeshStandardMaterial({ color: "#5a5048", roughness: 1 })); vm.position.set(-60, 90, -620); scene.add(vm);
    const smoke = new THREE.MeshBasicMaterial({ color: "#8a8078", transparent: true, opacity: 0.55, depthWrite: false });
    for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(28 + i * 8, 20, 14), smoke); s.position.set(-60 + i * 14, 200 + i * 34, -620 - i * 6); s.scale.set(1.3, 0.8, 1); scene.add(s); }
  }
};
