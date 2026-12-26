// The places: an Empire salon in Paris, the summer road east, a lake, and Moscow in a blizzard. Metres. Dressed with real models.
import * as THREE from "three";
import { gltf, tex, bakeSoldier } from "./cast";
import { walk, V } from "./human";

export const rnd = (s: number) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
/** a model scaled to height h (or width with by="w"), standing at x,y,z */
export const put = (name: string, h: number, x: number, y: number, z: number, yaw = 0, by: "h" | "w" = "h", tweak?: (m: any) => void) => {
  const o = gltf(name).scene.clone(true), b = new THREE.Box3().setFromObject(o), s = b.getSize(V()), c = b.getCenter(V()), k = h / (by === "h" ? s.y : s.x), g = new THREE.Group();
  o.scale.multiplyScalar(k); o.position.sub(V(c.x * k, b.min.y * k, c.z * k)); g.add(o); g.position.set(x, y, z); g.rotation.y = yaw * Math.PI / 180;
  o.traverse((m: any) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (tweak) { m.material = m.material.clone(); tweak(m); } } }); return g;
};
/** Christmas tree: a real gold star, no smeary tinsel, and none of the toys that hang under the lowest branches (from afar they look like they float) */
export const xmas = (h: number, x: number, y: number, z: number, low = 0.3, tweak?: (m: any) => void) => {
  const g = put("xmastree", h, 0, 0, 0, 0, "h", (m) => { const k = m.material; if (/Golden_Star/.test(k.name)) { k.color.set("#ffc23c"); k.metalness = 0.35; k.roughness = 0.3; } if (/Metal_Material/.test(k.name)) k.color.set("#d8b25a"); if (/Tinsel/.test(k.name)) m.visible = false; tweak?.(m); }); g.updateMatrixWorld(true);
  type P = { m: any; tris: number[]; b: THREE.Box3 }; const parts: P[] = [];
  g.traverse((m: any) => { if (!m.isMesh || !m.visible || /Earth|Barrel|Pine|Bark|Golden/.test(m.material.name)) return; const q = m.geometry.attributes.position, ix: ArrayLike<number> = m.geometry.index ? m.geometry.index.array : Array.from({ length: q.count }, (_, i) => i), up = Array.from({ length: q.count }, (_, i) => i), f = (a: number): number => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, key = new Map<string, number>();
    for (let i = 0; i < q.count; i++) { const k = `${q.getX(i).toFixed(3)},${q.getY(i).toFixed(3)},${q.getZ(i).toFixed(3)}`, o = key.get(k); if (o === undefined) key.set(k, i); else up[f(i)] = f(o); }
    for (let i = 0; i < ix.length; i += 3) { up[f(ix[i + 1])] = f(ix[i]); up[f(ix[i + 2])] = f(ix[i]); } const by = new Map<number, P>();
    for (let i = 0; i < ix.length; i += 3) { const r = f(ix[i]); let e = by.get(r); if (!e) { e = { m, tris: [], b: new THREE.Box3() }; by.set(r, e); } for (let j = 0; j < 3; j++) { e.tris.push(ix[i + j]); e.b.expandByPoint(V(q.getX(ix[i + j]), q.getY(ix[i + j]), q.getZ(ix[i + j])).applyMatrix4(m.matrixWorld)); } } parts.push(...by.values()); });
  /* a toy and its hook are separate pieces that touch: whatever touches a dropped piece goes too */
  const drop = new Set(parts.filter((p) => p.b.min.y < h * low)), near = 0.004 * h; for (let n = -1; n !== drop.size;) { n = drop.size; for (const p of parts) if (!drop.has(p)) for (const d of drop) if (d.b.clone().expandByScalar(near).intersectsBox(p.b)) { drop.add(p); break; } }
  for (const m of new Set(parts.map((p) => p.m))) { const keep = parts.filter((p) => p.m === m && !drop.has(p)).flatMap((p) => p.tris); m.geometry = m.geometry.clone(); m.geometry.setIndex(keep); if (!keep.length) m.visible = false; }
  console.log(`xmas dropped ${drop.size} of ${parts.length}`); g.position.set(x, y, z); return g;
};
const cutout = (m: any) => { if (m.material.transparent || m.material.alphaTest > 0 || m.material.alphaMap) { m.material.transparent = false; m.material.alphaTest = 0.4; m.material.depthWrite = true; m.material.side = THREE.DoubleSide; } };
/** many copies of a model as instanced meshes */
export const scatter = (name: string, h: number, at: { x: number; y?: number; z: number; s?: number; r?: number }[], tweak?: (m: THREE.MeshStandardMaterial) => void, cast = true) => {
  const src = put(name, h, 0, 0, 0); src.updateMatrixWorld(true); const g = new THREE.Group(), mats = at.map((a) => new THREE.Matrix4().compose(V(a.x, a.y ?? 0, a.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a.r ?? 0), V(1, 1, 1).multiplyScalar(a.s ?? 1)));
  src.traverse((m: any) => { if (!m.isMesh) return; const mt = m.material.clone(); m.material = mt; cutout(m); tweak?.(mt); const i = new THREE.InstancedMesh(m.geometry, mt, at.length); mats.forEach((a, k) => i.setMatrixAt(k, a.clone().multiply(m.matrixWorld))); i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; g.add(i); }); return g;
};
/** settles snow on everything that faces up */
export const snowy = (m: any, amt = 0.8, lo = 0.35) => { m.userData.bl = { kind: "snow", amt, lo }; m.onBeforeCompile = (s: any) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWpS;").replace("#include <project_vertex>", "#include <project_vertex>\nvec4 wpS=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpS=instanceMatrix*wpS;\n#endif\nvWpS=(modelMatrix*wpS).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWpS;float hs(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nfloat upS=(vec4(normal,0.)*viewMatrix).y;float kS=smoothstep(${lo.toFixed(2)},${(lo + 0.3).toFixed(2)},upS+(ns(vWpS*90.)-.5)*.75+(ns(vWpS*22.)-.5)*.75)*${amt.toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.96),kS);roughnessFactor=mix(roughnessFactor,.95,kS);metalnessFactor*=1.-kS;`); }; m.customProgramCacheKey = () => `snow${amt}${lo}`; return m; };

export type Set = { group: THREE.Group; tick: (t: number, cam: THREE.PerspectiveCamera) => void; h?: (x: number, z: number) => number };

// ---------------------------------------------------------------- Paris, an Empire salon
export const salon = (): Set => {
  const g = new THREE.Group(), W = 12, D = 11, H = 5.2, white = std({ color: "#efe9dc", roughness: 0.55 }), gold = std({ color: "#d9a441", roughness: 0.28, metalness: 1 }), paper = (w: number, h: number) => std({ map: tex("wall", [w / 1.6, h / 1.6]), normalMap: tex("wall_n", [w / 1.6, h / 1.6]), roughness: 0.72, color: "#c4ecd9" });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshPhysicalMaterial({ map: tex("parquet", [W / 2.4, D / 2.4]), normalMap: tex("parquet_n", [W / 2.4, D / 2.4]), roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.18, color: "#ffe9cf" })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), white); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; g.add(ceil);
  const wall = (len: number, holes: [number, number][]) => { // along +x, facing +z; holes = [centre, width] are tall windows from 0.35 to 4.1 m
    const w = new THREE.Group(), seg: [number, number][] = []; let x = -len / 2; for (const [c, k] of holes) { seg.push([x, c - k / 2]); x = c + k / 2; } seg.push([x, len / 2]);
    for (const [a, b] of seg) { const L = b - a, c = (a + b) / 2; if (L < 0.05) continue; const p = new THREE.Mesh(new THREE.PlaneGeometry(L, H - 1.05), paper(L, H - 1.05)); p.position.set(c, 1.05 + (H - 1.05) / 2, 0); p.receiveShadow = true; w.add(p, box(L, 1.05, 0.05, white, c, 0.525, 0.0));
      const n = Math.max(1, Math.round(L / 1.25)), q = L / n; for (let i = 0; i < n; i++) { const m = a + q * (i + 0.5), pw = q - 0.24, y = 0.56, ph = 0.58; for (const s of [-1, 1]) { w.add(box(pw, 0.022, 0.03, gold, m, y + s * ph / 2, 0.035), box(0.022, ph, 0.03, gold, m + s * pw / 2, y, 0.035)); } }
      for (const e of [a + 0.09, b - 0.09]) w.add(box(0.18, H - 0.5, 0.1, white, e, (H - 0.5) / 2, 0.03), box(0.03, H - 1.9, 0.12, gold, e, 1.2 + (H - 1.9) / 2, 0.03)); }
    for (const [c, k] of holes) { w.add(box(k, H - 4.1, 0.1, white, c, 4.1 + (H - 4.1) / 2, 0), box(k, 0.35, 0.3, white, c, 0.175, 0.05)); const fr = std({ color: "#f7f2e6", roughness: 0.5 }); for (let i = 0; i <= 2; i++) w.add(box(0.07, 3.75, 0.08, fr, c - k / 2 + (k * i) / 2, 2.22, -0.06)); for (let j = 1; j < 5; j++) w.add(box(k, 0.045, 0.06, fr, c, 0.35 + 0.75 * j, -0.06));
      const out = new THREE.Mesh(new THREE.PlaneGeometry(k * 1.1, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.5, 2.8), fog: false })); out.position.set(c, 2.2, -0.35); w.add(out); }
    w.add(box(len, 0.06, 0.09, gold, 0, 1.08, 0.03), box(len, 0.16, 0.06, white, 0, 0.08, 0.05), box(len, 0.26, 0.26, white, 0, H - 0.13, 0.1), box(len, 0.05, 0.3, gold, 0, H - 0.29, 0.1), box(len, 0.09, 0.14, white, 0, H - 0.42, 0.05)); return w; };
  const back = wall(W, [[-3.6, 1.7], [3.6, 1.7]]); back.position.z = -D / 2; g.add(back); const front = wall(W, []); front.position.z = D / 2; front.rotation.y = Math.PI; g.add(front);
  const left = wall(D, [[-2.4, 1.7], [2.4, 1.7]]); left.rotation.y = Math.PI / 2; left.position.x = -W / 2; g.add(left); const right = wall(D, []); right.rotation.y = -Math.PI / 2; right.position.x = W / 2; g.add(right); for (const q of [front, left, right]) q.traverse((m) => { m.castShadow = false; });
  for (const x of [-3.6, 3.6]) g.add(put("curtains", 2.7, x, 0.3, -D / 2 + 0.28, 0, "w")); for (const z of [-2.4, 2.4]) g.add(put("curtains", 2.7, -W / 2 + 0.28, 0.3, z, 90, "w"));
  g.add(put("fireplace", 2.3, 0, 0, -D / 2 + 0.42, 0, "w", (m) => { if (/fire|flame/i.test(m.material.name)) { m.material.emissive = new THREE.Color("#ff8a30"); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 3; } }));
  const mir = put("mirror", 1.75, 0, 1.75, -D / 2 + 0.1, 0, "h", (m) => { if (/glass|mirror/i.test(m.material.name)) { m.material.metalness = 1; m.material.roughness = 0.05; m.material.color.set("#cfd6da"); } else { m.material.color.set("#ffcf70"); } }); g.add(mir);
  for (const x of [-0.85, 0.85]) g.add(put("candelabra", 0.55, x, 1.38, -D / 2 + 0.38, 20));
  g.add(put("desk", 2.0, 3.9, 0, -2.2, -70, "w"), put("globe", 0.62, 3.6, 1.02, -1.5, 40), put("candelabra", 0.5, 4.1, 1.02, -2.9, 0), put("map", 0.95, 3.8, 1.03, -2.25, -70, "w"), put("armchair", 1.35, -3.3, 0, -3.1, 35), put("armchair", 1.35, 3.2, 0, -4.2, -30), put("globe", 1.15, -4.7, 0, -4.4, 10));
  const ch = put("chandelier", 1.7, 0, H - 1.75, -1.6, 0, "h", (m) => { m.material.emissiveIntensity = 1; m.material.color.multiplyScalar(1.6); }); g.add(ch); const cr = new THREE.PointLight("#ffd9a0", 9, 9, 1.6); cr.position.set(0, H - 1.3, -1.6); g.add(cr);
  const fire = new THREE.PointLight("#ff8a3a", 7, 6, 1.8); fire.position.set(0, 0.6, -D / 2 + 1); g.add(fire);
  return { group: g, tick: (t) => { fire.intensity = 7 + 1.5 * Math.sin(t * 13) + 1.1 * Math.sin(t * 23.7); } };
};

