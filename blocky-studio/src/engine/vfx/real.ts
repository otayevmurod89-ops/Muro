// Real (scanned/sculpted, textured) animals from glTF models, used in place of the procedural ones when "real": true.
//   realRex     — rigged T-rex with clips idle, run, bite, roar, attack_tail (model "trex").
//                 states (same names as the procedural trex): idle, walk|run -> run, roar|open -> roar, snap -> bite,
//                 spit|pain|shake -> idle. Cross-fades over `blend` frames. Root motion is cancelled (it stays on its mark;
//                 `path` moves it, as for the procedural dinosaurs).
//   realHen     — rigged rooster ("rooster"), posed procedurally: idle (breathing, head jerks), peck, run (hop + leg swing),
//                 up (neck stretched, head tilted up to the sky).
// Common params: pos [x,y,z], yaw (deg, 0 faces +Z; omitted on a path = faces the way it goes), scale, states [{f, v}], path.
import * as THREE from "three";
import { vfx } from "./index";
import { fitHeight, hasModel, instance, shadowAll } from "../assets";

const d2r = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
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
type St = { f: number; v: string };
const stateAt = (states: St[], def: string, f: number) => {
  const s = [...(states.length ? states : [{ f: 0, v: def }])].sort((a, b) => a.f - b.f);
  let i = 0;
  for (let k = 0; k < s.length; k++) if (s[k].f <= f) i = k;
  return { cur: s[i], prev: i > 0 ? s[i - 1] : null };
};

const REX_CLIP: Record<string, string> = { idle: "idle", walk: "run", run: "run", roar: "roar", open: "roar", snap: "bite", bite: "bite", spit: "idle", pain: "roar", shake: "idle", smile: "idle", bow: "idle", tail: "attack_tail" };
// where in each clip the useful action starts (seconds) and its playback speed
const REX_START: Record<string, number> = { idle: 0, run: 0, roar: 0.4, bite: 0.2, attack_tail: 0 };
const REX_SPEED: Record<string, number> = { idle: 1, run: 1, roar: 1, bite: 1, attack_tail: 1 };

vfx.add("realRex", (p, seed) => {
  const outer = new THREE.Group();
  if (!hasModel("trex")) return { object: outer, update: () => {} };
  const { object: o, clips } = instance("trex");
  shadowAll(o);
  o.traverse((m: any) => { if (m.isMesh && m.material) { m.material.side = THREE.FrontSide; m.material.roughness = 0.62; m.material.envMapIntensity = 0.6; } });
  const S = p.scale ?? 1;
  const wrap = fitHeight(o, (p.height ?? 21) * S);
  outer.add(wrap);
  const mixer = new THREE.AnimationMixer(o);
  const acts = new Map<string, THREE.AnimationAction>();
  for (const c of clips) { const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); acts.set(c.name, a); }
  const spine = o.getObjectByName("bn_Spine.4_4") ?? o.getObjectByName("bn_Spine");
  // reference spine position (idle, t=0) in wrap space
  const tmp = new THREE.Vector3();
  const spinePos = () => { o.updateMatrixWorld(true); spine!.getWorldPosition(tmp); return wrap.worldToLocal(tmp.clone()); };
  const base = o.position.clone();
  const setPose = (name: string, t: number, w: number) => { const a = acts.get(name); if (!a) return; a.setEffectiveWeight(w); a.time = t % a.getClip().duration; };
  outer.updateMatrixWorld(true);
  for (const a of acts.values()) a.setEffectiveWeight(0);
  setPose("idle", 0, 1); mixer.update(0);
  const ref = spine ? spinePos() : new THREE.Vector3();
  const blend = p.blend ?? 8, yaw0 = (p.yaw ?? 0) * d2r, y0 = (p.pos ?? [0, 0, 0])[1] ?? 0;
  const update = (f: number) => {
    const [x, z, , heading] = along(p, f);
    outer.position.set(x, y0, z);
    outer.rotation.y = p.yaw === undefined || p.yaw === null ? (heading ?? 0) : yaw0;
    const { cur, prev } = stateAt(p.states ?? [], p.state ?? "idle", f);
    for (const a of acts.values()) a.setEffectiveWeight(0);
    const clipOf = (v: string) => REX_CLIP[v] ?? "idle";
    const tOf = (s: St, ff: number) => REX_START[clipOf(s.v)] + Math.max(0, ff - s.f) / 30 * (REX_SPEED[clipOf(s.v)] ?? 1) * (p.speed ?? 1) + (p.offset ?? 0) + (seed % 7) * 0.13 * (clipOf(s.v) === "idle" ? 1 : 0);
    const w = prev ? clamp01((f - cur.f) / blend) : 1;
    if (prev && w < 1) {
      if (clipOf(prev.v) === clipOf(cur.v)) setPose(clipOf(cur.v), tOf(prev, f), 1);
      else { setPose(clipOf(prev.v), tOf(prev, f), 1 - w); setPose(clipOf(cur.v), tOf(cur, f), w); }
    } else setPose(clipOf(cur.v), tOf(cur, f), 1);
    mixer.update(0);
    if (spine) { o.position.copy(base); const sp = spinePos(); const k = o.parent!.scale.x || 1; o.position.x -= (sp.x - ref.x) / k; o.position.z -= (sp.z - ref.z) / k; }
  };
  update(0);
  return { object: outer, update };
});

