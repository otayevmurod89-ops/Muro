// Block-built animals, in the avatars' style: rigid matte boxes, flat drawn eyes, poses that snap and hold.
// They are effects (vfx), so a shot places them with "vfx": [{ "type": "mammoth" | "goose", ... }].
// Everything is a pure function of the local frame: path, state and arc are evaluated in closed form.
//
// Shared parameters
//   pos [x, y, z]          where it stands (y is usually 0)
//   yaw                    degrees, 0 faces +Z. If omitted while moving along a path it faces the way it goes
//   scale                  overall size (mammoth 1 = about 12 studs at the shoulder hump; goose 1 = about 3.2 studs tall)
//   path [{ f, pos: [x, z] }]   travel across the ground (linear between keys); gait cycles follow the distance
//   states [{ f, v }]      pose from local frame f on; poses blend over 4 frames
//   follow / lag           (generic) travel with an actor
// Mammoth states: sleep, awake, angry, walk, charge
// Goose states:   stand, angry, flap, held, fly
// Goose only:      arc { f0, f1, from: [x, y, z], to: [x, y, z], height }: thrown through the air, wings beating
import * as THREE from "three";
import { vfx } from "./index";

const d2r = Math.PI / 180;
const mat = (color: string, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = true; b.receiveShadow = true;
  return b;
};
const pivot = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type Key = { f: number; v: string };
type Pose = Record<string, number>;
/** the pose at local frame f: the active state's pose, blended from the previous one over `blend` frames */
const statePose = (states: Key[], poses: Record<string, Pose>, fallback: string, f: number, blend = 4): { pose: Pose; state: string } => {
  const ks = [...states].sort((a, b) => a.f - b.f);
  let cur = fallback, prev = fallback, since = 1e9;
  for (const k of ks) if (f >= k.f) { prev = cur; cur = k.v; since = f - k.f; }
  const P = poses[cur] ?? poses[fallback], Q = poses[prev] ?? poses[fallback];
  const u = clamp01(since / blend), e = 1 - (1 - u) * (1 - u);
  const out: Pose = {};
  for (const key of new Set([...Object.keys(P), ...Object.keys(Q)])) out[key] = (Q[key] ?? 0) + ((P[key] ?? 0) - (Q[key] ?? 0)) * e;
  return { pose: out, state: cur };
};
/** position, distance travelled and heading along a ground path at frame f */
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

/** a flat drawn eye: white square with a black pupil, or a shut line; angry brows tilt above it */
const makeEye = (size: number, side: 1 | -1) => {
  const g = new THREE.Group();
  const white = box(size, size, 0.06, mat("#f4f2ee", 0.6));
  const pupil = box(size * 0.45, size * 0.5, 0.08, mat("#141010", 0.5), 0, 0, 0.02);
  const shut = box(size * 1.05, size * 0.16, 0.08, mat("#141010", 0.5), 0, -size * 0.1, 0.03);
  const brow = box(size * 1.2, size * 0.22, 0.09, mat("#141010", 0.5), 0, size * 0.72, 0.03);
  g.add(white, pupil, shut, brow);
  return {
    group: g,
    set(open: number, angry: number, look: [number, number] = [0, 0]) {
      const o = open > 0.5;
      white.visible = pupil.visible = o; shut.visible = !o;
      white.scale.y = o ? Math.max(0.45, open) : 1;
      pupil.position.set(look[0] * size, look[1] * size - size * 0.05, 0.02);
      brow.visible = angry > 0.2;
      brow.rotation.z = side * angry * 28 * d2r;   // inner end down: angry
      brow.position.y = size * (0.72 - angry * 0.12);
    },
  };
};

