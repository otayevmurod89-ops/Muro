// The reel program: renders a list of shots (shots.json) back to back. Each shot gets its own stage (scene, camera,
// post chain), built the first time one of its frames is requested. Everything is a pure function of the frame.
import * as THREE from "three";
import cast from "../../../data/cast.json";
import { castFile } from "../../schema/cast";
import { shotsFile, type ShotSpec } from "../../schema/shots";
import { evalClip, clips, type Pose } from "../anim/clips";
import { Avatar } from "../avatar/build";
import { EXPRESSIONS } from "../avatar/faces";
import { cameraSpeed, evalCamera } from "../camera/eval";
import { evalStep } from "../core/ease";
import { programs, type Engine, type Stage } from "../Engine";
import { applyLook, contactShadow, looks } from "../looks";
import { sets } from "../sets";
import { buildCrowd } from "../avatar/crowd";
import { vfx } from "../vfx";
import "../vfx/animals"; // registers the mammoth and goose effects
import "../vfx/rome"; // registers pizza, tower, oven, stall and pizzaStack
import "../vfx/viking"; // registers longship, goat and icecart
import "../vfx/crane"; // registers the crawler crane
import "../vfx/egypt"; // registers camel, crocodile, palanquin and splash
import "../vfx/dino"; // registers the smooth dinosaurs
import { paperCup, studioEnv } from "../vfx/pirate"; // registers ocean, galleon, sharkFins, cannon, beans, espressoMachine, beanSack, cupStack, latte, fogBank
import { lollipop } from "../vfx/dental"; // registers chair, xray, timeflash, lollibag, beam, mouthInside
import "../vfx/barber";
import "../vfx/carwash";
import { duck } from "../vfx/swim";
import "../vfx/extinct";
import "../vfx/real"; // registers asteroid, flare, skyGlow, controlDesk, chicken, egg // registers rubberDuck, swimRing, armFloaty, poolEdge // registers hoseSpray, bubbles, foam, pressureWasher, car, ladder, mudPool, washBay // registers barberChair, campfire, hairPile, hairBurst, wallPainting, standMirror, barberStation, hatPile
import { hash01 } from "../core/rng";
import type { Mouth } from "../avatar/faces";

const STRIDE: Record<string, number> = { walk: 4.6, runLeaning: 6.5 }; // studs covered by one loop of the clip
const TALK: Mouth[] = ["bigD", "smallD", "o", "smallD"];                 // mouth shapes cycled while a word is spoken, 3 frames each

/** eased height from {f, v} keys (0 without keys) */
const riseAt = (ks: { f: number; v: number }[] | undefined, f: number) => {
  if (!ks?.length) return 0;
  const s = [...ks].sort((a, b) => a.f - b.f);
  if (f <= s[0].f) return s[0].v;
  for (let i = 1; i < s.length; i++) if (f < s[i].f) { const u = (f - s[i - 1].f) / (s[i].f - s[i - 1].f), e = u * u * (3 - 2 * u); return s[i - 1].v + (s[i].v - s[i - 1].v) * e; }
  return s[s.length - 1].v;
};
const SAMPLES = 8; // the reference smears into about 8 discrete ghost copies
const BLUR_DEG = 0.45, BLUR_MOVE = 0.35; // per-frame camera turn (deg) / travel (studs) above which a frame is blurred

type Built = { stage: Stage; spec: ShotSpec; start: number; update: (local: number) => void; seed: number };

