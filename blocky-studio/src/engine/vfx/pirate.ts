// Pirate-story pieces: a three-masted galleon (deck, hull, masts, billowing sails, rigging, flag, cannons), an open
// ocean with rolling waves, shark fins, a firing cannon, coffee beans that fly, fall and roll, and the barista's kit
// (espresso machine, bean sack, paper cups, a latte with art). All are pure functions of the local frame.
//
//   ocean          { y, size, deep, shallow, sky, horizon, sun:[x,y,z], chop, ship:[cx,cz,halfW,halfL] }  rolling sea
//   galleon        { pos, yaw, scale, navy, flag: "skull"|"cup"|"navy", sails: 0..1 (billow), bob }    a whole ship
//   sharkFins      { centre:[x,z], y, radius, count, speed, scale }                                     circling fins
//   cannon         { pos, yaw, scale, f0 (fire), beans: bool, navy }                                    fires at f0
//   beans          { mode: "blast"|"rain"|"pile"|"scatter", ... }                                       coffee beans
//   espressoMachine{ pos, yaw, scale, steam: f0, blast: f0 }                                            chrome machine
//   beanSack       { pos, yaw, scale, open }   cupStack { pos, count, scale }   latte { pos, scale, art: "heart" }
//   fogBank        { pos, size, count, color, opacity }                                                 drifting fog
//   lanterns       { pts: [[x,y,z]...], glow }                                                          warm night lights
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { vfx, type Vfx } from "./index";
import { rng } from "../core/rng";
import { softDiscTexture } from "../tex/textures";

const d2r = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const put = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
};
const rbox = (w: number, h: number, d: number, r = 0.1, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01));
const place = (p: Record<string, any>, o: THREE.Object3D) => { const pos = (p.pos ?? [0, 0, 0]) as number[]; o.position.set(pos[0], pos[1] ?? 0, pos[2]); o.rotation.y = (p.yaw ?? 0) * d2r; o.scale.setScalar(p.scale ?? 1); };
let DISC: THREE.Texture | null = null;
const disc = () => (DISC ??= softDiscTexture(128, 0.0));

// ------------------------------------------------------------------ textures
const cache = new Map<string, THREE.Texture>();
const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, R: () => number) => void, repeat: [number, number] = [1, 1], color = true) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const R = rng(key.length * 131 + w); draw(c.getContext("2d")!, R);
    t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; cache.set(key, t);
  }
  const u = t.clone(); u.repeat.set(...repeat); u.needsUpdate = true; return u;
};
const hex = (c: THREE.Color) => "#" + c.getHexString();
const tint = (base: string, k: number) => hex(new THREE.Color(base).multiplyScalar(k));

/** weathered planks running along u: grain streaks, dark seams, butt joints, nail heads; one tile = 4 x 4 studs */
const plankTex = (base: string, seams = "#1e140c", key = "") => ctex("plank" + base + key, 512, 512, (g, R) => {
  const rows = 8, h = 512 / rows;
  for (let i = 0; i < rows; i++) {
    const k = 0.82 + R() * 0.3, y = i * h; g.fillStyle = tint(base, k); g.fillRect(0, y, 512, h);
    for (let j = 0; j < 46; j++) { // grain
      const yy = y + R() * h; g.strokeStyle = R() < 0.6 ? `rgba(30,18,8,${0.08 + R() * 0.16})` : `rgba(255,236,200,${0.04 + R() * 0.07})`;
      g.lineWidth = 0.6 + R() * 1.4; g.beginPath(); g.moveTo(0, yy); for (let x = 0; x <= 512; x += 64) g.lineTo(x, yy + Math.sin(x * 0.02 + j) * 1.5 + (R() - 0.5) * 1.2); g.stroke();
    }
    for (let k2 = 0; k2 < 3; k2++) { const x = R() * 512; g.fillStyle = `rgba(40,24,12,${0.25 + R() * 0.2})`; g.beginPath(); g.ellipse(x, y + h * (0.3 + R() * 0.4), 5 + R() * 6, 2.5 + R() * 2, 0, 0, Math.PI * 2); g.fill(); } // knots
    const jx = ((i * 197) % 512); g.fillStyle = seams; g.fillRect(jx, y, 3, h); // butt joint
    for (const x of [jx - 10, jx + 12]) for (const yy of [y + h * 0.28, y + h * 0.72]) { g.fillStyle = "rgba(20,16,14,0.85)"; g.beginPath(); g.arc((x + 512) % 512, yy, 2.2, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = seams; g.fillRect(0, y + h - 3, 512, 3); g.fillStyle = "rgba(255,240,210,0.12)"; g.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 26; i++) { const x = R() * 512, y = R() * 512, r = 20 + R() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(20,14,8,${0.08 + R() * 0.1})`); gr.addColorStop(1, "rgba(20,14,8,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } // grime
});
/** greyscale bump for planks: seams sunk, grain lightly raised */
const plankBump = () => ctex("plankbump", 512, 512, (g, R) => {
  g.fillStyle = "#909090"; g.fillRect(0, 0, 512, 512); const h = 64;
  for (let i = 0; i < 8; i++) { for (let j = 0; j < 30; j++) { g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${0.05 + R() * 0.08})`; g.fillRect(0, i * h + R() * h, 512, 1 + R() * 1.5); } g.fillStyle = "#202020"; g.fillRect(0, i * h + h - 3, 512, 3); g.fillRect((i * 197) % 512, i * h, 3, h); }
}, [1, 1], false);

/** a hull side, u along the length (0 stern -> 1 bow), v up from y=-9 to y=7: strakes, wales, a painted band with gun ports */
const hullTex = (navy: boolean) => ctex("galleonHull" + navy, 4096, 1024, (g, R) => {
  const W = 4096, H = 1024, yOf = (y: number) => H - ((y + 9) / 16) * H;      // world y -> pixel row
  const wood = navy ? "#3a2a20" : "#4a3322", band = navy ? "#d6a640" : "#6a4428", upper = navy ? "#1f3550" : "#2c2018";
  g.fillStyle = wood; g.fillRect(0, 0, W, H);
  const strake = 26;
  for (let y = 0; y < H; y += strake) {
    const k = 0.8 + R() * 0.35; g.fillStyle = tint(wood, k); g.fillRect(0, y, W, strake);
    for (let j = 0; j < 24; j++) { g.strokeStyle = `rgba(${R() < 0.6 ? "20,12,6" : "255,230,190"},${0.05 + R() * 0.1})`; g.lineWidth = 1; const yy = y + R() * strake; g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy + (R() - 0.5) * 4); g.stroke(); }
    for (let x = R() * 300; x < W; x += 260 + R() * 300) { g.fillStyle = "rgba(10,6,4,0.7)"; g.fillRect(x, y, 3, strake); }
    g.fillStyle = "rgba(10,6,4,0.6)"; g.fillRect(0, y + strake - 2, W, 2);
  }
  // painted upper works and band
  const paint = (y0: number, y1: number, col: string, a = 0.9) => { g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, yOf(y1), W, yOf(y0) - yOf(y1)); g.globalAlpha = 1; };
  paint(-0.2, 8, upper, navy ? 0.85 : 0.55);
  paint(-3.1, -1.4, band, navy ? 0.95 : 0.6);
  for (let y = yOf(8); y < yOf(-3.2); y += strake) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, y + strake - 2, W, 2); } // keep the strake lines through the paint
  // wales: thick black rubbing strakes
  for (const y of [-3.4, -1.2, 0.0]) { g.fillStyle = "#121010"; g.fillRect(0, yOf(y) - 10, W, 20); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, yOf(y) - 10, W, 3); }
  // gun ports with red lids open above them
  for (let u = 0.16; u < 0.8; u += 0.066) {
    const x = u * W, y = yOf(-1.65), w = 64, h = 60;
    g.fillStyle = navy ? "#8a1e18" : "#5a1c14"; g.fillRect(x - w / 2 - 4, y - h - 52, w + 8, 46); // lid
    g.fillStyle = "#0a0806"; g.fillRect(x - w / 2, y - h, w, h);
    g.strokeStyle = navy ? "#d6a640" : "#3a2414"; g.lineWidth = 5; g.strokeRect(x - w / 2, y - h, w, h);
  }
  // waterline: tar, weed and a wet sheen below y=-5
  const wl = yOf(-4.6); const gr = g.createLinearGradient(0, wl - 30, 0, H); gr.addColorStop(0, "rgba(16,14,10,0)"); gr.addColorStop(0.15, "rgba(16,14,10,0.75)"); gr.addColorStop(0.4, "rgba(40,52,30,0.85)"); gr.addColorStop(1, "rgba(20,26,18,0.95)");
  g.fillStyle = gr; g.fillRect(0, wl - 30, W, H - wl + 30);
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "200,190,160"},${R() * 0.08})`; g.fillRect(R() * W, R() * H, 2 + R() * 30, 1 + R() * 3); } // salt and grime
  for (let i = 0; i < 90; i++) { const x = R() * W, y = yOf(-1) + R() * 300; g.fillStyle = `rgba(230,225,210,${0.04 + R() * 0.06})`; g.fillRect(x, y, 2, 40 + R() * 120); } // salt streaks running down
});

/** canvas sail: vertical cloths with seams, reef band, a darker foot, grime; pirate sails carry patches */
const sailTex = (navy: boolean, seed: number) => ctex("sail" + navy + seed, 512, 512, (g, R) => {
  const base = navy ? "#f2ede0" : "#d9cdb2";
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 10; i++) { g.fillStyle = tint(base, 0.94 + R() * 0.1); g.fillRect(i * 51.2, 0, 51.2, 512); g.fillStyle = "rgba(90,70,40,0.22)"; g.fillRect(i * 51.2, 0, 2, 512); }
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "80,60,30" : "255,250,235"},${R() * 0.06})`; g.fillRect(R() * 512, R() * 512, 2, 1); }
  g.fillStyle = "rgba(90,70,40,0.25)"; g.fillRect(0, 92, 512, 3); for (let x = 12; x < 512; x += 26) { g.fillStyle = "#5a4630"; g.fillRect(x, 86, 3, 14); } // reef points
  const foot = g.createLinearGradient(0, 380, 0, 512); foot.addColorStop(0, "rgba(70,50,25,0)"); foot.addColorStop(1, `rgba(70,50,25,${navy ? 0.15 : 0.32})`); g.fillStyle = foot; g.fillRect(0, 380, 512, 132);
  if (!navy) for (let i = 0; i < 3; i++) { const x = 40 + R() * 400, y = 140 + R() * 300, w = 40 + R() * 50, h = 30 + R() * 50; g.fillStyle = tint(base, 0.8 + R() * 0.15); g.fillRect(x, y, w, h); g.strokeStyle = "rgba(60,40,20,0.5)"; g.setLineDash([4, 4]); g.lineWidth = 1.5; g.strokeRect(x, y, w, h); g.setLineDash([]); }
  g.strokeStyle = "rgba(80,60,35,0.6)"; g.lineWidth = 7; g.strokeRect(0, 0, 512, 512); // bolt rope
});

