// SET — a pyramid being built on the Nile, about 2500 BC.
//   The work yard is round the origin (actors). The pyramid under construction stands ahead on -Z, its stepped core
//   built of coursed limestone blocks, with a mud-brick construction ramp on its left. The Nile runs along +X (the bank
//   at x = riverX), lined with palms and papyrus. Workers' mud-brick houses stand on the left (-X). Soft sand dunes rise
//   all round beyond the yard; two finished pyramids, white-cased and gold-capped, stand far off in the haze.
//   Camera on +Z looking -Z sees the pyramid (and, at sunset, the sun behind it); looking +X sees the river.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { hash01, rng } from "../core/rng";
import { makeRng } from "../tex/pocRng";
import { noiseCanvas, scatterStrokes } from "../tex/textures";
import { fieldFromCanvas, groundRelief, noiseField, reliefMaterial, rubbleMaterial } from "../tex/relief";
import type { Vfx } from "../vfx";
import { taperTube } from "../avatar/beard";

export type EgyptSiteParams = {
  /** how much of the pyramid is built, 0..1 (1 = up to the top, waiting for its capstone) */
  built: number;
  /** the golden capstone in place */
  capstone: boolean;
  /** z of the pyramid's centre and its base width */
  pyramidZ: number;
  pyramidBase: number;
  /** x of the river bank */
  riverX: number;
  /** sky reflected in the water: "day" or "sunset" */
  time: "day" | "sunset";
  ramp: boolean;
  houses: boolean;
  /** loose blocks lying round the yard */
  blocks: number;
  /** a bare modern building lot: no pyramid, houses, obelisks or loose blocks (the river and dunes stay) */
  empty?: boolean;
};
export const EGYPT_DEFAULTS: EgyptSiteParams = { built: 0.7, capstone: false, pyramidZ: -62, pyramidBase: 66, riverX: 38, time: "day", ramp: true, houses: true, blocks: 26 };

const STEP = 1.6, INSET = 1.3; // one course of blocks per step
const shade = <T extends THREE.Mesh>(m: T, cast = true) => { m.castShadow = cast; m.receiveShadow = true; return m; };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** UVs projected from world position along the face's main axis, `tile` studs per texture repeat (so textures keep scale on any shape) */
const boxUV = (g: THREE.BufferGeometry, tile: number, off: [number, number] = [0, 0]) => {
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / tile + off[0]; uv[i * 2 + 1] = v / tile + off[1];
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};

// ------------------------------------------------------------------ materials (built once, shared by every shot)
const M = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!M.has(k)) M.set(k, f()); return M.get(k) as T; };

