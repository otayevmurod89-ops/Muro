// The dentist's things: a dental chair, an X-ray machine (which flashes), a bag of lollipops, a flashlight beam,
// a time-travel flash, and the inside of a Tyrannosaurus mouth (a set-sized cavern of tongue, palate and teeth).
//
//   dentalChair  { pos, yaw, scale, tray: bool }
//   xray         { pos, yaw, scale, flash: f0 }            the cone head and screen glow blue-white from f0 for ~14 frames
//   timeflash    { pos, f0, size, color }                  a blinding burst that swells and fades (travel through time)
//   lollibag     { pos, yaw, scale, open: bool }           a paper bag spilling swirl lollipops
//   beam         { pos, target, f0, f1, length, width }    a flashlight's soft cone of light (and a real spot light)
//   mouthInside  { boneOut: f0, snap: f0, glow }           tongue floor, palate roof, two rows of giant teeth, a dark
//                                                          throat; a bone wedged between two lower teeth pops out at boneOut
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { vfx } from "./index";
import { rng } from "../core/rng";
import { softDiscTexture } from "../tex/textures";

const d2r = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const std = (color: string, rough = 0.5, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const phys = (color: string, rough = 0.35, clear = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: clear, clearcoatRoughness: 0.3 });
const put = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
};
const rbox = (w: number, h: number, d: number, r = 0.25) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
const place = (p: Record<string, any>, o: THREE.Object3D) => { const pos = (p.pos ?? [0, 0, 0]) as number[]; o.position.set(pos[0], pos[1] ?? 0, pos[2]); o.rotation.y = (p.yaw ?? 0) * d2r; o.scale.setScalar(p.scale ?? 1); };
let DISC: THREE.Texture | null = null;
const disc = () => (DISC ??= softDiscTexture(128, 0.0));

/** a swirl lollipop: a flat spiral disc in two colours on a white stick; length about 1.6 at scale 1 */
const swirlTex = (a: string, b: string) => {
  const S = 128, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!;
  g.fillStyle = a; g.fillRect(0, 0, S, S); g.strokeStyle = b; g.lineWidth = 9; g.beginPath();
  for (let t = 0; t < 26; t += 0.05) { const r = t * 2.4; g.lineTo(S / 2 + Math.cos(t) * r, S / 2 + Math.sin(t) * r); }
  g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const lollipop = (colors: [string, string] = ["#ff4a8a", "#ffffff"]) => {
  const g = new THREE.Group();
  const candy = new THREE.MeshPhysicalMaterial({ map: swirlTex(...colors), roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 32), [phys(colors[0], 0.2, 1), candy, candy]);
  head.position.set(0, 1.15, 0); head.rotation.x = Math.PI / 2; head.castShadow = true; g.add(head);
  put(g, new THREE.CylinderGeometry(0.05, 0.05, 1.2, 10), std("#f6f4ee", 0.6), 0, 0.5, 0);
  return g;
};

vfx.add("dentalChair", (p) => {
  const root = new THREE.Group(), chrome = std("#dfe4ea", 0.18, 0.9), leather = phys(p.color ?? "#2ab0a8", 0.4, 0.5), white = phys("#f4f6f8", 0.3, 0.4);
  put(root, new THREE.CylinderGeometry(1.6, 1.9, 0.35, 40), white, 0, 0.18, 0);                     // foot plate
  put(root, new THREE.CylinderGeometry(0.42, 0.5, 2.0, 28), chrome, 0, 1.3, 0);                      // column
  const seat = new THREE.Group(); seat.position.set(0, 2.35, 0); root.add(seat);
  put(seat, rbox(2.4, 0.5, 2.6, 0.22), leather, 0, 0, 0.2);                                         // seat
  put(seat, rbox(2.2, 0.45, 3.0, 0.2), leather, 0, -0.35, 2.6, -0.42);                              // leg rest sloping down
  put(seat, rbox(2.3, 3.4, 0.55, 0.24), leather, 0, 1.6, -1.25, 0.32);                              // back rest leaning back
  put(seat, rbox(1.3, 0.9, 0.5, 0.22), leather, 0, 3.55, -1.95, 0.32);                              // head rest
  for (const s of [1, -1]) put(seat, rbox(0.35, 0.3, 1.8, 0.12), white, s * 1.35, 0.55, 0.0);       // arm rests
  // the lamp on a curved arm, and a tray of tools
  const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(1.4, 2.4, -0.6), new THREE.Vector3(1.8, 6.4, -1.0), new THREE.Vector3(1.2, 8.0, 0.4), new THREE.Vector3(0.3, 7.6, 1.4)]);
  put(root, new THREE.TubeGeometry(arm, 24, 0.12, 10), white);
  const lamp = put(root, new THREE.SphereGeometry(0.62, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), white, 0.3, 7.6, 1.4, Math.PI * 0.85);
  put(lamp, new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ color: "#fff8e0" }), 0, 0.02, 0, Math.PI / 2).castShadow = false;
  if (p.tray !== false) {
    const tray = new THREE.Group(); tray.position.set(-2.2, 3.4, 0.6); root.add(tray);
    put(root, new THREE.CylinderGeometry(0.08, 0.08, 3.2, 10), chrome, -2.2, 1.8, 0.6);
    put(tray, rbox(1.8, 0.12, 1.2, 0.05), chrome, 0, 0, 0);
    for (let i = 0; i < 4; i++) put(tray, new THREE.CylinderGeometry(0.04, 0.03, 1.0, 8), chrome, -0.6 + i * 0.4, 0.1, 0, Math.PI / 2, 0, 0.1);
  }
  place(p, root);
  return { object: root, update: () => {} };
});