const buildShot = (e: Engine, spec: ShotSpec, start: number, index: number, CAST: ReturnType<typeof castFile.parse>): Built => {
  const scene = new THREE.Scene();
  const camera = e.makeCamera(spec.camera.fov ?? 47);
  const look = { ...looks.get(spec.look), ...(spec.lookOverrides as object | undefined) } as ReturnType<typeof looks.get>;
  const focus = spec.actors[0] ? new THREE.Vector3(spec.actors[0].pos[0], 2, spec.actors[0].pos[1]) : new THREE.Vector3(0, 2, 0);
  applyLook(scene, look, spec.shadow ? new THREE.Vector3(...spec.shadow.focus) : focus, spec.shadow?.extent ?? 14);
  const setFx = sets.get(spec.set)(scene, spec.setParams ?? {}, index * 7919 + 13) ?? [];
  const actors = spec.actors.map((a) => {
    const def = CAST[a.character];
    if (!def) throw new Error(`shot ${spec.id}: unknown character "${a.character}". Known: ${Object.keys(CAST).join(", ")}`);
    for (const c of a.clips ?? []) clips.get(c.clip); // fail early on unknown clips
    for (const f of a.faces ?? []) if (!EXPRESSIONS[f.v]) throw new Error(`shot ${spec.id}: unknown expression "${f.v}"`);
    const av = new Avatar(def, a.faces?.[0]?.v ?? "neutralTalk");
    av.root.position.set(a.pos[0], 0, a.pos[1]);
    av.root.rotation.y = THREE.MathUtils.degToRad(a.yaw ?? 0);
    scene.add(av.root);
    if (a.prop === "spear") {
      // a pole standing on the ground beside the hand, with a small square flag (the arm stays down in the reference)
      const hand = av.handAnchor("R"), g = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: "#6a4a32", roughness: 0.8 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 9, 8), wood);
      pole.position.y = 2.5;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 6), new THREE.MeshStandardMaterial({ color: "#2a2422", roughness: 0.5 }));
      tip.position.y = 7.45;
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 0.05), new THREE.MeshStandardMaterial({ color: a.propColor ?? "#c8201c", roughness: 0.8 }));
      flag.position.set(-0.38, 5.4, 0); // small narrow flag below the tip, as on f01779
      g.add(pole, tip, flag);
      g.position.set(-0.05, 0, 0.66); // measured on f01779: the pole stands 1.55 studs from the body centre, in front of the arm
      g.traverse((o) => { o.castShadow = true; });
      hand.add(g);
    }
    const size = def.scale ?? 1;
    if (a.prop && a.prop !== "spear") {
      // stone-age props held at the end of the right arm; they move with the arm
      const hand = av.handAnchor("R"), g = new THREE.Group(), m = (c: string, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
      const add = (geo: THREE.BufferGeometry, mm: THREE.Material, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(geo, mm); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
      if (a.prop === "club") {          // a knobbly wooden club pointing out of the fist
        add(new THREE.CylinderGeometry(0.22, 0.32, 3.2, 8), m("#6a4a2e"), 0, -1.2, 0.35, -0.25);
        add(new THREE.IcosahedronGeometry(0.75, 0), m("#7a5636"), 0, -2.9, 0.8);
      } else if (a.prop === "shoe") {   // one white sneaker with a teal stripe and a dark sole
        add(new THREE.BoxGeometry(0.8, 0.55, 1.6), m(a.propColor ?? "#f4f4f0"), 0, -0.1, 0.5);
        add(new THREE.BoxGeometry(0.82, 0.2, 1.66), m("#2a2a30"), 0, -0.42, 0.5);
        add(new THREE.BoxGeometry(0.84, 0.16, 0.9), m("#1f8f8a"), 0, 0.02, 0.45);
      } else if (a.prop === "shoebox") { // an orange shoe box hugged in front of the chest
        add(new THREE.BoxGeometry(1.9, 0.9, 1.1), m(a.propColor ?? "#e8742a"), 0.95, 0.1, 0.55);
        add(new THREE.BoxGeometry(1.98, 0.18, 1.18), m("#f2ece0"), 0.95, 0.6, 0.55);
      } else if (a.prop === "pizzabox") { // a flat cardboard pizza box carried level in front of the chest
        const bx = vfx.get("pizzaStack")({ count: 1, size: 1.05 }, 7).object; bx.position.set(1.0, 0.09, 1.0); g.add(bx);
      } else if (a.prop === "pizza") {  // a pizza balanced on the palm: flat and on top when the arm is held forward (presentPlate)
        const pz = new THREE.Group(); pz.position.set(0, -0.6, 0.4); pz.rotation.x = Math.PI / 2; g.add(pz);
        const pv = vfx.get("pizza")({ pos: [0, 0, 0], size: 0.85, kind: a.propColor === "#2a1f1a" ? "burnt" : "pepperoni" }, 3); pv.update(0, undefined as any); pz.add(pv.object);
      } else if (a.prop === "sword") {  // a short Roman sword pointing forward out of the fist
        add(new THREE.BoxGeometry(0.22, 0.5, 0.22), m("#5a3a22"), 0, -0.5, 0.2);
        add(new THREE.BoxGeometry(0.7, 0.14, 0.24), m("#b08a3a", 0.5), 0, -0.78, 0.2);
        add(new THREE.BoxGeometry(0.3, 0.08, 2.4), m("#d0d4da", 0.3), 0, -0.82, 1.5);
      } else if (a.prop === "cone") {   // a waffle cone with two scoops and a cherry, held up
        add(new THREE.ConeGeometry(0.32, 1.0, 12), m("#d9a35a"), 0, -0.55, 0.45, Math.PI);
        add(new THREE.SphereGeometry(0.36, 14, 10), m(a.propColor ?? "#f2a0b8", 0.5), 0, -0.0, 0.45);
        add(new THREE.SphereGeometry(0.3, 14, 10), m("#9be0c8", 0.5), 0, 0.42, 0.45);
        add(new THREE.SphereGeometry(0.09, 8, 6), m("#c22a3a", 0.4), 0, 0.75, 0.45);
      } else if (a.prop === "tub") {    // a white tub of ice cream hugged in front of the chest
        add(new THREE.CylinderGeometry(0.75, 0.6, 1.0, 18), m("#f7f3ec", 0.5), 0.95, 0.2, 0.65);
        add(new THREE.CylinderGeometry(0.76, 0.76, 0.1, 18), m("#e8708a", 0.5), 0.95, 0.72, 0.65);
        add(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m(a.propColor ?? "#f6eccc", 0.55), 0.95, 0.72, 0.65);
      } else if (a.prop === "spoon") {  // a big wooden spoon with a scoop of ice cream
        add(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), m("#a8784a"), 0, -0.6, 0.9, 1.2);
        add(new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m("#a8784a"), 0, -0.95, 1.95, Math.PI);
        add(new THREE.SphereGeometry(0.34, 12, 10), m(a.propColor ?? "#f6eccc", 0.55), 0, -0.85, 1.95);
      } else if (a.prop === "axe") {    // a Viking axe: long haft, bearded iron head
        add(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8), m("#6a4a2e"), 0, 0.6, 0.35);
        add(new THREE.BoxGeometry(0.12, 0.9, 1.0), m("#9aa0a8", 0.35), 0, 2.0, 0.9);
        add(new THREE.BoxGeometry(0.1, 0.4, 0.4), m("#9aa0a8", 0.35), 0, 1.6, 1.3);
      } else if (a.prop === "horn") {   // a curved war horn raised to the mouth
        add(new THREE.ConeGeometry(0.35, 1.8, 12, 1, true), m("#e8dcc0", 0.5), 0, 0.2, 0.6, -0.4);
        add(new THREE.TorusGeometry(0.36, 0.06, 6, 16), m("#c9a23a", 0.4), 0, 1.05, 0.95, 1.2);
      } else if (a.prop === "trumpet") { // a long straight silver herald's trumpet at the lips, raised forward and up; the arms (reachForward) hold it
        add(new THREE.CylinderGeometry(0.07, 0.08, 3.0, 10), m("#d8dce2", 0.25), 0, 1.5, 0);
        const bell = new THREE.LatheGeometry([[0.08, 0], [0.11, 0.35], [0.2, 0.7], [0.42, 0.95], [0.52, 1.0]].map(([r, y]) => new THREE.Vector2(r, y)), 24);
        add(bell, m("#e6b84a", 0.25), 0, 2.95, 0);
        add(new THREE.TorusGeometry(0.1, 0.035, 6, 14), m("#e6b84a", 0.3), 0, 0.02, 0, Math.PI / 2);
        g.rotation.x = Math.PI / 2 - 0.22; g.position.set(0, 4.32, 0.62);
      } else if (a.prop === "capstone") { // the golden capstone hugged against the chest (hug clip)
        const cs = add(new THREE.ConeGeometry(1.25, 1.6, 4), new THREE.MeshStandardMaterial({ color: "#f0c050", metalness: 0.85, roughness: 0.22, emissive: "#6a4a10", emissiveIntensity: 0.35 }), -0.5, -0.4, 1.1);
        cs.rotation.y = Math.PI / 4;
      } else if (a.prop === "drill") {  // a white dental drill handpiece with a steel bur, pointing forward
        const wm = new THREE.MeshPhysicalMaterial({ color: "#f2f4f6", roughness: 0.25, clearcoat: 0.8 }), st = m("#c8ccd2", 0.2); st.metalness = 0.9;
        add(new THREE.CylinderGeometry(0.16, 0.2, 1.6, 16), wm, 0, -0.75, 0.25, 0.25);
        add(new THREE.CylinderGeometry(0.18, 0.16, 0.55, 16), wm, 0, -1.6, 0.6, 1.2);
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 8), st, 0, -1.85, 0.95, 0.0);
        add(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 10), m("#3a8aa0", 0.5), 0, 0.3, 0.05, 0);
      } else if (a.prop === "flashlight") { // a black torch held forward, its lens glowing
        add(new THREE.CylinderGeometry(0.2, 0.2, 1.4, 16), m("#202428", 0.35), 0, -0.6, 0.45, Math.PI / 2);
        add(new THREE.CylinderGeometry(0.3, 0.22, 0.4, 16), m("#202428", 0.35), 0, -0.6, 1.25, Math.PI / 2);
        const lens = add(new THREE.CircleGeometry(0.26, 20), new THREE.MeshBasicMaterial({ color: "#fff6d8" }), 0, -0.6, 1.46); lens.castShadow = false;
      } else if (a.prop === "lollipop") { // a pink swirl lollipop held up
        const l = lollipop(); l.position.set(0, -0.6, 0.4); l.scale.setScalar(0.9); g.add(l);
      } else if (a.prop === "coin") {   // a big shiny gold coin held between fingers
        const c = add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 32), new THREE.MeshStandardMaterial({ color: "#f3c34a", metalness: 1, roughness: 0.2, emissive: "#5a3c08", emissiveIntensity: 0.3 }), 0, -0.7, 0.45, Math.PI / 2);
        void c;
      } else if (a.prop === "bone") {   // a big white bone held up like a trophy
        const bm = m("#efe6d0", 0.55);
        add(new THREE.CylinderGeometry(0.2, 0.2, 2.2, 12), bm, 0, 0.3, 0.3);
        for (const y of [-0.8, 1.4]) for (const x of [-0.2, 0.2]) add(new THREE.SphereGeometry(0.32, 12, 10), bm, x, y, 0.3);
      } else if (a.prop === "pliers") { // steel dental pliers
        const st = m("#c8ccd2", 0.2); st.metalness = 0.9;
        add(new THREE.BoxGeometry(0.12, 1.4, 0.18), st, -0.08, -0.6, 0.3, 0.1);
        add(new THREE.BoxGeometry(0.12, 1.4, 0.18), st, 0.08, -0.6, 0.3, -0.1);
      } else if (a.prop === "coffeeCup" || a.prop === "crushedCup") { // a takeaway cup held upright in the fist
        const c = paperCup(a.prop === "crushedCup"); c.scale.setScalar(0.95); c.position.set(0, -0.95, 0.42); g.add(c);
      } else if (a.prop === "espressoCup") { // a small white espresso cup on a saucer, held level
        const por = new THREE.MeshPhysicalMaterial({ color: "#f7f5f0", roughness: 0.2, clearcoat: 1 });
        add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), por, 0, -0.58, 0.5);
        add(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 20), por, 0, -0.4, 0.5);
        add(new THREE.CircleGeometry(0.2, 20), m("#3a1a0a", 0.3), 0, -0.23, 0.5, -Math.PI / 2);
      } else if (a.prop === "latteCup") { // a wide latte cup with art, held level for the camera
        const lt = vfx.get("latte")({ pos: [0, 0, 0], scale: 0.42 }, 3); lt.object.position.set(0, -0.98, 0.5); g.add(lt.object);
      } else if (a.prop === "cutlass") { // a curved pirate sword pointing forward out of the fist
        add(new THREE.BoxGeometry(0.2, 0.55, 0.2), m("#3a2414"), 0, -0.45, 0.2);
        add(new THREE.TorusGeometry(0.32, 0.05, 6, 16, Math.PI), m("#c9a23a", 0.35), 0, -0.55, 0.25, Math.PI / 2);
        const bl = new THREE.Shape(); bl.moveTo(0, 0); bl.quadraticCurveTo(0.25, 1.4, -0.15, 2.9); bl.lineTo(-0.02, 2.6); bl.quadraticCurveTo(0.08, 1.3, -0.14, 0); bl.closePath();
        const blade = add(new THREE.ExtrudeGeometry(bl, { depth: 0.03, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: "#d8dde2", metalness: 1, roughness: 0.2, envMap: studioEnv() }), 0.0, -0.75, 0.35);
        blade.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      } else if (a.prop === "mop") { // a deck swab: a long pole with a rope head on the deck
        add(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 8), m("#8a6a44"), 0, -1.8, 0.7, 0.35);
        add(new THREE.CylinderGeometry(0.45, 0.25, 0.6, 10), m("#d8ccb0", 1), 0, -3.8, 1.45, 0.35);
      } else if (a.prop === "beanBag") { // the coffee sack hugged in front of the chest
        const sk = vfx.get("beanSack")({ pos: [0, 0, 0], scale: 0.55, count: 80 }, 5).object; sk.position.set(0.95, -0.9, 0.9); g.add(sk);
      } else if (a.prop === "clippers") { // electric hair clippers: a rounded black body with a steel comb blade, pointing forward
        const bk = new THREE.MeshPhysicalMaterial({ color: a.propColor ?? "#1c1e22", roughness: 0.3, clearcoat: 0.7 }), st = m("#d0d4da", 0.2); st.metalness = 0.95;
        const body = add(new THREE.CapsuleGeometry(0.24, 1.1, 6, 14), bk, 0, -0.75, 0.55, Math.PI / 2 - 0.25);
        body.scale.set(1.25, 1, 0.8);
        add(new THREE.BoxGeometry(0.6, 0.12, 0.2), st, 0, -0.9, 1.3, -0.25);
        for (let i = 0; i < 7; i++) add(new THREE.BoxGeometry(0.04, 0.05, 0.16), st, -0.26 + i * 0.087, -0.98, 1.42, -0.25);
        add(new THREE.BoxGeometry(0.1, 0.06, 0.18), m("#c8302a", 0.4), 0, -0.52, 0.55, -0.25);
        add(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), m("#202020", 0.6), 0, -0.55, -0.3, 1.3);
      } else if (a.prop === "scissors") { // barber's scissors: two long steel blades, slightly open, two black finger rings
        const st = new THREE.MeshStandardMaterial({ color: "#dfe3e8", metalness: 1, roughness: 0.18, envMap: studioEnv() });
        for (const s of [-1, 1]) {
          const bl = add(new THREE.BoxGeometry(0.07, 0.05, 1.5), st, s * 0.09, -0.72, 1.15);
          bl.rotation.y = s * 0.09; bl.scale.set(1, 1, 1);
          add(new THREE.ConeGeometry(0.06, 0.25, 6), st, s * 0.16, -0.72, 1.98, Math.PI / 2).rotation.z = 0;
          const ring = add(new THREE.TorusGeometry(0.18, 0.05, 8, 18), m("#1c1c20", 0.4), s * 0.2, -0.72, 0.2, Math.PI / 2);
          void ring;
        }
        add(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10), m("#9aa0a8", 0.3), 0, -0.72, 0.42);
      } else if (a.prop === "hairDryer") { // a pink hair dryer: barrel pointing forward, handle in the fist
        const pk = new THREE.MeshPhysicalMaterial({ color: a.propColor ?? "#e86aa0", roughness: 0.3, clearcoat: 0.8 });
        add(new THREE.CylinderGeometry(0.22, 0.26, 1.0, 16), pk, 0, -0.55, 0.3, 0);
        add(new THREE.CylinderGeometry(0.42, 0.42, 0.75, 22), pk, 0, -0.05, 0.75, Math.PI / 2);
        add(new THREE.CylinderGeometry(0.3, 0.4, 0.7, 22), pk, 0, -0.05, 1.45, Math.PI / 2);
        const gr = add(new THREE.CircleGeometry(0.29, 20), m("#2a2a2e", 0.6), 0, -0.05, 1.81); void gr;
        add(new THREE.CylinderGeometry(0.43, 0.43, 0.08, 22), m("#f4f2f0", 0.4), 0, -0.05, 0.3, Math.PI / 2);
      } else if (a.prop === "comb") {   // a black barber's comb
        add(new THREE.BoxGeometry(0.08, 0.3, 1.5), m("#18181c", 0.35), 0, -0.6, 0.85);
        for (let i = 0; i < 12; i++) add(new THREE.BoxGeometry(0.06, 0.28, 0.04), m("#18181c", 0.35), 0, -0.88, 0.2 + i * 0.12);
      } else if (a.prop === "handMirror") { // a round hand mirror held up, glass toward the holder
        add(new THREE.CylinderGeometry(0.1, 0.12, 1.0, 10), m("#8a5a2e", 0.5), 0, -0.3, 0.45);
        const fr = add(new THREE.TorusGeometry(0.42, 0.07, 10, 28), m("#c9a23a", 0.35), 0, 0.75, 0.45); fr.rotation.set(0, 0, 0);
        add(new THREE.CircleGeometry(0.4, 28), new THREE.MeshStandardMaterial({ color: "#cfe0ea", metalness: 1, roughness: 0.05, envMap: studioEnv() }), 0, 0.75, 0.44).rotation.y = Math.PI;
        add(new THREE.CircleGeometry(0.42, 28), m("#8a5a2e", 0.5), 0, 0.75, 0.47);
      } else if (a.prop === "sapBowl") { // a wooden bowl of glistening amber tree sap with a stick
        add(new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m("#7a5232", 0.7), 0.95, -0.2, 0.75);
        add(new THREE.CircleGeometry(0.55, 18), new THREE.MeshPhysicalMaterial({ color: "#d08a1a", roughness: 0.1, clearcoat: 1, transmission: 0.2, emissive: "#4a2000", emissiveIntensity: 0.1 }), 0.95, -0.22, 0.75, -Math.PI / 2);
        add(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), m("#6a4a2e"), 1.1, 0.3, 0.8, 0.4);
      } else if (a.prop === "woolHat") { // a fluffy cream wool hat held out
        add(new THREE.SphereGeometry(0.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m("#ece2cc", 1), 0, -0.4, 0.8);
        add(new THREE.TorusGeometry(0.58, 0.14, 8, 20), m("#e0d4ba", 1), 0, -0.4, 0.8, Math.PI / 2);
        add(new THREE.SphereGeometry(0.2, 10, 8), m("#f6eedc", 1), 0, 0.25, 0.8);
      } else if (a.prop === "sprayGun") { // a pressure-washer gun: black pistol grip, yellow trigger body, a long steel lance forward
        const st = new THREE.MeshStandardMaterial({ color: "#d8dce2", metalness: 1, roughness: 0.2, envMap: studioEnv() });
        add(new THREE.BoxGeometry(0.22, 0.7, 0.3), m("#1c1c1e", 0.5), 0, -0.45, 0.25, 0.25);
        add(new THREE.BoxGeometry(0.3, 0.35, 0.9), m(a.propColor ?? "#f2c21a", 0.4), 0, -0.85, 0.6);
        add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 10), st, 0, -0.9, 2.2, Math.PI / 2);
        add(new THREE.CylinderGeometry(0.09, 0.07, 0.25, 10), m("#1c1c1e", 0.5), 0, -0.9, 3.45, Math.PI / 2);
        add(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), m("#1c1c1e", 0.6), 0, -0.9, -0.3, 1.2);
      } else if (a.prop === "soapBottle") { // a big pink bottle of soap
        add(new THREE.CylinderGeometry(0.42, 0.42, 1.3, 18), new THREE.MeshPhysicalMaterial({ color: "#f06aa8", roughness: 0.2, clearcoat: 1 }), 0, -0.5, 0.6);
        add(new THREE.CylinderGeometry(0.16, 0.2, 0.4, 12), m("#f4f4f4", 0.4), 0, 0.35, 0.6);
        add(new THREE.BoxGeometry(0.5, 0.5, 0.02), m("#ffffff", 0.6), 0, -0.45, 1.03);
      } else if (a.prop === "whistle") { // an orange coach's whistle raised to the lips, its lanyard down to the fist
        const w = new THREE.Group(); w.position.set(0, -0.55, 0.45); g.add(w);
        const om = new THREE.MeshPhysicalMaterial({ color: "#ff7a12", roughness: 0.25, clearcoat: 1 });
        const bx = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 18), om); bx.rotation.z = Math.PI / 2; w.add(bx);
        const tube = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.42), om); tube.position.set(0, 0.06, 0.22); w.add(tube);
      } else if (a.prop === "rubberDuck") { // a rubber duck held out
        const d = duck(); d.scale.setScalar(0.7); d.position.set(0, -0.9, 0.55); g.add(d);
      } else if (a.prop === "flareGun") { // an orange emergency flare pistol pointing forward and up
        const om = new THREE.MeshPhysicalMaterial({ color: "#ff6a12", roughness: 0.3, clearcoat: 0.8 });
        add(new THREE.BoxGeometry(0.24, 0.7, 0.3), om, 0, -0.45, 0.25, 0.2);
        add(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 18), om, 0, -0.85, 0.85, Math.PI / 2);
        add(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 18), m("#1c1c1e", 0.5), 0, -0.85, 1.42, Math.PI / 2);
      } else if (a.prop === "egg") { // a speckled dinosaur egg hugged in both hands
        const e = vfx.get("egg")({ pos: [0, 0, 0], scale: 0.55 }, 3); e.object.position.set(0.95, -0.9, 0.95); g.add(e.object);
      } else if (a.prop === "stoneSpear") { // a long wooden spear with a grey stone head, standing beside the hand
        add(new THREE.CylinderGeometry(0.13, 0.13, 8.5, 8), m("#7a5636"), 0, 2.3, 0.66);
        add(new THREE.ConeGeometry(0.3, 1.1, 5), m("#8a8a90", 0.6), 0, 7.1, 0.66);
      }
      g.traverse((o) => { o.castShadow = true; });
      if (a.prop === "trumpet") av.root.add(g); else hand.add(g);
    }
    const blob = contactShadow(3.4 * size, a.contactShadow ?? 0.7);
    blob.position.set(a.pos[0], 0.02, a.pos[1]);
    scene.add(blob);
    // where the actor is at local frame f, and how far they have travelled by then
    const path = a.path && a.path.length > 1 ? a.path : null;
    const at = (f: number): [number, number, number, number] => {   // x, z, distance so far, heading (radians)
      if (!path) return [a.pos[0], a.pos[1], 0, THREE.MathUtils.degToRad(a.yaw ?? 0)];
      let dist = 0, x = path[0].pos[0], z = path[0].pos[1], head = THREE.MathUtils.degToRad(a.yaw ?? 0);
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1], q = path[i], dx = q.pos[0] - p.pos[0], dz = q.pos[1] - p.pos[1], len = Math.hypot(dx, dz);
        const u = q.f === p.f ? 1 : Math.min(1, Math.max(0, (f - p.f) / (q.f - p.f)));
        if (len > 0.001 && (u > 0 || i === 1)) head = Math.atan2(dx, dz);
        x = p.pos[0] + dx * u; z = p.pos[1] + dz * u; dist += len * u;
        if (u < 1) break;
      }
      return [x, z, dist, a.yaw !== undefined ? THREE.MathUtils.degToRad(a.yaw) : head];
    };
    return { av, a, at, blob, path };
  });
  const seed = index * 7919 + 13;
  const fx = (spec.vfx ?? []).map((v, k) => {
    const built = vfx.get(v.type)(v as Record<string, any>, seed + k * 101);
    scene.add(built.object);
    const q = v as Record<string, any>;   // "follow": index of the actor this effect travels with, "lag": frames it trails behind
    return { ...built, follow: typeof q.follow === "number" ? (q.follow as number) : -1, lag: (q.lag as number) ?? 0 };
  });
  const crowds = (spec.crowds ?? []).map((c, k) => {
    const built = buildCrowd({ ...c, seed: c.seed ?? seed + k });
    scene.add(built.object);
    return built;
  });
  const update = (local: number) => {
    actors.forEach(({ av, a, at, blob, path }, ai) => {
      const [x, z, dist, heading] = at(local);
      av.root.position.set(x, riseAt(a.rise, local), z); av.root.rotation.y = heading; blob.position.set(x, 0.02, z);
      blob.visible = av.root.position.y < 1.5 && a.hang === undefined;
      const pose: Pose = {};
      for (const c of [...(a.clips ?? [])].sort((p, q) => p.at - q.at)) if (local >= c.at) {
        // a walker's steps follow the ground: the loop advances with the distance covered, not with time
        const t = path && STRIDE[c.clip] ? (dist / (STRIDE[c.clip] * (av.def.scale ?? 1))) * (clips.get(c.clip).period ?? 20) : local - c.at;
        Object.assign(pose, evalClip(c.clip, t));
      }
      const k = Math.ceil(local);                                   // faces change on whole frames
      const word = (a.talk ?? []).find(([f0, f1]) => k >= f0 && k < f1);
      const mouth = word ? TALK[(Math.floor((k - word[0]) / 3) + (word[1] - word[0] > 9 ? 0 : 1)) % TALK.length] : undefined;
      if (word && k - word[0] < 3) pose.headPitch = (pose.headPitch ?? 0) + 4;   // a small nod on each word
      const period = 78 + Math.floor(hash01(ai * 17 + 3, seed) * 44), off = Math.floor(hash01(ai * 29 + 11, seed) * period);
      const blink = a.blink !== false && ((k + off) % period) < 3;
      av.setPose(pose);
      av.tick(local + ai * 37, path ? Math.abs(dist - at(local - 1)[2]) : 0); // cloth: swing with the legs, flutter, trail when moving
      av.setExpression(a.faces?.length ? evalStep(a.faces, k) : "neutralTalk", mouth || blink || a.look ? { mouth, blink, look: a.look } : undefined);
    });
    evalCamera(camera, spec.camera, local, seed);
    for (const c of crowds) c.update(local);
    for (const v of fx) {
      if (v.follow >= 0 && actors[v.follow]) {
        const who = actors[v.follow], [x, z] = who.at(local - v.lag);
        v.object.position.set(x - who.a.pos[0], 0, z - who.a.pos[1]);
      }
      v.update(local, camera);
    }
    for (const v of setFx) v.update(local, camera);
    actors.forEach(({ av, a }, ai) => { // dangling from a crane hook: by the waist, swaying a little
      if (a.hang === undefined || !fx[a.hang]) return;
      const h = fx[a.hang].object.userData.hook as THREE.Vector3 | undefined;
      if (!h) return;
      const s = av.def.scale ?? 1;
      const fwd = new THREE.Vector3(Math.sin(av.root.rotation.y), 0, Math.cos(av.root.rotation.y)); // the hook holds the back of the belt
      av.root.position.set(h.x, h.y - 2.0 * s, h.z).addScaledVector(fwd, 1.05 * s);
      av.root.rotation.z = Math.sin(local * 0.21 + ai) * 0.08; av.root.rotation.x = Math.sin(local * 0.17 + ai * 2) * 0.06;
    });
  };
  return { stage: { scene, camera, post: look.post }, spec, start, update, seed };
};

