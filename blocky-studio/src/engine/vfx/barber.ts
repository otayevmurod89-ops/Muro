// The barber's things for "I opened a barbershop for cavemen".
//
//   barberChair  { pos, yaw, scale, color }             a classic red-leather barber chair on a chrome column
//   campfire     { pos, size, power, range, f0 }         a ring of stones, crossed logs, a living flame, sparks and a
//                                                        flickering warm point light (casts shadows when shadow: true)
//   hairPile     { pos, radius, count, color, seed }     cut hair lying in tufts on the floor
//   hairBurst    { from, dir, f0, count, color, speed, spread, ground, over }
//                                                        tufts of hair flying off the clippers and falling
//   wallPainting { pos, yaw, size, kind }                ochre cave painting on a rock face: "scissors" (with hand
//                                                        prints and a little mammoth) or "egg" (a bald round head)
//   standMirror  { pos, yaw, scale }                     a tall wooden-framed mirror on a stand
//   barberStation{ pos, yaw, scale, buzz: f0 }           a barbershop counter: sink, mirror, bottles, clippers lying in
//                                                        the sink that spark and buzz from f0
//   hatPile      { pos, count, seed }                    a heap of fluffy cream wool hats
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { vfx } from "./index";
import { rng } from "../core/rng";
import { studioEnv } from "./pirate";

const d2r = Math.PI / 180;
const std = (color: string, rough = 0.5, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const phys = (color: string, rough = 0.35, clear = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: clear, clearcoatRoughness: 0.3 });
const put = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
};
const rbox = (w: number, h: number, d: number, r = 0.25) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
const place = (p: Record<string, any>, o: THREE.Object3D) => { const pos = (p.pos ?? [0, 0, 0]) as number[]; o.position.set(pos[0], pos[1] ?? 0, pos[2]); o.rotation.y = (p.yaw ?? 0) * d2r; o.scale.setScalar(p.scale ?? 1); };
const chromeMat = () => new THREE.MeshStandardMaterial({ color: "#e4e8ee", metalness: 1, roughness: 0.16, envMap: studioEnv() });

