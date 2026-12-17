// Smooth, textured dinosaurs: lofted bodies (no boxes), scaled skin with a normal map and countershaded colour,
// glossy eyes with lids, rows of real teeth, a hinged jaw, and legs, arms and tail that move.
// Placed as effects: "vfx": [{ "type": "dino", "kind": "trex" | "trike" | "sauro", ... }].
//
//   pos [x, y, z], yaw (deg, 0 faces +Z), scale (trex 1 = head top about 22 studs; trike 1 = about 10; sauro 1 = about 30)
//   baby: true          big head and eyes, stubby horns (use with a small scale)
//   path [{ f, pos: [x, z] }]  walks along it; the legs step with the distance
//   states [{ f, v }]   pose from local frame f (blended over `blend` frames, default 5)
//     trex:  idle, walk, roar, open, pain, smile, bow, snap, spit, shake
//     trike: idle, walk, open, panic, sit, bow, happy
//     sauro: idle, walk, bow
//   goldTooth: true     one upper tooth is gold (trex)
//   bone: true          a bone stuck between two teeth (trex)
//   look [x, y]         pupils offset (-1..1)
//   skull: true         a bare fossil skull (trex head only, bone colour), lying on its jaw
//   colors { back, belly, stripe, eye }
import * as THREE from "three";
import { vfx } from "./index";
import { rng } from "../core/rng";
import { normalCanvas, stoneCells, noiseField, type Field } from "../tex/relief";

const d2r = Math.PI / 180;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const sm = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ textures (built once)
const cache = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) as T; };
const wrapTex = (c: HTMLCanvasElement, srgb: boolean) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** pebbly reptile scales: a cell field gives the normal map; the albedo detail is pale scale centres, dark creases */
const skinMaps = (kind: string) => once("skin:" + kind, () => {
  const S = 512, cells = kind === "fine" ? 64 : 44;
  const sc = stoneCells(S, kind === "fine" ? 7 : 3, cells, { joint: 0.22, dome: 0.7, jitter: 0.9 });
  const big = noiseField(S, 11, 4, 4), wr = noiseField(S, 19, 16, 3);
  const h = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) h[i] = sc.height.data[i] * 0.8 + big.data[i] * 0.25 + (wr.data[i] - 0.5) * 0.15;
  const field: Field = { data: h, size: S };
  const c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!, img = g.createImageData(S, S), r = rng(5);
  const tint = new Float32Array(sc.count); for (let i = 0; i < tint.length; i++) tint[i] = 0.86 + r() * 0.22;
  for (let i = 0; i < S * S; i++) {
    const v = (0.6 + 0.4 * sm(0.0, 0.7, sc.height.data[i])) * tint[sc.id[i]] * (0.85 + 0.3 * big.data[i]);
    const k = Math.min(255, v * 235);
    img.data[i * 4] = k; img.data[i * 4 + 1] = k; img.data[i * 4 + 2] = k * 0.97; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const rc = document.createElement("canvas"); rc.width = rc.height = S;
  const rg = rc.getContext("2d")!, ri = rg.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { ri.data[i * 4 + 1] = 255 * (0.95 - 0.35 * sm(0.2, 0.9, sc.height.data[i])); ri.data[i * 4 + 3] = 255; }
  rg.putImageData(ri, 0, 0);
  return { map: wrapTex(c, true), normal: wrapTex(normalCanvas(field, 4.2), false), rough: wrapTex(rc, false) };
});
const skinMat = (kind = "coarse") => {
  const t = skinMaps(kind);
  return new THREE.MeshStandardMaterial({ vertexColors: true, map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(1.1, 1.1), roughnessMap: t.rough, roughness: 0.85, metalness: 0 });
};
/** an iris: a radial amber or green iris with fibres, a dark limbal ring and a vertical slit pupil */
const irisTex = (color: string, slit: number) => once(`iris:${color}:${slit}`, () => {
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!, base = new THREE.Color(color);
  const grd = g.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S / 2);
  grd.addColorStop(0, "#" + base.clone().multiplyScalar(1.25).getHexString()); grd.addColorStop(0.7, "#" + base.getHexString()); grd.addColorStop(0.92, "#" + base.clone().multiplyScalar(0.45).getHexString()); grd.addColorStop(1, "#1a120a");
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  const r = rng(9); g.strokeStyle = "rgba(40,20,0,0.35)";
  for (let i = 0; i < 140; i++) { const a = r() * Math.PI * 2, r0 = S * 0.12, r1 = S * (0.3 + r() * 0.17); g.lineWidth = 1 + r() * 1.5; g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * r0, S / 2 + Math.sin(a) * r0); g.lineTo(S / 2 + Math.cos(a) * r1, S / 2 + Math.sin(a) * r1); g.stroke(); }
  g.fillStyle = "#050302"; g.beginPath(); g.ellipse(S / 2, S / 2, S * 0.07 + S * 0.16 * (1 - slit), S * 0.3, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.ellipse(S * 0.36, S * 0.33, S * 0.07, S * 0.05, -0.5, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});

// ------------------------------------------------------------------ loft: a smooth tube along a spine
type Sec = [number, number, number?]; // half-width, half-height, vertical offset of the centre
type Colors = { back: THREE.Color; belly: THREE.Color; stripe: THREE.Color; stripes: number };
/**
 * A smooth closed body: cross-section ellipses swept along a Catmull-Rom spine, the ends pinched shut.
 * Vertex colours shade it: back colour on top, belly colour below, soft stripes across the back.
 * UVs are in studs / tile so the scale texture keeps one size on every part.
 */