/** limestone blocks in courses, one course per tile quarter: warm cream faces, chipped edges, dark joints */
const limestone = () => once("lime", () => rubbleMaterial({
  seed: 31, size: 1024, light: "#f4e4c0", dark: "#c8aa7c", mortar: "#cdb58c", grain: 0.55, variation: 1.1,
  courses: { rows: 4, width: [1.4, 2.4], rowVar: 0, joint: 0.06, round: 0.14, wobble: 0.05 },
  repeat: [1, 1], strength: 2.6, cavity: 0.28, roughness: 0.9,
}).material);
/** sun-dried mud bricks: small, regular, brown with straw flecks */
const mudBrick = () => once("brick", () => {
  const r = rubbleMaterial({
    seed: 57, size: 1024, light: "#c8a070", dark: "#a88058", mortar: "#8a6a48", grain: 0.4, variation: 0.45,
    courses: { rows: 10, width: [2.0, 2.3], rowVar: 0.05, joint: 0.16, round: 0.2, wobble: 0.1 },
    repeat: [1, 1], strength: 2.2, cavity: 0.3, roughness: 0.95,
  });
  return r.material;
});
/** smoothed mud plaster on the houses: soft blotches, fine cracks, a darker damp foot */
const plaster = () => once("plaster", () => {
  const c = noiseCanvas({ size: 1024, seed: 71, dark: "#b08a60", light: "#d6b88c", baseCells: 6, octaves: 5, contrast: 1.0, grain: 0.06 });
  const R = makeRng(72);
  scatterStrokes(c, R, 220, "#6a4a30", [10, 50], [0.8, 1.6], [0.25, 0.55]);   // hairline cracks
  scatterStrokes(c, R, 500, "#e8d2a8", [3, 9], [1, 3], [0.15, 0.35]);          // trowel marks
  return groundRelief(c, 73, { repeat: [1, 1], strength: 1.6, cells: 18, roughness: 0.95 });
});
/** desert sand: warm fine grains with wind ripples */
const sand = () => once("sand", () => {
  const S = 1024, c = noiseCanvas({ size: S, seed: 91, dark: "#d2aa70", light: "#efd29c", baseCells: 8, octaves: 5, contrast: 0.9, grain: 0.12 });
  const g = c.getContext("2d")!, R = makeRng(92);
  for (let k = 0; k < 46; k++) { // wind ripples: long gently waving crests, lit on one side and shaded on the other
    const y0 = (k / 46) * S + R() * 8, a = 3 + R() * 5, f = 2 + Math.floor(R() * 3), ph = R() * 6;
    for (const [dy, col] of [[0, "rgba(255,240,205,0.35)"], [3, "rgba(120,80,40,0.22)"]] as const) {
      g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath();
      for (let x = 0; x <= S; x += 8) { const y = y0 + dy + a * Math.sin((x / S) * Math.PI * 2 * f + ph); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.5 ? "rgba(90,60,30,0.35)" : "rgba(255,250,235,0.5)"; g.fillRect(R() * S, R() * S, 1.5, 1.5); } // grains and pebbles
  return groundRelief(c, 93, { repeat: [1, 1], strength: 2.2, cells: 60, roughness: 0.97 });
});
/** packed earth on the ramp top: trodden, with stone chips */
const earth = () => once("earth", () => {
  const c = noiseCanvas({ size: 512, seed: 111, dark: "#9a7650", light: "#c8a274", baseCells: 10, octaves: 5, contrast: 1.1, grain: 0.15 });
  scatterStrokes(c, makeRng(112), 400, "#e8d4b0", [2, 6], [2, 4], [0.3, 0.7]);
  return groundRelief(c, 113, { repeat: [1, 1], strength: 2.4, cells: 30, roughness: 0.95 });
});
/** the smooth white casing of a finished pyramid: polished slabs with fine joints */
const casing = () => once("casing", () => rubbleMaterial({
  seed: 131, size: 512, light: "#f6ecd6", dark: "#e2d2b0", mortar: "#c8b48e", grain: 0.15, variation: 0.3,
  courses: { rows: 8, width: [2, 4], rowVar: 0, joint: 0.05, round: 0.05, wobble: 0.02 }, repeat: [1, 1], strength: 0.8, cavity: 0.2, roughness: 0.55,
}).material);
const goldMat = () => once("gold", () => new THREE.MeshStandardMaterial({ color: "#f0c050", metalness: 0.85, roughness: 0.22, emissive: "#6a4a10", emissiveIntensity: 0.35 }));

/** hieroglyph columns cut into stone (obelisk faces) */
const glyphs = () => once("glyph", () => {
  const S = 512, c = noiseCanvas({ size: S, seed: 151, dark: "#c8a878", light: "#e4caa0", baseCells: 8, octaves: 4, contrast: 0.8, grain: 0.08 });
  const g = c.getContext("2d")!, R = makeRng(152);
  g.strokeStyle = "rgba(70,50,30,0.8)"; g.fillStyle = "rgba(70,50,30,0.8)"; g.lineWidth = 3;
  for (let col = 0; col < 3; col++) {
    const x0 = 60 + col * 150; g.strokeRect(x0 - 50, 0, 100, S);
    for (let y = 16; y < S - 30; y += 46) {
      const k = Math.floor(R() * 6), x = x0, yy = y + 18;
      g.beginPath();
      if (k === 0) { g.ellipse(x, yy, 18, 10, 0, 0, Math.PI * 2); g.moveTo(x - 6, yy); g.arc(x - 4, yy, 3, 0, Math.PI * 2); }      // eye
      else if (k === 1) { g.moveTo(x - 20, yy + 12); g.quadraticCurveTo(x - 5, yy - 18, x + 10, yy - 6); g.lineTo(x + 20, yy - 10); g.moveTo(x - 4, yy + 12); g.lineTo(x - 4, yy - 2); } // bird
      else if (k === 2) { g.moveTo(x, yy - 18); g.lineTo(x, yy + 16); g.moveTo(x - 12, yy - 6); g.lineTo(x + 12, yy - 6); g.arc(x, yy - 12, 6, 0, Math.PI * 2); } // ankh
      else if (k === 3) { for (let i = 0; i < 4; i++) { g.moveTo(x - 20, yy - 12 + i * 8); g.lineTo(x - 10, yy - 16 + i * 8); g.lineTo(x, yy - 12 + i * 8); g.lineTo(x + 10, yy - 16 + i * 8); g.lineTo(x + 20, yy - 12 + i * 8); } } // water
      else if (k === 4) { g.arc(x, yy, 13, 0, Math.PI * 2); g.moveTo(x + 4, yy); g.arc(x, yy, 4, 0, Math.PI * 2); } // sun
      else { g.moveTo(x - 18, yy + 14); g.lineTo(x - 18, yy - 4); g.quadraticCurveTo(x, yy - 22, x + 18, yy - 4); g.lineTo(x + 18, yy + 14); } // reed shelter
      g.stroke();
    }
  }
  const f = fieldFromCanvas(c);
  return reliefMaterial(c, f, { repeat: [1, 1], strength: 4, cavity: 0.35, roughness: 0.85 });
});
/** water: deep Nile green-blue with fine ripples, reflecting the sky */
const waterMat = (time: string) => once("water" + time, () => {
  const n = noiseField(512, 171, 24, 4), nc = document.createElement("canvas"); nc.width = nc.height = 512;
  const ng = nc.getContext("2d")!, img = ng.createImageData(512, 512);
  // a normal map from two ripple fields
  const h = n.data;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const i = y * 512 + x, dx = (h[y * 512 + ((x + 1) % 512)] - h[y * 512 + ((x + 511) % 512)]) * 6, dy = (h[((y + 1) % 512) * 512 + x] - h[((y + 511) % 512) * 512 + x]) * 6;
    const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    img.data[i * 4] = (-dx * inv * 0.5 + 0.5) * 255; img.data[i * 4 + 1] = (dy * inv * 0.5 + 0.5) * 255; img.data[i * 4 + 2] = (inv * 0.5 + 0.5) * 255; img.data[i * 4 + 3] = 255;
  }
  ng.putImageData(img, 0, 0);
  const nt = new THREE.CanvasTexture(nc); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(60, 60);
  // a sky panorama for the reflection (equirectangular: top = zenith)
  const ec = document.createElement("canvas"); ec.width = 512; ec.height = 256;
  const eg = ec.getContext("2d")!, gr = eg.createLinearGradient(0, 0, 0, 256);
  if (time === "sunset") { gr.addColorStop(0, "#3c4280"); gr.addColorStop(0.35, "#c87a8a"); gr.addColorStop(0.5, "#ffb060"); gr.addColorStop(0.52, "#6a4030"); gr.addColorStop(1, "#3a2420"); }
  else { gr.addColorStop(0, "#3a72c4"); gr.addColorStop(0.42, "#9cc0e6"); gr.addColorStop(0.5, "#e8e6dc"); gr.addColorStop(0.52, "#a08a64"); gr.addColorStop(1, "#6a5a40"); }
  eg.fillStyle = gr; eg.fillRect(0, 0, 512, 256);
  const env = new THREE.CanvasTexture(ec); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ color: time === "sunset" ? "#2a4a4c" : "#2e6a6e", roughness: 0.12, metalness: 0.15, normalMap: nt, normalScale: new THREE.Vector2(0.45, 0.45), envMap: env, envMapIntensity: 1.1 });
});

