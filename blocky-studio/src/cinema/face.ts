// Procedural face shapes for Fuse-topology heads (they have a real mouth cavity, teeth and eyelids).
// Upper and lower jaw are told apart by geodesic distance over the mesh: nearer the chin than the nose = lower.
import * as THREE from "three";
export type FaceSpec = Partial<Record<"jaw" | "blink" | "browUp" | "browDown" | "sad" | "smile" | "frown" | "wide" | "lookX" | "lookY" | "oo", number>>;
export const SHAPES = ["jaw", "blink", "browUp", "browDown", "sad", "smile", "frown", "wide", "lookX", "lookY", "oo"] as const;
export type Marks = { mouthY: number; chinY: number; noseY: number; eyes: [number, number, number][]; r: number; lipZ: number };
const S = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const eyeMarks = (eye: THREE.BufferGeometry): { c: [number, number, number][]; r: number } => {
  const p = eye.attributes.position, b = [new THREE.Box3(), new THREE.Box3()], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); b[v.x > 0 ? 0 : 1].expandByPoint(v); }
  const c = b.map((x) => x.getCenter(new THREE.Vector3())), s = b[0].getSize(new THREE.Vector3());
  return { c: c.map((x) => [x.x, x.y, x.z]), r: s.y / 2 };
};
/** adds the morph targets to a geometry in bind space; kind: skin (head/body), eye, lash */
export const faceMorphs = (geo: THREE.BufferGeometry, mk: Marks, kind: "skin" | "eye" | "lash", eyesInside = false) => {
  const P = geo.attributes.position, n = P.count, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = P.getX(i); Y[i] = P.getY(i); Z[i] = P.getZ(i); }
  const D: Record<string, Float32Array> = {}; for (const s of SHAPES) D[s] = new Float32Array(n * 3);
  const low = new Float32Array(n), tooth = new Uint8Array(n);
  if (kind === "skin") {
    // weld by position, then Dijkstra-like relaxation from chin and nose base inside the lower face
    const key = new Map<string, number>(), w = new Int32Array(n); let c = 0;
    for (let i = 0; i < n; i++) { const k = `${X[i].toFixed(2)},${Y[i].toFixed(2)},${Z[i].toFixed(2)}`; if (!key.has(k)) key.set(k, c++); w[i] = key.get(k)!; }
    const nb: Map<number, number>[] = Array.from({ length: c }, () => new Map()), ix = geo.index!, inR = (i: number) => Y[i] > mk.chinY - 9 && Y[i] < mk.noseY + 2 && Z[i] > -6;
    for (let t = 0; t < ix.count; t += 3) { const a = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; for (let e = 0; e < 3; e++) { const i = a[e], j = a[(e + 1) % 3]; if (!inR(i) || !inR(j)) continue; const l = Math.hypot(X[i] - X[j], Y[i] - Y[j], Z[i] - Z[j]); nb[w[i]].set(w[j], l); nb[w[j]].set(w[i], l); } }
    const geod = (seed: (i: number) => boolean) => { const d = new Float32Array(c).fill(1e9); let q: number[] = []; for (let i = 0; i < n; i++) if (seed(i)) { d[w[i]] = 0; q.push(w[i]); } while (q.length) { const nx: number[] = []; for (const a of q) for (const [b, l] of nb[a]) if (d[a] + l < d[b] - 1e-4) { d[b] = d[a] + l; nx.push(b); } q = nx; } return d; };
    const chin = geod((i) => Math.abs(X[i]) < 1.5 && Math.abs(Y[i] - (mk.chinY + 0.8)) < 0.7 && Z[i] > mk.lipZ - 3), nose = geod((i) => Math.abs(X[i]) < 1.5 && Math.abs(Y[i] - (mk.mouthY + 1.9)) < 0.5 && Z[i] > mk.lipZ - 1.5);
    // islands that touch neither (teeth, tongue) move as whole pieces with the jaw they sit in
    const comp = new Int32Array(c).fill(-1); const ym: number[] = [], yn: number[] = []; let nc = 0;
    for (let i = 0; i < c; i++) if (comp[i] < 0) { const q = [i]; comp[i] = nc; while (q.length) for (const b of nb[q.pop()!].keys()) if (comp[b] < 0) { comp[b] = nc; q.push(b); } nc++; }
    for (let i = 0; i < n; i++) { const k = comp[w[i]]; ym[k] = (ym[k] ?? 0) + Y[i]; yn[k] = (yn[k] ?? 0) + 1; }
    const main = yn.reduce((m, v, k) => (v > yn[m] ? k : m), 0); // the face itself is never a tooth, however light the model
    // split the loose pieces into upper and lower teeth at the widest gap between their heights
    const mz: number[] = [], mx: number[] = [], hi: number[] = [], lo: number[] = [], vm: number[] = []; const Uv = geo.attributes.uv; for (let i = 0; i < n; i++) { const k = comp[w[i]]; hi[k] = Math.max(hi[k] ?? -1e9, Y[i]); vm[k] = (vm[k] ?? 0) + Uv.getY(i) / yn[k]; lo[k] = Math.min(lo[k] ?? 1e9, Y[i]); mz[k] = (mz[k] ?? 0) + Z[i] / yn[k]; mx[k] = Math.max(mx[k] ?? 0, Math.abs(X[i])); }
    const loose = [...new Set(Array.from(comp))].filter((k) => { const y = ym[k] / yn[k]; return yn[k] < 700 && Math.abs(y - mk.mouthY) < 3 && mz[k] > mk.lipZ - 8 && mx[k] < 4; }).map((k) => hi[k]).filter((v) => Math.abs(v - mk.mouthY) < 1.3).sort((a, b) => a - b);
    let split = mk.mouthY + 0.1, gap = 0; for (let i = 1; i < loose.length; i++) if (loose[i] - loose[i - 1] > gap) { gap = loose[i] - loose[i - 1]; split = (loose[i] + loose[i - 1]) / 2; }
    geo.userData.teeth = { split, mouth: mk.mouthY, loose: loose.map((v) => +v.toFixed(2)) };
    for (let i = 0; i < n; i++) {
      const a = chin[w[i]], b = nose[w[i]], isl = (a > 1e8 && b > 1e8) || (comp[w[i]] !== main && yn[comp[w[i]]] < 1500 && Math.abs(ym[comp[w[i]]] / yn[comp[w[i]]] - mk.mouthY) < 4);
      let l = isl ? (Uv.getY(i) < 0.9505 ? 1 : 0) : S(-1.6, 1.6, b - a);
      if (!inR(i)) l = 0;
      const mouth = Math.abs(X[i]) < 3 && Math.abs(Y[i] - mk.mouthY) < 2.2; if (!isl && mouth && Z[i] > mk.lipZ - 7) l = b - a > 0 ? 1 : 0;
      const corner = S(3.4, 2.2, Math.abs(X[i])); if (!isl && mouth) l = l * corner + 0.5 * (1 - corner) * 1;
      if (!isl) l *= S(mk.chinY - 8, mk.chinY - 1.5, Y[i]) * S(mk.lipZ - 11, mk.lipZ - 5, Z[i]); // fades down the neck and towards the ears
      low[i] = l; if (isl && l > 0.5 && Math.abs(Y[i] - mk.mouthY) < 3) tooth[i] = yn[comp[w[i]]] > 300 ? 2 : 1;
    }
  }
  // the strip of lower back teeth sits too far forward for an opening mouth: tuck it in
  for (let i = 0; i < n; i++) if (tooth[i] === 2) { X[i] *= 0.8; Y[i] -= 1.5; Z[i] -= 1.6; P.setXYZ(i, X[i], Y[i], Z[i]); } P.needsUpdate = true;
  if (kind === "skin") { // light does not reach into the nostrils and the mouth
    const cav = new Float32Array(n).fill(1), Nn = geo.attributes.normal, my = mk.mouthY; let tip = -1e9; for (let i = 0; i < n; i++) if (Math.abs(X[i]) < 0.6 && Y[i] > my + 2 && Y[i] < my + 5) tip = Math.max(tip, Z[i]);
    const uv = geo.attributes.uv; void Nn; void tip; void low;
    for (let i = 0; i < n; i++) { const u = uv.getX(i), v = uv.getY(i), ax = Math.abs(X[i]);
      if (u < 0.45 && v > 0.955 && Y[i] > my && Y[i] < my + 4.4 && Z[i] > mk.lipZ - 3) cav[i] = 0.55; // the nostrils have their own patch of texture
      else if (u > 0.55 && ax < 3.4 && Math.abs(Y[i] - my) < 3.4 && Z[i] < mk.lipZ - 0.6 && Z[i] > mk.lipZ - 11) cav[i] = 1 - 0.55 * S(mk.lipZ - 0.8, mk.lipZ - 5, Z[i]);
    }
    geo.setAttribute("cav", new THREE.BufferAttribute(cav, 1));
  }
  const hinge = [mk.mouthY + 3.2, mk.lipZ - 9.5], ja = 0.30;
  const [eL, eR] = mk.eyes, r = mk.r;
  for (let i = 0; i < n; i++) {
    const x = X[i], y = Y[i], z = Z[i], set = (s: string, a: number, b: number, c: number) => { const d = D[s]; d[i * 3] += a; d[i * 3 + 1] += b; d[i * 3 + 2] += c; };
    if (kind === "eye") {
      const e = x > 0 ? eL : eR, a = 0.42; set("lookX", Math.sin(a) * (z - e[2]) + (Math.cos(a) - 1) * (x - e[0]), 0, -Math.sin(a) * (x - e[0]) + (Math.cos(a) - 1) * (z - e[2]));
      const b = 0.34; set("lookY", 0, Math.sin(b) * (z - e[2]) + (Math.cos(b) - 1) * (y - e[1]), -Math.sin(b) * (y - e[1]) + (Math.cos(b) - 1) * (z - e[2])); continue;
    }
    if (low[i] > 0) { const a = ja * low[i], dy = y - hinge[0], dz = z - hinge[1]; set("jaw", 0, Math.cos(a) * dy - Math.sin(a) * dz - dy, Math.sin(a) * dy + Math.cos(a) * dz - dz); if (tooth[i]) set("jaw", 0, -0.35, -0.3); }
    if (eyesInside && kind === "skin") { const u = geo.attributes.uv.getX(i), v = geo.attributes.uv.getY(i); if (u > 0.5 && u < 0.61 && v > 0.69) { const e = x > 0 ? eL : eR; if (Math.hypot(x - e[0], y - e[1], z - e[2]) < r * 1.2) { const a = 0.42; set("lookX", Math.sin(a) * (z - e[2]) + (Math.cos(a) - 1) * (x - e[0]), 0, -Math.sin(a) * (x - e[0]) + (Math.cos(a) - 1) * (z - e[2])); continue; } } }
    // eyelids: rotate the lid margin over the eyeball about the ear-to-ear axis
    for (const e of [eL, eR]) {
      const dx = (x - e[0]) / (r * 1.25), dy = y - e[1], dz = z - e[2], q = Math.hypot(dy, dz); if (Math.abs(dx) > 1 || dz < r * 0.45 || q > r * 1.75 || q < r * 0.75) continue;
      const th = Math.atan2(dy, dz), edge = kind === "lash" ? 1 : S(r * 1.75, r * 1.12, q), side = Math.sqrt(1 - dx * dx);
      const up = kind === "lash" ? (th > -0.12 ? 1 : 0) : th > -0.05 ? S(1.25, 0.3, th) : 0; const rot = (s: string, a: number) => set(s, 0, Math.sin(a + th) * q - dy, Math.cos(a + th) * q - dz + (s === "blink" ? 0.1 * up * edge * r : 0));
      if (up > 0) { rot("blink", -(Math.max(0, th) + 0.26) * up * edge * Math.min(1, side * 1.5)); rot("wide", 0.2 * up * edge * side); }
      else if (kind === "skin" && th > -0.9) { const lo = S(-0.85, -0.3, th) * edge * side; rot("blink", 0.08 * lo); rot("smile", 0.1 * lo); }
    }
    if (kind !== "skin") continue;
    const front = S(mk.lipZ - 8, mk.lipZ - 4, z), s = Math.sign(x) || 1, ax = Math.abs(x), ey = eL[1];
    // brows
    const by = S(ey + 0.7, ey + 2.1, y) * S(ey + 7.5, ey + 3.4, y) * S(7.2, 5, ax) * front;
    set("browUp", 0, 0.85 * by, 0.05 * by); const inner = S(5.2, 0.8, ax);
    set("browDown", -s * 0.34 * by * inner * S(0, 1, ax), -(0.25 + 0.75 * inner) * 0.8 * by, 0.14 * by * inner); set("sad", -s * 0.2 * by * inner, (inner * 1.2 - 0.35) * 0.8 * by, 0);
    // mouth corners and cheeks
    const g = Math.exp(-(((ax - 2.9) / 1.5) ** 2) - ((y - mk.mouthY) / 1.5) ** 2) * front, ch = Math.exp(-(((ax - 4) / 1.7) ** 2) - ((y - mk.mouthY - 3.2) / 1.8) ** 2) * front;
    set("smile", s * 0.62 * g, 0.62 * g + 0.34 * ch, -0.28 * g + 0.3 * ch); set("frown", s * 0.12 * g, -0.6 * g, -0.1 * g);
    const m = Math.exp(-((x / 3.2) ** 2) - ((y - mk.mouthY) / 1.6) ** 2) * front * S(mk.lipZ - 4, mk.lipZ - 1.5, z); set("oo", -x * 0.3 * m, 0, 0.55 * m);
  }
  const base = new THREE.BufferGeometry(); base.setIndex(geo.index); base.setAttribute("position", new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, k) => [X, Y, Z][k % 3][(k / 3) | 0]), 3)); base.computeVertexNormals(); const N0 = (base.attributes.normal.array as Float32Array).slice(), P0 = (base.attributes.position.array as Float32Array).slice();
  geo.morphAttributes.normal = SHAPES.map((s) => { const a = base.attributes.position.array as Float32Array; for (let k = 0; k < a.length; k++) a[k] = P0[k] + D[s][k]; base.computeVertexNormals(); const m = base.attributes.normal.array as Float32Array; return new THREE.Float32BufferAttribute(Float32Array.from(m, (v, k) => v - N0[k]), 3); });
  if (kind === "skin") (window as any).teeth = geo.userData.teeth;
  geo.morphAttributes.position = SHAPES.map((s) => { const a = new THREE.Float32BufferAttribute(D[s], 3); a.name = s; return a; }); geo.morphTargetsRelative = true; geo.userData.morphs = [...SHAPES];
};
