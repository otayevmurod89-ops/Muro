// Ancient-Rome pieces for the pizza story, built as effects in the avatars' style: matte blocks and discs.
// Every piece is a pure function of the local frame.
//
//   pizza   { pos, kind, size (radius, 1.1), tilt [x, z] degrees, spin (degrees per frame while flying),
//             arc { f0, f1, from: [x, y, z], to: [x, y, z], height }, kinds [{ f, v }] }
//           kind: "pepperoni" | "purple" | "fish" | "burnt" | "flat" | "dough"; kinds switches it from frame f on.
//   tower   { pos, height (24), radius (2.6), lean (degrees, toward +X) or leans [{ f, v }] (eased between keys),
//             missing (how many bottom bricks pulled out on the camera side, 0..6), color }
//   oven    { pos, yaw, scale (1), fire (true), glow (1) }   a brick dome oven with a glowing mouth facing +Z (after yaw)
//   stall   { pos, yaw, awning ("#c2633a"), stripe ("#efe6d2"), goods: ["#c94a2a", ...] }   a market stall with a striped awning
//   pizzaStack { pos, count (6), size (1.1), boxes (true) }  a stack of pizza boxes (or bare pizzas)
import * as THREE from "three";
import { vfx } from "./index";
import { rng } from "../core/rng";

const d2r = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mat = (color: string, rough = 0.85, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true; o.receiveShadow = true;
  return o;
};
type Key = { f: number; v: any };
const stepKey = (keys: Key[] | undefined, f: number, fallback: any) => {
  let v = fallback;
  for (const k of [...(keys ?? [])].sort((a, b) => a.f - b.f)) if (f >= k.f) v = k.v;
  return v;
};
/** numeric keys eased (smoothstep) from one to the next */
const easeKeys = (keys: Key[] | undefined, f: number, fallback: number) => {
  const ks = [...(keys ?? [])].sort((a, b) => a.f - b.f);
  if (!ks.length) return fallback;
  if (f <= ks[0].f) return ks[0].v;
  for (let i = 1; i < ks.length; i++) {
    if (f <= ks[i].f) {
      const u = (f - ks[i - 1].f) / Math.max(1, ks[i].f - ks[i - 1].f), e = u * u * (3 - 2 * u);
      return ks[i - 1].v + (ks[i].v - ks[i - 1].v) * e;
    }
  }
  return ks[ks.length - 1].v;
};

// ---------------------------------------------------------------- pizza
const PIZZA: Record<string, { crust: string; top: string | null; dots: string | null; dotCount: number; flat?: number }> = {
  pepperoni: { crust: "#e0a85a", top: "#f2cf6a", dots: "#b8322a", dotCount: 7 },
  purple:    { crust: "#e0a85a", top: "#6a2a6e", dots: "#3e1440", dotCount: 9 },
  fish:      { crust: "#e0a85a", top: "#e8c878", dots: "#9aa6ae", dotCount: 5 },
  burnt:     { crust: "#2a1f1a", top: "#1a1412", dots: "#0e0a08", dotCount: 4 },
  flat:      { crust: "#d8b07a", top: "#e6c890", dots: null, dotCount: 0, flat: 0.35 },
  dough:     { crust: "#f1e6cf", top: null, dots: null, dotCount: 0 },
};
vfx.add("pizza", (p, seed) => {
  const R = p.size ?? 1.1, outer = new THREE.Group(), spinner = new THREE.Group();
  outer.add(spinner);
  const variants: Record<string, THREE.Group> = {};
  for (const [name, k] of Object.entries(PIZZA)) {
    const g = new THREE.Group(), r = rng(seed + name.length * 31), th = 0.22 * (k.flat ?? 1);
    g.add(mesh(new THREE.CylinderGeometry(R, R * 0.97, th, 28), mat(k.crust)));
    if (k.top) g.add(mesh(new THREE.CylinderGeometry(R * 0.84, R * 0.84, 0.06, 28), mat(k.top, 0.7), 0, th / 2 + 0.02, 0));
    if (k.dots) for (let i = 0; i < k.dotCount; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.62;
      g.add(mesh(new THREE.CylinderGeometry(R * 0.15, R * 0.15, 0.05, 12), mat(k.dots, 0.6), Math.cos(a) * d, th / 2 + 0.07, Math.sin(a) * d));
    }
    g.visible = false;
    spinner.add(g); variants[name] = g;
  }
  const tilt = (p.tilt ?? [0, 0]) as number[];
  const update = (f: number) => {
    const kind = stepKey(p.kinds, f, p.kind ?? "pepperoni");
    for (const [n, g] of Object.entries(variants)) g.visible = n === kind;
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    let [x, y, z] = pos;
    let spin = 0;
    const arc = p.arc as { f0: number; f1: number; from: number[]; to: number[]; height?: number } | undefined;
    if (arc && f >= arc.f0) {
      const u = clamp01((f - arc.f0) / Math.max(1, arc.f1 - arc.f0));
      x = arc.from[0] + (arc.to[0] - arc.from[0]) * u;
      y = arc.from[1] + (arc.to[1] - arc.from[1]) * u + 4 * (arc.height ?? 3) * u * (1 - u);
      z = arc.from[2] + (arc.to[2] - arc.from[2]) * u;
      spin = (Math.min(f, arc.f1) - arc.f0) * (p.spin ?? 24);
    } else if (p.spin) spin = f * p.spin;
    outer.position.set(x, y, z);
    outer.rotation.set(tilt[0] * d2r, 0, tilt[1] * d2r);
    spinner.rotation.y = spin * d2r;
  };
  update(0);
  return { object: outer, update };
});

