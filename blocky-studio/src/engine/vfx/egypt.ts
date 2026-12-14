// Egypt-story effects: a camel, a crocodile, the Pharaoh's golden palanquin and a river splash. Pure functions of the frame.
//   camel      { pos:[x,y,z], yaw, path [{f, pos:[x,z]}], scale, states [{f, v}] }  states: stand, walk, kneel, chew, startled
//              about 9 studs tall at the head; faces +Z
//   crocodile  { pos, yaw, path, scale, states }  states: lurk (in the water, only eyes and nostrils up), crawl, snap (jaws wide), smile
//              about 12 studs long
//   palanquin  { pos, yaw, path, scale }  a golden carrying chair under a canopy on four poles; the seat top is at y = 3.4
//              (a seated character: rise 3.4 and the "sit" clip, if any); carriers are separate actors at the pole ends (x = +-2.6, z = +-4.6)
//   splash     { pos:[x,y,z], f0, size }  a column of white water, a ring and flying drops, starting at local frame f0
import * as THREE from "three";
import { vfx } from "./index";
import { taperTube } from "../avatar/beard";

const d2r = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const shadeAll = <T extends THREE.Object3D>(o: T) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const pivot = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const ell = (rx: number, ry: number, rz: number, seg = 24) => { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)); g.scale(rx, ry, rz); return g; };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const M = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!M.has(k)) M.set(k, f()); return M.get(k) as T; };
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => once("t" + key, () => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t;
});

type Key = { f: number; v: string };
const statePose = (p: Record<string, any>, f: number, poses: Record<string, Record<string, number>>, fallback: string) => {
  const ks = [...((p.states ?? []) as Key[])].sort((a, b) => a.f - b.f);
  let cur = p.state ?? fallback, prev = cur, since = 1e9;
  for (const k of ks) if (f >= k.f) { prev = cur; cur = k.v; since = f - k.f; }
  const P = poses[cur] ?? poses[fallback], Q = poses[prev] ?? poses[fallback], u = clamp01(since / 6), e = u * u * (3 - 2 * u), out: Record<string, number> = {};
  for (const k of new Set([...Object.keys(P), ...Object.keys(Q)])) out[k] = (Q[k] ?? 0) + ((P[k] ?? 0) - (Q[k] ?? 0)) * e;
  return out;
};
/** position, distance and heading along a ground path */
const along = (p: Record<string, any>, f: number): [number, number, number, number | null] => {
  const pos = (p.pos ?? [0, 0, 0]) as number[], path = p.path as { f: number; pos: [number, number] }[] | undefined;
  if (!path || path.length < 2) return [pos[0], pos[2], 0, null];
  let dist = 0, x = path[0].pos[0], z = path[0].pos[1], head: number | null = null;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b.pos[0] - a.pos[0], dz = b.pos[1] - a.pos[1], len = Math.hypot(dx, dz), u = b.f === a.f ? 1 : clamp01((f - a.f) / (b.f - a.f));
    if (len > 0.001 && (u > 0 || i === 1)) head = Math.atan2(dx, dz);
    x = a.pos[0] + dx * u; z = a.pos[1] + dz * u; dist += len * u; if (u < 1) break;
  }
  return [x, z, dist, head];
};

/** a big friendly cartoon eye: white ball, dark pupil with a highlight, a heavy lid that can droop */
const eye = (r: number, lidColor: THREE.Material) => {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(r, 18, 14), once("eyeW", () => new THREE.MeshStandardMaterial({ color: "#f8f6f0", roughness: 0.3 }))));
  g.add(mesh(new THREE.SphereGeometry(r * 0.55, 14, 10), once("eyeP", () => new THREE.MeshStandardMaterial({ color: "#141010", roughness: 0.2 })), 0, 0, r * 0.62));
  g.add(mesh(new THREE.SphereGeometry(r * 0.16, 8, 6), once("eyeH", () => new THREE.MeshBasicMaterial({ color: "#ffffff" })), r * 0.18, r * 0.2, r * 1.0));
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.08, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidColor); g.add(lid);
  g.userData.lid = lid;
  return g;
};

