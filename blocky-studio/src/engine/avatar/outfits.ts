// Clothing is flat print on the boxes: canvas textures for the torso front, torso sides/back, sleeves and legs.
import * as THREE from "three";
import { drawFace, EXPRESSIONS, faceKey, type FaceOpts } from "./faces";

export type TorsoPrint =
  | { kind: "plain"; color: string }
  | { kind: "varsity"; color: string; strip: string; trim?: string } // open jacket over a tee: strip = tee colour
  | { kind: "stripes"; color: string; color2: string; bands?: number }
  | { kind: "plaid"; color: string; color2: string }
  | { kind: "coat"; color: string; trim: string } // buttoned, belted coat with a collar and pockets: trim = buttons, belt, seams
  | { kind: "fur"; color: string; fur: string; trim: string } // Viking tunic: fur collar, leather strap and belt, embroidered hem
  | { kind: "apron"; color: string; apron: string; trim: string } // shirt under a bib apron with piping and an ice-cream badge
  | { kind: "hivis"; color: string; vest: string; stripe: string } // T-shirt under a high-visibility vest with reflective bands
  | { kind: "collar"; color: string; collar: string; gem: string } // bare chest (the 3D broad collar is built in build.ts)
  | { kind: "bare"; color: string; strap?: string }; // bare chest (color = skin), optionally a rope slung across it

export type Outfit = {
  torso: TorsoPrint;
  sleeves?: { color: string; length?: number; cuff?: string }; // length 0..1 of the arm covered (default 1); cuff = varsity-style striped cuff colour
  legs: { color: string; length?: number; shoes?: string; wraps?: string; kilt?: string; belt?: string }; // length < 1 = shorts (rest is skin); wraps = cross-tied leg bindings; kilt = linen kilt (sandals)
  mantle?: string;
  cape?: string;
  armbands?: string;
};

const cache = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
};

const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** woven-cloth grain over a printed area: fine speckle and faint weave lines, so flat colours read as fabric */
const grain = (g: CanvasRenderingContext2D, W: number, H: number, seed = 7) => {
  const r = rnd(seed);
  for (let i = 0; i < (W * H) / 90; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
  g.fillStyle = "rgba(0,0,0,0.035)"; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  g.fillStyle = "rgba(255,255,255,0.025)"; for (let x = 0; x < W; x += 5) g.fillRect(x, 0, 1, H);
};
/** a fluffy fur edge: overlapping tufts with light tips and dark roots, between v0 and v1 */
const furEdge = (g: CanvasRenderingContext2D, S: number, fur: string, v0: number, v1: number, tuft: number) => {
  const r = rnd(19);
  g.fillStyle = fur; g.fillRect(0, v0 * S, S, (v1 - v0) * S);
  for (let i = 0; i < 70; i++) {
    const x = r() * S, y = (v0 + r() * (v1 - v0)) * S, rr = tuft * S * (0.5 + r() * 0.6);
    g.fillStyle = fur; g.beginPath(); g.ellipse(x, y + rr * 0.6, rr * 0.55, rr, (r() - 0.5) * 0.8, 0, Math.PI * 2); g.fill();
    g.strokeStyle = r() < 0.5 ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.28)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * rr, y + rr * 1.4); g.stroke();
  }
};
/** an embroidered hem band: trim colour with a zigzag and dots */
const hemBand = (g: CanvasRenderingContext2D, S: number, trim: string, v: number) => {
  g.fillStyle = trim; g.fillRect(0, v * S, S, 0.1 * S);
  g.strokeStyle = "rgba(255,240,200,0.75)"; g.lineWidth = 0.009 * S; g.beginPath();
  for (let i = 0; i <= 20; i++) g.lineTo((i / 20) * S, (v + (i % 2 ? 0.025 : 0.075)) * S); g.stroke();
  g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, v * S, S, 0.008 * S); g.fillRect(0, (v + 0.092) * S, S, 0.008 * S);
};

