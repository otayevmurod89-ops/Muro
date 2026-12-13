// SET — stone-age cave and valley.
//   "view": "inside"   a round rock chamber around the origin: rough rock walls, a low ceiling with stalactites, a bright
//                      cave mouth behind the actors (-Z) looking out onto the valley, painted animals on the left wall,
//                      an optional campfire. Stand actors near the origin, camera on +Z (z up to about 14).
//   "view": "outside"  a grassy valley: a cliff along z = cliffZ with a dark cave mouth, a hill slope, boulders, boxy
//                      trees, thorn bushes, mud patches, far mountains. The open ground is around the origin.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeRng } from "../tex/pocRng";
import { noiseCanvas, scatterStrokes } from "../tex/textures";
import { groundRelief, rubbleMaterial } from "../tex/relief";
import { vfx, type Vfx } from "../vfx";

export type CaveParams = {
  view: "inside" | "outside";
  rock: { light: string; dark: string };
  floor: { light: string; dark: string };
  grass: { light: string; dark: string };
  /** inside: chamber radius and height; mouth width (studs) */
  radius: number; height: number; mouth: number;
  paintings: boolean;
  /** campfire [x, z] or null */
  fire: [number, number] | null;
  /** outside */
  cliffZ: number; mouthX: number;
  hill: { x: number; z: number; width: number; length: number; height: number } | null;
  trees: [number, number][]; boulders: [number, number, number][]; thorns: [number, number, number, number][];
  mud: [number, number, number][];
  mountains: boolean;
};
export const CAVE_DEFAULTS: CaveParams = {
  view: "inside",
  rock: { light: "#8a7b6a", dark: "#3e342c" },
  floor: { light: "#7a6a58", dark: "#3a3028" },
  grass: { light: "#9aa85a", dark: "#5a6a30" },
  radius: 22, height: 17, mouth: 16,
  paintings: true,
  fire: null,
  cliffZ: -34, mouthX: -10,
  hill: { x: 34, z: -6, width: 24, length: 60, height: 16 },
  trees: [[-30, -18], [-22, 6], [20, -24], [-40, 0], [44, -26]],
  boulders: [[-14, -8, 2.2], [12, 4, 1.6], [6, -16, 2.8], [-24, -26, 3.4], [26, 10, 2]],
  thorns: [],
  mud: [],
  mountains: true,
};

const shade = (m: THREE.Mesh) => { m.castShadow = true; m.receiveShadow = true; return m; };

/** a lumpy boulder: a low-poly sphere with jittered vertices (seeded) */
const boulder = (r: number, material: THREE.Material, seed: number) => {
  const geo = new THREE.IcosahedronGeometry(r, 1), pos = geo.getAttribute("position"), R = rng(seed);
  const jit = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    if (!jit.has(k)) jit.set(k, 0.78 + R() * 0.4);
    const s = jit.get(k)!;
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s * 0.8, pos.getZ(i) * s);
  }
  geo.computeVertexNormals();
  return shade(new THREE.Mesh(geo, material));
};

