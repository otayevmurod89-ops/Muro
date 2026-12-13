// Ancient-Rome pieces for the pizza story, built as effects in the avatars' style: matte blocks and discs,
// with canvas-drawn textures (cheese, char, brick, marble, planks, woven baskets, printed cardboard).
// Every piece is a pure function of the local frame.
//
//   pizza   { pos, kind, size (radius, 1.1), tilt [x, z] degrees, spin (degrees per frame while flying),
//             arc { f0, f1, from: [x, y, z], to: [x, y, z], height }, kinds [{ f, v }] }
//           kind: "pepperoni" | "purple" | "fish" | "burnt" | "flat" | "dough"; kinds switches it from frame f on.
//   tower   { pos, height (24), radius (2.6), lean (degrees, toward +X) or leans [{ f, v }] (eased between keys),
//             missing (how many bottom bricks pulled out on the camera side, 0..6), color }
//   oven    { pos, yaw, scale (1), fire (true), glow (1) }   a brick dome oven with a glowing mouth facing +Z (after yaw)
//   stall   { pos, yaw, awning ("#c2633a"), stripe ("#efe6d2"), goods: ["apples", "grapes", "lemons", ...] }
//           a market stall: plank counter, baskets of fruit at the front, melons and bread on a back shelf,
//           amphorae at the foot. goods kinds: apples, tomatoes, lemons, oranges, grapes, melons, bread, fish
//   pizzaStack { pos, count (6), size (1.1), boxes (true) }  a stack of printed pizza boxes (or bare pizzas)
import * as THREE from "three";
import { vfx } from "./index";
import { rng } from "../core/rng";
import { makeCanvas, toTexture, fbmField } from "../tex/textures";

const d2r = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mat = (color: string, rough = 0.85, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const texMat = (canvas: HTMLCanvasElement, repeat: [number, number] = [1, 1], rough = 0.85, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ map: toTexture(canvas, repeat), roughness: rough, metalness: 0, ...extra });
const mesh = (geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true; o.receiveShadow = true;
  return o;
};
type Key = { f: number; v: any };
const stepKey = (keys: Key[] | undefined, f: number, fallback: any) => {
  let v = fallback;
  for (const k of [...(keys ?? [])].sort((a, b) => a.f - b.f)) if (f >= k.f) v = k.v;
  return v;
};
/** numeric keys eased (smoothstep) from one to the next */
const easeKeys = (keys: Key[] | undefined, f: number, fallback: number) => {
  const ks = [...(keys ?? [])].sort((a, b) => a.f - b.f);
  if (!ks.length) return fallback;
  if (f <= ks[0].f) return ks[0].v;
  for (let i = 1; i < ks.length; i++) {
    if (f <= ks[i].f) {
      const u = (f - ks[i - 1].f) / Math.max(1, ks[i].f - ks[i - 1].f), e = u * u * (3 - 2 * u);
      return ks[i - 1].v + (ks[i].v - ks[i - 1].v) * e;
    }
  }
  return ks[ks.length - 1].v;
};