const flagTex = (kind: string) => ctex("flag" + kind, 512, 320, (g) => {
  if (kind === "navy") {
    g.fillStyle = "#1c2f5a"; g.fillRect(0, 0, 512, 320);
    g.fillStyle = "#e8e2d0"; g.fillRect(0, 140, 512, 40); g.fillRect(150, 0, 40, 320);
    g.fillStyle = "#d6a640"; g.beginPath(); g.arc(170, 160, 26, 0, Math.PI * 2); g.fill();
    return;
  }
  g.fillStyle = "#141414"; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "#efe9dc"; g.strokeStyle = "#efe9dc";
  if (kind === "cup") { // a white coffee cup with steam over crossed bones
    g.lineWidth = 22; g.lineCap = "round";
    g.beginPath(); g.moveTo(150, 270); g.lineTo(362, 120); g.stroke(); g.beginPath(); g.moveTo(150, 120); g.lineTo(362, 270); g.stroke();
    g.beginPath(); g.moveTo(186, 120); g.lineTo(326, 120); g.lineTo(306, 250); g.lineTo(206, 250); g.closePath(); g.fill();
    g.lineWidth = 16; g.beginPath(); g.arc(330, 170, 30, -1.2, 1.3); g.stroke();
    g.lineWidth = 9; for (const x of [222, 256, 290]) { g.beginPath(); g.moveTo(x, 104); g.bezierCurveTo(x - 16, 84, x + 16, 70, x, 46); g.stroke(); }
    g.fillStyle = "#141414"; g.beginPath(); g.ellipse(256, 165, 22, 30, 0, 0, Math.PI * 2); g.fill(); // a bean on the cup
    g.strokeStyle = "#efe9dc"; g.lineWidth = 4; g.beginPath(); g.moveTo(256, 140); g.bezierCurveTo(246, 160, 266, 172, 256, 192); g.stroke();
  } else { // skull and crossbones
    g.lineWidth = 24; g.lineCap = "round";
    g.beginPath(); g.moveTo(150, 280); g.lineTo(362, 150); g.stroke(); g.beginPath(); g.moveTo(150, 150); g.lineTo(362, 280); g.stroke();
    g.beginPath(); g.arc(256, 130, 70, 0, Math.PI * 2); g.fill(); g.fillRect(214, 160, 84, 60);
    g.fillStyle = "#141414"; g.beginPath(); g.arc(230, 130, 18, 0, Math.PI * 2); g.arc(282, 130, 18, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(256, 150); g.lineTo(246, 172); g.lineTo(266, 172); g.fill();
    for (let x = 222; x < 300; x += 16) g.fillRect(x, 196, 4, 22);
  }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; g.fillRect(Math.random() * 512, Math.random() * 320, 3, 1); }
});

// ------------------------------------------------------------------ a cheap studio environment for metals
let ENV: THREE.CubeTexture | null = null;
export const studioEnv = () => {
  if (ENV) return ENV;
  const face = (top: string, mid: string, bottom: string, strip = false) => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, top); gr.addColorStop(0.5, mid); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    if (strip) { g.fillStyle = "#ffffff"; g.fillRect(20, 30, 88, 26); }
    return c;
  };
  const side = (s: boolean) => face("#cfe0f2", "#8a9aac", "#3a3430", s);
  ENV = new THREE.CubeTexture([side(true), side(false), face("#f4f8ff", "#e8f0fa", "#dce6f2"), face("#2a2420", "#2a2420", "#2a2420"), side(true), side(false)]);
  ENV.colorSpace = THREE.SRGBColorSpace; ENV.needsUpdate = true;
  return ENV;
};
const steel = (rough = 0.18, color = "#e6e9ee") => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMap: studioEnv(), envMapIntensity: 1.1 });
const iron = () => new THREE.MeshStandardMaterial({ color: "#1c1c1e", metalness: 0.7, roughness: 0.5, envMap: studioEnv(), envMapIntensity: 0.22 });
const std = (color: string, rough = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });

// ================================================================== the ocean
vfx.add("ocean", (p) => {
  const size = p.size ?? 2400, seg = p.segments ?? 280, y0 = p.y ?? -5;
  const sun = new THREE.Vector3(...((p.sun ?? [-0.55, 0.62, 0.45]) as [number, number, number])).normalize();
  const ship = (p.ship ?? [0, 0, 0, 0]) as number[];
  const mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uT: { value: 0 }, uChop: { value: p.chop ?? 1 },
      uDeep: { value: new THREE.Color(p.deep ?? "#05324a") }, uShallow: { value: new THREE.Color(p.shallow ?? "#1f8c94") },
      uSky: { value: new THREE.Color(p.sky ?? "#5f97d6") }, uHorizon: { value: new THREE.Color(p.horizon ?? "#cfe2f0") },
      uSunDir: { value: sun }, uSunCol: { value: new THREE.Color(p.sunColor ?? "#fff2dc").multiplyScalar(p.sunGain ?? 5) },
      uFoam: { value: new THREE.Color(p.foam ?? "#f4f8f8") }, uShip: { value: new THREE.Vector4(ship[0], ship[1], ship[2], ship[3]) },
    }]),
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      uniform float uT, uChop; varying vec3 vW; varying vec3 vN; varying float vH;
      // Gerstner waves: (dir.x, dir.y, wavelength, steepness)
      vec3 wave(vec4 w, vec3 p, inout vec3 tan, inout vec3 bin, float amp) {
        float k = 6.28318 / w.z, c = sqrt(9.8 / k), a = w.w / k * amp; vec2 d = normalize(w.xy);
        float f = k * (dot(d, p.xz) - c * uT);
        tan += vec3(-d.x * d.x * (w.w * amp * sin(f)), d.x * (w.w * amp * cos(f)), -d.x * d.y * (w.w * amp * sin(f)));
        bin += vec3(-d.x * d.y * (w.w * amp * sin(f)), d.y * (w.w * amp * cos(f)), -d.y * d.y * (w.w * amp * sin(f)));
        return vec3(d.x * (a * cos(f)), a * sin(f), d.y * (a * cos(f)));
      }
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.0)).xyz; vec3 g = p; vec3 tan = vec3(1, 0, 0), bin = vec3(0, 0, 1);
        float fade = smoothstep(1400.0, 300.0, length(p.xz - cameraPosition.xz));
        float amp = uChop * fade;
        g += wave(vec4(1.0, 0.35, 62.0, 0.16), p, tan, bin, amp);
        g += wave(vec4(0.7, 1.0, 34.0, 0.14), p, tan, bin, amp);
        g += wave(vec4(-0.4, 1.0, 19.0, 0.12), p, tan, bin, amp);
        g += wave(vec4(1.0, -0.6, 11.0, 0.10), p, tan, bin, amp);
        g += wave(vec4(0.2, -1.0, 6.5, 0.07), p, tan, bin, amp);
        vH = g.y - p.y; vN = normalize(cross(bin, tan)); vW = g;
        vec4 mvPosition = viewMatrix * vec4(g, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uT; uniform vec3 uDeep, uShallow, uSky, uHorizon, uSunDir, uSunCol, uFoam; uniform vec4 uShip;
      varying vec3 vW; varying vec3 vN; varying float vH;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
      void main() {
        vec3 V = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW);
        // fine ripples as a normal perturbation, faded with distance
        vec2 q = vW.xz * 0.45; float e = 0.06;
        float r0 = fbm(q + vec2(uT * 0.35, uT * 0.2)) + 0.5 * fbm(q * 2.3 - vec2(uT * 0.5, -uT * 0.3));
        float rx = fbm(q + vec2(e, 0) + vec2(uT * 0.35, uT * 0.2)) + 0.5 * fbm((q + vec2(e, 0)) * 2.3 - vec2(uT * 0.5, -uT * 0.3));
        float rz = fbm(q + vec2(0, e) + vec2(uT * 0.35, uT * 0.2)) + 0.5 * fbm((q + vec2(0, e)) * 2.3 - vec2(uT * 0.5, -uT * 0.3));
        float rip = 0.55 * smoothstep(260.0, 10.0, dist);
        vec3 N = normalize(vN + vec3(-(rx - r0) / e, 0.0, -(rz - r0) / e) * rip * 0.35);
        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 R = reflect(-V, N);
        vec3 sky = mix(uHorizon, uSky, smoothstep(0.0, 0.45, R.y));
        float sss = pow(max(dot(V, -uSunDir), 0.0), 3.0) * 0.4 + max(vH, 0.0) * 0.35;
        vec3 body = mix(uDeep, uShallow, clamp(sss + 0.15 * (1.0 - N.y) * 6.0, 0.0, 1.0));
        body *= 0.55 + 0.45 * max(dot(N, uSunDir), 0.0);
        vec3 col = mix(body, sky, fres);
        float spec = pow(max(dot(R, uSunDir), 0.0), 600.0) * 3.0 + pow(max(dot(R, uSunDir), 0.0), 60.0) * 0.12;
        col += uSunCol * spec;
        // foam: on steep crests, streaky, and in a band hugging the ship's hull
        float fn = fbm(vW.xz * 0.18 + vec2(uT * 0.05, -uT * 0.07));
        float crest = smoothstep(0.95, 1.6, vH + fn * 1.2) * smoothstep(0.35, 0.8, fn);
        float shipD = 1e3;
        if (uShip.z > 0.0) { vec2 d = (vW.xz - uShip.xy) / uShip.zw; shipD = (length(d) - 1.0) * min(uShip.z, uShip.w); }
        float hug = (1.0 - smoothstep(0.0, 3.5, shipD)) * smoothstep(-1.0, 0.0, shipD) * (0.45 + 0.55 * fbm(vW.xz * 0.6 + uT * 0.4));
        float foam = clamp(crest * 0.75 + hug, 0.0, 1.0);
        col = mix(col, uFoam * (0.7 + 0.3 * max(dot(N, uSunDir), 0.0)), foam);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  // denser rings near the centre: squeeze the grid toward the middle so close waves are smooth
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / (size / 2), z = pos.getZ(i) / (size / 2); pos.setXYZ(i, Math.sign(x) * x * x * (size / 2), 0, Math.sign(z) * z * z * (size / 2)); }
  const m = new THREE.Mesh(geo, mat); m.position.set(p.x ?? 0, y0, p.z ?? 0); m.frustumCulled = false; m.receiveShadow = false;
  return { object: m, update: (f) => { mat.uniforms.uT.value = f / 30 + (p.t0 ?? 0); } };
});
/** height of the long swell at (x, z) and time t, close enough to the shader's two biggest waves to float things on it */
export const swell = (x: number, z: number, t: number, chop = 1) => {
  let y = 0;
  for (const [dx, dz, L, st] of [[1.0, 0.35, 62, 0.16], [0.7, 1.0, 34, 0.14], [-0.4, 1.0, 19, 0.12]] as const) {
    const k = 6.28318 / L, c = Math.sqrt(9.8 / k), l = Math.hypot(dx, dz); y += (st / k) * chop * Math.sin(k * ((dx * x + dz * z) / l - c * t));
  }
  return y;
};

