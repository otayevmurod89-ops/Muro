// The cast, assembled from real models: Napoleon (rigged Napoleonic body + realistic head + scanned bicorne), his soldiers,
// the narrator (rigged modern man), the horse with saddle, the phone.
import * as THREE from "three";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeHuman, rigFrom, V, type Human, type Pose, Rig, type RigData } from "./human";
import { eyeMarks, faceMorphs, type Marks } from "./face";

const cache = new Map<string, GLTF>(), texs = new Map<string, THREE.Texture>();
export const base = "/public/cinema/";
export const load = async (names: string[]) => { const l = new GLTFLoader(); await Promise.all(names.filter((n) => !cache.has(n)).map(async (n) => { cache.set(n, await l.loadAsync(`${base}${n}.glb`)); })); };
export const loadTex = async (names: string[]) => { const l = new THREE.TextureLoader(); await Promise.all(names.filter((n) => !texs.has(n)).map(async (n) => { const t = await l.loadAsync(`${base}tex/${n}.${n === "cravat" ? "png" : "jpg"}`); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!n.endsWith("_n")) t.colorSpace = THREE.SRGBColorSpace; texs.set(n, t); })); };
export const tex = (n: string, repeat?: [number, number]) => { const t = texs.get(n)!; if (!repeat) return t; const c = t.clone(); c.repeat.set(...repeat); c.needsUpdate = true; return c; };
export const gltf = (n: string) => cache.get(n)!;

