// Film page: window.boot(w, h, data) then window.frame(f) -> JPEG data URL. Every frame depends on its number only.
import * as THREE from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { Dumper } from "./dump"; import { Film } from "./post"; import * as C from "./cast"; import type { Ctx, Shot, Update } from "./kit";
type Data = { words: { w: string; t: number; end: number }[]; captions: { w: string; f: number }[]; energy: number[]; total: number; fps?: number };
/** opens a film: its shots, the models and textures they need, the environments */
export const film = (SHOTS: Shot[], MODELS: string[], TEX: string[]) => {
const W = window as any, gl = document.createElement("canvas"), out = document.createElement("canvas"); document.body.append(out);
W.boot = async (w: number, h: number, data: Data, ss = 1) => {
  const gw = Math.round(w * ss), gh = Math.round(h * ss); out.width = w; out.height = h; gl.width = gw; gl.height = gh; const r = new THREE.WebGLRenderer({ canvas: gl, preserveDrawingBuffer: true }); r.setSize(gw, gh, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.localClippingEnabled = true;
  const ff = new FontFace("CapFont", "url(/public/fonts/Poppins-Bold.ttf)"); await ff.load(); (document.fonts as any).add(ff); const hf = new FontFace("Hand", "url(/public/fonts/Tangerine-Bold.ttf)"); await hf.load(); (document.fonts as any).add(hf); await Promise.all([C.load(MODELS), C.loadTex(TEX)]);
  const pm = new THREE.PMREMGenerator(r), envs: Record<string, THREE.Texture> = {}; for (const e of ["lobby", "park", "dawn"]) { const t = await new EXRLoader().loadAsync(`${C.base}${e}.exr`); t.mapping = THREE.EquirectangularReflectionMapping; envs[e] = pm.fromEquirectangular(t).texture; t.dispose(); }
  const lens = new Film(r, gw, gh), g = out.getContext("2d")!, F = data.fps ?? 30, st = (i: number) => (i === 0 ? 0 : Math.round(data.words[SHOTS[i].cue].t * F)), starts = SHOTS.map((_, i) => st(i)), ends = SHOTS.map((_, i) => (i + 1 < SHOTS.length ? starts[i + 1] : data.total));
  let cur = -1, ctx!: Ctx, up!: Update, envK: string | null = null, envV = 1; const dm = new Dumper(r); let dc = -1;
  const open = (i: number) => { if (cur === i) return; if (ctx) ctx.scene.traverse((o: any) => { if (o.isInstancedMesh) o.dispose(); if (o.isLight && o.shadow?.map) o.shadow.dispose(); }); r.renderLists.dispose(); const s0 = starts[i], scene = new THREE.Scene(); ctx = { scene, cam: new THREE.PerspectiveCamera(40, w / h, 0.05, 1400), dur: (ends[i] - s0) / F, env: (k, v = 1) => { envK = k; envV = v; scene.environment = envs[k]; scene.environmentIntensity = v; }, word: (k) => data.words[k].t - s0 / F, talk: (t) => { const f = t * F + s0, a = Math.floor(f), k = f - a; return 0.62 * ((data.energy[a] ?? 0) * (1 - k) + (data.energy[a + 1] ?? 0) * k); }, H: gh, look: {} }; up = SHOTS[i].make(ctx); cur = i; };
  W.info = SHOTS.map((s, i) => ({ id: s.id, start: starts[i], end: ends[i] }));
  /** the scene of frame f for Blender */
  W.dump = (f: number) => { let i = 0; while (i + 1 < starts.length && starts[i + 1] <= f) i++; if (dc !== i) { envK = null; cur = -1; } open(i); const first = dc !== i; if (first) dm.reset(); dc = i; const t = (f - starts[i]) / F; up(t, ends[i] - starts[i] > 1 ? (f - starts[i]) / (ends[i] - starts[i] - 1) : 0, f); return dm.dump(ctx.scene, ctx.cam, ctx.look, envK, envV, first); };
  /** captions and cards of frame f alone, on a clear ground, at any size */
  W.overlay = (f: number, w: number, h: number) => { let i = 0; while (i + 1 < starts.length && starts[i + 1] <= f) i++; open(i); const t = (f - starts[i]) / F, over = up(t, ends[i] - starts[i] > 1 ? (f - starts[i]) / (ends[i] - starts[i] - 1) : 0, f), c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; paint(g, w, h, f, over); return c.toDataURL("image/png"); };
  const paint = (g: CanvasRenderingContext2D, w: number, h: number, f: number, over: any) => { if (over) over(g, w, h); let word = ""; for (const c of data.captions) if (c.f <= f) word = c.w; else break;
    if (word) { const k = h / 960, size = 36 / 0.548 * k * Math.min(1, 11.5 / word.length); g.font = `700 ${size}px CapFont`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.lineWidth = 8 * k; const y = (SHOTS[cur].cap ?? 682) * k; g.strokeStyle = g.fillStyle = "#000"; g.strokeText(word, w / 2 + 2 * k, y + 2 * k); g.strokeText(word, w / 2, y); g.fillStyle = "#fcfcfc"; g.fillText(word, w / 2, y); } };
  W.frame = (f: number, q = 0.95) => {
    let i = 0; while (i + 1 < starts.length && starts[i + 1] <= f) i++; open(i); const t = (f - starts[i]) / F, over = up(t, ends[i] - starts[i] > 1 ? (f - starts[i]) / (ends[i] - starts[i] - 1) : 0, f); ctx.cam.updateMatrixWorld(true); lens.render(ctx.scene, ctx.cam, ctx.look, f);
    g.imageSmoothingQuality = "high"; g.drawImage(gl, 0, 0, w, h); paint(g, w, h, f, over);
    return out.toDataURL("image/jpeg", q);
  }; return W.info;
};
};