// ================================================================== the galleon
// Deck at y=0, bow toward +Z, length 54 (z -27..27), beam 15. Sea level sits at y=-5. Built once per shot.
const L = 54, HALF = 7.5, KEEL = -9;
const halfW = (u: number) => HALF * (u < 0.62 ? 0.8 + 0.2 * sstep(0, 0.32, u) : Math.sqrt(Math.max(0, 1 - ((u - 0.62) / 0.38) ** 2)) * (1 - 0.06 * (u - 0.62)));
const topY = (u: number) => 1.9 + 4.6 * sstep(0.26, 0.0, u) + 2.2 * sstep(0.78, 1.0, u);
const keelY = (u: number) => KEEL + 6.5 * sstep(0.84, 1.0, u) + 1.5 * sstep(0.08, 0.0, u);
const prof = (v: number) => Math.pow(Math.sin(clamp01(v * 1.22) * Math.PI / 2), 0.62) * (1 - 0.09 * sstep(0.8, 1.0, v));
const zOf = (u: number) => (u - 0.5) * L;
/** x of the hull's outer skin at length u and height y */
export const hullX = (u: number, y: number) => { const kb = keelY(u), tp = topY(u); return halfW(u) * prof((y - kb) / (tp - kb)); };
/** where a person can stand: half width of the main deck at z (minus the bulwark) */
export const deckHalf = (z: number) => Math.max(0, hullX(clamp01(z / L + 0.5), 0) - 0.45);

const hullSide = (sx: number, inner: boolean) => {
  const U = 90, V = inner ? 6 : 40, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const u = 0.004 + 0.992 * (i / U), kb = keelY(u), tp = topY(u);
    const y = inner ? (j / V) * tp : kb + (tp - kb) * (j / V);
    const x = sx * (hullX(u, y) - (inner ? 0.42 : 0));
    pos.push(x, y, zOf(u)); uv.push(inner ? zOf(u) / 4 : u, inner ? y / 4 : (y + 9) / 16);
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; const flip = (sx > 0) !== inner; if (flip) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};

/** a sail hanging under a yard: w wide at the head, wf at the foot, h tall; billowed forward (+z) */
type Sail = { mesh: THREE.Mesh; base: Float32Array; w: number; h: number; ph: number };
const makeSail = (w: number, wf: number, h: number, m: THREE.Material, ph: number): Sail => {
  const geo = new THREE.PlaneGeometry(1, 1, 14, 12), pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) + 0.5, v = 0.5 - pos.getY(i); pos.setXYZ(i, (u - 0.5) * (w + (wf - w) * v), -v * h, 0); }
  const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true;
  return { mesh, base: Float32Array.from(pos.array as Float32Array), w, h, ph };
};
const billow = (s: Sail, f: number, amt: number) => {
  const pos = s.mesh.geometry.attributes.position as THREE.BufferAttribute, b = s.base;
  for (let i = 0; i < pos.count; i++) {
    const x = b[i * 3], y = b[i * 3 + 1], u = x / s.w + 0.5, v = -y / s.h;
    const bulge = Math.sin(Math.PI * clamp01(u)) * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.08)) * s.w * 0.16 * amt;
    const flutter = Math.sin(f * 0.21 + u * 5 + v * 3 + s.ph) * 0.05 * amt + Math.sin(f * 0.37 + v * 7 + s.ph) * 0.03 * amt * v;
    pos.setZ(i, bulge * (1 + 0.04 * Math.sin(f * 0.09 + s.ph)) + flutter);
  }
  pos.needsUpdate = true; s.mesh.geometry.computeVertexNormals();
};

/** a cannon on its carriage, barrel along +z; muzzle at about (0, 1.15, 2.6) */
export const buildCannon = (navy = false) => {
  const g = new THREE.Group(), barrel = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: plankTex(navy ? "#7a2a22" : "#5a3e28", "#1a100a", "c"), roughness: 0.8 });
  put(g, rbox(1.3, 0.55, 2.6, 0.06), wood, 0, 0.55, -0.2);
  for (const sx of [-1, 1]) {
    put(g, rbox(0.22, 1.0, 2.4, 0.05), wood, sx * 0.56, 0.95, -0.25);
    for (const z of [0.7, -1.1]) { const wh = put(g, new THREE.CylinderGeometry(0.38, 0.38, 0.22, 20), wood, sx * 0.72, 0.38, z, 0, 0, Math.PI / 2); void wh; put(g, new THREE.CylinderGeometry(0.09, 0.09, 0.26, 8), iron(), sx * 0.72, 0.38, z, 0, 0, Math.PI / 2); }
  }
  const prof2 = [[0, -1.6], [0.42, -1.6], [0.5, -1.45], [0.5, -1.2], [0.44, -1.1], [0.46, -0.5], [0.4, 0.2], [0.36, 1.4], [0.42, 1.55], [0.42, 1.75], [0.3, 1.8], [0.2, 1.8], [0.2, 1.3]] as const;
  const lathe = new THREE.LatheGeometry(prof2.map(([r, y]) => new THREE.Vector2(r, y)), 28); lathe.rotateX(Math.PI / 2);
  put(barrel, lathe, iron());
  put(barrel, new THREE.SphereGeometry(0.22, 12, 10), iron(), 0, 0, -1.75); // cascabel
  put(barrel, new THREE.CylinderGeometry(0.1, 0.1, 1.35, 10), iron(), 0, 0, -0.3, 0, 0, Math.PI / 2); // trunnions
  const bore = put(barrel, new THREE.CircleGeometry(0.19, 20), std("#050505", 1), 0, 0, 1.81); bore.castShadow = false;
  barrel.position.set(0, 1.25, 0.2); barrel.rotation.x = -0.05; g.add(barrel);
  g.userData.barrel = barrel;
  return g;
};