type Src = { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial; name: string };
export const skinned = (n: string): { parts: Src[]; skel: THREE.Skeleton } => {
  const parts: Src[] = []; let skel!: THREE.Skeleton;
  gltf(n).scene.traverse((o: any) => { if (o.isSkinnedMesh) { skel ??= o.skeleton; parts.push({ geo: o.geometry, mat: o.material, name: o.material.name }); } });
  return { parts, skel };
};
const cut = (g: THREE.BufferGeometry, keep: (y: number, i: number) => boolean) => {
  const c = g.clone(), ix = g.index!, p = g.attributes.position, out: number[] = [];
  for (let t = 0; t < ix.count; t += 3) { const a = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (a.every((i) => keep(p.getY(i), i))) out.push(...a); }
  c.setIndex(out); return c;
};
export const std = (m: THREE.MeshStandardMaterial, o: Partial<THREE.MeshStandardMaterialParameters>) => { const c = m.clone(); c.setValues({ transparent: false, depthWrite: true, side: THREE.FrontSide, ...o } as any); return c; };
export const skin = (m: THREE.MeshStandardMaterial, o: any = {}) => new THREE.MeshPhysicalMaterial({ map: m.map, normalMap: m.normalMap, roughness: 0.52, metalness: 0, specularIntensity: 0.55, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ff9a80"), ...o });
const marks = (eye: THREE.BufferGeometry, mouthBelowEye: number, lipZ: number): Marks => { const e = eyeMarks(eye), y = e.c[0][1]; return { eyes: e.c, r: e.r, mouthY: y - mouthBelowEye, chinY: y - mouthBelowEye - 4, noseY: y - mouthBelowEye + 3, lipZ }; };

/** face skin: also darkened by the cavity attribute from face.ts */
export const faceSkin = (m: THREE.MeshStandardMaterial, o: any = {}) => { const q = skin(m, o); q.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float cav;varying float vCav;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCav=cav;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vCav;").replace("#include <opaque_fragment>", "outgoingLight*=vCav*vCav;\n#include <opaque_fragment>"); }; q.customProgramCacheKey = () => "cav"; return q; };
/** the narrator: a modern man in a bright shirt. Every film dresses him in its own colours: call wear() in the film's entry file, before film() */
const OUTFIT = { top: "#ff8a3c", bottom: "#8fa4c8" };
export const wear = (top: string, bottom = OUTFIT.bottom) => { OUTFIT.top = top; OUTFIT.bottom = bottom; };
let andrewSrc: { rd: RigData; parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] } | null = null;
export const narrator = (): Human => {
  if (!andrewSrc) {
    const { parts, skel } = skinned("andrew"), body = parts.filter((p) => p.name === "Bodymat").sort((a, b) => b.geo.attributes.position.count - a.geo.attributes.position.count);
    const mk = marks(body[1].geo, 6.65, 8.6), rd = rigFrom(skel, 1.78, 187);
    faceMorphs(body[0].geo, mk, "skin"); faceMorphs(body[1].geo, mk, "eye"); faceMorphs(body[2].geo, mk, "lash");
    const g = (n: string) => parts.find((p) => p.name === n)!;
    { const P = body[0].geo.attributes.position as THREE.BufferAttribute; for (const sg of [-1, 1]) { let y = 0, z = 0, n = 0; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * sg; if (x > 65 && x < 71) { y += P.getY(i); z += P.getZ(i); n++; } } y /= n; z /= n; // slimmer wrists inside the cuffs
      for (let i = 0; i < P.count; i++) { const x = P.getX(i) * sg; if (x > 55 && x < 74.5) { const u = Math.min(1, Math.max(0, (x - 69.5) / 5)), k = 0.78 + 0.22 * u * u * (3 - 2 * u); P.setY(i, y + (P.getY(i) - y) * k); P.setZ(i, z + (P.getZ(i) - z) * k); } } } P.needsUpdate = true; }
    andrewSrc = { rd, parts: [
      { geo: cut(body[0].geo, (y, i) => { const x = Math.abs(body[0].geo.attributes.position.getX(i)); return !((x < 24 && y > 10 && y < 138) || (x > 14 && x < 66.5 && y > 125)); }) /* no body under the clothes: it poked through the hem and the cuffs */, mat: faceSkin(body[0].mat) }, { geo: body[1].geo, mat: std(body[1].mat, { roughness: 0.12, envMapIntensity: 1.3 }) }, { geo: body[2].geo, mat: std(body[2].mat, { alphaTest: 0.35, side: THREE.DoubleSide }) },
      { geo: g("Topmat").geo, mat: std(g("Topmat").mat, { roughness: 0.85, color: new THREE.Color(OUTFIT.top) }) }, { geo: g("Bottommat").geo, mat: std(g("Bottommat").mat, { roughness: 0.9, color: new THREE.Color(OUTFIT.bottom) }) },
      { geo: g("Hairmat").geo, mat: std(g("Hairmat").mat, { roughness: 0.6, side: THREE.DoubleSide, color: new THREE.Color("#a8794a") }) }, { geo: g("Shoesmat").geo, mat: std(g("Shoesmat").mat, { roughness: 0.6 }) }] };
  }
  return makeHuman(andrewSrc.rd, andrewSrc.parts);
};

let napSrc: { rd: RigData; parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] } | null = null;
export const napoleon = (): Human => {
  if (!napSrc) {
    const inf = skinned("infantry"), gor = skinned("gordon"), and = skinned("andrew"), rd = rigFrom(inf.skel, 1.70, 190.4);
    const g = (n: string) => inf.parts.find((p) => p.name === n)!, hj = rd.bind[rd.map.head], body = gor.parts.filter((p) => p.name === "Bodymat").sort((a, b) => b.geo.attributes.position.count - a.geo.attributes.position.count);
    const gh = V(0.245, 174.78, 2.04), k = 1.0, off = V(0, 1.2, 0.6);
    const move = (geo: THREE.BufferGeometry, from: THREE.Vector3, sc: number, o: THREE.Vector3) => { // to this body's head, skinned to head and neck
      const c = geo.clone(), p = c.attributes.position.clone() as THREE.BufferAttribute, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const y = (p.getY(i) - from.y) * sc + hj.y + o.y; p.setXYZ(i, (p.getX(i) - from.x) * sc + hj.x + o.x, y, (p.getZ(i) - from.z) * sc + hj.z + o.z); const t = Math.min(1, Math.max(0, (y - (hj.y - 7)) / 6)); si[i * 4] = rd.map.head; si[i * 4 + 1] = rd.map.neck; sw[i * 4] = t; sw[i * 4 + 1] = 1 - t; }
      c.setAttribute("position", p); c.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); c.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4)); return c;
    };
    const head = move(cut(body[0].geo, (y, i) => y > gh.y - 13.5 && Math.abs(body[0].geo.attributes.position.getX(i)) < 11), gh, k, off), eye = move(body[1].geo, gh, k, off), lash = move(body[2].geo, gh, k, off);
    const mk = marks(eye, 7.05, 12.1 - gh.z + hj.z + off.z); faceMorphs(head, mk, "skin"); faceMorphs(eye, mk, "eye"); faceMorphs(lash, mk, "lash");
    const hs = and.parts.find((p) => p.name === "Hairmat")!, hair = move(hs.geo, V(-0.113, 167.54, -0.98), 1.12, V(0.1, 0.2, 0.9));
        napSrc = { rd, parts: [
      { geo: head, mat: faceSkin(body[0].mat, { color: new THREE.Color("#ffe9da") }) }, { geo: eye, mat: std(body[1].mat, { roughness: 0.12, envMapIntensity: 1.3 }) }, { geo: lash, mat: std(body[2].mat, { alphaTest: 0.35, side: THREE.DoubleSide }) },
      { geo: hair, mat: std(hs.mat, { roughness: 0.65, side: THREE.DoubleSide, color: new THREE.Color("#3a281c") }) },
      { geo: g("Jacket").geo, mat: std(g("Jacket").mat, { map: tex("jacket_napoleon"), roughness: 0.82, side: THREE.DoubleSide }) }, { geo: g("Buttons").geo, mat: std(g("Buttons").mat, { color: new THREE.Color("#ffd070"), roughness: 0.25, metalness: 1 }) },
      { geo: g("Trousers").geo, mat: std(g("Trousers").mat, { map: tex("breeches"), roughness: 0.62 }) }, { geo: g("Shoes").geo, mat: std(g("Shoes").mat, { color: new THREE.Color("#30302f"), roughness: 0.32 }) },
      { geo: g("Hands").geo, mat: skin(g("Hands").mat, { color: new THREE.Color("#ffe6d8") }) },
      { geo: g("Head_1").geo, mat: std(g("Head_1").mat, { map: tex("cravat"), alphaTest: 0.5, roughness: 0.85, side: THREE.DoubleSide }) }] };
  }
  const h = makeHuman(napSrc.rd, napSrc.parts), hat = gltf("bicorne").scene.clone(true), j = napSrc.rd.bind[napSrc.rd.map.head];
  const b = new THREE.Box3().setFromObject(hat), s = b.getSize(V()), c = b.getCenter(V()), w = new THREE.Group(), sc = 47 / s.x;
  hat.scale.multiplyScalar(sc); hat.position.set(-c.x * sc, -b.min.y * sc, -c.z * sc); hat.traverse((m: any) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.side = THREE.DoubleSide; m.material.roughness = 0.9; } });
  w.add(hat); w.position.set(j.x, j.y + 13.4, j.z + 2.2); w.rotation.set(-0.06, 0, 0.0); h.attach("head", w); (h as any).hat = w;
  return h;
};