programs.add("reel", (e, props) => {
  const file = shotsFile.parse(props);
  const CAST = castFile.parse(file.cast ?? cast); // a video brings its own characters; data/cast.json is only the fallback
  const starts: number[] = [];
  let total = 0;
  for (const s of file.shots) { starts.push(total); total += s.frames; }
  const built = new Map<number, Built>();
  // a time t in (n-1, n] belongs to whole frame n, so sub-frame samples never cross a cut
  const at = (t: number) => {
    const n = Math.min(total - 1, Math.max(0, Math.ceil(t)));
    let i = starts.length - 1;
    while (i > 0 && starts[i] > n) i--;
    let b = built.get(i);
    if (!b) {
      // keep at most two shots alive (the one being drawn and its neighbour); a 100-shot video would otherwise exhaust the GPU
      for (const [k, old] of built) if (built.size >= 2 && k !== i) { e.release(old.stage); built.delete(k); }
      built.set(i, (b = buildShot(e, file.shots[i], starts[i], i, CAST)));
    }
    return b;
  };
  return {
    update: (t) => {
      const b = at(t);
      b.update(t - b.start + (b.spec.startAt ?? 0));
      e.setStage(b.stage);
    },
    samples: (frame) => {
      const b = at(frame), mb = b.spec.motionBlur ?? "auto", local = frame - b.start + (b.spec.startAt ?? 0);
      if (mb === "off") return 1;
      if (Array.isArray(mb)) return mb.some(([a, z]) => local >= a && local <= z) ? SAMPLES : 1;
      const sp = cameraSpeed(b.stage.camera, b.spec.camera, local, b.seed);
      return sp.deg > BLUR_DEG || sp.move > BLUR_MOVE ? SAMPLES : 1;
    },
  };
});