export const buildGalleon = (p: Record<string, any>, seed: number) => {
  const navy = !!p.navy, root = new THREE.Group(), R = rng(seed + 77);
  const sails: Sail[] = [];
  const hullM = new THREE.MeshStandardMaterial({ map: hullTex(navy), roughness: 0.78, bumpMap: plankBump(), bumpScale: 0.6 });
  const innerM = new THREE.MeshStandardMaterial({ map: plankTex(navy ? "#8a3428" : "#7a5a3c", "#2a1a10", "in"), roughness: 0.82, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) { put(root, hullSide(sx, false), hullM); put(root, hullSide(sx, true), innerM); }
  // cap rail along the top edge
  for (const sx of [-1, 1]) {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const u = 0.006 + 0.988 * (i / 40), tp = topY(u); pts.push(new THREE.Vector3(sx * (hullX(u, tp) - 0.2), tp + 0.08, zOf(u))); }
    put(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.26, 8), std(navy ? "#d6a640" : "#2a1a10", 0.6));
  }
  // main deck: planks along z
  const deckShape = new THREE.Shape(); const N = 60;
  for (let i = 0; i <= N; i++) { const u = 0.004 + 0.992 * (i / N); const x = hullX(u, 0) - 0.3; if (i === 0) deckShape.moveTo(-x, zOf(u)); else deckShape.lineTo(-x, zOf(u)); }
  for (let i = N; i >= 0; i--) { const u = 0.004 + 0.992 * (i / N); deckShape.lineTo(hullX(u, 0) - 0.3, zOf(u)); }
  const deckGeo = new THREE.ShapeGeometry(deckShape); deckGeo.rotateX(Math.PI / 2);
  const dp = deckGeo.attributes.position as THREE.BufferAttribute, duv = deckGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < dp.count; i++) { dp.setY(i, 0); duv.setXY(i, dp.getZ(i) / 4, dp.getX(i) / 4); } // planks run along z
  const deckTex = plankTex(navy ? "#b89a74" : "#9c7a56", "#2a1c10", "deck"); deckTex.rotation = 0;
  const deck = put(root, deckGeo, new THREE.MeshStandardMaterial({ map: deckTex, bumpMap: plankBump(), bumpScale: 0.8, roughness: 0.85, side: THREE.DoubleSide }));
  deck.castShadow = false;
  // stern transom with a gallery of glowing windows
  {
    const u = 0.004, tp = topY(u), kb = keelY(u), sh = new THREE.Shape();
    for (let j = 0; j <= 20; j++) { const y = kb + (tp - kb) * j / 20; const x = hullX(u, y); if (j === 0) sh.moveTo(x, y); else sh.lineTo(x, y); }
    for (let j = 20; j >= 0; j--) { const y = kb + (tp - kb) * j / 20; sh.lineTo(-hullX(u, y), y); }
    const tr = put(root, new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ map: plankTex(navy ? "#1f3550" : "#3a2818", "#0c0806", "tr"), roughness: 0.8, side: THREE.DoubleSide }), 0, 0, zOf(u) - 0.02);
    void tr;
    const glass = std("#ffcf7a", 0.3, { emissive: "#ffb24a", emissiveIntensity: p.night ? 1.6 : 0.25 });
    for (let i = -2; i <= 2; i++) { put(root, new THREE.BoxGeometry(0.9, 1.2, 0.1), glass, i * 1.4, 2.6, zOf(u) - 0.12); put(root, new THREE.BoxGeometry(1.1, 1.4, 0.08), std("#d6a640", 0.5), i * 1.4, 2.6, zOf(u) - 0.08); }
    put(root, new THREE.BoxGeometry(hullX(u, 4) * 2, 0.3, 0.6), std("#d6a640", 0.5), 0, 4.0, zOf(u) - 0.2);
  }
  // quarterdeck (stern) and forecastle (bow): raised decks with a front bulkhead and a baluster rail
  const raised = (z0: number, z1: number, h: number, front: number) => {
    const g = new THREE.Group(); root.add(g);
    const w = Math.min(hullX(clamp01(z0 / L + 0.5), h), hullX(clamp01(z1 / L + 0.5), h)) * 2 + 0.6;
    const topM = new THREE.MeshStandardMaterial({ map: plankTex(navy ? "#b89a74" : "#9c7a56", "#2a1c10", "deck"), roughness: 0.85 });
    const shp = new THREE.Shape(); const n = 30;
    for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, x = hullX(clamp01(z / L + 0.5), h) - 0.3; if (i === 0) shp.moveTo(-x, z); else shp.lineTo(-x, z); }
    for (let i = n; i >= 0; i--) { const z = z0 + (z1 - z0) * i / n; shp.lineTo(hullX(clamp01(z / L + 0.5), h) - 0.3, z); }
    const sg = new THREE.ShapeGeometry(shp); sg.rotateX(Math.PI / 2); const sp2 = sg.attributes.position as THREE.BufferAttribute, su = sg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < sp2.count; i++) { sp2.setY(i, h); su.setXY(i, sp2.getZ(i) / 4, sp2.getX(i) / 4); }
    topM.side = THREE.DoubleSide; put(g, sg, topM);
    const bw = hullX(clamp01(front / L + 0.5), h) * 2 - 0.5;
    const bulk = put(g, new THREE.BoxGeometry(bw, h, 0.3), new THREE.MeshStandardMaterial({ map: plankTex(navy ? "#8a3428" : "#6a4a30", "#1a100a", "bh", ), roughness: 0.8 }), 0, h / 2, front);
    void bulk;
    const dir = Math.sign(front - (z0 + z1) / 2);
    const door = std("#2a1a10", 0.7); put(g, new THREE.BoxGeometry(1.6, Math.min(2.6, h - 0.3), 0.1), door, 0, Math.min(2.6, h - 0.3) / 2, front + dir * 0.17);
    for (const sx of [-1, 1]) put(g, new THREE.BoxGeometry(0.9, 0.8, 0.1), std("#ffcf7a", 0.3, { emissive: "#ffb24a", emissiveIntensity: p.night ? 1.4 : 0.1 }), sx * 2.8, h * 0.6, front + dir * 0.17);
    // rail and balusters along the front edge
    put(g, new THREE.BoxGeometry(bw, 0.18, 0.3), std("#2a1a10", 0.6), 0, h + 1.15, front);
    for (let x = -bw / 2 + 0.3; x <= bw / 2 - 0.3; x += 0.55) put(g, new THREE.CylinderGeometry(0.07, 0.09, 1.1, 8), std(navy ? "#e8e2d0" : "#5a3e28", 0.6), x, h + 0.55, front);
    void w;
    return g;
  };
  const QZ = -15.5, QH = 3.4, FZ = 19.5, FH = 2.4;
  raised(-L / 2 + 0.3, QZ, QH, QZ);
  raised(FZ, L / 2 - 4, FH, FZ);
  // stairs up to the quarterdeck on both sides
  for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) put(root, new THREE.BoxGeometry(1.4, 0.16, 0.55), std("#6a4a30", 0.8), sx * 5.0, (i + 1) * QH / 8, QZ + 2.6 - i * 0.38);
  // the ship's wheel
  {
    const wh = new THREE.Group(); wh.position.set(0, QH + 2.4, QZ - 7.6); root.add(wh);
    const wd = std("#6a4428", 0.6);
    put(wh, new THREE.TorusGeometry(1.0, 0.08, 8, 32), wd); put(wh, new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12), std("#c9a23a", 0.4), 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; put(wh, new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), wd, 0, 0, 0, 0, 0, a); }
    put(root, rbox(0.6, 2.4, 0.6, 0.08), wd, 0, QH + 1.2, QZ - 7.9);
  }
  // masts, tops, yards and sails
  const mastM = new THREE.MeshStandardMaterial({ map: plankTex("#6e5034", "#2e1e10", "mast"), roughness: 0.7 }), ropeM = std("#2a2018", 0.9);
  const sailM = new THREE.MeshStandardMaterial({ map: sailTex(navy, 0), roughness: 0.92, side: THREE.DoubleSide, color: "#ffffff" });
  const sailM2 = new THREE.MeshStandardMaterial({ map: sailTex(navy, 1), roughness: 0.92, side: THREE.DoubleSide });
  const masts: [number, number, number, number][] = [[13, 0, 33, 15], [-1, 0, 40, 18], [-18, QH, 26, 11]];  // z, base y, height, main yard length
  const mastTops: THREE.Vector3[] = [];
  masts.forEach(([z, y0, H, Y], mi) => {
    const m = put(root, new THREE.CylinderGeometry(0.32, 0.62, H, 16), mastM, 0, y0 + H / 2, z);
    { const uvA = m.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uvA.count; i++) uvA.setY(i, uvA.getY(i) * H / 3); }
    for (let k = 1; k < 6; k++) put(root, new THREE.CylinderGeometry(0.64 - k * 0.05, 0.64 - k * 0.05, 0.25, 16), iron(), 0, y0 + k * H / 7, z); // iron bands
    const topH = y0 + H * 0.55; put(root, new THREE.CylinderGeometry(1.6, 1.5, 0.3, 20), std("#5a3e28", 0.8), 0, topH, z); // fighting top
    mastTops.push(new THREE.Vector3(0, y0 + H, z));
    const yards = [[topH - 0.8, Y, 0.95, 7.2], [topH + H * 0.2, Y * 0.78, 0.92, 7.0], [topH + H * 0.38, Y * 0.55, 0.9, 4.6]];
    yards.forEach(([yy, len, kf, sh], yi) => {
      put(root, new THREE.CylinderGeometry(0.16, 0.24, len, 10), mastM, 0, yy, z + 0.6, 0, 0, Math.PI / 2);
      if (p.furl) { put(root, new THREE.CylinderGeometry(0.34, 0.34, len * 0.9, 10), sailM, 0, yy - 0.3, z + 0.6, 0, 0, Math.PI / 2); return; }
      const s = makeSail(len * 0.96, len * kf, sh * (mi === 2 ? 0.9 : 1), (yi + mi) % 2 ? sailM2 : sailM, R() * 6);
      s.mesh.position.set(0, yy - 0.2, z + 0.75); root.add(s.mesh); sails.push(s);
    });
    // shrouds with ratlines down to the rails, and a stay forward
    for (const sx of [-1, 1]) {
      const a = new THREE.Vector3(sx * 0.4, topH, z), rails: THREE.Vector3[] = [];
      for (let k = 0; k < 4; k++) { const zz = z - 1.5 + k * 0.9, u = clamp01(zz / L + 0.5); rails.push(new THREE.Vector3(sx * (hullX(u, topY(u)) + 0.15), topY(u) + 0.1, zz)); }
      for (const b of rails) { const d = new THREE.Vector3().subVectors(a, b), c = put(root, new THREE.CylinderGeometry(0.045, 0.045, d.length(), 5), ropeM, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = false; }
      for (let t = 0.1; t < 0.95; t += 0.07) { // ratlines across the shrouds
        const p0 = rails[0].clone().lerp(a, t), p1 = rails[3].clone().lerp(a, t), d = new THREE.Vector3().subVectors(p1, p0);
        const c = put(root, new THREE.CylinderGeometry(0.03, 0.03, d.length(), 4), ropeM, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = false;
      }
    }
  });
  // stays: mast tops forward to the next mast / bowsprit, and the bowsprit itself
  const bowTip = new THREE.Vector3(0, topY(1) + 4.5, L / 2 + 10);
  { const b0 = new THREE.Vector3(0, topY(0.97) - 0.5, L / 2 - 2), d = new THREE.Vector3().subVectors(bowTip, b0); const bs = put(root, new THREE.CylinderGeometry(0.2, 0.42, d.length(), 10), mastM, (b0.x + bowTip.x) / 2, (b0.y + bowTip.y) / 2, (b0.z + bowTip.z) / 2); bs.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }
  const stays: [THREE.Vector3, THREE.Vector3][] = [[mastTops[0], bowTip], [mastTops[1], new THREE.Vector3(0, 20, 13)], [mastTops[2], new THREE.Vector3(0, 22, -1)], [new THREE.Vector3(0, 18, 13), bowTip]];
  for (const [a, b] of stays) { const d = new THREE.Vector3().subVectors(b, a); const c = put(root, new THREE.CylinderGeometry(0.06, 0.06, d.length(), 5), ropeM, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = false; }
  // jib sail on the forestay
  if (!p.furl) {
    const a = new THREE.Vector3(0, 22, 13.5), b = bowTip.clone().add(new THREE.Vector3(0, -0.4, -1)), c = new THREE.Vector3(0, topY(0.95) + 1, L / 2 - 1);
    const jg = new THREE.BufferGeometry(); jg.setAttribute("position", new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], 3)); jg.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 0, 0, 0], 2)); jg.computeVertexNormals();
    put(root, jg, sailM2);
  }
  // flag at the main mast head
  const flagGeo = new THREE.PlaneGeometry(5, 3.2, 16, 8); flagGeo.translate(2.5, 0, 0);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex(p.flag ?? (navy ? "navy" : "skull")), roughness: 0.85, side: THREE.DoubleSide }));
  flag.position.copy(mastTops[1]).add(new THREE.Vector3(0, -1.0, 0)); flag.rotation.y = -Math.PI / 2; flag.castShadow = true; root.add(flag);
  const flagBase = Float32Array.from(flagGeo.attributes.position.array as Float32Array);
  // deck cannons along both sides (barrels through the painted ports), barrels, crates, coiled rope, a lantern
  const cannons: THREE.Group[] = [];
  for (const sx of [-1, 1]) for (const z of (p.cannonsAt ?? [-10, -4.5, 6.5, 12]) as number[]) {
    const c = buildCannon(navy); c.position.set(sx * (deckHalf(z) - 2.5), 0, z); c.rotation.y = sx * Math.PI / 2; root.add(c); cannons.push(c);
  }
  const barrelM = new THREE.MeshStandardMaterial({ map: plankTex("#7a5634", "#2a1a10", "brl"), roughness: 0.75 });
  const barrel = (x: number, z: number, s = 1, y = 0) => { const g = new THREE.Group(); const prof3 = [[0, 0], [0.62, 0], [0.72, 0.4], [0.76, 0.75], [0.72, 1.1], [0.62, 1.5], [0, 1.5]].map(([r, h]) => new THREE.Vector2(r, h)); put(g, new THREE.LatheGeometry(prof3, 20), barrelM); for (const h of [0.2, 0.55, 0.95, 1.3]) put(g, new THREE.TorusGeometry(h < 0.4 || h > 1.2 ? 0.67 : 0.75, 0.035, 6, 24), iron(), 0, h, 0, Math.PI / 2); g.position.set(x, y, z); g.scale.setScalar(s); root.add(g); return g; };
  for (const [x, z, s] of (p.barrels ?? [[5.0, 3.0, 1.1], [5.6, 4.4, 1.0], [4.6, 4.6, 0.95], [-5.2, -7.5, 1.1], [-5.6, -6.1, 1.0]]) as number[][]) barrel(x, z, s);
  const crateM = new THREE.MeshStandardMaterial({ map: plankTex("#a07a50", "#3a2616", "crate"), roughness: 0.8 });
  for (const [x, z, s, r] of (p.crates ?? [[-5.0, 8.5, 1.2, 10], [-5.2, 10.2, 1.0, -8], [-4.4, 9.3, 0.8, 30]]) as number[][]) { put(root, rbox(1.6 * s, 1.4 * s, 1.6 * s, 0.05), crateM, x, 0.7 * s + (s < 0.9 ? 1.4 : 0), z, 0, r * d2r); }
  for (const [x, z] of [[2.6, -12], [-3.2, 16]] as const) for (let k = 0; k < 4; k++) put(root, new THREE.TorusGeometry(0.75 - k * 0.12, 0.12, 6, 20), std("#a8885a", 0.95), x, 0.12 + k * 0.22, z, Math.PI / 2);
  // lanterns: hung on the bulkheads
  const lamps: THREE.PointLight[] = [];
  for (const [x, y, z] of [[-2.6, 2.8, QZ + 0.3], [2.6, 2.8, QZ + 0.3], [0, FH + 2.4, FZ - 0.3]] as const) {
    put(root, rbox(0.4, 0.6, 0.4, 0.05), std("#2a2420", 0.5), x, y, z);
    put(root, new THREE.BoxGeometry(0.3, 0.42, 0.3), std("#ffd890", 0.3, { emissive: "#ffb04a", emissiveIntensity: p.night ? 3 : 0.4 }), x, y, z);
    if (p.night) { const l = new THREE.PointLight("#ffb060", 60, 22, 1.6); l.position.set(x, y, z + (z < 0 ? 0.6 : -0.6)); root.add(l); lamps.push(l); }
  }
  // the plank: a board out over the side at the rail, for walking
  if (p.plank) {
    const [pz, side, len] = p.plank as [number, number, number], u = clamp01(pz / L + 0.5), y = topY(u) + 0.05, x0 = side * (hullX(u, y) - 1.0);
    put(root, new THREE.BoxGeometry(len, 0.18, 1.3), new THREE.MeshStandardMaterial({ map: plankTex("#b08a60", "#3a2616", "plk", ), roughness: 0.8 }), x0 + side * len / 2, y, pz);
    put(root, new THREE.BoxGeometry(0.4, y, 0.4), std("#5a3e28", 0.8), x0 - side * 0.4, y / 2, pz); // a crate step
  }
  root.userData.cannons = cannons;
  const update = (f: number) => {
    for (const s of sails) billow(s, f, p.sails ?? 1);
    const fp = flag.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fp.count; i++) { const x = flagBase[i * 3], y = flagBase[i * 3 + 1]; fp.setZ(i, Math.sin(x * 1.3 - f * 0.35) * 0.35 * (x / 5) + Math.sin(y * 2 + x - f * 0.2) * 0.08); }
    fp.needsUpdate = true; flag.geometry.computeVertexNormals();
    for (const l of lamps) l.intensity = 55 + 8 * Math.sin(f * 0.5 + l.position.x);
  };
  return { root, update, sails };
};