// ---------------------------------------------------------------- outdoors
const noise2 = (s: number) => { const r = rnd(s), T = Array.from({ length: 4096 }, r), h = (x: number, y: number) => T[((x & 63) * 64 + (y & 63)) & 4095]; return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v - 0.5; }; };
export const N = noise2(7);
export const sky = (top: string, mid: string, low: string, cloud = 0.6) => { const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) }, k: { value: cloud }, t: { value: 0 }, sun: { value: V(0.4, 0.5, -0.7).normalize() } }, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;uniform vec3 a,b,c,sun;uniform float k,t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float F(vec2 p){float s=0.,w=.5;for(int i=0;i<6;i++){s+=n(p)*w;p=p*2.03+17.;w*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 s=mix(c,b,smoothstep(0.,.22,y));s=mix(s,a,smoothstep(.15,.75,y));float g=pow(max(dot(v,sun),0.),24.);s+=vec3(1.,.85,.6)*g*.6;vec2 p=v.xz/(y+.16)*1.1+t*.01;float q=F(p),q2=F(p+sun.xz*.12);float m=smoothstep(.62-k*.3,.86-k*.2,q)*smoothstep(0.,.12,y);vec3 cl=mix(vec3(.62,.67,.76),vec3(1.25,1.2,1.12),clamp((q-q2)*4.+.6,0.,1.));s=mix(s,cl,m*.92);gl_FragColor=vec4(s,1.);}` }); const o = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), m); o.renderOrder = -1; o.frustumCulled = false; return o; };
/** ground: detailed near the middle, two scales of texture so no tiling shows; road is a mask function painted through vertex colours */
export const ground = (size: number, seg: number, h: (x: number, z: number) => number, mat: THREE.MeshStandardMaterial, tileM: number, col?: (x: number, z: number, c: THREE.Color) => void) => {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, u = geo.attributes.uv, c = new THREE.Color(), a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const k = size / 2, w = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) / k, 1.9) * k; x = w(x); z = w(z); p.setXYZ(i, x, h(x, z), z); u.setXY(i, x / tileM, z / tileM); c.setRGB(1, 1, 1); col?.(x, z, c); a.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); geo.computeVertexNormals(); mat.vertexColors = true;
  const patch = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { patch?.call(mat, s, r); s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "vec4 t1=texture2D(map,vMapUv),t2=texture2D(map,vMapUv*.173+.37),t3=texture2D(map,vMapUv*.031+.11);diffuseColor.rgb*=mix(t1.rgb,t2.rgb,.4)*(.65+.7*dot(t3.rgb,vec3(.333))/max(.05,dot(texture2D(map,vMapUv,9.).rgb,vec3(.333))));"); };
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
};
export const field = (opt: { dist?: (x: number, z: number) => number; road?: (z: number) => number; seed?: number; lake?: boolean; trees?: number; flat?: boolean; earth?: [number, number, number] } = {}): Set => {
  const g = new THREE.Group(), r = rnd(opt.seed ?? 5), road = opt.road ?? (() => 0), h = (x: number, z: number) => { if (opt.flat) { const q = Math.min(1, Math.max(0, (Math.hypot(x, z + 40) - 95) / 60)); return N(x * 0.02, z * 0.02) * 12 * q + N(x * 0.5, z * 0.5) * 0.03; } const d = Math.abs(x - road(z)), far = Math.min(1, Math.max(0, (d - 7) / 26)); return opt.lake ? (Math.max(Math.abs(x) - 34, -z - 42, z - 40) > 0 ? 0.35 : -1.05) + N(x * 0.05, z * 0.05) * 0.4 : N(x * 0.02, z * 0.02) * 9 * far + N(x * 0.11, z * 0.11) * 0.5 * far + N(x * 0.6, z * 0.6) * 0.07; };
  const mud = new THREE.Color("#8a6b48");
  const s = sky("#2f6fc4", "#7fb2e6", "#dfe9ee", 0.62); g.add(s, ground(760, 240, h, std({ map: tex("grass"), roughness: 0.95, color: "#ffffff" }), 3.2, (x, z, c) => { const d = opt.dist ? opt.dist(x, z) : Math.abs(x - road(z)), dry = 0.5 + N(x * 0.05, z * 0.05); c.setRGB(1.12 + dry * 0.35, 0.98, 0.82); if (!opt.lake) { const k = Math.min(1, Math.max(0, (4.6 + N(x * 0.4, z * 0.4) * 2 - d) / 1.6)); c.lerp(new THREE.Color(4.2, 1.75, 2.6).multiply(mud).multiplyScalar(1.15).multiply(new THREE.Color(...(opt.earth ?? [1, 1, 1]))), k); } }));
  const ok = (x: number, z: number, m: number) => (opt.dist ? opt.dist(x, z) : Math.abs(x - road(z))) > m, pts = (n: number, a: number, b: number, m: number, sc = 0.35) => { const o: any[] = []; let k = 0; while (o.length < n && k++ < n * 20) { const an = r() * 6.283, ra = a + (b - a) * Math.sqrt(r()), x = Math.cos(an) * ra, z = Math.sin(an) * ra; if (!ok(x, z, m) || (opt.lake && Math.abs(x) < 37 && z > -45 && z < 43)) continue; o.push({ x, z, y: h(x, z) - 0.05, s: 1 - sc / 2 + r() * sc, r: r() * 6.283 }); } return o; };
  const k = opt.trees ?? 1; if (k > 0) g.add(scatter("spruce", 13, pts(130 * k, 40, 190, 16), (m) => { m.color.set("#8fae7c"); }), scatter("birch", 9, pts(16 * k, 16, 90, 13), (m) => { m.color.multiplyScalar(1.15); }));
  g.add(scatter("grass", 0.55, pts(opt.lake ? 500 : opt.flat ? 260 : 420, 2, 46, opt.lake ? 0 : opt.flat ? 6 : 5.2, 0.8), (m) => { m.color.setRGB(1.25, 1.95, 0.75); }, false));
  const hills = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 12), std({ color: ["#6f8d76", "#7d9a8c", "#8fa9a5"][i], roughness: 1 })); m.scale.y = 0.13 + 0.05 * i; m.position.set([-260, 240, -30][i], -14, [-430, -480, -620][i]); hills.add(m); } g.add(hills);
  return { group: g, h, tick: (t) => { (s.material as THREE.ShaderMaterial).uniforms.t.value = t; } };
};
export const water = (y = 0) => { const n1 = tex("water_n", [90, 90]), m = new THREE.MeshPhysicalMaterial({ color: "#1f4a50", roughness: 0.09, metalness: 0.0, normalMap: n1, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.5, transparent: true, opacity: 0.985, specularIntensity: 1 }); const o = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; return { object: o, tick: (t: number) => { n1.offset.set(t * 0.05, t * 0.032); } }; };

export const winter = (opt: { towers?: boolean; seed?: number } = {}): Set => {
  const g = new THREE.Group(), r = rnd(opt.seed ?? 9), h = (x: number, z: number) => { const d = Math.abs(x), far = Math.min(1, Math.max(0, (d - 5) / 18)); return N(x * 0.03, z * 0.03) * 5 * far + N(x * 0.22, z * 0.22) * 0.34 + N(x * 0.8, z * 0.8) * 0.09; };
  g.add(ground(520, 260, h, std({ map: tex("snow"), normalMap: tex("snow_n"), normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.9, color: "#ffffff" }), 2.6));
  const pts = (n: number, a: number, b: number, m: number, sc = 0.4) => { const o: any[] = []; let k = 0; while (o.length < n && k++ < n * 20) { const an = r() * 6.283, ra = a + (b - a) * Math.sqrt(r()), x = Math.cos(an) * ra, z = Math.sin(an) * ra; if (Math.abs(x) < m) continue; o.push({ x, z, y: h(x, z), s: 1 - sc / 2 + r() * sc, r: r() * 6.283 }); } return o; };
  const T = pts(11, 13, 42, 8); T.forEach((a) => (a.y -= 1.3)); g.add(scatter("snowtree", 11, T), scatter("spruce", 12, pts(90, 24, 120, 13), (m) => snowy(m.color.set("#7f9a86") && m, 0.75, 0.2))); const B = pts(9, 6, 26, 5.5); B.forEach((a) => (a.y -= 0.12)); g.add(scatter("snowbush", 1.9, B));
  if (opt.towers !== false) g.add(put("kremlin", 30, -17, -1, -52, 25), put("spasskaya", 44, 15, -1, -74, -12), put("chapel", 15, 30, -0.5, -38, -30, "h", (m) => snowy(m.material, 0.9, 0.3)));
  return { group: g, h, tick: () => {} };
};
/** falling snow in a box that follows the camera; wind in m/s */
export const snowfall = (n: number, wind: [number, number, number], size = 0.035, boxM = 22, seed = 3) => {
  const r = rnd(seed), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([r() * boxM, r() * boxM, r() * boxM], i * 3); s[i] = 0.5 + r(); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("sz", new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: V() }, w: { value: V(...wind) }, B: { value: boxM }, S: { value: size }, H: { value: 1920 }, br: { value: 0.95 } }, vertexShader: "attribute float sz;uniform float t,B,S,H;uniform vec3 c,w;varying float a;void main(){vec3 p=position+w*t*(.75+.5*sz)+vec3(sin(t*2.+position.y*3.),0.,cos(t*1.7+position.x*3.))*.18;p=mod(p-c+B*.5,B)-B*.5+c;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;gl_PointSize=clamp(S*sz*H*projectionMatrix[1][1]*.5/max(d,.1),1.2,46.);a=smoothstep(.25,1.2,d)*smoothstep(B*.5,B*.32,d);}",
    fragmentShader: "varying float a;uniform float br;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(br),a*smoothstep(1.,.15,r)*.85);}" });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; return { object: o, tick: (t: number, cam: THREE.Camera, H: number) => { m.uniforms.t.value = t; m.uniforms.c.value.copy(cam.position); m.uniforms.H.value = H; } };
};
let puffT: THREE.Texture | null = null;
export const puffTex = () => { if (!puffT) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, r = rnd(4); for (let i = 0; i < 26; i++) { const x = 64 + (r() - 0.5) * 56, y = 64 + (r() - 0.5) * 56, q = 14 + r() * 26, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, "rgba(255,255,255,.16)"); d.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = d; g.fillRect(0, 0, 128, 128); } puffT = new THREE.CanvasTexture(c); } return puffT; };
export const puff = (size: number, op: number, color = "#ffffff") => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), transparent: true, opacity: op, depthWrite: false, color })); s.scale.setScalar(size); s.renderOrder = 4; return s; };

// ---------------------------------------------------------------- the army
const PH = 10; let marchGeo: THREE.BufferGeometry[] | null = null;
const shoulderArms = (ph: number) => { const p = walk(ph, 0.8); p.R = { at: [-0.2, 0.93, 0.13], rot: [-97, 0, 4], curl: 0.55, pole: [-0.5, -0.4, -0.9] }; return p; };
export { shoulderArms };
/** n soldiers; place(i, t) gives position, heading, step phase; geometry swaps between ten baked steps */
export const army = (n: number, place: (i: number, t: number) => { x: number; y: number; z: number; yaw: number; ph: number; s?: number }, snow = 0) => {
  marchGeo ??= Array.from({ length: PH }, (_, i) => bakeSoldier(shoulderArms(i / PH))); const m = std({ vertexColors: true, roughness: 0.85 }); if (snow) snowy(m, snow, 0.45); const g = new THREE.Group(), im = marchGeo.map((q) => { const o = new THREE.InstancedMesh(q, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  return { object: g, tick: (t: number) => { const c = new Array(PH).fill(0); for (let i = 0; i < n; i++) { const a = place(i, t), k = Math.floor((((a.ph % 1) + 1) % 1) * PH) % PH; M.compose(V(a.x, a.y, a.z), q.setFromAxisAngle(up, a.yaw), V(1, 1, 1).multiplyScalar(a.s ?? 1)); im[k].setMatrixAt(c[k]++, M); } im.forEach((o, k) => { o.count = c[k]; o.instanceMatrix.needsUpdate = true; }); } };
};