// ---------------------------------------------------------------- leaning tower
vfx.add("tower", (p, seed) => {
  const H = p.height ?? 24, R = p.radius ?? 2.6, outer = new THREE.Group(), hinge = new THREE.Group(), lean = new THREE.Group();
  outer.add(hinge); hinge.add(lean);
  const stone = mat(p.color ?? "#e6dcc6"), dark = mat("#bfb299"), hole = mat("#3a3028", 0.95);
  const tiers = 6, th = H / tiers;
  for (let i = 0; i < tiers; i++) {
    const r = R * (1 - i * 0.03);
    lean.add(mesh(new THREE.CylinderGeometry(r, r, th * 0.86, 20), stone, 0, i * th + th * 0.43, 0));
    lean.add(mesh(new THREE.CylinderGeometry(r + 0.22, r + 0.22, th * 0.14, 20), dark, 0, i * th + th * 0.93, 0));
    // dark arch windows around each tier
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + (i % 2) * 0.39;
      const w = mesh(new THREE.BoxGeometry(0.5, th * 0.45, 0.12), hole, Math.sin(a) * (r + 0.02), i * th + th * 0.45, Math.cos(a) * (r + 0.02));
      w.rotation.y = a;
      if (i > 0) lean.add(w);
    }
  }
  lean.add(mesh(new THREE.CylinderGeometry(R * 0.7, R * 0.78, th * 0.6, 16), stone, 0, H + th * 0.3, 0)); // bell chamber
  // pulled-out bricks at the foot, on the +Z side: dark gaps
  const missing = Math.min(6, p.missing ?? 0), r0 = rng(seed + 5);
  for (let k = 0; k < missing; k++) {
    const a = (k - (missing - 1) / 2) * 0.32 + (r0() - 0.5) * 0.1, y = 0.5 + (k % 2) * 0.9;
    const b = mesh(new THREE.BoxGeometry(0.9, 0.7, 0.3), hole, Math.sin(a) * (R + 0.01), y, Math.cos(a) * (R + 0.01));
    b.rotation.y = a;
    lean.add(b);
  }
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  const update = (f: number) => {
    const deg = p.leans ? easeKeys(p.leans, f, p.lean ?? 0) : p.lean ?? 0;
    outer.position.set(pos[0], pos[1] ?? 0, pos[2]);
    outer.rotation.y = (p.yaw ?? 0) * d2r;
    // pivot at the low edge of the base so the tower tips over its foot instead of sinking into the ground
    const side = Math.sign(deg) || 1;
    hinge.position.x = side * R; lean.position.x = -side * R;
    hinge.rotation.z = -deg * d2r;
  };
  update(0);
  return { object: outer, update };
});

