// Car-wash things for "I opened a car wash for dinosaurs".
//
//   hoseSpray     { from, dir, f0, f1, length, spread, color }   a pressure-washer jet: a dense stream of droplets with
//                                                                mist, breaking into a fan where it hits (at length)
//   bubbles       { mode: "float" | "rain" | "burst", centre, area:[x0,z0,x1,z1], top, ground, count, size, f0, over,
//                   from, speed }                                iridescent soap bubbles floating, raining or bursting out
//   foam          { pts: [[x,y,z,r]...], f0 }                    white soap-suds clumps that swell in from f0
//   pressureWasher{ pos, yaw, scale, explode: f0 }               a yellow pressure washer on wheels with a hose reel;
//                                                                at explode it shakes, sparks and blows apart in smoke
//   car           { pos, yaw, scale, color, foam }               a small hatchback with glass, wheels and lights
//   ladder        { pos, yaw, height, lean }                     an aluminium ladder
//   mudPool       { pos, radius, seed }                          a glossy brown mud puddle with lumps
//   washBay       { pos, scale }                                 car-wash bay: two blue brush rollers on a gantry
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { vfx } from "./index";
import { rng } from "../core/rng";
import { studioEnv } from "./pirate";
import { softDiscTexture } from "../tex/textures";

const d2r = Math.PI / 180;
const std = (color: string, rough = 0.5, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const phys = (color: string, rough = 0.3, clear = 0.8) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: clear, clearcoatRoughness: 0.15, envMap: studioEnv(), envMapIntensity: 0.8 });
const put = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
};
const rbox = (w: number, h: number, d: number, r = 0.25) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
const place = (p: Record<string, any>, o: THREE.Object3D) => { const pos = (p.pos ?? [0, 0, 0]) as number[]; o.position.set(pos[0], pos[1] ?? 0, pos[2]); o.rotation.y = (p.yaw ?? 0) * d2r; o.scale.setScalar(p.scale ?? 1); };
let DISC: THREE.Texture | null = null;
const disc = () => (DISC ??= softDiscTexture(128, 0.0));

/** soap-film material: thin, mostly clear, rainbow sheen at grazing angles */
let BUB: THREE.Material | null = null;
const bubbleMat = () => (BUB ??= new THREE.MeshPhysicalMaterial({
  color: "#e8f4ff", roughness: 0.02, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false,
  iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 800], envMap: studioEnv(), envMapIntensity: 1.1,
  clearcoat: 1, clearcoatRoughness: 0.0, specularIntensity: 1, side: THREE.FrontSide,
}));

vfx.add("bubbles", (p, seed) => {
  const R = rng(seed + 41), n = p.count ?? 120, mode = p.mode ?? "float", size = p.size ?? 0.35, f0 = p.f0 ?? 0, over = p.over ?? 40;
  const area = (p.area ?? [-8, -8, 8, 8]) as number[], top = p.top ?? 14, ground = p.ground ?? 0;
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), bubbleMat(), n); mesh.frustumCulled = false; mesh.renderOrder = 5;
  const from = (p.from ?? [0, 4, 0]) as number[], speed = p.speed ?? 0.35;
  const parts = Array.from({ length: n }, () => {
    const s = size * (0.4 + R() * 1.2);
    if (mode === "burst") {
      const a = R() * Math.PI * 2, u = R() * 0.9 + 0.1;
      return { s, t0: f0 + R() * 6, x: from[0], y: from[1], z: from[2], vx: Math.cos(a) * u * speed, vy: (0.3 + R()) * speed, vz: Math.sin(a) * u * speed, ph: R() * 6 };
    }
    const x = area[0] + R() * (area[2] - area[0]), z = area[1] + R() * (area[3] - area[1]);
    return { s, t0: f0 + R() * over, x, y: mode === "rain" ? top + R() * 6 : ground + R() * (top - ground), z, vx: 0, vy: 0, vz: 0, ph: R() * 6 };
  });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
  const update = (f: number) => {
    parts.forEach((b, i) => {
      const t = f - b.t0; let x = b.x, y = b.y, z = b.z, s = b.s;
      if (mode === "burst") {
        if (t < 0) s = 0.0001;
        else { const k = (1 - Math.pow(0.94, t)) / 0.06; x += b.vx * k; z += b.vz * k; y += b.vy * k - 0.004 * t * t * 0.3; s *= Math.min(1, t / 4); }
      } else if (mode === "rain") {
        // slow drifting fall: bubbles are light
        y = b.y - Math.max(0, t) * 0.09; x += Math.sin(f * 0.05 + b.ph) * 0.6; z += Math.cos(f * 0.04 + b.ph) * 0.6;
        if (t < 0) s = 0.0001; else if (y < ground + b.s) { y = ground + b.s; s *= Math.max(0, 1 - (b.y - t * 0.09 - ground) / -6); }
      } else {
        // float: bob and drift upward, wrapping
        const span = top - ground; y = ground + ((b.y - ground + Math.max(0, t) * 0.03) % span); x += Math.sin(f * 0.03 + b.ph) * 0.8; z += Math.cos(f * 0.025 + b.ph * 1.3) * 0.8;
        if (t < 0) s = 0.0001; else s *= Math.min(1, t / 10);
      }
      v.set(x, y, z); sc.setScalar(Math.max(0.0001, s)); m.compose(v, q, sc); mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object: mesh, update };
});