const loft = (spine: THREE.Vector3[], secs: Sec[], col: Colors | null, N = 40, R = 26, tile = 1.3, flatBelly = 0) => {
  const curve = new THREE.CatmullRomCurve3(spine, false, "centripetal");
  const len = curve.getLength();
  const pos: number[] = [], uv: number[] = [], color: number[] = [], uArr: number[] = [], idx: number[] = [];
  const X0 = V(1, 0, 0), c = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPointAt(t), tg = curve.getTangentAt(t).normalize();
    // every spine lies in a plane through the X axis (the animals are symmetric), so X is always sideways:
    // the frame never twists, even where the spine runs straight down a leg
    const side = X0.clone().sub(tg.clone().multiplyScalar(X0.dot(tg))).normalize();
    const up = new THREE.Vector3().crossVectors(tg, side).normalize();
    const f = t * (secs.length - 1), k = Math.min(secs.length - 2, Math.floor(f)), e = sm(0, 1, f - k);
    const A = secs[k], B = secs[k + 1];
    let rx = A[0] + (B[0] - A[0]) * e, ry = A[1] + (B[1] - A[1]) * e; const dy = (A[2] ?? 0) + ((B[2] ?? 0) - (A[2] ?? 0)) * e;
    const pinch = Math.sqrt(sm(0, 0.06, t) * sm(1, 0.94, t)) * 0.92 + 0.08; // round the two ends shut
    rx *= pinch; ry *= pinch;
    for (let j = 0; j <= R; j++) {
      const a = (j / R) * Math.PI * 2, s = Math.sin(a), co = Math.cos(a);
      const yy = s < 0 ? s * (1 - flatBelly * 0.35) : s;
      const q = p.clone().addScaledVector(side, co * rx).addScaledVector(up, yy * ry + dy);
      pos.push(q.x, q.y, q.z);
      uv.push((t * len) / tile, ((j / R) * Math.PI * (rx + ry)) / tile);
      uArr.push(t);
      if (col) {
        const top = sm(-0.35, 0.55, s);
        c.copy(col.belly).lerp(col.back, top);
        // mottling: big soft blotches of darker and paler skin, fixed to the body
        const m = vnoise(q.x * 0.35, q.y * 0.35, q.z * 0.35) * 0.65 + vnoise(q.x * 1.1, q.y * 1.1, q.z * 1.1) * 0.35;
        c.multiplyScalar(0.78 + 0.44 * m);
        if (col.stripes > 0) {
          const st = 0.5 + 0.5 * Math.sin(t * col.stripes * Math.PI * 2 + Math.sin(a * 3) * 0.6);
          c.lerp(col.stripe, sm(0.5, 0.88, st) * sm(0.05, 0.6, s) * 0.85);
        }
        color.push(c.r, c.g, c.b);
      }
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aU", new THREE.Float32BufferAttribute(uArr, 1));
  if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** smooth 3-D value noise in 0..1 (for colour blotches on the bodies) */
const vh = (x: number, y: number, z: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
const vnoise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(L(L(vh(xi, yi, zi), vh(xi + 1, yi, zi), u), L(vh(xi, yi + 1, zi), vh(xi + 1, yi + 1, zi), u), v),
           L(L(vh(xi, yi, zi + 1), vh(xi + 1, yi, zi + 1), u), L(vh(xi, yi + 1, zi + 1), vh(xi + 1, yi + 1, zi + 1), u), v), w);
};
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent?: THREE.Object3D) => {
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; parent?.add(o); return o;
};
const pivot = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
/** a curved cone (tooth, claw, horn) from base to tip, bending toward `bend` */
const hornGeo = (len: number, r0: number, bend: number, segs = 10, radial = 12) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push(V(0, t * len, bend * t * t)); }
  const curve = new THREE.CatmullRomCurve3(pts), pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curve.getPointAt(t), r = r0 * Math.pow(1 - t, 0.85) + 0.002;
    for (let j = 0; j <= radial; j++) { const a = (j / radial) * Math.PI * 2; pos.push(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r); uv.push(j / radial, t); }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
/** skin without vertex colours, for parts built from stock geometry (lids, pads) */
const plainSkin = (c: THREE.Color) => { const t = skinMaps("fine"); return new THREE.MeshStandardMaterial({ color: c, map: t.map, normalMap: t.normal, roughnessMap: t.rough, roughness: 0.85 }); };
const ivory = () => new THREE.MeshPhysicalMaterial({ color: "#f2e6c8", roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25 });
const gold = () => new THREE.MeshStandardMaterial({ color: "#f3c34a", roughness: 0.18, metalness: 1, emissive: "#5a3c08", emissiveIntensity: 0.25 });
const flesh = (c: string, r = 0.55) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.35 });

/** an eye: white ball, textured iris disc, a clear glossy cornea, and two lids that close over it */
const makeEye = (parent: THREE.Object3D, r: number, at: THREE.Vector3, dir: THREE.Vector3, irisColor: string, lidMat: THREE.Material, slit = 0.8) => {
  const g = pivot(parent, at.x, at.y, at.z);
  g.quaternion.setFromUnitVectors(V(0, 0, 1), dir.clone().normalize());
  mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhysicalMaterial({ color: "#e9dcc0", roughness: 0.35 }), g);
  const irisPivot = pivot(g);
  const iris = mesh(new THREE.CircleGeometry(r * 0.78, 32), new THREE.MeshPhysicalMaterial({ map: irisTex(irisColor, slit), roughness: 0.3 }), irisPivot);
  iris.position.z = r * 0.985; iris.castShadow = false;
  const cornea = mesh(new THREE.SphereGeometry(r * 1.02, 24, 16), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.02, metalness: 0, transmission: 0, transparent: true, opacity: 0.18, clearcoat: 1, clearcoatRoughness: 0.02 }), g);
  cornea.castShadow = false;
  // the lid: a half-shell of skin (pole up) that swings forward over the ball; open it sits tipped back
  const lidGeo = new THREE.SphereGeometry(r * 1.1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const upper = pivot(g);
  mesh(lidGeo, lidMat, upper);
  return {
    set(close: number, look: [number, number]) {
      irisPivot.rotation.set(-look[1] * 0.35, look[0] * 0.35, 0);
      // open: the upper shell sits rotated back over the top (hidden behind), the lower one below; closing swings them to the front
      upper.rotation.x = -1.05 + close * 2.62;
    },
  };
};

// ------------------------------------------------------------------ shared motion helpers
type Key = { f: number; v: string };
type Pose = Record<string, number>;
const statePose = (states: Key[], poses: Record<string, Pose>, fallback: string, f: number, blend = 5): { pose: Pose; state: string; since: number } => {
  const ks = [...states].sort((a, b) => a.f - b.f);
  let cur = fallback, prev = fallback, since = 1e9;
  ks.forEach((k, i) => { if (f >= k.f) { prev = i === 0 && k.f <= 0 ? k.v : cur; cur = k.v; since = f - k.f; } });
  const P = poses[cur] ?? poses[fallback], Q = poses[prev] ?? poses[fallback];
  const u = clamp01(since / blend), e = u * u * (3 - 2 * u);
  const out: Pose = {};
  for (const key of new Set([...Object.keys(P), ...Object.keys(Q)])) out[key] = (Q[key] ?? 0) + ((P[key] ?? 0) - (Q[key] ?? 0)) * e;
  return { pose: out, state: cur, since };
};
const along = (p: Record<string, any>, f: number): [number, number, number, number | null] => {
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  const path = p.path as { f: number; pos: [number, number] }[] | undefined;
  if (!path || path.length < 2) return [pos[0], pos[2], 0, null];
  let dist = 0, x = path[0].pos[0], z = path[0].pos[1], head: number | null = null;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b.pos[0] - a.pos[0], dz = b.pos[1] - a.pos[1], len = Math.hypot(dx, dz);
    const u = b.f === a.f ? 1 : clamp01((f - a.f) / (b.f - a.f));
    if (len > 0.001 && (u > 0 || i === 1)) head = Math.atan2(dx, dz);
    x = a.pos[0] + dx * u; z = a.pos[1] + dz * u; dist += len * u;
    if (u < 1) break;
  }
  return [x, z, dist, head];
};
/** sway a lofted tail sideways: vertices past `from` (spine parameter) bend by an angle growing toward the tip */
const tailBender = (geo: THREE.BufferGeometry, to: number) => {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, base = (pos.array as Float32Array).slice(), u = geo.getAttribute("aU");
  return (swayX: number, swayY: number) => {
    const a = pos.array as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const w = Math.pow(clamp01((to - u.getX(i)) / to), 1.6); // 0 at `to`, 1 at the tail tip (spine starts at the tail)
      const z = base[i * 3 + 2];
      a[i * 3] = base[i * 3] + swayX * w * w * Math.abs(z) * 0.5;
      a[i * 3 + 1] = base[i * 3 + 1] + swayY * w * w * Math.abs(z) * 0.3;
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
  };
};
const blinkAt = (f: number, seed: number) => { const per = 70 + (seed % 23), t = (f + seed * 7) % per; return t < 5 ? Math.sin((t / 5) * Math.PI) : 0; };

