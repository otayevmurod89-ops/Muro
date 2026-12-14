// Viking-story effects: a longship, a goat and an ice-cream cart. All are pure functions of the local frame.
//   longship  { pos, yaw, path [{f, pos:[x,z]}], scale, sail: [c1, c2], row: 0..1 (oar speed), crew: true }
//             about 28 studs long; the bow (dragon head) points +Z; it bobs and rolls on the water (y = pos[1])
//   goat      { pos, yaw, path, scale, state | states [{f, v}] }  states: stand, angry, charge, chew
//   icecart   { pos, yaw, path, scale, open: true (lid open, tubs showing), umbrella: true }
import * as THREE from "three";
import { vfx } from "./index";
import { taperTube } from "../avatar/beard";

const d2r = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mat = (color: string, rough = 0.85, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const shade = <T extends THREE.Object3D>(o: T) => { o.traverse((m) => { m.castShadow = true; m.receiveShadow = true; }); return o; };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; return o;
};
const pivot = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const cache = new Map<string, THREE.Texture>();
const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; cache.set(key, t);
  }
  const u = t.clone(); u.repeat.set(...repeat); u.needsUpdate = true; return u;
};
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** position, distance and heading along a ground path */
const along = (p: Record<string, any>, f: number): [number, number, number, number | null] => {
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  const path = p.path as { f: number; pos: [number, number] }[] | undefined;
  if (!path || path.length < 2) return [pos[0], pos[2], 0, null];
  let dist = 0, x = path[0].pos[0], z = path[0].pos[1], head: number | null = null;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b.pos[0] - a.pos[0], dz = b.pos[1] - a.pos[1], len = Math.hypot(dx, dz);
    const u = b.f === a.f ? 1 : clamp01((f - a.f) / (b.f - a.f)), e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
    if (len > 0.001 && (u > 0 || i === 1)) head = Math.atan2(dx, dz);
    x = a.pos[0] + dx * e; z = a.pos[1] + dz * e; dist += len * e;
    if (u < 1) break;
  }
  return [x, z, dist, head];
};
type Key = { f: number; v: string };
const stateAt = (p: Record<string, any>, f: number, poses: Record<string, Record<string, number>>, fallback: string) => {
  const ks = [...((p.states ?? []) as Key[])].sort((a, b) => a.f - b.f);
  let cur = p.state ?? fallback, prev = cur, since = 1e9;
  for (const k of ks) if (f >= k.f) { prev = cur; cur = k.v; since = f - k.f; }
  const P = poses[cur] ?? poses[fallback], Q = poses[prev] ?? poses[fallback], u = clamp01(since / 4), e = 1 - (1 - u) * (1 - u), out: Record<string, number> = {};
  for (const k of new Set([...Object.keys(P), ...Object.keys(Q)])) out[k] = (Q[k] ?? 0) + ((P[k] ?? 0) - (Q[k] ?? 0)) * e;
  return { pose: out, state: cur as string };
};

