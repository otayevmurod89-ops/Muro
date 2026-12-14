// Hair and hats: separate faceted low-poly meshes sitting on the head (head: radius 0.6, height 1.2, origin at the chin).
import * as THREE from "three";

export type HairStyle = "sidePart" | "bob" | "long" | "ponytail" | "tufts" | "bun" | "curly" | "spikyTop" | "bald" | "beanie" | "rainHat" | "helmet" | "laurel" | "viking" | "vikingChief" | "paperHat" | "braids";

// cached canvas textures for metal, horn, paper and hair strands
const tcache = new Map<string, THREE.Texture>();
const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  let t = tcache.get(key);
  if (!t) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tcache.set(key, t);
  }
  return t;
};
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const metalTex = (base: string) => ctex("metal" + base, 256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256); const r = rnd(11);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.07)"; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 30 - 15, y + r() * 8); g.stroke(); } // scratches
  for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(60,35,20,0.13)"; g.beginPath(); g.arc(r() * 256, r() * 256, 4 + r() * 12, 0, Math.PI * 2); g.fill(); } // dull patches
});
const hornTex = () => ctex("horn", 64, 256, (g) => {
  const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "#efe4c8"); gr.addColorStop(0.7, "#d9c69c"); gr.addColorStop(1, "#5a4630");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  for (let y = 4; y < 256; y += 9) { g.fillStyle = "rgba(90,60,30,0.18)"; g.fillRect(0, y, 64, 2); } // growth rings
});
const paperHatTex = () => ctex("paperhat", 256, 128, (g) => {
  g.fillStyle = "#f7f5f0"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#e8708a"; g.fillRect(0, 24, 256, 16); g.fillStyle = "#7fd1c0"; g.fillRect(0, 44, 256, 6);
  const r = rnd(5); for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(0,0,0,0.04)"; g.fillRect(r() * 256, r() * 128, 2, 1); }
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 0, 256, 4);
});
const strandTex = (base: string) => ctex("strand" + base, 128, 128, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 128, 128); const r = rnd(3);
  for (let i = 0; i < 160; i++) { g.strokeStyle = r() < 0.5 ? "rgba(0,0,0,0.13)" : "rgba(255,255,255,0.1)"; g.lineWidth = 1 + r(); const x = r() * 128; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + r() * 6 - 3, 128); g.stroke(); }
});
export { strandTex, ctex, rnd };

const cap = (r: number, h: number, seg = 9) => {
  // faceted dome covering the top of the head
  const g = new THREE.SphereGeometry(r, seg, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, h / r, 1);
  return g;
};
const add = (grp: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], rot: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p); m.rotation.set(...rot); m.scale.set(...s);
  m.castShadow = true;
  grp.add(m);
  return m;
};