// ------------------------------------------------------------------ Tyrannosaurus
const TREX: Record<string, Pose> = {
  //       head pitch (+ down), roll, jaw open (deg), arms (deg up), lid close, body pitch, drop, gait, tremble, neck stretch
  idle:  { head: 4, roll: 0, jaw: 5, arms: 10, lid: 0, pitch: 0, drop: 0, gait: 0, tremble: 0 },
  walk:  { head: 6, roll: 0, jaw: 8, arms: 15, lid: 0, pitch: 4, drop: 0, gait: 1, tremble: 0 },
  roar:  { head: -24, roll: 0, jaw: 48, arms: 35, lid: 0.25, pitch: -6, drop: 0, gait: 0, tremble: 1 },
  open:  { head: 22, roll: 0, jaw: 52, arms: 20, lid: 0.05, pitch: 10, drop: 3.5, gait: 0, tremble: 0 },
  pain:  { head: 14, roll: 13, jaw: 9, arms: 75, lid: 0.62, pitch: 3, drop: 0.5, gait: 0, tremble: 0.25 },
  smile: { head: 0, roll: -9, jaw: 15, arms: 30, lid: 0.5, pitch: 0, drop: 0, gait: 0, tremble: 0 },
  bow:   { head: 42, roll: 0, jaw: 0, arms: 5, lid: 0.55, pitch: 20, drop: 4.5, gait: 0, tremble: 0 },
  snap:  { head: 10, roll: 0, jaw: 0, arms: 20, lid: 0.2, pitch: 4, drop: 1.5, gait: 0, tremble: 0.6 },
  spit:  { head: -14, roll: 0, jaw: 40, arms: 25, lid: 0.3, pitch: -4, drop: 0, gait: 0, tremble: 0.3 },
  low:   { head: 36, roll: 0, jaw: 56, arms: 15, lid: 0.05, pitch: 26, drop: 7, gait: 0, tremble: 0 },
  shake: { head: 8, roll: 0, jaw: 20, arms: 30, lid: 0.4, pitch: 0, drop: 0, gait: 0, tremble: 1.4 },
};
const buildTrex = (p: Record<string, any>, seed: number) => {
  const C = p.colors ?? {};
  const col: Colors = { back: new THREE.Color(C.back ?? "#55633a"), belly: new THREE.Color(C.belly ?? "#cdb88e"), stripe: new THREE.Color(C.stripe ?? "#2f3a20"), stripes: 9 };
  const skin = skinMat("coarse"), skinFine = skinMat("fine");
  const outer = new THREE.Group(), root = pivot(outer), body = pivot(root);
  const skull = !!p.skull;
  const bodyGeo = loft(
    [V(0, 12.5, -31), V(0, 14.8, -22), V(0, 16.8, -13), V(0, 18.4, -5), V(0, 18.6, 2), V(0, 17.6, 8), V(0, 18.6, 12.4), V(0, 20.3, 15.2)],
    [[0.2, 0.2], [1.2, 1.4], [2.6, 3.0], [4.0, 4.7, -0.5], [4.5, 5.5, -1.3], [3.9, 4.8, -1.0], [2.6, 3.1, 0], [2.3, 2.6, 0]], col, 56, 30, 2.4, 0.4);
  const bodyMesh = skull ? null : mesh(bodyGeo, skin, body);
  const bend = tailBender(bodyGeo, 0.42);
  // legs: thick thigh, shin, raised foot, three clawed toes
  const legs = ([1, -1] as const).map((s) => {
    const hip = pivot(body, s * 3.0, 15.6, 0.5);
    mesh(loft([V(-s * 0.6, 3.2, -1.2), V(0, 0.2, 0.2), V(0, -3.6, 1.4), V(0, -7.2, 1.2)], [[3.0, 4.2], [3.5, 4.6], [2.6, 3.2], [1.45, 1.6]], col, 20, 24), skin, hip);
    const knee = pivot(hip, 0, -7, 1.2);
    mesh(loft([V(0, 1.0, 0.5), V(0, -0.6, -0.2), V(0, -3.4, -1.2), V(0, -6.4, -2.2)], [[1.5, 1.7], [1.45, 1.6], [1.05, 1.15], [0.8, 0.85]], col, 16, 18), skin, knee);
    const ankle = pivot(knee, 0, -6.2, -2.2);
    mesh(loft([V(0, 0.3, 0), V(0, -1.6, 0.6), V(0, -3.0, 1.2)], [[0.8, 0.85], [0.7, 0.7], [0.75, 0.6]], col, 10, 14), skinFine, ankle);
    const foot = pivot(ankle, 0, -3.1, 1.2);
    for (const tx of [-0.75, 0, 0.75]) {
      const len = tx === 0 ? 3.0 : 2.4;
      mesh(loft([V(0, 0.2, 0), V(tx * 0.8, -0.2, len * 0.5), V(tx, -0.35, len)], [[0.42, 0.4], [0.36, 0.3], [0.26, 0.22]], col, 8, 12), skinFine, foot);
      const cl = mesh(hornGeo(0.9, 0.2, 0.25), new THREE.MeshStandardMaterial({ color: "#2a2420", roughness: 0.4 }), foot);
      cl.position.set(tx, -0.35, len); cl.rotation.x = Math.PI / 2 + 0.5;
    }
    return { hip, knee, ankle };
  });
  // tiny arms with two claws
  const arms = ([1, -1] as const).map((s) => {
    const sh = pivot(body, s * 2.4, 14.6, 9.0);
    mesh(loft([V(-s * 0.4, 0.9, -0.6), V(0, 0, 0), V(s * 0.3, -1.3, 0.5), V(s * 0.4, -2.4, 1.0)], [[0.9, 1.0], [0.62, 0.68], [0.44, 0.48], [0.32, 0.34]], col, 12, 14), skinFine, sh);
    const el = pivot(sh, s * 0.4, -2.4, 1.0);
    mesh(loft([V(0, 0, 0), V(0, -0.4, 1.0), V(0, -0.5, 1.9)], [[0.32, 0.34], [0.27, 0.27], [0.22, 0.2]], col, 8, 10), skinFine, el);
    for (const cx of [-0.13, 0.13]) {
      const c = mesh(hornGeo(0.55, 0.1, 0.18), new THREE.MeshStandardMaterial({ color: "#2a2420", roughness: 0.4 }), el);
      c.position.set(cx, -0.55, 1.95); c.rotation.x = Math.PI / 2 + 0.6;
    }
    return { sh, el };
  });
  // head on a neck pivot; lower jaw hinged under the eye
  const neck = pivot(body, 0, 20.3, 15.0);
  const head = pivot(neck);
  const boneM = new THREE.MeshStandardMaterial({ color: "#d9c9a4", roughness: 0.8 });
  const headMat = skull ? boneM : skin;
  const upperGeo = loft([V(0, 0.7, -2.2), V(0, 1.4, 0.6), V(0, 1.4, 4.0), V(0, 0.8, 7.6), V(0, 0.25, 10.8)],
    [[2.3, 2.5, 0], [2.9, 2.8, 0], [2.5, 2.2, -0.2], [1.8, 1.55, -0.35], [1.0, 0.95, -0.25]], skull ? null : col, 36, 28, 2.0, 0.5);
  mesh(upperGeo, headMat, head);
  // brow ridges and the bumpy snout line
  for (const s of [1, -1]) mesh(loft([V(s * 1.6, 2.6, 0.6), V(s * 1.9, 2.9, 2.4), V(s * 1.7, 2.6, 3.8)], [[0.35, 0.3], [0.5, 0.45], [0.3, 0.25]], skull ? null : col, 8, 10), headMat, head);
  // palate: a pink roof under the upper jaw
  if (!skull) mesh(loft([V(0, -0.65, 0.2), V(0, -0.75, 4), V(0, -0.6, 8.2), V(0, -0.35, 10.2)], [[1.9, 0.35], [1.8, 0.3], [1.2, 0.25], [0.6, 0.2]], null, 16, 16), flesh("#a8464a"), head);
  const jaw = pivot(head, 0, -0.5, -0.8);
  mesh(loft([V(0, -0.2, -1.0), V(0, -0.8, 2.6), V(0, -0.9, 6.4), V(0, -0.75, 10.0)], [[2.1, 1.3], [2.15, 1.25], [1.65, 0.95], [0.95, 0.6]], skull ? null : col, 30, 24, 2.0), headMat, jaw);
  let tongue: THREE.Mesh | null = null;
  if (!skull) {
    tongue = mesh(loft([V(0, -0.15, 0.5), V(0, 0.05, 4), V(0, -0.05, 7.6)], [[1.3, 0.45], [1.2, 0.42], [0.7, 0.3]], null, 14, 16), flesh("#c25a64", 0.45), jaw);
    mesh(loft([V(0, -0.35, -0.3), V(0, -0.3, 4.5), V(0, -0.35, 9.3)], [[1.75, 0.3], [1.55, 0.3], [0.8, 0.25]], null, 14, 16), flesh("#8e3a40"), jaw); // gum floor
  }
  // teeth: curved ivory cones along both jaw edges; one may be gold, a bone can sit between two
  const toothM = skull ? new THREE.MeshStandardMaterial({ color: "#efe2c0", roughness: 0.5 }) : ivory();
  const r = rng(seed + 3), upperHalfW = (z: number) => 2.45 - Math.max(0, z - 3.5) * 0.19;
  let toothIdx = 0, goldMesh: THREE.Mesh | null = null;
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) {
    const z = 1.2 + i * 1.08, L = (i < 2 ? 0.9 : i < 6 ? 1.45 : 1.05) * (0.85 + r() * 0.3);
    const isGold = !!p.goldTooth && s === 1 && i === 4;
    const t = mesh(hornGeo(L, 0.32 + L * 0.06, -0.25), isGold ? gold() : toothM, head);
    t.position.set(s * upperHalfW(z) * 0.86, -0.7, z); t.rotation.set(Math.PI, 0, s * 0.08);
    if (isGold) goldMesh = t;
    toothIdx++;
    const lz = 1.4 + i * 0.98, lw = 2.0 - Math.max(0, lz - 3) * 0.17, LL = (i < 6 ? 1.15 : 0.85) * (0.85 + r() * 0.3);
    const lt = mesh(hornGeo(LL, 0.28 + LL * 0.05, 0.2), toothM, jaw);
    lt.position.set(s * lw * 0.86, -0.15, lz - 0.8 + 0.8); lt.rotation.set(0, 0, -s * 0.08);
  }
  if (p.bone && !skull) {
    const b = new THREE.Group(); head.add(b); b.position.set(1.95, -1.2, 5.9); b.rotation.set(0.3, 0, 0.4);
    const bm = new THREE.MeshStandardMaterial({ color: "#efe7d4", roughness: 0.6 });
    mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.6, 14), bm, b);
    for (const y of [-1.3, 1.3]) for (const x of [-0.22, 0.22]) { const k = mesh(new THREE.SphereGeometry(0.36, 14, 10), bm, b); k.position.set(x, y, 0); }
  }
  // nostrils
  for (const s of [1, -1]) { const n = mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshStandardMaterial({ color: "#1d1712", roughness: 0.7 }), head); n.position.set(s * 0.55, 1.0, 10.2); n.scale.set(1, 0.6, 1.4); }
  const eyes = skull ? [] : ([1, -1] as const).map((s) => makeEye(head, 0.62, V(s * 2.05, 2.05, 2.6), V(s * 0.75, 0.15, 0.65), C.eye ?? "#e0a21c", plainSkin(col.back), 0.85));
  if (skull) { // empty eye sockets: dark hollows
    for (const s of [1, -1]) { const e = mesh(new THREE.SphereGeometry(0.9, 16, 12), new THREE.MeshStandardMaterial({ color: "#3a3024", roughness: 1 }), head); e.position.set(s * 2.0, 1.9, 2.6); e.scale.set(0.6, 1, 1.2); }
    jaw.rotation.x = 0.12;
  }
  const S = p.scale ?? 1; root.scale.setScalar(S);
  const yaw0 = (p.yaw ?? 0) * d2r;
  let skullOnly: THREE.Group | null = null;
  if (skull) { // keep only the head, lying on the ground
    body.remove(neck); root.add(neck); neck.position.set(0, 2.3, -5); bodyMesh?.removeFromParent();
    body.visible = false; skullOnly = neck;
  }
  const update = (f: number) => {
    const [x, z, dist, heading] = along(p, f);
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    outer.position.set(x, pos[1] ?? 0, z);
    outer.rotation.y = p.yaw === undefined && heading !== null ? heading : yaw0;
    if (skullOnly) return;
    const { pose, state, since } = statePose(p.states ?? [], TREX, p.state ?? "idle", f, p.blend ?? 5);
    const ph = (dist / (14 * S)) * Math.PI * 2 + (pose.gait > 0.01 && dist === 0 ? f * 0.22 : 0);
    const gait = pose.gait, breath = Math.sin(f * 0.09) * 0.15;
    const trem = pose.tremble * (Math.sin(f * 2.3) * 0.6 + Math.sin(f * 3.7) * 0.4);
    // stance: bow lowers and tips the body forward; walking bobs it
    body.position.y = -pose.drop + Math.abs(Math.sin(ph)) * 0.6 * gait + breath;
    body.rotation.x = pose.pitch * d2r + Math.sin(ph * 2) * 0.02 * gait;
    body.rotation.z = trem * 0.01;
    legs.forEach((L, i) => {
      const s = i === 0 ? 1 : -1, sw = Math.sin(ph + (i ? Math.PI : 0));
      const crouch = pose.drop * 0.09;
      L.hip.rotation.x = -(sw * 0.45 * gait) - crouch - pose.pitch * d2r;
      L.knee.rotation.x = 0.25 + crouch * 2 + Math.max(0, -Math.cos(ph + (i ? Math.PI : 0))) * 0.7 * gait;
      L.ankle.rotation.x = -0.45 - crouch * 1.2 + sw * 0.15 * gait;
      void s;
    });
    arms.forEach((A, i) => {
      const a = pose.arms * d2r, flap = (state === "pain" ? Math.sin(f * 0.7 + i) * 0.15 : 0) + trem * 0.04;
      A.sh.rotation.set(-a - flap, 0, (i ? 1 : -1) * 0.15);
      A.el.rotation.x = -0.6 - a * 0.5;
    });
    neck.rotation.set(pose.head * d2r * 0.55 + trem * 0.015, Math.sin(f * 0.03) * 0.05, pose.roll * d2r * 0.4);
    head.rotation.set(pose.head * d2r * 0.45 + trem * 0.02, 0, pose.roll * d2r * 0.6);
    let jawA = pose.jaw;
    if (state === "snap") jawA = since < 3 ? 52 * (1 - since / 3) : 0;
    jaw.rotation.x = jawA * d2r + Math.sin(f * 0.11) * 0.01;
    if (tongue) tongue.rotation.x = -jawA * d2r * 0.15;
    const lid = Math.max(pose.lid, blinkAt(f, seed));
    const look = (p.look ?? [0, 0]) as [number, number];
    eyes.forEach((e) => e.set(lid, look));
    bend(Math.sin(f * 0.06 + seed) * 0.05 + Math.sin(ph) * 0.06 * gait + trem * 0.01, -pose.pitch * 0.004);
    if (goldMesh) (goldMesh as THREE.Mesh).visible = f >= (p.goldFrom ?? -1e9);
  };
  update(0);
  return { object: outer, update };
};

