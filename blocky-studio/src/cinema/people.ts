// Modern and medieval people: one loader for every Fuse-topology character. The face landmarks (lips, chin) are the same
// texture point on all of them, so each one can talk, blink and smile.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { faceSkin, gltf, skinned, std, undyed } from "./cast";
import { eyeMarks, faceMorphs, type Marks } from "./face";
import { makeHuman, Rig, rigFrom, V, type Human, type Pose, type RigData } from "./human";

export const HEIGHT: Record<string, number> = { veronica: 1.68, katrin: 1.66, nasier: 1.77, kelly: 1.65, clare: 1.64, diana: 1.7, jamal: 1.8, nora: 1.68, daren: 1.81, duke: 1.85, mayor: 1.76, maria: 1.72, mason1: 1.76, mason2: 1.8, police: 1.84 };
const LIP: [number, number] = [0.250986, 0.791028], CHIN: [number, number] = [0.250969, 0.735002];
const count = (g: THREE.BufferGeometry) => g.attributes.position.count;
const near = (g: THREE.BufferGeometry, uv: [number, number]) => { const U = g.attributes.uv, P = g.attributes.position; let b = 0, d = 1e9; for (let i = 0; i < U.count; i++) { const q = (U.getX(i) - uv[0]) ** 2 + (U.getY(i) - uv[1]) ** 2; if (q < d) { d = q; b = i; } } return V(P.getX(b), P.getY(b), P.getZ(b)); };
const eyesOf = (g: THREE.BufferGeometry) => { // eyeballs that are part of the body mesh, found by their patch of texture
  const U = g.attributes.uv, P = g.attributes.position, a: number[] = []; for (let i = 0; i < U.count; i++) if (U.getX(i) > 0.5 && U.getX(i) < 0.61 && U.getY(i) > 0.69 && Math.abs(P.getX(i)) > 0.8 && P.getZ(i) > 4) a.push(P.getX(i), P.getY(i), P.getZ(i));
  const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); return e; };
type Src = { rd: RigData; parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] };
const cache = new Map<string, Src>();
/** "mason1:red" is mason1 with his tunic dyed red */
export const DYE: Record<string, string> = { red: "#c8372a", blue: "#3f6fc4", sand: "#d9b98a", santa: "#8f1019", linen: "#efe2c4", wine: "#8e2f3f", olive: "#8a8f4a", sky: "#7fa8c9", purple: "#5d2a80" };
/** dyes worn with a helmet hide the hair */
const HELMED = new Set(["red", "blue", "sand"]);
const TINT: Record<string, Record<string, string>> = { duke: { Topmat: "#ff6f61" }, jamal: { Topmat: "#ffe06a" }, kelly: { Topmat: "#7fe0d0" }, veronica: { Topmat: "#bfe2ff" }, nora: { Topmat: "#ff9ac0" }, clare: { Bottommat: "#9fd0ff" }, daren: { Topmat: "#ffffff" } };

/** the tunic without the two hanging belt ends: they stick out sideways when he sits */
const noTails = (g: THREE.BufferGeometry) => { const P = g.attributes.position, ix = g.index!, ids = new Map<string, number>(), id: number[] = [], par: number[] = [], f = (a: number): number => (par[a] === a ? a : (par[a] = f(par[a]))); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => v.toFixed(2)).join(); if (!ids.has(k)) { ids.set(k, par.length); par.push(par.length); } id[i] = ids.get(k)!; } for (let q = 0; q < ix.count; q += 3) { const a = f(id[ix.getX(q)]); par[f(id[ix.getX(q + 1)])] = a; par[f(id[ix.getX(q + 2)])] = a; } const n = new Map<number, number>(); for (let i = 0; i < P.count; i++) n.set(f(id[i]), (n.get(f(id[i])) ?? 0) + 1); const keep: number[] = []; for (let q = 0; q < ix.count; q++) if (n.get(f(id[ix.getX(q)]))! > 200) keep.push(ix.getX(q)); const c = g.clone(); c.userData = g.userData; c.setIndex(keep); return c; };

