// SET: the Colosseum.
//   "view": "inside"   a round sand arena (radius `radius`) around the origin, a podium wall with gates, stepped
//                      stone seating packed with block spectators, an emperor's box with purple drapes on the -Z side,
//                      and the arcaded top wall. Optional torches along the podium wall (`torches`: true) for night.
//                      Stand actors near the origin; the camera can be anywhere inside the podium wall.
//   "view": "outside"  the arcaded outer wall (three storeys of arches) seen from a paved plaza; the wall's centre is
//                      at (0, -outerRadius - 20): stand actors near the origin with the building behind them (-Z).
// Spectators wave when `cheer` > 0 (a pure function of the frame).
import * as THREE from "three";
import { rng } from "../core/rng";
import { vfx, type Vfx } from "../vfx";

export type ColosseumParams = {
  view: "inside" | "outside";
  radius: number;          // arena floor radius
  podium: number;          // podium wall height
  tiers: number; tierDepth: number; tierRise: number;
  stone: string; stoneDark: string; sand: string; drape: string;
  crowd: number;           // 0..1 fraction of seats filled
  cheer: number;           // 0..1 how much the crowd waves
  torches: boolean;
  outerRadius: number;
};
export const COLOSSEUM_DEFAULTS: ColosseumParams = {
  view: "inside", radius: 34, podium: 4.5, tiers: 7, tierDepth: 3.2, tierRise: 2.6,
  stone: "#dccba6", stoneDark: "#a8916a", sand: "#d9bf8c", drape: "#5b2a86",
  crowd: 0.9, cheer: 0, torches: false, outerRadius: 70,
};

const SHIRTS = ["#e9e1cf", "#c2633a", "#d6a548", "#7d8a4a", "#a8452f", "#d8cfb8", "#8a6a9a", "#6a85a0", "#efeadc", "#b88a5a"];
const SKINS = ["#e8c6a2", "#d7a07c", "#c98f66", "#a87150", "#f0d2b4", "#8d5a3b"];
const at = (m: THREE.Mesh, x: number, y: number, z: number) => { m.position.set(x, y, z); return m; };
const shade = <T extends THREE.Object3D>(m: T) => { m.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return m; };
const mat = (c: string, rough = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });

/** travertine blocks: warm pitted stone in courses, weathered darker toward the bottom */
const stoneCanvas = new Map<string, HTMLCanvasElement>();
const travertine = (base: string, repeat: [number, number], seed: number, rows = 4, cols = 4) => {
  const key = `${base}${seed}${rows}${cols}`;
  let c = stoneCanvas.get(key);
  if (!c) {
    const S = 512; c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d")!, r = rng(seed), col = new THREE.Color(base), tmp = new THREE.Color(), h = S / rows, w = S / cols;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * w / 2;
      for (let x = -w; x < S + w; x += w) {
        tmp.copy(col).multiplyScalar(0.86 + r() * 0.2); g.fillStyle = `#${tmp.getHexString()}`; g.fillRect(x + off, row * h, w, h);
      }
    }
    for (let i = 0; i < 2600; i++) { // pits and grain
      tmp.copy(col).multiplyScalar(0.55 + r() * 0.3); g.fillStyle = `#${tmp.getHexString()}`;
      g.fillRect(r() * S, r() * S, 1 + r() * 5, 1 + r() * 1.6);
    }
    for (let i = 0; i < 900; i++) { tmp.copy(col).multiplyScalar(1.08 + r() * 0.1); g.fillStyle = `#${tmp.getHexString()}`; g.fillRect(r() * S, r() * S, 2 + r() * 6, 1); }
    g.strokeStyle = "rgba(60,46,32,0.55)"; g.lineWidth = 3;
    for (let row = 0; row <= rows; row++) { g.beginPath(); g.moveTo(0, row * h); g.lineTo(S, row * h); g.stroke(); }
    for (let row = 0; row < rows; row++) for (let x = (row % 2) * w / 2; x <= S; x += w) { g.beginPath(); g.moveTo(x, row * h); g.lineTo(x, row * h + h); g.stroke(); }
    const grad = g.createLinearGradient(0, 0, 0, S); grad.addColorStop(0, "rgba(40,30,20,0)"); grad.addColorStop(1, "rgba(40,30,20,0.18)");
    g.fillStyle = grad; g.fillRect(0, 0, S, S);
    stoneCanvas.set(key, c);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 });
};