vfx.add("galleon", (p, seed) => {
  const holder = new THREE.Group(), g = buildGalleon(p, seed); holder.add(g.root);
  const pos = (p.pos ?? [0, 0, 0]) as number[], s = p.scale ?? 1, yaw = (p.yaw ?? 0) * d2r, path = p.path as { f: number; pos: [number, number] }[] | undefined;
  holder.scale.setScalar(s);
  const update = (f: number) => {
    let x = pos[0], z = pos[2];
    if (path && path.length > 1) { for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; const u = clamp01((f - a.f) / Math.max(1, b.f - a.f)); x = a.pos[0] + (b.pos[0] - a.pos[0]) * u; z = a.pos[1] + (b.pos[1] - a.pos[1]) * u; if (f < b.f) break; } }
    const bob = p.bob ?? 1, t = f / 30 + (p.t0 ?? 0);
    holder.position.set(x, (pos[1] ?? 0) + swell(x, z, t) * 0.5 * bob, z);
    holder.rotation.set(Math.sin(t * 0.7 + seed) * 0.02 * bob, yaw, Math.sin(t * 0.55 + seed * 0.3) * 0.035 * bob);
    g.update(f);
  };
  update(0);
  return { object: holder, update };
});

// ================================================================== sharks
const finGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.9, 0); s.quadraticCurveTo(-0.2, 0.6, 0.25, 1.9); s.quadraticCurveTo(0.2, 0.9, 0.8, 0); s.lineTo(-0.9, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 16 }); g.translate(0, -0.25, -0.06); g.rotateY(Math.PI / 2); return g;
})();
vfx.add("sharkFins", (p, seed) => {
  const root = new THREE.Group(), R = rng(seed + 5), c = (p.centre ?? [0, 0]) as number[], y0 = p.y ?? -5, rad = p.radius ?? 9, n = p.count ?? 3, sp = p.speed ?? 0.02, S = p.scale ?? 1.4;
  const finM = new THREE.MeshStandardMaterial({ color: "#5a6670", roughness: 0.45, metalness: 0.05 });
  const bodyM = new THREE.MeshBasicMaterial({ color: "#0a1c28", transparent: true, opacity: 0.45, depthWrite: false });
  const foamM = new THREE.MeshBasicMaterial({ map: disc(), color: "#ffffff", transparent: true, opacity: 0.6, depthWrite: false });
  const sharks = Array.from({ length: n }, (_, i) => {
    const g = new THREE.Group(); root.add(g);
    const fin = put(g, finGeo, finM); fin.scale.setScalar(S);
    const body = new THREE.Mesh(new THREE.CircleGeometry(1, 24), bodyM); body.rotation.x = -Math.PI / 2; body.scale.set(S * 1.1, S * 4.2, 1); body.position.set(0, -0.35, -S * 0.6); g.add(body);
    const wake = Array.from({ length: 7 }, (_, k) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), foamM.clone()); w.rotation.x = -Math.PI / 2; g.add(w); return { w, k }; });
    return { g, wake, ph: (i / n) * Math.PI * 2 + R() * 0.6, r: rad * (0.75 + R() * 0.5), dir: R() < 0.8 ? 1 : -1 };
  });
  const update = (f: number) => {
    const t = f / 30;
    for (const s of sharks) {
      const fl = p.flee != null && f > p.flee ? (f - p.flee) * (p.fleeSpeed ?? 0.45) : 0; // swim away: the circle widens fast
      const a = s.ph + f * sp * s.dir, x = c[0] + Math.cos(a) * (s.r + fl), z = c[1] + Math.sin(a) * (s.r + fl) * 0.75;
      s.g.position.set(x, y0 + swell(x, z, t) * 0.9 - 0.1 + Math.sin(f * 0.15 + s.ph) * 0.06, z);
      s.g.rotation.y = Math.atan2(-Math.sin(a) * s.dir, Math.cos(a) * 0.75 * s.dir);
      for (const { w, k } of s.wake) { w.position.set(0, 0.06 - (k > 0 ? 0.02 : 0), -k * 0.9 * S + 0.6); const sc = S * (0.35 + k * 0.18); w.scale.set(sc * (k === 0 ? 0.6 : 0.9), sc * 1.1, 1); (w.material as THREE.MeshBasicMaterial).opacity = 0.32 * (1 - k / 7); }
    }
  };
  update(0);
  return { object: root, update };
});