const build = (name: string): Src => {
  if (cache.has(name)) return cache.get(name)!;
  if (name === "police") return police();
  const [base, dye] = name.split(":"), { parts, skel } = skinned(base), by = new Map<string, typeof parts>(); for (const p of parts) by.set(p.name, [...(by.get(p.name) ?? []), p]);
  const bodyKey = [...by.keys()].find((k) => /^body/i.test(k))!, bodies = by.get(bodyKey)!, big = bodies.reduce((a, b) => (count(b.geo) > count(a.geo) ? b : a)), eye = bodies.find((b) => count(b.geo) > 700 && count(b.geo) < 900), lash = bodies.find((b) => count(b.geo) === 106);
  const lip = near(big.geo, LIP), chin = near(big.geo, CHIN), e = eyeMarks(eye ? eye.geo : eyesOf(big.geo)), mk: Marks = { eyes: e.c, r: e.r, mouthY: lip.y, chinY: chin.y, noseY: lip.y + 3, lipZ: lip.z - 1 };
  big.geo.computeBoundingBox(); let top = big.geo.boundingBox!.max.y; const rd = rigFrom(skel, HEIGHT[base], top); const out: Src["parts"] = [];
  faceMorphs(big.geo, mk, "skin", !eye); const robe = by.get("material"); let skinGeo = big.geo; if (/^mason/.test(base) && robe) { // no skin under the tunic: it poked through the sleeves
    let end = 0; for (const r of robe) { r.geo.computeBoundingBox(); end = Math.max(end, r.geo.boundingBox!.max.x); } const P = big.geo.attributes.position, ix = big.geo.index!, keep: number[] = [], hid = (i: number) => { const x = Math.abs(P.getX(i)), y = P.getY(i); return x > 15 ? x < end - 7 : y < top - 38; }; for (let q = 0; q < ix.count; q += 3) { const a = [ix.getX(q), ix.getX(q + 1), ix.getX(q + 2)]; if (!a.every(hid)) keep.push(...a); } skinGeo = big.geo.clone(); skinGeo.userData = big.geo.userData; skinGeo.setIndex(keep); }
  out.push({ geo: skinGeo, mat: faceSkin(big.mat) });
  if (eye) { faceMorphs(eye.geo, mk, "eye"); out.push({ geo: eye.geo, mat: std(eye.mat, { roughness: 0.12, envMapIntensity: 1.3 }) }); }
  if (lash) { faceMorphs(lash.geo, mk, "lash"); out.push({ geo: lash.geo, mat: std(lash.mat, { alphaTest: 0.35, side: THREE.DoubleSide }) }); }
  for (const [k, l] of by) { if (k === bodyKey || (dye && HELMED.has(dye) && /^hair/i.test(k))) continue; const hairy = /hair|beard|moustache/i.test(k), seen: number[] = []; // keep the finest level of detail only (each level is far lighter than the one before)
    if (dye === "santa" && /^beard/i.test(k)) for (const p of l) { const P = p.geo.attributes.position; for (let i = 0; i < P.count; i++) { const d = lip.y - 0.5 - P.getY(i); if (d > 0) P.setXYZ(i, P.getX(i) * (1 + 0.05 * d), P.getY(i) - d * 1.5, P.getZ(i) + 0.42 * d); else P.setXYZ(i, P.getX(i) * 1.05, P.getY(i), P.getZ(i) + 0.5); } P.needsUpdate = true; } const best = l.reduce((a, b) => (count(b.geo) > count(a.geo) ? b : a)); for (const p of k === "Beard" ? l : [best]) { if (seen.includes(count(p.geo))) continue; if (dye === "santa" && /^beard/i.test(k)) { p.geo.computeBoundingBox(); if (p.geo.boundingBox!.min.y < lip.y - 4) continue; } /* his full beard is modelled in santa() */ seen.push(count(p.geo)); out.push({ geo: dye === "santa" && k === "material" ? noTails(p.geo) : p.geo, mat: std(p.mat, { roughness: hairy ? 0.6 : /shoe|eyewear/i.test(k) ? 0.4 : 0.85, side: THREE.DoubleSide, ...(hairy ? { alphaTest: 0.4 } : {}), ...(TINT[base]?.[k] ? { color: new THREE.Color(TINT[base][k]) } : {}), ...(dye === "santa" && /^(beard|hair)/i.test(k) && p.mat.map ? { map: undyed(p.mat.map, 6), color: new THREE.Color("#ffffff") } : {}), ...(dye && (/^(material|Top)/.test(k) || (dye === "santa" && /^Bottom/.test(k))) && p.mat.map ? { map: undyed(p.mat.map, 3.4), color: new THREE.Color(DYE[dye]) } : {}) }) }); } }
  const s = { rd, parts: out }; cache.set(name, s); return s;
};
export const person = (name: string): Human => { const s = build(name); return makeHuman(s.rd, s.parts); };