const hem = (g: CanvasRenderingContext2D, S: number, trim: string, u0 = 0, u1 = 1) => {
  g.fillStyle = trim;
  g.fillRect(u0 * S, 0.935 * S, (u1 - u0) * S, 0.012 * S);
  g.fillRect(u0 * S, 0.968 * S, (u1 - u0) * S, 0.012 * S);
};

const body = (g: CanvasRenderingContext2D, S: number, p: TorsoPrint) => {
  g.fillStyle = p.color; g.fillRect(0, 0, S, S);
  if (p.kind === "stripes") {
    const n = p.bands ?? 7; g.fillStyle = p.color2;
    for (let i = 0; i < n; i++) g.fillRect(0, ((i * 2 + 1) / (n * 2)) * S, S, S / (n * 2));
  }
  if (p.kind === "plaid") {
    g.fillStyle = p.color2; g.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) { g.fillRect(((i * 2 + 1) / 8) * S, 0, S / 8, S); g.fillRect(0, ((i * 2 + 1) / 8) * S, S, S / 8); }
    g.globalAlpha = 1;
  }
  if (p.kind === "collar" || p.kind === "bare") { // bare skin: soft chest and belly shading instead of cloth grain
    g.fillStyle = "rgba(70,30,15,0.12)";
    for (const sx of [-1, 1]) { g.beginPath(); g.ellipse((0.5 + sx * 0.2) * S, 0.42 * S, 0.17 * S, 0.06 * S, 0, 0, Math.PI); g.fill(); }
    g.fillStyle = "rgba(70,30,15,0.08)"; g.fillRect(0.495 * S, 0.45 * S, 0.01 * S, 0.35 * S);
    g.beginPath(); g.arc(0.5 * S, 0.84 * S, 0.012 * S, 0, Math.PI * 2); g.fill();
    const sh = g.createLinearGradient(0, 0, S, 0); sh.addColorStop(0, "rgba(70,30,15,0.14)"); sh.addColorStop(0.2, "rgba(70,30,15,0)"); sh.addColorStop(0.8, "rgba(70,30,15,0)"); sh.addColorStop(1, "rgba(70,30,15,0.14)");
    g.fillStyle = sh; g.fillRect(0, 0, S, S);
    return;
  }
  grain(g, S, S);
};
/** two reflective bands with a faint glint and stitched edges */
const reflect = (g: CanvasRenderingContext2D, S: number, stripe: string, v: number, u0 = 0, u1 = 1) => {
  g.fillStyle = stripe; g.fillRect(u0 * S, v * S, (u1 - u0) * S, 0.075 * S);
  g.fillStyle = "rgba(255,255,255,0.35)"; for (let x = u0 * S; x < u1 * S; x += 0.05 * S) g.fillRect(x, (v + 0.012) * S, 0.02 * S, 0.012 * S);
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(u0 * S, v * S, (u1 - u0) * S, 0.006 * S); g.fillRect(u0 * S, (v + 0.069) * S, (u1 - u0) * S, 0.006 * S);
};

