// Things for "I accidentally made the dinosaurs extinct".
//
//   asteroid    { pos, path:[{f,pos:[x,y,z]}], scale, burn: 0..1, seed }  a cratered rock; with burn it glows
//                                                                         and trails fire and smoke along its path
//   flare       { from:[x,y,z], to:[x,y,z], f0, dur }                     an emergency flare: a hot red-pink star
//                                                                         with a smoke trail and a real red light
//   skyGlow     { f0, color, strength }                                   a huge soft glow filling the sky (impact light)
//   controlDesk { pos, yaw, scale, alarm: f0 }                            space-centre console: screens, many buttons,
//                                                                         one big red one; flashing red beacons from alarm
//   chicken     { pos, yaw, scale, states:[{f,v}], path, look }           a smooth round hen: idle | peck | run | up
//   egg         { pos, scale, crack: f0, hatch: f0 }                      a speckled egg that cracks and opens
import * as THREE from "three";
import { vfx } from "./index";
import { rng } from "../core/rng";
import { studioEnv } from "./pirate";
import { softDiscTexture } from "../tex/textures";

const d2r = Math.PI / 180;
const put = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
};
let DISC: THREE.Texture | null = null;
const disc = () => (DISC ??= softDiscTexture(128, 0.0));
const lerp3 = (path: { f: number; pos: number[] }[], f: number) => {
  if (f <= path[0].f) return path[0].pos;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    if (f <= b.f) { const t = (f - a.f) / Math.max(1e-6, b.f - a.f); return a.pos.map((v, k) => v + (b.pos[k] - v) * t); }
  }
  return path[path.length - 1].pos;
};

/** a cratered rock: an icosphere with noise displacement and dark crater dimples */
const rockGeo = (seed: number) => {
  const geo = new THREE.IcosahedronGeometry(1, 5), pos = geo.getAttribute("position"), R = rng(seed);
  const craters = Array.from({ length: 22 }, () => ({ c: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), r: 0.12 + R() * 0.25, d: 0.04 + R() * 0.08 }));
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    let h = 1 + 0.12 * Math.sin(v.x * 5 + seed) * Math.cos(v.y * 4) + 0.06 * Math.sin(v.z * 11 + v.x * 7);
    for (const cr of craters) { const dd = v.distanceTo(cr.c); if (dd < cr.r) h -= cr.d * (1 - (dd / cr.r) ** 2); else if (dd < cr.r * 1.25) h += cr.d * 0.3; }
    v.multiplyScalar(h); v.y *= 0.85; pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
};