/** a canvas with speckled sand */
const sandTexture = (base: string, seed: number) => {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!, r = rng(seed), col = new THREE.Color(base), tmp = new THREE.Color();
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) {
    tmp.copy(col).multiplyScalar(0.8 + r() * 0.35);
    g.fillStyle = `#${tmp.getHexString()}`;
    const s = 1 + r() * 3; g.fillRect(r() * S, r() * S, s, s);
  }
  for (let i = 0; i < 60; i++) { // rake marks
    g.strokeStyle = `rgba(120,90,50,${0.05 + r() * 0.06})`; g.lineWidth = 2 + r() * 4;
    g.beginPath(); const y = r() * S; g.moveTo(0, y); g.bezierCurveTo(S * 0.3, y + (r() - 0.5) * 60, S * 0.6, y + (r() - 0.5) * 60, S, y + (r() - 0.5) * 40); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** a ring of arches on a cylinder wall: dark recessed boxes facing `inward` or outward */
const arcade = (grp: THREE.Group, radius: number, y0: number, h: number, count: number, inward: boolean, dark: THREE.Material, pier: THREE.Material) => {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2, x = Math.sin(a) * radius, z = Math.cos(a) * radius;
    const w = (Math.PI * 2 * radius) / count;
    const hole = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, h * 0.7, 0.6), dark);
    hole.position.set(x, y0 + h * 0.4, z); hole.rotation.y = a; grp.add(hole);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.275, w * 0.275, 0.62, 16), dark);
    top.rotation.x = Math.PI / 2;
    const holder = new THREE.Group(); holder.position.set(x, y0 + h * 0.75, z); holder.rotation.y = a; holder.add(top);
    grp.add(holder);
    const col = new THREE.Mesh(new THREE.BoxGeometry(w * 0.14, h * 0.95, 0.5), pier);
    const b = a + Math.PI / count;
    col.position.set(Math.sin(b) * (radius + (inward ? -0.3 : 0.3)), y0 + h * 0.48, Math.cos(b) * (radius + (inward ? -0.3 : 0.3)));
    col.rotation.y = b; grp.add(col);
  }
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.5, radius + 0.5, 0.6, 96, 1, true), pier);
  cornice.position.y = y0 + h; (cornice.material as THREE.Material).side = THREE.DoubleSide; grp.add(cornice);
};

