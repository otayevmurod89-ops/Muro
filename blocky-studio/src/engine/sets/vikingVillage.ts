// SET — snowy Viking village on a fjord.
//   An open trampled square around the origin (actors), two rows of timber longhouses along the street that runs to -Z,
//   a shore with a wooden jetty at z = shoreZ, the dark fjord beyond and snow-capped mountains on the far side.
//   Pine forest round the edges: every tree has its own branches, needle clumps and snow on the branches.
//   Camera on +Z looking -Z sees the street and the fjord; looking +Z sees forest and the hill.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "../core/rng";
import { makeRng } from "../tex/pocRng";
import { noiseCanvas, scatterStrokes } from "../tex/textures";
import { fieldFromCanvas, groundRelief, reliefMaterial, rubbleMaterial } from "../tex/relief";
import { vfx, type Vfx } from "../vfx";
import { taperTube } from "../avatar/beard";

export type VikingVillageParams = {
  /** z of the waterline */
  shoreZ: number;
  /** half-width of the street between the two rows of houses */
  street: number;
  /** longhouses per side */
  houses: number;
  trees: number;
  /** warm light in the windows and doors (0 by day, 1 at night) */
  lit: number;
  smoke: boolean;
  fire: boolean;
};
export const VIKING_DEFAULTS: VikingVillageParams = { shoreZ: -70, street: 11, houses: 3, trees: 90, lit: 0, smoke: true, fire: true };

const shade = <T extends THREE.Mesh>(m: T) => { m.castShadow = true; m.receiveShadow = true; return m; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return { c, g: c.getContext("2d")! }; };
const ctex = (c: HTMLCanvasElement, repeat: [number, number] = [1, 1]) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t;
};