// ------------------------------------------------------------------ camel
const CAMEL: Record<string, Record<string, number>> = {
  stand:    { neck: 0, head: 0, kneel: 0, gait: 0, jaw: 0, lid: 0.35, ears: 0 },
  walk:     { neck: 6, head: -4, kneel: 0, gait: 1, jaw: 0, lid: 0.4, ears: 0 },
  kneel:    { neck: -6, head: 6, kneel: 1, gait: 0, jaw: 0, lid: 0.55, ears: 0 },
  chew:     { neck: -4, head: 4, kneel: 1, gait: 0, jaw: 1, lid: 0.6, ears: 0 },
  startled: { neck: 18, head: -14, kneel: 0, gait: 0, jaw: 0.6, lid: -0.2, ears: 1 },
};
const camelFur = (base: string) => canvasTex("camel" + base, 512, 512, (g) => {
  const R = rnd(41), c = new THREE.Color(base); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { const k = 0.8 + R() * 0.35; g.strokeStyle = "#" + c.clone().multiplyScalar(k).getHexString(); g.lineWidth = 1 + R(); const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + 5 + R() * 6); g.stroke(); }
}, [3, 3]);
const rugTex = () => canvasTex("rug", 512, 256, (g) => { // a woven saddle blanket: red with bands, diamonds and a fringe
  g.fillStyle = "#b02a22"; g.fillRect(0, 0, 512, 256);
  for (const [y, h, c] of [[0, 26, "#f0c040"], [36, 10, "#1e4a8a"], [220, 10, "#1e4a8a"], [230, 26, "#f0c040"]] as const) { g.fillStyle = c; g.fillRect(0, y, 512, h); }
  for (let x = 16; x < 512; x += 48) { g.fillStyle = "#f4ead0"; g.beginPath(); g.moveTo(x, 128 - 40); g.lineTo(x + 22, 128); g.lineTo(x, 128 + 40); g.lineTo(x - 22, 128); g.fill(); g.fillStyle = "#1e4a8a"; g.beginPath(); g.moveTo(x, 110); g.lineTo(x + 10, 128); g.lineTo(x, 146); g.lineTo(x - 10, 128); g.fill(); }
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.1})`; g.fillRect(Math.random() * 512, Math.random() * 256, 2, 1); }
});
vfx.add("camel", (p, seed) => {
  const S = p.scale ?? 1, root = new THREE.Group(), body = pivot(0, 6.2, 0); root.add(body); root.scale.setScalar(S);
  const fur = new THREE.MeshStandardMaterial({ map: camelFur(p.color ?? "#c8995e"), roughness: 0.95 }), dark = new THREE.MeshStandardMaterial({ color: "#6a4a2a", roughness: 0.9 });
  const hoofM = new THREE.MeshStandardMaterial({ color: "#3a2a1c", roughness: 0.8 });
  body.add(mesh(ell(1.9, 1.5, 3.3), fur));                                        // barrel
  body.add(mesh(ell(1.5, 1.6, 1.7), fur, 0, 1.3, -0.2));                          // hump
  body.add(mesh(ell(0.5, 0.6, 0.5), fur, 0, 2.7, -0.2));                          // hump top
  const rug = mesh(new THREE.CylinderGeometry(2.05, 2.05, 3.0, 28, 1, true, -Math.PI * 0.62, Math.PI * 1.24), new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 0.9, side: THREE.DoubleSide }), 0, 0.2, 0.9, 0, 0, Math.PI / 2);
  rug.rotation.set(0, Math.PI / 2, Math.PI / 2); rug.scale.set(1, 1, 0.92); body.add(rug);
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) body.add(mesh(new THREE.ConeGeometry(0.08, 0.4, 6), new THREE.MeshStandardMaterial({ color: "#f0c040" }), s * 1.92, -1.35, -0.3 + i * 0.28, Math.PI));
  body.add(mesh(taperTube([V(0, 0.2, -3.1), V(0, -0.6, -3.5), V(0.1, -1.6, -3.45)], [0.14, 0.12, 0.08], 8, false, 10), dark)); // tail
  body.add(mesh(ell(0.25, 0.4, 0.2), dark, 0.1, -1.9, -3.45));
  // neck and head: the neck curves down and forward then up
  const neck = pivot(0, 0.6, 2.8); body.add(neck);
  neck.add(mesh(taperTube([V(0, 0, 0), V(0, 0.2, 1.2), V(0, 1.2, 2.2), V(0, 2.8, 2.6)], [0.95, 0.75, 0.6, 0.55], 14, false, 24), fur));
  neck.add(mesh(taperTube([V(0, 0.3, 0.6), V(0, 1.0, 1.8), V(0, 2.4, 2.4)], [0.12, 0.18, 0.1], 8, false, 14), dark, 0, 0.55, 0)); // mane
  const head = pivot(0, 3.0, 2.7); neck.add(head);
  head.add(mesh(ell(0.62, 0.65, 0.8), fur, 0, 0, 0.1));
  head.add(mesh(ell(0.48, 0.45, 0.8), fur, 0, -0.25, 0.85));                      // muzzle
  head.add(mesh(ell(0.5, 0.22, 0.3), fur, 0, -0.18, 1.45));                       // nose pad
  for (const s of [-1, 1]) head.add(mesh(ell(0.08, 0.05, 0.12), dark, s * 0.2, -0.1, 1.7));
  const lip = new THREE.MeshStandardMaterial({ color: "#a07048", roughness: 0.9 });
  const jaw = pivot(0, -0.5, 0.6); head.add(jaw); jaw.add(mesh(ell(0.38, 0.2, 0.75), lip, 0, 0, 0.45));
  head.add(mesh(ell(0.4, 0.12, 0.35), lip, 0, -0.4, 1.4));                         // the floppy upper lip
  const eyes: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const e = eye(0.24, fur); e.position.set(s * 0.5, 0.25, 0.45); e.rotation.y = s * 0.55; head.add(e); eyes.push(e);
    head.add(mesh(taperTube([V(s * 0.5, 0.45, 0.6), V(s * 0.62, 0.45, 0.4)], [0.04, 0.02], 4, false, 4), dark)); // lashes line
  }
  const ears: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const ear = mesh(ell(0.12, 0.25, 0.1), fur, s * 0.45, 0.6, -0.25, 0, 0, s * 0.5); head.add(ear); ears.push(ear); }
  // legs: long, with knobbly knees and broad padded feet
  const legs: { hip: THREE.Group; knee: THREE.Group; s: number; front: number }[] = [];
  for (const [x, z, front] of [[1.0, 2.0, 1], [-1.0, 2.0, 1], [1.0, -2.2, 0], [-1.0, -2.2, 0]] as const) {
    const hip = pivot(x, -0.8, z); body.add(hip);
    hip.add(mesh(taperTube([V(0, 0.4, 0), V(0, -1.3, 0.05), V(0, -2.6, 0)], [0.7, 0.45, 0.3], 12, false, 12), fur));
    const knee = pivot(0, -2.7, 0); hip.add(knee);
    knee.add(mesh(new THREE.SphereGeometry(0.34, 14, 10), fur));
    knee.add(mesh(taperTube([V(0, 0, 0), V(0, -1.3, 0), V(0, -2.4, 0)], [0.28, 0.22, 0.22], 10, false, 10), fur));
    knee.add(mesh(ell(0.45, 0.2, 0.6), hoofM, 0, -2.55, 0.15));
    legs.push({ hip, knee, s: x > 0 ? 1 : -1, front });
  }
  shadeAll(root);
  const update = (f: number) => {
    const P = statePose(p, f, CAMEL, "stand"), [x, z, dist, hd] = along(p, f), pos = (p.pos ?? [0, 0, 0]) as number[];
    const ph = (dist / 7) * Math.PI * 2 + (P.gait > 0 && dist === 0 ? f * 0.25 : 0);
    root.position.set(x, pos[1] ?? 0, z); root.rotation.y = p.yaw !== undefined ? p.yaw * d2r : hd ?? 0;
    const k = P.kneel;
    body.position.y = 6.2 - k * 4.3 + P.gait * Math.abs(Math.sin(ph)) * 0.2; body.rotation.x = k * 0.05;
    for (const l of legs) { // a pacing gait (both legs of a side together); kneeling folds every leg under the body
      const sw = P.gait * Math.sin(ph + (l.s > 0 ? 0 : Math.PI)) * 22;
      l.hip.rotation.x = (sw + k * (l.front ? 82 : -82)) * d2r; l.knee.rotation.x = (Math.max(0, -sw) * 0.8 + k * (l.front ? -165 : 165)) * d2r;
    }
    neck.rotation.x = -P.neck * d2r + Math.sin(f * 0.07 + seed) * 0.03; head.rotation.x = P.head * d2r;
    jaw.rotation.x = P.jaw * (0.12 + 0.12 * Math.sin(f * 0.6)); jaw.rotation.z = P.jaw * 0.08 * Math.sin(f * 0.3); // chewing sideways
    const blink = (f + seed * 13) % 97 < 4 ? 1 : 0;
    for (const e of eyes) { const lid = e.userData.lid as THREE.Mesh; lid.rotation.x = -Math.PI / 2 + (0.35 + clamp01(P.lid + blink)) * 1.6; }
    for (const [i, e] of ears.entries()) e.rotation.x = -P.ears * 0.6 + Math.sin(f * 0.11 + i) * 0.05;
  };
  update(0);
  return { object: root, update };
});

// ------------------------------------------------------------------ crocodile
const CROC: Record<string, Record<string, number>> = {
  lurk:  { sink: 1, jaw: 0.04, crawl: 0, tail: 0.2, smile: 0 },
  crawl: { sink: 0, jaw: 0.08, crawl: 1, tail: 1, smile: 0 },
  snap:  { sink: 0.2, jaw: 1, crawl: 0, tail: 0.6, smile: 0 },
  smile: { sink: 0.5, jaw: 0.25, crawl: 0, tail: 0.4, smile: 1 },
};
const scaleTex = () => canvasTex("croc", 512, 512, (g) => { // armoured hide: rows of square scutes with bumps, darker on top
  g.fillStyle = "#3e4a26"; g.fillRect(0, 0, 512, 512); const R = rnd(77);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 512; x += 32) {
    const c = 0.8 + R() * 0.35; g.fillStyle = `rgb(${Math.round(70 * c)},${Math.round(84 * c)},${Math.round(44 * c)})`;
    g.beginPath(); g.roundRect(x + 2, y + 2, 28, 28, 7); g.fill(); g.fillStyle = "rgba(255,255,220,0.12)"; g.beginPath(); g.arc(x + 12, y + 12, 6, 0, Math.PI * 2); g.fill();
  }
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(10,14,6,0.0)"); gr.addColorStop(0.7, "rgba(230,220,160,0.0)"); gr.addColorStop(1, "rgba(220,210,150,0.55)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
}, [4, 1]);
vfx.add("crocodile", (p, seed) => {
  const S = p.scale ?? 1, root = new THREE.Group(), body = pivot(0, 0.75, 0); root.add(body); root.scale.setScalar(S);
  const hide = new THREE.MeshStandardMaterial({ map: scaleTex(), roughness: 0.55 }), belly = new THREE.MeshStandardMaterial({ color: "#c8c090", roughness: 0.7 });
  const mouthM = new THREE.MeshStandardMaterial({ color: "#d86a6a", roughness: 0.6 }), toothM = new THREE.MeshStandardMaterial({ color: "#f4f0e0", roughness: 0.4 });
  body.add(mesh(ell(1.25, 0.72, 2.7, 32), hide)); // torso
  for (let i = 0; i < 9; i++) for (const s of [-0.35, 0.35]) body.add(mesh(new THREE.ConeGeometry(0.14, 0.32, 5), hide, s, 0.72, -2 + i * 0.5)); // scute ridges
  const tail = pivot(0, 0, -2.2); body.add(tail);
  const tailSeg: THREE.Group[] = []; let parent: THREE.Group = tail;
  for (let i = 0; i < 4; i++) { const r0 = 0.85 - i * 0.2, seg = pivot(0, 0, i === 0 ? 0 : -1.4); parent.add(seg); seg.add(mesh(taperTube([V(0, 0, 0), V(0, 0, -1.45)], [r0, r0 - 0.2], 12, false, 4), hide)); (seg.children[0] as THREE.Mesh).scale.set(1, 0.6, 1); seg.add(mesh(new THREE.ConeGeometry(0.12, 0.34, 4), hide, 0, r0 * 0.6, -0.7)); tailSeg.push(seg); parent = seg; }
  const head = pivot(0, 0.1, 2.2); body.add(head);
  head.add(mesh(ell(0.95, 0.55, 0.9), hide, 0, 0.1, 0.3));                            // skull
  head.add(mesh(ell(0.72, 0.3, 1.6, 28), hide, 0, 0.12, 1.9)); // upper snout
  for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), hide, s * 0.18, 0.32, 3.3)); // nostrils
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) head.add(mesh(new THREE.ConeGeometry(0.06, 0.24, 5), toothM, s * (0.62 - i * 0.03), -0.12, 0.9 + i * 0.28, Math.PI));
  head.add(mesh(ell(0.7, 0.08, 1.5), mouthM, 0, -0.05, 1.9));                         // palate
  const jaw = pivot(0, -0.08, 0.5); head.add(jaw);
  jaw.add(mesh(ell(0.66, 0.2, 1.5, 24), belly, 0, -0.05, 1.4));
  jaw.add(mesh(ell(0.62, 0.06, 1.3), mouthM, 0, 0.12, 1.4));
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) jaw.add(mesh(new THREE.ConeGeometry(0.06, 0.22, 5), toothM, s * (0.56 - i * 0.03), 0.2, 0.5 + i * 0.3));
  const eyes: THREE.Group[] = [];
  for (const s of [-1, 1]) { head.add(mesh(ell(0.3, 0.28, 0.34), hide, s * 0.45, 0.55, 0.45)); const e = eye(0.2, hide); e.position.set(s * 0.45, 0.68, 0.6); e.rotation.y = s * 0.3; head.add(e); eyes.push(e); }
  const legs: { g: THREE.Group; ph: number }[] = [];
  for (const [x, z, ph] of [[1, 1.5, 0], [-1, 1.5, Math.PI], [1, -1.6, Math.PI], [-1, -1.6, 0]] as const) {
    const g = pivot(x * 0.95, -0.15, z); body.add(g);
    g.add(mesh(taperTube([V(0, 0, 0), V(x * 0.9, -0.1, 0.1), V(x * 1.1, -0.6, 0.25)], [0.34, 0.26, 0.2], 10, false, 8), hide)); // sprawling elbows
    for (let t = -1; t <= 1; t++) g.add(mesh(taperTube([V(x * 1.1, -0.65, 0.25), V(x * 1.1 + t * 0.15, -0.7, 0.6)], [0.08, 0.05], 6, false, 3), hide));
    legs.push({ g, ph });
  }
  shadeAll(root);
  const update = (f: number) => {
    const P = statePose(p, f, CROC, "lurk"), [x, z, dist, hd] = along(p, f), pos = (p.pos ?? [0, 0, 0]) as number[];
    root.position.set(x, (pos[1] ?? 0) - P.sink * 0.95 + Math.sin(f * 0.06 + seed) * 0.04 * P.sink, z);
    root.rotation.y = p.yaw !== undefined ? p.yaw * d2r : hd ?? 0;
    const ph = dist * 1.4 + (P.crawl > 0 && dist === 0 ? f * 0.2 : 0);
    for (const l of legs) { l.g.rotation.y = P.crawl * Math.sin(ph + l.ph) * 0.5; l.g.rotation.z = P.crawl * Math.max(0, Math.sin(ph + l.ph)) * 0.25; }
    body.rotation.y = P.crawl * Math.sin(ph) * 0.08;
    tailSeg.forEach((s, i) => { s.rotation.y = (P.tail * 0.18 + P.crawl * 0.1) * Math.sin(f * 0.12 + seed - i * 0.9); });
    jaw.rotation.x = P.jaw * 0.75 + (P.jaw > 0.8 ? Math.sin(f * 0.8) * 0.06 : 0);
    head.rotation.x = -P.jaw * 0.25 - P.smile * 0.08;
    const blink = (f + seed * 7) % 113 < 4 ? 1 : 0;
    for (const e of eyes) { const lid = e.userData.lid as THREE.Mesh; lid.rotation.x = -Math.PI / 2 + (0.45 + 0.6 * blink - 0.3 * P.smile + 0.2 * (1 - P.jaw)) * 1.4; }
  };
  update(0);
  return { object: root, update };
});

// ------------------------------------------------------------------ palanquin
const goldM = () => once("goldP", () => new THREE.MeshStandardMaterial({ color: "#e6b84a", metalness: 0.8, roughness: 0.25, emissive: "#4a3008", emissiveIntensity: 0.3 }));
const lapis = () => once("lapis", () => new THREE.MeshStandardMaterial({ color: "#1f4fa0", roughness: 0.35, metalness: 0.2 }));
const featherTex = () => canvasTex("wing", 512, 256, (g) => { // inlaid wing panels on the chair's sides: rows of gold, lapis and carnelian feathers
  g.fillStyle = "#d9a93a"; g.fillRect(0, 0, 512, 256);
  const cols = ["#1f4fa0", "#2a9a9a", "#b8462e", "#d9a93a"];
  for (let r = 0; r < 5; r++) for (let i = 0; i < 18; i++) { const x = i * 30 + (r % 2) * 15, y = 20 + r * 46; g.fillStyle = cols[(r + i) % 4]; g.beginPath(); g.ellipse(x, y + 18, 12, 22, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = "rgba(60,30,0,0.6)"; g.lineWidth = 2; g.stroke(); }
});
vfx.add("palanquin", (p) => {
  const S = p.scale ?? 1, root = new THREE.Group(), chair = new THREE.Group(); root.add(chair); root.scale.setScalar(S);
  const au = goldM(), wing = new THREE.MeshStandardMaterial({ map: featherTex(), roughness: 0.35, metalness: 0.5 });
  const linen = new THREE.MeshStandardMaterial({ color: "#f6f0e2", roughness: 0.9, side: THREE.DoubleSide });
  // carrying poles at shoulder height of the bearers
  for (const s of [-1, 1]) chair.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 10.4, 12), au, s * 2.6, 3.6, 0, Math.PI / 2));
  for (const s of [-1, 1]) for (const z of [-5.2, 5.2]) chair.add(mesh(new THREE.SphereGeometry(0.24, 12, 10), au, s * 2.6, 3.6, z));
  // platform, seat, high back and arm sides with inlaid wings, lion-paw feet
  chair.add(mesh(new THREE.CylinderGeometry(1, 1, 0.35, 4, 1), au, 0, 3.0, 0, 0, Math.PI / 4)); (chair.children[chair.children.length - 1] as THREE.Mesh).scale.set(3.9, 1, 3.4);
  chair.add(mesh(new THREE.BoxGeometry(3.0, 0.3, 2.6), lapis(), 0, 3.3, 0));
  chair.add(mesh(new THREE.BoxGeometry(3.0, 3.4, 0.3), wing, 0, 5.0, -1.3));
  chair.add(mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.3, 24, 1, false, 0, Math.PI), au, 0, 6.7, -1.3, Math.PI / 2, 0, -Math.PI / 2)); // rounded back top
  for (const s of [-1, 1]) { chair.add(mesh(new THREE.BoxGeometry(0.3, 1.5, 2.6), wing, s * 1.5, 4.0, 0)); chair.add(mesh(new THREE.SphereGeometry(0.32, 14, 10), au, s * 1.5, 4.85, 1.2)); } // armrests with lion heads (knobs)
  // canopy: four slim papyrus columns and a fringed linen roof
  for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) {
    chair.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.6, 10), au, x, 6.0, z));
    chair.add(mesh(new THREE.ConeGeometry(0.3, 0.45, 10), au, x, 8.95, z, Math.PI));
  }
  chair.add(mesh(new THREE.BoxGeometry(4.6, 0.25, 4.6), au, 0, 9.25, 0));
  const roof = new THREE.PlaneGeometry(4.8, 4.8, 8, 8), rp = roof.getAttribute("position");
  for (let i = 0; i < rp.count; i++) rp.setZ(i, 0.35 * Math.cos(rp.getX(i) * 0.6) * Math.cos(rp.getY(i) * 0.6));
  roof.computeVertexNormals(); chair.add(mesh(roof, linen, 0, 9.4, 0, -Math.PI / 2));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, x = Math.max(-2.3, Math.min(2.3, Math.cos(a) * 3.3)), z = Math.max(-2.3, Math.min(2.3, Math.sin(a) * 3.3)); chair.add(mesh(new THREE.ConeGeometry(0.1, 0.4, 6), lapis(), x, 8.95, z, Math.PI)); }
  // a winged sun disc on the canopy front
  chair.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 20), au, 0, 9.65, 2.4, Math.PI / 2));
  for (const s of [-1, 1]) chair.add(mesh(new THREE.BoxGeometry(1.4, 0.3, 0.06), wing, s * 1.1, 9.65, 2.42));
  shadeAll(root);
  const update = (f: number) => {
    const [x, z, dist, hd] = along(p, f), pos = (p.pos ?? [0, 0, 0]) as number[];
    root.position.set(x, (pos[1] ?? 0) + (dist > 0 ? Math.abs(Math.sin(dist * 0.9)) * 0.12 : 0), z);
    root.rotation.y = p.yaw !== undefined ? p.yaw * d2r : hd ?? 0;
    chair.rotation.z = dist > 0 ? Math.sin(dist * 0.45) * 0.02 : 0;
  };
  update(0);
  return { object: root, update };
});

// ------------------------------------------------------------------ splash
vfx.add("splash", (p, seed) => {
  // white foam, not glass: a crown wall that flares out, a jet broken into foam blobs, a ring and many drops
  const root = new THREE.Group(), pos = (p.pos ?? [0, 0, 0]) as number[], S = p.size ?? 1, f0 = p.f0 ?? 0;
  root.position.set(pos[0], pos[1] ?? 0, pos[2]);
  const foam = new THREE.MeshStandardMaterial({ color: "#f4faff", roughness: 0.75, metalness: 0, transparent: true, opacity: 0.92, emissive: "#9cc8e0", emissiveIntensity: 0.25 });
  const sheet = new THREE.MeshStandardMaterial({ color: "#e6f4ff", roughness: 0.45, metalness: 0, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.9, 1, 40, 1, true), sheet); root.add(crown);
  const R = rnd(seed + 3);
  const blobs = Array.from({ length: 22 }, (_, k) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), foam); root.add(m);
    return { m, h: k / 22, ox: (R() - 0.5) * 0.9, oz: (R() - 0.5) * 0.9, r: 0.35 + R() * 0.35 };
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 8, 48), foam.clone()); ring.rotation.x = Math.PI / 2; root.add(ring);
  const drops = Array.from({ length: 110 }, () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 + R() * 0.13, 0), foam); root.add(m);
    const a = R() * Math.PI * 2, sp = 0.15 + R() * 0.5; return { m, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 0.5 + R() * 1.1 };
  });
  const update = (f: number) => {
    const t = f - f0; root.visible = t >= 0 && t < 60; if (!root.visible) return;
    const u = t / 60;
    const ch = S * Math.max(0.01, Math.sin(Math.min(1, t / 22) * Math.PI) * 3.2);
    crown.scale.set(S * (1 + t * 0.09), ch, S * (1 + t * 0.09)); crown.position.y = ch / 2;
    (crown.material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - u);
    const jet = S * 6.5 * Math.sin(Math.min(1, t / 30) * Math.PI);           // top of the jet rises and falls
    for (const b of blobs) {
      const y = b.h * jet, spread = 1 + b.h * 0.8 + t * 0.02;
      b.m.position.set(b.ox * S * spread, y, b.oz * S * spread);
      b.m.scale.setScalar(S * b.r * (1 - b.h * 0.45) * (1 - u * 0.6));
      b.m.visible = jet > 0.2 && y <= jet;
    }
    ring.scale.setScalar(S * (1.3 + t * 0.22)); (ring.material as THREE.MeshStandardMaterial).opacity = 0.85 * (1 - u);
    for (const d of drops) { const tt = t * S; d.m.position.set(d.vx * tt, Math.max(-1, d.vy * tt - 0.025 * tt * tt), d.vz * tt); d.m.visible = d.m.position.y > -0.5; }
  };
  update(0);
  return { object: root, update };
});
