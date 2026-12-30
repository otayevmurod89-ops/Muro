// Realistic rigged humans (CC-BY glTF models). Every joint is posed by a rigid delta D that maps bind space to posed space,
// so the same code drives Unreal- and Mixamo-named skeletons: skin matrix = D, bone inverse = identity.
// Characters stand at the origin facing +Z, in metres. Hands and feet are placed by two-bone IK.
import * as THREE from "three";
import { faceMorphs, type FaceSpec } from "./face";

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const d2r = Math.PI / 180;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type V3 = [number, number, number];

const SIDE = { L: ["_l", "Left"], R: ["_r", "Right"] } as const;
const find = (names: string[], ...res: RegExp[]) => { for (const r of res) { const i = names.findIndex((n) => r.test(n)); if (i >= 0) return i; } return -1; };

export type Hand = { at: V3; pole?: V3; fingers?: V3; palm?: V3; curl?: number; thumb?: number; rot?: V3; point?: boolean };
export type Pose = {
  hips?: V3; hipsRot?: V3;            // metres offset, degrees (pitch, yaw, roll)
  spine?: V3; neck?: V3; head?: V3;   // degrees: pitch (+ = forward/down), yaw (+ = to the character's left), roll
  L?: Hand; R?: Hand;
  footL?: V3; footR?: V3; toeL?: number; toeR?: number; kneeOut?: number;
  face?: FaceSpec;
  shrug?: number;
};

export type RigData = { names: string[]; parent: number[]; bind: THREE.Vector3[]; map: Record<string, number>; scale: number };

export const rigFrom = (skel: THREE.Skeleton, height: number, headTop: number): RigData => {
  const names = skel.bones.map((b) => b.name), idx = new Map(skel.bones.map((b, i) => [b as THREE.Object3D, i]));
  const parent = skel.bones.map((b) => idx.get(b.parent!) ?? -1);
  const bind = skel.boneInverses.map((m) => new THREE.Vector3().setFromMatrixPosition(m.clone().invert()));
  const m: Record<string, number> = {};
  m.hips = find(names, /^pelvis/, /Hips/);
  m.s1 = find(names, /^spine_01/, /Spine_/, /Spine\d*_?0?2$/); m.s2 = find(names, /^spine_02/, /Spine1/); m.s3 = find(names, /^spine_03/, /Spine2/);
  m.neck = find(names, /^neck_01/, /Neck/); m.head = find(names, /^head_/, /Head_/);
  for (const s of ["L", "R"] as const) {
    const [u, x] = SIDE[s], r = (e: string, y: string) => find(names, new RegExp(`^${e}${u}(_|$)`), new RegExp(`${x}${y}_`));
    m["clav" + s] = r("clavicle", "Shoulder"); m["up" + s] = r("upperarm", "Arm"); m["lo" + s] = r("lowerarm", "ForeArm"); m["hand" + s] = r("hand", "Hand");
    m["thigh" + s] = r("thigh", "UpLeg"); m["calf" + s] = r("calf", "Leg"); m["foot" + s] = r("foot", "Foot"); m["ball" + s] = r("ball", "ToeBase");
    m["mid" + s] = r("middle_01", "HandMiddle1"); m["idx" + s] = r("index_01", "HandIndex1"); m["pin" + s] = r("pinky_01", "HandPinky1");
    m["twLo" + s] = find(names, new RegExp(`^lowerarm_twist_01${u}`));
  }
  return { names, parent, bind, map: m, scale: height / headTop };
};

const basis = (f: THREE.Vector3, n: THREE.Vector3) => { const a = f.clone().normalize(), c = a.clone().cross(n).normalize(), b = c.clone().cross(a); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, c)); };