vfx.add("realHen", (p, seed) => {
  const outer = new THREE.Group();
  if (!hasModel("rooster")) return { object: outer, update: () => {} };
  const { object: o } = instance("rooster");
  shadowAll(o);
  o.traverse((m: any) => { if (m.isMesh && m.material) { m.material.alphaTest = 0.35; m.material.transparent = false; m.material.depthWrite = true; m.material.roughness = 0.75; } });
  const S = p.scale ?? 1;
  const wrap = fitHeight(o, (p.height ?? 2.4) * S);
  outer.add(wrap);
  const B = (n: string) => o.getObjectByName(n) as THREE.Object3D | undefined;
  const bones = { spine: B("bip001_spine_06"), spine1: B("bip001_spine1_031"), neck: B("bip001_neck_032"), head: B("bip001_head_033"), lt: B("bip001_l_thigh_07"), rt: B("bip001_r_thigh_019"), lc: B("bip001_l_calf_08"), rc: B("bip001_r_calf_020"), pelvis: B("bip001_pelvis_05") };
  const rest = new Map<THREE.Object3D, THREE.Euler>();
  for (const b of Object.values(bones)) if (b) rest.set(b, b.rotation.clone());
  const rot = (b: THREE.Object3D | undefined, ax: "x" | "y" | "z", v: number) => { if (b) b.rotation[ax] = rest.get(b)![ax] + v; };
  const AX = (p.axes ?? { pitch: "z", leg: "z" }) as { pitch: "x" | "y" | "z"; leg: "x" | "y" | "z" };
  const sg = p.signs ?? { neck: 1, head: 1, leg: 1, spine: 1 };
  const yaw0 = (p.yaw ?? 0) * d2r, y0 = (p.pos ?? [0, 0, 0])[1] ?? 0, H = (p.height ?? 2.4) * S;
  const update = (f: number) => {
    const [x, z, dist, heading] = along(p, f);
    const { cur, prev } = stateAt(p.states ?? [], p.state ?? "idle", f);
    const w = prev ? clamp01((f - cur.f) / 6) : 1;
    const amt = (v: string) => (cur.v === v ? w : 0) + (prev && prev.v === v ? 1 - w : 0);
    const run = amt("run"), up = amt("up"), peck = amt("peck");
    const t = f / 30;
    const ph = dist > 0 ? dist / (0.9 * S) * Math.PI : t * 14;
    const hop = Math.abs(Math.sin(ph)) * 0.16 * H * run;
    outer.position.set(x, y0 + hop, z);
    outer.rotation.y = p.yaw === undefined || p.yaw === null ? (heading ?? 0) : yaw0;
    for (const [b, e] of rest) b.rotation.copy(e);
    // breathing and small head jerks (chickens hold the head still, then snap it to a new place)
    const jerk = Math.floor(t * 1.6 + seed);
    const jx = (Math.sin(jerk * 12.9898 + seed) * 0.5), jy = Math.sin(jerk * 78.233 + seed * 3) * 0.5;
    rot(bones.spine, AX.pitch, sg.spine * (0.25 * run - 0.12 * up) + Math.sin(t * 2.2) * 0.015);
    rot(bones.neck, AX.pitch, sg.neck * (-0.55 * up + 0.7 * peck * Math.max(0, Math.sin(t * 5 + seed)) ** 3 + 0.12 * jx * (1 - run)));
    rot(bones.head, AX.pitch, sg.head * (-0.6 * up + 0.08 * jx));
    rot(bones.neck, "y", 0.22 * jy * (1 - run) * (1 - up));
    rot(bones.head, "x", 0.18 * up * Math.sin(t * 0.9));
    const sw = Math.sin(ph) * 0.75 * run;
    rot(bones.lt, AX.leg, sg.leg * sw); rot(bones.rt, AX.leg, -sg.leg * sw);
    rot(bones.lc, AX.leg, -sg.leg * Math.max(0, -Math.sin(ph)) * 0.6 * run); rot(bones.rc, AX.leg, -sg.leg * Math.max(0, Math.sin(ph)) * 0.6 * run);
  };
  update(0);
  return { object: outer, update };
});