vfx.add("xray", (p) => {
  const root = new THREE.Group(), white = phys("#eef1f4", 0.3, 0.4), grey = std("#9aa2ac", 0.4, 0.3), dark = std("#2a2e34", 0.4);
  put(root, rbox(2.2, 4.4, 1.6, 0.25), white, 0, 2.2, 0);                                            // cabinet
  put(root, rbox(1.6, 1.1, 0.12, 0.05), dark, 0, 3.6, 0.82);                                          // control panel
  const screen = put(root, rbox(1.3, 0.8, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: "#123", emissive: "#5ab0ff", emissiveIntensity: 0.6 }), 0, 3.65, 0.86);
  const btn = put(root, new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20), new THREE.MeshStandardMaterial({ color: "#d0201a", emissive: "#ff2010", emissiveIntensity: 0.6 }), 0.5, 3.1, 0.86, Math.PI / 2);
  const mast = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 4.4, 0), new THREE.Vector3(0, 6.8, 0.2), new THREE.Vector3(0.4, 7.6, 1.8), new THREE.Vector3(0.6, 7.2, 3.4)]);
  put(root, new THREE.TubeGeometry(mast, 24, 0.16, 10), grey);
  const head = new THREE.Group(); head.position.set(0.6, 7.0, 3.5); root.add(head);
  put(head, rbox(1.2, 1.2, 1.4, 0.3), white, 0, 0, 0);
  const cone = put(head, new THREE.CylinderGeometry(0.3, 0.55, 1.6, 28), white, 0, -0.6, 0.9, -1.0);
  const glowM = new THREE.MeshBasicMaterial({ color: "#bfe4ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const tip = put(head, new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: "#6a8aa0" }), 0, -1.25, 1.55, -1.0 - Math.PI / 2);
  tip.castShadow = false;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: new THREE.Color("#cfeaff").multiplyScalar(2.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  glow.position.set(0.6, 5.6, 5.2); root.add(glow);
  const light = new THREE.PointLight("#bfe0ff", 0, 40, 1.6); light.position.set(0.6, 5.8, 5.0); root.add(light);
  void cone; void glowM;
  place(p, root);
  const f0 = p.flash ?? 1e9;
  const update = (f: number) => {
    const t = f - f0, k = t < 0 ? 0 : t < 4 ? t / 4 : Math.max(0, 1 - (t - 4) / 12);
    glow.scale.setScalar(0.1 + k * 14); (glow.material as THREE.SpriteMaterial).opacity = k;
    light.intensity = k * 900;
    (screen.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + k * 3 + (t > -40 && t < 0 ? 0.4 * Math.abs(Math.sin(f * 0.6)) : 0);
    (btn.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + 0.6 * Math.abs(Math.sin(f * 0.4));
  };
  update(0);
  return { object: root, update };
});

vfx.add("timeflash", (p) => {
  const root = new THREE.Group(), pos = (p.pos ?? [0, 3, 0]) as number[]; root.position.set(pos[0], pos[1] ?? 3, pos[2]);
  const col = new THREE.Color(p.color ?? "#d8f0ff");
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: col.clone().multiplyScalar(3), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: col.clone().multiplyScalar(1.2), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false }));
  core.renderOrder = halo.renderOrder = 999;
  root.add(core, halo);
  const light = new THREE.PointLight(col, 0, 80, 1.2); root.add(light);
  const f0 = p.f0 ?? 0, S = p.size ?? 12, dur = p.dur ?? 16;
  const update = (f: number) => {
    const t = f - f0, k = t < 0 ? 0 : t < 3 ? t / 3 : Math.max(0, 1 - (t - 3) / dur);
    core.scale.setScalar(0.1 + S * k); halo.scale.setScalar(0.1 + S * 3 * Math.sqrt(k));
    (core.material as THREE.SpriteMaterial).opacity = k; (halo.material as THREE.SpriteMaterial).opacity = k * 0.8;
    light.intensity = k * 2500; root.visible = k > 0.001;
  };
  update(0);
  return { object: root, update };
});