/** torso front (2x2 studs). Varsity layout measured on the reference hero (report B 1.6). */
export const torsoFront = (p: TorsoPrint) =>
  tex("tf" + JSON.stringify(p), 512, 512, (g) => {
    const S = 512;
    body(g, S, p);
    if (p.kind === "varsity") {
      const trim = p.trim ?? "#f2efec";
      g.fillStyle = p.strip; g.fillRect(0.38 * S, 0, 0.205 * S, S);
      g.fillStyle = trim;
      for (const v of [0.09, 0.27, 0.45, 0.62, 0.79, 0.96]) { g.beginPath(); g.arc(0.36 * S, v * S, 0.015 * S, 0, Math.PI * 2); g.fill(); }
      for (const [u, lean] of [[0.17, 1], [0.87, -1]] as const) {
        g.save(); g.translate(u * S, 0.72 * S); g.rotate((lean * 6 * Math.PI) / 180); g.fillRect(-0.01 * S, -0.15 * S, 0.02 * S, 0.3 * S); g.restore();
      }
      hem(g, S, trim, 0, 0.33); hem(g, S, trim, 0.64, 1);
    }
    if (p.kind === "coat") {
      const dark = "rgba(0,0,0,0.28)", light = "rgba(255,255,255,0.16)";
      g.fillStyle = light; g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.2 * S, 0); g.lineTo(0.5 * S, 0); g.closePath(); g.fill();        // collar, two lapels
      g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.8 * S, 0); g.lineTo(0.5 * S, 0); g.closePath(); g.fill();
      g.strokeStyle = dark; g.lineWidth = 0.014 * S; g.beginPath(); g.moveTo(0.2 * S, 0); g.lineTo(0.5 * S, 0.3 * S); g.lineTo(0.8 * S, 0); g.stroke();
      g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.5 * S, S); g.stroke();                                                                   // front seam
      g.fillStyle = p.trim; for (const v of [0.4, 0.52, 0.76, 0.88]) { g.beginPath(); g.arc(0.56 * S, v * S, 0.024 * S, 0, Math.PI * 2); g.fill(); } // buttons
      g.fillStyle = dark; g.fillRect(0, 0.6 * S, S, 0.085 * S);                                                                                       // belt
      g.fillStyle = p.trim; g.fillRect(0.44 * S, 0.59 * S, 0.12 * S, 0.105 * S); g.fillStyle = p.color; g.fillRect(0.465 * S, 0.615 * S, 0.07 * S, 0.055 * S);
      g.strokeStyle = dark; for (const u of [0.1, 0.68]) g.strokeRect(u * S, 0.76 * S, 0.22 * S, 0.16 * S);                                           // pockets
      g.fillStyle = light; for (const u of [0.1, 0.68]) g.fillRect(u * S, 0.76 * S, 0.22 * S, 0.045 * S);
    }
    if (p.kind === "fur") {
      const S2 = S;
      g.fillStyle = "#4a2e1a"; g.save(); g.translate(0.2 * S2, 0); g.rotate(0.62); g.fillRect(0, -0.04 * S2, 1.3 * S2, 0.07 * S2); g.restore(); // shoulder strap
      g.fillStyle = "rgba(255,255,255,0.18)"; g.save(); g.translate(0.2 * S2, 0); g.rotate(0.62); for (let i = 0; i < 26; i++) g.fillRect(i * 0.05 * S2, -0.006 * S2, 0.025 * S2, 0.008 * S2); g.restore();
      hemBand(g, S2, p.trim, 0.86);
      g.fillStyle = "#4a2e1a"; g.fillRect(0, 0.6 * S2, S2, 0.09 * S2); // belt
      g.fillStyle = "rgba(255,255,255,0.15)"; g.fillRect(0, 0.605 * S2, S2, 0.01 * S2);
      g.strokeStyle = "#b8bcc2"; g.lineWidth = 0.018 * S2; g.strokeRect(0.43 * S2, 0.585 * S2, 0.14 * S2, 0.12 * S2); // iron buckle
      g.fillStyle = "#9a9ea4"; g.fillRect(0.495 * S2, 0.6 * S2, 0.012 * S2, 0.09 * S2);
      furEdge(g, S2, p.fur, 0, 0.2, 0.06); // fur collar across the top
    }
    if (p.kind === "bare" && p.strap) { // a coil of rope slung from the left shoulder to the right hip
      g.save(); g.translate(0.18 * S, 0); g.rotate(0.78);
      g.fillStyle = p.strap; g.fillRect(0, -0.035 * S, 1.3 * S, 0.07 * S);
      g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 0.008 * S; for (let x = 0; x < 1.3 * S; x += 0.035 * S) { g.beginPath(); g.moveTo(x, -0.035 * S); g.lineTo(x + 0.03 * S, 0.035 * S); g.stroke(); }
      g.fillStyle = "rgba(255,255,255,0.15)"; g.fillRect(0, -0.03 * S, 1.3 * S, 0.012 * S);
      g.restore();
    }
    if (p.kind === "hivis") {
      g.fillStyle = p.vest; g.fillRect(0, 0, S, S); // the vest covers the shirt, except a V at the neck
      g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip(); grain(g, S, S, 11); g.restore();
      g.fillStyle = "rgba(0,0,0,0.07)"; for (let y = 0; y < S; y += 6) for (let x = (y / 6) % 2 ? 3 : 0; x < S; x += 6) g.fillRect(x, y, 2, 2); // mesh weave
      g.fillStyle = p.color; g.beginPath(); g.moveTo(0.33 * S, 0); g.lineTo(0.5 * S, 0.26 * S); g.lineTo(0.67 * S, 0); g.fill();
      g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 0.012 * S; g.beginPath(); g.moveTo(0.33 * S, 0); g.lineTo(0.5 * S, 0.26 * S); g.lineTo(0.67 * S, 0); g.stroke();
      for (const u of [0.2, 0.73]) { g.fillStyle = p.stripe; g.fillRect(u * S, 0, 0.075 * S, 0.52 * S); g.fillStyle = "rgba(255,255,255,0.35)"; for (let y = 0; y < 0.52 * S; y += 0.05 * S) g.fillRect((u + 0.012) * S, y, 0.012 * S, 0.02 * S); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(u * S, 0, 0.006 * S, 0.52 * S); g.fillRect((u + 0.069) * S, 0, 0.006 * S, 0.52 * S); } // braces over the shoulders
      reflect(g, S, p.stripe, 0.52); reflect(g, S, p.stripe, 0.74);
      g.fillStyle = "#3a3a3e"; g.fillRect(0.497 * S, 0.26 * S, 0.006 * S, 0.74 * S); // zip
      g.fillStyle = "#8a8a90"; for (let y = 0.27; y < 1; y += 0.02) g.fillRect(0.49 * S, y * S, 0.02 * S, 0.006 * S);
      g.fillStyle = "#c9c9cc"; g.fillRect(0.485 * S, 0.29 * S, 0.03 * S, 0.05 * S);
      g.fillStyle = "#f4f4f2"; g.fillRect(0.58 * S, 0.3 * S, 0.13 * S, 0.17 * S); // ID badge
      g.fillStyle = "#2a5aa8"; g.fillRect(0.58 * S, 0.3 * S, 0.13 * S, 0.035 * S);
      g.fillStyle = "#c9a88a"; g.fillRect(0.6 * S, 0.35 * S, 0.04 * S, 0.05 * S);
      g.fillStyle = "#6a6a70"; g.fillRect(0.655 * S, 0.36 * S, 0.045 * S, 0.01 * S); g.fillRect(0.655 * S, 0.38 * S, 0.035 * S, 0.01 * S);
      g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 0.006 * S; g.strokeRect(0.08 * S, 0.83 * S, 0.3 * S, 0.14 * S); g.strokeRect(0.62 * S, 0.83 * S, 0.3 * S, 0.14 * S); // pockets
    }
    if (p.kind === "apron") {
      g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.moveTo(0.34 * S, 0); g.lineTo(0.5 * S, 0.16 * S); g.lineTo(0.66 * S, 0); g.fill(); // collar shadow
      g.fillStyle = p.apron;
      g.fillRect(0.22 * S, 0.22 * S, 0.56 * S, 0.78 * S); // bib and skirt
      g.fillRect(0.27 * S, 0, 0.07 * S, 0.24 * S); g.fillRect(0.66 * S, 0, 0.07 * S, 0.24 * S); // straps
      g.fillStyle = p.trim;
      for (const [x, y, w, h] of [[0.22, 0.22, 0.56, 0.018], [0.22, 0.22, 0.014, 0.78], [0.766, 0.22, 0.014, 0.78], [0.22, 0.58, 0.56, 0.03]]) g.fillRect(x * S, y * S, w * S, h * S);
      g.fillRect(0, 0.585 * S, 0.22 * S, 0.02 * S); g.fillRect(0.78 * S, 0.585 * S, 0.22 * S, 0.02 * S); // apron strings
      g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 0.008 * S; g.strokeRect(0.36 * S, 0.7 * S, 0.28 * S, 0.17 * S); // pocket
      // ice-cream cone badge on the bib
      g.fillStyle = "#d9a35a"; g.beginPath(); g.moveTo(0.44 * S, 0.36 * S); g.lineTo(0.56 * S, 0.36 * S); g.lineTo(0.5 * S, 0.53 * S); g.fill();
      g.strokeStyle = "#a86f2e"; g.lineWidth = 0.006 * S; g.beginPath(); g.moveTo(0.46 * S, 0.4 * S); g.lineTo(0.53 * S, 0.47 * S); g.moveTo(0.54 * S, 0.4 * S); g.lineTo(0.47 * S, 0.47 * S); g.stroke();
      g.fillStyle = p.trim; g.beginPath(); g.arc(0.5 * S, 0.33 * S, 0.065 * S, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff5f8"; g.beginPath(); g.arc(0.48 * S, 0.31 * S, 0.018 * S, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#c22a3a"; g.beginPath(); g.arc(0.5 * S, 0.26 * S, 0.02 * S, 0, Math.PI * 2); g.fill(); // cherry
    }
  });