/** a French line infantryman (full detail) */
let solSrc: { rd: RigData; parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] } | null = null;
const solMat = (p: Src, lod = false) => p.name === "Jacket" ? std(p.mat, { map: tex("jacket_soldier"), roughness: 0.85, side: THREE.DoubleSide }) : p.name === "Shako" ? std(p.mat, { color: new THREE.Color("#4a4642"), side: THREE.DoubleSide }) : p.name === "Head_1" || p.name === "Hands" ? (lod ? std(p.mat, {}) : skin(p.mat)) : std(p.mat, {});
export const soldier = (): Human => { if (!solSrc) { const s = skinned("infantry"); solSrc = { rd: rigFrom(s.skel, 1.76, 190.4), parts: s.parts.map((p) => ({ geo: p.geo, mat: solMat(p) })) }; } return makeHuman(solSrc.rd, solSrc.parts); };

const imgCache = new Map<THREE.Texture, ImageData>();
const pixels = (t: THREE.Texture) => { if (!imgCache.has(t)) { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.drawImage(t.image as any, 0, 0, 256, 256); imgCache.set(t, g.getImageData(0, 0, 256, 256)); } return imgCache.get(t)!; };
/** a frozen soldier in one light mesh with baked vertex colours, for crowds */
export const bakeSoldier = (pose: Pose): THREE.BufferGeometry => {
  const s = skinned("infantry_lod"), rd = rigFrom(s.skel, 1.76, 190.4), rig = new Rig(rd).pose(pose), gs: THREE.BufferGeometry[] = [], v = V(), o = V(), c = new THREE.Color();
  for (const p of s.parts) {
    const m = solMat(p, true), src = p.geo.index ? p.geo.toNonIndexed() : p.geo, P = src.attributes.position, U = src.attributes.uv, I = src.attributes.skinIndex, W = src.attributes.skinWeight, n = P.count, a = new Float32Array(n * 3), col = new Float32Array(n * 3), px = m.map ? pixels(m.map) : null;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i); o.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w > 0) o.addScaledVector(v.clone().applyMatrix4(rig.D[I.getComponent(i, k)]), w); } o.multiplyScalar(rd.scale); a.set([o.x, o.y, o.z], i * 3);
      if (px) { const x = Math.min(255, Math.max(0, ((U.getX(i) % 1) + 1) % 1 * 256 | 0)), y = Math.min(255, ((U.getY(i) % 1) + 1) % 1 * 256 | 0), q = (y * 256 + x) * 4; c.setRGB(px.data[q] / 255, px.data[q + 1] / 255, px.data[q + 2] / 255, THREE.SRGBColorSpace).multiply(m.color); } else c.copy(m.color);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); gs.push(g);
  }
  const g = mergeGeometries(gs)!; g.computeVertexNormals(); return g;
};