// ------------------------------------------------------------------ Triceratops
const TRIKE: Record<string, Pose> = {
  idle:  { head: 8, jaw: 4, lid: 0, pitch: 0, sit: 0, gait: 0, run: 0, lookUp: 0 },
  walk:  { head: 10, jaw: 4, lid: 0, pitch: 0, sit: 0, gait: 1, run: 0, lookUp: 0 },
  open:  { head: -14, jaw: 38, lid: 0, pitch: -3, sit: 0, gait: 0, run: 0, lookUp: 0 },
  panic: { head: -22, jaw: 30, lid: 0, pitch: -6, sit: 0, gait: 1, run: 1, lookUp: 1 },
  sit:   { head: -10, jaw: 26, lid: 0.0, pitch: -16, sit: 1, gait: 0, run: 0, lookUp: 0.6 },
  bow:   { head: 38, jaw: 0, lid: 0.55, pitch: 8, sit: 0, gait: 0, run: 0, lookUp: 0 },
  happy: { head: -6, jaw: 16, lid: 0.45, pitch: 0, sit: 0, gait: 0, run: 0, lookUp: 0 },
};
const buildTrike = (p: Record<string, any>, seed: number) => {
  const C = p.colors ?? {}, baby = !!p.baby;
  const col: Colors = { back: new THREE.Color(C.back ?? (baby ? "#8f7a4a" : "#7c5434")), belly: new THREE.Color(C.belly ?? "#dcc69e"), stripe: new THREE.Color(C.stripe ?? "#4a3020"), stripes: 7 };
  const skin = skinMat("coarse"), skinFine = skinMat("fine");
  const outer = new THREE.Group(), root = pivot(outer), body = pivot(root);
  const bodyGeo = loft([V(0, 4.6, -16.5), V(0, 6.6, -11), V(0, 8.6, -5), V(0, 9.6, 0.5), V(0, 9.0, 5.5), V(0, 8.0, 8.8)],
    [[0.2, 0.2], [1.3, 1.45], [3.4, 3.6, -0.2], [4.3, 4.5, -0.5], [3.7, 3.9, -0.4], [2.4, 2.5]], col, 48, 30, 2.4, 0.3);
  mesh(bodyGeo, skin, body);
  const bend = tailBender(bodyGeo, 0.4);
  const legs = ([[1, 5.2], [-1, 5.2], [1, -4.2], [-1, -4.2]] as const).map(([s, z], i) => {
    const front = z > 0, hip = pivot(body, s * 3.0, front ? 6.6 : 7.6, z);
    const L = front ? 6.6 : 7.6;
    // a muscular upper leg narrowing to the knee, a column below, and a broad rounded foot pad
    mesh(loft([V(0, 2.2, 0), V(s * 0.25, -L * 0.3, front ? 0.5 : -0.6), V(s * 0.1, -L * 0.62, front ? 0.2 : 0.3), V(0, -L + 0.9, 0.15)],
      [[front ? 1.7 : 2.3, front ? 2.0 : 2.9], [front ? 1.35 : 1.7, front ? 1.5 : 2.0], [1.0, 1.05], [1.05, 1.1]], col, 22, 22), skin, hip);
    mesh(loft([V(0, -L + 1.4, -0.4), V(0, -L + 0.55, 0.2), V(0, -L + 0.3, 0.9), V(0, -L + 0.3, 1.25)], [[1.05, 0.9], [1.25, 0.6], [1.2, 0.4], [0.9, 0.25]], col, 12, 20), skinFine, hip);
    for (const tx of [-0.6, 0, 0.6]) { const n = mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshStandardMaterial({ color: "#3a3028", roughness: 0.5 }), hip); n.position.set(tx, -L + 0.22, 1.3); n.scale.set(1, 0.55, 0.8); }
    return { hip, i, front };
  });
  const neck = pivot(body, 0, 8.0, 8.6), head = pivot(neck);
  const hs = baby ? 1.45 : 1; head.scale.setScalar(hs);
  mesh(loft([V(0, 0.6, -1.0), V(0, 0.4, 1.8), V(0, -0.5, 4.2), V(0, -1.5, 6.0)], [[2.2, 2.2], [2.0, 2.0], [1.4, 1.5, -0.1], [0.55, 0.75, -0.2]], col, 26, 24, 2.0), skin, head);
  // beak: a dark curved hook
  const beakM = new THREE.MeshStandardMaterial({ color: "#3a302a", roughness: 0.6 });
  const beak = mesh(hornGeo(1.1, 0.42, 0.7), beakM, head); beak.position.set(0, -1.25, 5.5); beak.rotation.x = Math.PI / 2 + 0.7;
  const jaw = pivot(head, 0, -1.0, 0.6);
  mesh(loft([V(0, -0.2, 0), V(0, -0.5, 2.6), V(0, -0.8, 4.8)], [[1.6, 0.8], [1.3, 0.7], [0.5, 0.35]], col, 16, 18), skin, jaw);
  mesh(loft([V(0, 0.05, 0.4), V(0, 0.1, 3.6)], [[1.0, 0.3], [0.5, 0.2]], null, 10, 12), flesh("#c45c66"), jaw);
  // frill: a scalloped, cupped shield behind the head, with a painted band and knobs round the rim
  const fr = new THREE.Shape(), R0 = 5.0, n = 9;
  fr.moveTo(-2.2, 0);
  for (let i = 0; i <= n; i++) { const a = Math.PI - (i / n) * Math.PI, a2 = Math.PI - ((i + 0.5) / n) * Math.PI; if (i < n) fr.quadraticCurveTo(Math.cos(a2) * R0 * 1.1, Math.sin(a2) * R0 * 1.1 + 0.6, Math.cos(a - Math.PI / n) * R0, Math.sin(a - Math.PI / n) * R0 + 0.6); }
  fr.lineTo(2.2, 0); fr.lineTo(-2.2, 0);
  const frGeo = new THREE.ShapeGeometry(fr, 24), fp = frGeo.getAttribute("position") as THREE.BufferAttribute, fcol: number[] = [];
  const accent = new THREE.Color(C.frill ?? "#b4542c"), cc = new THREE.Color();
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), y = fp.getY(i), rr = Math.hypot(x, y);
    fp.setZ(i, -0.06 * rr * rr);
    cc.copy(col.back).lerp(accent, sm(2.8, 3.6, rr) * (1 - sm(4.2, 4.8, rr))).lerp(col.stripe, sm(4.6, 5.4, rr) * 0.6); fcol.push(cc.r, cc.g, cc.b);
  }
  frGeo.setAttribute("color", new THREE.Float32BufferAttribute(fcol, 3));
  const uvA = frGeo.getAttribute("uv") as THREE.BufferAttribute; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, fp.getX(i) / 2.2, fp.getY(i) / 2.2);
  frGeo.computeVertexNormals();
  const frillMat = skinMat("coarse"); frillMat.side = THREE.DoubleSide;
  const frill = mesh(frGeo, frillMat, head); frill.position.set(0, 0.9, -0.9); frill.rotation.x = -0.75;
  const frillBack = mesh(frGeo, frillMat, head); frillBack.position.set(0, 0.88, -1.05); frillBack.rotation.x = -0.75; frillBack.scale.set(1, 1, -1); // thickness
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI, k = mesh(new THREE.SphereGeometry(0.35, 10, 8), ivory(), frill); k.position.set(Math.cos(a) * R0 * 1.02, Math.sin(a) * R0 * 1.02 + 0.6, -1.6); k.scale.set(1, 1.3, 0.7); }
  // horns: two long brow horns and a short nose horn, ivory fading to a dark base
  const hornM = new THREE.MeshPhysicalMaterial({ color: "#e8dcc0", roughness: 0.4, clearcoat: 0.4 });
  const hl = baby ? 0.9 : 5.2;
  for (const s of [1, -1]) { const h = mesh(hornGeo(hl, baby ? 0.35 : 0.55, baby ? 0.1 : 1.3), hornM, head); h.position.set(s * 1.0, 1.5, 1.4); h.rotation.set(0.75, 0, -s * 0.12); }
  const nh = mesh(hornGeo(baby ? 0.4 : 1.4, 0.38, 0.3), hornM, head); nh.position.set(0, 0.5, 4.2); nh.rotation.x = 0.35;
  const eyes = ([1, -1] as const).map((s) => makeEye(head, baby ? 0.52 : 0.42, V(s * 1.7, 1.0, 1.9), V(s * 0.85, 0.15, 0.5), C.eye ?? "#6a8a2a", plainSkin(col.back), 0.45));
  const S = p.scale ?? 1; root.scale.setScalar(S);
  const yaw0 = (p.yaw ?? 0) * d2r;
  const update = (f: number) => {
    const [x, z, dist, heading] = along(p, f);
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    outer.position.set(x, pos[1] ?? 0, z);
    outer.rotation.y = p.yaw === undefined && heading !== null ? heading : yaw0;
    const { pose } = statePose(p.states ?? [], TRIKE, p.state ?? "idle", f, p.blend ?? 5);
    const speed = pose.run ? 2.2 : 1, ph = (dist / (9 * S)) * Math.PI * 2 + (pose.gait > 0.01 && dist === 0 ? f * 0.25 * speed : 0);
    body.position.y = Math.abs(Math.sin(ph)) * 0.4 * pose.gait - pose.sit * 3.2 + Math.sin(f * 0.1) * 0.08;
    body.rotation.x = pose.pitch * d2r;
    legs.forEach((L) => {
      const off = L.i === 0 || L.i === 3 ? 0 : Math.PI, sw = Math.sin(ph + off);
      if (!L.front && pose.sit > 0) { L.hip.rotation.x = -pose.sit * 1.2 + pose.pitch * d2r * -1; return; }
      L.hip.rotation.x = sw * 0.4 * pose.gait * (pose.run ? 1.4 : 1) - pose.pitch * d2r + (L.front ? -pose.sit * 0.35 : 0);
    });
    neck.rotation.x = pose.head * d2r * 0.5 + Math.sin(ph * 2) * 0.04 * pose.gait;
    head.rotation.x = pose.head * d2r * 0.5;
    jaw.rotation.x = pose.jaw * d2r;
    const lid = Math.max(pose.lid, blinkAt(f, seed + 5));
    const look = (p.look ?? [0, pose.lookUp * 0.6]) as [number, number];
    eyes.forEach((e) => e.set(lid, look));
    bend(Math.sin(f * 0.07 + seed) * 0.06 + Math.sin(ph) * 0.08 * pose.gait, 0);
  };
  update(0);
  return { object: outer, update };
};

