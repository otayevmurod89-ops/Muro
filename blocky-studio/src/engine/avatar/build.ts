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
// soft toy edges: rounded boxes (the print still covers each face; the rounding shades the edges)
const LIMB = new RoundedBoxGeometry(1, 2, 1, 4, 0.13);
const LEG = new RoundedBoxGeometry(0.975, 2, 1, 4, 0.12); // the two legs touch; the rounded edges read as the seam
const TORSO = new RoundedBoxGeometry(2, 2, 1, 4, 0.15);
const ROUGH = 0.85; // avatars are matte: no visible specular in the reference
const mat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: ROUGH, metalness: 0, ...o });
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
    const side = mat({ map: torsoSide(outfit.torso) }), top = mat({ color: outfit.torso.color });
    const torso = shadow(new THREE.Mesh(TORSO, [side, side, top, top, mat({ map: torsoFront(outfit.torso) }), side]));
    torso.position.y = 3;
    this.lean.add(torso);

    const armM = mat({ map: armSide(outfit, skin) }), armTop = mat({ color: outfit.sleeves?.color ?? outfit.torso.color }), hand = mat({ color: skin });
    const legM = mat({ map: legSide(outfit, skin) }), legTop = mat({ color: outfit.legs.color }), sole = mat({ color: outfit.legs.shoes ?? "#0c0a0e" });
    for (const s of ["L", "R"] as const) {
      const sx = s === "L" ? 1 : -1;
      // shoulder pivot at the top corner of the torso; the arm box hangs outside it
      this.shoulder[s].position.set(sx * 1, 4, 0);
      this.shoulder[s].rotation.order = "ZXY";
      const arm = shadow(new THREE.Mesh(LIMB, [armM, armM, armTop, hand, armM, armM]));
      arm.position.set(sx * 0.5, -1, 0);
      this.shoulder[s].add(arm);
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
    this.head.add(buildHair(def.hair.style, def.hair.color));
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
      kilt.scale.set(0.9, 1, 0.6); kilt.position.y = 1.55; this.lean.add(kilt);
      const panel = new THREE.Shape(); panel.moveTo(-0.3, 0); panel.lineTo(0.3, 0); panel.lineTo(0.48, -1.12); panel.quadraticCurveTo(0, -1.2, -0.48, -1.12); panel.closePath();
      const pg = new THREE.ExtrudeGeometry(panel, { depth: 0.03, bevelEnabled: false });
      const lt = linenTex(outfit.legs.kilt); const pm = mat({ map: lt, roughness: 0.9 });
      const pn = shadow(new THREE.Mesh(pg, pm)); pn.position.set(0, 2.1, 0.66); pn.rotation.x = -0.07; this.lean.add(pn);
      const beltC = outfit.legs.belt ?? "#8a6a48";
      const belt = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.09, 1.09, 0.22, 64, 1, true), mat({ color: beltC, roughness: 0.45, metalness: beltC === "#d9a93a" ? 0.6 : 0, side: THREE.DoubleSide })));
      belt.scale.set(0.93, 1, 0.6); belt.position.y = 2.06; this.lean.add(belt);
      const knot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.06), mat({ color: beltC, roughness: 0.45 }))); knot.position.set(0, 2.04, 0.68); this.lean.add(knot);
    }
    if (outfit.armbands) { // metal bands on the upper arms and the wrists
      const am = gold(); if (outfit.armbands !== "#d9a93a") am.color.set(outfit.armbands);
      for (const s of ["L", "R"] as const) for (const [y, h] of [[-0.6, 0.2], [-1.72, 0.16]] as const) {
        const b = shadow(new THREE.Mesh(new RoundedBoxGeometry(1.08, h, 1.08, 3, 0.06), am)); b.position.set((s === "L" ? 1 : -1) * 0.5, y, 0); this.shoulder[s].add(b);
      }
    }
    this.lean.add(this.head);
    this.setExpression(expression);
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
    a.position.set((s === "L" ? 1 : -1) * 0.5, -2, 0);
    this.shoulder[s].add(a);
    return a;
  }
}