vfx.add("asteroid", (p, seed) => {
  const root = new THREE.Group(), S = p.scale ?? 3, burn = p.burn ?? 1;
  const rock = new THREE.MeshStandardMaterial({ color: "#5a5048", roughness: 0.95, emissive: "#ff5a10", emissiveIntensity: 0.35 * burn, fog: false });
  const body = put(root, rockGeo(seed + 4), rock); body.scale.setScalar(S);
  // the burning front: an additive glow wrapped round the rock
  const glowM = new THREE.SpriteMaterial({ map: disc(), color: new THREE.Color("#ffb060").multiplyScalar(1.3 * burn), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false });
  const glow = new THREE.Sprite(glowM); glow.scale.setScalar(S * 4.2); root.add(glow);
  // tail: fire puffs then grey smoke, laid out behind the rock along its velocity
  const N = 46, R = rng(seed + 9);
  const puffs = Array.from({ length: N }, (_, i) => {
    const k = i / N, fire = k < 0.45;
    const m = new THREE.SpriteMaterial({ map: disc(), transparent: true, depthWrite: false, fog: false, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending,
      color: fire ? new THREE.Color().lerpColors(new THREE.Color("#fff2c0"), new THREE.Color("#ff4a10"), k / 0.45).multiplyScalar(1.2 * burn) : new THREE.Color("#5a5450"), opacity: fire ? 0.9 : 0.5 * (1 - k) });
    const s = new THREE.Sprite(m); root.add(s);
    return { s, k, j: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5), ph: R() * 6 };
  });
  const light = new THREE.PointLight("#ff8a3a", 0, 400, 1.2); root.add(light);
  const path = p.path as { f: number; pos: number[] }[] | undefined, pos0 = (p.pos ?? [0, 40, -100]) as number[];
  const dir = new THREE.Vector3(), prev = new THREE.Vector3();
  const update = (f: number) => {
    const at = path ? lerp3(path, f) : pos0, back = path ? lerp3(path, f - 3) : [pos0[0] - 1, pos0[1] + 1, pos0[2]];
    root.position.set(at[0], at[1], at[2]); prev.set(back[0], back[1], back[2]);
    dir.subVectors(prev, root.position); if (dir.lengthSq() < 1e-6) dir.set(-1, 1, 0); dir.normalize();
    body.rotation.set(f * 0.01, f * 0.017, 0);
    for (const q of puffs) {
      const d = q.k * S * 16 * (0.6 + 0.4 * burn);
      q.s.position.copy(dir).multiplyScalar(d).addScaledVector(q.j, S * (0.3 + q.k * 2.2));
      q.s.scale.setScalar(S * (1.6 + q.k * 4.5) * (0.85 + 0.15 * Math.sin(f * 0.4 + q.ph)));
    }
    light.intensity = (p.light ?? 120) * burn * S;
  };
  update(0);
  return { object: root, update };
});

vfx.add("flare", (p) => {
  const root = new THREE.Group(), from = new THREE.Vector3(...((p.from ?? [0, 3, 0]) as [number, number, number])), to = new THREE.Vector3(...((p.to ?? [10, 80, -60]) as [number, number, number]));
  const f0 = p.f0 ?? 0, dur = p.dur ?? 40;
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: new THREE.Color("#ff6a7a").multiplyScalar(4), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: new THREE.Color("#fff0f0").multiplyScalar(5), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  root.add(star, core);
  const trail = Array.from({ length: 30 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: "#d8d0d0", transparent: true, opacity: 0.35, depthWrite: false })); root.add(s); return s; });
  const light = new THREE.PointLight("#ff3a4a", 0, 120, 1.3); root.add(light);
  const pt = new THREE.Vector3();
  const at = (t: number) => pt.lerpVectors(from, to, 1 - (1 - t) * (1 - t)).clone();
  const update = (f: number) => {
    const t = Math.min(1, Math.max(0, (f - f0) / dur)), on = f >= f0;
    const h = at(t); star.position.copy(h); core.position.copy(h);
    const Z = p.size ?? 1; star.visible = core.visible = on; star.scale.setScalar((4 + Math.sin(f * 1.7) * 0.6) * Z); core.scale.setScalar(1.4 * Z);
    light.position.copy(h); light.intensity = on ? 500 : 0;
    trail.forEach((s, i) => { const tt = Math.max(0, t - (i + 1) * 0.02); s.visible = on && tt > 0; s.position.copy(at(tt)); s.scale.setScalar((1 + i * 0.25) * (p.size ?? 1)); (s.material as THREE.SpriteMaterial).opacity = 0.35 * (1 - i / trail.length); });
  };
  update(0);
  return { object: root, update };
});

vfx.add("skyGlow", (p) => {
  const root = new THREE.Group(), f0 = p.f0 ?? 0;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: new THREE.Color(p.color ?? "#ff9a40"), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  s.renderOrder = 998; root.add(s);
  const pos = (p.pos ?? [0, 60, -300]) as number[]; s.position.set(pos[0], pos[1], pos[2]);
  return { object: root, update: (f) => { const k = Math.max(0, Math.min(1, (f - f0) / 20)); s.scale.setScalar(50 + 900 * k); (s.material as THREE.SpriteMaterial).opacity = (p.strength ?? 0.9) * k; } };
});