vfx.add("lollibag", (p, seed) => {
  const root = new THREE.Group(), r = rng(seed + 1);
  const paper = std("#d8b88a", 0.9);
  const bag = put(root, rbox(1.6, 2.0, 1.1, 0.12), paper, 0, 1.0, 0);
  bag.rotation.z = p.open ? 0.2 : 0;
  const cols: [string, string][] = [["#ff4a8a", "#ffffff"], ["#ffb020", "#ff5020"], ["#5ad0ff", "#ffffff"], ["#8ae04a", "#ffee50"]];
  for (let i = 0; i < 7; i++) {
    const l = lollipop(cols[i % 4]); l.scale.setScalar(0.9);
    if (i < 3) { l.position.set(-0.4 + i * 0.4, 1.4, 0); l.rotation.z = (r() - 0.5) * 0.6; }
    else { l.position.set(1.2 + r() * 2, 0.1, (r() - 0.5) * 2); l.rotation.set(Math.PI / 2, 0, r() * 6); }
    root.add(l);
  }
  place(p, root);
  return { object: root, update: () => {} };
});

vfx.add("beam", (p) => {
  const root = new THREE.Group(), pos = (p.pos ?? [0, 3, 0]) as number[], tgt = (p.target ?? [0, 0, -5]) as number[];
  const from = new THREE.Vector3(pos[0], pos[1], pos[2]), to = new THREE.Vector3(tgt[0], tgt[1], tgt[2]);
  const L = p.length ?? from.distanceTo(to), W = p.width ?? L * 0.32;
  // a soft cone: brightest on its axis and near the lamp, fading out (custom shader so it reads as light in air)
  const g = new THREE.ConeGeometry(W, L, 32, 1, true); g.translate(0, -L / 2, 0); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 1 }, uL: { value: L } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uK, uL; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ float t = clamp(-vP.z / uL, 0.0, 1.0); float edge = pow(abs(dot(vN, vV)), 1.6); gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * 0.22 * uK * (1.0 - t) * edge, 1.0); }`,
  });
  const cone = new THREE.Mesh(g, m); cone.position.copy(from); cone.lookAt(to); root.add(cone);
  const spot = new THREE.SpotLight("#fff2d8", 0, L * 2.5, Math.atan(W / L) * 1.1, 0.45, 1.2); spot.position.copy(from); spot.target.position.copy(to);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); root.add(spot, spot.target);
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: new THREE.Color("#fff4dc").multiplyScalar(1.1), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  lamp.position.copy(from); lamp.scale.setScalar(0.45); root.add(lamp);
  const f0 = p.f0 ?? -1e9, f1 = p.f1 ?? 1e9;
  const update = (f: number) => {
    const on = f >= f0 && f < f1 ? 1 : 0, flick = 0.92 + 0.08 * Math.sin(f * 1.7) * Math.sin(f * 0.37);
    m.uniforms.uK.value = on * flick; spot.intensity = on * flick * (p.power ?? 600); lamp.visible = on > 0;
  };
  update(0);
  return { object: root, update };
});

/** the inside of the mouth, about 26 studs long and 13 wide: the camera and the dentist go in */
vfx.add("mouthInside", (p, seed) => {
  const root = new THREE.Group(), r = rng(seed + 9);
  // wet flesh with a fine bumpy surface (papillae on the tongue, ridges and pores on gums and palate)
  const bumpTex = (n: number, rmin: number, rmax: number, sd: number) => {
    const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!, rr = rng(sd);
    g.fillStyle = "#808080"; g.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++) { const x = rr() * S, y = rr() * S, rad = rmin + rr() * (rmax - rmin), gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(128,128,128,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 5); return t;
  };
  const wet = (color: string, rough: number, bump: THREE.Texture, bs: number) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, bumpMap: bump, bumpScale: bs, sheen: 0.4, sheenColor: new THREE.Color("#ff9a9a") });
  const tongueM = wet("#c25a66", 0.5, bumpTex(2600, 2, 6, seed + 1), 2.2), gumM = wet("#9a3442", 0.45, bumpTex(900, 3, 10, seed + 2), 1.4), roofM = wet("#a03c48", 0.45, bumpTex(700, 4, 14, seed + 3), 1.6);
  const toothM = new THREE.MeshPhysicalMaterial({ color: "#f2e6c4", roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15, vertexColors: true });
  // floor: gum shelf all round, tongue as a long rounded hump down the middle with a groove along it, rising into the throat
  const floor = new THREE.PlaneGeometry(16, 30, 80, 120); floor.rotateX(-Math.PI / 2);
  const fp = floor.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i); fp.setY(i, Math.max(0, 1 - (x / 5.2) ** 2) * 1.6 - 0.35 * Math.exp(-((x / 0.7) ** 2)) * Math.max(0, 1 - (x / 5.2) ** 2) + Math.sin(z * 0.9 + x) * 0.06 + (Math.abs(x) > 6 ? (Math.abs(x) - 6) * 1.2 : 0) + Math.max(0, -z - 9) * 0.25); }
  floor.computeVertexNormals();
  put(root, floor, tongueM, 0, 0, 0);
  // the roof of the mouth: a dome with crosswise ridges (rugae) and a seam down the middle
  const roof = new THREE.PlaneGeometry(16, 30, 80, 140); roof.rotateX(Math.PI / 2);
  const rp = roof.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), z = rp.getZ(i), k = 1 - Math.abs(x) / 8; rp.setY(i, 10 - (x / 8) ** 2 * 6 + Math.pow(Math.abs(Math.sin(z * 1.6 + Math.abs(x) * 0.35)), 3) * 0.35 * k + 0.18 * Math.exp(-((x / 0.4) ** 2))); }
  roof.computeVertexNormals();
  put(root, roof, roofM, 0, 0, 0);
  // teeth: blade-like recurved fangs (flattened sideways, bent back), ivory tips darkening to a yellow-brown root
  const tooth = (L: number, rr: number, up: boolean, sd: number) => {
    const pts: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(rr * Math.pow(1 - t, 0.75) * (1 + 0.12 * Math.sin(t * 3)) + 0.02, t * L)); }
    const g = new THREE.LatheGeometry(pts, 28), q = g.getAttribute("position") as THREE.BufferAttribute, col: number[] = [], rr2 = rng(sd), tint = 0.9 + rr2() * 0.1;
    const base = new THREE.Color("#b89a62"), tip = new THREE.Color("#fbf3dc");
    for (let i = 0; i < q.count; i++) {
      const y = q.getY(i), t = y / L; q.setXYZ(i, q.getX(i) * 0.62, y, q.getZ(i) - 0.55 * rr * t * t * 1.6);
      const c = base.clone().lerp(tip, Math.min(1, Math.pow(t, 0.6) * 1.15)).multiplyScalar(tint); col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); if (!up) g.rotateX(Math.PI); return g;
  };
  const gumLine = (pts: THREE.Vector3[], rad: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, rad, 20, false);
  for (const s of [1, -1]) {
    const lo: THREE.Vector3[] = [], hi: THREE.Vector3[] = [];
    for (let i = 0; i < 7; i++) {
      const z = -11 + i * 3.4 + r() * 0.4, x = s * (6.2 - Math.abs(z) * 0.03);
      const L = 2.6 + r() * 1.2;
      put(root, tooth(L, 0.95, true, seed + i * 7 + (s > 0 ? 1 : 2)), toothM, x, 1.5, z, 0, s * 0.25, -s * 0.12);
      put(root, tooth(L * 1.15, 1.0, false, seed + i * 11 + (s > 0 ? 3 : 4)), toothM, x + s * 0.2, 8.5, z + 1.6, 0, s * 0.25, s * 0.12);
      lo.push(new THREE.Vector3(x, 1.45, z)); hi.push(new THREE.Vector3(x + s * 0.2, 8.6, z + 1.6));
    }
    put(root, gumLine(lo, 1.05), gumM, 0, 0, 0).scale.set(1, 0.6, 1);
    const hg = put(root, gumLine(hi.map((v) => new THREE.Vector3(v.x, v.y / 0.6, v.z)), 1.05), gumM, 0, 0, 0); hg.scale.set(1, 0.6, 1);
  }
  const bonePos = new THREE.Vector3(-5.6, 2.2, -2.0);
  // the bone wedged between two lower teeth on the left; it pops out at boneOut
  const bone = new THREE.Group(); root.add(bone);
  const boneM = std("#efe6d0", 0.55);
  put(bone, new THREE.CylinderGeometry(0.32, 0.32, 3.4, 16), boneM, 0, 0, 0);
  for (const y of [-1.7, 1.7]) for (const x of [-0.33, 0.33]) put(bone, new THREE.SphereGeometry(0.52, 16, 12), boneM, x, y, 0);
  bone.rotation.set(0.2, 0, 1.2);
  // the throat: a dark hole at the far end, and wet strands of spit between the jaws
  put(root, new THREE.CircleGeometry(4.2, 32), new THREE.MeshBasicMaterial({ color: "#1a0608" }), 0, 4.6, -14.8);
  const spitM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1 });
  for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * 9, z = -8 + r() * 14; put(root, new THREE.CylinderGeometry(0.05, 0.08, 6.4, 8), spitM, x, 5.2, z).castShadow = false; }
  // light: a faint warm glow from the lips (daylight leaking in), the rest is up to the flashlight beam
  const leak = new THREE.PointLight("#ffd8b8", p.glow ?? 60, 30, 1.6); leak.position.set(0, 5, 13); root.add(leak);
  place(p, root);
  const bo = p.boneOut ?? 1e9;
  const update = (f: number) => {
    const t = f - bo;
    if (t < 0) { bone.position.copy(bonePos); bone.rotation.set(0.2, Math.sin(f * 0.9) * 0.02, 1.2); }
    else { // pops up and out toward the camera, spinning
      bone.position.set(bonePos.x + t * 0.35, bonePos.y + t * 0.8 - 0.03 * t * t, bonePos.z + t * 0.6);
      bone.rotation.set(0.2 + t * 0.3, t * 0.2, 1.2 + t * 0.5);
    }
    leak.intensity = (p.glow ?? 60) * (p.snap !== undefined && f >= p.snap ? 0 : 1);
  };
  update(0);
  return { object: root, update };
});