/** the officer has no skeleton: borrow Gordon's by copying each vertex's nearest skin weights */
const police = (): Src => {
  const g = gltf("police").scene, list: THREE.Mesh[] = []; g.updateMatrixWorld(true); g.traverse((m: any) => { if (m.isMesh) list.push(m); }); const src = list[0];
  const geo = mergeGeometries(list.map((m) => { const g = new THREE.BufferGeometry(), q = m.geometry; for (const n of ["position", "uv"]) { const a = q.attributes[n], b = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) b[i * a.itemSize + k] = a.getComponent(i, k); g.setAttribute(n, new THREE.BufferAttribute(b, a.itemSize)); } g.setIndex(q.index ? Array.from(q.index.array) : null); g.applyMatrix4(m.matrixWorld); return g; }))!, P = geo.attributes.position as THREE.BufferAttribute; geo.computeBoundingBox(); const b = geo.boundingBox!, ref = skinned("gordon"); let top = 0; for (const p of ref.parts) { p.geo.computeBoundingBox(); top = Math.max(top, p.geo.boundingBox!.max.y); }
  const k = top / (b.max.y - b.min.y), cx = (b.max.x + b.min.x) / 2; for (let i = 0; i < P.count; i++) P.setXYZ(i, (P.getX(i) - cx) * k, (P.getY(i) - b.min.y) * k, P.getZ(i) * k);
  const grid = new Map<string, [THREE.BufferGeometry, number][]>(), key = (x: number, y: number, z: number) => `${Math.floor(x / 6)},${Math.floor(y / 6)},${Math.floor(z / 6)}`; for (const p of ref.parts) { const q = p.geo.attributes.position; for (let i = 0; i < q.count; i += 1) { const s = key(q.getX(i), q.getY(i), q.getZ(i)); (grid.get(s) ?? grid.set(s, []).get(s)!).push([p.geo, i]); } }
  const si = new Uint16Array(P.count * 4), sw = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let best: [THREE.BufferGeometry, number] | null = null, d = 1e9; for (let R = 1; R < 5 && !best; R++) for (let a = -R; a <= R; a++) for (let c = -R; c <= R; c++) for (let e = -R; e <= R; e++) for (const q of grid.get(key(x + a * 6, y + c * 6, z + e * 6)) ?? []) { const w = q[0].attributes.position, D = (w.getX(q[1]) - x) ** 2 + (w.getY(q[1]) - y) ** 2 + (w.getZ(q[1]) - z) ** 2; if (D < d) { d = D; best = q; } } if (best) for (let n = 0; n < 4; n++) { si[i * 4 + n] = best[0].attributes.skinIndex.getComponent(best[1], n); sw[i * 4 + n] = best[0].attributes.skinWeight.getComponent(best[1], n); } }
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4)); geo.computeVertexNormals(); const s = { rd: rigFrom(ref.skel, HEIGHT.police, top), parts: [{ geo, mat: std(src.material as THREE.MeshStandardMaterial, { roughness: 0.7, side: THREE.DoubleSide }) }] }; cache.set("police", s); return s;
};