/** a screen texture: dark panel with glowing graphs and an orbit diagram */
const screenTex = (hue: string, seed: number) => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 160; const g = c.getContext("2d")!, R = rng(seed);
  g.fillStyle = "#06121c"; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = hue; g.lineWidth = 2; g.globalAlpha = 0.9;
  g.beginPath(); for (let x = 0; x < 256; x += 4) g.lineTo(x, 110 - 30 * Math.sin(x * 0.05 + seed) - R() * 10); g.stroke();
  g.globalAlpha = 0.5; g.beginPath(); g.ellipse(190, 55, 45, 28, 0.3, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(190, 55, 8, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.8; g.fillStyle = hue; for (let i = 0; i < 6; i++) g.fillRect(12, 14 + i * 12, 40 + R() * 60, 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
vfx.add("controlDesk", (p, seed) => {
  const root = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: "#c8ced6", metalness: 0.6, roughness: 0.35, envMap: studioEnv() });
  const dark = new THREE.MeshStandardMaterial({ color: "#2a3038", roughness: 0.5 });
  put(root, new THREE.BoxGeometry(9, 2.6, 2.4), metal, 0, 1.3, 0);
  const top = put(root, new THREE.BoxGeometry(9.2, 0.25, 2.8), dark, 0, 2.7, 0.2); top.rotation.x = -0.25;
  const R = rng(seed + 3), cols = ["#3ad06a", "#f2c21a", "#3a9af0", "#f04a3a", "#ffffff"];
  for (let i = 0; i < 36; i++) {
    const m = new THREE.MeshStandardMaterial({ color: cols[i % 5], emissive: cols[i % 5], emissiveIntensity: 0.9 });
    put(root, new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), m, -3.9 + (i % 12) * 0.62 + (i % 12 > 5 ? 0.6 : 0), 2.86 + Math.floor(i / 12) * -0.05, -0.4 + Math.floor(i / 12) * 0.42, -0.25);
  }
  // THE big red button, under a hinged clear cover
  const red = new THREE.MeshPhysicalMaterial({ color: "#e01818", roughness: 0.25, clearcoat: 1, emissive: "#600000", emissiveIntensity: 0.6 });
  put(root, new THREE.CylinderGeometry(0.5, 0.55, 0.3, 32), red, 0.2, 2.95, 0.85, -0.25);
  put(root, new THREE.CylinderGeometry(0.7, 0.7, 0.08, 32), new THREE.MeshStandardMaterial({ color: "#f2c21a", roughness: 0.4 }), 0.2, 2.83, 0.85, -0.25);
  // screens on stands behind
  for (let i = 0; i < 3; i++) {
    const scr = new THREE.MeshBasicMaterial({ map: screenTex(["#3af0a0", "#3ac0f0", "#f0c03a"][i], seed + i), toneMapped: false });
    put(root, new THREE.BoxGeometry(2.7, 1.8, 0.15), dark, -3 + i * 3, 4.4, -0.9);
    put(root, new THREE.PlaneGeometry(2.5, 1.6), scr, -3 + i * 3, 4.4, -0.82).castShadow = false;
  }
  // red beacons on the wall that start flashing at alarm
  const beaconM = new THREE.MeshStandardMaterial({ color: "#ff2020", emissive: "#ff0000", emissiveIntensity: 0 });
  const beacons = [-4.6, 4.6].map((x) => put(root, new THREE.SphereGeometry(0.4, 16, 12), beaconM, x, 6.6, -1.2));
  const al = new THREE.PointLight("#ff2a2a", 0, 30, 1.5); al.position.set(0, 6, 1); root.add(al);
  const alarm = p.alarm ?? 1e9;
  const pos = (p.pos ?? [0, 0, 0]) as number[]; root.position.set(pos[0], pos[1] ?? 0, pos[2]); root.rotation.y = (p.yaw ?? 0) * d2r; root.scale.setScalar(p.scale ?? 1);
  void beacons;
  return { object: root, update: (f) => { const on = f >= alarm && Math.floor((f - alarm) / 5) % 2 === 0; beaconM.emissiveIntensity = on ? 4 : 0.2; al.intensity = on ? 28 : 0; } };
});