/** red-ochre animals and hand prints on a transparent canvas, for the cave wall */
const paintingTexture = () => {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const g = c.getContext("2d")!, R = makeRng(4);
  g.fillStyle = "rgba(150,54,30,0.85)"; g.strokeStyle = "rgba(150,54,30,0.85)"; g.lineWidth = 9; g.lineCap = "round";
  const beast = (x: number, y: number, s: number, tusk: boolean) => {
    g.beginPath(); g.ellipse(x, y, 70 * s, 42 * s, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x + 70 * s, y - 18 * s, 28 * s, 26 * s, 0, 0, Math.PI * 2); g.fill();
    for (const lx of [-45, -20, 25, 50]) { g.beginPath(); g.moveTo(x + lx * s, y + 30 * s); g.lineTo(x + lx * s, y + 80 * s); g.stroke(); }
    g.beginPath(); g.moveTo(x + 92 * s, y - 10 * s); g.quadraticCurveTo(x + 112 * s, y + 40 * s, x + 96 * s, y + 70 * s); g.stroke();
    if (tusk) { g.strokeStyle = "rgba(230,220,190,0.8)"; g.beginPath(); g.moveTo(x + 84 * s, y + 4 * s); g.quadraticCurveTo(x + 130 * s, y + 10 * s, x + 128 * s, y - 30 * s); g.stroke(); g.strokeStyle = "rgba(150,54,30,0.85)"; }
  };
  beast(260, 250, 1.4, true); beast(640, 210, 0.9, true); beast(800, 330, 0.7, false);
  const stick = (x: number, y: number) => {
    g.beginPath(); g.arc(x, y - 52, 11, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x, y); g.lineTo(x - 14, y + 34); g.moveTo(x, y); g.lineTo(x + 14, y + 34);
    g.moveTo(x - 22, y - 26); g.lineTo(x + 22, y - 26); g.stroke();
    g.beginPath(); g.moveTo(x + 22, y - 26); g.lineTo(x + 40, y - 70); g.stroke(); // spear
  };
  stick(470, 420); stick(530, 430); stick(110, 420);
  g.fillStyle = "rgba(180,70,40,0.6)";
  for (let i = 0; i < 5; i++) { const x = 880 + R() * 110, y = 60 + R() * 160; g.beginPath(); g.ellipse(x, y, 18, 24, 0, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const groundMat = (light: string, dark: string, seed: number, straw?: string) => {
  const c = noiseCanvas({ size: 1024, seed, dark, light, baseCells: 24, octaves: 5, contrast: 1.4, grain: 0.35 });
  if (straw) scatterStrokes(c, makeRng(seed + 3), 1400, straw, [20, 70], [1, 2.2], [0.3, 0.7]);
  return groundRelief(c, seed + 9, { repeat: [40, 40], strength: 2.0, roughness: 0.95, cells: 64 });
};

const tree = (scene: THREE.Scene, x: number, z: number, seed: number) => {
  const R = rng(seed), h = 7 + R() * 5;
  const trunk = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, h, 8), new THREE.MeshStandardMaterial({ color: "#5a3c24", roughness: 0.9 })));
  trunk.position.set(x, h / 2, z);
  scene.add(trunk);
  const leaf = new THREE.MeshStandardMaterial({ color: R() < 0.5 ? "#4f6e2a" : "#5f7d30", roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const s = 5.5 - i * 1.4, b = shade(new THREE.Mesh(new THREE.BoxGeometry(s, 2.2, s), leaf));
    b.position.set(x + (R() - 0.5), h - 0.5 + i * 1.9, z + (R() - 0.5));
    b.rotation.y = R() * Math.PI;
    scene.add(b);
  }
};

/** a thorn bush: a dark green mound bristling with pale spikes */
const thornBush = (scene: THREE.Scene, x: number, z: number, w: number, d: number, seed: number) => {
  const R = rng(seed), bush = new THREE.MeshStandardMaterial({ color: "#3e4a22", roughness: 0.95 }), spike = new THREE.MeshStandardMaterial({ color: "#c8b88a", roughness: 0.8 });
  const n = Math.max(3, Math.round((w * d) / 3));
  for (let i = 0; i < n; i++) {
    const bx = x + (R() - 0.5) * w, bz = z + (R() - 0.5) * d, r = 0.6 + R() * 0.5;
    const m = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), bush));
    m.position.set(bx, r * 0.6, bz); scene.add(m);
    for (let k = 0; k < 4; k++) {
      const s = shade(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.6, 4), spike));
      const a = R() * Math.PI * 2, e = R() * 1.2;
      s.position.set(bx + Math.cos(a) * r * 0.8, r * 0.6 + Math.sin(e) * r * 0.7, bz + Math.sin(a) * r * 0.8);
      s.rotation.set(Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9);
      scene.add(s);
    }
  }
};