export const torsoSide = (p: TorsoPrint) =>
  tex("ts" + JSON.stringify(p), 256, 256, (g) => {
    body(g, 256, p);
    if (p.kind === "varsity") hem(g, 256, p.trim ?? "#f2efec");
    if (p.kind === "coat") { g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(0, 0.6 * 256, 256, 0.085 * 256); }
    if (p.kind === "fur") { hemBand(g, 256, p.trim, 0.86); g.fillStyle = "#4a2e1a"; g.fillRect(0, 0.6 * 256, 256, 0.09 * 256); furEdge(g, 256, p.fur, 0, 0.16, 0.06); }
    if (p.kind === "apron") { g.fillStyle = p.trim; g.fillRect(0, 0.585 * 256, 256, 0.02 * 256); }
    if (p.kind === "hivis") { g.fillStyle = p.vest; g.fillRect(0, 0, 256, 256); grain(g, 256, 256, 11); reflect(g, 256, p.stripe, 0.52); reflect(g, 256, p.stripe, 0.74); }
  });

/** one arm side face (1x2 studs, v = 0 at the shoulder) */
export const armSide = (o: Outfit, skin: string) => {
  const s = o.sleeves ?? { color: o.torso.color };
  return tex("as" + JSON.stringify(s) + skin, 128, 256, (g) => {
    const len = s.length ?? 1;
    g.fillStyle = skin; g.fillRect(0, 0, 128, 256);
    g.fillStyle = s.color; g.fillRect(0, 0, 128, 256 * len);
    g.save(); g.beginPath(); g.rect(0, 0, 128, 256 * len); g.clip(); grain(g, 128, 256, 3); g.restore();
    g.fillStyle = "rgba(0,0,0,0.18)"; if (len < 1) g.fillRect(0, 256 * len - 3, 128, 3); // sleeve hem
    if (s.color === skin || len < 1) { // bare skin: soft shading toward the edges and under the shoulder, so the arm reads as a limb
      const e = g.createLinearGradient(0, 0, 128, 0); e.addColorStop(0, "rgba(70,30,15,0.16)"); e.addColorStop(0.25, "rgba(70,30,15,0)"); e.addColorStop(0.75, "rgba(70,30,15,0)"); e.addColorStop(1, "rgba(70,30,15,0.16)");
      g.fillStyle = e; g.fillRect(0, 256 * (s.color === skin ? 0 : len), 128, 256);
      if (s.color === skin) { const t = g.createLinearGradient(0, 0, 0, 40); t.addColorStop(0, "rgba(70,30,15,0.22)"); t.addColorStop(1, "rgba(70,30,15,0)"); g.fillStyle = t; g.fillRect(0, 0, 128, 40); }
      g.fillStyle = "rgba(70,30,15,0.12)"; g.fillRect(0, 256 * 0.5, 128, 3); // elbow crease
    }
    if (s.cuff) {
      g.fillStyle = s.cuff; g.fillRect(0, 256 * 0.87, 128, 256 * 0.13);
      g.fillStyle = s.color; g.fillRect(0, 256 * 0.905, 128, 4); g.fillRect(0, 256 * 0.95, 128, 4);
    }
  });
};