// a smooth round hen
const CHICK: Record<string, { head: number; body: number; run: number; up: number }> = {
  idle: { head: 0, body: 0, run: 0, up: 0 }, peck: { head: 1, body: 0.3, run: 0, up: 0 }, run: { head: 0, body: -0.1, run: 1, up: 0 }, up: { head: 0, body: 0, run: 0, up: 1 },
};
vfx.add("chicken", (p) => {
  const S = p.scale ?? 1, outer = new THREE.Group(), root = new THREE.Group(); outer.add(root); root.scale.setScalar(S);
  const feather = new THREE.MeshStandardMaterial({ color: p.color ?? "#fbf6ee", roughness: 0.85 }), shade = new THREE.MeshStandardMaterial({ color: "#e8e0d4", roughness: 0.9 });
  const red = new THREE.MeshPhysicalMaterial({ color: "#e0262a", roughness: 0.35, clearcoat: 0.6 }), beakM = new THREE.MeshStandardMaterial({ color: "#f2b21a", roughness: 0.4 });
  const legM = new THREE.MeshStandardMaterial({ color: "#f2a81a", roughness: 0.5 });
  const body = new THREE.Group(); body.position.y = 1.15; root.add(body);
  const torso = put(body, new THREE.SphereGeometry(1, 32, 24), feather, 0, 0, 0); torso.scale.set(0.85, 0.8, 1.05);
  const breast = put(body, new THREE.SphereGeometry(0.7, 24, 18), feather, 0, 0.1, 0.55); void breast;
  for (const s of [-1, 1]) { const w = put(body, new THREE.SphereGeometry(0.62, 24, 16), shade, s * 0.72, 0.05, -0.1); w.scale.set(0.35, 0.7, 1.15); w.rotation.x = -0.2; }
  for (let i = 0; i < 5; i++) { const t = put(body, new THREE.SphereGeometry(0.32, 16, 12), feather, (i - 2) * 0.14, 0.55 + Math.abs(i - 2) * -0.06, -0.95); t.scale.set(0.45, 1.3, 0.7); t.rotation.x = -0.7; t.rotation.z = (i - 2) * 0.25; }
  const neck = new THREE.Group(); neck.position.set(0, 0.55, 0.7); body.add(neck);
  put(neck, new THREE.SphereGeometry(0.42, 24, 18), feather, 0, 0.35, 0.05);
  const head = new THREE.Group(); head.position.set(0, 0.85, 0.12); neck.add(head);
  put(head, new THREE.SphereGeometry(0.42, 28, 20), feather, 0, 0, 0);
  for (let i = 0; i < 4; i++) put(head, new THREE.SphereGeometry(0.13 + (i === 1 || i === 2 ? 0.04 : 0), 14, 10), red, 0, 0.42 + (i === 1 || i === 2 ? 0.05 : 0), 0.18 - i * 0.14);
  const beak = put(head, new THREE.ConeGeometry(0.13, 0.36, 16), beakM, 0, -0.02, 0.52, Math.PI / 2);
  const wattle = put(head, new THREE.SphereGeometry(0.12, 14, 10), red, 0, -0.28, 0.36); wattle.scale.set(0.8, 1.5, 0.6); void beak;
  const eyeW = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 }), eyeB = new THREE.MeshStandardMaterial({ color: "#111111", roughness: 0.2 });
  for (const s of [-1, 1]) { put(head, new THREE.SphereGeometry(0.11, 16, 12), eyeW, s * 0.3, 0.1, 0.26); put(head, new THREE.SphereGeometry(0.065, 12, 10), eyeB, s * 0.36, 0.11, 0.3); }
  const legs = [-1, 1].map((s) => {
    const l = new THREE.Group(); l.position.set(s * 0.32, 0.4, 0.05); root.add(l);
    put(l, new THREE.CylinderGeometry(0.07, 0.07, 0.75, 10), legM, 0, -0.3, 0);
    for (const a of [-0.5, 0, 0.5]) put(l, new THREE.CylinderGeometry(0.045, 0.035, 0.42, 8), legM, Math.sin(a) * 0.18, -0.66, Math.cos(a) * 0.18, Math.PI / 2 - 0.1, 0, -a);
    return l;
  });
  const path = p.path as { f: number; pos: [number, number] }[] | undefined, pos0 = (p.pos ?? [0, 0, 0]) as number[];
  const update = (f: number) => {
    let v = (p.state ?? "idle") as string; for (const s of (p.states ?? []) as { f: number; v: string }[]) if (f >= s.f) v = s.v;
    const P = CHICK[v] ?? CHICK.idle;
    let x = pos0[0], z = pos0[2], yaw = (p.yaw ?? 0) * d2r;
    if (path && path.length > 1) {
      const a = lerp3(path.map((q) => ({ f: q.f, pos: [q.pos[0], 0, q.pos[1]] })), f), b = lerp3(path.map((q) => ({ f: q.f, pos: [q.pos[0], 0, q.pos[1]] })), f + 1);
      x = a[0]; z = a[2]; if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 1e-4) yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
    }
    outer.position.set(x, pos0[1] ?? 0, z); outer.rotation.y = yaw;
    const peck = P.head * Math.max(0, Math.sin(f * 0.45));
    neck.rotation.x = peck * 1.1 - P.up * 0.3; head.rotation.x = -P.up * 0.4;
    head.rotation.y = P.head || P.run ? 0 : Math.sin(f * 0.07) * 0.35;
    body.rotation.x = P.body + peck * 0.15;
    const st = P.run * f * 0.9; legs[0].rotation.x = Math.sin(st) * 0.9 * P.run; legs[1].rotation.x = -Math.sin(st) * 0.9 * P.run;
    body.position.y = 1.15 + Math.abs(Math.sin(st)) * 0.18 * P.run;
  };
  update(0);
  return { object: outer, update };
});