// ---------------------------------------------------------------- canvas textures (cached per key)
const cache = new Map<string, HTMLCanvasElement>();
const cached = (key: string, make: () => HTMLCanvasElement) => {
  let c = cache.get(key);
  if (!c) { c = make(); cache.set(key, c); }
  return c;
};
const rgb = (hex: string) => { const c = new THREE.Color(hex); return [c.r * 255, c.g * 255, c.b * 255]; };
const css = (c: number[], a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
/** fill a canvas with fbm noise between two colours */
const noiseFill = (ctx: CanvasRenderingContext2D, S: number, seed: number, dark: string, light: string, cells = 6, contrast = 1) => {
  const f = fbmField(S, seed, cells, 5), A = rgb(dark), B = rgb(light), img = ctx.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const t = clamp01(0.5 + (f[i] - 0.5) * 2 * contrast), c = mix(A, B, t);
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
};

/** pizza top: tomato edge, mottled melted cheese with browned bubbles */
const pizzaTop = (top: string, sauce: string | null, seed: number) => cached(`top${top}${sauce}${seed}`, () => {
  const S = 256, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, new THREE.Color(top).multiplyScalar(0.82).getStyle(), new THREE.Color(top).lerp(new THREE.Color("#fff6d8"), 0.25).getStyle(), 5, 1.2);
  if (sauce) { // sauce showing through around the rim and in patches
    ctx.strokeStyle = sauce; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = css(rgb(sauce), 0.55); ctx.beginPath();
      ctx.ellipse(r() * S, r() * S, 4 + r() * 10, 3 + r() * 7, r() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let i = 0; i < 40; i++) { // browned bubbles
    const x = r() * S, y = r() * S, rad = 2 + r() * 6;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, "rgba(150,80,20,0.75)"); g.addColorStop(1, "rgba(150,80,20,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 30; i++) { // herb flecks
    ctx.fillStyle = r() < 0.5 ? "#3f6a2a" : "#2f5020";
    ctx.fillRect(r() * S, r() * S, 2 + r() * 3, 1.5 + r() * 2);
  }
  return canvas;
});
/** crust: golden with charred leopard spots */
const crustTex = (base: string, seed: number, char = 0.6) => cached(`crust${base}${seed}${char}`, () => {
  const S = 256, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, new THREE.Color(base).multiplyScalar(0.78).getStyle(), new THREE.Color(base).lerp(new THREE.Color("#fff0c8"), 0.2).getStyle(), 6, 1.1);
  for (let i = 0; i < 60 * char; i++) {
    const x = r() * S, y = r() * S, rad = 2 + r() * 7;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, "rgba(40,22,12,0.85)"); g.addColorStop(0.6, "rgba(90,45,18,0.5)"); g.addColorStop(1, "rgba(90,45,18,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
  }
  return canvas;
});
/** a pepperoni slice: darker rim, fat dots */
const pepTex = (c: string, seed: number) => cached(`pep${c}${seed}`, () => {
  const S = 64, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, new THREE.Color(c).multiplyScalar(0.7).getStyle(), c, 3, 1);
  for (let i = 0; i < 9; i++) { ctx.fillStyle = "rgba(240,190,160,0.55)"; ctx.beginPath(); ctx.arc(r() * S, r() * S, 1.5 + r() * 2.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = "rgba(60,10,10,0.6)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); ctx.stroke();
  return canvas;
});
/** bricks in running bond with mortar, scorched toward the top if soot > 0 */
const brickTex = (light: string, dark: string, seed: number, rows = 8, soot = 0) => cached(`brick${light}${dark}${seed}${rows}${soot}`, () => {
  const S = 512, { canvas, ctx } = makeCanvas(S), r = rng(seed), h = S / rows, w = h * 2.2;
  noiseFill(ctx, S, seed + 7, "#6e5a48", "#a89880", 12, 1);                     // mortar
  const L = rgb(light), D = rgb(dark);
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * w / 2;
    for (let x = -w; x < S + w; x += w) {
      const c = mix(D, L, r()), j = 3;
      ctx.fillStyle = css(c); ctx.fillRect(x + off + j, row * h + j, w - 2 * j, h - 2 * j);
      ctx.fillStyle = "rgba(255,240,220,0.08)"; ctx.fillRect(x + off + j, row * h + j, w - 2 * j, 4);      // lit top edge
      ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(x + off + j, row * h + h - j - 4, w - 2 * j, 4);    // shaded bottom edge
      for (let k = 0; k < 6; k++) { ctx.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.1})`; ctx.fillRect(x + off + r() * w, row * h + r() * h, 3 + r() * 6, 2 + r() * 3); }
    }
  }
  if (soot > 0) {
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, `rgba(20,12,8,${soot})`); g.addColorStop(0.5, `rgba(20,12,8,${soot * 0.3})`); g.addColorStop(1, "rgba(20,12,8,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  }
  return canvas;
});
/** cut stone blocks (oven base, tower plinth) */
const blockTex = (light: string, seed: number, rows = 4, cols = 3) => cached(`block${light}${seed}${rows}${cols}`, () => {
  const S = 512, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, new THREE.Color(light).multiplyScalar(0.8).getStyle(), light, 8, 1);
  ctx.strokeStyle = "rgba(60,48,36,0.55)"; ctx.lineWidth = 5;
  const h = S / rows;
  for (let row = 0; row <= rows; row++) { ctx.beginPath(); ctx.moveTo(0, row * h); ctx.lineTo(S, row * h); ctx.stroke(); }
  for (let row = 0; row < rows; row++) {
    const w = S / cols, off = (row % 2) * w / 2 + (r() - 0.5) * 20;
    for (let x = off; x < S + w; x += w) { ctx.beginPath(); ctx.moveTo(x, row * h); ctx.lineTo(x, row * h + h); ctx.stroke(); }
  }
  return canvas;
});
/** white marble: soft grey veins and faint horizontal masonry lines */
const marbleTex = (base: string, seed: number) => cached(`marble${base}${seed}`, () => {
  const S = 512, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, new THREE.Color(base).multiplyScalar(0.88).getStyle(), new THREE.Color(base).lerp(new THREE.Color("#ffffff"), 0.3).getStyle(), 4, 0.8);
  for (let v = 0; v < 9; v++) { // veins: wandering polylines
    let x = r() * S, y = r() * S, a = r() * Math.PI * 2;
    ctx.strokeStyle = `rgba(120,112,100,${0.15 + r() * 0.2})`; ctx.lineWidth = 0.8 + r() * 1.8;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 40; k++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 8; y += Math.sin(a) * 8; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(110,100,86,0.35)"; ctx.lineWidth = 2;
  for (let row = 1; row < 8; row++) { ctx.beginPath(); ctx.moveTo(0, row * S / 8); ctx.lineTo(S, row * S / 8); ctx.stroke(); }
  for (let row = 0; row < 8; row++) for (let k = 0; k < 4; k++) {
    const x = ((k + (row % 2) * 0.5) * S) / 4; ctx.beginPath(); ctx.moveTo(x, row * S / 8); ctx.lineTo(x, (row + 1) * S / 8); ctx.stroke();
  }
  return canvas;
});
/** wooden planks with grain and knots; planks run along U */
const plankTex = (base: string, seed: number, planks = 5) => cached(`plank${base}${seed}${planks}`, () => {
  const S = 512, { canvas, ctx } = makeCanvas(S), r = rng(seed), h = S / planks, B = rgb(base);
  for (let i = 0; i < planks; i++) {
    const c = mix(B, [B[0] * 0.75, B[1] * 0.72, B[2] * 0.7], r() * 0.8);
    ctx.fillStyle = css(c); ctx.fillRect(0, i * h, S, h);
    for (let k = 0; k < 26; k++) { // grain
      const y = i * h + r() * h, amp = 1 + r() * 3, ph = r() * 6;
      ctx.strokeStyle = `rgba(40,22,10,${0.08 + r() * 0.16})`; ctx.lineWidth = 0.6 + r() * 1.4;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= S; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.02 + ph) * amp);
      ctx.stroke();
    }
    if (r() < 0.7) { // a knot
      const x = r() * S, y = i * h + h * (0.3 + r() * 0.4);
      ctx.fillStyle = "rgba(50,28,12,0.6)"; ctx.beginPath(); ctx.ellipse(x, y, 7 + r() * 5, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(20,10,4,0.55)"; ctx.fillRect(0, i * h, S, 3);                              // gap between planks
    ctx.fillStyle = "rgba(255,230,190,0.10)"; ctx.fillRect(0, i * h + 3, S, 3);
  }
  return canvas;
});
/** woven wicker for baskets */
const wickerTex = (seed: number) => cached(`wicker${seed}`, () => {
  const S = 256, { canvas, ctx } = makeCanvas(S), r = rng(seed), n = 16, c = S / n;
  ctx.fillStyle = "#5e4022"; ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const across = (x + y) % 2 === 0, tone = 150 + r() * 40;
    const g = across ? ctx.createLinearGradient(x * c, y * c, x * c, y * c + c) : ctx.createLinearGradient(x * c, y * c, x * c + c, y * c);
    g.addColorStop(0, `rgb(${tone * 0.6},${tone * 0.42},${tone * 0.22})`); g.addColorStop(0.5, `rgb(${tone},${tone * 0.74},${tone * 0.42})`); g.addColorStop(1, `rgb(${tone * 0.6},${tone * 0.42},${tone * 0.22})`);
    ctx.fillStyle = g; ctx.fillRect(x * c + 1, y * c + 1, c - 2, c - 2);
  }
  return canvas;
});
/** striped cloth for awnings, with folds */
const clothTex = (a: string, b: string, seed: number, stripes = 6) => cached(`cloth${a}${b}${seed}${stripes}`, () => {
  const S = 512, { canvas, ctx } = makeCanvas(S), r = rng(seed), w = S / stripes;
  for (let i = 0; i < stripes; i++) { ctx.fillStyle = i % 2 ? b : a; ctx.fillRect(i * w, 0, w, S); }
  for (let k = 0; k < 2200; k++) { ctx.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.03 + r() * 0.04})`; ctx.fillRect(r() * S, r() * S, 1 + r() * 2, 6 + r() * 20); }
  for (let i = 0; i < stripes * 2; i++) { // soft fold shadows
    const x = (i + 0.5) * w / 2, g = ctx.createLinearGradient(x - w / 4, 0, x + w / 4, 0);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, "rgba(0,0,0,0.12)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(x - w / 4, 0, w / 2, S);
  }
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(0, S - 10, S, 10);                                   // hem
  return canvas;
});
/** striped melon rind */
const melonTex = (seed: number) => cached(`melon${seed}`, () => {
  const S = 256, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, "#2f5a22", "#4e8a34", 6, 1);
  for (let i = 0; i < 12; i++) {
    const x0 = (i / 12) * S; ctx.strokeStyle = "rgba(20,48,16,0.85)"; ctx.lineWidth = 7 + r() * 5;
    ctx.beginPath(); ctx.moveTo(x0, 0);
    for (let y = 0; y <= S; y += 16) ctx.lineTo(x0 + Math.sin(y * 0.08 + i) * 4, y);
    ctx.stroke();
  }
  return canvas;
});
/** smooth fruit skin with a soft highlight band and freckles */
const skinTex = (c: string, seed: number, freckles = 40, blush: string | null = null) => cached(`skin${c}${seed}${freckles}${blush}`, () => {
  const S = 128, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, new THREE.Color(c).multiplyScalar(0.78).getStyle(), new THREE.Color(c).lerp(new THREE.Color("#ffffff"), 0.08).getStyle(), 4, 0.9);
  if (blush) { const g = ctx.createLinearGradient(0, 0, 0, S); g.addColorStop(0, css(rgb(blush), 0.6)); g.addColorStop(0.5, css(rgb(blush), 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S); }
  for (let i = 0; i < freckles; i++) { ctx.fillStyle = `rgba(255,240,200,${0.15 + r() * 0.2})`; ctx.fillRect(r() * S, r() * S, 1.2, 1.2); }
  return canvas;
});
/** bread crust: golden with floury patches and slash marks */
const breadTex = (seed: number) => cached(`bread${seed}`, () => {
  const S = 256, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, "#8a5424", "#d6a05a", 5, 1.1);
  for (let i = 0; i < 25; i++) { ctx.fillStyle = `rgba(250,240,220,${0.15 + r() * 0.25})`; ctx.beginPath(); ctx.ellipse(r() * S, r() * S, 6 + r() * 12, 3 + r() * 6, r() * 3, 0, Math.PI * 2); ctx.fill(); }
  for (let i = 0; i < 4; i++) { ctx.strokeStyle = "rgba(240,210,150,0.9)"; ctx.lineWidth = 6; const x = 40 + i * 55; ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x + 30, 200); ctx.stroke(); }
  return canvas;
});
/** terracotta with a painted black band and meander */
const terracottaTex = (seed: number) => cached(`terra${seed}`, () => {
  const S = 256, { canvas, ctx } = makeCanvas(S);
  noiseFill(ctx, S, seed, "#9a4e2a", "#c8754a", 6, 1);
  ctx.fillStyle = "#2a1a14"; ctx.fillRect(0, S * 0.42, S, 18);
  ctx.strokeStyle = "#2a1a14"; ctx.lineWidth = 3;
  for (let x = 0; x < S; x += 24) { ctx.beginPath(); ctx.moveTo(x, S * 0.42 + 28); ctx.lineTo(x, S * 0.42 + 44); ctx.lineTo(x + 14, S * 0.42 + 44); ctx.lineTo(x + 14, S * 0.42 + 34); ctx.lineTo(x + 6, S * 0.42 + 34); ctx.stroke(); }
  return canvas;
});
/** cardboard pizza-box lid: a red ring, a pizza drawing and "PIZZA" */
const boxLidTex = (seed: number) => cached(`lid${seed}`, () => {
  const S = 256, { canvas, ctx } = makeCanvas(S), r = rng(seed);
  noiseFill(ctx, S, seed, "#b58c54", "#d8b47a", 10, 0.8);
  for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(90,60,30,${0.05 + r() * 0.08})`; ctx.fillRect(r() * S, r() * S, 1 + r() * 3, 1); }
  ctx.strokeStyle = "#b3262e"; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.36, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#e0a85a"; ctx.beginPath(); ctx.arc(S / 2, S * 0.44, S * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2cf6a"; ctx.beginPath(); ctx.arc(S / 2, S * 0.44, S * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b8322a"; for (const [dx, dy] of [[-12, -8], [10, -12], [0, 8], [14, 8], [-14, 10]]) { ctx.beginPath(); ctx.arc(S / 2 + dx, S * 0.44 + dy, 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#b3262e"; ctx.font = "bold 34px sans-serif"; ctx.textAlign = "center"; ctx.fillText("PIZZA", S / 2, S * 0.72);
  return canvas;
});
const boxSideTex = (seed: number) => cached(`boxside${seed}`, () => {
  const S = 128, { canvas, ctx } = makeCanvas(S);
  noiseFill(ctx, S, seed, "#a67c48", "#c9a06a", 8, 0.8);
  ctx.fillStyle = "rgba(60,40,20,0.35)"; for (let x = 0; x < S; x += 6) ctx.fillRect(x, 0, 1, S);       // corrugation
  ctx.fillStyle = "#b3262e"; ctx.fillRect(0, S * 0.4, S, S * 0.2);
  return canvas;
});

// ---------------------------------------------------------------- pizza
const PIZZA: Record<string, { crust: string; top: string | null; sauce: string | null; dots: string | null; dotCount: number; flat?: number; char?: number; olives?: boolean }> = {
  pepperoni: { crust: "#e0a85a", top: "#f2cf6a", sauce: "#c4381f", dots: "#b8322a", dotCount: 8, olives: true },
  purple:    { crust: "#e0a85a", top: "#7a3a80", sauce: "#4a1a50", dots: "#3e1440", dotCount: 10 },
  fish:      { crust: "#e0a85a", top: "#e8c878", sauce: "#c4381f", dots: "#9aa6ae", dotCount: 5 },
  burnt:     { crust: "#2a1f1a", top: "#1a1412", sauce: null, dots: "#0e0a08", dotCount: 4, char: 3 },
  flat:      { crust: "#d8b07a", top: "#e6c890", sauce: null, dots: null, dotCount: 0, flat: 0.35 },
  dough:     { crust: "#f1e6cf", top: null, sauce: null, dots: null, dotCount: 0, char: 0 },
};
/** a small fish: body, tail fin, eye */
const fishMesh = (len: number, color: string) => {
  const g = new THREE.Group(), m = mat(color, 0.35, { metalness: 0.25 });
  const body = mesh(new THREE.SphereGeometry(len / 2, 12, 8), m); body.scale.set(1, 0.32, 0.45); g.add(body);
  const tail = mesh(new THREE.ConeGeometry(len * 0.22, len * 0.3, 4), m, -len * 0.55, 0, 0); tail.rotation.z = Math.PI / 2; tail.scale.set(1, 1, 0.3); g.add(tail);
  g.add(mesh(new THREE.SphereGeometry(len * 0.05, 6, 6), mat("#111111", 0.4), len * 0.33, len * 0.05, len * 0.15));
  return g;
};
vfx.add("pizza", (p, seed) => {
  const R = p.size ?? 1.1, outer = new THREE.Group(), spinner = new THREE.Group();
  outer.add(spinner);
  const variants: Record<string, THREE.Group> = {};
  for (const [name, k] of Object.entries(PIZZA)) {
    const g = new THREE.Group(), r = rng(seed + name.length * 31), th = 0.22 * (k.flat ?? 1);
    const crustM = texMat(crustTex(k.crust, seed + 3, k.char ?? 0.6), [2, 1], 0.8);
    g.add(mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.88, th, 36), crustM));
    // puffy rim (cornicione)
    if (!k.flat) { const rim = mesh(new THREE.TorusGeometry(R * 0.9, th * 0.75, 10, 40), crustM, 0, th * 0.25, 0); rim.rotation.x = Math.PI / 2; g.add(rim); }
    else g.add(mesh(new THREE.CylinderGeometry(R, R * 0.97, th, 36), crustM));
    if (k.top) {
      const top = mesh(new THREE.CircleGeometry(R * 0.86, 36), texMat(pizzaTop(k.top, k.sauce, seed + name.length), [1, 1], 0.55), 0, th / 2 + 0.03, 0);
      top.rotation.x = -Math.PI / 2; g.add(top);
    } else if (name === "dough") {
      const top = mesh(new THREE.CircleGeometry(R * 0.86, 36), texMat(crustTex("#f6eedc", seed + 9, 0), [1, 1], 0.9), 0, th / 2 + 0.02, 0);
      top.rotation.x = -Math.PI / 2; g.add(top);
    }
    if (k.dots) for (let i = 0; i < k.dotCount; i++) {
      const a = (i / k.dotCount) * Math.PI * 2 + r() * 0.5, d = (i % 3 === 0 ? 0.2 : 0.55 + r() * 0.12) * R;
      if (name === "fish") {
        const fsh = fishMesh(R * 0.6, k.dots); fsh.position.set(Math.cos(a) * d * 0.8, th / 2 + 0.1, Math.sin(a) * d * 0.8); fsh.rotation.y = -a + Math.PI / 2; g.add(fsh);
      } else {
        const pep = mesh(new THREE.CylinderGeometry(R * 0.15, R * 0.15, 0.05, 16), texMat(pepTex(k.dots, seed + i), [1, 1], 0.5), Math.cos(a) * d, th / 2 + 0.07, Math.sin(a) * d);
        pep.rotation.z = (r() - 0.5) * 0.15; g.add(pep);
      }
    }
    if (k.olives) for (let i = 0; i < 5; i++) {
      const a = r() * Math.PI * 2, d = (0.3 + r() * 0.4) * R;
      const o = mesh(new THREE.TorusGeometry(0.06 * R, 0.03 * R, 6, 12), mat("#1e1e16", 0.4), Math.cos(a) * d, th / 2 + 0.08, Math.sin(a) * d);
      o.rotation.x = Math.PI / 2; g.add(o);
    }
    if (name === "pepperoni" || name === "fish") for (let i = 0; i < 4; i++) { // basil leaves
      const a = r() * Math.PI * 2, d = (0.2 + r() * 0.45) * R;
      const leaf = mesh(new THREE.SphereGeometry(0.1 * R, 8, 6), mat("#2f6a26", 0.5), Math.cos(a) * d, th / 2 + 0.08, Math.sin(a) * d);
      leaf.scale.set(1.6, 0.2, 0.9); leaf.rotation.y = r() * 3; g.add(leaf);
    }
    g.visible = false;
    spinner.add(g); variants[name] = g;
  }
  const tilt = (p.tilt ?? [0, 0]) as number[];
  const update = (f: number) => {
    const kind = stepKey(p.kinds, f, p.kind ?? "pepperoni");
    for (const [n, g] of Object.entries(variants)) g.visible = n === kind;
    const pos = (p.pos ?? [0, 0, 0]) as number[];
    let [x, y, z] = pos;
    let spin = 0;
    const arc = p.arc as { f0: number; f1: number; from: number[]; to: number[]; height?: number } | undefined;
    if (arc && f >= arc.f0) {
      const u = clamp01((f - arc.f0) / Math.max(1, arc.f1 - arc.f0));
      x = arc.from[0] + (arc.to[0] - arc.from[0]) * u;
      y = arc.from[1] + (arc.to[1] - arc.from[1]) * u + 4 * (arc.height ?? 3) * u * (1 - u);
      z = arc.from[2] + (arc.to[2] - arc.from[2]) * u;
      spin = (Math.min(f, arc.f1) - arc.f0) * (p.spin ?? 24);
    } else if (arc) { x = arc.from[0]; y = arc.from[1]; z = arc.from[2]; }
    else if (p.spin) spin = f * p.spin;
    outer.position.set(x, y, z);
    outer.rotation.set(tilt[0] * d2r, 0, tilt[1] * d2r);
    spinner.rotation.y = spin * d2r;
  };
  update(0);
  return { object: outer, update };
});

// ---------------------------------------------------------------- leaning tower
vfx.add("tower", (p, seed) => {
  const H = p.height ?? 24, R = p.radius ?? 2.6, outer = new THREE.Group(), hinge = new THREE.Group(), lean = new THREE.Group();
  outer.add(hinge); hinge.add(lean);
  const base = p.color ?? "#e6dcc6";
  const stone = texMat(marbleTex(base, seed + 1), [2, 1], 0.7), ledge = texMat(marbleTex("#cfc4ac", seed + 2), [4, 0.3], 0.75);
  const col = mat(new THREE.Color(base).lerp(new THREE.Color("#ffffff"), 0.2).getStyle(), 0.6), hole = mat("#2e2620", 0.95);
  const tiers = 6, th = H / tiers;
  for (let i = 0; i < tiers; i++) {
    const r = R * (1 - i * 0.03), y0 = i * th;
    lean.add(mesh(new THREE.CylinderGeometry(r * (i ? 0.9 : 1), r * (i ? 0.9 : 1), th * 0.86, 28), stone, 0, y0 + th * 0.43, 0));
    lean.add(mesh(new THREE.CylinderGeometry(r + 0.25, r + 0.25, th * 0.08, 28), ledge, 0, y0 + th * 0.9, 0));
    lean.add(mesh(new THREE.CylinderGeometry(r + 0.12, r + 0.12, th * 0.05, 28), ledge, 0, y0 + th * 0.83, 0));
    // open gallery on the upper tiers: a ring of columns with dark arches behind them
    const n = i === 0 ? 10 : 14;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + (i % 2) * (Math.PI / n);
      if (i > 0) {
        lean.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, th * 0.72, 8), col, Math.sin(a) * (r + 0.05), y0 + th * 0.44, Math.cos(a) * (r + 0.05)));
        const a2 = a + Math.PI / n;
        const w = mesh(new THREE.BoxGeometry(r * 0.32, th * 0.5, 0.1), hole, Math.sin(a2) * (r * 0.9 + 0.01), y0 + th * 0.42, Math.cos(a2) * (r * 0.9 + 0.01));
        w.rotation.y = a2; lean.add(w);
      } else {
        // blind arcade on the ground floor: tall flat pilasters
        const pil = mesh(new THREE.BoxGeometry(0.35, th * 0.8, 0.15), col, Math.sin(a) * (r + 0.05), y0 + th * 0.42, Math.cos(a) * (r + 0.05));
        pil.rotation.y = a; lean.add(pil);
      }
    }
  }
  // bell chamber with a little roof
  lean.add(mesh(new THREE.CylinderGeometry(R * 0.66, R * 0.7, th * 0.7, 24), stone, 0, H + th * 0.35, 0));
  lean.add(mesh(new THREE.CylinderGeometry(R * 0.72, R * 0.72, th * 0.07, 24), ledge, 0, H + th * 0.72, 0));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, w = mesh(new THREE.BoxGeometry(0.55, th * 0.36, 0.1), hole, Math.sin(a) * R * 0.68, H + th * 0.36, Math.cos(a) * R * 0.68);
    w.rotation.y = a; lean.add(w);
  }
  // plinth
  lean.add(mesh(new THREE.CylinderGeometry(R + 0.45, R + 0.6, 0.5, 28), ledge, 0, 0.25, 0));
  // pulled-out bricks at the foot, on the +Z side: dark gaps, with the pulled blocks lying in front
  const missing = Math.min(6, p.missing ?? 0), r0 = rng(seed + 5);
  for (let k = 0; k < missing; k++) {
    const a = (k - (missing - 1) / 2) * 0.32 + (r0() - 0.5) * 0.1, y = 0.9 + (k % 2) * 0.9;
    const b = mesh(new THREE.BoxGeometry(0.9, 0.7, 0.3), hole, Math.sin(a) * (R + 0.02), y, Math.cos(a) * (R + 0.02));
    b.rotation.y = a;
    lean.add(b);
  }
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  const update = (f: number) => {
    const deg = p.leans ? easeKeys(p.leans, f, p.lean ?? 0) : p.lean ?? 0;
    outer.position.set(pos[0], pos[1] ?? 0, pos[2]);
    outer.rotation.y = (p.yaw ?? 0) * d2r;
    // pivot at the low edge of the base so the tower tips over its foot instead of sinking into the ground
    const side = Math.sign(deg) || 1;
    hinge.position.x = side * R; lean.position.x = -side * R;
    hinge.rotation.z = -deg * d2r;
  };
  update(0);
  return { object: outer, update };
});

// ---------------------------------------------------------------- brick oven
vfx.add("oven", (p, seed) => {
  const S = p.scale ?? 1, outer = new THREE.Group(), root = new THREE.Group();
  outer.add(root); root.scale.setScalar(S);
  const brick = texMat(brickTex("#b8603a", "#7e3a20", seed + 1, 10, 0.55), [3, 1.4], 0.9);
  const arch = texMat(brickTex("#9a4a2a", "#5e2a18", seed + 2, 4, 0.3), [1, 1], 0.9);
  const base = texMat(blockTex("#d4c6aa", seed + 3), [2, 1], 0.9);
  root.add(mesh(new THREE.BoxGeometry(5, 2, 4.6), base, 0, 1, 0));                                       // stone base
  root.add(mesh(new THREE.BoxGeometry(5.3, 0.22, 4.9), mat("#bfb093", 0.85), 0, 2.05, 0));                 // hearth slab
  const dome = new THREE.SphereGeometry(2.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  root.add(mesh(dome, brick, 0, 2.1, -0.1));
  // arched mouth: a brick frame with a round top, deep dark opening, fire inside
  root.add(mesh(new THREE.BoxGeometry(2.2, 1.2, 0.8), arch, 0, 2.7, 2.0));
  const archRing = mesh(new THREE.TorusGeometry(0.8, 0.28, 8, 20, Math.PI), arch, 0, 3.3, 2.05);
  root.add(archRing);
  const glow = p.glow ?? 1;
  const hole = mesh(new THREE.BoxGeometry(1.5, 1.0, 0.3), mat("#140a06", 0.95), 0, 2.65, 2.3);
  root.add(hole);
  const holeTop = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 16, 1, false, -Math.PI / 2, Math.PI), mat("#140a06", 0.95), 0, 3.15, 2.3);
  holeTop.rotation.x = Math.PI / 2; root.add(holeTop);
  const fireMat = mat("#ff8a2a", 0.6, { emissive: new THREE.Color("#ff6a1a"), emissiveIntensity: 1.8 * glow });
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const fl = mesh(new THREE.ConeGeometry(0.16 + (i % 2) * 0.06, 0.6, 7), fireMat, -0.5 + i * 0.25, 2.5, 2.25);
    fl.castShadow = false; root.add(fl); flames.push(fl);
  }
  for (let i = 0; i < 3; i++) { // logs at the mouth
    const lg = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 8), mat("#3a2414", 0.95), -0.4 + i * 0.4, 2.25, 2.2);
    lg.rotation.z = Math.PI / 2; lg.rotation.y = (i - 1) * 0.4; root.add(lg);
  }
  const chimney = mesh(new THREE.CylinderGeometry(0.4, 0.45, 1.6, 12), texMat(brickTex("#6a3a24", "#2a1810", seed + 4, 6, 0.6), [1, 1], 0.95), 0.9, 4.7, -0.6);
  root.add(chimney);
  // a wooden pizza peel leaning on the side
  const peel = new THREE.Group();
  peel.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 8), mat("#8a6238", 0.8), 0, 1.8, 0));
  peel.add(mesh(new THREE.BoxGeometry(1.0, 1.1, 0.06), texMat(plankTex("#b88a54", seed + 5, 3), [1, 1], 0.8), 0, 0.55, 0));
  peel.position.set(2.75, 0, 1.4); peel.rotation.z = 0.22; root.add(peel);
  let light: THREE.PointLight | null = null;
  if (p.fire !== false) { light = new THREE.PointLight("#ff8a3a", 6 * glow, 14, 1.6); light.position.set(0, 2.6, 3.4); root.add(light); }
  else for (const fl of flames) fl.visible = false;
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  outer.position.set(pos[0], pos[1] ?? 0, pos[2]);
  outer.rotation.y = (p.yaw ?? 0) * d2r;
  const update = (f: number) => {
    const flick = 0.85 + 0.15 * Math.sin(f * 0.9) * Math.sin(f * 0.37 + 1);
    fireMat.emissiveIntensity = 1.8 * glow * flick;
    flames.forEach((fl, i) => { fl.scale.y = 0.8 + 0.35 * Math.abs(Math.sin(f * 0.5 + i * 1.7)); });
    if (light) light.intensity = 6 * glow * flick;
  };
  update(0);
  return { object: outer, update };
});

// ---------------------------------------------------------------- market stall
type Fruit = { make: (r: () => number) => THREE.Object3D; size: number };
const leafMat = () => mat("#3f7a2a", 0.6);
const stemMat = () => mat("#4a3018", 0.9);
const FRUIT: Record<string, Fruit> = {
  apples: { size: 0.26, make: (r) => {
    const g = new THREE.Group(), s = 0.24 + r() * 0.04;
    const b = mesh(new THREE.SphereGeometry(s, 16, 12), texMat(skinTex(r() < 0.75 ? "#b8241c" : "#c8a02a", 1 + Math.floor(r() * 3), 30, "#e8c040"), [1, 1], 0.45)); b.scale.y = 0.88; g.add(b);
    g.add(mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.12, 5), stemMat(), 0, s * 0.92, 0));
    if (r() < 0.4) { const lf = mesh(new THREE.SphereGeometry(0.06, 6, 4), leafMat(), 0.05, s * 0.95, 0); lf.scale.set(1.6, 0.25, 0.8); g.add(lf); }
    return g;
  } },
  tomatoes: { size: 0.24, make: (r) => {
    const g = new THREE.Group(), s = 0.22 + r() * 0.04;
    const b = mesh(new THREE.SphereGeometry(s, 16, 12), texMat(skinTex("#d02a1a", 4, 20), [1, 1], 0.3)); b.scale.y = 0.78; g.add(b);
    for (let k = 0; k < 5; k++) { const lf = mesh(new THREE.BoxGeometry(0.03, 0.015, 0.13), leafMat(), Math.sin(k * 1.26) * 0.05, s * 0.78, Math.cos(k * 1.26) * 0.05); lf.rotation.y = k * 1.26; g.add(lf); }
    return g;
  } },
  lemons: { size: 0.24, make: (r) => {
    const g = new THREE.Group(), s = 0.2 + r() * 0.03;
    const b = mesh(new THREE.SphereGeometry(s, 16, 12), texMat(skinTex("#e8c22a", 5, 80), [1, 1], 0.5)); b.scale.set(1.35, 1, 1); g.add(b);
    for (const sx of [-1, 1]) { const tip = mesh(new THREE.SphereGeometry(0.05, 6, 4), b.material as THREE.Material, sx * s * 1.33, 0, 0); g.add(tip); }
    return g;
  } },
  oranges: { size: 0.25, make: (r) => {
    const g = new THREE.Group(), s = 0.23 + r() * 0.03;
    g.add(mesh(new THREE.SphereGeometry(s, 16, 12), texMat(skinTex("#e07a1a", 6, 120), [1, 1], 0.55)));
    g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 5), stemMat(), 0, s, 0));
    return g;
  } },
  grapes: { size: 0.4, make: (r) => {
    const g = new THREE.Group(), green = r() < 0.3, m = mat(green ? "#9ab84a" : "#4a1e58", 0.3);
    const rows = 5;
    for (let row = 0; row < rows; row++) {
      const n = Math.max(1, rows - row), rad = 0.04 + n * 0.035, y = -row * 0.09;
      for (let k = 0; k < n + 2; k++) {
        const a = (k / (n + 2)) * Math.PI * 2 + row;
        g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), m, Math.cos(a) * rad, y, Math.sin(a) * rad));
      }
    }
    g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 5), stemMat(), 0, 0.1, 0));
    g.rotation.z = Math.PI / 2 + (r() - 0.5) * 0.6; // lying on its side
    g.position.y = -0.05;
    return g;
  } },
  fish: { size: 0.45, make: (r) => { const f = fishMesh(0.8, r() < 0.5 ? "#9aa6ae" : "#b4bcc0"); f.rotation.y = r() * 3; return f; } },
};
const melonMesh = (r: () => number, s = 0.5) => {
  const b = mesh(new THREE.SphereGeometry(s, 20, 14), texMat(melonTex(7), [1, 1], 0.45));
  b.scale.set(1.15, 0.9, 0.9); b.rotation.y = r() * 3;
  return b;
};
const breadMesh = (r: () => number) => {
  const g = new THREE.Group(), round = r() < 0.5;
  const b = mesh(new THREE.SphereGeometry(0.32, 16, 10), texMat(breadTex(8 + Math.floor(r() * 2)), [1, 1], 0.85));
  if (round) b.scale.set(1, 0.55, 1); else b.scale.set(1.6, 0.5, 0.75);
  g.add(b); g.rotation.y = r() * 3;
  return g;
};
/** an open basket with a heap of one fruit kind */
const basket = (kind: string, r: () => number, w = 1.3, d = 0.9) => {
  const g = new THREE.Group(), wm = texMat(wickerTex(3), [3, 1], 0.9);
  const shell = mesh(new THREE.CylinderGeometry(w / 2, w / 2.4, 0.42, 20, 1, true), wm, 0, 0.21, 0);
  (shell.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  shell.scale.z = d / w; g.add(shell);
  const rim = mesh(new THREE.TorusGeometry(w / 2, 0.05, 6, 24), mat("#8a6234", 0.85), 0, 0.42, 0); rim.rotation.x = Math.PI / 2; rim.scale.y = d / w; g.add(rim);
  g.add(mesh(new THREE.CylinderGeometry(w / 2.4, w / 2.4, 0.04, 20), mat("#5e4022"), 0, 0.02, 0));
  const fr = FRUIT[kind] ?? FRUIT.apples, s = fr.size, rows = [[0, 0.32], [1, 0.55]];
  for (const [layer, y] of rows) {
    const rad = layer ? w * 0.18 : w * 0.34, n = layer ? 3 : 7;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + layer * 0.5 + r() * 0.3;
      const o = fr.make(r); o.position.x += Math.cos(a) * rad; o.position.z += Math.sin(a) * rad * (d / w); o.position.y += y + (kind === "grapes" ? 0.1 : 0);
      g.add(o);
    }
    if (!layer) { const o = fr.make(r); o.position.y += y + s * 0.6; g.add(o); }
  }
  return g;
};
const amphora = (r: () => number, h = 1.5) => {
  const pts: THREE.Vector2[] = [];
  const prof = [[0.0, 0], [0.14, 0.02], [0.32, 0.25], [0.42, 0.55], [0.4, 0.78], [0.24, 0.92], [0.12, 0.98], [0.12, 1.12], [0.17, 1.16]];
  for (const [x, y] of prof) pts.push(new THREE.Vector2(x * h * 0.9, y * h));
  const g = new THREE.Group(), m = texMat(terracottaTex(9), [1, 1], 0.8);
  g.add(mesh(new THREE.LatheGeometry(pts, 20), m));
  for (const sx of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(0.13 * h, 0.03 * h, 6, 10, Math.PI), m, sx * 0.2 * h, 1.0 * h, 0); hd.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(hd); }
  g.rotation.y = r() * 3;
  return g;
};
const COLOR_TO_KIND: Record<string, string> = { "#c94a2a": "apples", "#d6a548": "lemons", "#7d8a4a": "grapes", "#6a2a6e": "grapes" };
vfx.add("stall", (p, seed) => {
  const outer = new THREE.Group(), r = rng(seed + 11);
  const plank = texMat(plankTex("#8a6440", seed + 1, 5), [1, 1], 0.85), post = texMat(plankTex("#6e4a2c", seed + 2, 2), [0.3, 3], 0.85);
  // counter: plank box with a darker top board and a cloth drape on the front
  outer.add(mesh(new THREE.BoxGeometry(5, 1.5, 2.2), plank, 0, 0.75, 0));
  outer.add(mesh(new THREE.BoxGeometry(5.3, 0.14, 2.4), texMat(plankTex("#7a5432", seed + 3, 4), [1, 1], 0.8), 0, 1.57, 0));
  const drape = mesh(new THREE.PlaneGeometry(4.8, 0.9, 12, 1), texMat(clothTex(p.awning ?? "#c2633a", p.stripe ?? "#efe6d2", seed + 4, 10), [1, 1], 0.95), 0, 1.05, 1.11);
  outer.add(drape);
  for (const sx of [-2.35, 2.35]) for (const sz of [-1.0, 1.0]) outer.add(mesh(new THREE.BoxGeometry(0.22, 6.6, 0.22), post, sx, 3.3, sz));
  outer.add(mesh(new THREE.BoxGeometry(5.0, 0.16, 0.16), post, 0, 6.5, 1.0));
  // awning: one cloth plane, sloped toward the front, with a scalloped valance
  const aw = mesh(new THREE.PlaneGeometry(5.8, 3.0, 1, 1), texMat(clothTex(p.awning ?? "#c2633a", p.stripe ?? "#efe6d2", seed + 5, 8), [1, 1], 0.95), 0, 6.8, 0.3);
  aw.rotation.x = -Math.PI / 2 + 0.22; (aw.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; outer.add(aw);
  for (let i = 0; i < 8; i++) {
    const sc = mesh(new THREE.CircleGeometry(0.36, 12, Math.PI, Math.PI), mat(i % 2 ? (p.stripe ?? "#efe6d2") : (p.awning ?? "#c2633a"), 0.95), -2.9 + (i + 0.5) * (5.8 / 8), 6.48, 1.78);
    (sc.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; outer.add(sc);
  }
  // goods
  const raw = (p.goods ?? ["apples", "grapes", "lemons", "tomatoes"]) as string[];
  const kinds = raw.map((g) => COLOR_TO_KIND[g] ?? (g.startsWith("#") ? "apples" : g));
  const front = kinds.filter((k) => FRUIT[k]);
  const pick = (i: number) => front.length ? front[i % front.length] : ["apples", "grapes", "lemons"][i % 3];
  for (let i = 0; i < 3; i++) {
    const b = basket(pick(i + Math.floor(seed) % 3), r); b.position.set(-1.6 + i * 1.6, 1.64, 0.45); b.rotation.y = (r() - 0.5) * 0.3; outer.add(b);
  }
  // back shelf: melons and loaves
  outer.add(mesh(new THREE.BoxGeometry(5, 0.5, 0.8), plank, 0, 1.89, -0.65));
  const back = kinds.includes("bread") ? ["bread", "melon"] : ["melon", "bread"];
  for (let i = 0; i < 5; i++) {
    const what = back[i % 2], x = -2 + i, o = what === "melon" ? melonMesh(r, 0.42) : breadMesh(r);
    o.position.set(x, what === "melon" ? 2.5 : 2.3, -0.6); outer.add(o);
  }
  // hanging garlic / herbs from the front rail
  for (let i = 0; i < 4; i++) {
    const x = -1.8 + i * 1.2, len = 0.6 + r() * 0.3;
    outer.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, len, 4), stemMat(), x, 6.42 - len / 2, 1.0));
    const bunch = mesh(new THREE.SphereGeometry(0.18, 10, 8), i % 2 ? mat("#efe8d6", 0.7) : leafMat(), x, 6.42 - len - 0.1, 1.0);
    bunch.scale.y = 1.4; outer.add(bunch);
  }
  // amphorae and a crate at the foot
  const a1 = amphora(r, 1.4); a1.position.set(-3.0, 0, 0.6); outer.add(a1);
  const a2 = amphora(r, 1.1); a2.position.set(-3.3, 0, -0.5); outer.add(a2);
  const crate = mesh(new THREE.BoxGeometry(1.1, 0.7, 0.9), texMat(plankTex("#a07a4c", seed + 6, 3), [1, 1], 0.85), 3.1, 0.35, 0.6);
  outer.add(crate);
  for (let k = 0; k < 4; k++) { const m = melonMesh(r, 0.3); m.position.set(2.85 + (k % 2) * 0.5, 0.82, 0.4 + Math.floor(k / 2) * 0.4); outer.add(m); }
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  outer.position.set(pos[0], pos[1] ?? 0, pos[2]);
  outer.rotation.y = (p.yaw ?? 0) * d2r;
  return { object: outer, update: () => {} };
});

// ---------------------------------------------------------------- stack of pizza boxes
vfx.add("pizzaStack", (p, seed) => {
  const outer = new THREE.Group(), n = p.count ?? 6, S = p.size ?? 1.1, boxes = p.boxes !== false;
  const side = texMat(boxSideTex(seed + 1), [2, 1], 0.9), lid = texMat(boxLidTex(seed + 2), [1, 1], 0.85), bottom = mat("#a67c48", 0.9);
  const boxMats = [side, side, lid, bottom, side, side];
  const crust = texMat(crustTex("#e0a85a", seed + 3), [2, 1], 0.8), top = texMat(pizzaTop("#f2cf6a", "#c4381f", seed + 4), [1, 1], 0.55);
  for (let i = 0; i < n; i++) {
    const tw = ((i * 37) % 11 - 5) * 2 * d2r, dx = (((i * 53) % 7) - 3) * 0.03;
    if (boxes) {
      const b = mesh(new THREE.BoxGeometry(S * 2.2, 0.32, S * 2.2), boxMats, dx, 0.16 + i * 0.34, 0);
      b.rotation.y = tw; outer.add(b);
    } else {
      outer.add(mesh(new THREE.CylinderGeometry(S, S, 0.22, 32), crust, 0, 0.11 + i * 0.26, 0));
      const t = mesh(new THREE.CircleGeometry(S * 0.86, 32), top, 0, 0.235 + i * 0.26, 0); t.rotation.x = -Math.PI / 2; outer.add(t);
    }
  }
  const pos = (p.pos ?? [0, 0, 0]) as number[];
  outer.position.set(pos[0], pos[1] ?? 0, pos[2]);
  return { object: outer, update: () => {} };
});