// ------------------------------------------------------------------ materials
/** weathered vertical planks: grain lines, knots, dark gaps, lighter worn tops; returned with relief */
const plankMaterial = (base: string, seed: number, repeat: [number, number]) => {
  const S = 512, { c, g } = canvas(S, S), R = makeRng(seed), col = new THREE.Color(base);
  const n = 8, w = S / n;
  for (let i = 0; i < n; i++) {
    const k = 0.82 + R() * 0.3, cc = col.clone().multiplyScalar(k);
    g.fillStyle = "#" + cc.getHexString(); g.fillRect(i * w, 0, w, S);
    for (let j = 0; j < 26; j++) { // grain
      g.strokeStyle = R() < 0.6 ? `rgba(30,18,10,${0.12 + R() * 0.18})` : `rgba(255,235,200,${0.06 + R() * 0.08})`;
      g.lineWidth = 0.8 + R() * 1.6; const x = i * w + R() * w;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (R() - 0.5) * 8, S * 0.3, x + (R() - 0.5) * 8, S * 0.7, x + (R() - 0.5) * 6, S); g.stroke();
    }
    if (R() < 0.7) { // a knot
      const kx = i * w + w * (0.3 + R() * 0.4), ky = R() * S;
      g.fillStyle = "rgba(40,22,10,0.55)"; g.beginPath(); g.ellipse(kx, ky, 4 + R() * 4, 7 + R() * 6, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(40,22,10,0.3)"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(kx, ky, 9, 16, 0, 0, Math.PI * 2); g.stroke();
    }
    g.fillStyle = "rgba(15,8,4,0.85)"; g.fillRect(i * w, 0, 3, S); // gap between planks
    g.fillStyle = "rgba(255,240,220,0.08)"; g.fillRect(i * w + 3, 0, 3, S);
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(20,12,8,${R() * 0.12})`; g.beginPath(); g.arc(R() * S, R() * S, 6 + R() * 30, 0, Math.PI * 2); g.fill(); } // weathering
  const lo = g.createLinearGradient(0, S * 0.75, 0, S); lo.addColorStop(0, "rgba(10,10,20,0)"); lo.addColorStop(1, "rgba(10,10,20,0.35)"); g.fillStyle = lo; g.fillRect(0, 0, S, S); // damp foot
  return reliefMaterial(c, fieldFromCanvas(c), { repeat, strength: 2.5, cavity: 0.3, roughness: 0.9 });
};

/** straw thatch: dense diagonal-ish strokes in rows */
const thatchCanvas = (seed: number) => {
  const c = noiseCanvas({ size: 512, seed, dark: "#5e4a2c", light: "#9c8456", baseCells: 10, octaves: 4, contrast: 1.2, grain: 0.3 });
  const R = makeRng(seed + 1), g = c.getContext("2d")!;
  for (let row = 0; row < 10; row++) {
    for (let i = 0; i < 260; i++) {
      const x = R() * 512, y = row * 51 + R() * 20;
      g.strokeStyle = R() < 0.5 ? `rgba(40,28,12,${0.3 + R() * 0.3})` : `rgba(220,190,130,${0.2 + R() * 0.3})`;
      g.lineWidth = 1 + R() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 6, y + 40 + R() * 20); g.stroke();
    }
    g.fillStyle = "rgba(20,14,6,0.35)"; g.fillRect(0, row * 51 + 48, 512, 4);
  }
  return c;
};

/** snow: soft blue-white with sparkle and gentle wind ripples */
const snowCanvas = (seed: number, size = 1024) => {
  const c = noiseCanvas({ size, seed, dark: "#c8d4e6", light: "#fbfcff", baseCells: 18, octaves: 5, contrast: 1.15, grain: 0.12 });
  const g = c.getContext("2d")!, R = makeRng(seed + 2);
  for (let i = 0; i < size * 1.2; i++) { g.fillStyle = `rgba(255,255,255,${0.5 + R() * 0.5})`; g.fillRect(R() * size, R() * size, 1.5, 1.5); } // sparkle
  for (let i = 0; i < 120; i++) { // wind ripples
    const x = R() * size, y = R() * size, l = 40 + R() * 120;
    g.strokeStyle = `rgba(150,170,205,${0.08 + R() * 0.1})`; g.lineWidth = 2 + R() * 3;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 8 + R() * 16, x + l, y + (R() - 0.5) * 10); g.stroke();
  }
  return c;
};

/** trampled slush on the paths: grey-brown mud showing through, foot and sled tracks */
const slushCanvas = (seed: number) => {
  const S = 512, c = noiseCanvas({ size: S, seed, dark: "#7d7a76", light: "#e6ebf3", baseCells: 12, octaves: 5, contrast: 1.6, grain: 0.25 });
  const g = c.getContext("2d")!, R = makeRng(seed + 5);
  for (let i = 0; i < 140; i++) { // footprints
    const x = R() * S, y = R() * S;
    g.fillStyle = `rgba(90,85,85,${0.25 + R() * 0.3})`; g.beginPath(); g.ellipse(x, y, 5, 11, R() * 0.6 - 0.3, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "rgba(95,90,88,0.35)"; g.lineWidth = 5; // sled runner tracks
  for (const x of [S * 0.42, S * 0.5]) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 20, S * 0.3, x - 20, S * 0.6, x + 8, S); g.stroke(); }
  scatterStrokes(c, makeRng(seed + 8), 120, "#5a4a3a", [6, 18], [1, 2], [0.2, 0.5]); // bits of straw and dirt
  return c;
};

/** round shield faces: painted halves, quarters, a cross or rings, with an iron boss */
const shieldTex = (i: number) => {
  const S = 256, { c, g } = canvas(S, S);
  const pals = [["#b3262e", "#efe3c4"], ["#2b4f86", "#e8c24a"], ["#2f6a3a", "#efe3c4"], ["#e8c24a", "#3a2a1a"], ["#efe3c4", "#2b4f86"]];
  const [a, b] = pals[i % pals.length], r = S / 2;
  g.fillStyle = a; g.beginPath(); g.arc(r, r, r, 0, Math.PI * 2); g.fill(); g.fillStyle = b;
  const kind = i % 4;
  if (kind === 0) { g.beginPath(); g.moveTo(r, r); g.arc(r, r, r, -Math.PI / 2, Math.PI / 2); g.fill(); }
  if (kind === 1) { for (const q of [0, 2]) { g.beginPath(); g.moveTo(r, r); g.arc(r, r, r, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2); g.fill(); } }
  if (kind === 2) { g.fillRect(r - 20, 0, 40, S); g.fillRect(0, r - 20, S, 40); }
  if (kind === 3) { g.lineWidth = 22; g.strokeStyle = b; g.beginPath(); g.arc(r, r, r * 0.62, 0, Math.PI * 2); g.stroke(); }
  const R = makeRng(i + 3);
  for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(30,20,10,${R() * 0.25})`; g.lineWidth = 1; const y = R() * S; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (R() - 0.5) * 6); g.stroke(); } // board lines
  for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(40,25,15,${R() * 0.25})`; g.beginPath(); g.arc(R() * S, R() * S, 3 + R() * 10, 0, Math.PI * 2); g.fill(); } // chips
  g.lineWidth = 10; g.strokeStyle = "#5a4a3a"; g.beginPath(); g.arc(r, r, r - 5, 0, Math.PI * 2); g.stroke(); // rim
  return ctex(c);
};

/** bark: dark vertical furrows */
const barkTex = (seed: number) => {
  const S = 256, c = noiseCanvas({ size: S, seed, dark: "#2e2018", light: "#6a5040", baseCells: 8, octaves: 4, contrast: 1.3, grain: 0.3 });
  const g = c.getContext("2d")!, R = makeRng(seed);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(15,8,5,${0.4 + R() * 0.4})`; g.lineWidth = 2 + R() * 3; const x = R() * S; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, 80, x - 8, 170, x + 3, S); g.stroke(); }
  return ctex(c, [2, 3]);
};

/** pine needles: dark green with lighter needle strokes radiating along u */
const needleTex = () => {
  const S = 256, c = noiseCanvas({ size: S, seed: 61, dark: "#14281c", light: "#2f5236", baseCells: 10, octaves: 3, contrast: 1.3, grain: 0.3 });
  const g = c.getContext("2d")!, R = makeRng(62);
  for (let i = 0; i < 900; i++) {
    const x = R() * S, y = R() * S, a = -0.9 + R() * 0.5;
    g.strokeStyle = R() < 0.6 ? `rgba(90,140,95,${0.3 + R() * 0.4})` : `rgba(5,15,8,${0.4 + R() * 0.3})`;
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.stroke();
  }
  return ctex(c, [2, 1]);
};

/** iron: dark grey with rust */
const ironMat = () => new THREE.MeshStandardMaterial({ color: "#3a3a3e", roughness: 0.45, metalness: 0.6 });

// ------------------------------------------------------------------ geometry helpers
/** a squashed, slightly lumpy dome: snow drifts and mounds */
const drift = (w: number, h: number, d: number, seed: number) => {
  const geo = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), pos = geo.getAttribute("position"), R = rng(seed);
  const ph = R() * 6;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 1 + 0.08 * Math.sin(x * 4 + ph) * Math.cos(z * 3 + ph);
    pos.setXYZ(i, x * w * k, y * h * k, z * d * k);
  }
  geo.computeVertexNormals();
  return geo;
};

