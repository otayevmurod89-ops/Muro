// The blocky avatar: six rigid parts, measured on the reference (reconstruction report B, section 1).
// Units are studs. Feet at y = 0, facing +Z. "L" = the left of the character = +X.
//   legs 1x2x1 (y 0..2), torso 2x2x1 (y 2..4), arms 1x2x1 hanging from the torso top corners,
//   head = rounded cylinder r 0.6, 1.2 tall, sitting on the torso with no neck. Box edges are hard (no bevel).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { CharacterDef } from "../../schema/cast";
import type { Pose } from "../anim/clips";
import { faceKey, type FaceOpts } from "./faces";
import { buildHair, ctex, gold, linenTex } from "./hair";
import { beardTex, buildBeard, taperTube } from "./beard";
import { armSide, headTexture, legSide, torsoFront, torsoSide } from "./outfits";
import { apron, bandana, bootTop, buildHand, coatTails, cuff, eyePatch, sailorCap, sash, shirtHem, tricorn, wrinkle } from "./garments";

const HEAD_PROFILE: [number, number][] = [[0, 0], [0.36, 0], [0.52, 0.06], [0.59, 0.18], [0.6, 0.3], [0.6, 0.92], [0.57, 1.06], [0.48, 1.16], [0.32, 1.2], [0, 1.2]];
let HEAD: THREE.BufferGeometry | null = null;
export const headGeometry = () => {
  if (HEAD) return HEAD;
  // phiStart = -PI puts u = 0.5 at the front (+Z); v is remapped to be linear in height
  HEAD = new THREE.LatheGeometry(HEAD_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 40, -Math.PI, Math.PI * 2);
  const pos = HEAD.getAttribute("position"), uv = HEAD.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) / 1.2);
  HEAD.computeVertexNormals();
  return HEAD;
};
// soft bodies: well-rounded boxes, shaped by vertex: the torso narrows to the waist and swells at the chest,
// limbs taper toward the wrist and the ankle (the print still covers each face; the rounding shades the edges)
const shaped = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => [number, number, number]) => {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const [x, y, z] = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, x, y, z); }
  return g;
};
// the upper arm and forearm (sleeve) without the hand: a separate hand with fingers hangs from the wrist
const ARM = shaped(new RoundedBoxGeometry(0.92, 1.6, 0.92, 6, 0.32), (x, y, z) => { const k = 1 - 0.08 * Math.max(0, -y); return [x * k, y, z * (k + 0.02 * Math.max(0, y))]; });
const LEG = shaped(new RoundedBoxGeometry(0.975, 2, 1, 6, 0.3), (x, y, z) => { const k = 1 - 0.06 * Math.max(0, -y - 0.2); return [x * k, y, z * k]; }); // calves narrow to the ankle
const TORSO = shaped(new RoundedBoxGeometry(2, 2, 1, 7, 0.36), (x, y, z) => {
  const waist = Math.max(0, Math.min(1, (0.25 - y) / 1.0));            // 0 at the chest, 1 at the waist
  const kx = 1 - 0.07 * Math.sin(waist * Math.PI * 0.9);                // nipped in above the hips
  const chest = z > 0 ? 1 + 0.07 * Math.max(0, Math.sin((y + 0.4) * 2.2)) : 1 + 0.03 * Math.max(0, Math.sin((y + 0.2) * 2.4)); // chest and shoulder blades
  const sl = Math.max(0, Math.abs(x) - 0.45) / 0.55;                    // sloping shoulders
  return [x * kx, y - 0.1 * sl * sl * Math.max(0, y - 0.5) * 2, z * chest];
});
const ROUGH = 0.85; // avatars are matte: no visible specular in the reference
/** fine surface relief: a cloth weave for clothes, soft pores and mottling for skin */
const reliefCache = new Map<string, THREE.Texture>();
const relief = (kind: "weave" | "skin") => {
  let t = reliefCache.get(kind);
  if (t) return t;
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!; g.fillStyle = "#808080"; g.fillRect(0, 0, S, S);
  let s = kind === "weave" ? 11 : 23; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  if (kind === "weave") {
    for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) { const on = ((x >> 1) + (y >> 1)) % 2; const v = 128 + (on ? 26 : -26) + (r() - 0.5) * 24; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); }
  } else {
    for (let i = 0; i < 1400; i++) { const v = 128 + (r() - 0.5) * 70; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.beginPath(); g.arc(r() * S, r() * S, 0.6 + r() * 1.6, 0, Math.PI * 2); g.fill(); }
  }
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(kind === "weave" ? 3 : 2, kind === "weave" ? 3 : 2);
  reliefCache.set(kind, t); return t;
};
const mat = (o: THREE.MeshStandardMaterialParameters, rel?: "weave" | "skin") => new THREE.MeshStandardMaterial({ roughness: ROUGH, metalness: 0, ...(rel ? { bumpMap: relief(rel), bumpScale: rel === "weave" ? 0.35 : 0.5 } : {}), ...o });
/** a cloth piece that moves: its rest vertices in the parent's space, and how they move */
type ClothPiece = { mesh: THREE.Mesh; base: Float32Array; inv: THREE.Matrix3; move: (p: THREE.Vector3, out: THREE.Vector3, t: number) => void };
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h / 100003; };
const d2r = Math.PI / 180;
const OUTER = 0.94, INNER = 0.47;
/** the broad collar seen from the front: rings of gold, inlay and beads (canvas centre = the neck, radius 1 = OUTER) */
const collarTex = (au: string, gem: string) => ctex("collar" + au + gem, 512, 512, (g) => {
  const C = 256, R = 256, ring = (r0: number, r1: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(C, C, r1 * R, 0, Math.PI * 2); g.arc(C, C, r0 * R, 0, Math.PI * 2, true); g.fill(); };
  const inner = INNER / OUTER;
  ring(inner, 1, au);
  ring(inner + 0.04, inner + 0.13, gem);
  ring(inner + 0.15, inner + 0.23, "#b8462e");
  ring(inner + 0.25, inner + 0.34, "#2a9a9a");
  ring(inner + 0.36, inner + 0.39, au);
  for (const [r, n, c] of [[inner + 0.085, 60, au], [inner + 0.295, 80, "#f2e2a0"]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.fillStyle = c; g.beginPath(); g.arc(C + Math.cos(a) * r * R, C + Math.sin(a) * r * R, 3.2, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 90; i++) { // teardrop pendants round the outer edge
    const a = (i / 90) * Math.PI * 2, r0 = (inner + 0.41) * R, r1 = 0.985 * R;
    g.fillStyle = i % 3 === 0 ? gem : au; g.beginPath(); g.ellipse(C + Math.cos(a) * (r0 + r1) / 2, C + Math.sin(a) * (r0 + r1) / 2, (r1 - r0) / 2, 4.2, a, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(60,30,0,0.45)"; g.lineWidth = 1; g.stroke();
  }
  g.strokeStyle = "rgba(60,30,0,0.5)"; g.lineWidth = 1.5;
  for (const r of [inner, inner + 0.04, inner + 0.13, inner + 0.15, inner + 0.23, inner + 0.25, inner + 0.34, 1]) { g.beginPath(); g.arc(C, C, r * R, 0, Math.PI * 2); g.stroke(); }
});
/** pleated linen: vertical folds, lit and shaded, with a hem line */
const pleatTex = (base: string) => ctex("pleat" + base, 512, 128, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 128);
  for (let x = 0; x < 512; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "rgba(255,255,255,0.14)"); gr.addColorStop(0.55, "rgba(0,0,0,0.0)"); gr.addColorStop(1, "rgba(60,40,20,0.2)"); g.fillStyle = gr; g.fillRect(x, 0, 16, 128); }
  g.fillStyle = "rgba(60,40,20,0.25)"; g.fillRect(0, 120, 512, 3);
});