// ------------------------------------------------------------------ long-necked sauropod (background giant)
const SAURO: Record<string, Pose> = { idle: { neck: 0, gait: 0 }, walk: { neck: 4, gait: 1 }, bow: { neck: 38, gait: 0 } };
const buildSauro = (p: Record<string, any>, seed: number) => {
  const C = p.colors ?? {};
  const col: Colors = { back: new THREE.Color(C.back ?? "#6f7b62"), belly: new THREE.Color(C.belly ?? "#c4bca0"), stripe: new THREE.Color(C.stripe ?? "#4a5440"), stripes: 5 };
  const skin = skinMat("coarse");
  const outer = new THREE.Group(), root = pivot(outer), body = pivot(root);
  const bodyGeo = loft([V(0, 7, -34), V(0, 11, -22), V(0, 15, -10), V(0, 16, 0), V(0, 15.5, 7)], [[0.25, 0.25], [1.6, 1.8], [4.2, 4.6], [5.6, 6.2, -0.6], [4.4, 4.8]], col, 44, 28, 2.6, 0.3);
  mesh(bodyGeo, skin, body); const bend = tailBender(bodyGeo, 0.45);
  const neck = pivot(body, 0, 16.5, 7.5);
  mesh(loft([V(0, 0, -1), V(0, 7, 5), V(0, 16, 9), V(0, 24, 11)], [[3.4, 3.6], [2.1, 2.2], [1.4, 1.5], [1.0, 1.1]], col, 30, 20, 2.4), skin, neck);
  const head = pivot(neck, 0, 24, 11.2);
  mesh(loft([V(0, 0.4, -1.4), V(0, 0.5, 0.6), V(0, -0.1, 2.8)], [[1.2, 1.2], [1.25, 1.1], [0.8, 0.6]], col, 14, 18), skin, head);
  const eyes = ([1, -1] as const).map((s) => makeEye(head, 0.3, V(s * 1.0, 0.85, 0.0), V(s, 0.2, 0.3), "#7a6a30", plainSkin(col.back), 0.3));
  const legs = ([[1, 5], [-1, 5], [1, -6], [-1, -6]] as const).map(([s, z], i) => {
    const hip = pivot(body, s * 3.8, 10.5, z);
    mesh(loft([V(0, 3, -0.4), V(0, -1.5, 0.4), V(0, -5.5, 0.6), V(0, -8.5, 0.2), V(0, -10.4, 0.5)], [[2.9, 3.4], [2.4, 2.7], [1.85, 1.9], [1.9, 1.95], [2.4, 2.3]], col, 20, 22), skin, hip);
    return { hip, i };
  });
  const S = p.scale ?? 1; root.scale.setScalar(S);
  const yaw0 = (p.yaw ?? 0) * d2r;
  const update = (f: number) => {
    const [x, z, dist, heading] = along(p, f);
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    outer.position.set(x, pos[1] ?? 0, z);
    outer.rotation.y = p.yaw === undefined && heading !== null ? heading : yaw0;
    const { pose } = statePose(p.states ?? [], SAURO, p.state ?? "idle", f, 8);
    const ph = (dist / (16 * S)) * Math.PI * 2 + (pose.gait > 0.01 && dist === 0 ? f * 0.12 : 0);
    legs.forEach((L) => { L.hip.rotation.x = Math.sin(ph + (L.i === 0 || L.i === 3 ? 0 : Math.PI)) * 0.3 * pose.gait; });
    neck.rotation.x = pose.neck * d2r + Math.sin(f * 0.04 + seed) * 0.04;
    neck.rotation.y = Math.sin(f * 0.025 + seed) * 0.08;
    head.rotation.x = 0.3 + pose.neck * d2r * 0.4;
    eyes.forEach((e) => e.set(blinkAt(f, seed + 9), [0, 0]));
    bend(Math.sin(f * 0.05 + seed) * 0.05, 0);
  };
  update(0);
  return { object: outer, update };
};