// ---------------------------------------------------------------- mammoth
const MAMMOTH: Record<string, Pose> = {
  //            body drop, body pitch, head pitch, trunk curl, legs fold, eye open, angry, ears out
  sleep:  { drop: 3.3, pitch: 0, head: 22, curl: -8, fold: 1, open: 0, angry: 0, ears: 0 },
  awake:  { drop: 0, pitch: -3, head: -5, curl: 55, fold: 0, open: 1.15, angry: 0, ears: 35 },
  angry:  { drop: 0, pitch: 4, head: 14, curl: 25, fold: 0, open: 1, angry: 1, ears: 50, stomp: 1 },
  walk:   { drop: 0, pitch: 0, head: 4, curl: 12, fold: 0, open: 1, angry: 0, ears: 10, gait: 0.5 },
  charge: { drop: 0, pitch: 7, head: 24, curl: 35, fold: 0, open: 1, angry: 1, ears: 60, gait: 1 },
};
vfx.add("mammoth", (p) => {
  const S = p.scale ?? 1, fur = mat(p.color ?? "#7a4426"), furDark = mat(p.dark ?? "#552d18"), tuskM = mat("#efe6cf", 0.55), toe = mat("#d8cdb6", 0.7);
  const outer = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group();
  outer.add(root); root.add(body); root.scale.setScalar(S);
  // body: a big shaggy block with a hump over the shoulders and a skirt of long hair along the belly
  body.add(box(7, 6, 10, fur, 0, 8, 0));
  body.add(box(5.6, 2.2, 4.4, furDark, 0, 11.9, 2));                       // hump
  for (let i = 0; i < 6; i++) body.add(box(7.2, 1.2, 1.5, furDark, 0, 5.2, -4.2 + i * 1.7)); // hair skirt
  body.add(box(0.6, 2.4, 0.6, furDark, 0, 8.6, -5.3)).rotation.x = 0.4;   // tail
  // legs: four columns pivoting at the hips, with pale toenails
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[2.3, 3.4], [-2.3, 3.4], [2.3, -3.4], [-2.3, -3.4]]) {
    const hip = pivot(x, 5.4, z);
    hip.add(box(2.3, 5.4, 2.3, fur, 0, -2.7, 0));
    hip.add(box(2.4, 0.4, 0.4, toe, 0, -5.2, 1.05));
    body.add(hip); legs.push(hip);
  }
  // head: a block at the front with ears, eyes, tusks and a jointed trunk
  const head = pivot(0, 10, 5);
  body.add(head);
  head.add(box(5, 5, 4.2, fur, 0, 0, 1.6));
  head.add(box(4.2, 1.4, 3.4, furDark, 0, 3, 1.4));                         // shaggy crown
  const ears: THREE.Group[] = [];
  for (const s of [1, -1] as const) {
    const e = pivot(s * 2.5, 0.6, 0.6);
    e.add(box(0.5, 2.6, 2.2, furDark, s * 0.25, 0, -0.8));
    head.add(e); ears.push(e);
  }
  const eyes = ([1, -1] as const).map((s) => {
    const e = makeEye(0.85, s);
    e.group.position.set(s * 1.35, 0.75, 3.73);
    head.add(e.group);
    return e;
  });
  // tusks: long cream arcs curving forward and up from under the eyes
  for (const s of [1, -1] as const) {
    // out of the face, down and forward, then curling up and slightly inward (mirrored for the two sides)
    const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(s * 1.6, -1.2, 3.4), new THREE.Vector3(s * 2.3, -4.2, 5.2),
      new THREE.Vector3(s * 2.4, -3.4, 8.4), new THREE.Vector3(s * 1.5, -0.4, 8.6));
    const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.33, 8, false), tuskM);
    t.castShadow = true;
    head.add(t);
  }
  const trunk: THREE.Group[] = [];
  let parent: THREE.Object3D = head;
  const segs = [[1.7, 1.9], [1.5, 1.8], [1.3, 1.7], [1.1, 1.6], [0.9, 1.4]];
  segs.forEach(([w, h], i) => {
    const j = pivot(0, i === 0 ? -1.6 : -segs[i - 1][1], i === 0 ? 3.4 : 0);
    j.add(box(w, h, w, i % 2 ? furDark : fur, 0, -h / 2, 0));
    parent.add(j); trunk.push(j); parent = j;
  });

  const update = (f: number) => {
    const [x, z, dist, heading] = along(p, f);
    const { pose } = statePose(p.states ?? [], MAMMOTH, p.state ?? "awake", f);
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    root.position.set(x, pos[1] ?? 0, z);
    root.rotation.y = p.yaw !== undefined ? p.yaw * d2r : heading ?? 0;
    const gait = pose.gait ?? 0, stride = 10 * S;
    // the gait advances with the ground covered; standing still it does not move at all
    const ph = (dist / stride) * Math.PI * 2, run = gait > 0.75;
    const swing = gait * (run ? 34 : 22) * d2r;
    const bob = gait > 0 ? Math.abs(Math.sin(ph)) * (run ? 0.9 : 0.35) : 0;
    const stomp = (pose.stomp ?? 0) > 0.5 ? Math.max(0, Math.sin(f * 0.35)) * 40 * d2r : 0;
    body.position.y = -pose.drop + bob;
    body.rotation.x = pose.pitch * d2r;
    const fold = pose.fold;
    legs.forEach((l, i) => {
      const front = i < 2, phase = (i === 0 || i === 3 ? 0 : Math.PI) + (run && !front ? 0.6 : 0);
      l.rotation.x = Math.sin(ph + phase) * swing + (front ? -1 : 1) * fold * 78 * d2r - (i === 0 ? stomp : 0);
    });
    head.rotation.x = pose.head * d2r + (gait > 0 ? Math.sin(ph * 2) * 3 * d2r : 0);
    ears.forEach((e, i) => (e.rotation.y = (i ? 1 : -1) * -pose.ears * d2r * (1 + (gait > 0.75 ? Math.sin(ph * 2) * 0.25 : 0))));
    const curl = pose.curl + (gait > 0 ? Math.sin(ph * 2 + 1) * 10 : 0);
    trunk.forEach((t, i) => (t.rotation.x = (i === 0 ? curl * 0.3 : curl * 0.35) * d2r * (pose.drop > 1 && i === 0 ? -1 : 1)));
    eyes.forEach((e) => e.set(pose.open, pose.angry, p.look));
  };
  update(0);
  return { object: outer, update };
});