/** the phone: glb without its logo, plus a live screen; 7.6 x 15.6 cm, screen faces +Z, origin at its centre */
export const phone = (screen: THREE.Texture, glow = 1.6) => {
  const g = new THREE.Group(), o = gltf("phone").scene.clone(true), b = new THREE.Box3().setFromObject(o), s = b.getSize(V()), c = b.getCenter(V()), k = 0.158 / s.y;
  o.scale.multiplyScalar(k); o.position.set(-c.x * k, -c.y * k, -c.z * k); const f = new THREE.Group(); f.add(o); f.rotation.y = Math.PI; g.add(f);
  o.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; if (/Wallpaper|Screen_Glass/.test(m.material.name)) m.visible = false; m.material = m.material.clone(); if (m.material.name.startsWith("Glass") || m.material.name === "Camera_Glass") m.visible = false; } });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(0.0715, 0.1505), new THREE.MeshBasicMaterial({ map: screen, color: new THREE.Color(glow, glow, glow), toneMapped: true })); q.position.z = 0.0046; g.add(q); (g as any).screen = q; return g;
};

/** the horse: textured, walking (vertex animation), with a real saddle; faces +Z, withers about 1.6 m */
export const horse = () => {
  const g = gltf("horse"), o = g.scene.clone(true), out = new THREE.Group(), body = new THREE.Group(); out.add(body); body.add(o); body.scale.setScalar(0.098);
  let mesh: any = null; o.traverse((m: any) => { if (m.isMesh) { if (m.morphTargetInfluences?.length && (!mesh || m.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = m; } });
  o.traverse((m: any) => { if (m.isMesh) { m.visible = m === mesh; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.material = m.material.clone(); m.material.side = THREE.FrontSide; m.material.color.setRGB(1.12, 0.93, 0.78); } });
  const mixer = new THREE.AnimationMixer(o), clip = g.animations[0]; if (clip) mixer.clipAction(clip).play();
  return { object: out, body, mesh, inner: o, set: (t: number) => { if (clip) mixer.setTime(((t % clip.duration) + clip.duration) % clip.duration); }, duration: clip?.duration ?? 1 };
};

const greys = new Map<THREE.Texture, THREE.Texture>();
/** a hair texture without its dye */
export const undyed = (t: THREE.Texture, gain = 2.6) => { if (!greys.has(t)) { const i = t.image as any, c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); for (let k = 0; k < d.data.length; k += 4) { const l = Math.min(255, Math.max(d.data[k], d.data[k + 1], d.data[k + 2]) * 0.7 * gain + 26); d.data[k] = l; d.data[k + 1] = l * 0.97; d.data[k + 2] = l * 0.92; } g.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(c); n.flipY = t.flipY; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.colorSpace = THREE.SRGBColorSpace; n.anisotropy = 8; greys.set(t, n); } return greys.get(t)!; };
export const wigMesh = () => { const p = skinned("katrin").parts.filter((q) => q.name === "Hairmat").reduce((a, b) => (b.geo.attributes.position.count > a.geo.attributes.position.count ? b : a)); const m = new THREE.Mesh(p.geo, std(p.mat, { map: undyed(p.mat.map!), roughness: 0.7, side: THREE.DoubleSide, alphaTest: 0.4, color: new THREE.Color("#fff6ea") })); m.castShadow = m.receiveShadow = true; m.position.set(0.11, -147.66, -10.42); const g = new THREE.Group(); g.add(m); return g; };
/** Isaac Newton: a brown coat, white cravat and a long powdered wig that can fly off (h.wig) */
export const newton = (): Human & { wig: THREE.Object3D } => {
  napoleon(); const s = napSrc!, parts = s.parts.filter((_, i) => i !== 3).map((p) => p); parts[3] = { geo: parts[3].geo, mat: std(parts[3].mat as THREE.MeshStandardMaterial, { map: tex("jacket_newton"), roughness: 0.88, side: THREE.DoubleSide }) };
  const h = makeHuman(s.rd, parts), j = s.rd.bind[s.rd.map.head], w = new THREE.Group(), m = wigMesh(); m.scale.setScalar(1.16); w.add(m); w.position.set(j.x - 0.14, j.y + 2.5, j.z + 11.4); h.attach("head", w); return Object.assign(h, { wig: w });
};

/** a reindeer driven by its own animation; nose towards +z, `h` metres to the antler tips */
export const reindeer = (h = 1.9, yaw = 0) => { const g = gltf("reindeer"), o = skClone(g.scene) as THREE.Object3D, out = new THREE.Group(), w = new THREE.Group(); o.traverse((m: any) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.material = m.material.clone(); m.material.roughness = 0.85; m.material.metalness = 0; } }); const mixer = new THREE.AnimationMixer(o), clip = g.animations[0]; if (clip) mixer.clipAction(clip).play(); mixer.setTime(0); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true), k = h / (b.max.y - b.min.y), c = b.getCenter(new THREE.Vector3()); o.position.set(-c.x, -b.min.y, -c.z); w.add(o); w.scale.setScalar(k); w.rotation.y = yaw; out.add(w); 
  const B: Record<string, THREE.Bone> = {}; o.traverse((q: any) => { if (q.isBone) B[q.name.replace(/_JNT.*/, "")] = q; }); out.updateMatrixWorld(true); const rest = Object.fromEntries(Object.entries(B).map(([n, b]) => [n, { q: b.quaternion.clone(), p: b.parent!.getWorldQuaternion(new THREE.Quaternion()) }])), side = new THREE.Vector3(1, 0, 0), R = new THREE.Quaternion();
  const turn = (n: string, a: number) => { const b = B[n], r = rest[n]; if (!b) return; R.setFromAxisAngle(side, a); b.quaternion.copy(r.p).invert().multiply(R).multiply(r.p).multiply(r.q); };
  /** a gallop: ph 0..1, amt 0..1 */
  const run = (ph: number, amt = 1) => { const s = (x: number) => Math.sin((ph + x) * Math.PI * 2); for (const [l, x] of [["F_L", 0], ["F_R", 0.12], ["B_L", 0.5], ["B_R", 0.62]] as [string, number][]) { const h = s(x), k = Math.max(0, s(x + 0.22)); turn(l + "_hip", -0.62 * h * amt); turn(l + "_knee", (l[0] === "F" ? 1.1 : 0.7) * k * amt); turn(l + "_ankle", (l[0] === "F" ? 0.5 : -0.3) * k * amt); } turn("neck01", 0.1 * s(0.3) * amt); w.position.y = 0.09 * Math.abs(s(0.1)) * amt; w.rotation.x = 0.07 * s(0.35) * amt; };
  return { object: out, run, look: (a: number) => turn("neck03", a), set: (t: number) => mixer.setTime(((t % clip.duration) + clip.duration) % clip.duration), duration: clip.duration }; };
