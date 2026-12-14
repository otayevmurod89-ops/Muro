// Beards: a 3D bib hanging from the chin in front of the torso, sideburns up the cheeks and a drooping moustache.
// Head-local units (chin at y = 0, head radius 0.6, front +Z). The mouth is drawn at y ~0.18, so nothing covers
// the front of the face between y 0.06 and 0.26.
import * as THREE from "three";
import { strandTex } from "./hair";

export type BeardStyle = "full" | "braided" | "long";

const bib = (pts: [number, number][], depth: number) => {
  const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  const pos = g.getAttribute("position"), uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 1.6, pos.getY(i) * 1.6);
  return g;
};

export const buildBeard = (style: BeardStyle, color: string) => {
  const grp = new THREE.Group();
  const t = strandTex(color); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  const lump = new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], r: [number, number, number] = [0, 0, 0], sc: [number, number, number] = [1, 1, 1]) => {
    const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.scale.set(...sc); o.castShadow = true; grp.add(o); return o;
  };
  // jaw: a ring of fur clumps round the lower head, rising to sideburns at the sides
  const ico = new THREE.IcosahedronGeometry(0.17, 0);
  for (let i = 0; i <= 16; i++) {
    const a = -1.75 + (i / 16) * 3.5; // radians around the head, 0 = front
    const side = Math.min(1, Math.abs(a) / 1.2);
    const r = 0.62;
    for (let j = 0; j < 3; j++) {
      const y = -0.05 + j * 0.22 * side * side; // the front stays low (mouth), the sides climb to the ears
      if (y > 0.0 && Math.abs(a) < 0.85) continue;
      put(ico, lump, [Math.sin(a) * r, y, Math.cos(a) * r], [i, j, i * 0.7], [1, 1.1, 0.8]);
    }
  }
  const len = style === "long" ? 1.45 : style === "braided" ? 0.55 : 0.85;
  const w = style === "long" ? 0.5 : 0.58;
  put(bib([[-w, -0.02], [w, -0.02], [w * 0.92, -len * 0.45], [w * 0.5, -len * 0.88], [0, -len], [-w * 0.5, -len * 0.88], [-w * 0.92, -len * 0.45]], 0.22), mat, [0, 0, 0.36]);
  for (let i = 0; i < 7; i++) { // shaggy lower edge
    const u = i / 6 - 0.5, y = -len * (0.62 + 0.38 * (1 - Math.abs(u * 2) ** 1.6));
    put(ico, lump, [u * w * 1.5, y + 0.06, 0.55], [i, i * 2, 0], [0.8, 1.0, 0.6]);
  }
  // moustache drooping from under the nose past the mouth corners
  const mo = new THREE.BoxGeometry(0.34, 0.11, 0.1);
  for (const sx of [-1, 1]) {
    put(mo, mat, [sx * 0.19, 0.39, 0.6], [0, sx * 0.3, -sx * 0.22]);
    put(new THREE.BoxGeometry(0.1, 0.24, 0.1), mat, [sx * 0.37, 0.25, 0.49], [0, sx * 0.62, sx * 0.12]);
  }
  if (style === "braided") { // two plaits with iron rings
    const ring = new THREE.MeshStandardMaterial({ color: "#8a8d91", roughness: 0.35, metalness: 0.7 });
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 5; i++) put(new THREE.SphereGeometry(0.11 - i * 0.008, 8, 6), mat, [sx * 0.2, -0.5 - i * 0.17, 0.5], [0, 0, i % 2 ? 0.5 : -0.5], [1, 1.3, 0.9]);
      put(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 10), ring, [sx * 0.2, -1.27, 0.5]);
      put(new THREE.ConeGeometry(0.09, 0.2, 6), mat, [sx * 0.2, -1.41, 0.5], [Math.PI, 0, 0]);
    }
  }
  return grp;
};