// ------------------------------------------------------------------ woolly mammoth
// kind "mammoth": a domed head, a three-part trunk that curls and lifts, curved ivory tusks, a high shoulder hump, and
// a coat of fur: a strand-textured body plus thousands of hanging strands (a skirt along the belly and the legs).
//   shorn: true   shaved: pinkish-grey stubble skin, no strands (after the haircut)
//   hairy: n      strand length multiplier (1 = normal; 1.6 = angry and very hairy)
//   states: idle, walk, charge (run, head low), trumpet (head and trunk up), dizzy (wobbling head), happy
const furMaps = () => once("fur", () => {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!, r = rng(31);
  g.fillStyle = "#6a6a6a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) {
    const x = r() * S, y = r() * S, L = 10 + r() * 26, a = Math.PI / 2 + (r() - 0.5) * 0.7, v = Math.floor(70 + r() * 185);
    g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.8 + r() * 2.2; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    // wrap the strokes that leave the tile
    if (y + L > S) { g.beginPath(); g.moveTo(x, y - S); g.lineTo(x + Math.cos(a) * L, y - S + Math.sin(a) * L); g.stroke(); }
  }
  const d = g.getImageData(0, 0, S, S).data, h = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) h[i] = d[i * 4] / 255;
  const field: Field = { data: h, size: S };
  return { map: wrapTex(c, true), normal: wrapTex(normalCanvas(field, 3.2), false) };
});
const furMat = () => { const t = furMaps(); return new THREE.MeshStandardMaterial({ vertexColors: true, map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.95, metalness: 0 }); };
/** hanging strands: instanced thin tapered tubes rooted on the given surface points, pointing mostly down */
const strands = (parent: THREE.Object3D, roots: { p: THREE.Vector3; len: number; dir?: THREE.Vector3 }[], color: THREE.Color, seed: number) => {
  const geo = new THREE.ConeGeometry(0.075, 1, 4, 1, true); geo.translate(0, -0.5, 0); // apex down, root at the origin
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, side: THREE.DoubleSide });
  const inst = new THREE.InstancedMesh(geo, m, roots.length); inst.castShadow = true; inst.receiveShadow = true;
  const r = rng(seed), q = new THREE.Quaternion(), M = new THREE.Matrix4(), cc = new THREE.Color();
  roots.forEach((o, i) => {
    const dir = (o.dir ?? V((r() - 0.5) * 0.5, -1, (r() - 0.5) * 0.5)).normalize();
    q.setFromUnitVectors(V(0, -1, 0), dir);
    const w = 0.6 + r() * 0.9;
    M.compose(o.p, q, V(w, o.len * (0.75 + r() * 0.5), w)); inst.setMatrixAt(i, M);
    cc.copy(color).multiplyScalar(0.55 + r() * 0.6); inst.setColorAt(i, cc);
  });
  inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  parent.add(inst); return inst;
};
/** points on a lofted body whose outward normal faces sideways or down (where a fringe hangs from) */
const fringeRoots = (geo: THREE.BufferGeometry, n: number, seed: number, len: number, uMin = 0, uMax = 1, maxNy = 0.35) => {
  geo.computeVertexNormals();
  const pos = geo.getAttribute("position"), nor = geo.getAttribute("normal"), u = geo.getAttribute("aU"), r = rng(seed);
  const ok: number[] = [];
  for (let i = 0; i < pos.count; i++) { const t = u ? u.getX(i) : 0.5; if (nor.getY(i) < maxNy && t >= uMin && t <= uMax) ok.push(i); }
  const out: { p: THREE.Vector3; len: number }[] = [];
  for (let k = 0; k < n && ok.length; k++) {
    const i = ok[Math.floor(r() * ok.length)], ny = nor.getY(i);
    const p = V(pos.getX(i), pos.getY(i), pos.getZ(i)).addScaledVector(V(nor.getX(i), ny, nor.getZ(i)), -0.15);
    out.push({ p, len: len * (0.55 + 0.6 * clamp01(-ny + 0.4)) });
  }
  return out;
};
const MAMMOTH2: Record<string, Pose> = {
  idle:    { head: 0, trunk: 0, gait: 0, run: 0, pitch: 0, wobble: 0, lid: 0 },
  walk:    { head: 4, trunk: 0.1, gait: 1, run: 0, pitch: 0, wobble: 0, lid: 0 },
  charge:  { head: 16, trunk: 0.5, gait: 1, run: 1, pitch: 4, wobble: 0, lid: 0 },
  trumpet: { head: -18, trunk: -1, gait: 0, run: 0, pitch: -6, wobble: 0, lid: 0 },
  dizzy:   { head: 6, trunk: 0.3, gait: 0, run: 0, pitch: 2, wobble: 1, lid: 0.5 },
  happy:   { head: -6, trunk: -0.4, gait: 0, run: 0, pitch: 0, wobble: 0, lid: 0.45 },
};
const buildMammoth = (p: Record<string, any>, seed: number) => {
  const C = p.colors ?? {}, shorn = !!p.shorn, hairy = p.hairy ?? 1;
  const col: Colors = shorn
    ? { back: new THREE.Color(C.back ?? "#b8968a"), belly: new THREE.Color(C.belly ?? "#a07e72"), stripe: new THREE.Color("#8a6a60"), stripes: 0 }
    : { back: new THREE.Color(C.back ?? "#6e4228"), belly: new THREE.Color(C.belly ?? "#4a2c1a"), stripe: new THREE.Color("#3a2214"), stripes: 0 };
  const coat = shorn ? skinMat("fine") : furMat();
  const strandCol = new THREE.Color(C.strand ?? "#5a3620");
  const outer = new THREE.Group(), root = pivot(outer), body = pivot(root);
  // body: rump (-z) to the shoulder hump and neck (+z)
  const bodyGeo = loft([V(0, 8.2, -8.6), V(0, 9.0, -6.2), V(0, 9.8, -2.5), V(0, 10.9, 1.2), V(0, 11.2, 3.6), V(0, 10.2, 6.2)],
    [[1.6, 1.7], [3.4, 3.5], [3.9, 4.0, -0.2], [4.1, 4.5, 0.1], [3.8, 4.4, 0.3], [2.8, 3.0, -0.3]], col, 44, 30, 2.2, 0.15);
  mesh(bodyGeo, coat, body);
  const legGeos: THREE.BufferGeometry[] = [];
  const legs = ([[1, 3.6], [-1, 3.6], [1, -4.8], [-1, -4.8]] as const).map(([s, z], i) => {
    const front = z > 0, hip = pivot(body, s * 2.5, 7.4, z);
    const g = loft([V(0, 1.8, 0), V(0, -1.8, front ? 0.2 : -0.2), V(0, -4.8, 0.1), V(0, -7.0, 0.1)], [[1.9, 2.1], [1.6, 1.7], [1.35, 1.4], [1.5, 1.55]], col, 18, 22, 2.2);
    mesh(g, coat, hip); legGeos.push(g);
    const pad = mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.35, 22), new THREE.MeshStandardMaterial({ color: "#3a2e26", roughness: 0.9 }), hip); pad.position.set(0, -7.25, 0.1);
    for (const tx of [-0.7, 0, 0.7]) { const n = mesh(new THREE.SphereGeometry(0.26, 10, 8), ivory(), hip); n.position.set(tx, -7.15, 1.45); n.scale.set(1, 0.6, 0.6); }
    return { hip, i, front };
  });
  // head: a tall dome with the trunk hanging from its face
  const neck = pivot(body, 0, 10.2, 6.6), head = pivot(neck);
  const headCol: Colors = { ...col, belly: col.back.clone().multiplyScalar(0.92) };
  const headGeo = loft([V(0, -2.2, 1.6), V(0, -0.6, 1.2), V(0, 1.4, 0.4), V(0, 3.0, -0.7)], [[1.6, 1.5], [2.2, 2.0], [2.1, 2.0], [1.0, 0.9]], headCol, 22, 24, 2.0);
  mesh(headGeo, coat, head);
  const trunk: THREE.Group[] = [];
  let parentT: THREE.Object3D = head, at = V(0, -1.4, 2.9);
  const segs: [number, number, number][] = [[1.25, 0.95, 2.6], [0.95, 0.7, 2.5], [0.7, 0.45, 2.3]];
  segs.forEach(([r0, r1, L], k) => {
    const piv = pivot(parentT, at.x, at.y, at.z);
    mesh(loft([V(0, 0.6, -0.1), V(0, -L * 0.5, 0.05), V(0, -L - 0.25, 0.1)], [[r0, r0], [(r0 + r1) / 2, (r0 + r1) / 2], [r1, r1]], headCol, 12, 18, 1.6), coat, piv);
    for (let w = 0; w < 5; w++) { const ring = mesh(new THREE.TorusGeometry(((r0 + r1) / 2) * 1.0, 0.05, 6, 20), new THREE.MeshStandardMaterial({ color: col.back.clone().multiplyScalar(0.55), roughness: 0.9 }), piv); ring.rotation.x = Math.PI / 2; ring.position.set(0, -L * (0.15 + w * 0.17), 0.06); } // wrinkles
    if (k === segs.length - 1) { const tip = mesh(new THREE.SphereGeometry(r1 * 1.05, 14, 10), flesh(shorn ? "#9a7468" : "#4a3020", 0.7), piv); tip.position.set(0, -L - 0.2, 0.1); }
    trunk.push(piv); parentT = piv; at = V(0, -L, 0.1);
  });
  // tusks: long, curving out, forward and up
  for (const s of [1, -1]) {
    const t = mesh(hornGeo(7.0, 0.5, -3.4, 14, 14), ivory(), head);
    t.position.set(s * 1.35, -1.3, 2.4); t.rotation.set(2.45, s * 0.25, -s * 0.32);
  }
  // ears: small and round, close to the head
  for (const s of [1, -1]) { const e = mesh(new THREE.SphereGeometry(1.1, 16, 12), coat, head); e.position.set(s * 2.2, 0.5, -0.2); e.scale.set(0.35, 1, 0.9); }
  const eyes = ([1, -1] as const).map((sx) => makeEye(head, 0.3, V(sx * 1.75, 0.3, 1.5), V(sx * 0.8, 0.1, 0.6), "#8a5a2a", plainSkin(col.back), 0.75));
  // tail with a tuft
  mesh(loft([V(0, 8.6, -8.4), V(0, 6.8, -9.2), V(0, 5.2, -9.3)], [[0.45, 0.45], [0.3, 0.3], [0.2, 0.2]], col, 10, 12), coat, body);
  // the coat of strands
  if (!shorn) {
    strands(body, fringeRoots(bodyGeo, 4200, seed + 1, 3.4 * hairy, 0.05, 0.95, 0.3), strandCol, seed + 2);
    legs.forEach((L, i) => strands(L.hip, fringeRoots(legGeos[i], 520, seed + 10 + i, 1.8 * hairy, 0, 0.55, 0.6), strandCol, seed + 20 + i));
    strands(head, fringeRoots(headGeo, 900, seed + 30, 1.6 * hairy, 0.0, 1.0, 0.5), strandCol, seed + 31);
    // a shaggy crown on top of the dome
    const r = rng(seed + 40), crown: { p: THREE.Vector3; len: number; dir: THREE.Vector3 }[] = [];
    for (let i = 0; i < 240; i++) { const a = r() * Math.PI * 2, rr = r() * 1.0; crown.push({ p: V(Math.cos(a) * rr, 2.9, -0.5 + Math.sin(a) * rr), len: 1.4 * hairy, dir: V(Math.cos(a) * 0.7, 0.8, Math.sin(a) * 0.5 + 0.3) }); }
    strands(head, crown, strandCol, seed + 41);
  }
  const S = p.scale ?? 1; root.scale.setScalar(S);
  const yaw0 = (p.yaw ?? 0) * d2r;
  const update = (f: number) => {
    const [x, z, dist, heading] = along(p, f);
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    outer.position.set(x, pos[1] ?? 0, z);
    outer.rotation.y = p.yaw === undefined && heading !== null ? heading : yaw0;
    const { pose } = statePose(p.states ?? [], MAMMOTH2, p.state ?? "idle", f, p.blend ?? 5);
    const speed = pose.run ? 2.0 : 1, ph = (dist / (10 * S)) * Math.PI * 2 + (pose.gait > 0.01 && dist === 0 ? f * 0.22 * speed : 0);
    body.position.y = Math.abs(Math.sin(ph)) * 0.35 * pose.gait + Math.sin(f * 0.09 + seed) * 0.06;
    body.rotation.x = pose.pitch * d2r;
    legs.forEach((L) => { const sw = Math.sin(ph + (L.i === 0 || L.i === 3 ? 0 : Math.PI)); L.hip.rotation.x = sw * 0.38 * pose.gait * (pose.run ? 1.35 : 1) - pose.pitch * d2r; });
    neck.rotation.x = pose.head * d2r;
    neck.rotation.z = pose.wobble * Math.sin(f * 0.35) * 0.12;
    neck.rotation.y = pose.wobble * Math.sin(f * 0.2) * 0.15 + Math.sin(f * 0.03 + seed) * 0.05;
    // trunk: positive curls it in under the face, negative lifts it up and out (a trumpet)
    const tr = pose.trunk;
    trunk.forEach((t, k) => { t.rotation.x = (tr >= 0 ? tr * 0.5 : tr * (0.9 + k * 0.25)) + Math.sin(f * 0.11 + k + seed) * 0.08 + (tr < 0 ? 0 : -0.18 * k + (k === 0 ? 0.15 : 0)); });
    const lid = Math.max(pose.lid, blinkAt(f, seed + 3));
    eyes.forEach((e) => e.set(lid, (p.look ?? [0, 0]) as [number, number]));
  };
  update(0);
  return { object: outer, update };
};

vfx.add("dino", (p, seed) => {
  const kind = p.kind ?? "trex";
  const d = kind === "trike" ? buildTrike(p, seed) : kind === "sauro" ? buildSauro(p, seed) : kind === "mammoth" ? buildMammoth(p, seed) : buildTrex(p, seed);
  d.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { object: d.object, update: (f: number) => d.update(f) };
});
