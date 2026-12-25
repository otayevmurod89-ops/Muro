// test bench: window.shoot(cfg) draws one character in a neutral studio
import * as THREE from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { Film } from "./post"; import * as C from "./cast"; import { person, santa, warrior } from "./people"; import { put } from "./sets"; import { run, walk } from "./human"; import { leonardo, lisa } from "./mona_cast";
const cv = document.createElement("canvas"); document.body.append(cv);
(window as any).boot = async (w: number, h: number) => {
  const r = new THREE.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  await Promise.all([C.load(["andrew", "gordon", "infantry", "infantry_lod", "bicorne", "phone", "horse", "saddle", ...((window as any).EXTRA ?? [])]), C.loadTex(["jacket_napoleon", "jacket_soldier", "cravat", "breeches"])]);
  const env = await new EXRLoader().loadAsync(C.base + "lobby.exr"); env.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(r), E = pm.fromEquirectangular(env).texture;
  const film = new Film(r, w, h);
  (window as any).shoot = (cfg: any) => {
    const s = new THREE.Scene(); s.background = new THREE.Color("#5b6470"); s.environment = E; s.environmentIntensity = 0.7;
    const d = new THREE.DirectionalLight("#fff2e0", 3); d.position.set(2, 4, 3); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); s.add(d); const f = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: "#77716a" })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
    for (const a of cfg.actors) { const h = (a.who === "LEO" ? leonardo() : a.who === "LISA" ? lisa() : a.who === "SANTA" ? santa() : a.who.startsWith("P:") ? { object: put(a.who.slice(2), a.h ?? 1, 0, 0, 0, a.py ?? 0) } : a.who === "DEER" ? (() => { const d = C.reindeer(1.9, 0); d.set(a.dt ?? 0); return d; })() : a.who.startsWith("W:") ? warrior(a.who.slice(2)) : (C as any)[a.who] ? (C as any)[a.who]() : person(a.who)) as any; if (h.pose) h.pose(a.run !== undefined ? run(a.run) : a.walk !== undefined ? walk(a.walk) : a.pose ?? {}); else h.set?.(a.t ?? 0); h.object.position.set(a.x ?? 0, a.y ?? 0, a.z ?? 0); h.object.rotation.y = (a.yaw ?? 0) * Math.PI / 180; s.add(h.object); if (a.box) { const b = new THREE.Box3().setFromObject(h.object); (window as any).box = [b.min.toArray(), b.max.toArray()]; } }
    const c = new THREE.PerspectiveCamera(cfg.fov ?? 35, w / h, 0.05, 60); c.position.set(...(cfg.from as [number, number, number])); c.lookAt(...(cfg.to as [number, number, number])); film.render(s, c, cfg.look ?? {}, 1); return cv.toDataURL("image/jpeg", 0.92);
  }; return 1;
};