// ================================================================== coffee beans
const beanGeo = (() => { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(0.62, 0.42, 1); const pos = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); if (y > 0) pos.setY(i, y - 0.18 * Math.exp(-(x * x) / 0.02)); } g.computeVertexNormals(); return g; })();
const beanMat = () => new THREE.MeshStandardMaterial({ color: "#3a2010", roughness: 0.38, metalness: 0, envMap: studioEnv(), envMapIntensity: 0.4 });
/** coffee beans as one instanced mesh.
 *  blast: from `from` along `dir` (unit-ish) with `speed`, `spread`, gravity, landing on `ground` and skittering
 *  rain:  falling over box `area` [x0,z0,x1,z1] from height `top` onto `ground`, starting between f0 and f0+`over`
 *  pile / scatter: a heap at `pos` (radius) or loose beans lying on `ground` */
vfx.add("beans", (p, seed) => {
  const n = p.count ?? 400, R = rng(seed + 9), size = p.size ?? 0.14, mode = p.mode ?? "pile", ground = p.ground ?? 0, f0 = p.f0 ?? 0;
  const mesh = new THREE.InstancedMesh(beanGeo, beanMat(), n); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const from = new THREE.Vector3(...((p.from ?? [0, 2, 0]) as [number, number, number])), dir = new THREE.Vector3(...((p.dir ?? [0, 0.4, 1]) as [number, number, number])).normalize();
  const area = (p.area ?? [-4, -4, 4, 4]) as number[], at = (p.pos ?? [0, 0, 0]) as number[], G = (p.gravity ?? 0.022);
  const B = Array.from({ length: n }, () => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6.3, R() * 6.3, R() * 6.3)), spin = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.5);
    const s = size * (0.8 + R() * 0.4);
    if (mode === "blast") {
      const v = dir.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(p.spread ?? 0.35)).normalize().multiplyScalar((p.speed ?? 1.4) * (0.7 + R() * 0.5));
      return { q, spin, s, delay: R() * (p.over ?? 4), p0: from.clone(), v, slide: 0.6 + R() * 0.6 };
    }
    if (mode === "rain") return { q, spin, s, delay: R() * (p.over ?? 20), p0: new THREE.Vector3(area[0] + R() * (area[2] - area[0]), (p.top ?? 16) + R() * 4, area[1] + R() * (area[3] - area[1])), v: new THREE.Vector3((R() - 0.5) * 0.05, -0.2, (R() - 0.5) * 0.05), slide: 0.4 + R() * 0.8 };
    if (mode === "scatter") { const a = R() * 6.28, r = Math.sqrt(R()) * (p.radius ?? 3); return { q, spin, s, delay: 0, p0: new THREE.Vector3(at[0] + Math.cos(a) * r, ground + s * 0.4, at[2] + Math.sin(a) * r), v: new THREE.Vector3(), slide: 0 }; }
    const a = R() * 6.28, r = Math.pow(R(), 0.7) * (p.radius ?? 1); const hgt = (p.height ?? 0.8) * Math.max(0, 1 - (r / (p.radius ?? 1)) ** 2);
    return { q, spin, s, delay: 0, p0: new THREE.Vector3(at[0] + Math.cos(a) * r, (at[1] ?? 0) + R() * hgt + s * 0.4, at[2] + Math.sin(a) * r), v: new THREE.Vector3(), slide: 0 };
  });
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const update = (f: number) => {
    for (let i = 0; i < n; i++) {
      const b = B[i]; let t = f - f0 - b.delay; Q.copy(b.q);
      if (mode === "blast" || mode === "rain") {
        if (t < 0) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); continue; }
        // flight until it reaches the ground, then a small bounce and a slide that slows to rest
        const vy = b.v.y, y0 = b.p0.y - ground, disc2 = vy * vy + 2 * G * y0, tl = (vy + Math.sqrt(Math.max(0, disc2))) / G;
        if (t < tl) { P.set(b.p0.x + b.v.x * t, b.p0.y + vy * t - 0.5 * G * t * t, b.p0.z + b.v.z * t); E.set(b.spin.x * t, b.spin.y * t, b.spin.z * t); Q.multiply(new THREE.Quaternion().setFromEuler(E)); }
        else {
          const tt = t - tl, land = new THREE.Vector3(b.p0.x + b.v.x * tl, ground, b.p0.z + b.v.z * tl), hv = new THREE.Vector3(b.v.x, 0, b.v.z).multiplyScalar(b.slide);
          const travel = (1 - Math.exp(-tt * 0.12)) / 0.12, bounce = Math.max(0, Math.sin(Math.min(Math.PI, tt * 0.45))) * Math.abs(vy - G * tl) * 1.2 * Math.exp(-tt * 0.05);
          P.copy(land).addScaledVector(hv, travel); P.y = ground + b.s * 0.4 + bounce * 0.6;
          const spinT = tl + (1 - Math.exp(-tt * 0.1)) * 10; E.set(b.spin.x * spinT, b.spin.y * spinT, b.spin.z * spinT); Q.multiply(new THREE.Quaternion().setFromEuler(E));
          if (P.y < ground + b.s) { E.set(Math.PI / 2 * Math.round(E.x / (Math.PI / 2)), E.y, 0); }
        }
      } else P.copy(b.p0);
      S.setScalar(b.s); M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object: mesh, update };
});