/** poses a rig: writes one delta matrix per joint (bind centimetres -> posed centimetres) */
export class Rig {
  readonly D: THREE.Matrix4[]; readonly q: THREE.Quaternion[]; readonly p: THREE.Vector3[]; // posed rotation and joint position
  constructor(readonly d: RigData) { this.D = d.names.map(() => new THREE.Matrix4()); this.q = d.names.map(Q); this.p = d.bind.map((b) => b.clone()); }
  private place(i: number, rot: THREE.Quaternion, pos: THREE.Vector3) {
    this.q[i].copy(rot); this.p[i].copy(pos);
    const b = this.d.bind[i], t = b.clone().applyQuaternion(rot); this.D[i].makeRotationFromQuaternion(rot).setPosition(pos.x - t.x, pos.y - t.y, pos.z - t.z);
  }
  pose(P: Pose) {
    const { d } = this, m = d.map, k = 1 / d.scale, done = new Set<number>();
    const e = (r?: V3) => new THREE.Quaternion().setFromEuler(new THREE.Euler((r?.[0] ?? 0) * d2r, (r?.[1] ?? 0) * d2r, (r?.[2] ?? 0) * d2r, "YXZ"));
    const third = (r?: V3): V3 => [(r?.[0] ?? 0) / 3, (r?.[1] ?? 0) / 3, (r?.[2] ?? 0) / 3];
    const local = new Map<number, THREE.Quaternion>();
    local.set(m.s1, e(third(P.spine))); local.set(m.s2, e(third(P.spine))); local.set(m.s3, e(third(P.spine)));
    local.set(m.neck, e([(P.neck?.[0] ?? 0) + (P.head?.[0] ?? 0) * 0.35, (P.neck?.[1] ?? 0) + (P.head?.[1] ?? 0) * 0.4, (P.neck?.[2] ?? 0) + (P.head?.[2] ?? 0) * 0.4]));
    local.set(m.head, e([(P.head?.[0] ?? 0) * 0.65, (P.head?.[1] ?? 0) * 0.6, (P.head?.[2] ?? 0) * 0.6]));
    if (P.shrug) { local.set(m.clavL, e([0, 0, 14 * P.shrug])); local.set(m.clavR, e([0, 0, -14 * P.shrug])); }
    const carried = (i: number) => { const a = d.parent[i]; if (a < 0) return { q: Q(), p: d.bind[i].clone() }; return { q: this.q[a].clone(), p: d.bind[i].clone().applyMatrix4(this.D[a]) }; };
    const fk = (i: number): void => {
      if (i < 0 || done.has(i)) return; const a = d.parent[i]; if (a >= 0) fk(a); if (done.has(i)) return; done.add(i);
      const c = carried(i); if (local.has(i)) c.q.multiply(local.get(i)!); this.place(i, c.q, c.p);
    };
    // hips
    const root = d.parent[m.hips]; if (root >= 0) fk(root);
    const h = P.hips ?? [0, 0, 0]; done.add(m.hips); this.place(m.hips, e(P.hipsRot), d.bind[m.hips].clone().add(V(h[0] * k, h[1] * k, h[2] * k)));
    // two-bone IK
    const limb = (i0: number, i1: number, i2: number, target: THREE.Vector3, pole: THREE.Vector3) => {
      const S = carried(i0), l1 = d.bind[i1].distanceTo(d.bind[i0]), l2 = d.bind[i2].distanceTo(d.bind[i1]);
      const dir = target.clone().sub(S.p); let L = dir.length(); const max = (l1 + l2) * 0.995; if (L > max) { dir.multiplyScalar(max / L); L = max; } L = Math.max(L, Math.abs(l1 - l2) + 0.5);
      dir.normalize(); const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
      const ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
      const u = dir.clone().multiplyScalar(ca).addScaledVector(side, sa), mid = S.p.clone().addScaledVector(u, l1), end = S.p.clone().addScaledVector(dir, L), w = end.clone().sub(mid).normalize();
      const aim = (q: THREE.Quaternion, from: THREE.Vector3, to: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(from.clone().applyQuaternion(q).normalize(), to).multiply(q);
      const u0 = d.bind[i1].clone().sub(d.bind[i0]).normalize(), w0 = d.bind[i2].clone().sub(d.bind[i1]).normalize();
      this.place(i0, aim(S.q, u0, u), S.p); this.place(i1, aim(this.q[i0], w0, w), mid); done.add(i0); done.add(i1);
      return { end, w };
    };
    for (const s of ["L", "R"] as const) {
      const sg = s === "L" ? 1 : -1;
      fk(m["clav" + s]);
      const H = P[s] ?? { at: [sg * 0.27, 0.86, 0.06] as V3, curl: 0.35 };
      const f0 = d.bind[m["mid" + s]].clone().sub(d.bind[m["hand" + s]]).normalize(), n0 = f0.clone().cross(d.bind[m["idx" + s]].clone().sub(d.bind[m["pin" + s]])).normalize(); if (n0.y > 0) n0.negate();
      const at = V(H.at[0] * k, H.at[1] * k, H.at[2] * k);
      const R = limb(m["up" + s], m["lo" + s], m["hand" + s], at, V(...(H.pole ?? [sg * 0.55, -0.6, -0.6])));
      const lo = m["lo" + s], hd = m["hand" + s]; let qh: THREE.Quaternion;
      if (H.rot) qh = e(H.rot); else
      if (H.fingers || H.palm) {
        const f = H.fingers ? V(...H.fingers).normalize() : R.w.clone(), n = V(...(H.palm ?? [-sg, 0, 0])); n.addScaledVector(f, -n.dot(f)).normalize();
        qh = basis(f, n).multiply(basis(f0, n0).invert());
      } else qh = this.q[lo].clone();
      // share the hand's twist with the forearm, as real forearms do
      const rel = qh.clone().multiply(this.q[lo].clone().invert()), ax = R.w, pr = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z, tw = new THREE.Quaternion(ax.x * pr, ax.y * pr, ax.z * pr, rel.w); if (tw.lengthSq() > 1e-6) { tw.normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); }
      this.place(lo, new THREE.Quaternion().slerp(tw, 0.55).multiply(this.q[lo]), this.p[lo]);
      done.add(hd); this.place(hd, qh, R.end);
      const ta = m["twLo" + s]; if (ta >= 0) { done.add(ta); this.place(ta, new THREE.Quaternion().slerp(tw, 0.25).multiply(this.q[lo]), d.bind[ta].clone().applyMatrix4(this.D[lo])); }
      // finger curl towards the palm
      const axis = f0.clone().cross(n0).normalize(), c = H.curl ?? 0.35;
      d.names.forEach((n, i) => {
        if (!(s === "L" ? /(_l_|_l$|LeftHand\w)/ : /(_r_|_r$|RightHand\w)/).test(n)) return;
        if (/(index|middle|ring|pinky)_0[123]|Hand(Index|Middle|Ring|Pinky)[123]/i.test(n)) local.set(i, new THREE.Quaternion().setFromAxisAngle(axis, (H.point ? (/index/i.test(n) ? 0.05 : 1.25) : c) * (/(_01|[a-z]1_)/i.test(n) ? 1.15 : 1.35)));
        else if (/thumb_0[123]|HandThumb[123]/i.test(n)) local.set(i, new THREE.Quaternion().setFromAxisAngle(axis, (H.thumb ?? c * 0.45) * 0.6));
      });
      const ft = (P as any)["foot" + s] as V3 | undefined, fi = m["foot" + s], bind = d.bind[fi];
      const F = ft ? V(ft[0] * k, bind.y + ft[1] * k, bind.z + ft[2] * k) : V(sg * 0.13 * k, bind.y, bind.z);
      const G = limb(m["thigh" + s], m["calf" + s], fi, F, V(sg * (P.kneeOut ?? 0.18), 0, 1));
      const toe = ((P as any)["toe" + s] as number | undefined) ?? 0; done.add(fi);
      this.place(fi, new THREE.Quaternion().setFromEuler(new THREE.Euler(toe * d2r, sg * 8 * d2r, 0, "YXZ")), G.end);
    }
    d.names.forEach((_, i) => fk(i));
    return this;
  }
  /** a point given in bind space (cm) after posing, in metres */
  point(i: number, bindCm: THREE.Vector3) { return bindCm.clone().applyMatrix4(this.D[i]).multiplyScalar(this.d.scale); }
}

