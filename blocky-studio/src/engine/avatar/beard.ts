// Beards: one smooth sculpted shell that hugs the jaw and flows down over the chest, with strand ridges, a scalloped
// lower edge, loose locks on top for depth and a smooth tapered moustache.
// Head-local units (chin at y = 0, head radius 0.6, front +Z). The mouth is drawn at y ~0.18 (half-height ~0.08),
// so nothing covers the front of the face between y 0.0 and 0.3.
import * as THREE from "three";
import { ctex, rnd } from "./hair";

export type BeardStyle = "full" | "braided" | "long" | "pharaoh";

const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** hair strands flowing down (v), darker at the roots, with highlight streaks */
export const beardTex = (base: string) => ctex("beard" + base, 256, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, shade(base, 0.72)); gr.addColorStop(0.35, base); gr.addColorStop(1, shade(base, 1.1));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const r = rnd(23);
  for (let i = 0; i < 420; i++) {
    const x = r() * 256, w = 0.6 + r() * 1.6, sway = (r() - 0.5) * 14;
    g.strokeStyle = r() < 0.55 ? `rgba(0,0,0,${0.08 + r() * 0.14})` : `rgba(255,255,255,${0.06 + r() * 0.14})`;
    g.lineWidth = w; g.beginPath(); g.moveTo(x, -4); g.bezierCurveTo(x + sway, 90, x - sway, 170, x + sway * 0.5, 260); g.stroke();
  }
});

/** a tube swept along points with a radius per point (smooth, tapered) */
export const taperTube = (pts: THREE.Vector3[], radii: number[], radial = 10, closed = false, N = 24) => {
  const curve = new THREE.CatmullRomCurve3(pts, closed);
  const frames = curve.computeFrenetFrames(N, closed);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPointAt(t), f = t * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f));
    const rad = radii[k] + (radii[k + 1] - radii[k]) * (f - k);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(a)));
      pos.push(p.x + n.x * rad, p.y + n.y * rad, p.z + n.z * rad); uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};

/** the main shell: a curved sheet from the sideburns round the jaw, narrowing into a bib over the chest */
const shell = (len: number, width: number, point: number) => {
  const U = 56, V = 22, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const u = i / U, v = j / V, a0 = -1.75 + 3.5 * u, side = smooth(0.75, 1.65, Math.abs(a0));
    const top = -0.03 + 0.8 * side * side;                                       // low at the front (mouth), up to the ears
    const front = 1 - smooth(0.2, 1.5, Math.abs(a0));
    const bottom = -0.06 - (len * (1 - point * (1 - Math.cos(a0 * 1.1)) ) - 0.06) * front * front + 0.06 * Math.sin(a0 * 11) * front; // scalloped, pointed
    const y = top + (Math.min(bottom, top - 0.12) - top) * v;
    const a = a0 * (1 - 0.22 * smooth(0, 0.6, -y) * width);                      // gather towards the front below the chin
    const bulge = 0.075 + 0.11 * smooth(0, 0.5, -y) * front + 0.02 * Math.sin(a0 * 15 + v * 2);  // thicker below the chin, strand ridges
    const r = 0.6 + bulge;
    let z = Math.cos(a) * r;
    if (y < 0.05) z = Math.max(z, 0.58 + 0.05 * front);                         // always in front of the chest
    pos.push(Math.sin(a) * r * (y < 0 ? 1.08 : 1), y, z + 0.04 * smooth(0, 0.6, -y));
    uv.push(u * 3, v);
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};