// ================================================================== a firing cannon (hero)
vfx.add("cannon", (p, seed) => {
  const root = new THREE.Group(), c = buildCannon(!!p.navy); root.add(c); place(p, root);
  const barrel = c.userData.barrel as THREE.Group, f0 = p.f0 ?? 1e9;
  const muzzleLocal = new THREE.Vector3(0, 1.25, 2.6);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: new THREE.Color("#ffd27a").multiplyScalar(4), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  flash.position.copy(muzzleLocal).add(new THREE.Vector3(0, 0, 0.6)); root.add(flash);
  const light = new THREE.PointLight("#ffb060", 0, 40, 1.4); light.position.copy(flash.position); root.add(light);
  const smoke = vfx.get("steam")({ pos: [0, 0, 0], count: 22, spread: 1.5, rise: 3, size: 5, period: 60, color: "#d8d4cc", opacity: 0.0 }, seed + 3);
  root.add(smoke.object);
  const puffs = (smoke.object as THREE.Group).children as THREE.Sprite[];
  const fuse = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: new THREE.Color("#ffcf60").multiplyScalar(3), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  fuse.position.set(0, 1.7, -1.4); fuse.scale.setScalar(0.4); root.add(fuse);
  let beans: Vfx | null = null;
  if (p.beans) { // beans fly from the muzzle in world space: build them in the cannon's frame and let them go
    beans = vfx.get("beans")({ mode: "blast", count: p.beanCount ?? 500, from: [0, 1.25, 3.0], dir: [0, p.lift ?? 0.32, 1], speed: p.speed ?? 2.2, spread: 0.28, gravity: p.gravity ?? 0.03, ground: p.beanGround ?? -50, f0: f0 + 1, over: 5, size: 0.16 }, seed + 4);
    root.add(beans.object);
  }
  const R = rng(seed);
  const smk = puffs.map(() => ({ a: R() * 6.28, sp: 0.06 + R() * 0.2, up: R() * 0.06, s: 2 + R() * 3 }));
  const update = (f: number) => {
    const t = f - f0;
    const rec = t < 0 ? 0 : t < 3 ? t / 3 : Math.max(0, 1 - (t - 3) / 25);
    c.position.z = -rec * 1.0; barrel.rotation.x = -0.05 - rec * 0.04;
    const k = t < 0 ? 0 : t < 2 ? 1 : Math.max(0, 1 - (t - 2) / 5);
    flash.scale.setScalar(0.1 + 7 * k); (flash.material as THREE.SpriteMaterial).opacity = k; flash.visible = k > 0; light.intensity = k * 900;
    fuse.visible = t < 0 && t > -40; fuse.scale.setScalar(0.3 + 0.15 * Math.sin(f * 1.7));
    puffs.forEach((s, i) => {
      const q = smk[i], tt = t - i * 0.4; if (tt < 0) { s.visible = false; return; }
      s.visible = true; const u = 1 - Math.exp(-tt * 0.05);
      s.position.set(Math.cos(q.a) * u * 4 * q.sp * 5, 1.3 + u * (2 + q.up * 30), 3.2 + u * 10 * (0.5 + q.sp * 2));
      s.scale.setScalar(q.s * (0.6 + u * 2.4)); s.material.opacity = 0.75 * Math.exp(-tt * 0.012) * Math.min(1, tt / 2);
    });
    if (beans) beans.update(f, undefined as any);
  };
  update(0);
  return { object: root, update };
});

// ================================================================== the barista's kit
vfx.add("espressoMachine", (p, seed) => {
  const root = new THREE.Group(); place(p, root);
  const chrome = steel(0.12), brushed = steel(0.32, "#cfd3d8"), black = std("#16181a", 0.35), red = new THREE.MeshPhysicalMaterial({ color: "#b0201c", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
  put(root, rbox(4.2, 2.6, 2.2, 0.18), brushed, 0, 2.0, 0);                     // body
  put(root, rbox(4.3, 0.5, 2.3, 0.15), red, 0, 3.45, 0);                         // red top band
  put(root, rbox(4.0, 0.2, 2.0, 0.08), chrome, 0, 3.8, 0);                       // cup warmer tray
  put(root, rbox(4.0, 0.25, 1.6, 0.08), chrome, 0, 0.75, 0.6);                   // drip tray
  put(root, new THREE.BoxGeometry(3.6, 0.04, 1.4), std("#1a1a1a", 0.6), 0, 0.89, 0.6);
  for (const x of [-1.1, 1.1]) {                                                 // two group heads with portafilters
    put(root, new THREE.CylinderGeometry(0.42, 0.48, 0.5, 24), chrome, x, 2.3, 1.25);
    put(root, new THREE.CylinderGeometry(0.36, 0.3, 0.3, 24), chrome, x, 1.95, 1.3);
    const handle = put(root, new THREE.CylinderGeometry(0.1, 0.13, 1.4, 12), black, x, 1.92, 2.05, Math.PI / 2 - 0.15); void handle;
    put(root, new THREE.CylinderGeometry(0.34, 0.26, 0.5, 20), std("#f6f4f0", 0.3), x, 1.15, 1.3);       // a white cup under it
  }
  // steam wand on the right and a pressure gauge
  const wand = new THREE.Group(); wand.position.set(2.25, 2.6, 0.9); root.add(wand);
  put(wand, new THREE.CylinderGeometry(0.07, 0.07, 2.0, 10), chrome, 0.1, -0.9, 0.25, 0.25, 0, -0.15);
  put(root, new THREE.SphereGeometry(0.2, 12, 10), black, 2.25, 3.0, 0.9);
  const gauge = (x: number) => { const g = put(root, new THREE.CylinderGeometry(0.42, 0.42, 0.12, 28), chrome, x, 2.75, 1.13, Math.PI / 2); void g;
    const c = document.createElement("canvas"); c.width = c.height = 128; const gg = c.getContext("2d")!; gg.fillStyle = "#f4efe2"; gg.beginPath(); gg.arc(64, 64, 62, 0, 7); gg.fill();
    gg.strokeStyle = "#222"; gg.lineWidth = 3; for (let a = -2.4; a <= 0.8; a += 0.32) { gg.beginPath(); gg.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); gg.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); gg.stroke(); }
    gg.strokeStyle = "#c22"; gg.beginPath(); gg.arc(64, 64, 52, 0.3, 0.8); gg.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const face = put(root, new THREE.CircleGeometry(0.36, 28), std("#ffffff", 0.4, { map: t }), x, 2.75, 1.2); face.castShadow = false;
    const needle = put(root, new THREE.BoxGeometry(0.03, 0.3, 0.02), std("#c01810", 0.4), x, 2.75, 1.22); return needle; };
  const n1 = gauge(-0.1);
  for (let i = 0; i < 5; i++) put(root, new THREE.CylinderGeometry(0.26, 0.2, 0.36, 18), std("#f4f2ee", 0.3), -1.5 + i * 0.75, 4.1, -0.3); // cups on top
  const sx = 2.4, sy = 1.6, sz = 1.3;
  const steam = vfx.get("steam")({ pos: [sx, sy, sz], count: 20, spread: 0.6, rise: 2.4, size: 1.2, period: 26, color: "#ffffff", opacity: 0 }, seed + 1);
  root.add(steam.object);
  const big = vfx.get("steam")({ pos: [sx, sy, sz], count: 40, spread: 3, rise: 6, size: 7, period: 30, color: "#ffffff", opacity: 0 }, seed + 2);
  root.add(big.object);
  const st0 = p.steam ?? 1e9, bl0 = p.blast ?? 1e9;
  const update = (f: number, cam: THREE.PerspectiveCamera) => {
    const sOn = f >= st0 ? Math.min(1, (f - st0) / 4) : 0, bOn = f >= bl0 ? Math.min(1, (f - bl0) / 3) : 0;
    steam.update(f, cam); big.update(f, cam);
    for (const s of (steam.object as THREE.Group).children as THREE.Sprite[]) s.material.opacity *= sOn * 0.85 / 0.3;
    for (const s of (big.object as THREE.Group).children as THREE.Sprite[]) s.material.opacity *= bOn * 0.9 / 0.3;
    n1.rotation.z = -0.9 + 1.6 * Math.max(sOn * 0.6, bOn) + Math.sin(f * 2.3) * 0.06 * Math.max(sOn, bOn);
    root.position.x = (p.pos?.[0] ?? 0) + (bOn > 0 ? Math.sin(f * 2.9) * 0.05 : 0);
  };
  update(0, undefined as any);
  return { object: root, update };
});