/** one leg side face (1x2 studs, v = 0 at the hip) */
export const legSide = (o: Outfit, skin: string) =>
  tex("ls" + JSON.stringify(o.legs) + skin, 128, 256, (g) => {
    const len = o.legs.length ?? 1;
    g.fillStyle = skin; g.fillRect(0, 0, 128, 256);
    g.fillStyle = o.legs.color; g.fillRect(0, 0, 128, 256 * len);
    g.save(); g.beginPath(); g.rect(0, 0, 128, 256 * len); g.clip(); grain(g, 128, 256, 5); g.restore();
    if (o.legs.wraps) { // cross-tied bindings from the knee to the ankle
      g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 256 * 0.5, 128, 256 * 0.4);
      g.strokeStyle = o.legs.wraps; g.lineWidth = 9;
      for (let i = 0; i < 4; i++) { const y = 256 * (0.52 + i * 0.095); g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + 22); g.moveTo(128, y); g.lineTo(0, y + 22); g.stroke(); }
    }
    if (o.legs.kilt) { // bare legs in sandals: a thin sole, straps over the foot and round the ankle
      const sc = o.legs.shoes ?? "#8a5a32";
      g.fillStyle = "rgba(70,30,15,0.12)"; g.fillRect(0, 256 * 0.42, 128, 4); // knee crease
      g.fillStyle = sc; g.fillRect(0, 256 * 0.965, 128, 256 * 0.035);
      g.fillRect(0, 256 * 0.86, 128, 7);
      g.strokeStyle = sc; g.lineWidth = 6; g.beginPath(); g.moveTo(10, 256 * 0.965); g.lineTo(64, 256 * 0.88); g.lineTo(118, 256 * 0.965); g.stroke();
      return;
    }
    g.fillStyle = o.legs.shoes ?? "#0c0a0e"; g.fillRect(0, 256 * 0.9, 128, 256 * 0.1);
  });