export class Avatar {
  readonly root = new THREE.Group(); // place and yaw this
  private lean = new THREE.Group(); // torsoPitch + rootY
  private head = new THREE.Group();
  private shoulder: Record<"L" | "R", THREE.Group> = { L: new THREE.Group(), R: new THREE.Group() };
  private hip: Record<"L" | "R", THREE.Group> = { L: new THREE.Group(), R: new THREE.Group() };
  private headMat: THREE.MeshStandardMaterial;
  private expression = "";

  constructor(readonly def: CharacterDef, expression = "neutralTalk") {
    const { skin, outfit } = def;
    this.root.add(this.lean);
    this.root.scale.setScalar(def.scale ?? 1);
    const shadow = (m: THREE.Mesh) => { m.castShadow = true; m.receiveShadow = true; return m; };

    // torso material order: +x, -x, +y, -y, +z (front), -z
    const skinTorso = outfit.torso.kind === "bare" || outfit.torso.kind === "collar";
    const tr = skinTorso ? "skin" : "weave";
    const side = mat({ map: torsoSide(outfit.torso) }, tr), top = mat({ color: outfit.torso.color }, tr);
    // clothes crease: soft folds gathering toward the waist and under the arms (bare skin stays smooth)
    const tgeo = skinTorso ? TORSO : wrinkle(TORSO, 0.016, hash(def.skin + outfit.torso.color) * 9, (y) => 0.35 + 0.65 * Math.max(0, Math.min(1, (-0.1 - y) / 0.8)));
    const torso = shadow(new THREE.Mesh(tgeo, [side, side, top, top, mat({ map: torsoFront(outfit.torso) }, tr), side]));
    torso.position.y = 3;
    this.lean.add(torso);

    const armR = (outfit.sleeves?.color ?? outfit.torso.color) === skin ? "skin" : "weave", legR = outfit.legs.color === skin ? "skin" : "weave";
    const armM = mat({ map: armSide(outfit, skin) }, armR), armTop = mat({ color: outfit.sleeves?.color ?? outfit.torso.color }, armR), hand = mat({ color: skin }, "skin");
    const legM = mat({ map: legSide(outfit, skin) }, legR), legTop = mat({ color: outfit.legs.color }, legR), sole = mat({ color: outfit.legs.shoes ?? "#0c0a0e" });
    for (const s of ["L", "R"] as const) {
      const sx = s === "L" ? 1 : -1;
      // shoulder pivot at the top corner of the torso; the arm box hangs outside it
      this.shoulder[s].position.set(sx * 1, 4, 0);
      this.shoulder[s].rotation.order = "ZXY";
      const sleeveEnd = (outfit.sleeves?.length ?? 1) >= 0.99 && armR !== "skin" ? mat({ color: "#2a211c" }) : hand;
      const arm = shadow(new THREE.Mesh(ARM, [armM, armM, armTop, sleeveEnd, armM, armM]));
      arm.position.set(sx * 0.5, -0.8, 0);
      this.shoulder[s].add(arm);
      const hd = buildHand(hand, sx); hd.position.set(sx * 0.5, -1.52, 0); this.shoulder[s].add(hd);
      if (outfit.cuffs) { const cf = cuff(outfit.cuffs.color, outfit.cuffs.trim); cf.position.set(sx * 0.5, -1.42, 0); cf.scale.set(0.95, 1, 0.95); this.shoulder[s].add(cf); }
      if (outfit.boots) { const b = bootTop(outfit.boots); b.scale.set(0.9, 1, 0.92); this.hip[s].add(b); }
      this.lean.add(this.shoulder[s]);
      this.hip[s].position.set(sx * 0.5, 2, 0);
      const leg = shadow(new THREE.Mesh(LEG, [legM, legM, legTop, sole, legM, legM]));
      leg.position.y = -1;
      this.hip[s].add(leg);
      this.lean.add(this.hip[s]);
    }

    this.head.position.set(0, 3.96, 0);
    this.headMat = mat({ roughness: 0.7 });
    this.head.add(shadow(new THREE.Mesh(headGeometry(), this.headMat)));
    const hair = buildHair(def.hair.style, def.hair.color);
    this.head.add(hair);
    for (const m of hair.children) if (m instanceof THREE.Mesh && m.userData.cloth) {
      const c = m.userData.cloth as { top: number; len: number; dir: number[]; amp: number; trail: number; ph: number };
      const dir = new THREE.Vector3(...(c.dir as [number, number, number])).normalize(), side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
      if (side.lengthSq() < 0.1) side.set(1, 0, 0);
      const ph = c.ph + hash(def.skin + def.hair.color) * 6;
      this.addCloth(m, (p, out, t) => { // the free end swings and ripples; a wave runs down the cloth; walking adds a swing and a trail
        const w = Math.max(0, Math.min(1, (c.top - p.y) / c.len)) ** 1.5;
        const osc = 0.6 * Math.sin(t * 0.19 + ph + p.y * 2.4) + 0.4 * Math.sin(t * 0.31 + ph * 1.7 + p.y * 3.6) + this.walk * 1.4;
        const rip = 0.35 * Math.sin(t * 0.27 + ph + p.y * 5 + p.x * 3);
        out.copy(dir).multiplyScalar(w * c.amp * osc).addScaledVector(side, w * c.amp * rip);
        out.z -= c.trail * w * Math.min(0.35, this.speed * 1.6);
      });
    }
    if (def.beard) this.head.add(buildBeard(def.beard.style, def.beard.color));
    if (outfit.cape) { // a cape hanging from the shoulders behind the back, slightly flared
      const cape = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.3, 0.08), mat({ color: outfit.cape, roughness: 0.95 })));
      cape.position.set(0, 2.35, -0.6); cape.rotation.x = 0.06;
      this.lean.add(cape);
    }
    if (outfit.mantle) { // fluffy fur over the shoulders: a slab and a ring of tufts round the edge
      const ft = beardTex(outfit.mantle); ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
      const fm = mat({ map: ft, roughness: 0.95, side: THREE.DoubleSide });
      const ring: THREE.Vector3[] = []; // a soft rolled fur collar round the shoulders (rounded rectangle)
      for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.32 + 1.36 * (i / 20)), c = Math.cos(a), s = Math.sin(a); ring.push(new THREE.Vector3(Math.sign(s) * Math.abs(s) ** 0.4 * 0.86, 0.03 * Math.sin(a * 6), Math.sign(c) * Math.abs(c) ** 0.4 * 0.42)); }
      const roll = shadow(new THREE.Mesh(taperTube(ring, [0.12, 0.3, 0.33, 0.33, 0.3, 0.12], 16, false, 80), fm)); roll.scale.set(1, 0.8, 1); roll.position.y = 4.02; this.lean.add(roll);
      const top = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 32), fm)); top.scale.set(0.95, 1, 0.5); top.position.y = 4.08; this.lean.add(top); // fur over the shoulder tops
    }
    if (outfit.torso.kind === "collar") { // the broad collar: a raised front plate hanging from the neck and a ring over the shoulders
      const tex = collarTex(outfit.torso.collar, outfit.torso.gem);
      const cm = mat({ map: tex, roughness: 0.38, metalness: 0.45 });
      const sh = new THREE.Shape(); sh.absarc(0, 0, OUTER, Math.PI, Math.PI * 2, false); sh.absarc(0, 0, INNER, Math.PI * 2, Math.PI, true);
      const plate = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 48 });
      const pp = plate.getAttribute("position"), puv = plate.getAttribute("uv");
      for (let i = 0; i < puv.count; i++) puv.setXY(i, 0.5 + pp.getX(i) / (2 * OUTER), 0.5 + pp.getY(i) / (2 * OUTER));
      const front = shadow(new THREE.Mesh(plate, cm)); front.position.set(0, 4.0, 0.5); this.lean.add(front);
      const top = shadow(new THREE.Mesh(new THREE.RingGeometry(INNER, OUTER, 48, 1, Math.PI, Math.PI), cm));
      top.rotation.x = -Math.PI / 2; top.scale.set(1, 0.53, 1); top.position.set(0, 4.012, 0); this.lean.add(top);
      const back = shadow(new THREE.Mesh(new THREE.RingGeometry(INNER, OUTER, 48, 1, 0, Math.PI), cm));
      back.rotation.x = -Math.PI / 2; back.scale.set(1, 0.53, 1); back.position.set(0, 4.012, 0); this.lean.add(back);
    }
    if (outfit.legs.kilt) { // a pleated linen kilt flaring from the hips, a front panel and a belt
      const pt = pleatTex(outfit.legs.kilt); pt.wrapS = THREE.RepeatWrapping; pt.repeat.set(2, 1);
      const km = mat({ map: pt, roughness: 0.9, side: THREE.DoubleSide });
      const kg = new THREE.CylinderGeometry(1.1, 1.26, 1.15, 144, 6, true), kp = kg.getAttribute("position");
      for (let i = 0; i < kp.count; i++) { // knife pleats deepening toward the hem, and a gently waving hem
        const x = kp.getX(i), z = kp.getZ(i), y = kp.getY(i), a = Math.atan2(x, z), v = 0.5 - y / 1.15;
        const k = 1 + (0.012 + 0.03 * v) * Math.abs(Math.sin(a * 18));
        kp.setXYZ(i, x * k, y - (v > 0.99 ? 0.03 * Math.sin(a * 5) : 0), z * k);
      }
      kg.computeVertexNormals();
      const kilt = shadow(new THREE.Mesh(kg, km));
      kilt.scale.set(0.96, 1, 0.62); kilt.position.y = 1.55; this.lean.add(kilt);
      const kph = hash(def.skin + outfit.legs.kilt) * 6;
      this.addCloth(kilt, (p, out, t) => { // the hem follows the legs (each side with its leg), flutters in the breeze and trails when moving
        const d = Math.max(0, 2.13 - p.y), w = Math.min(1, d / 1.15);   // 0 at the belt, 1 at the hem
        const lx = Math.max(0, Math.min(1, 0.5 + p.x * 1.6));
        // the cloth over each leg turns with that leg about the hip (so the leg can never pass through it)
        const phi = lx * this.hip.L.rotation.x + (1 - lx) * this.hip.R.rotation.x;
        const yr = p.y - 2, cs = Math.cos(phi), sn = Math.sin(phi);
        const ry = yr * cs - p.z * sn - yr, rz = yr * sn + p.z * cs - p.z;
        const a = Math.atan2(p.x, p.z), w2 = w * w;
        const flut = w2 * (0.05 * (1 + Math.sin(a * 7 + t * 0.33 + kph)) + 0.03 * (1 + Math.sin(a * 3 - t * 0.21 + kph * 2)) + this.speed * 0.25 * (1 + Math.sin(a * 9 + t * 0.9))); // only ever outward: the legs never show through
        const rr = Math.hypot(p.x, p.z) || 1;
        out.set(p.x / rr * flut, ry, rz + p.z / rr * flut - w2 * Math.min(0.3, this.speed * 1.2) * (p.z < 0 ? 1 : 0.3));
        // collision with the legs: the cloth stays outside the swinging leg it hangs over (front and back)
        if (Math.abs(p.x) < 1.05) {
          const th = -(p.x >= 0 ? this.hip.L : this.hip.R).rotation.x, depth = Math.max(0, 2 - p.y);
          const c = Math.cos(th), s = Math.sin(th), z = p.z + out.z, gap = 0.1 + 0.05 * w;
          if (p.z > 0) { const front = 0.5 * c + depth * s + gap; if (z < front) out.z += front - z; }
          else { const back = -0.5 * c + depth * s - gap; if (z > back) out.z -= z - back; }
        }
      });
      const panel = new THREE.Shape(); panel.moveTo(-0.3, 0); panel.lineTo(0.3, 0); panel.lineTo(0.48, -1.12); panel.quadraticCurveTo(0, -1.2, -0.48, -1.12); panel.closePath();
      const pg = new THREE.ExtrudeGeometry(panel, { depth: 0.03, bevelEnabled: false });
      const lt = linenTex(outfit.legs.kilt); const pm = mat({ map: lt, roughness: 0.9 });
      const pn = shadow(new THREE.Mesh(pg, pm)); pn.position.set(0, 2.1, 0.66); pn.rotation.x = -0.07; this.lean.add(pn);
      const beltC = outfit.legs.belt ?? "#8a6a48";
      const belt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.09, 1.09, 0.22, 64, 1, true), mat({ color: beltC, roughness: 0.45, metalness: beltC === "#d9a93a" ? 0.6 : 0, side: THREE.DoubleSide })));
      belt.scale.set(0.98, 1, 0.62); belt.position.y = 2.06; this.lean.add(belt);
      const knot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.06), mat({ color: beltC, roughness: 0.45 }))); knot.position.set(0, 2.04, 0.68); this.lean.add(knot);
    }
    const clothed = !skinTorso && outfit.torso.kind !== "fur" && !outfit.legs.kilt;
    if (clothed && !outfit.tucked) { // the shirt hangs over the waistband instead of being painted on
      const hem = shirtHem(outfit.torso.color); hem.position.y = 2.16; this.lean.add(hem);
      this.addCloth(hem, this.skirtMove(2.16, 0.32, 0.4, hash(def.skin) * 6));
    }
    if (outfit.sash) {
      const sa = sash(outfit.sash); this.lean.add(sa.group);
      for (const e of sa.ends) this.addCloth(e, (p, out, t) => { const w = Math.max(0, Math.min(1, (2.02 - p.y) / 0.75)); out.set(0.04 * w * Math.sin(t * 0.21 + p.y * 3), 0, (0.05 * Math.sin(t * 0.17 + 1) - Math.min(0.3, this.speed * 1.5)) * w); });
    }
    if (outfit.coatTails) {
      const ct = coatTails(outfit.coatTails); ct.tails.position.y = 2.22; this.lean.add(ct.tails);
      this.addCloth(ct.tails, this.skirtMove(2.22, 1.5, 1, hash(outfit.coatTails.color) * 6));
    }
    if (outfit.apron) {
      const ap = apron(outfit.apron); this.lean.add(ap.group);
      this.addCloth(ap.skirt, this.skirtMove(2.12, 1.45, 0.6, hash(outfit.apron) * 6));
    }
    if (def.hat) {
      const h = def.hat.style === "tricorn" ? tricorn(def.hat.color, def.hat.trim ?? "#d4a440") : def.hat.style === "bandana" ? bandana(def.hat.color, def.hat.trim) : sailorCap(def.hat.color, def.hat.trim ?? "#1c2a4a");
      this.head.add(h);
    }
    if (def.eyepatch) this.head.add(eyePatch(-1));
    if (outfit.armbands) { // metal bands on the upper arms and the wrists
      const am = gold(); if (outfit.armbands !== "#d9a93a") am.color.set(outfit.armbands);
      for (const s of ["L", "R"] as const) for (const [y, h] of [[-0.6, 0.2], [-1.72, 0.16]] as const) {
        const b = shadow(new THREE.Mesh(new RoundedBoxGeometry(1.08, h, 1.08, 3, 0.06), am)); b.position.set((s === "L" ? 1 : -1) * 0.5, y, 0); this.shoulder[s].add(b);
      }
    }
    this.lean.add(this.head);
    this.setExpression(expression);
  }

  /** hanging cloth from the waist (top y) to the hem (top - len): follows the legs, flutters, trails and never lets a leg through */
  private skirtMove(top: number, len: number, flutter: number, ph: number): ClothPiece["move"] {
    return (p, out, t) => {
      const w = Math.max(0, Math.min(1, (top - p.y) / len)), w2 = w * w;
      const lx = Math.max(0, Math.min(1, 0.5 + p.x * 1.6));
      const phi = (lx * this.hip.L.rotation.x + (1 - lx) * this.hip.R.rotation.x) * Math.min(1, w * 1.5);
      const yr = p.y - 2, cs = Math.cos(phi), sn = Math.sin(phi);
      const ry = yr * cs - p.z * sn - yr, rz = yr * sn + p.z * cs - p.z;
      const a = Math.atan2(p.x, p.z), rr = Math.hypot(p.x, p.z) || 1;
      const fl = flutter * w2 * (0.03 * (1 + Math.sin(a * 6 + t * 0.29 + ph)) + 0.02 * (1 + Math.sin(a * 3 - t * 0.19 + ph * 2)) + this.speed * 0.2 * (1 + Math.sin(a * 8 + t * 0.8)));
      out.set(p.x / rr * fl, ry, rz + p.z / rr * fl - w2 * Math.min(0.3, this.speed * 1.2) * (p.z < 0 ? 1 : 0.3));
      if (Math.abs(p.x) < 1.05 && p.y < 2.05) {
        const th = -(p.x >= 0 ? this.hip.L : this.hip.R).rotation.x, depth = Math.max(0, 2 - p.y);
        const c = Math.cos(th), s = Math.sin(th), z = p.z + out.z, gap = 0.08 + 0.05 * w;
        if (p.z > 0) { const front = 0.5 * c + depth * s + gap; if (z < front) out.z += front - z; }
        else { const back = -0.5 * c + depth * s - gap; if (z > back) out.z -= z - back; }
      }
    };
  }

  private cloth: ClothPiece[] = [];
  private walk = 0;  // -1..1: which leg is forward (drives the cloth swing)
  private speed = 0; // studs per frame over the ground
  private addCloth(mesh: THREE.Mesh, move: ClothPiece["move"]) {
    mesh.geometry = mesh.geometry.clone(); // every avatar moves its own copy
    mesh.updateMatrix();
    const p = mesh.geometry.getAttribute("position"), base = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrix); base.set([v.x, v.y, v.z], i * 3); }
    const inv = new THREE.Matrix3().setFromMatrix4(mesh.matrix).invert();
    this.cloth.push({ mesh, base, inv, move });
  }
  /** move the cloth for frame t (deterministic: the same frame always gives the same shape). Call after setPose. */
  tick(t: number, speed = 0) {
    if (!this.cloth.length) return;
    this.speed = speed;
    this.walk = Math.max(-1, Math.min(1, (this.hip.L.rotation.x - this.hip.R.rotation.x) / 0.9));
    const p = new THREE.Vector3(), d = new THREE.Vector3(), inv = new THREE.Matrix4();
    for (const c of this.cloth) {
      const pos = c.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
      inv.copy(c.mesh.matrix).invert();
      for (let i = 0; i < pos.count; i++) {
        p.set(c.base[i * 3], c.base[i * 3 + 1], c.base[i * 3 + 2]);
        c.move(p, d, t);
        p.add(d).applyMatrix4(inv);
        pos.setXYZ(i, p.x, p.y, p.z);
      }
      pos.needsUpdate = true;
      c.mesh.geometry.computeVertexNormals();
    }
  }

  /** hide everything but the head (used by the expression sheet) */
  showOnlyHead() {
    for (const c of this.lean.children) c.visible = c === this.head;
  }

  /** swap the whole face decal (instant, as in the reference) */
  setExpression(name: string, opts?: FaceOpts) {
    const key = faceKey(name, opts);
    if (key === this.expression) return;
    this.expression = key;
    this.headMat.map = headTexture(this.def.skin, name, opts);
    this.headMat.needsUpdate = true;
  }

  /** apply a pose (degrees). Missing channels are 0 = rest. */
  setPose(p: Pose) {
    const v = (k: string) => p[k] ?? 0;
    for (const s of ["L", "R"] as const) {
      const sx = s === "L" ? 1 : -1;
      const pitch = v(`${s}.shoulderPitch`), roll = v(`${s}.shoulderRoll`);
      // roll always opens the arm outward, whether it hangs down or points up
      this.shoulder[s].rotation.set(-pitch * d2r, 0, sx * roll * d2r * (Math.cos(pitch * d2r) >= 0 ? 1 : -1));
      this.hip[s].rotation.set(-v(`${s}.hipPitch`) * d2r, 0, 0);
    }
    this.head.rotation.set(v("headPitch") * d2r, v("headYaw") * d2r, v("headRoll") * d2r, "YXZ");
    this.lean.rotation.x = v("torsoPitch") * d2r;
    this.lean.position.y = v("rootY");
  }

  /** attachment point at the end of an arm (for held props and hand VFX) */
  handAnchor(s: "L" | "R") {
    const a = new THREE.Object3D();
    a.position.set((s === "L" ? 1 : -1) * 0.5, -1.85, 0);
    this.shoulder[s].add(a);
    return a;
  }
}