// ------------------------------------------------------------------ pieces
/** the stepped core: one course per step, the blocks' joints running on round the corners */
const pyramidCore = (base: number, levels: number) => {
  const gs: THREE.BufferGeometry[] = [];
  for (let k = 0; k < levels; k++) {
    const w = base - 2 * INSET * k;
    if (w < 2) break;
    const g = new THREE.BoxGeometry(w, STEP, w).toNonIndexed(); g.translate(0, STEP * (k + 0.5), 0);
    gs.push(boxUV(g, STEP * 4, [hash01(k, 3) * 0.5, 0]));
  }
  return mergeGeometries(gs, false);
};

/** a pyramid finished in white casing with a gold cap */
const finishedPyramid = (base: number) => {
  const h = base * 0.64, grp = new THREE.Group();
  const g = new THREE.ConeGeometry(base / Math.SQRT2, h, 4, 8, true); g.rotateY(Math.PI / 4);
  const body = shade(new THREE.Mesh(boxUV(g, 12), casing()), false); body.position.y = h / 2; grp.add(body);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(base / Math.SQRT2 * 0.06, h * 0.06, 4), goldMat()); cap.rotation.y = Math.PI / 4; cap.position.y = h * 0.97; grp.add(cap);
  return grp;
};

/** a date palm: a curved ringed trunk and a crown of drooping, feathery fronds */
const palmParts = () => once("palm", () => {
  const tc = noiseCanvas({ size: 256, seed: 191, dark: "#5a4430", light: "#8a6c4c", baseCells: 6, octaves: 4, contrast: 1, grain: 0.15 });
  const tg = tc.getContext("2d")!;
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 32) { // overlapping leaf-base scales
    tg.strokeStyle = "rgba(40,28,16,0.8)"; tg.lineWidth = 2.5; tg.beginPath(); tg.moveTo(x + ((y / 16) % 2) * 16, y + 14); tg.quadraticCurveTo(x + 16 + ((y / 16) % 2) * 16, y - 6, x + 32 + ((y / 16) % 2) * 16, y + 14); tg.stroke();
    tg.fillStyle = "rgba(170,140,100,0.25)"; tg.fillRect(x + ((y / 16) % 2) * 16 + 4, y + 2, 24, 4);
  }
  const trunk = reliefMaterial(tc, fieldFromCanvas(tc), { repeat: [2, 6], strength: 3, cavity: 0.3, roughness: 0.95 });
  // frond: a midrib with leaflets angled outward on both sides (alpha-cut)
  const fc = document.createElement("canvas"); fc.width = 128; fc.height = 512;
  const fg = fc.getContext("2d")!, R = makeRng(193);
  for (let y = 20; y < 500; y += 7) {
    const t = y / 512, len = 60 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 6;
    for (const s of [-1, 1]) {
      const c = new THREE.Color().setHSL(0.24 + R() * 0.04, 0.45 + R() * 0.15, 0.24 + R() * 0.12);
      fg.strokeStyle = "#" + c.getHexString(); fg.lineWidth = 3.2; fg.beginPath(); fg.moveTo(64, y); fg.quadraticCurveTo(64 + s * len * 0.5, y - 6, 64 + s * len, y - 16 - R() * 6); fg.stroke();
    }
  }
  fg.strokeStyle = "#6a7a34"; fg.lineWidth = 4; fg.beginPath(); fg.moveTo(64, 0); fg.lineTo(64, 512); fg.stroke();
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const leaf = new THREE.MeshStandardMaterial({ map: ft, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
  // one frond geometry: a V-folded strip that arcs out and droops
  const L = 6.5, N = 16, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = t * L, y = Math.sin(t * Math.PI * 0.55) * L * 0.32 - t * t * L * 0.5, w = L * 0.36 * (0.15 + 0.85 * Math.sin(Math.PI * Math.min(1, t * 1.05)));
    for (const [s, u] of [[-1, 0], [0, 0.5], [1, 1]] as const) { pos.push(x, y + (s === 0 ? 0.12 : -0.08 * w), s * w * 0.5); uv.push(u, 1 - t); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const frond = new THREE.BufferGeometry(); frond.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); frond.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); frond.setIndex(idx); frond.computeVertexNormals();
  return { trunk, leaf, frond };
});
const palm = (x: number, z: number, h: number, seed: number) => {
  const { trunk, leaf, frond } = palmParts(), r = rng(seed), grp = new THREE.Group();
  const lean = (r() - 0.5) * 0.5, dir = r() * Math.PI * 2, bx = Math.cos(dir) * lean * h * 0.4, bz = Math.sin(dir) * lean * h * 0.4;
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(bx * 0.2, h * 0.35, bz * 0.2), new THREE.Vector3(bx * 0.6, h * 0.7, bz * 0.6), new THREE.Vector3(bx, h, bz)];
  grp.add(shade(new THREE.Mesh(taperTube(pts, [0.75, 0.55, 0.48, 0.45], 12, false, 16), trunk)));
  const crown = new THREE.Group(); crown.position.set(bx, h, bz); grp.add(crown);
  const n = 13;
  for (let i = 0; i < n; i++) {
    const f = shade(new THREE.Mesh(frond, leaf)); const s = 0.75 + r() * 0.45;
    f.scale.setScalar(s); f.rotation.set((r() - 0.5) * 0.3, (i / n) * Math.PI * 2 + r() * 0.3, (i % 3 === 0 ? 0.5 : i % 3 === 1 ? 0.15 : -0.15) + (r() - 0.5) * 0.2, "YZX");
    crown.add(f);
  }
  for (let i = 0; i < 4; i++) { // date clusters
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: "#8a4a1c", roughness: 0.5 }));
    d.scale.set(1, 1.6, 1); const a = (i / 4) * Math.PI * 2 + r(); d.position.set(Math.cos(a) * 0.6, -0.5, Math.sin(a) * 0.6); crown.add(d);
  }
  grp.position.set(x, 0, z);
  return grp;
};