/** a pine: tapered trunk, tiers of individual drooping branches with needle pads and snow on top. Returns the three
 *  geometries (bark, needles, snow) in world space so the forest can be merged into three meshes. */
const pineGeos = (x: number, z: number, h: number, seed: number, snowy: number) => {
  const R = rng(seed), bark: THREE.BufferGeometry[] = [], needles: THREE.BufferGeometry[] = [], snow: THREE.BufferGeometry[] = [];
  const put = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry, m: THREE.Matrix4) => { g.applyMatrix4(m); list.push(g); };
  const M = (px: number, py: number, pz: number, rx: number, ry: number, rz: number, s = new THREE.Vector3(1, 1, 1)) =>
    new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YZX")), s);
  put(bark, new THREE.CylinderGeometry(0.12 * h * 0.08 + 0.08, 0.16 * h * 0.08 + 0.35, h, 9), M(x, h / 2, z, 0, 0, 0));
  const tiers = Math.round(h / 1.6);
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers, y = h * (0.22 + 0.74 * u), reach = (1 - u) * h * 0.32 + 0.6, nb = Math.max(4, Math.round(9 - u * 5));
    for (let b = 0; b < nb; b++) {
      const yaw = (b / nb) * Math.PI * 2 + t * 0.7 + R() * 0.4, droop = 0.25 + R() * 0.2, L = reach * (0.8 + R() * 0.35);
      // the bare branch
      const br = new THREE.CylinderGeometry(0.03, 0.08, L * 0.8, 5); br.translate(0, L * 0.4, 0);
      put(bark, br, M(x, y, z, 0, yaw, -(Math.PI / 2 - droop)));
      // needle fan: a main spray along the branch and side sprays, each a lumpy flattened ellipsoid drooping at the tip
      const spray = (len: number, wid: number, off: number, side: number, s2: number) => {
        const sp = new THREE.SphereGeometry(1, 10, 6), ps = sp.getAttribute("position"), rr = rng(s2);
        for (let k = 0; k < ps.count; k++) { const px = ps.getX(k), j = 0.82 + rr() * 0.3; ps.setXYZ(k, px * j, ps.getY(k) * j - 0.35 * Math.max(0, px) ** 2, ps.getZ(k) * j); }
        sp.scale(len, 0.17, wid); sp.translate(off + len * 0.95, 0, 0); sp.rotateY(side); sp.computeVertexNormals();
        return sp;
      };
      put(needles, spray(L * 0.5, L * 0.2, 0, 0, seed + b * 7 + t), M(x, y, z, 0, yaw, droop * 0.8));
      for (const sd of [-0.45, 0.45]) put(needles, spray(L * 0.3, L * 0.13, L * 0.25, sd, seed + b * 11 + t), M(x, y - 0.05, z, 0, yaw, droop * 0.9));
      // snow resting on the spray
      if (R() < snowy) {
        const sn = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2); sn.scale(L * 0.36, 0.16, L * 0.15); sn.translate(L * 0.45, 0.1, 0);
        put(snow, sn, M(x, y, z, 0, yaw, droop * 0.8));
      }
    }
  }
  const top = new THREE.ConeGeometry(0.45, 1.8, 9); put(needles, top, M(x, h + 0.4, z, 0, 0, 0));
  const tsn = new THREE.ConeGeometry(0.3, 0.6, 7); put(snow, tsn, M(x, h + 0.75, z, 0, 0, 0));
  return { bark, needles, snow };
};