const pix = new Map<THREE.Texture, ImageData>(); const pixels = (t: THREE.Texture) => { if (!pix.has(t)) { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.drawImage(t.image as any, 0, 0, 256, 256); pix.set(t, g.getImageData(0, 0, 256, 256)); } return pix.get(t)!; };
/** a frozen passer-by in one light mesh with baked colours; uses the coarsest level of detail the model has */
export const bakePerson = (name: string, pose: Pose): THREE.BufferGeometry => {
  const [base, dye] = name.split(":"), { parts } = skinned(base), full = build(name), rig = new Rig(full.rd).pose(pose), by = new Map<string, typeof parts>(); for (const p of parts) if (!(/^body/i.test(p.name) && count(p.geo) < 900)) by.set(p.name, [...(by.get(p.name) ?? []), p]);
  const gs: THREE.BufferGeometry[] = [], v = V(), o = V(), c = new THREE.Color();
  for (const [k, l] of by) { if (dye && HELMED.has(dye) && /^hair/i.test(k)) continue; const p = l.reduce((a, b) => (count(b.geo) < count(a.geo) ? b : a)), src = p.geo.index ? p.geo.toNonIndexed() : p.geo, P = src.attributes.position, U = src.attributes.uv, I = src.attributes.skinIndex, W = src.attributes.skinWeight, n = P.count, a = new Float32Array(n * 3), col = new Float32Array(n * 3), dyed = dye && /^(material|Top)/.test(k), px = p.mat.map ? pixels(dyed ? undyed(p.mat.map, 3.4) : p.mat.map) : null, tint = new THREE.Color(dyed ? DYE[dye] : TINT[base]?.[k] ?? "#ffffff");
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); o.set(0, 0, 0); for (let q = 0; q < 4; q++) { const w = W.getComponent(i, q); if (w > 0) o.addScaledVector(v.clone().applyMatrix4(rig.D[I.getComponent(i, q)]), w); } o.multiplyScalar(full.rd.scale); a.set([o.x, o.y, o.z], i * 3); if (px) { const x = Math.min(255, Math.max(0, U.getX(i) * 256 | 0)), y = Math.min(255, Math.max(0, U.getY(i) * 256 | 0)), t = (y * 256 + x) * 4; c.setRGB(px.data[t] / 255, px.data[t + 1] / 255, px.data[t + 2] / 255, THREE.SRGBColorSpace).multiply(tint); } else c.copy(p.mat.color); col.set([c.r, c.g, c.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); gs.push(g); }
  const g = mergeGeometries(gs)!; g.computeVertexNormals(); return g;
};
const baked = new Map<string, THREE.BufferGeometry>();
/** a scattered crowd: each entry is [model, pose key]; poses come from the given table */
export const crowd = (list: { who: string; pose: string; x: number; z: number; yaw: number; y?: number }[], poses: Record<string, Pose>) => {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), by = new Map<string, typeof list>(); for (const e of list) by.set(e.who + ":" + e.pose, [...(by.get(e.who + ":" + e.pose) ?? []), e]);
  const all: { m: THREE.InstancedMesh; l: typeof list }[] = []; for (const [k, l] of by) { if (!baked.has(k)) baked.set(k, bakePerson(l[0].who, poses[l[0].pose])); const m = new THREE.InstancedMesh(baked.get(k)!, mat, l.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); all.push({ m, l }); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0); return { object: g, tick: (t: number, hop = 0) => { let n = 0; for (const { m, l } of all) { l.forEach((e, i) => { n++; const h = hop ? Math.max(0, Math.sin(t * 7 + n * 1.7)) * hop : 0; M.compose(V(e.x, (e.y ?? 0) + h, e.z), q.setFromAxisAngle(up, e.yaw + Math.sin(t * 1.1 + n) * 0.05), V(1, 1, 1)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; } } };
};

const helmet = () => { const g = gltf("ghelmet").scene.clone(true), b = new THREE.Box3().setFromObject(g), s = b.getSize(V()), c = b.getCenter(V()), w = new THREE.Group(), k = 41 / s.z; g.position.set(-c.x, -c.y, -c.z); w.add(g); w.scale.setScalar(k); w.traverse((m: any) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.side = THREE.DoubleSide; } }); return w; };
/** a warrior: one of the bearded builders in a dyed tunic and a bronze helmet  */
export const warrior = (name: string, up = false): Human => { const h = person(name), j = h.rig.d.bind[h.rig.d.map.head], g = new THREE.Group(); g.add(helmet()); g.position.set(j.x, j.y + (up ? 14.5 : 16.2), j.z + (up ? 0.5 : 3.2)); g.rotation.x = up ? -0.42 : -0.06; h.attach("head", g); return h; };
/** the same, frozen in one pose as a light mesh for crowds */
export const bakeWarrior = (name: string, pose: Pose): THREE.BufferGeometry => {
  const body = bakePerson(name, pose), h = warrior(name); h.pose(pose); h.object.updateMatrixWorld(true); const gs = [body]; h.object.traverse((m: any) => { if (!m.isMesh || m.isSkinnedMesh) return; const s = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()) as THREE.BufferGeometry, q = new THREE.BufferGeometry(), n = s.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const w = 0.75 + 0.5 * Math.abs(Math.sin(s.attributes.position.getY(i) * 3.1)); col.set([0.2 * w, 0.105 * w, 0.03 * w], i * 3); }; q.setAttribute("position", s.attributes.position.clone()); q.setAttribute("color", new THREE.BufferAttribute(col, 3)); q.applyMatrix4(m.matrixWorld); q.computeVertexNormals(); gs.push(q); });
  return mergeGeometries(gs)!;
};