vfx.add("foam", (p, seed) => {
  const root = new THREE.Group(), R = rng(seed + 7), f0 = p.f0 ?? -100;
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, emissive: "#dde8f4", emissiveIntensity: 0.35 });
  const blobs: { o: THREE.Mesh; s: number; d: number }[] = [];
  for (const [x, y, z, r] of (p.pts ?? []) as number[][]) {
    const k = Math.max(8, Math.round(r * 22));
    for (let i = 0; i < k; i++) {
      const a = R() * Math.PI * 2, u = Math.sqrt(R()) * r, s = r * (0.14 + R() * 0.18);
      const o = put(root, new THREE.IcosahedronGeometry(1, 2), mat, x + Math.cos(a) * u, y + (R() - 0.3) * r * 0.5, z + Math.sin(a) * u);
      blobs.push({ o, s, d: R() * 8 });
    }
  }
  const update = (f: number) => { blobs.forEach((b) => { const k = Math.min(1, Math.max(0, (f - f0 - b.d) / 8)); b.o.scale.setScalar(Math.max(0.0001, b.s * (1 - Math.pow(1 - k, 3)))); }); };
  update(0);
  return { object: root, update };
});

vfx.add("hoseSpray", (p, seed) => {
  const R = rng(seed + 3), from = new THREE.Vector3(...((p.from ?? [0, 4, 0]) as [number, number, number]));
  const dir = new THREE.Vector3(...((p.dir ?? [0, 0, 1]) as [number, number, number])).normalize();
  const len = p.length ?? 7, spread = p.spread ?? 0.06, f0 = p.f0 ?? 0, f1 = p.f1 ?? 1e9, N = 260;
  const root = new THREE.Group();
  const water = new THREE.MeshPhysicalMaterial({ color: "#dff2ff", roughness: 0.05, transparent: true, opacity: 0.55, envMap: studioEnv(), envMapIntensity: 1.6, depthWrite: false, emissive: "#9fd0f0", emissiveIntensity: 0.25 });
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), water, N); drops.frustumCulled = false; root.add(drops);
  const mistMat = new THREE.SpriteMaterial({ map: disc(), color: "#eef8ff", transparent: true, opacity: 0.22, depthWrite: false });
  const mists = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(mistMat); root.add(s); return s; });
  const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, dir).normalize();
  const parts = Array.from({ length: N }, () => ({ u0: R(), a: (R() - 0.5) * 2, b: (R() - 0.5) * 2, s: 0.04 + R() * 0.07, fan: R() }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
  const update = (f: number) => {
    const on = f >= f0 && f < f1 + 8, ramp = Math.min(1, (f - f0) / 3), tail = f > f1 ? Math.max(0, 1 - (f - f1) / 8) : 1;
    parts.forEach((pt, i) => {
      if (!on) { sc.setScalar(0.0001); m.compose(from, q, sc); drops.setMatrixAt(i, m); return; }
      const u = (pt.u0 + f * 0.11) % 1, d = u * len * ramp;
      const w = spread * d * (1 + (u > 0.85 ? (u - 0.85) * 25 * pt.fan : 0));
      v.copy(from).addScaledVector(dir, d).addScaledVector(side, pt.a * w).addScaledVector(up, pt.b * w - 0.02 * d * d * 0.15);
      sc.set(pt.s, pt.s, pt.s * (u < 0.85 ? 3.2 : 1)).multiplyScalar(tail);
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); m.compose(v, q, sc); drops.setMatrixAt(i, m);
    });
    drops.instanceMatrix.needsUpdate = true;
    mists.forEach((s, i) => {
      const k = (i / mists.length + f * 0.03) % 1; s.visible = on;
      s.position.copy(from).addScaledVector(dir, len * ramp * (0.75 + 0.3 * k)).addScaledVector(up, (k - 0.3) * 1.2).addScaledVector(side, Math.sin(i * 2.3) * 1.0 * k);
      s.scale.setScalar((0.6 + k * 2.4) * tail); (s.material as THREE.SpriteMaterial).opacity = 0.22 * (1 - k);
    });
  };
  update(0);
  return { object: root, update };
});