export const buildHair = (style: HairStyle, color: string) => {
  const grp = new THREE.Group();
  if (style === "bald") return grp;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true });
  const R = 0.66;
  const spike = new THREE.ConeGeometry(0.16, 0.42, 4);
  const box = new THREE.BoxGeometry(1, 1, 1);
  switch (style) {
    case "sidePart": { // H01: smooth swept cap sitting low on the forehead, lower on one side, short pointed sideburns
      const smooth = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
      // hairline: high over the forehead (tilted back), lower at the back; tilted sideways so one side sits lower
      const dome = new THREE.SphereGeometry(0.71, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
      add(grp, dome, smooth, [0, 0.8, -0.05], [-0.3, 0, -0.14], [1, 0.86, 1.03]);
      add(grp, new THREE.SphereGeometry(0.3, 10, 6), smooth, [0.22, 1.0, 0.34], [0, 0, -0.3], [1.25, 0.5, 1]); // the swept fringe bulge
      for (const sx of [-1, 1]) add(grp, spike, smooth, [sx * 0.59, 0.72, 0.1], [Math.PI, 0, 0], [0.3, 0.6, 0.8]);
      break;
    }
    case "bob": // H02: shoulder-length straight bob with a straight fringe
      add(grp, cap(R, 0.4), mat, [0, 0.9, 0]);
      add(grp, box, mat, [0, 0.42, -0.34], [0, 0, 0], [1.34, 1.05, 0.66]);
      for (const sx of [-1, 1]) add(grp, box, mat, [sx * 0.6, 0.45, 0], [0, 0, 0], [0.16, 1.0, 0.9]);
      add(grp, box, mat, [0, 0.98, 0.52], [0, 0, 0], [1.1, 0.2, 0.16]);
      break;
    case "long": // H03: long layered hair, one thick lock in front of the shoulder
      add(grp, cap(R + 0.04, 0.48), mat, [0, 0.9, 0]);
      add(grp, box, mat, [0, 0.1, -0.4], [0.08, 0, 0], [1.4, 1.9, 0.6]);
      add(grp, box, mat, [0.62, 0.0, 0.2], [0, 0, 0.08], [0.34, 1.8, 0.4]);
      add(grp, box, mat, [-0.62, 0.45, 0.05], [0, 0, 0], [0.18, 1.0, 0.8]);
      add(grp, spike, mat, [0.2, 0.98, 0.5], [1.75, 0, 0.9], [1.1, 1.1, 0.6]);
      break;
    case "ponytail": // H04
      add(grp, cap(R + 0.02, 0.46), mat, [0, 0.9, 0]);
      add(grp, box, mat, [0, 0.65, -0.3], [0, 0, 0], [1.3, 0.6, 0.7]);
      add(grp, box, mat, [0.5, -0.1, -0.2], [0, 0, 0.12], [0.36, 1.7, 0.36]);
      break;
    case "tufts": // H05
      add(grp, cap(R, 0.36), mat, [0, 0.92, 0]);
      for (let i = 0; i < 6; i++) add(grp, spike, mat, [Math.cos(i * 1.05) * 0.36, 1.2, Math.sin(i * 1.05) * 0.36], [Math.sin(i) * 0.5, 0, Math.cos(i * 2) * 0.5], [0.8, 0.7, 0.8]);
      break;
    case "bun": // H06
      add(grp, cap(R, 0.4), mat, [0, 0.9, 0]);
      add(grp, new THREE.IcosahedronGeometry(0.26, 0), mat, [0, 1.42, -0.1]);
      break;
    case "curly": // H07
      for (let i = 0; i < 9; i++) add(grp, new THREE.IcosahedronGeometry(0.3, 0), mat, [Math.cos(i * 0.7) * 0.42 * (i < 8 ? 1 : 0), 0.95 + (i % 3) * 0.13, Math.sin(i * 0.7) * 0.42 * (i < 8 ? 1 : 0) - 0.05]);
      break;
    case "spikyTop": // H08
      add(grp, cap(R, 0.3), mat, [0, 0.92, 0]);
      for (let i = 0; i < 7; i++) add(grp, spike, mat, [Math.cos(i * 0.9) * 0.3, 1.32, Math.sin(i * 0.9) * 0.3], [0, i, 0], [0.9, 1.3, 0.9]);
      break;
    case "rainHat": // a domed hat with a wide brim, lower at the back
      mat.flatShading = false;
      add(grp, cap(R + 0.04, 0.6, 20), mat, [0, 0.8, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.42, R + 0.5, 0.09, 24), mat, [0, 0.82, -0.06], [-0.12, 0, 0]);
      break;
    case "helmet": { // Roman soldier's helmet: metal dome (color), neck guard, cheek guards, red crest front to back
      const metal = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.55 });
      const crest = new THREE.MeshStandardMaterial({ color: "#b3262e", roughness: 0.8, flatShading: true });
      add(grp, cap(R + 0.05, 0.66, 20), metal, [0, 0.78, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.1, R + 0.1, 0.12, 20), metal, [0, 0.8, 0]);
      add(grp, box, metal, [0, 0.62, -0.58], [0.35, 0, 0], [1.25, 0.34, 0.12]); // neck guard
      for (const sx of [-1, 1]) add(grp, box, metal, [sx * 0.66, 0.5, 0.18], [0, 0, 0], [0.08, 0.6, 0.42]); // cheek guards
      add(grp, box, crest, [0, 1.62, -0.02], [0, 0, 0], [0.16, 0.42, 1.3]); // crest
      for (let i = -2; i <= 2; i++) add(grp, box, crest, [0, 1.84, i * 0.24], [0, 0, 0], [0.14, 0.12, 0.2]);
      break;
    }
    case "laurel": { // short hair (color) with a green laurel wreath
      const leaf = new THREE.MeshStandardMaterial({ color: "#5f8f35", roughness: 0.7, flatShading: true });
      add(grp, cap(R, 0.36), mat, [0, 0.92, 0]);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        if (Math.cos(a) > 0.95) continue; // a gap at the front
        add(grp, new THREE.IcosahedronGeometry(0.18, 0), leaf, [Math.sin(a) * 0.7, 1.02 + (i % 2) * 0.05, Math.cos(a) * 0.69], [0, a, 0.5], [0.7, 0.45, 1.5]);
      }
      break;
    }
    case "viking":
    case "vikingChief": { // iron Viking helmet with cross bands, rivets, nose guard and curved horns; `color` = the hair under it
      const chief = style === "vikingChief";
      add(grp, cap(R, 0.3), mat, [0, 0.9, 0]);
      add(grp, box, mat, [0, 0.42, -0.42], [0.06, 0, 0], [1.3, 1.15, 0.5]); // long hair down the back
      for (const sx of [-1, 1]) add(grp, box, mat, [sx * 0.6, 0.5, -0.12], [0, 0, 0], [0.16, 0.8, 0.55]); // over the ears
      const iron = new THREE.MeshStandardMaterial({ map: metalTex(chief ? "#8a8d91" : "#7d8086"), roughness: 0.42, metalness: 0.6 });
      const band = new THREE.MeshStandardMaterial({ color: chief ? "#c9a23a" : "#5d6066", roughness: 0.35, metalness: 0.75 });
      add(grp, cap(R + 0.06, 0.7, 24), iron, [0, 0.82, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.09, R + 0.1, 0.17, 24), band, [0, 0.86, 0]); // brow band
      for (const rot of [0, Math.PI / 2]) { // two bands crossing over the dome
        const t = new THREE.TorusGeometry(R + 0.075, 0.04, 6, 24, Math.PI); t.scale(1, 0.7 / (R + 0.06), 1);
        add(grp, t, band, [0, 0.82, 0], [0, rot, 0]);
      }
      const rivet = new THREE.SphereGeometry(0.04, 6, 4);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; add(grp, rivet, band, [Math.sin(a) * (R + 0.105), 0.86, Math.cos(a) * (R + 0.105)]); }
      add(grp, new THREE.SphereGeometry(0.09, 10, 6), band, [0, 1.52, 0]); // top knob
      add(grp, box, band, [0, 0.7, 0.68], [-0.08, 0, 0], [0.11, 0.36, 0.07]); // nose guard
      const horn = new THREE.MeshStandardMaterial({ map: hornTex(), roughness: 0.55 });
      const k = chief ? 1.3 : 1;
      for (const sx of [-1, 1]) { // a horn: tapering segments along a curve, out and up
        const N = 7;
        for (let i = 0; i < N; i++) {
          const u0 = i / N, u1 = (i + 1) / N;
          const pt = (u: number) => new THREE.Vector3(sx * (0.7 + 0.55 * k * Math.sin(u * 1.3)), 1.0 + 0.62 * k * u * u + 0.12 * u, 0.06 - 0.12 * u);
          const p0 = pt(u0), p1 = pt(u1), len = p0.distanceTo(p1);
          const g = new THREE.CylinderGeometry(0.15 * k * (1 - u1 * 0.85), 0.15 * k * (1 - u0 * 0.85), len * 1.08, 10, 1);
          g.translate(0, len / 2, 0);
          const m = new THREE.Mesh(g, horn); m.castShadow = true;
          m.position.copy(p0);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
          m.userData.v = u0; grp.add(m);
        }
        add(grp, new THREE.CylinderGeometry(0.17 * k, 0.17 * k, 0.1, 10), band, [sx * 0.69, 1.0, 0.06], [0, 0, sx * 1.2]); // horn collar
      }
      if (chief) { // white fur rim around the helmet band
        const ft = strandTex("#ece5d6"); ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
        const fur = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.95 });
        const rim = new THREE.TorusGeometry(0.76, 0.13, 10, 40, Math.PI * 1.6); rim.rotateX(Math.PI / 2); rim.rotateY(Math.PI / 2 + Math.PI * 0.2);
        add(grp, rim, fur, [0, 0.72, 0], [0, 0, 0], [1, 0.8, 1]);
      }
      break;
    }
    case "paperHat": { // short hair (color) under a white paper soda-fountain cap with a pink stripe
      const smooth = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
      const dome = new THREE.SphereGeometry(0.7, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
      add(grp, dome, smooth, [0, 0.82, -0.04], [-0.25, 0, 0], [1, 0.8, 1.03]);
      for (const sx of [-1, 1]) add(grp, spike, smooth, [sx * 0.59, 0.72, 0.1], [Math.PI, 0, 0], [0.3, 0.6, 0.8]);
      const paper = new THREE.MeshStandardMaterial({ map: paperHatTex(), roughness: 0.9 });
      const sh = new THREE.Shape(); // side profile of the boat-shaped cap (z, y)
      sh.moveTo(-0.78, 0); sh.lineTo(0.78, 0); sh.quadraticCurveTo(0.62, 0.22, 0.42, 0.34); sh.quadraticCurveTo(0, 0.42, -0.42, 0.34); sh.quadraticCurveTo(-0.62, 0.22, -0.78, 0);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
      g.translate(0, 0, -0.25); g.rotateY(Math.PI / 2);
      // remap uv so the stripe painted along v runs round the cap
      const pos = g.getAttribute("position"), uv = g.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getZ(i) + 0.8) / 1.6, 0.15 + pos.getY(i) / 0.5);
      add(grp, g, paper, [0, 1.02, -0.04], [-0.14, 0, 0.1], [1.5, 1.0, 1.05]);
      break;
    }
    case "braids": { // centre-parted hair with two thick braids over the shoulders, tied with leather bands
      const smooth = new THREE.MeshStandardMaterial({ map: strandTex(color), roughness: 0.75 });
      add(grp, cap(R + 0.03, 0.44, 18), smooth, [0, 0.9, 0]);
      add(grp, box, smooth, [0, 0.55, -0.36], [0, 0, 0], [1.3, 0.8, 0.6]);
      const tie = new THREE.MeshStandardMaterial({ color: "#6a3f22", roughness: 0.8 });
      for (const sx of [-1, 1]) {
        add(grp, box, smooth, [sx * 0.6, 0.62, 0.05], [0, 0, 0], [0.16, 0.7, 0.8]);
        for (let i = 0; i < 6; i++) add(grp, new THREE.SphereGeometry(0.17 - i * 0.008, 8, 6), smooth, [sx * (0.64 + (i % 2) * 0.03), 0.3 - i * 0.22, 0.64], [0, 0, (i % 2 ? 0.5 : -0.5)], [1, 1.25, 0.9]);
        add(grp, new THREE.CylinderGeometry(0.1, 0.1, 0.1, 8), tie, [sx * 0.65, -1.05, 0.64]);
        add(grp, spike, smooth, [sx * 0.65, -1.25, 0.64], [Math.PI, 0, 0], [0.8, 0.6, 0.8]);
      }
      break;
    }
    case "beanie": // H11
      mat.flatShading = false;
      add(grp, cap(R + 0.03, 0.62, 20), mat, [0, 0.78, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.2, 20), mat, [0, 0.82, 0]);
      break;
  }
  return grp;
};