/** a timber longhouse along local X (length L), doorway on +Z. Returns placed effects (smoke). */
const longhouse = (scene: THREE.Scene, o: { x: number; z: number; yaw: number; L: number; seed: number; lit: number; smoke: boolean; mats: Mats }) => {
  const g = new THREE.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.yaw; scene.add(g);
  const { L, mats } = o, W = 9, H = 3.4, R = rng(o.seed);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) => {
    const mesh = shade(new THREE.Mesh(geo, m)); mesh.position.set(...p); mesh.rotation.set(...r); g.add(mesh); return mesh;
  };
  // stone footing and plank walls (front, back, gable ends)
  add(new THREE.BoxGeometry(L + 0.6, 0.8, W + 0.6), mats.footing, [0, 0.4, 0]);
  for (const sz of [-1, 1]) add(new THREE.BoxGeometry(L, H, 0.4), mats.planks, [0, 0.8 + H / 2, sz * (W / 2 - 0.2)]);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.4, H, W), mats.planks, [sx * (L / 2 - 0.2), 0.8 + H / 2, 0]);
  // corner and wall posts
  for (let i = 0; i <= Math.round(L / 4); i++) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.45, H + 0.2, 0.45), mats.post, [-L / 2 + (i * L) / Math.round(L / 4), 0.8 + H / 2, sz * (W / 2 - 0.05)]);
  // gable triangles
  const rise = 5.6, gab = new THREE.Shape(); gab.moveTo(-W / 2, 0); gab.lineTo(W / 2, 0); gab.lineTo(0, rise); gab.closePath();
  for (const sx of [-1, 1]) { const m = add(new THREE.ExtrudeGeometry(gab, { depth: 0.35, bevelEnabled: false }), mats.planks, [sx * (L / 2 - 0.2) - 0.17, 0.8 + H, 0], [0, Math.PI / 2, 0]); m.scale.set(1, 1, 1); }
  // roof: two thick thatched slopes with overhang, a snow layer on each, icicles on the eaves
  const slope = Math.atan2(rise, W / 2), len = Math.hypot(rise, W / 2) + 1.6;
  for (const sz of [-1, 1]) {
    const cy = 0.8 + H + rise / 2 - 0.35, cz = sz * (W / 4 + 0.4);
    add(new THREE.BoxGeometry(L + 2.2, 0.6, len), mats.thatch, [0, cy, cz], [sz * slope, 0, 0]);
    const sn = add(new THREE.BoxGeometry(L + 2.4, 0.35, len - 0.2), mats.snow, [0, cy + 0.42 * Math.cos(slope), cz - sz * 0.42 * Math.sin(slope)], [sz * slope, 0, 0]);
    sn.castShadow = false;
    // rounded snow lip along the eave
    const ey = 0.8 + H - 0.55, ez = sz * (W / 2 + 1.05);
    const lip = new THREE.CapsuleGeometry(0.28, L + 1.8, 4, 12); lip.rotateZ(Math.PI / 2); // a soft rounded roll of snow on the eave
    add(lip, mats.snow, [0, ey + 0.42, ez - sz * 0.05]).scale.set(1, 0.7, 1.15);
    for (let k = 0; k < 7; k++) add(drift(0.9 + R() * 0.8, 0.22 + R() * 0.12, 0.35, o.seed + k * 5 + sz), mats.snow, [-L / 2 + ((k + 0.5) * L) / 7 + (R() - 0.5), ey + 0.55, ez - sz * 0.1]); // lumps on it
    for (let i = 0; i < Math.round(L * 1.4); i++) { // icicles
      const ih = 0.25 + R() * 0.7, ic = add(new THREE.ConeGeometry(0.07, ih, 5), mats.ice, [-L / 2 - 0.8 + R() * (L + 1.6), ey + 0.05 - ih / 2, ez + 0.1], [Math.PI, 0, 0]);
      ic.castShadow = false;
    }
  }
  // ridge beam with crossed carved dragon-head gable boards at both ends
  const ridgeY = 0.8 + H + rise + 0.05;
  add(new THREE.CylinderGeometry(0.35, 0.35, L + 2.4, 10), mats.snow, [0, ridgeY + 0.2, 0], [0, 0, Math.PI / 2]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // a carved barge board: runs up the roof edge, crosses the other at the ridge and rises into a dragon's neck and head
    const gx = sx * (L / 2 + 1.05), V = (y: number, z: number) => new THREE.Vector3(gx, y, z);
    const pts = [V(ridgeY - 2.6, sz * 2.4), V(ridgeY - 1.0, sz * 0.9), V(ridgeY + 0.4, -sz * 0.35), V(ridgeY + 1.6, -sz * 1.0), V(ridgeY + 2.3, -sz * 0.7), V(ridgeY + 2.45, -sz * 0.05)];
    add(taperTube(pts, [0.2, 0.19, 0.17, 0.15, 0.14, 0.13], 8), mats.carve, [0, 0, 0]);
    const hd = add(new THREE.BoxGeometry(0.3, 0.38, 0.75), mats.carve, [gx, ridgeY + 2.45, sz * 0.3], [0, 0, 0]);
    hd.rotation.x = sz * 0.25;
    add(new THREE.ConeGeometry(0.15, 0.45, 4), mats.carve, [gx, ridgeY + 2.42, sz * 0.85], [sz * Math.PI / 2, Math.PI / 4, 0]); // snout
    for (const e of [-1, 1]) add(new THREE.SphereGeometry(0.05, 6, 4), mats.glow, [gx + e * 0.16, ridgeY + 2.55, sz * 0.45]); // eyes
    add(new THREE.ConeGeometry(0.07, 0.35, 4), mats.carve, [gx, ridgeY + 2.75, sz * 0.05], [-sz * 0.6, 0, 0]); // ear
  }
  // door: dark planked door, frame, iron straps; a warm glow when lit
  const front = W / 2 + 0.02;
  add(new THREE.BoxGeometry(2.5, 3.3, 0.3), mats.post, [0, 0.8 + 1.6, front]);
  const door = add(new THREE.BoxGeometry(1.9, 2.9, 0.12), o.lit > 0 ? mats.glow : mats.door, [0, 0.8 + 1.45, front + 0.12]);
  if (o.lit <= 0) for (const y of [0.8 + 0.6, 0.8 + 2.3]) add(new THREE.BoxGeometry(1.6, 0.12, 0.05), mats.iron, [0, y, front + 0.2]);
  void door;
  // shuttered windows
  for (const wx of [-L / 3.2, L / 3.2]) {
    add(new THREE.BoxGeometry(1.3, 1.0, 0.12), o.lit > 0 ? mats.glow : mats.dark, [wx, 0.8 + 2.3, front + 0.08]);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.62, 1.1, 0.1), mats.door, [wx + s * 1.0, 0.8 + 2.3, front + 0.14], [0, s * 0.35, 0]);
  }
  // shields hung on the front wall
  const nS = Math.max(2, Math.round(L / 4));
  for (let i = 0; i < nS; i++) {
    const sx = -L / 2 + 1.4 + (i * (L - 2.8)) / Math.max(1, nS - 1);
    if (Math.abs(sx) < 2.2 || Math.abs(Math.abs(sx) - L / 3.2) < 1.6) continue;
    const m = add(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 24), [mats.shieldRim, mats.shields[(o.seed + i) % mats.shields.length], mats.shieldRim] as unknown as THREE.Material, [sx, 0.8 + 2.2, front + 0.12], [Math.PI / 2, 0, 0]);
    void m;
    add(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mats.iron, [sx, 0.8 + 2.2, front + 0.18], [Math.PI / 2, 0, 0]);
  }
  // firewood stack against a gable end, with snow on top
  const fx = L / 2 + 1.1;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r % 2); i++) add(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 8), mats.log, [fx, 0.25 + r * 0.42, -2.4 + i * 0.46 + (r % 2) * 0.23], [0, 0, Math.PI / 2]);
  add(drift(0.9, 0.25, 1.5, o.seed), mats.snow, [fx, 0.25 + 4 * 0.42 - 0.1, -1.2]);
  // snow drifts banked against the walls
  for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) add(drift(L / 5, 0.7 + R() * 0.5, 1.2, o.seed + i * 3 + sz), mats.snow, [-L / 3 + (i * L) / 3, 0, sz * (W / 2 + 0.6)]);
  // barrels by the door
  for (const bx of [-2.0, 2.0]) {
    if (R() < 0.4) continue;
    add(new THREE.CylinderGeometry(0.55, 0.5, 1.2, 14), mats.barrel, [bx, 0.6, front + 0.9]);
    for (const y of [0.25, 0.95]) add(new THREE.TorusGeometry(0.56, 0.04, 6, 20), mats.iron, [bx, y, front + 0.9], [Math.PI / 2, 0, 0]);
    add(drift(0.5, 0.15, 0.5, o.seed + 9), mats.snow, [bx, 1.2, front + 0.9]);
  }
  const fx2: Vfx[] = [];
  if (o.smoke) { // smoke from the roof hole
    const w = new THREE.Vector3(L * 0.15, ridgeY + 0.6, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.yaw).add(new THREE.Vector3(o.x, 0, o.z));
    const s = vfx.get("steam")({ pos: [w.x, w.y, w.z], count: 9, spread: 1.2, rise: 9, size: 4, period: 150, color: "#c9ccd4", opacity: 0.35 }, o.seed);
    scene.add(s.object); fx2.push(s);
  }
  return fx2;
};