vfx.add("pressureWasher", (p, seed) => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const yellow = phys("#f2c21a", 0.35, 0.6), black = std("#1c1c1e", 0.6), chrome = new THREE.MeshStandardMaterial({ color: "#dfe3e8", metalness: 1, roughness: 0.2, envMap: studioEnv() });
  const parts: THREE.Object3D[] = [];
  const add = (o: THREE.Mesh) => { parts.push(o); return o; };
  add(put(body, rbox(2.2, 1.6, 1.4, 0.3), yellow, 0, 1.5, 0));
  add(put(body, rbox(2.0, 0.5, 1.2, 0.2), black, 0, 0.7, 0));
  add(put(body, new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8), chrome, -1.1, 2.4, 0, 0, 0, 0.2));
  add(put(body, new THREE.CylinderGeometry(0.06, 0.06, 1.4, 8), chrome, -0.6, 3.1, 0, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) add(put(body, new THREE.CylinderGeometry(0.5, 0.5, 0.3, 20), black, 0.6, 0.5, s * 0.8, Math.PI / 2));
  add(put(body, new THREE.TorusGeometry(0.55, 0.16, 10, 24), std("#2a5ad0", 0.5), 0.2, 2.5, 0.72));
  add(put(body, new THREE.CylinderGeometry(0.22, 0.22, 0.4, 14), std("#c82a2a", 0.4), 0.7, 2.4, 0));
  const R = rng(seed + 9), dirs = parts.map(() => new THREE.Vector3(R() - 0.5, 0.6 + R(), R() - 0.5).normalize().multiplyScalar(0.25 + R() * 0.3));
  const spins = parts.map(() => new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.4));
  const home = parts.map((o) => ({ p: o.position.clone(), r: o.rotation.clone() }));
  const smokeMat = new THREE.SpriteMaterial({ map: disc(), color: "#5a5a5e", transparent: true, opacity: 0.5, depthWrite: false });
  const smoke = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(smokeMat.clone()); s.visible = false; root.add(s); return s; });
  const fl = new THREE.PointLight("#ffb060", 0, 20, 1.5); fl.position.set(0, 2, 0); root.add(fl);
  const boom = p.explode ?? 1e9;
  place(p, root);
  return {
    object: root,
    update: (f) => {
      const t = f - boom;
      body.position.set(t > -14 && t < 0 ? Math.sin(f * 2.7) * 0.06 : 0, 0, t > -14 && t < 0 ? Math.cos(f * 3.1) * 0.06 : 0);
      parts.forEach((o, i) => {
        if (t < 0) { o.position.copy(home[i].p); o.rotation.copy(home[i].r); return; }
        o.position.copy(home[i].p).addScaledVector(dirs[i], t * 1.0); o.position.y -= 0.012 * t * t;
        o.rotation.set(home[i].r.x + spins[i].x * t, home[i].r.y + spins[i].y * t, home[i].r.z + spins[i].z * t);
      });
      fl.intensity = t >= 0 && t < 10 ? 120 * (1 - t / 10) : 0;
      smoke.forEach((s, i) => {
        const k = t - i * 0.6; s.visible = k >= 0 && k < 60;
        if (!s.visible) return;
        s.position.set(Math.sin(i * 2.1) * (0.5 + k * 0.05), 1.5 + k * 0.08, Math.cos(i * 1.7) * (0.5 + k * 0.05));
        s.scale.setScalar(1 + k * 0.12); (s.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - k / 60);
      });
    },
  };
});