export const buildBeard = (style: BeardStyle, color: string) => {
  const grp = new THREE.Group();
  if (style === "pharaoh") { // the ceremonial false beard: a narrow plaited column under the chin, tied on with gold straps
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 48; i++) { const v = i / 48; prof.push(new THREE.Vector2(0.2 - 0.04 * v + 0.02 * Math.abs(Math.sin(v * Math.PI * 8)), -v * 0.62)); }
    prof.unshift(new THREE.Vector2(0, 0)); prof.push(new THREE.Vector2(0, -0.62));
    const col = new THREE.LatheGeometry(prof, 24);
    const bt = ctex("pbeard" + color, 64, 256, (g) => { // plaited bands: the beard colour and gold
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#e3b24a" : color; g.fillRect(0, i * 32, 64, 32); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, i * 32, 64, 2); }
      const r = rnd(43); for (let i = 0; i < 200; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)"; g.fillRect(r() * 64, r() * 256, 1, 3); }
    });
    const bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.45, metalness: 0.15 });
    const m = new THREE.Mesh(col, bm); m.position.set(0, 0.04, 0.58); m.rotation.x = -0.16; m.scale.set(1.0, 1, 0.8); m.castShadow = true; grp.add(m);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), bm); tip.position.set(0, -0.56, 0.68); tip.scale.set(1.0, 0.55, 0.85); grp.add(tip);
    const au = new THREE.MeshStandardMaterial({ color: "#e3b24a", roughness: 0.32, metalness: 0.35 });
    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(taperTube([new THREE.Vector3(sx * 0.1, 0.02, 0.6), new THREE.Vector3(sx * 0.42, 0.06, 0.45), new THREE.Vector3(sx * 0.6, 0.3, 0.12)], [0.024, 0.024, 0.02], 8), au);
      grp.add(strap);
    }
    return grp;
  }
  const t = beardTex(color); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.78, side: THREE.DoubleSide });
  const lockMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, color: "#ffffff" });
  const darkMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, color: "#c8c0b8" });
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], sc: [number, number, number] = [1, 1, 1]) => {
    const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.scale.set(...sc); o.castShadow = true; grp.add(o); return o;
  };
  const len = style === "long" ? 1.5 : style === "braided" ? 0.62 : 0.9;
  const point = style === "long" ? 0.35 : 0.15;
  put(shell(len, 1, point), mat);

  // loose locks lying over the bib: tapered, slightly curling at the tips
  const nL = style === "long" ? 9 : 7, r = rnd(41);
  for (let i = 0; i < nL; i++) {
    const u = (i / (nL - 1) - 0.5) * 2, fall = len * (0.75 + 0.25 * (1 - Math.abs(u))) * (1 - 0.25 * point * Math.abs(u));
    const x0 = u * 0.55, x1 = u * 0.42 * (1 - point);
    const pts = [new THREE.Vector3(x0, -0.02, 0.74), new THREE.Vector3(x0 * 0.95, -fall * 0.45, 0.8), new THREE.Vector3(x1, -fall * 0.85, 0.78), new THREE.Vector3(x1 + (r() - 0.5) * 0.1, -fall, 0.7)];
    put(taperTube(pts, [0.07, 0.1, 0.075, 0.02], 10), i % 2 ? lockMat : darkMat);
  }
  // moustache: two smooth halves from under the nose sweeping out and down past the mouth corners
  for (const sx of [-1, 1]) {
    const pts = [new THREE.Vector3(sx * 0.02, 0.4, 0.63), new THREE.Vector3(sx * 0.17, 0.39, 0.62), new THREE.Vector3(sx * 0.33, 0.31, 0.55), new THREE.Vector3(sx * 0.44, 0.17, 0.44), new THREE.Vector3(sx * 0.47, 0.06, 0.4)];
    put(taperTube(pts, [0.08, 0.1, 0.09, 0.055, 0.02], 12), lockMat);
  }
  if (style === "braided") { // two smooth plaits with iron rings
    const ring = new THREE.MeshStandardMaterial({ color: "#8a8d91", roughness: 0.3, metalness: 0.75 });
    const seg = new THREE.SphereGeometry(0.1, 16, 12);
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 6; i++) put(seg, lockMat, [sx * (0.19 + (i % 2 ? 0.015 : -0.015)), -0.56 - i * 0.13, 0.66], [0, 0, i % 2 ? 0.55 : -0.55], [0.95 - i * 0.05, 1.35, 0.85]);
      put(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 16), ring, [sx * 0.19, -1.36, 0.66]);
      put(taperTube([new THREE.Vector3(sx * 0.19, -1.38, 0.66), new THREE.Vector3(sx * 0.2, -1.48, 0.67), new THREE.Vector3(sx * 0.22, -1.58, 0.66)], [0.07, 0.05, 0.01], 8), lockMat);
    }
  }
  return grp;
};