/** a papyrus umbel: thin strands bursting from the stem top (three crossed alpha-cut planes) */
const papyrusMat = () => once("papyrus", () => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!, R = makeRng(211);
  for (let i = 0; i < 90; i++) {
    const a = -Math.PI * (0.08 + 0.84 * R()), L = 90 + R() * 35, x1 = 128 + Math.cos(a) * L, y1 = 250 + Math.sin(a) * L;
    g.strokeStyle = `hsl(${78 + R() * 14},${45 + R() * 15}%,${28 + R() * 14}%)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(128, 250); g.quadraticCurveTo((128 + x1) / 2, (250 + y1) / 2 - 12, x1, y1 + 10 + R() * 12); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.8 });
});
const papyrusHead = () => once("papyrusG", () => {
  const gs = [0, 1, 2].map((k) => { const g = new THREE.PlaneGeometry(1.6, 1.6); g.translate(0, 0.78, 0); g.rotateY((k * Math.PI) / 3); return g; });
  return mergeGeometries(gs, false);
});

/** a workers' house: thick plastered mud walls with soft edges, a dark doorway, small windows, roof beams and a parapet */
const house = (w: number, d: number, h: number, seed: number) => {
  const grp = new THREE.Group(), r = rng(seed), pl = plaster();
  grp.add(shade(new THREE.Mesh(boxUV(new RoundedBoxGeometry(w, h, d, 3, 0.35), 4), pl)));
  grp.children[0].position.y = h / 2;
  const parapet = shade(new THREE.Mesh(boxUV(new RoundedBoxGeometry(w + 0.2, 0.7, d + 0.2, 3, 0.25), 4), pl)); parapet.position.y = h + 0.1; grp.add(parapet);
  const dark = new THREE.MeshStandardMaterial({ color: "#1c120c", roughness: 1 });
  const door = new THREE.Mesh(new RoundedBoxGeometry(1.9, 3.2, 0.6, 2, 0.12), dark); door.position.set((r() - 0.5) * (w - 4), 1.6, d / 2 - 0.2); grp.add(door);
  const lintel = shade(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 0.4), new THREE.MeshStandardMaterial({ color: "#6a4a30", roughness: 0.9 }))); lintel.position.set(door.position.x, 3.35, d / 2 + 0.05); grp.add(lintel);
  for (let i = 0; i < 2; i++) { const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.5), dark); win.position.set((i ? 1 : -1) * w * 0.3, h * 0.72, d / 2 - 0.15); grp.add(win); }
  const beam = new THREE.MeshStandardMaterial({ color: "#5a4028", roughness: 0.9 });
  for (let i = 0; i < Math.floor(w / 1.6); i++) { const b = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 7), beam)); b.rotation.x = Math.PI / 2; b.position.set(-w / 2 + 0.8 + i * 1.6, h - 0.45, d / 2 + 0.2); grp.add(b); }
  // a clay jar by the wall
  const jar = shade(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.4, 0.05], [0.62, 0.5], [0.55, 1.0], [0.3, 1.25], [0.34, 1.4], [0, 1.4]].map(([a, b]) => new THREE.Vector2(a, b)), 20), new THREE.MeshStandardMaterial({ color: "#a85a34", roughness: 0.8 })));
  jar.position.set(door.position.x + 1.8, 0, d / 2 + 0.7); grp.add(jar);
  return grp;
};

/** an obelisk with carved hieroglyphs and a gold tip */
const obelisk = (h: number) => {
  const grp = new THREE.Group(), w0 = h * 0.1, w1 = h * 0.07;
  const g = new THREE.CylinderGeometry(w1 / Math.SQRT2, w0 / Math.SQRT2, h, 4, 1); g.rotateY(Math.PI / 4);
  const p = g.getAttribute("position"), uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setY(i, (p.getY(i) + h / 2) / h * 2.5);
  const body = shade(new THREE.Mesh(g, glyphs())); body.position.y = h / 2; grp.add(body);
  const tip = shade(new THREE.Mesh(new THREE.ConeGeometry(w1 / Math.SQRT2, w1 * 0.9, 4), goldMat())); tip.rotation.y = Math.PI / 4; tip.position.y = h + w1 * 0.45; grp.add(tip);
  const plinth = shade(new THREE.Mesh(boxUV(new THREE.BoxGeometry(w0 * 1.6, 0.8, w0 * 1.6), 3.2), limestone())); plinth.position.y = 0.4; grp.add(plinth);
  return grp;
};

// ------------------------------------------------------------------ the set
export const buildEgyptSite = (scene: THREE.Scene, p: EgyptSiteParams, seed: number): Vfx[] => {
  const r = rng(seed + 5);
  const { pyramidZ: PZ, pyramidBase: PB, riverX: RX } = p;
  const maxLevels = Math.floor(PB / 2 / INSET) - 1, levels = Math.max(1, Math.round(maxLevels * p.built)), topY = levels * STEP;

  // ground: flat trodden yard, soft dunes rising beyond it, the bank dipping into the river
  const G = 1400, SEG = 280, gg = new THREE.PlaneGeometry(G, G, SEG, SEG); gg.rotateX(-Math.PI / 2);
  const gp = gg.getAttribute("position"), col = new Float32Array(gp.count * 3), dn = noiseField(256, seed % 7 + 201, 4, 4);
  const dune = (x: number, z: number) => { const u = ((x / G + 0.5) * 256) | 0, v = ((z / G + 0.5) * 256) | 0; return dn.data[Math.min(255, Math.max(0, v)) * 256 + Math.min(255, Math.max(0, u))]; };
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i);
    const away = smooth(70, 190, Math.hypot(x * 0.8, z - PZ * 0.5)) * (1 - smooth(RX - 30, RX - 6, x));
    let y = away * (dune(x, z) * 34 + 3 * Math.sin(x * 0.03 + z * 0.02)) + 0.25 * Math.sin(x * 0.11) * Math.cos(z * 0.09);
    const bank = smooth(RX - 6, RX + 4, x); y -= bank * 1.6;                       // down into the water
    if (x > RX + 120) y += smooth(RX + 120, RX + 150, x) * 1.8;                     // the far bank
    gp.setY(i, y);
    // colour: wet dark sand at the waterline, a green strip of grass and reeds on the bank, warmer dune crests
    const wet = smooth(RX - 9, RX - 2, x) * (1 - bank * 0.5), green = smooth(RX - 16, RX - 9, x) * (1 - smooth(RX - 5, RX - 2, x)) + smooth(RX + 118, RX + 126, x);
    const crest = away * dune(x, z);
    const c = new THREE.Color(1, 1, 1).lerp(new THREE.Color("#7a6a50"), wet * 0.75).lerp(new THREE.Color("#7a9a48"), green * 0.7).multiplyScalar(0.94 + 0.12 * crest + 0.04 * (hash01(i, 9) - 0.5));
    col.set([c.r, c.g, c.b], i * 3);
  }
  gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals();
  boxUV(gg, 9);
  const sm = sand().clone(); sm.vertexColors = true;
  const ground = new THREE.Mesh(gg, sm); ground.receiveShadow = true; scene.add(ground);

  // the river: water to the far bank, papyrus and palms along the near bank
  const water = new THREE.Mesh(new THREE.PlaneGeometry(130, G), waterMat(p.time)); water.rotation.x = -Math.PI / 2; water.position.set(RX + 63, -0.75, 0); water.receiveShadow = true; scene.add(water);
  const stems: THREE.Matrix4[] = [], heads: THREE.Matrix4[] = [];
  for (let i = 0; i < 260; i++) {
    const z = -300 + r() * 600, x = RX - 3.5 + r() * 4.5, hh = 2.2 + r() * 2.2, t = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3));
    if (Math.abs(z) < 10 && x < RX) continue;
    t.compose(new THREE.Vector3(x, -0.6, z), q, new THREE.Vector3(1, hh, 1)); stems.push(t);
    const top = new THREE.Vector3(0, 1, 0).applyQuaternion(q).multiplyScalar(hh).add(new THREE.Vector3(x, -0.6, z));
    heads.push(new THREE.Matrix4().compose(top, q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.8 + r() * 0.5)));
  }
  const stemG = new THREE.CylinderGeometry(0.05, 0.08, 1, 5); stemG.translate(0, 0.5, 0);
  const st = new THREE.InstancedMesh(stemG, new THREE.MeshStandardMaterial({ color: "#5a7a2a", roughness: 0.8 }), stems.length);
  stems.forEach((m, i) => st.setMatrixAt(i, m)); st.castShadow = true; scene.add(st);
  const hd = new THREE.InstancedMesh(papyrusHead(), papyrusMat(), heads.length);
  heads.forEach((m, i) => hd.setMatrixAt(i, m)); hd.castShadow = true; scene.add(hd);
  for (let i = 0; i < 16; i++) { const z = -150 + i * 19 + r() * 8; if (Math.abs(z) < 12) continue; scene.add(palm(RX - 8 - r() * 5, z, 9 + r() * 5, seed + i * 13)); }
  for (let i = 0; i < 26; i++) scene.add(palm(RX + 128 + r() * 30, -300 + i * 24 + r() * 10, 9 + r() * 5, seed + 400 + i)); // far bank

  // the pyramid under construction: stepped core, the top course half laid, a ramp of mud brick up its left
  const E = !!p.empty;
  const core = shade(new THREE.Mesh(pyramidCore(PB, levels), limestone())); core.position.z = PZ; core.visible = !E; scene.add(core);
  const blockG = boxUV(new RoundedBoxGeometry(2.6, STEP, 1.6, 2, 0.12), STEP * 4);
  const topW = PB - 2 * INSET * levels, blk: THREE.Matrix4[] = [];
  if (p.built < 0.999 && !E) for (let i = 0; i < Math.floor(topW / 2.8); i++) if (r() < 0.55) blk.push(new THREE.Matrix4().compose(new THREE.Vector3(-topW / 2 + 1.4 + i * 2.8, topY + STEP / 2, PZ + topW / 2 - 1.2), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
  // loose blocks round the yard: in piles near the ramp foot and the quay, never near the origin
  for (let i = 0; i < (E ? 0 : p.blocks); i++) {
    const pile = i % 3, cx = pile === 0 ? -24 : pile === 1 ? RX - 16 : -16, cz = pile === 0 ? PZ + PB / 2 + 10 : pile === 1 ? -8 : PZ + PB / 2 + 7;
    const x = cx + (r() - 0.5) * 10, z = cz + (r() - 0.5) * 8; if (Math.hypot(x, z) < 9) continue;
    const stack = r() < 0.3 ? 1 : 0;
    blk.push(new THREE.Matrix4().compose(new THREE.Vector3(x, STEP / 2 + stack * STEP, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (r() - 0.5) * 0.6, 0)), new THREE.Vector3(1, 1, 1)));
  }
  const blocks = new THREE.InstancedMesh(blockG, limestone(), blk.length); blk.forEach((m, i) => blocks.setMatrixAt(i, m));
  blocks.castShadow = true; blocks.receiveShadow = true; scene.add(blocks);
  if (p.capstone && !E) {
    const cs = shade(new THREE.Mesh(new THREE.ConeGeometry(topW / Math.SQRT2, topW * 0.62, 4), goldMat())); cs.rotation.y = Math.PI / 4; cs.position.set(0, topY + topW * 0.31, PZ); scene.add(cs);
  }
  if (p.ramp && levels > 2 && !E) {
    const len = topY * 1.6, rw = 7, rx = PB / 2 - 12, z0 = PZ + PB / 2 - INSET * levels;
    const prof = new THREE.Shape(); prof.moveTo(0, 0); prof.lineTo(len + (z0 - PZ - topW / 2) * 0, 0); prof.lineTo(0, topY); prof.closePath();
    const rg = new THREE.ExtrudeGeometry(prof, { depth: rw, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2 });
    rg.rotateY(-Math.PI / 2); rg.translate(rx + rw / 2, 0, 0); // the ramp rises toward -Z
    const ramp = shade(new THREE.Mesh(boxUV(rg.toNonIndexed(), 5), mudBrick())); ramp.position.z = z0 - INSET; scene.add(ramp);
    // the trodden top surface laid along the slope
    const top = new THREE.Mesh(new THREE.PlaneGeometry(rw - 0.4, Math.hypot(len, topY) - 0.6), earth()); top.receiveShadow = true;
    const ang = Math.atan2(topY, len); top.rotation.set(-Math.PI / 2 + ang, 0, 0);
    top.position.set(rx, topY / 2 + 0.06, z0 - INSET + len / 2 + 0.05); scene.add(top);
    (top.material as THREE.MeshStandardMaterial).map!.repeat.set(1.5, 12);
  }

  // workers' houses on the left, palms between them
  if (p.houses && !E) for (let i = 0; i < 9; i++) {
    const hx = -40 - (i % 3) * 13 - r() * 4, hz = 26 - Math.floor(i / 3) * 16 + r() * 4, hh = house(7 + r() * 4, 6 + r() * 3, 4.2 + r() * 1.6, seed + 700 + i);
    hh.position.set(hx, 0, hz); hh.rotation.y = Math.PI / 2 + (r() - 0.5) * 0.2; scene.add(hh);
    if (i % 2 === 0) scene.add(palm(hx + 7, hz + 6, 8 + r() * 4, seed + 900 + i));
  }
  // a pair of obelisks marking the processional way to the pyramid
  if (!E) for (const sx of [-1, 1]) { const o = obelisk(16); o.position.set(sx * 15, 0, PZ + PB / 2 + 18); scene.add(o); }

  // finished pyramids far off in the haze
  for (const [x, z, b] of [[-220, -430, 150], [-60, -560, 110], [120, -620, 70]] as const) { const fp = finishedPyramid(b); fp.position.set(x, 0, z); scene.add(fp); }

  // the water's ripples drift slowly
  return [{ object: new THREE.Group(), update: (f: number) => { const m = water.material as THREE.MeshStandardMaterial; m.normalMap!.offset.set(f * 0.0009, f * 0.0016); } }];
};