type Mats = Record<"planks" | "post" | "footing" | "thatch" | "snow" | "ice" | "carve" | "door" | "dark" | "glow" | "iron" | "log" | "barrel" | "shieldRim", THREE.Material> & { shields: THREE.Material[] };

// ------------------------------------------------------------------ the set
export const buildVikingVillage = (scene: THREE.Scene, p: VikingVillageParams, seed: number): Vfx[] => {
  const R = rng(seed + 101), fx: Vfx[] = [];
  const snowMat = new THREE.MeshStandardMaterial({ map: ctex(snowCanvas(seed + 1, 512), [3, 3]), roughness: 0.75 });
  const mats: Mats = {
    planks: plankMaterial("#6b4a30", seed + 3, [1.2, 1]),
    post: new THREE.MeshStandardMaterial({ map: barkTex(seed + 4), color: "#8a6a50", roughness: 0.9 }),
    footing: rubbleMaterial({ seed: seed + 5, light: "#8a8a8c", dark: "#55565a", mortar: "#2e2e30", repeat: [6, 1], cells: 14, strength: 4 }).material,
    thatch: new THREE.MeshStandardMaterial({ map: ctex(thatchCanvas(seed + 6), [3, 2]), roughness: 0.95 }),
    snow: snowMat,
    ice: new THREE.MeshStandardMaterial({ color: "#d8ecff", roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }),
    carve: new THREE.MeshStandardMaterial({ color: "#4a2e1a", roughness: 0.8 }),
    door: plankMaterial("#3e2a1a", seed + 7, [0.5, 1]),
    dark: new THREE.MeshStandardMaterial({ color: "#14100c", roughness: 1 }),
    glow: new THREE.MeshStandardMaterial({ color: "#ffb45a", emissive: "#ff9a3a", emissiveIntensity: 1.6 * Math.max(0.3, p.lit) }),
    iron: ironMat(),
    log: new THREE.MeshStandardMaterial({ map: barkTex(seed + 8), color: "#a08060", roughness: 0.9 }),
    barrel: plankMaterial("#7a5434", seed + 9, [2, 0.6]),
    shieldRim: new THREE.MeshStandardMaterial({ color: "#5a4a3a", roughness: 0.7 }),
    shields: [0, 1, 2, 3, 4].map((i) => new THREE.MeshStandardMaterial({ map: shieldTex(i), roughness: 0.75 })),
  };

  // ground: snow everywhere, a trampled slush street and square
  const ground = shade(new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 1, 1), groundRelief(snowCanvas(seed, 1024), seed + 2, { repeat: [60, 60], strength: 1.2, roughness: 0.8, cells: 48 })));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const slush = ctex(slushCanvas(seed + 3), [2, 8]);
  const fade = (() => { const { c, g } = canvas(256, 64); const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "#000"); gr.addColorStop(0.18, "#fff"); gr.addColorStop(0.82, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); const t = new THREE.CanvasTexture(c); return t; })();
  const path = new THREE.Mesh(new THREE.PlaneGeometry(p.street * 1.2, -p.shoreZ + 30), new THREE.MeshStandardMaterial({ map: slush, alphaMap: fade, transparent: true, roughness: 0.6, depthWrite: false }));
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.02, (p.shoreZ + 30) / 2 - 5); path.receiveShadow = true; scene.add(path);
  const square = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshStandardMaterial({ map: ctex(slushCanvas(seed + 4), [2, 2]), alphaMap: (() => { const { c, g } = canvas(128, 128); const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), transparent: true, roughness: 0.6, depthWrite: false }));
  square.rotation.x = -Math.PI / 2; square.position.y = 0.03; square.receiveShadow = true; scene.add(square);

  // longhouses in two rows along the street, gable ends to the street alternating with long sides
  const spacing = 20;
  for (const side of [-1, 1]) for (let i = 0; i < p.houses; i++) {
    const L = 14 + R() * 6, z = -10 - i * spacing - (side > 0 ? 6 : 0);
    fx.push(...longhouse(scene, { x: side * (p.street + 5.2), z, yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2, L, seed: seed + i * 13 + (side > 0 ? 7 : 0), lit: p.lit, smoke: p.smoke && i < 2, mats }));
  }
  // a big longhouse closing the square behind the camera side, and one far down by the shore
  fx.push(...longhouse(scene, { x: -26, z: 18, yaw: Math.PI / 2.6, L: 18, seed: seed + 91, lit: p.lit, smoke: false, mats }));
  fx.push(...longhouse(scene, { x: 24, z: 16, yaw: -Math.PI / 2.4, L: 16, seed: seed + 93, lit: p.lit, smoke: false, mats }));

  // wattle fences with snow along the street edges
  const stake = new THREE.CylinderGeometry(0.1, 0.12, 1.8, 6);
  for (const side of [-1, 1]) for (let z = 4; z > p.shoreZ + 14; z -= 1.2) {
    if (Math.abs(((z + 10) % spacing)) < 3) continue;
    const s = shade(new THREE.Mesh(stake, mats.post)); s.position.set(side * (p.street - 0.5), 0.9, z); s.rotation.z = (R() - 0.5) * 0.12; scene.add(s);
    if (R() < 0.8) { const cap = new THREE.Mesh(drift(0.2, 0.12, 0.2, z), snowMat); cap.position.set(side * (p.street - 0.5), 1.78, z); scene.add(cap); }
  }
  for (const side of [-1, 1]) for (const y of [0.55, 1.2]) {
    const rail = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, -p.shoreZ - 18, 6), mats.post));
    rail.rotation.x = Math.PI / 2; rail.position.set(side * (p.street - 0.5), y, (4 + p.shoreZ + 14) / 2); scene.add(rail);
  }

  // props round the square: a rune stone, a fire pit, a weapon rack, barrels and sleds
  const rune = (() => { const { c, g } = canvas(256, 512); const n = noiseCanvas({ size: 256, seed: seed + 30, dark: "#5c5f63", light: "#9a9ea4", baseCells: 8, octaves: 4, contrast: 1.3, grain: 0.3 }); g.drawImage(n, 0, 0, 256, 512);
    g.strokeStyle = "#b3262e"; g.lineWidth = 10; g.beginPath(); g.moveTo(60, 470); g.bezierCurveTo(10, 300, 70, 80, 128, 40); g.bezierCurveTo(186, 80, 246, 300, 196, 470); g.stroke();
    g.fillStyle = "#3a2a20"; g.font = "bold 40px serif"; const runes = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃ"; for (let i = 0; i < 8; i++) g.fillText(runes[i % runes.length], 110, 120 + i * 42);
    return ctex(c); })();
  const stone = shade(new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.2, 0.7, 2, 4, 1), new THREE.MeshStandardMaterial({ map: rune, roughness: 0.9 })));
  stone.position.set(-6.5, 2.1, -4); stone.rotation.y = 0.5; scene.add(stone);
  const cap = new THREE.Mesh(drift(0.85, 0.25, 0.4, 5), snowMat); cap.position.set(-6.5, 4.2, -4); cap.rotation.y = 0.5; scene.add(cap);
  if (p.fire) { // fire pit ringed with stones
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, b = shade(new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), mats.footing)); b.position.set(7 + Math.cos(a) * 1.3, 0.25, -6 + Math.sin(a) * 1.3); b.rotation.set(a, a * 2, 0); scene.add(b); }
    for (let i = 0; i < 4; i++) { const l = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 7), mats.log)); l.position.set(7, 0.25, -6); l.rotation.set(Math.PI / 2, (i * Math.PI) / 4, 0.3); scene.add(l); }
    const f = vfx.get("flame")({ pos: [7, 0.4, -6], size: 1.6, light: 6 }, seed + 77); scene.add(f.object); fx.push(f);
  }
  for (const [x, z] of [[-8, 4], [8.5, 3], [5, -12]] as const) { // weapon racks with spears and axes
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R() * 0.6 - 0.3; scene.add(g);
    for (const sx of [-1, 1]) { const post = shade(new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 0.2), mats.post)); post.position.set(sx * 1.2, 1, 0); g.add(post); }
    const bar = shade(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.18), mats.post)); bar.position.y = 1.7; g.add(bar);
    for (let i = 0; i < 4; i++) {
      const sp = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5), mats.post)); sp.position.set(-0.9 + i * 0.6, 1.3, 0.15); sp.rotation.x = -0.25; g.add(sp);
      const tip = shade(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 4), mats.iron)); tip.position.set(-0.9 + i * 0.6, 2.75, 0.5); tip.rotation.x = -0.25; g.add(tip);
    }
  }

  // street life: barrels, crates, a hay pile, a sled, torches on posts, drying fish racks
  const crateMat = plankMaterial("#8a6440", seed + 60, [0.5, 0.5]);
  const hay = new THREE.MeshStandardMaterial({ map: ctex(thatchCanvas(seed + 61), [1, 1]), roughness: 1 });
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, z = -6 - i * 6 - R() * 3, x = side * (p.street - 2 - R() * 1.5);
    const kind = Math.floor(R() * 4);
    if (kind === 0) { const c = shade(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 1.2), crateMat)); c.position.set(x, 0.55, z); c.rotation.y = R(); scene.add(c); const c2 = shade(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), crateMat)); c2.position.set(x + 0.1, 1.5, z); c2.rotation.y = R(); scene.add(c2); const sn = new THREE.Mesh(drift(0.45, 0.12, 0.45, i), snowMat); sn.position.set(x + 0.1, 1.9, z); scene.add(sn); }
    if (kind === 1) for (let b = 0; b < 3; b++) { const br = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 1.1, 14), mats.barrel)); br.position.set(x + (b - 1) * 1.05, 0.55, z + (b % 2) * 0.4); scene.add(br); for (const y of [0.2, 0.9]) { const hp = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.035, 6, 18), mats.iron); hp.position.set(x + (b - 1) * 1.05, y, z + (b % 2) * 0.4); hp.rotation.x = Math.PI / 2; scene.add(hp); } }
    if (kind === 2) { const h = shade(new THREE.Mesh(drift(1.4, 1.2, 1.1, i + 40), hay)); h.position.set(x, 0, z); scene.add(h); const sn = new THREE.Mesh(drift(1.2, 0.35, 0.9, i + 41), snowMat); sn.position.set(x, 1.0, z); scene.add(sn); }
    if (kind === 3) { // sled: two curved runners and a slatted bed
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R() * 0.5; scene.add(g);
      for (const sx of [-0.55, 0.55]) g.add(shade(new THREE.Mesh(taperTube([new THREE.Vector3(sx, 0.1, -1.3), new THREE.Vector3(sx, 0.08, 1.0), new THREE.Vector3(sx, 0.4, 1.45), new THREE.Vector3(sx, 0.75, 1.3)], [0.06, 0.06, 0.06, 0.05], 6), mats.post)));
      const bed = shade(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 2.2), crateMat)); bed.position.set(0, 0.5, 0); g.add(bed);
      for (const sz of [-0.8, 0, 0.8]) for (const sx of [-0.55, 0.55]) { const l = shade(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.08), mats.post)); l.position.set(sx, 0.28, sz); g.add(l); }
    }
  }
  for (const [x, z] of [[-(p.street - 1), -2], [p.street - 1, -3], [-(p.street - 1), -30], [p.street - 1, -32]] as const) { // torch posts
    const post = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.4, 7), mats.post)); post.position.set(x, 1.7, z); scene.add(post);
    const bowl = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.2, 0.4, 10), mats.iron)); bowl.position.set(x, 3.55, z); scene.add(bowl);
    if (p.lit > 0 || p.fire) { const f = vfx.get("flame")({ pos: [x, 3.7, z], size: 0.8, light: p.lit > 0 ? 5 : 0 }, seed + Math.round(z)); scene.add(f.object); fx.push(f); }
  }
  for (const [x, z] of [[-8, -58], [10, -60]] as const) { // fish drying racks near the shore
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (const sx of [-1.8, 1.8]) for (const sz of [-0.5, 0.5]) { const leg = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 6), mats.post)); leg.position.set(sx, 1.4, sz * 0.8); leg.rotation.x = sz * 0.4; g.add(leg); }
    const bar = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4, 6), mats.post)); bar.rotation.z = Math.PI / 2; bar.position.y = 2.6; g.add(bar);
    const fishM = new THREE.MeshStandardMaterial({ color: "#a8a090", roughness: 0.6, metalness: 0.2 });
    for (let i = 0; i < 9; i++) { const f = shade(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 6), fishM)); f.position.set(-1.6 + i * 0.4, 2.1, 0); f.scale.set(1, 1, 0.35); f.rotation.x = Math.PI; g.add(f); }
  }

  // shore: a strip of dark wet stones, a wooden jetty, the fjord water and floating ice
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 400), new THREE.MeshStandardMaterial({ map: ctex(noiseCanvas({ size: 512, seed: seed + 40, dark: "#1c2c3c", light: "#3e5a72", baseCells: 20, octaves: 4, contrast: 1.2, grain: 0.1 }), [30, 14]), roughness: 0.25, metalness: 0.3 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.15, p.shoreZ - 200); water.receiveShadow = true; scene.add(water);
  const beach = shade(new THREE.Mesh(new THREE.PlaneGeometry(900, 10), groundRelief(noiseCanvas({ size: 512, seed: seed + 41, dark: "#2a2c30", light: "#7a7c80", baseCells: 64, octaves: 3, contrast: 1.8, grain: 0.5 }), seed + 43, { repeat: [90, 1], strength: 3, roughness: 0.5, cells: 80 })));
  beach.rotation.x = -Math.PI / 2; beach.position.set(0, 0.08, p.shoreZ + 2); scene.add(beach);
  for (let i = 0; i < 26; i++) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(1 + R() * 2.5, 1.2 + R() * 2.5, 0.3, 7), snowMat); fl.position.set((R() - 0.5) * 160, 0.2, p.shoreZ - 8 - R() * 90); fl.rotation.y = R() * 3; fl.receiveShadow = true; scene.add(fl); }
  const jetty = new THREE.Group(); jetty.position.set(4, 0, p.shoreZ); scene.add(jetty);
  const deck = shade(new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 26), plankMaterial("#5a4230", seed + 42, [0.6, 4]))); deck.rotation.y = Math.PI / 2; deck.position.set(0, 1.0, -12); deck.rotation.set(0, 0, 0); jetty.add(deck);
  for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) { const pile = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 3, 8), mats.post)); pile.position.set(sx * 1.9, 0.3, -i * 4); jetty.add(pile); }
  const deckSnow = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 25), snowMat); deckSnow.position.set(0, 1.2, -12); jetty.add(deckSnow);

  // far side of the fjord: dark rock mountains with snow caps, layered for depth
  // rock faces with snow gullies: the snow follows the ridges (where the slope faces up) and thins out lower down
  const rockTex = ctex(noiseCanvas({ size: 512, seed: seed + 50, dark: "#a4aab4", light: "#ffffff", baseCells: 16, octaves: 5, contrast: 1.4, grain: 0.2 }), [4, 3]);
  const mtnRock = new THREE.MeshStandardMaterial({ vertexColors: true, map: rockTex, roughness: 0.95, flatShading: true, fog: false }); // own aerial haze below
  const ridgeN = (a: number, s: number) => 0.5 + 0.5 * Math.sin(a * 5 + s) * Math.sin(a * 3 - s * 2);
  for (let i = 0; i < 18; i++) {
    const far = i % 2, r = (far ? 70 : 45) + R() * 40, h = (far ? 95 : 55) + R() * 50, geo = new THREE.ConeGeometry(r, h, 28, 14);
    const pos = geo.getAttribute("position"), col: number[] = [], sd = R() * 10, snowLine = 0.5 + R() * 0.15;
    const v = new THREE.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.set(pos.getX(k), pos.getY(k), pos.getZ(k));
      const t = (v.y + h / 2) / h, a = Math.atan2(v.z, v.x), rid = ridgeN(a, sd);
      if (t < 0.995) { // ridges and gullies, ragged
        const k2 = 0.78 + 0.38 * rid + 0.1 * Math.sin(t * 23 + a * 7 + sd);
        v.x *= k2; v.z *= k2; v.y += Math.sin(a * 9 + t * 11 + sd) * 2.5 * (1 - t);
      }
      pos.setXYZ(k, v.x, v.y, v.z);
      const snowy = t > snowLine - 0.25 * rid ? 1 : 0, c = new THREE.Color(snowy ? "#f4f7fc" : rid > 0.55 ? "#5c6270" : "#3c424e");
      if (!snowy) c.multiplyScalar(0.85 + 0.15 * t);
      c.lerp(new THREE.Color("#b8c8de"), far ? 0.5 : 0.32); // aerial perspective: distant rock turns blue-grey
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mtnRock); m.position.set(-330 + i * 38 + (R() - 0.5) * 20, h / 2 - 10, p.shoreZ - (far ? 260 : 170) - R() * 60); m.rotation.y = R() * 3; m.receiveShadow = true; scene.add(m);
  }

  // forest: pines behind the houses and round the village, merged into three meshes
  const bark: THREE.BufferGeometry[] = [], needles: THREE.BufferGeometry[] = [], snowG: THREE.BufferGeometry[] = [];
  let placed = 0, tries = 0;
  while (placed < p.trees && tries < p.trees * 20) {
    tries++;
    const x = (R() - 0.5) * 220, z = 60 - R() * (100 - p.shoreZ * 0.4);
    if (Math.abs(x) < p.street + 16 && z < 30 && z > p.shoreZ - 2) continue; // keep the village and street clear
    if (z < p.shoreZ + 4) continue;
    if (Math.hypot(x, z) < 34) continue;
    const t = pineGeos(x, z, 9 + R() * 9, seed + placed * 31, 0.75);
    bark.push(...t.bark); needles.push(...t.needles); snowG.push(...t.snow); placed++;
  }
  // a few close pines framing the square
  for (const [x, z, h] of [[-15, 8, 11], [16, 7, 13], [-17, -40, 12], [18, -46, 10]] as const) {
    const t = pineGeos(x, z, h, seed + x * 3 + z, 0.85); bark.push(...t.bark); needles.push(...t.needles); snowG.push(...t.snow);
  }
  const strip = (gs: THREE.BufferGeometry[]) => gs.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k); return n; });
  const nMat = new THREE.MeshStandardMaterial({ map: needleTex(), roughness: 0.9, side: THREE.DoubleSide });
  for (const [gs, m] of [[bark, mats.post], [needles, nMat], [snowG, snowMat]] as const) {
    if (!gs.length) continue;
    const merged = mergeGeometries(strip(gs as THREE.BufferGeometry[]), false);
    if (merged) scene.add(shade(new THREE.Mesh(merged, m)));
  }
  // snow drifts and boulders scattered round the edges
  for (let i = 0; i < 40; i++) {
    const x = (R() - 0.5) * 120, z = 40 - R() * 100;
    if (Math.abs(x) < p.street - 1 && z < 20) continue;
    const d = new THREE.Mesh(drift(2 + R() * 4, 0.5 + R() * 1.2, 1.5 + R() * 3, i), snowMat); d.position.set(x, 0, z); d.rotation.y = R() * 3; d.receiveShadow = true; d.castShadow = true; scene.add(d);
  }
  return fx;
};