// ---------------------------------------------------------------- brick oven
vfx.add("oven", (p, seed) => {
  const S = p.scale ?? 1, outer = new THREE.Group(), root = new THREE.Group();
  outer.add(root); root.scale.setScalar(S);
  const brick = mat("#a8532e"), brickDark = mat("#7a3a22"), soot = mat("#1a1210", 0.95);
  root.add(mesh(new THREE.BoxGeometry(5, 2, 4.6), mat("#cfc2a8"), 0, 1, 0));                            // stone base
  const dome = new THREE.SphereGeometry(2.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  root.add(mesh(dome, brick, 0, 2, -0.1));
  const r = rng(seed + 3);
  for (let i = 0; i < 22; i++) { // a few darker bricks on the dome
    const a = r() * Math.PI * 2, e = r() * 1.2;
    const b = mesh(new THREE.BoxGeometry(0.6, 0.3, 0.12), brickDark, Math.sin(a) * Math.cos(e) * 2.32, 2 + Math.sin(e) * 2.32, Math.cos(a) * Math.cos(e) * 2.32 - 0.1);
    b.lookAt(0, 2, -0.1);
    root.add(b);
  }
  root.add(mesh(new THREE.BoxGeometry(2.0, 1.4, 0.6), brickDark, 0, 2.7, 2.05));                          // mouth frame
  const glow = p.glow ?? 1;
  const mouth = mesh(new THREE.BoxGeometry(1.5, 1.0, 0.2), mat("#ff8a2a", 0.6, { emissive: new THREE.Color("#ff6a1a"), emissiveIntensity: 1.6 * glow }), 0, 2.6, 2.32);
  root.add(mouth);
  root.add(mesh(new THREE.CylinderGeometry(0.4, 0.45, 1.6, 10), soot, 0.9, 4.6, -0.6));                   // chimney
  let light: THREE.PointLight | null = null;
  if (p.fire !== false) { light = new THREE.PointLight("#ff8a3a", 6 * glow, 14, 1.6); light.position.set(0, 2.6, 3.4); root.add(light); }
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  outer.position.set(pos[0], pos[1] ?? 0, pos[2]);
  outer.rotation.y = (p.yaw ?? 0) * d2r;
  const update = (f: number) => {
    const flick = 0.85 + 0.15 * Math.sin(f * 0.9) * Math.sin(f * 0.37 + 1);
    (mouth.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 * glow * flick;
    if (light) light.intensity = 6 * glow * flick;
  };
  update(0);
  return { object: outer, update };
});

// ---------------------------------------------------------------- market stall
vfx.add("stall", (p, seed) => {
  const outer = new THREE.Group(), wood = mat("#7a5636"), r = rng(seed + 11);
  outer.add(mesh(new THREE.BoxGeometry(5, 1.6, 2.2), wood, 0, 0.8, 0));                                 // counter
  for (const sx of [-2.3, 2.3]) for (const sz of [-0.9, 0.9]) outer.add(mesh(new THREE.BoxGeometry(0.2, 4.6, 0.2), wood, sx, 2.3, sz));
  const stripes = 6, aw = p.awning ?? "#c2633a", st = p.stripe ?? "#efe6d2";
  for (let i = 0; i < stripes; i++) {
    const s = mesh(new THREE.BoxGeometry(5.6 / stripes, 0.14, 3.0), mat(i % 2 ? st : aw), -2.8 + (i + 0.5) * (5.6 / stripes), 4.75, 0.3);
    s.rotation.x = -0.22;
    outer.add(s);
  }
  const goods = (p.goods ?? ["#c94a2a", "#d6a548", "#7d8a4a", "#6a2a6e"]) as string[];
  for (let i = 0; i < 9; i++) {
    const c = goods[Math.floor(r() * goods.length)];
    outer.add(mesh(new THREE.IcosahedronGeometry(0.32 + r() * 0.12, 0), mat(c), -1.9 + (i % 5) * 0.95, 1.85, (i < 5 ? 0.45 : -0.35)));
  }
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  outer.position.set(pos[0], pos[1] ?? 0, pos[2]);
  outer.rotation.y = (p.yaw ?? 0) * d2r;
  return { object: outer, update: () => {} };
});

// ---------------------------------------------------------------- stack of pizza boxes
vfx.add("pizzaStack", (p) => {
  const outer = new THREE.Group(), n = p.count ?? 6, S = p.size ?? 1.1, boxes = p.boxes !== false;
  for (let i = 0; i < n; i++) {
    const tw = ((i * 37) % 11 - 5) * 2 * d2r;
    if (boxes) {
      const b = mesh(new THREE.BoxGeometry(S * 2.2, 0.32, S * 2.2), mat("#cfa66a"), 0, 0.16 + i * 0.34, 0);
      b.rotation.y = tw; outer.add(b);
    } else {
      const c = mesh(new THREE.CylinderGeometry(S, S, 0.22, 24), mat("#e0a85a"), 0, 0.11 + i * 0.26, 0);
      outer.add(c);
      outer.add(mesh(new THREE.CylinderGeometry(S * 0.84, S * 0.84, 0.05, 24), mat("#f2cf6a"), 0, 0.24 + i * 0.26, 0));
    }
  }
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  outer.position.set(pos[0], pos[1] ?? 0, pos[2]);
  return { object: outer, update: () => {} };
});