// ------------------------------------------------------------------ textures
const hullTex = (base: string) => ctex("hull" + base, 512, 256, (g) => {
  const col = new THREE.Color(base), R = rnd(9);
  for (let i = 0; i < 8; i++) { // clinker strakes running along the hull (u), each overlapping the one below
    const k = 0.8 + R() * 0.3, y = i * 32; g.fillStyle = "#" + col.clone().multiplyScalar(k).getHexString(); g.fillRect(0, y, 512, 32);
    for (let j = 0; j < 30; j++) { g.strokeStyle = R() < 0.6 ? `rgba(20,10,5,${0.1 + R() * 0.2})` : `rgba(255,230,190,${0.05 + R() * 0.08})`; g.lineWidth = 1 + R(); const yy = y + R() * 32; g.beginPath(); g.moveTo(0, yy); g.lineTo(512, yy + (R() - 0.5) * 4); g.stroke(); }
    g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, y + 29, 512, 3); g.fillStyle = "rgba(255,240,210,0.15)"; g.fillRect(0, y, 512, 3);
    for (let x = 10; x < 512; x += 24) { g.fillStyle = "rgba(30,30,34,0.8)"; g.beginPath(); g.arc(x + (i % 2) * 12, y + 27, 1.8, 0, Math.PI * 2); g.fill(); } // rivets
  }
  const tar = g.createLinearGradient(0, 180, 0, 256); tar.addColorStop(0, "rgba(10,10,14,0)"); tar.addColorStop(1, "rgba(10,10,14,0.7)"); g.fillStyle = tar; g.fillRect(0, 0, 512, 256); // tarred waterline
}, [3, 1]);
const sailTex = (a: string, b: string) => ctex("sail" + a + b, 256, 256, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, 256); }
  const R = rnd(4);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.06})`; g.fillRect(R() * 256, R() * 256, 2, 1); } // weave
  g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = 2; for (let y = 32; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } // seams
  g.strokeStyle = "rgba(60,40,20,0.5)"; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256);
});
const shieldFace = (i: number) => ctex("vshield" + i, 128, 128, (g) => {
  const pals = [["#b3262e", "#efe3c4"], ["#e8c24a", "#2b4f86"], ["#2f6a3a", "#efe3c4"], ["#2b4f86", "#efe3c4"]], [a, b] = pals[i % 4], r = 64;
  g.fillStyle = a; g.beginPath(); g.arc(r, r, r, 0, Math.PI * 2); g.fill(); g.fillStyle = b;
  if (i % 2) { g.beginPath(); g.moveTo(r, r); g.arc(r, r, r, -Math.PI / 2, Math.PI / 2); g.fill(); } else { g.fillRect(r - 10, 0, 20, 128); g.fillRect(0, r - 10, 128, 20); }
  g.lineWidth = 6; g.strokeStyle = "#4a3a2a"; g.beginPath(); g.arc(r, r, r - 3, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#8a8d91"; g.beginPath(); g.arc(r, r, 14, 0, Math.PI * 2); g.fill();
});
const furTex = (base: string) => ctex("goatfur" + base, 256, 256, (g) => {
  const c = new THREE.Color(base); g.fillStyle = base; g.fillRect(0, 0, 256, 256); const R = rnd(13);
  for (let i = 0; i < 900; i++) {
    const x = R() * 256, y = R() * 256, l = 8 + R() * 16;
    g.strokeStyle = R() < 0.5 ? "#" + c.clone().multiplyScalar(0.72).getHexString() : "#" + c.clone().lerp(new THREE.Color("#ffffff"), 0.4).getHexString();
    g.globalAlpha = 0.35 + R() * 0.4; g.lineWidth = 1 + R() * 1.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 3, y + l / 2, x - 1, y + l); g.stroke();
  }
  g.globalAlpha = 1;
});
const cartTex = () => ctex("icecart", 512, 256, (g) => {
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f7f3ec" : "#f2a0b8"; g.fillRect(i * 32, 0, 32, 256); }
  g.fillStyle = "#fff9f2"; g.beginPath(); g.roundRect(70, 50, 372, 150, 26); g.fill();
  g.strokeStyle = "#7fd1c0"; g.lineWidth = 10; g.stroke();
  g.fillStyle = "#e8708a"; g.font = "bold 64px sans-serif"; g.textAlign = "center"; g.fillText("ICE CREAM", 256, 120);
  g.fillStyle = "#3a8a7a"; g.font = "bold 30px sans-serif"; g.fillText("2 SCOOPS · 1 PRICE", 256, 172);
  for (const [x, c] of [[40, "#f2a0b8"], [472, "#9be0c8"]] as const) { // cone pictures at the ends
    g.fillStyle = "#d9a35a"; g.beginPath(); g.moveTo(x - 20, 120); g.lineTo(x + 20, 120); g.lineTo(x, 190); g.fill();
    g.fillStyle = c; g.beginPath(); g.arc(x, 110, 22, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 232, 512, 24);
});

// ------------------------------------------------------------------ longship
vfx.add("longship", (p, seed) => {
  const S = p.scale ?? 1, L = 28, W = 3.4, H = 2.6, root = new THREE.Group(), ship = new THREE.Group(); root.add(ship); ship.scale.setScalar(S);
  const wood = mat("#6a4a30"), dark = mat("#3a2616"), hullM = new THREE.MeshStandardMaterial({ map: hullTex(p.hull ?? "#6e4c30"), roughness: 0.8, side: THREE.DoubleSide });
  // hull: a parametric surface per side, sheer rising to the stems
  const hullSide = (sx: number) => {
    const U = 40, V = 10, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const u = i / U, v = j / V, e = Math.abs(2 * u - 1);
      const half = W * Math.pow(Math.sin(Math.PI * u), 0.55), top = H + 2.2 * Math.pow(e, 3.2), keel = -0.6 + 1.6 * Math.pow(e, 4);
      const a = v * Math.PI / 2, y = keel + (top - keel) * (1 - Math.cos(a)) ** 0.85, x = sx * half * Math.sin(a) * (1 + 0.08 * v);
      pos.push(x, y, (u - 0.5) * L); uv.push(u, v);
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; if (sx > 0) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  for (const sx of [-1, 1]) ship.add(mesh(hullSide(sx), hullM));
  // deck boards
  ship.add(mesh(new THREE.BoxGeometry(W * 1.6, 0.15, L * 0.8), mat("#8a6a48"), 0, 1.0, 0));
  // gunwale rails
  const rail = (sx: number) => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 16; i++) { const u = 0.04 + 0.92 * (i / 16), e = Math.abs(2 * u - 1); pts.push(new THREE.Vector3(sx * W * Math.pow(Math.sin(Math.PI * u), 0.55) * 1.08, H + 2.2 * Math.pow(e, 3.2), (u - 0.5) * L)); } return pts; };
  for (const sx of [-1, 1]) ship.add(mesh(taperTube(rail(sx), [0.14, 0.14], 6, false, 48), dark));
  // stems: the bow rises into a dragon's neck and head, the stern curls into a tail
  const bow = [new THREE.Vector3(0, H + 1.6, L / 2 - 0.4), new THREE.Vector3(0, H + 3.4, L / 2 + 0.9), new THREE.Vector3(0, H + 5.6, L / 2 + 1.4), new THREE.Vector3(0, H + 7.0, L / 2 + 0.9), new THREE.Vector3(0, H + 7.4, L / 2 + 1.8)];
  ship.add(mesh(taperTube(bow, [0.42, 0.38, 0.32, 0.3, 0.28], 10, false, 30), dark));
  const head = pivot(0, H + 7.4, L / 2 + 2.0); ship.add(head);
  const gold = mat("#c9a23a", 0.4, { metalness: 0.5 }), red = mat("#e8302a", 0.4, { emissive: "#a01810", emissiveIntensity: 0.6 });
  head.add(mesh(new THREE.BoxGeometry(0.8, 0.8, 1.4), dark), mesh(new THREE.BoxGeometry(0.7, 0.35, 1.0), dark, 0, -0.35, 0.9));
  for (const s of [-1, 1]) { head.add(mesh(new THREE.BoxGeometry(0.12, 0.18, 0.22), red, s * 0.41, 0.15, 0.2)); head.add(mesh(new THREE.ConeGeometry(0.12, 0.7, 5), gold, s * 0.25, 0.65, -0.4, -0.5)); }
  for (let i = 0; i < 4; i++) head.add(mesh(new THREE.ConeGeometry(0.06, 0.22, 4), mat("#efe8d8"), -0.25 + i * 0.17, -0.2, 1.25, Math.PI));
  const stern = [new THREE.Vector3(0, H + 1.6, -L / 2 + 0.4), new THREE.Vector3(0, H + 3.6, -L / 2 - 0.9), new THREE.Vector3(0, H + 5.4, -L / 2 - 0.9), new THREE.Vector3(0, H + 5.9, -L / 2 + 0.1), new THREE.Vector3(0, H + 5.2, -L / 2 + 0.5)];
  ship.add(mesh(taperTube(stern, [0.4, 0.34, 0.26, 0.18, 0.08], 10, false, 30), dark));
  // shields along both sides, overlapping
  const shieldM = [0, 1, 2, 3].map((i) => [mat("#4a3a2a"), new THREE.MeshStandardMaterial({ map: shieldFace(i), roughness: 0.7 }), mat("#4a3a2a")]);
  const N = 12;
  for (const sx of [-1, 1]) for (let i = 0; i < N; i++) {
    const u = 0.18 + 0.64 * (i / (N - 1)), half = W * Math.pow(Math.sin(Math.PI * u), 0.55) * 1.12;
    const s = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 20), shieldM[(i + (sx > 0 ? 0 : 2) + seed) % 4] as unknown as THREE.Material, sx * half, H - 0.35, (u - 0.5) * L, 0, 0, -sx * Math.PI / 2);
    ship.add(s);
  }
  // oars: one between each pair of shields, pivoting at the rail; they sweep in a rowing cycle
  const oars: { g: THREE.Group; sx: number; i: number }[] = [];
  for (const sx of [-1, 1]) for (let i = 0; i < N - 1; i++) {
    const u = 0.18 + 0.64 * ((i + 0.5) / (N - 1)), half = W * Math.pow(Math.sin(Math.PI * u), 0.55) * 1.1;
    const g = pivot(sx * half, H - 0.1, (u - 0.5) * L); ship.add(g);
    const oar = mesh(new THREE.CylinderGeometry(0.07, 0.07, 9, 6), wood, sx * 4.0, 0, 0, 0, 0, Math.PI / 2); g.add(oar);
    g.add(mesh(new THREE.BoxGeometry(1.4, 0.08, 0.45), wood, sx * 8.2, 0, 0));
    oars.push({ g, sx, i });
  }
  // mast, yard and a billowing striped sail
  ship.add(mesh(new THREE.CylinderGeometry(0.22, 0.28, 13, 10), wood, 0, 7.0, 1));
  ship.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 13, 8), wood, 0, 12.6, 1.3, 0, 0, Math.PI / 2));
  const sg = new THREE.PlaneGeometry(12, 8, 12, 8), sp = sg.getAttribute("position");
  for (let k = 0; k < sp.count; k++) { const x = sp.getX(k), y = sp.getY(k); sp.setZ(k, 1.4 * Math.cos((x / 12) * Math.PI) * Math.cos((y / 8) * Math.PI * 0.8)); }
  sg.computeVertexNormals();
  const [c1, c2] = (p.sail ?? ["#b3262e", "#f0e6d0"]) as [string, string];
  const sail = mesh(sg, new THREE.MeshStandardMaterial({ map: sailTex(c1, c2), roughness: 0.9, side: THREE.DoubleSide }), 0, 8.5, 1.4); ship.add(sail);
  for (const sx of [-1, 1]) { // stays
    const a = new THREE.Vector3(0, 13.4, 1), b = new THREE.Vector3(sx * W, H, 1);
    const st = mesh(new THREE.CylinderGeometry(0.03, 0.03, a.distanceTo(b), 4), dark); st.position.copy(a).add(b).multiplyScalar(0.5); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); ship.add(st);
  }
  // a white bow wave
  const foam = mesh(new THREE.TorusGeometry(2.2, 0.35, 6, 20, Math.PI), mat("#f4f8ff", 0.5, { transparent: true, opacity: 0.85 }), 0, 0.1, L / 2 - 1.5, -Math.PI / 2, 0, 0);
  ship.add(foam);
  shade(ship); foam.castShadow = false;
  const update = (f: number) => {
    const [x, z, , head] = along(p, f), pos = (p.pos ?? [0, 0, 0]) as number[];
    root.position.set(x, (pos[1] ?? 0) + Math.sin(f * 0.07 + seed) * 0.25, z);
    root.rotation.set(Math.sin(f * 0.05 + seed) * 1.5 * d2r, p.yaw !== undefined ? p.yaw * d2r : head ?? 0, Math.sin(f * 0.06 + seed * 2) * 2.5 * d2r);
    const row = p.row ?? 1, ph = f * 0.16 * row;
    for (const o of oars) { o.g.rotation.y = -o.sx * Math.sin(ph) * 22 * d2r * row; o.g.rotation.z = o.sx * (-20 + Math.cos(ph) * 6 * row) * d2r; }
    foam.visible = (p.path?.length ?? 0) > 1 || row > 0.2;
    foam.scale.setScalar(0.9 + 0.1 * Math.sin(f * 0.3));
  };
  update(0);
  return { object: root, update };
});

// ------------------------------------------------------------------ goat
const GOAT: Record<string, Record<string, number>> = {
  stand:  { head: 0, neck: 20, angry: 0, gait: 0, jaw: 0, stomp: 0, tail: 20 },
  angry:  { head: 35, neck: -25, angry: 1, gait: 0, jaw: 0, stomp: 1, tail: 50 },
  charge: { head: 45, neck: -35, angry: 1, gait: 1, jaw: 0, stomp: 0, tail: 60 },
  chew:   { head: 5, neck: 15, angry: 0, gait: 0, jaw: 1, stomp: 0, tail: 15 },
};
vfx.add("goat", (p) => {
  const S = p.scale ?? 1, col = p.color ?? "#ece6da", root = new THREE.Group(), body = pivot(0, 2.2, 0); root.add(body); root.scale.setScalar(S);
  const fur = new THREE.MeshStandardMaterial({ map: furTex(col), roughness: 0.95 }), hoof = mat("#2a2420"), hornM = mat("#8a7a62", 0.6), pink = mat("#d89a9a");
  const B = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  body.add(B(1.6, 1.3, 2.8, fur), B(1.7, 0.4, 2.6, fur, 0, -0.75, 0)); // body with a shaggy belly fringe
  const legs: THREE.Group[] = [];
  for (const [lx, lz] of [[0.55, 1.0], [-0.55, 1.0], [0.55, -1.0], [-0.55, -1.0]]) {
    const l = pivot(lx, -0.6, lz); l.add(B(0.38, 1.6, 0.38, fur, 0, -0.8, 0), B(0.42, 0.28, 0.45, hoof, 0, -1.55, 0.03)); body.add(l); legs.push(l);
  }
  const tail = pivot(0, 0.5, -1.4); tail.add(B(0.25, 0.6, 0.25, fur, 0, 0.25, 0)); body.add(tail);
  const neck = pivot(0, 0.4, 1.2); neck.add(B(0.7, 1.4, 0.7, fur, 0, 0.6, 0.15)); body.add(neck);
  const head = pivot(0, 1.25, 0.3); neck.add(head);
  head.add(B(0.85, 0.75, 1.3, fur, 0, 0, 0.45), B(0.6, 0.45, 0.5, fur, 0, -0.15, 1.15), B(0.32, 0.12, 0.1, pink, 0, -0.05, 1.41));
  const jaw = pivot(0, -0.38, 0.75); jaw.add(B(0.5, 0.16, 0.7, fur, 0, -0.05, 0.25)); head.add(jaw);
  // beard: a tapered tuft hanging from the chin
  head.add(mesh(taperTube([new THREE.Vector3(0, -0.45, 0.9), new THREE.Vector3(0, -0.85, 0.85), new THREE.Vector3(0, -1.15, 0.7)], [0.14, 0.1, 0.02], 8), fur));
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 0.25), fur, s * 0.6, 0.15, 0.2, 0, 0, s * -0.4)); // ears
    head.add(mesh(taperTube([new THREE.Vector3(s * 0.25, 0.35, 0.4), new THREE.Vector3(s * 0.35, 0.85, 0.05), new THREE.Vector3(s * 0.45, 0.9, -0.55), new THREE.Vector3(s * 0.5, 0.45, -0.8)], [0.15, 0.12, 0.08, 0.03], 8), hornM)); // horns sweeping back
  }
  // eyes: yellow with a horizontal bar pupil; an angry brow
  const eyes = [-1, 1].map((s) => {
    const g = pivot(s * 0.43, 0.15, 0.7); g.rotation.y = s * 0.5; head.add(g);
    g.add(B(0.05, 0.24, 0.3, mat("#e8c84a", 0.5)), B(0.07, 0.07, 0.22, mat("#141010", 0.5)));
    const brow = B(0.08, 0.07, 0.36, mat("#141010", 0.5), 0, 0.17, 0); g.add(brow); return brow;
  });
  shade(root);
  const update = (f: number) => {
    const { pose } = stateAt(p, f, GOAT, "stand");
    const [x, z, dist, heading] = along(p, f), pos = (p.pos ?? [0, 0, 0]) as number[];
    root.position.set(x, pos[1] ?? 0, z);
    root.rotation.y = p.yaw !== undefined && !(p.path?.length > 1) ? p.yaw * d2r : heading ?? (p.yaw ?? 0) * d2r;
    const ph = (dist / (2.4 * S)) * Math.PI * 2, moving = dist > 0 && (p.path?.length ?? 0) > 1;
    legs.forEach((l, i) => (l.rotation.x = moving ? Math.sin(ph + (i % 2 === (i < 2 ? 0 : 1) ? 0 : Math.PI)) * 40 * d2r : pose.stomp > 0.5 && i === 0 ? Math.max(0, Math.sin(f * 0.6)) * -35 * d2r : 0));
    body.position.y = 2.2 + (moving ? Math.abs(Math.sin(ph)) * 0.25 * (0.5 + pose.gait) : 0);
    neck.rotation.x = pose.neck * d2r; head.rotation.x = pose.head * d2r;
    jaw.rotation.x = pose.jaw > 0.5 ? (Math.sin(f * 0.8) * 0.5 + 0.5) * 12 * d2r : 0;
    jaw.rotation.y = pose.jaw > 0.5 ? Math.sin(f * 0.4) * 10 * d2r : 0;
    tail.rotation.x = -(pose.tail + Math.sin(f * 0.9) * 10) * d2r;
    eyes.forEach((b, i) => { b.visible = pose.angry > 0.3; b.rotation.x = (i ? 1 : -1) * 0.5 * pose.angry; });
  };
  update(0);
  return { object: root, update };
});

// ------------------------------------------------------------------ ice-cream cart
vfx.add("icecart", (p) => {
  const S = p.scale ?? 1, root = new THREE.Group(), cart = new THREE.Group(); root.add(cart); cart.scale.setScalar(S);
  const side = new THREE.MeshStandardMaterial({ map: cartTex(), roughness: 0.6 }), white = mat("#f7f3ec", 0.5), chrome = mat("#d8dce2", 0.25, { metalness: 0.8 }), dark = mat("#2a2a30", 0.6);
  const pink = mat("#f2a0b8", 0.6), mint = mat("#7fd1c0", 0.6);
  // box body on a chassis: printed sides, white ends, chrome trim
  cart.add(mesh(new THREE.BoxGeometry(3.8, 1.9, 2.0), [white, white, white, dark, side, side], 0, 1.85, 0));
  cart.add(mesh(new THREE.BoxGeometry(3.95, 0.12, 2.15), chrome, 0, 2.86, 0), mesh(new THREE.BoxGeometry(3.95, 0.12, 2.15), chrome, 0, 0.9, 0));
  // wheels with spokes and white tyres
  const wheels: THREE.Group[] = [];
  for (const sz of [-1, 1]) {
    const w = pivot(0.6, 0.85, sz * 1.15); cart.add(w); wheels.push(w);
    w.add(mesh(new THREE.TorusGeometry(0.7, 0.13, 8, 24), dark), mesh(new THREE.TorusGeometry(0.58, 0.05, 6, 24), white));
    for (let i = 0; i < 6; i++) w.add(mesh(new THREE.BoxGeometry(0.05, 1.2, 0.05), chrome, 0, 0, 0, 0, 0, (i * Math.PI) / 6));
    w.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 10), chrome, 0, 0, 0, Math.PI / 2));
  }
  cart.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 8), dark, -1.6, 0.45, 0)); // front stand leg
  // push handle
  cart.add(mesh(taperTube([new THREE.Vector3(-1.9, 2.2, -0.8), new THREE.Vector3(-2.7, 2.8, -0.8), new THREE.Vector3(-2.9, 3.0, 0), new THREE.Vector3(-2.7, 2.8, 0.8), new THREE.Vector3(-1.9, 2.2, 0.8)], [0.07, 0.07], 8), chrome));
  // lid with tub holes and scoops of ice cream
  cart.add(mesh(new THREE.BoxGeometry(3.6, 0.1, 1.8), chrome, 0, 2.93, 0));
  const flavours = ["#f2a0b8", "#9be0c8", "#6a3e26", "#f6eccc"];
  for (let i = 0; i < 4; i++) {
    const tx = -1.2 + i * 0.8, tz = 0;
    cart.add(mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.3, 16), white, tx, 2.98, tz));
    if (p.open !== false) {
      const scoop = new THREE.SphereGeometry(0.3, 14, 10), sm = mat(flavours[i], 0.55);
      cart.add(mesh(scoop, sm, tx, 3.12, tz)); const s2 = mesh(scoop, sm, tx + 0.15, 3.22, tz + 0.1); s2.scale.setScalar(0.7); cart.add(s2);
    }
  }
  // a little bell on a bracket and a striped umbrella
  cart.add(mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), chrome, -1.75, 3.2, 0.8));
  cart.add(mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("#d4a72c", 0.3, { metalness: 0.8 }), -1.75, 3.45, 0.8, Math.PI));
  if (p.umbrella !== false) {
    cart.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 8), chrome, 1.4, 4.9, 0));
    const ug = new THREE.ConeGeometry(2.6, 1.0, 16, 1, true), umbrella = new THREE.Group(); umbrella.position.set(1.4, 7.1, 0); cart.add(umbrella);
    const um = new THREE.MeshStandardMaterial({ map: ctex("umb", 256, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f7f3ec" : "#e8708a"; g.fillRect(i * 16, 0, 16, 64); } }), roughness: 0.7, side: THREE.DoubleSide });
    umbrella.add(mesh(ug, um));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; umbrella.add(mesh(new THREE.SphereGeometry(0.12, 6, 4), i % 2 ? pink : mint, Math.cos(a) * 2.6, -0.5, Math.sin(a) * 2.6)); } // scalloped edge
    umbrella.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), mat("#c22a3a", 0.4), 0, 0.55, 0)); // cherry on top
  }
  shade(cart);
  const update = (f: number) => {
    const [x, z, dist, heading] = along(p, f), pos = (p.pos ?? [0, 0, 0]) as number[];
    root.position.set(x, pos[1] ?? 0, z);
    root.rotation.y = heading !== null ? heading - Math.PI / 2 : (p.yaw ?? 0) * d2r; // the cart is pushed handle-first along -X: its front is +X
    wheels.forEach((w) => (w.rotation.z = -dist / (0.8 * S)));
    if (p.tilt) cart.rotation.z = p.tilt * d2r;
  };
  update(0);
  return { object: root, update };
});
