// Real 3D models (glTF, CC-BY, see public/models/credits.json). Loaded once before the engine is built, so the
// synchronous set and effect builders can take instances. Animation is evaluated by setting the mixer time from the
// frame number only, so frames stay pure functions of time.
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";

const cache = new Map<string, GLTF>();
export const MODEL_NAMES = ["trex", "rooster", "jtree", "fern", "palm", "banana", "palms2"] as const;

export const loadModels = async (url: (name: string) => string, names: readonly string[] = MODEL_NAMES) => {
  const loader = new GLTFLoader();
  await Promise.all(names.filter((n) => !cache.has(n)).map(async (n) => {
    try { cache.set(n, await loader.loadAsync(url(n))); } catch (e) { console.error(`[assets] ${n} failed`, e); }
  }));
};
export const hasModel = (name: string) => cache.has(name);

/** a fresh copy (skinned meshes get their own skeleton); materials are shared */
export const instance = (name: string) => {
  const g = cache.get(name);
  if (!g) throw new Error(`model ${name} not loaded`);
  const o = skClone(g.scene);
  return { object: o, clips: g.animations };
};

/** fit a model: scale so its height is `h`, feet on y=0, centred on x/z */
export const fitHeight = (o: THREE.Object3D, h: number) => {
  const wrap = new THREE.Group(); wrap.add(o);
  o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const k = h / sz.y; o.scale.multiplyScalar(k);
  o.position.set(-c.x * k, -b.min.y * k, -c.z * k);
  return wrap;
};

export const shadowAll = (o: THREE.Object3D, cast = true) =>
  o.traverse((m: any) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = !m.isSkinnedMesh; } });