/**
 * Head texture: wraps the full 360 degrees (u = 0.5 is the front), skin colour with the face decal projected onto the
 * front half so that it looks like the flat drawing when seen from the front (x_projected = sin(angle)).
 */
export const headTexture = (skin: string, expression: string, opts?: FaceOpts) =>
  tex("hd" + skin + faceKey(expression, opts), 1024, 512, (g) => {
    const spec = EXPRESSIONS[expression];
    if (!spec) throw new Error(`unknown expression "${expression}". Known: ${Object.keys(EXPRESSIONS).join(", ")}`);
    g.fillStyle = skin; g.fillRect(0, 0, 1024, 512);
    // depth painted into the skin: darker toward the sides and back, a shadow under the hairline and under the chin
    for (let x = 0; x < 1024; x += 4) { const ang = Math.abs((x / 1024 - 0.5) * Math.PI * 2), k = Math.min(1, Math.max(0, (ang - 0.75) / 1.3)); g.fillStyle = `rgba(70,30,22,${(0.3 * k * k).toFixed(3)})`; g.fillRect(x, 0, 4, 512); }
    const top = g.createLinearGradient(0, 0, 0, 150); top.addColorStop(0, "rgba(60,25,18,0.34)"); top.addColorStop(1, "rgba(60,25,18,0)"); g.fillStyle = top; g.fillRect(0, 0, 1024, 150);
    const chin = g.createLinearGradient(0, 430, 0, 512); chin.addColorStop(0, "rgba(60,25,18,0)"); chin.addColorStop(1, "rgba(60,25,18,0.36)"); g.fillStyle = chin; g.fillRect(0, 430, 1024, 82);
    const F = 512, face = document.createElement("canvas");
    face.width = face.height = F;
    drawFace(face.getContext("2d")!, F, spec, opts);
    // columns covering angles -80..80 degrees around the front
    for (let x = 0; x < 1024; x++) {
      const ang = (x / 1024 - 0.5) * Math.PI * 2;
      if (Math.abs(ang) > 1.4) continue;
      const sx = (0.5 + Math.sin(ang) / 2) * F;
      g.drawImage(face, sx, 0, 1, F, x, 0, 1, 512);
    }
  });