/** Santa: the round builder in red, white beard, fur hat */
export const santa = (seated = false): Human => { const h = person("mason1:santa"); if (seated) for (const m of h.meshes) { const g = m.geometry, P = g.attributes.position; if (P.count !== 2256) continue; const ix = g.index!, keep: number[] = []; for (let q = 0; q < ix.count; q += 3) { const a = [ix.getX(q), ix.getX(q + 1), ix.getX(q + 2)]; if (a.some((i) => P.getY(i) > 97)) keep.push(...a); } const c = g.clone(); c.userData = g.userData; c.setIndex(keep); m.geometry = c; } /* the skirt of the tunic folds into a spike over bent legs */ const j = h.rig.d.bind[h.rig.d.map.head], g = gltf("santahat").scene.clone(true), b = new THREE.Box3().setFromObject(g), s = b.getSize(V()), c = b.getCenter(V()), w = new THREE.Group(), k = 31 / Math.min(s.x, s.z); g.position.set(-c.x, -b.min.y, -c.z); w.add(g); w.scale.setScalar(k); w.traverse((m: any) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.side = THREE.DoubleSide; } }); w.position.set(j.x, j.y + 8.2, j.z + 0.8); w.rotation.set(-0.2, HATYAW, 0); h.attach("head", w);
  // a full white beard of soft locks: along the jaw, then narrowing to a point on the chest (centimetres, bind pose)
  const bd = new THREE.Group(), M = new THREE.MeshStandardMaterial({ name: "beardlocks", color: "#f4f1ea", roughness: 0.85 }), G = new THREE.SphereGeometry(1, 14, 10), rr = ((a) => () => (a = (a * 16807) % 2147483647) / 2147483647)(77), lock = (x: number, y: number, z: number, s: number, l: number, rx: number, rz: number) => { const q = new THREE.Mesh(G, M); q.position.set(x, y, z); q.scale.set(s, l, s * 0.85); q.rotation.set(rx, 0, rz); q.castShadow = q.receiveShadow = true; bd.add(q); };
  for (let r = 0; r < 9; r++) { const v = r / 8, y = 156.6 - 13.5 * v, hw = 6.3 * (1 - v) ** 0.75 + 0.7, n = Math.max(2, Math.round(hw * 1.7)); for (let i = 0; i < n; i++) { const a = n < 2 ? 0 : (i / (n - 1)) * 2 - 1, x = a * hw + (rr() - 0.5) * 0.7; lock(x, y + (rr() - 0.5) * 0.9 + 1.0 * a * a * (1 - v), 11.0 + 1.6 * Math.sin(v * 2.2) - a * a * (6.2 * (1 - v) + 0.6) + (rr() - 0.5) * 0.7, 1.15 + rr() * 0.35, 2.3 + rr() * 0.7, 0.12 - 0.25 * v, -a * 0.35); } }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const v = i / 6; lock(s * (7.3 - 0.9 * v), 166.5 - 9.5 * v, 1.6 + 3.4 * v, 1.0 + 0.35 * v, 1.9, 0, s * 0.12); }
  h.attach("head", bd); return h; };
const HATYAW = 0;