const burlapTex = () => ctex("burlap", 256, 256, (g, R) => {
  g.fillStyle = "#b8956a"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { g.fillStyle = `rgba(${(x + y) % 8 ? "90,64,36" : "230,200,150"},${0.15 + R() * 0.25})`; g.fillRect(x, y, 3, 3); }
  g.fillStyle = "rgba(60,40,20,0.85)"; g.font = "bold 44px serif"; g.textAlign = "center"; g.fillText("COFFEE", 128, 140);
  g.strokeStyle = "rgba(60,40,20,0.7)"; g.lineWidth = 4; g.strokeRect(46, 96, 164, 66);
}, [1, 1]);
vfx.add("beanSack", (p, seed) => {
  const root = new THREE.Group(); place(p, root);
  const prof4 = [[0.01, 0], [0.9, 0.02], [1.15, 0.4], [1.2, 1.0], [1.1, 1.6], [0.95, 1.9], [1.05, 2.1], [1.18, 2.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const sack = put(root, new THREE.LatheGeometry(prof4, 28), new THREE.MeshStandardMaterial({ map: burlapTex(), roughness: 1, side: THREE.DoubleSide }));
  sack.scale.set(1, 1, 0.9);
  const heap = vfx.get("beans")({ mode: "pile", count: p.count ?? 260, pos: [0, 1.75, 0], radius: 1.0, height: 0.5, size: 0.13 }, seed + 1);
  root.add(heap.object);
  if (p.spill) root.add(vfx.get("beans")({ mode: "scatter", count: 90, pos: [1.6, 0, 0.8], radius: 1.4, ground: 0, size: 0.13 }, seed + 2).object);
  return { object: root, update: () => {} };
});

const cupSleeve = () => ctex("cupsleeve", 256, 128, (g) => {
  g.fillStyle = "#a4703e"; g.fillRect(0, 0, 256, 128); for (let y = 0; y < 128; y += 6) { g.fillStyle = "rgba(60,36,16,0.25)"; g.fillRect(0, y, 256, 2); }
  g.fillStyle = "#f4ead8"; g.beginPath(); g.arc(128, 64, 30, 0, 7); g.fill(); g.fillStyle = "#6a3e1a"; g.beginPath(); g.ellipse(128, 64, 12, 18, 0.3, 0, 7); g.fill();
});
/** a takeaway paper cup with a lid and a sleeve, 1 stud tall at scale 1 */
export const paperCup = (crushed = false) => {
  const g = new THREE.Group();
  const prof5 = [[0, 0], [0.3, 0], [0.4, 1.0], [0, 1.0]].map(([r, y]) => new THREE.Vector2(r, y));
  const cup = put(g, new THREE.LatheGeometry(prof5, 24), std("#f6f2ea", 0.55));
  put(g, new THREE.CylinderGeometry(0.385, 0.35, 0.34, 24, 1, true), std("#ffffff", 0.8, { map: cupSleeve(), side: THREE.DoubleSide }), 0, 0.5, 0);
  const lid = put(g, new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), std("#2a2420", 0.4), 0, 1.04, 0); put(g, new THREE.CylinderGeometry(0.32, 0.4, 0.1, 24), std("#2a2420", 0.4), 0, 1.11, 0);
  if (crushed) { const pos = cup.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), x = pos.getX(i); pos.setX(i, x * (0.45 + 0.35 * Math.abs(Math.sin(y * 9)))); pos.setY(i, y * 0.7); } cup.geometry.computeVertexNormals(); lid.rotation.z = 0.6; lid.position.set(0.25, 0.75, 0); g.children[1].scale.set(0.6, 0.7, 0.6); }
  return g;
};
vfx.add("cupStack", (p) => {
  const root = new THREE.Group(); place(p, root);
  const n = p.count ?? 8;
  for (let i = 0; i < n; i++) { const c = new THREE.Group(); const prof5 = [[0, 0], [0.3, 0], [0.4, 1.0], [0.42, 1.03], [0.4, 1.03]].map(([r, y]) => new THREE.Vector2(r, y)); put(c, new THREE.LatheGeometry(prof5, 24), std("#f6f2ea", 0.55, { side: THREE.DoubleSide })); c.position.y = i * 0.16; root.add(c); }
  const L2 = p.lids === true ? 3 : (p.lids ?? 0), per = p.perRow ?? 6;
  for (let k = 0; k < L2; k++) { const cp = paperCup(); const row = Math.floor(k / per), col = k % per; cp.position.set(1.0 + col * 0.85 + (row % 2) * 0.42, 0, -row * 0.8 + (k % 2) * 0.12); cp.rotation.y = k * 1.7; root.add(cp); }
  return { object: root, update: () => {} };
});

const latteTex = (art: string) => ctex("latte" + art, 512, 512, (g) => {
  const c = 256; const gr = g.createRadialGradient(c, c, 0, c, c, 256); gr.addColorStop(0, "#c08a5a"); gr.addColorStop(0.75, "#9a5e30"); gr.addColorStop(1, "#6a3a18"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "250,230,200" : "90,50,20"},0.08)`; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 0, 7); g.fill(); }
  g.fillStyle = "#fbf3e4"; g.strokeStyle = "#fbf3e4";
  if (art === "heart") { // a poured rosetta-heart: stacked layers and a pull-through line
    for (let k = 0; k < 4; k++) { const s = 1 - k * 0.2, y = 300 - k * 46; g.globalAlpha = 0.95; g.beginPath(); g.moveTo(c, y + 90 * s); g.bezierCurveTo(c - 190 * s, y - 20 * s, c - 80 * s, y - 120 * s, c, y - 40 * s); g.bezierCurveTo(c + 80 * s, y - 120 * s, c + 190 * s, y - 20 * s, c, y + 90 * s); g.fill(); g.globalAlpha = 1; g.fillStyle = k % 2 ? "#fbf3e4" : "#c8946a"; }
    g.strokeStyle = "#b07a4a"; g.lineWidth = 7; g.beginPath(); g.moveTo(c, 120); g.lineTo(c, 420); g.stroke();
  } else if (art === "skull") {
    g.beginPath(); g.arc(c, 230, 110, 0, 7); g.fill(); g.fillRect(c - 70, 270, 140, 90); g.fillStyle = "#8a5428"; g.beginPath(); g.arc(c - 42, 230, 28, 0, 7); g.arc(c + 42, 230, 28, 0, 7); g.fill();
  }
});
vfx.add("latte", (p) => {
  const root = new THREE.Group(); place(p, root);
  const porcelain = new THREE.MeshPhysicalMaterial({ color: "#f7f5f0", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const sp = [[0, 0], [1.6, 0], [1.75, 0.08], [1.8, 0.14], [1.3, 0.12], [0, 0.1]].map(([r, y]) => new THREE.Vector2(r, y));
  put(root, new THREE.LatheGeometry(sp, 48), porcelain);
  const cp = [[0, 0.12], [0.55, 0.12], [0.62, 0.2], [0.95, 0.7], [1.05, 1.2], [1.02, 1.25], [0.95, 1.22], [0.92, 0.8], [0.5, 0.25], [0, 0.25]].map(([r, y]) => new THREE.Vector2(r, y));
  put(root, new THREE.LatheGeometry(cp, 48), porcelain);
  const h = put(root, new THREE.TorusGeometry(0.32, 0.08, 10, 24, Math.PI * 1.3), porcelain, 1.1, 0.75, 0, 0, 0, -Math.PI * 0.65); void h;
  const top = put(root, new THREE.CircleGeometry(0.95, 48), new THREE.MeshPhysicalMaterial({ map: latteTex(p.art ?? "heart"), roughness: 0.45, clearcoat: 0.4 }), 0, 1.14, 0, -Math.PI / 2); top.castShadow = false;
  top.rotation.z = (p.artYaw ?? 0) * d2r;
  const steam = vfx.get("steam")({ pos: [0, 1.4, 0], count: 10, spread: 0.6, rise: 1.6, size: 0.9, period: 50, color: "#ffffff", opacity: 0.16 }, 5);
  root.add(steam.object);
  return { object: root, update: (f, cam) => steam.update(f, cam) };
});

// ================================================================== fog and lanterns
vfx.add("fogBank", (p, seed) => {
  const root = new THREE.Group(), R = rng(seed + 2), at = (p.pos ?? [0, 0, 0]) as number[], size = (p.size ?? [120, 20, 60]) as number[], n = p.count ?? 40;
  const puffs = Array.from({ length: n }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc(), color: p.color ?? "#d4dadf", transparent: true, depthWrite: false, opacity: 0, fog: true }));
    root.add(s); return { s, x: (R() - 0.5) * size[0], y: R() * size[1], z: (R() - 0.5) * size[2], k: 0.6 + R() * 0.8, ph: R() * 6 };
  });
  const update = (f: number) => {
    const part = p.part ?? 1e9; // frame where the fog parts around the middle
    for (const q of puffs) {
      const open = f > part ? Math.min(1, (f - part) / 40) : 0, side = Math.sign(q.x || 1);
      q.s.position.set(at[0] + q.x + side * open * size[0] * 0.35 + Math.sin(f * 0.01 + q.ph) * 2, at[1] + q.y, at[2] + q.z + f * 0.02 * q.k);
      q.s.scale.setScalar((p.puff ?? 26) * q.k); q.s.material.opacity = (p.opacity ?? 0.35) * (1 - open * 0.6);
    }
  };
  update(0);
  return { object: root, update };
});

vfx.add("lanterns", (p) => {
  const root = new THREE.Group(), pts = (p.pts ?? []) as number[][], lights: THREE.PointLight[] = [];
  const frame = std("#2a2420", 0.5), glass = std("#ffd890", 0.3, { emissive: "#ffb04a", emissiveIntensity: 3 });
  for (const [x, y, z] of pts) {
    put(root, rbox(0.42, 0.62, 0.42, 0.05), frame, x, y, z); put(root, new THREE.BoxGeometry(0.32, 0.46, 0.32), glass, x, y, z);
    put(root, new THREE.CylinderGeometry(0.03, 0.03, 0.8, 4), frame, x, y + 0.7, z);
    const l = new THREE.PointLight("#ffb060", p.power ?? 70, p.range ?? 18, 1.6); l.position.set(x, y - 0.2, z); root.add(l); lights.push(l);
  }
  return { object: root, update: (f) => { lights.forEach((l, i) => { l.intensity = (p.power ?? 70) * (0.9 + 0.1 * Math.sin(f * 0.6 + i * 2)); }); } };
});