/** leather with fine creases: a canvas noise as bump */
let LEATHER: THREE.Texture | null = null;
const leatherBump = () => {
  if (LEATHER) return LEATHER;
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!, R = rng(7);
  g.fillStyle = "#808080"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? 0 : 255},${R() < 0.5 ? 0 : 255},${R() < 0.5 ? 0 : 255},0.05)`; g.fillRect(R() * S, R() * S, 1 + R() * 3, 1 + R() * 3); }
  g.strokeStyle = "rgba(40,40,40,0.25)"; g.lineWidth = 1;
  for (let i = 0; i < 40; i++) { g.beginPath(); const x = R() * S, y = R() * S; g.moveTo(x, y); g.quadraticCurveTo(x + R() * 30 - 15, y + R() * 30 - 15, x + R() * 40 - 20, y + R() * 40 - 20); g.stroke(); }
  LEATHER = new THREE.CanvasTexture(c); LEATHER.wrapS = LEATHER.wrapT = THREE.RepeatWrapping; return LEATHER;
};

vfx.add("barberChair", (p) => {
  const root = new THREE.Group(), chrome = chromeMat();
  const leather = new THREE.MeshPhysicalMaterial({ color: p.color ?? "#8e1c1c", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, bumpMap: leatherBump(), bumpScale: 0.6 });
  const black = std("#1a1a1c", 0.5);
  put(root, new THREE.CylinderGeometry(1.7, 1.9, 0.3, 40), chrome, 0, 0.15, 0);                      // foot plate
  put(root, new THREE.CylinderGeometry(0.45, 0.55, 1.8, 28), chrome, 0, 1.2, 0);                     // hydraulic column
  put(root, new THREE.CylinderGeometry(0.75, 0.6, 0.25, 28), black, 0, 2.15, 0);
  const seat = new THREE.Group(); seat.position.set(0, 2.45, 0); root.add(seat);
  put(seat, rbox(2.5, 0.7, 2.5, 0.3), leather, 0, 0, 0.15);                                          // cushion
  put(seat, rbox(2.5, 3.6, 0.7, 0.3), leather, 0, 2.0, -1.0, -0.12);                                 // back
  put(seat, rbox(1.4, 0.9, 0.6, 0.28), leather, 0, 4.25, -1.25, -0.12);                              // head rest
  put(seat, new THREE.CylinderGeometry(0.06, 0.06, 0.8, 10), chrome, 0, 3.75, -1.3);
  for (const s of [1, -1]) {
    put(seat, rbox(0.42, 0.32, 2.4, 0.14), leather, s * 1.45, 1.2, 0.2);                             // arm rests
    put(seat, rbox(0.16, 1.1, 0.16, 0.06), chrome, s * 1.45, 0.6, 1.1);
    put(seat, rbox(0.16, 1.1, 0.16, 0.06), chrome, s * 1.45, 0.6, -0.6);
  }
  put(seat, rbox(2.0, 0.16, 1.0, 0.06), chrome, 0, -1.6, 2.3);                                       // foot rest
  put(seat, rbox(0.14, 1.6, 0.14, 0.05), chrome, -0.8, -0.85, 1.75, 0.4);
  put(seat, rbox(0.14, 1.6, 0.14, 0.05), chrome, 0.8, -0.85, 1.75, 0.4);
  put(root, new THREE.CylinderGeometry(0.1, 0.1, 0.6, 10), chrome, 1.4, 2.2, 0.3, 0, 0, 1.2);        // pump lever
  place(p, root);
  return { object: root, update: () => {} };
});

vfx.add("campfire", (p, seed) => {
  const root = new THREE.Group(), R = rng(seed + 3), size = p.size ?? 1.0;
  const stone = std("#6a625a", 0.9), log = std("#4a3222", 0.95), char = std("#1a1412", 1, 0, { emissive: "#ff5010", emissiveIntensity: 0.6 });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2, r = 1.35 * size;
    const s = put(root, new THREE.IcosahedronGeometry(0.32 * size * (0.8 + R() * 0.4), 0), stone, Math.cos(a) * r, 0.18 * size, Math.sin(a) * r, R() * 3, R() * 3, R() * 3);
    s.scale.y = 0.7;
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4, lg = put(root, new THREE.CylinderGeometry(0.16 * size, 0.2 * size, 2.2 * size, 8), log, Math.cos(a) * 0.45 * size, 0.42 * size, Math.sin(a) * 0.45 * size);
    lg.rotation.set(0, -a, 1.1); lg.rotation.order = "YXZ"; lg.rotation.set(1.05, -a + Math.PI / 2, 0);
  }
  put(root, new THREE.CylinderGeometry(0.75 * size, 0.85 * size, 0.12, 16), char, 0, 0.06, 0);
  const fl = vfx.get("flame")({ pos: [0, 0.2 * size, 0], size: 1.5 * size, gain: p.gain ?? 1.15 }, seed);
  root.add(fl.object);
  const emb = vfx.get("embers")({ size: 0.12, gain: 1.4, count: p.embers ?? 10, box: [1.6 * size, 7 * size, 1.6 * size], centre: [0, 3.5 * size, 0] }, seed + 1);
  root.add(emb.object);
  const power = p.power ?? 45, light = new THREE.PointLight("#ff9a48", power, p.range ?? 22, 1.7);
  light.position.set(0, 2.2 * size, 0);
  if (p.shadow) { light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.002; light.shadow.camera.near = 0.5; }
  root.add(light);
  place({ ...p, scale: 1 }, root);
  return {
    object: root,
    update: (f, ctx) => {
      fl.update(f, ctx); emb.update(f, ctx);
      light.intensity = power * (0.85 + 0.1 * Math.sin(f * 0.9 + seed) + 0.06 * Math.sin(f * 2.3 + 1.7 * seed));
    },
  };
});

/** one tuft of hair: a few thin curved strands from a common root */
const tuftGeo = (R: () => number, n = 7, len = 0.5) => {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, bend = 0.15 + R() * 0.25, l = len * (0.6 + R() * 0.6);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * l * 0.5, l * 0.15, Math.sin(a) * l * 0.5),
      new THREE.Vector3(Math.cos(a + bend) * l, 0.02, Math.sin(a + bend) * l));
    geos.push(new THREE.TubeGeometry(curve, 5, 0.013, 3));
  }
  const merged = mergeGeos(geos); return merged;
};
const mergeGeos = (geos0: THREE.BufferGeometry[]) => {
  const geos = geos0.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of geos) n += g.getAttribute("position").count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx: number[] = []; let o = 0;
  for (const g of geos) {
    const gi = g.index ? g.toNonIndexed() : g; const P = gi.getAttribute("position"), N = gi.getAttribute("normal");
    pos.set(P.array as Float32Array, o * 3); nor.set(N.array as Float32Array, o * 3);
    for (let i = 0; i < P.count; i++) idx.push(o + i); o += P.count;
  }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); return out;
};
const hairMat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 });

vfx.add("hairPile", (p, seed) => {
  const R = rng((p.seed ?? seed) + 11), n = p.count ?? 60, rad = p.radius ?? 2.5;
  const geo = tuftGeo(R, 8, 0.6), mesh = new THREE.InstancedMesh(geo, hairMat(p.color ?? "#3a2616"), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const c = new THREE.Color(p.color ?? "#3a2616");
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(R()) * rad, a = R() * Math.PI * 2;
    v.set(Math.cos(a) * r, 0.03 + (1 - r / rad) * 0.25 * R(), Math.sin(a) * r);
    e.set((R() - 0.5) * 0.4, R() * 6.3, (R() - 0.5) * 0.4); q.setFromEuler(e); s.setScalar(0.8 + R() * 1.4);
    m.compose(v, q, s); mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.clone().multiplyScalar(0.7 + R() * 0.6));
  }
  mesh.castShadow = true; mesh.receiveShadow = true;
  const root = new THREE.Group(); root.add(mesh); place({ pos: p.pos }, root);
  return { object: root, update: () => {} };
});

vfx.add("hairBurst", (p, seed) => {
  const R = rng(seed + 21), n = p.count ?? 40, f0 = p.f0 ?? 0, over = p.over ?? 30;
  const from = (p.from ?? [0, 4, 0]) as number[], dir = new THREE.Vector3(...((p.dir ?? [0, 0.3, 1]) as [number, number, number])).normalize();
  const speed = p.speed ?? 0.18, spread = p.spread ?? 0.6, ground = p.ground ?? 0, grav = p.gravity ?? 0.006;
  const geo = tuftGeo(R, 9, 0.32), mesh = new THREE.InstancedMesh(geo, hairMat(p.color ?? "#3a2616"), n);
  mesh.castShadow = true; mesh.frustumCulled = false;
  const parts = Array.from({ length: n }, () => ({
    t0: f0 + R() * over, v: dir.clone().multiplyScalar(speed * (0.6 + R() * 0.8)).add(new THREE.Vector3((R() - 0.5) * spread, (R() - 0.3) * spread, (R() - 0.5) * spread).multiplyScalar(speed)),
    spin: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.3), drag: 0.9 + R() * 0.06, s: 0.7 + R() * 0.8,
  }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), pos = new THREE.Vector3();
  const update = (f: number) => {
    parts.forEach((pt, i) => {
      const t = f - pt.t0;
      if (t < 0) { s.setScalar(0.0001); pos.set(from[0], from[1], from[2]); }
      else {
        // light hair: strong air drag, slow fall (closed form of v *= drag each frame plus gravity)
        const k = (1 - Math.pow(pt.drag, t)) / (1 - pt.drag);
        pos.set(from[0] + pt.v.x * k, from[1] + pt.v.y * k - grav * t * t * 0.5 * 0.6, from[2] + pt.v.z * k);
        if (pos.y < ground + 0.03) pos.y = ground + 0.03;
        s.setScalar(pt.s);
      }
      const landed = pos.y <= ground + 0.031;
      e.set(landed ? 0 : pt.spin.x * Math.max(0, t), pt.spin.y * Math.max(0, t) * (landed ? 0.2 : 1), landed ? 0 : pt.spin.z * Math.max(0, t)); q.setFromEuler(e);
      m.compose(pos, q, s); mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object: mesh, update };
});

/** an ochre cave painting drawn on a canvas, with a rough rock-coloured edge fading out */
const paintingTex = (kind: string) => {
  const W = 512, H = 384, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, R = rng(kind.length * 13 + 5);
  g.clearRect(0, 0, W, H);
  const ochre = "rgba(150,52,22,0.88)", dark = "rgba(40,24,16,0.85)";
  const rough = (draw: () => void, col: string, w: number) => {
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = "round"; g.lineJoin = "round";
    for (let k = 0; k < 3; k++) { g.lineWidth = w * (0.7 + k * 0.2); g.save(); g.translate((R() - 0.5) * 3, (R() - 0.5) * 3); g.globalAlpha = 0.45; draw(); g.restore(); }
    g.globalAlpha = 1;
  };
  if (kind === "scissors") {
    // two blades crossing, two finger loops: the "hunting tool"
    rough(() => { g.beginPath(); g.moveTo(170, 300); g.lineTo(390, 70); g.stroke(); g.beginPath(); g.moveTo(230, 310); g.lineTo(330, 60); g.stroke(); }, ochre, 16);
    rough(() => { g.beginPath(); g.ellipse(150, 320, 34, 26, -0.6, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(228, 338, 34, 26, 0.2, 0, Math.PI * 2); g.stroke(); }, ochre, 12);
    rough(() => { g.beginPath(); g.arc(268, 214, 9, 0, Math.PI * 2); g.fill(); }, dark, 6);
    // hand prints
    for (const [hx, hy, s] of [[70, 110, 1], [450, 290, 0.9], [440, 120, 0.8]] as const) {
      g.fillStyle = "rgba(120,40,20,0.7)"; g.beginPath(); g.ellipse(hx, hy, 22 * s, 26 * s, 0, 0, Math.PI * 2); g.fill();
      for (let k = 0; k < 5; k++) { const a = -2.4 + k * 0.42; g.beginPath(); g.ellipse(hx + Math.cos(a) * 36 * s, hy + Math.sin(a) * 36 * s, 6 * s, 14 * s, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); }
    }
    // a little mammoth with its fluffy hat
    rough(() => { g.beginPath(); g.ellipse(80, 290, 40, 26, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(45, 300); g.quadraticCurveTo(25, 330, 35, 350); g.stroke();
      for (const x of [60, 75, 92, 105]) { g.beginPath(); g.moveTo(x, 310); g.lineTo(x, 335); g.stroke(); } }, dark, 6);
  } else {
    rough(() => { g.beginPath(); g.ellipse(256, 180, 90, 120, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(225, 160, 8, 0, 7); g.fill(); g.beginPath(); g.arc(290, 160, 8, 0, 7); g.fill();
      g.beginPath(); g.arc(256, 230, 40, 0.2, Math.PI - 0.2); g.stroke(); }, ochre, 12);
  }
  // speckle the paint so it sits in the rock
  const img = g.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) { if (img.data[i + 3] > 0) img.data[i + 3] *= 0.55 + R() * 0.45; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
vfx.add("wallPainting", (p) => {
  const size = p.size ?? 6, mat = new THREE.MeshStandardMaterial({ map: paintingTex(p.kind ?? "scissors"), transparent: true, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.75), mat); m.receiveShadow = true;
  const root = new THREE.Group(); root.add(m); place({ pos: p.pos, yaw: p.yaw }, root); if (p.tilt) m.rotation.x = p.tilt * d2r;
  return { object: root, update: () => {} };
});

vfx.add("standMirror", (p) => {
  const root = new THREE.Group(), wood = std("#6a4426", 0.6), glass = new THREE.MeshStandardMaterial({ color: "#d8e6ee", metalness: 1, roughness: 0.04, envMap: studioEnv() });
  put(root, rbox(3.0, 5.2, 0.3, 0.12), wood, 0, 4.4, 0);
  put(root, new THREE.PlaneGeometry(2.5, 4.7), glass, 0, 4.4, 0.16);
  for (const s of [1, -1]) { put(root, rbox(0.22, 2.2, 0.22, 0.06), wood, s * 1.2, 1.0, 0, 0.25 * s * 0, 0, 0); put(root, rbox(0.22, 0.2, 1.8, 0.06), wood, s * 1.2, 0.1, 0); }
  place(p, root);
  return { object: root, update: () => {} };
});

vfx.add("barberStation", (p, seed) => {
  const root = new THREE.Group(), white = phys("#f2f0ec", 0.3, 0.6), counter = phys("#2a2e36", 0.35, 0.4), chrome = chromeMat();
  put(root, rbox(7.0, 3.0, 2.2, 0.1), counter, 0, 1.5, 0);                                           // cabinet
  put(root, rbox(7.3, 0.18, 2.5, 0.06), std("#e8e4de", 0.25), 0, 3.09, 0);                           // marble top
  // the basin: a white bowl sunk into the top, water in it
  const bowl = put(root, new THREE.SphereGeometry(0.85, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white, -1.6, 3.18, 0.1); bowl.scale.y = 0.7;
  put(root, new THREE.CircleGeometry(0.72, 24), new THREE.MeshPhysicalMaterial({ color: "#9ac8d8", roughness: 0.02, transmission: 0.5, transparent: true, opacity: 0.8 }), -1.6, 2.95, 0.1, -Math.PI / 2).castShadow = false;
  put(root, new THREE.TorusGeometry(0.4, 0.07, 8, 20, Math.PI), chrome, -1.6, 3.6, -0.75, 0, 0, 0);  // tap
  put(root, new THREE.CylinderGeometry(0.07, 0.07, 0.5, 10), chrome, -1.2, 3.4, -0.75);
  // clippers lying in the water, sparking from buzz
  const clip = new THREE.Group(); clip.position.set(-1.5, 2.98, 0.2); clip.rotation.set(0.1, 0.6, Math.PI / 2 - 0.1); root.add(clip);
  const bk = new THREE.MeshPhysicalMaterial({ color: "#1c1e22", roughness: 0.3, clearcoat: 0.7 });
  const cb = put(clip, new THREE.CapsuleGeometry(0.22, 0.9, 6, 12), bk, 0, 0, 0); cb.scale.set(1.25, 1, 0.8);
  put(clip, new THREE.BoxGeometry(0.55, 0.1, 0.18), chrome, 0, 0.62, 0);
  // the mirror on the wall behind and the bottles
  put(root, rbox(5.6, 4.4, 0.2, 0.08), std("#1a1a1e", 0.4), 0, 6.0, -1.15);
  put(root, new THREE.PlaneGeometry(5.2, 4.0), new THREE.MeshStandardMaterial({ color: "#c8d8e2", metalness: 1, roughness: 0.06, envMap: studioEnv() }), 0, 6.0, -1.04);
  const cols = ["#2a8a5a", "#c8a030", "#3a6ac8", "#e8e0d0", "#c84a3a"];
  cols.forEach((c, i) => { put(root, new THREE.CylinderGeometry(0.2, 0.22, 0.9, 14), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.15, clearcoat: 1, transmission: 0.15 }), 0.6 + i * 0.55, 3.63, -0.6);
    put(root, new THREE.CylinderGeometry(0.08, 0.1, 0.25, 10), std("#1a1a1a", 0.4), 0.6 + i * 0.55, 4.2, -0.6); });
  put(root, new THREE.CylinderGeometry(0.4, 0.4, 0.6, 16), new THREE.MeshPhysicalMaterial({ color: "#5ad0e0", roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.7 }), 3.0, 3.48, 0.2); // comb jar
  for (let i = 0; i < 3; i++) put(root, new THREE.BoxGeometry(0.06, 1.2, 0.3), std("#18181c", 0.35), 2.9 + i * 0.1, 4.0, 0.2, 0, 0, (i - 1) * 0.15);
  // sparks and a blue-white zap light
  const buzz = p.buzz ?? 1e9, R = rng(seed + 5);
  const sparks: THREE.Mesh[] = [], sm = new THREE.MeshBasicMaterial({ color: new THREE.Color("#bfe6ff").multiplyScalar(2), toneMapped: false });
  for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.5), sm); s.visible = false; root.add(s); sparks.push(s); }
  const zl = new THREE.PointLight("#9ad8ff", 0, 14, 1.4); zl.position.set(-1.6, 3.8, 0.4); root.add(zl);
  place(p, root);
  return {
    object: root,
    update: (f) => {
      const t = f - buzz, on = t >= 0 && t < 40;
      clip.position.x = -1.5 + (t >= 0 ? Math.sin(f * 3.1) * 0.03 : 0);
      zl.intensity = on ? 9 * (0.5 + 0.5 * Math.abs(Math.sin(f * 1.7 + seed))) : 0;
      sparks.forEach((s, i) => {
        if (!on) { s.visible = false; return; }
        const k = (t * 0.37 + i * 0.61) % 1, a = i * 2.39 + Math.floor(t / 3) * 1.3;
        s.visible = (i + Math.floor(t / 2)) % 3 !== 0;
        s.position.set(-1.6 + Math.cos(a) * k * 1.6, 3.1 + k * 1.4 * (0.5 + 0.5 * Math.sin(i)), 0.1 + Math.sin(a) * k * 1.6);
        s.lookAt(-1.6, 3.0, 0.1); void R;
      });
    },
  };
});

vfx.add("hatPile", (p, seed) => {
  const root = new THREE.Group(), R = rng((p.seed ?? seed) + 31), n = p.count ?? 12;
  const wool = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 });
  for (let i = 0; i < n; i++) {
    const h = new THREE.Group(), c = ["#ece2cc", "#e4d6b8", "#f2ead8", "#d8c8a8"][i % 4];
    put(h, new THREE.SphereGeometry(0.7, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), wool(c), 0, 0, 0);
    put(h, new THREE.TorusGeometry(0.68, 0.16, 8, 20), wool(c), 0, 0.02, 0, Math.PI / 2);
    put(h, new THREE.SphereGeometry(0.22, 10, 8), wool("#f6eedc"), 0, 0.72, 0);
    const layer = Math.floor(i / 6), a = (i % 6) / 6 * Math.PI * 2 + layer;
    h.position.set(Math.cos(a) * (1.3 - layer * 0.6), 0.15 + layer * 0.75, Math.sin(a) * (1.3 - layer * 0.6));
    h.rotation.set((R() - 0.5) * 0.8, R() * 6, (R() - 0.5) * 0.8);
    root.add(h);
  }
  place(p, root);
  return { object: root, update: () => {} };
});