export const buildColosseum = (scene: THREE.Scene, P: ColosseumParams, seed: number): Vfx[] => {
  const grp = new THREE.Group(); scene.add(grp);
  const stone = mat(P.stone), stoneDark = mat(P.stoneDark), dark = mat("#2e241c", 0.95);
  const effects: Vfx[] = [];
  if (P.view === "outside") {
    // paved plaza
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), travertine("#cdbf9f", [80, 80], seed + 4, 3, 2));
    plaza.rotation.x = -Math.PI / 2; plaza.receiveShadow = true; grp.add(plaza);
    const R = P.outerRadius, cz = -R - 20, bld = new THREE.Group(); bld.position.set(0, 0, cz); grp.add(bld);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 44, 120, 1, true), travertine(P.stone, [48, 6], seed + 1));
    wall.position.y = 22; (wall.material as THREE.Material).side = THREE.DoubleSide; bld.add(wall);
    const lvl = 11;
    const pierT = travertine(P.stoneDark, [1, 2], seed + 2, 6, 2);
    for (let k = 0; k < 3; k++) arcade(bld, R + 0.1, 1 + k * lvl, lvl, 64, false, dark, pierT);
    const attic = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.3, R + 0.3, 8, 120, 1, true), travertine(P.stoneDark, [48, 1], seed + 3));
    attic.position.y = 3 * lvl + 6; bld.add(attic);
    for (let i = 0; i < 64; i++) { // small square windows in the attic
      const a = (i / 64) * Math.PI * 2 + 0.05;
      const wdw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 0.6), dark); wdw.position.set(Math.sin(a) * (R + 0.4), 3 * lvl + 6, Math.cos(a) * (R + 0.4)); wdw.rotation.y = a; bld.add(wdw);
    }
    shade(grp);
    return effects;
  }

  // ---------------- inside
  const R = P.radius;
  const sand = new THREE.Mesh(new THREE.CircleGeometry(R + 0.5, 96), new THREE.MeshStandardMaterial({ map: sandTexture(P.sand, seed), roughness: 1 }));
  sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; grp.add(sand);
  // podium wall with dark gates at +-X and +Z
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.6, R + 0.6, P.podium, 120, 1, true), travertine(P.stone, [40, 1.5], seed + 5));
  podium.position.y = P.podium / 2; (podium.material as THREE.Material).side = THREE.DoubleSide; grp.add(podium);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.3, R + 0.3, 0.5, 120, 1, true), mat("#8a3a2a"));
  band.position.y = P.podium - 0.6; grp.add(band);
  for (const a of [Math.PI / 2, -Math.PI / 2, 0]) {
    const gate = new THREE.Mesh(new THREE.BoxGeometry(5, P.podium * 0.85, 0.4), dark);
    gate.position.set(Math.sin(a) * (R + 0.25), P.podium * 0.42, Math.cos(a) * (R + 0.25)); gate.rotation.y = a; grp.add(gate);
  }
  // stepped seating: a lathe of the stair profile
  const pts: THREE.Vector2[] = [new THREE.Vector2(R + 0.6, P.podium)];
  for (let i = 0; i < P.tiers; i++) {
    const r0 = R + 0.6 + i * P.tierDepth, y = P.podium + i * P.tierRise;
    pts.push(new THREE.Vector2(r0, y + P.tierRise), new THREE.Vector2(r0 + P.tierDepth, y + P.tierRise));
  }
  const top = P.podium + P.tiers * P.tierRise, rTop = R + 0.6 + P.tiers * P.tierDepth;
  pts.push(new THREE.Vector2(rTop, 0));
  const seats = new THREE.Mesh(new THREE.LatheGeometry(pts, 120), travertine(P.stone, [80, 6], seed + 7, 2, 3)); (seats.material as THREE.Material).side = THREE.DoubleSide; grp.add(seats);
  for (let i = 0; i < P.tiers; i++) { // dark seat lines for texture
    const ln = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.62 + i * P.tierDepth, R + 0.62 + i * P.tierDepth, 0.2, 120, 1, true), stoneDark);
    ln.position.y = P.podium + (i + 1) * P.tierRise - 0.1; grp.add(ln);
  }
  // the top wall with arches facing in
  const wallH = 12, outer = new THREE.Mesh(new THREE.CylinderGeometry(rTop + 0.5, rTop + 0.5, wallH, 120, 1, true), travertine(P.stone, [60, 2.5], seed + 6));
  outer.position.y = top + wallH / 2; (outer.material as THREE.Material).side = THREE.DoubleSide; grp.add(outer);
  arcade(grp, rTop + 0.1, top + 0.5, wallH - 1.5, 56, true, dark, stoneDark);
  // emperor's box on the -Z side: a projecting platform with columns, a canopy and purple drapes over the podium
  const ex = 0, ez = -(R + 0.6);
  const drape = mat(P.drape, 0.8), gold = mat("#d4a72c", 0.5);
  const box = new THREE.Group(); box.position.set(ex, 0, ez); grp.add(box);
  box.add(at(new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 5), stone), 0, P.podium + 0.3, 1.5));
  for (let i = 0; i < 5; i++) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(2.1, P.podium - 0.3, 0.2), drape); d.position.set(-4.4 + i * 2.2, (P.podium - 0.3) / 2, 1.3 + (i % 2) * 0.1); box.add(d);
  }
  box.add(at(new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.35, 0.3), gold), 0, P.podium - 0.4, 1.5));
  for (const sx of [-5.6, 5.6]) box.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 7, 10), stone), sx, P.podium + 3.5, 3.4));
  box.add(at(new THREE.Mesh(new THREE.BoxGeometry(13, 0.5, 5.5), drape), 0, P.podium + 7.2, 1.5));

  // spectators: one instanced torso and one instanced head per seat
  const r = rng(seed + 77), seatsList: { x: number; y: number; z: number; a: number; ph: number }[] = [];
  for (let i = 0; i < P.tiers; i++) {
    const rr = R + 0.6 + i * P.tierDepth + P.tierDepth * 0.45, y = P.podium + (i + 1) * P.tierRise, n = Math.floor((Math.PI * 2 * rr) / 1.5);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + (i % 2) * 0.02;
      const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
      if (Math.abs(x - ex) < 7.5 && z < 0 && i < 3) continue;         // keep the emperor's box clear
      if (r() > P.crowd) continue;
      seatsList.push({ x, y, z, a, ph: r() * Math.PI * 2 });
    }
  }
  const torsoGeo = new THREE.BoxGeometry(1.1, 1.3, 0.7), headGeo = new THREE.BoxGeometry(0.75, 0.75, 0.75), armGeo = new THREE.BoxGeometry(0.3, 1.1, 0.3);
  const torsos = new THREE.InstancedMesh(torsoGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), seatsList.length);
  const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), seatsList.length);
  const arms = new THREE.InstancedMesh(armGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), seatsList.length);
  const c = new THREE.Color();
  seatsList.forEach((s, i) => {
    torsos.setColorAt(i, c.set(SHIRTS[Math.floor(r() * SHIRTS.length)]));
    const skin = SKINS[Math.floor(r() * SKINS.length)];
    heads.setColorAt(i, c.set(skin)); arms.setColorAt(i, c.set(skin));
  });
  for (const m of [torsos, heads, arms]) { m.castShadow = false; m.receiveShadow = true; grp.add(m); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const place = (f: number) => {
    seatsList.forEach((s, i) => {
      const wave = P.cheer > 0 ? Math.max(0, Math.sin(f * 0.35 + s.ph)) * P.cheer : 0;
      Q.setFromAxisAngle(up, s.a + Math.PI);
      const lift = wave * 0.35;
      torsos.setMatrixAt(i, M.compose(V.set(s.x, s.y + 0.65 + lift, s.z), Q, Sc));
      heads.setMatrixAt(i, M.compose(V.set(s.x, s.y + 1.7 + lift, s.z), Q, Sc));
      // one arm, raised while waving
      const side = new THREE.Vector3(Math.cos(s.a), 0, -Math.sin(s.a)).multiplyScalar(0.7);
      arms.setMatrixAt(i, M.compose(V.set(s.x + side.x, s.y + 0.9 + lift + wave * 1.3, s.z + side.z), Q, Sc));
    });
    torsos.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true;
  };
  place(0);
  if (P.cheer > 0) effects.push({ object: new THREE.Group(), update: (f) => place(f) });
  if (P.torches) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26, rr = R - 0.2;
      const f = vfx.get("flame")({ pos: [Math.sin(a) * rr, P.podium + 0.8, Math.cos(a) * rr], size: 1.4, light: i % 3 === 0 ? 8 : 0 }, seed + i * 13);
      scene.add(f.object); effects.push(f);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.2, 6), dark); post.position.set(Math.sin(a) * rr, P.podium + 0.2, Math.cos(a) * rr); grp.add(post);
    }
  }
  shade(sand); shade(podium); shade(seats); shade(box); shade(outer);
  return effects;
};