vfx.add("car", (p) => {
  const root = new THREE.Group(), paint = phys(p.color ?? "#c8282c", 0.25, 1), black = std("#18181a", 0.7), chrome = new THREE.MeshStandardMaterial({ color: "#e4e8ee", metalness: 1, roughness: 0.15, envMap: studioEnv() });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#2a3440", roughness: 0.05, metalness: 0.2, envMap: studioEnv(), envMapIntensity: 1.5, clearcoat: 1 });
  put(root, rbox(4.0, 1.3, 7.6, 0.55), paint, 0, 1.45, 0);                          // lower body
  put(root, rbox(3.6, 1.35, 4.2, 0.6), paint, 0, 2.65, -0.6);                       // cabin
  put(root, rbox(3.66, 1.0, 3.9, 0.45), glass, 0, 2.75, -0.6);                      // windows band
  put(root, new THREE.BoxGeometry(3.3, 0.9, 0.08), glass, 0, 2.7, 1.55, -0.5);     // windscreen
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    put(root, new THREE.CylinderGeometry(0.78, 0.78, 0.55, 26), black, sx * 1.85, 0.78, sz * 2.4, 0, 0, Math.PI / 2);
    put(root, new THREE.CylinderGeometry(0.42, 0.42, 0.57, 16), chrome, sx * 1.86, 0.78, sz * 2.4, 0, 0, Math.PI / 2);
  }
  for (const sx of [-1, 1]) {
    put(root, rbox(0.7, 0.35, 0.12, 0.08), new THREE.MeshStandardMaterial({ color: "#fff8e0", emissive: "#fff2c0", emissiveIntensity: 0.6 }), sx * 1.3, 1.6, 3.8);
    put(root, rbox(0.7, 0.3, 0.12, 0.08), new THREE.MeshStandardMaterial({ color: "#c81818", emissive: "#a00", emissiveIntensity: 0.4 }), sx * 1.4, 1.7, -3.8);
  }
  put(root, rbox(3.9, 0.35, 0.3, 0.1), black, 0, 0.95, 3.85); put(root, rbox(3.9, 0.35, 0.3, 0.1), black, 0, 0.95, -3.85);
  place(p, root);
  return { object: root, update: () => {} };
});

vfx.add("ladder", (p) => {
  const root = new THREE.Group(), al = new THREE.MeshStandardMaterial({ color: "#c8ccd2", metalness: 0.8, roughness: 0.35, envMap: studioEnv() });
  const H = p.height ?? 12, lean = (p.lean ?? 12) * d2r, g = new THREE.Group(); root.add(g); g.rotation.x = -lean;
  for (const s of [-1, 1]) put(g, rbox(0.18, H, 0.32, 0.05), al, s * 0.85, H / 2, 0);
  for (let y = 0.8; y < H; y += 1.0) put(g, new THREE.CylinderGeometry(0.07, 0.07, 1.7, 8), al, 0, y, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) put(g, rbox(0.3, 0.2, 0.5, 0.06), std("#202020", 0.8), s * 0.85, 0.1, 0);
  place(p, root);
  return { object: root, update: () => {} };
});

vfx.add("mudPool", (p, seed) => {
  const root = new THREE.Group(), R = rng((p.seed ?? seed) + 2), rad = p.radius ?? 6;
  const mud = new THREE.MeshPhysicalMaterial({ color: "#4a3622", roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2, envMap: studioEnv(), envMapIntensity: 0.6 });
  const shape = new THREE.Shape(); const K = 28;
  for (let i = 0; i <= K; i++) { const a = (i / K) * Math.PI * 2, r = rad * (0.82 + 0.18 * Math.sin(a * 3 + seed) + 0.06 * R()); i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const disk = new THREE.Mesh(new THREE.ShapeGeometry(shape, 8), mud); disk.rotation.x = -Math.PI / 2; disk.position.y = 0.04; disk.receiveShadow = true; root.add(disk);
  const lump = std("#3e2c1a", 0.7);
  for (let i = 0; i < 18; i++) { const a = R() * 6.28, r = rad * (0.75 + R() * 0.3); const o = put(root, new THREE.SphereGeometry(0.4 + R() * 0.6, 12, 8), lump, Math.cos(a) * r, 0, Math.sin(a) * r); o.scale.y = 0.35; }
  place({ pos: p.pos }, root);
  return { object: root, update: () => {} };
});

vfx.add("washBay", (p, seed) => {
  const root = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: "#d4d8de", metalness: 0.7, roughness: 0.3, envMap: studioEnv() });
  for (const s of [-1, 1]) { put(root, rbox(0.5, 8, 0.5, 0.1), steel, s * 4.6, 4, 0); }
  put(root, rbox(9.7, 0.6, 0.7, 0.15), steel, 0, 8.1, 0);
  const brushes: THREE.Mesh[] = [];
  const bristle = new THREE.MeshStandardMaterial({ color: "#2a7ae0", roughness: 0.9 });
  for (const s of [-1, 1]) {
    const b = put(root, new THREE.CylinderGeometry(0.9, 0.9, 6.5, 28, 1), bristle, s * 3.4, 4.1, 0);
    brushes.push(b);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; put(b, new THREE.BoxGeometry(0.08, 6.3, 0.3), new THREE.MeshStandardMaterial({ color: i % 2 ? "#1e66c8" : "#3a8af0", roughness: 0.9 }), Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95, 0, -a, 0); }
  }
  place(p, root); void seed;
  return { object: root, update: (f) => { brushes.forEach((b, i) => { b.rotation.y = f * 0.25 * (i ? 1 : -1); }); } };
});