vfx.add("egg", (p, seed) => {
  const root = new THREE.Group(), R = rng(seed + 2);
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d")!;
  g.fillStyle = "#e8dcc4"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(${110 + R() * 40},${80 + R() * 30},${50 + R() * 20},${0.3 + R() * 0.5})`; g.beginPath(); g.arc(R() * 256, R() * 128, 1 + R() * 4, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const shell = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.45, clearcoat: 0.3 });
  const geo = new THREE.SphereGeometry(1, 32, 24); const pa = geo.getAttribute("position");
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setY(i, y * 1.3); const k = 1 - 0.18 * Math.max(0, y); pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * k); }
  geo.computeVertexNormals();
  const top = new THREE.Group(), bottom = new THREE.Group(); root.add(top, bottom);
  // two halves cut by clipping-free trick: same mesh twice, scaled; the top lifts off at hatch
  const lower = put(bottom, geo, shell); lower.scale.set(1, 0.98, 1);
  const upper = put(top, new THREE.SphereGeometry(1.02, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), shell, 0, 0.35, 0); upper.scale.set(0.86, 1.25, 0.86);
  const pos = (p.pos ?? [0, 0, 0]) as number[], S = p.scale ?? 0.5; root.position.set(pos[0], (pos[1] ?? 0) + 1.3 * S, pos[2]); root.scale.setScalar(S);
  const crack = p.crack ?? 1e9, hatch = p.hatch ?? 1e9;
  return {
    object: root,
    update: (f) => {
      const w = f >= crack && f < hatch ? Math.sin((f - crack) * 1.3) * 0.12 : 0; root.rotation.z = w;
      const h = Math.max(0, Math.min(1, (f - hatch) / 10)); top.position.set(h * 0.8, h * 1.6, 0); top.rotation.z = -h * 0.9;
    },
  };
});