export type Human = { object: THREE.Group; rig: Rig; pose: (p: Pose) => void; attach: (joint: string, o: THREE.Object3D) => THREE.Group; meshes: THREE.SkinnedMesh[] };

/** builds a posable human from skinned source geometries that share one rig */
export const makeHuman = (rd: RigData, parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[]): Human => {
  const object = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(rd.scale); object.add(body);
  const rig = new Rig(rd), bones = rd.names.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; body.add(b); return b; });
  const skel = new THREE.Skeleton(bones, rd.names.map(() => new THREE.Matrix4()));
  const meshes = parts.map(({ geo, mat }) => { const s = new THREE.SkinnedMesh(geo, mat); s.bind(skel, new THREE.Matrix4()); s.bindMode = "attached"; s.frustumCulled = false; s.castShadow = s.receiveShadow = true; body.add(s); return s; });
  const att: { j: number; g: THREE.Group }[] = [];
  const pose = (P: Pose) => {
    rig.pose(P); bones.forEach((b, i) => { b.matrix.copy(rig.D[i]); b.matrixWorldNeedsUpdate = true; });
    for (const a of att) { a.g.matrix.copy(rig.D[a.j]); a.g.matrixWorldNeedsUpdate = true; }
    for (const s of meshes) if (s.morphTargetInfluences && s.geometry.userData.morphs) { const n = s.geometry.userData.morphs as string[]; n.forEach((x, i) => { const f = P.face as any; s.morphTargetInfluences![i] = (f?.[x] ?? 0) + (x === "wide" ? 0.55 * (1 - Math.min(1, f?.blink ?? 0)) : 0); }); }
  };
  /** children are placed in bind-space centimetres and follow the joint */
  const attach = (joint: string, o: THREE.Object3D) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.add(o); body.add(g); att.push({ j: rd.map[joint], g }); return g; };
  return { object, rig, pose, attach, meshes };
};
export { faceMorphs };