// ---------------------------------------------------------------- goose
const GOOSE: Record<string, Pose> = {
  //       neck pitch (+ = forward), head pitch, beak open, wings out, wing flap speed, body pitch, angry
  stand: { neck: 0, head: 0, beak: 0, wings: 4, flap: 0, pitch: 0, angry: 0.35 },
  angry: { neck: 55, head: -45, beak: 1, wings: 40, flap: 0.35, pitch: 10, angry: 1 },
  flap:  { neck: 25, head: -20, beak: 1, wings: 70, flap: 1, pitch: -8, angry: 1 },
  held:  { neck: 30, head: -25, beak: 1, wings: 55, flap: 0.6, pitch: 0, angry: 1 },
  fly:   { neck: 70, head: -60, beak: 1, wings: 85, flap: 1.4, pitch: 20, angry: 1 },
};
vfx.add("goose", (p) => {
  const S = p.scale ?? 0.85, white = mat(p.color ?? "#f3f1ea"), grey = mat("#c9c5bc"), orange = mat("#f08a1c", 0.6), black = mat("#141010", 0.5);
  const outer = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group();
  outer.add(root); root.add(body); root.scale.setScalar(S);
  body.position.y = 1;
  body.add(box(1.5, 1.2, 2.2, white, 0, 0.6, 0));
  body.add(box(1.1, 0.6, 0.8, grey, 0, 1.0, -1.25)).rotation.x = -0.5;       // tail
  const wings = ([1, -1] as const).map((s) => {
    const w = pivot(s * 0.75, 1.1, 0.1);
    w.add(box(0.16, 0.9, 1.7, grey, s * 0.08, -0.4, -0.1));
    body.add(w);
    return w;
  });
  const legs: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const l = pivot(s * 0.35, 0.05, 0.1);
    l.add(box(0.18, 1.0, 0.18, orange, 0, -0.5, 0));
    l.add(box(0.5, 0.1, 0.6, orange, 0, -1.0, 0.15));
    body.add(l); legs.push(l);
  }
  const neck = pivot(0, 1.0, 0.85);
  neck.add(box(0.48, 1.8, 0.48, white, 0, 0.9, 0));
  body.add(neck);
  const head = pivot(0, 1.8, 0);
  head.add(box(0.7, 0.62, 0.95, white, 0, 0.25, 0.15));
  const beakTop = box(0.4, 0.17, 0.62, orange, 0, 0.2, 0.9);
  const beakLow = pivot(0, 0.1, 0.62);
  beakLow.add(box(0.36, 0.13, 0.56, orange, 0, -0.06, 0.27));
  head.add(beakTop, beakLow, box(0.22, 0.2, 0.2, black, 0, 0.36, 0.66));     // knob over the beak
  const eyes = ([1, -1] as const).map((s) => {
    const e = makeEye(0.24, s);
    e.group.position.set(s * 0.36, 0.38, 0.35);
    e.group.rotation.y = s * Math.PI / 2;
    head.add(e.group);
    return e;
  });
  neck.add(head);

  const update = (f: number) => {
    const { pose, state } = statePose(p.states ?? [], GOOSE, p.state ?? "stand", f, 3);
    let [x, z, dist, heading] = along(p, f);
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    let y = pos[1] ?? 0, spin = 0;
    const arc = p.arc as { f0: number; f1: number; from: number[]; to: number[]; height?: number } | undefined;
    if (arc && f >= arc.f0) {
      const u = clamp01((f - arc.f0) / Math.max(1, arc.f1 - arc.f0));
      x = arc.from[0] + (arc.to[0] - arc.from[0]) * u;
      y = arc.from[1] + (arc.to[1] - arc.from[1]) * u + 4 * (arc.height ?? 3) * u * (1 - u);
      z = arc.from[2] + (arc.to[2] - arc.from[2]) * u;
      heading = Math.atan2(arc.to[0] - arc.from[0], arc.to[2] - arc.from[2]);
      spin = u < 1 ? Math.sin(u * Math.PI * 3) * 25 * d2r : 0;
    }
    root.position.set(x, y, z);
    root.rotation.y = p.yaw !== undefined ? p.yaw * d2r : heading ?? 0;
    root.rotation.z = spin;
    const airborne = state === "fly" || state === "held" || (arc !== undefined && f >= arc.f0 && f < arc.f1);
    const ph = dist / (1.2 * S) * Math.PI * 2;
    body.rotation.x = pose.pitch * d2r;
    body.position.y = 1 + (dist > 0 && !airborne ? Math.abs(Math.sin(ph)) * 0.15 : 0);
    legs.forEach((l, i) => (l.rotation.x = airborne ? 50 * d2r : dist > 0 ? Math.sin(ph + i * Math.PI) * 35 * d2r : 0));
    const beat = pose.flap > 0 ? Math.sin(f * (0.9 + pose.flap * 0.8)) : 0;   // fast wing beats; a pure function of f
    wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (pose.wings + beat * 30 * Math.min(1, pose.flap)) * d2r));
    // the neck stabs forward and back while honking
    const honk = pose.beak > 0.5 ? Math.max(0, Math.sin(f * 0.5)) : 0;
    neck.rotation.x = (pose.neck + honk * 12) * d2r;
    head.rotation.x = (pose.head - honk * 8) * d2r;
    beakLow.rotation.x = (pose.beak > 0.5 ? 10 + honk * 22 : 0) * d2r;
    eyes.forEach((e) => e.set(1, pose.angry));
  };
  update(0);
  return { object: outer, update };
});