export const buildCave = (scene: THREE.Scene, p: CaveParams, seed: number): Vfx[] => {
  const fx: Vfx[] = [];
  const rockMat = rubbleMaterial({ seed: 17, light: p.rock.light, dark: p.rock.dark, mortar: "#1a1410", repeat: [8, 3], strength: 7, variation: 1.4, grain: 0.5, cells: 9, aspect: 1.6 }).material;
  const lumpMat = new THREE.MeshStandardMaterial({ color: p.rock.dark, roughness: 0.95 });
  const R = rng(seed + 5);

  if (p.view === "inside") {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundMat(p.floor.light, p.floor.dark, 23, "#8a7454"));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    // walls: an open cylinder with a gap at the back (-Z) for the mouth. theta 0 points to +Z.
    const gap = Math.min(Math.PI * 0.9, (p.mouth / p.radius));
    const wallGeo = new THREE.CylinderGeometry(p.radius, p.radius * 1.08, p.height, 48, 6, true, Math.PI + gap / 2, Math.PI * 2 - gap);
    const wp = wallGeo.getAttribute("position");
    for (let i = 0; i < wp.count; i++) {   // bulge the wall in and out so it reads as rock, not a drum
      const x = wp.getX(i), y = wp.getY(i), z = wp.getZ(i), a = Math.atan2(x, z);
      const k = 1 - 0.07 * Math.sin(a * 5 + y * 0.4) - 0.05 * Math.sin(a * 11 + 1.3) * Math.cos(y * 0.7);
      wp.setXYZ(i, x * k, y, z * k);
    }
    wallGeo.computeVertexNormals();
    const walls = new THREE.Mesh(wallGeo, rockMat);
    (walls.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    walls.position.y = p.height / 2; walls.receiveShadow = true; walls.castShadow = true;
    scene.add(walls);
    // ceiling, and the rock above the mouth (the mouth is an arch about 11 studs high)
    const ceil = new THREE.Mesh(new THREE.CircleGeometry(p.radius * 1.12, 40), rockMat);
    ceil.rotation.x = Math.PI / 2; ceil.position.y = p.height; ceil.castShadow = true; scene.add(ceil);
    const mouthTop = 11;
    const lintel = shade(new THREE.Mesh(new THREE.BoxGeometry(p.mouth + 6, p.height - mouthTop, 5), rockMat));
    lintel.position.set(0, mouthTop + (p.height - mouthTop) / 2, -p.radius + 1);
    scene.add(lintel);
    for (const s of [-1, 1]) {
      const cheek = boulder(4.2, lumpMat, seed + s * 7);
      cheek.position.set(s * (p.mouth / 2 + 0.5), 4, -p.radius + 1.5);
      cheek.scale.set(0.8, 2.2, 0.9);
      scene.add(cheek);
    }
    // outside, seen through the mouth: grassy ground, far hills
    const out = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), groundMat(p.grass.light, p.grass.dark, 31));
    out.rotation.x = -Math.PI / 2; out.position.set(0, 0.03, -p.radius - 150); out.receiveShadow = true; scene.add(out);
    const hillMat = new THREE.MeshStandardMaterial({ color: "#7d8a5a", roughness: 1 });
    for (let i = 0; i < 6; i++) {
      const h = shade(new THREE.Mesh(new THREE.SphereGeometry(30 + R() * 30, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), hillMat));
      h.position.set((i - 2.5) * 60 + R() * 20, 0, -p.radius - 140 - R() * 60); h.scale.y = 0.45; scene.add(h);
    }
    // stalactites and floor rocks
    for (let i = 0; i < 26; i++) {
      const a = R() * Math.PI * 2, r = 4 + R() * (p.radius - 6), len = 1.2 + R() * 3;
      const st = shade(new THREE.Mesh(new THREE.ConeGeometry(0.4 + R() * 0.5, len, 5), lumpMat));
      st.rotation.x = Math.PI; st.position.set(Math.sin(a) * r, p.height - len / 2, Math.cos(a) * r);
      scene.add(st);
    }
    for (let i = 0; i < 12; i++) {
      const a = R() * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > Math.PI - gap / 2 - 0.1) continue; // keep the mouth clear
      const b = boulder(1 + R() * 1.8, lumpMat, seed + 40 + i);
      const r = p.radius - 2.5 - R() * 2;
      b.position.set(Math.sin(a) * r, 0.5, Math.cos(a) * r);
      scene.add(b);
    }
    if (p.paintings) {
      const paint = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshStandardMaterial({ map: paintingTexture(), transparent: true, roughness: 0.95, depthWrite: false }));
      const a = -Math.PI * 0.62; // on the left wall, seen from a camera on +Z
      const r = p.radius * 0.9;
      paint.position.set(Math.sin(a) * r, 7.5, Math.cos(a) * r);
      paint.lookAt(0, 7.5, 0);
      scene.add(paint);
    }
  } else {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundMat(p.grass.light, p.grass.dark, 29, "#b8b070"));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    // the cliff with the cave mouth
    // natural rock: big irregular blocks in long, uneven strata (not masonry)
    const cliffMat = rubbleMaterial({ seed: 19, light: p.rock.light, dark: p.rock.dark, mortar: "#2a221c", repeat: [2.5, 0.8], strength: 9, variation: 1.8, grain: 0.6,
      courses: { rows: 9, width: [10, 30], rowVar: 0.9, joint: 0.08, round: 0.35, wobble: 0.8 } }).material;
    const cliff = shade(new THREE.Mesh(new THREE.BoxGeometry(260, 34, 18), cliffMat));
    cliff.position.set(0, 17, p.cliffZ - 9); scene.add(cliff);
    const cap = shade(new THREE.Mesh(new THREE.BoxGeometry(262, 2, 20), new THREE.MeshStandardMaterial({ color: "#5f6e34", roughness: 1 })));
    cap.position.set(0, 34.5, p.cliffZ - 9); scene.add(cap);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(7, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: "#0c0806" }));
    mouth.position.set(p.mouthX, 5, p.cliffZ + 0.05); mouth.scale.set(1, 1.5, 1); scene.add(mouth);
    const mouthBase = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), new THREE.MeshBasicMaterial({ color: "#0c0806" }));
    mouthBase.position.set(p.mouthX, 2.5, p.cliffZ + 0.05); scene.add(mouthBase);
    for (let i = 0; i < 9; i++) {  // fallen rocks at the cliff foot
      const b = boulder(1.5 + R() * 3, lumpMat, seed + 60 + i);
      const x = (R() - 0.5) * 140;
      if (Math.abs(x - p.mouthX) < 9) continue;
      b.position.set(x, 0.8, p.cliffZ + 1 + R() * 4); scene.add(b);
    }
    if (p.hill) {
      // a long grassy slope rising away from the camera side: something can slide down it toward -Z or +Z
      const h = p.hill, ang = Math.atan2(h.height, h.length);
      const slope = shade(new THREE.Mesh(new THREE.BoxGeometry(h.width, 2, Math.hypot(h.length, h.height)), groundMat(p.grass.light, p.grass.dark, 37, "#b8b070")));
      slope.rotation.x = ang; slope.position.set(h.x, h.height / 2 - 0.9, h.z);
      scene.add(slope);
      const back = shade(new THREE.Mesh(new THREE.BoxGeometry(h.width, h.height, 40), new THREE.MeshStandardMaterial({ color: p.grass.dark, roughness: 1 })));
      back.position.set(h.x, h.height / 2 - 0.05, h.z - h.length / 2 - 20); scene.add(back);
    }
    for (const [i, [x, z]] of p.trees.entries()) tree(scene, x, z, seed + 100 + i);
    for (const [i, [x, z, r]] of p.boulders.entries()) { const b = boulder(r, lumpMat, seed + 200 + i); b.position.set(x, r * 0.45, z); scene.add(b); }
    for (const [i, [x, z, w, d]] of p.thorns.entries()) thornBush(scene, x, z, w, d, seed + 300 + i);
    const mudMat = new THREE.MeshStandardMaterial({ color: "#3a2a1a", roughness: 0.35, metalness: 0 });
    for (const [x, z, r] of p.mud) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mudMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); m.receiveShadow = true; scene.add(m); }
    if (p.mountains) {
      const mm = new THREE.MeshStandardMaterial({ color: "#7d88a0", roughness: 1 });
      for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(40 + R() * 40, 60 + R() * 60, 6), mm); m.position.set((i - 3) * 90 + R() * 30, 30, -260 - R() * 80); scene.add(m); }
    }
  }
  if (p.fire) {
    const [x, z] = p.fire;
    const ring = new THREE.MeshStandardMaterial({ color: "#4a4038", roughness: 0.95 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, s = shade(new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), ring)); s.position.set(x + Math.cos(a) * 1.2, 0.3, z + Math.sin(a) * 1.2); scene.add(s); }
    const f = vfx.get("flame")({ pos: [x, 0.4, z], size: 1.6, light: 9 }, seed + 11);
    scene.add(f.object); fx.push(f);
  }
  return fx;
};