/** places a prop in the bind-space palm of a hand: its +Y along the fingers (turned by `turn` degrees), its +Z out of the palm */
export const inPalm = (rd: RigData, s: "L" | "R", o: THREE.Object3D, along = 9, out = 2.4, turn = 0) => {
  const m = rd.map, B = rd.bind, f = B[m["mid" + s]].clone().sub(B[m["hand" + s]]).normalize(), n = f.clone().cross(B[m["idx" + s]].clone().sub(B[m["pin" + s]])).normalize(); if (n.y > 0) n.negate();
  const x = f.clone().cross(n), g = new THREE.Group(); g.matrixAutoUpdate = true; g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, f, n)); g.position.copy(B[m["hand" + s]]).addScaledVector(f, along).addScaledVector(n, out);
  o.scale.multiplyScalar(1 / rd.scale); o.rotation.z += turn * d2r; g.add(o); return g;
};
/** a marching step: ph 0..1, stride in metres */
export const walk = (ph: number, stride = 0.8, lift = 0.12): Pose => {
  const foot = (p: number): [number, number, number] => { p = ((p % 1) + 1) % 1; if (p < 0.6) { const u = p / 0.6; return [stride * (0.5 - u), 0, u > 0.75 ? (u - 0.75) * 130 : u < 0.12 ? -14 * (1 - u / 0.12) : 0]; } const u = (p - 0.6) / 0.4, k = u * u * (3 - 2 * u); return [stride * (k - 0.5), Math.sin(Math.PI * u) * lift, 34 * (1 - u) * (1 - u) - 14 * u * u]; };
  const l = foot(ph), r = foot(ph + 0.5), s = Math.sin(ph * Math.PI * 2 + 0.6), up = (v: number) => (v > 0 ? 0.0009 * v : 0);
  return { hips: [0, -0.035 + 0.018 * Math.cos(ph * Math.PI * 4), 0], hipsRot: [2, 5 * s, 1.5 * s], spine: [3, -9 * s, -1.5 * s], footL: [0.1, l[1] + up(l[2]), l[0]], footR: [-0.1, r[1] + up(r[2]), r[0]], toeL: l[2], toeR: r[2],
    L: { at: [0.27, 0.86 + 0.03 * Math.abs(s), 0.06 - 0.2 * s], curl: 0.5 }, R: { at: [-0.27, 0.86 + 0.03 * Math.abs(s), 0.06 + 0.2 * s], curl: 0.5 } };
};

/** a run: ph 0..1 */
export const run = (ph: number, stride = 1.5): Pose => {
  const foot = (p: number): [number, number, number] => { p = ((p % 1) + 1) % 1; if (p < 0.38) { const u = p / 0.38; return [stride * (0.34 - 0.74 * u), 0, u > 0.55 ? (u - 0.55) * 90 : -8 * (1 - u)]; } const u = (p - 0.38) / 0.62, k = u * u * (3 - 2 * u); return [stride * (-0.4 + 0.74 * k), Math.sin(Math.PI * Math.min(1, u * 1.12)) * 0.42 * (1 - 0.35 * u), 62 * (1 - u) - 12 * u]; };
  const l = foot(ph), r = foot(ph + 0.5), s = Math.sin(ph * Math.PI * 2 + 0.9); const arm = (g: number, q: number): Hand => ({ at: [g * (0.3 - 0.1 * Math.max(0, q)), 1.08 + 0.16 * q, 0.06 + 0.3 * q], pole: [g * 0.4, -0.5, -1], curl: 1.1 });
  return { hips: [0, -0.06 + 0.05 * Math.abs(Math.sin(ph * Math.PI * 2 + 0.6)), 0], hipsRot: [8, 9 * s, 2 * s], spine: [13, -16 * s, -2 * s], head: [-13, 6 * s, 0], footL: [0.09, l[1], l[0]], footR: [-0.09, r[1], r[0]], toeL: l[2], toeR: r[2], L: arm(1, -s), R: arm(-1, s) };
};
