// Look presets: sky + fog + light rig + post chain. One look per shot. Values are tuned by the comparison loop.
import * as THREE from "three";
import { Registry } from "../core/registry";
import type { PostParams } from "../post/pipeline";
import { buildSky, type SkyParams } from "./sky";

export type LookPreset = {
  sky: SkyParams;
  fog: { color: string; density: number };
  lights: {
    hemi: { sky: string; ground: string; intensity: number };
    /** direction the key light comes FROM */
    key: { color: string; intensity: number; from: [number, number, number]; shadow?: boolean; softness?: number };
  };
  post: PostParams;
};
export const looks = new Registry<LookPreset>("look");

/** DAY_COOL as calibrated on reference frame f00490 (overcast-cool variant: soft key, strong sky fill). */
looks.add("DAY_COOL", {
  sky: { top: "#cfdef7", horizon: "#c2d2ec", gradientHeight: 0.35, haze: "#c2d2ec", hazeHeight: 0.02, cloudLight: "#ffffff", cloudDark: "#c0c8d8", cloudCover: 0, cloudScale: 1, cloudSeed: 0 },
  fog: { color: "#c0cae4", density: 0.0045 },
  lights: { hemi: { sky: "#f1eef6", ground: "#9a959e", intensity: 1.42 }, key: { color: "#ffffff", intensity: 0.86, from: [-0.3, 1, 0.8], shadow: true } },
  post: { toneMapping: "none", exposure: 1, bloom: { strength: 0.25, radius: 0.6, threshold: 0.9 }, grade: { saturation: 1, contrast: 1, lift: [0, 0, 0], gain: [1, 1, 1], gamma: 1, vignette: 0 } },
});

/** NIGHT_EMBER as calibrated on reference frame f01779 (62.5 composite): warm key from the camera side, maroon sky, no tone curve. */
looks.add("NIGHT_EMBER", {"sky": {"top": "#241312", "horizon": "#6a372c", "gradientHeight": 0.5, "haze": "#70392c", "hazeHeight": 0.03, "cloudLight": "#6a372c", "cloudDark": "#2a1614", "cloudCover": 0.2, "cloudScale": 1, "cloudSeed": 3}, "fog": {"color": "#5a2a1e", "density": 0.004}, "lights": {"hemi": {"sky": "#8a5a50", "ground": "#2a1410", "intensity": 1.1}, "key": {"color": "#ffc49a", "intensity": 3.3, "from": [-0.35, 0.6, 0.8], "shadow": true}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.6, "radius": 0.85, "threshold": 0.9}, "ao": {"radius": 1.5, "intensity": 1}, "grade": {"saturation": 1.05, "contrast": 1.0, "lift": [0, 0, 0], "gain": [1.05, 0.97, 0.9], "gamma": 1, "vignette": 0}}});

/** DAY_SUN: hard-sun daylight as calibrated on the aerial reference frame f00050 (strong key, very thin haze). */
looks.add("DAY_SUN", {"sky": {"top": "#9a9db4", "horizon": "#a7afc9", "gradientHeight": 0.25, "haze": "#d5dff1", "hazeHeight": 0.035, "cloudLight": "#c4c8d6", "cloudDark": "#8c8fa6", "cloudCover": 0.55, "cloudScale": 1.2, "cloudSeed": 3}, "fog": {"color": "#c5cee0", "density": 8e-05}, "lights": {"hemi": {"sky": "#dfe6ff", "ground": "#9a948c", "intensity": 0.9}, "key": {"color": "#fff4e6", "intensity": 3, "from": [-0.8, 0.75, 0.35], "shadow": true}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.15, "radius": 0.6, "threshold": 0.95}, "grade": {"saturation": 1, "contrast": 1, "lift": [0, 0, 0], "gain": [1, 1, 1], "gamma": 1, "vignette": 0}}});

/** Starting values taken from the measured look data (reconstruction/data/lighting/looks.json). NOT yet calibrated
 *  against a reference frame: the two looks that were calibrated both needed large corrections from such values. */
looks.add("RAIN_OVERCAST", {"sky": {"top": "#868fa0", "horizon": "#9aa1b3", "gradientHeight": 0.5, "haze": "#9aa1b3", "hazeHeight": 0.03, "cloudLight": "#ffffff", "cloudDark": "#9aa1b3", "cloudCover": 0.0, "cloudScale": 1, "cloudSeed": 2}, "fog": {"color": "#8a93a4", "density": 0.02}, "lights": {"hemi": {"sky": "#aab4c6", "ground": "#70757f", "intensity": 1.6}, "key": {"color": "#dfe6f2", "intensity": 0.6, "from": [0.2, 1, 0.5], "shadow": false}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.1, "radius": 0.5, "threshold": 1.0}, "ao": {"radius": 1.0, "intensity": 0.8}, "grade": {"saturation": 0.85, "contrast": 0.8, "lift": [0, 0, 0], "gain": [1, 1, 1], "gamma": 1, "vignette": 0}}});
looks.add("FIRE_WARM", {"sky": {"top": "#e8a590", "horizon": "#f2c8a8", "gradientHeight": 0.5, "haze": "#f2c8a8", "hazeHeight": 0.03, "cloudLight": "#ffffff", "cloudDark": "#f2c8a8", "cloudCover": 0.2, "cloudScale": 1, "cloudSeed": 2}, "fog": {"color": "#c98a78", "density": 0.004}, "lights": {"hemi": {"sky": "#e8a590", "ground": "#5a2a26", "intensity": 0.55}, "key": {"color": "#ffd9b8", "intensity": 1.7, "from": [0.4, 0.77, 0.5], "shadow": true}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.45, "radius": 0.7, "threshold": 0.9}, "ao": {"radius": 1.5, "intensity": 1}, "grade": {"saturation": 1.15, "contrast": 1.0, "lift": [0, 0, 0], "gain": [1.12, 1.0, 0.88], "gamma": 1, "vignette": 0}}});
looks.add("PEACH_HIGHKEY", {"sky": {"top": "#f4c2a2", "horizon": "#fdeedd", "gradientHeight": 0.5, "haze": "#fdeedd", "hazeHeight": 0.03, "cloudLight": "#ffffff", "cloudDark": "#fbe2c5", "cloudCover": 0.15, "cloudScale": 1, "cloudSeed": 2}, "fog": {"color": "#f8dcc8", "density": 0.003}, "lights": {"hemi": {"sky": "#fff2e6", "ground": "#b89a8c", "intensity": 2.2}, "key": {"color": "#ffe2c4", "intensity": 3.0, "from": [-0.6, 0.5, 0.5], "shadow": true}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.4, "radius": 0.9, "threshold": 0.92}, "ao": {"radius": 1.5, "intensity": 1}, "grade": {"saturation": 0.92, "contrast": 1.0, "lift": [0, 0, 0], "gain": [1.04, 1.0, 0.95], "gamma": 1, "vignette": 0}}});
looks.add("DUSK_MAGENTA", {"sky": {"top": "#b784a3", "horizon": "#cd91aa", "gradientHeight": 0.5, "haze": "#cd91aa", "hazeHeight": 0.03, "cloudLight": "#ffffff", "cloudDark": "#cd91aa", "cloudCover": 0.15, "cloudScale": 1, "cloudSeed": 2}, "fog": {"color": "#b88aa2", "density": 0.003}, "lights": {"hemi": {"sky": "#b98aa8", "ground": "#3a1c22", "intensity": 0.8}, "key": {"color": "#ffb49a", "intensity": 1.2, "from": [0.6, 0.21, 0.6], "shadow": true}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.3, "radius": 0.6, "threshold": 1.0}, "ao": {"radius": 1.5, "intensity": 1}, "grade": {"saturation": 1.1, "contrast": 1.0, "lift": [0, 0, 0], "gain": [1.0, 0.95, 0.98], "gamma": 1, "vignette": 0}}});
looks.add("INTERIOR_NEUTRAL", {"sky": {"top": "#cfd9e6", "horizon": "#e6ecf2", "gradientHeight": 0.5, "haze": "#e6ecf2", "hazeHeight": 0.03, "cloudLight": "#ffffff", "cloudDark": "#e6ecf2", "cloudCover": 0.0, "cloudScale": 1, "cloudSeed": 2}, "fog": {"color": "#d8d0c8", "density": 0.0005}, "lights": {"hemi": {"sky": "#cfc6bc", "ground": "#6b5a4c", "intensity": 0.9}, "key": {"color": "#fff0dc", "intensity": 2.5, "from": [-0.8, 0.64, 0.25], "shadow": true}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.25, "radius": 0.6, "threshold": 1.0}, "ao": {"radius": 1.2, "intensity": 1.2}, "grade": {"saturation": 1.0, "contrast": 1.0, "lift": [0, 0, 0], "gain": [1.05, 1.0, 0.92], "gamma": 1, "vignette": 0}}});

/** WINTER_DAY: crisp cold daylight over snow. Low golden sun from the side for long blue shadows, pale blue sky, a little haze. */
looks.add("WINTER_DAY", {"sky": {"top": "#7fa6d6", "horizon": "#d6e2f0", "gradientHeight": 0.35, "haze": "#e4ecf6", "hazeHeight": 0.04, "cloudLight": "#ffffff", "cloudDark": "#b8c6da", "cloudCover": 0.35, "cloudScale": 1.1, "cloudSeed": 5}, "fog": {"color": "#d4deec", "density": 0.0018}, "lights": {"hemi": {"sky": "#cfe0ff", "ground": "#8a96a8", "intensity": 1.25}, "key": {"color": "#ffe8c8", "intensity": 2.6, "from": [-0.75, 0.55, 0.45], "shadow": true}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.2, "radius": 0.6, "threshold": 0.92}, "ao": {"radius": 1.4, "intensity": 1}, "grade": {"saturation": 1.05, "contrast": 1.02, "lift": [0, 0, 0.01], "gain": [0.98, 1.0, 1.04], "gamma": 1, "vignette": 0}}});
/** WINTER_DUSK: the battle light. Sun on the horizon (orange key, pink sky), cold violet shadows on the snow. */
looks.add("WINTER_DUSK", {"sky": {"top": "#5a6a9a", "horizon": "#f0a88a", "gradientHeight": 0.45, "haze": "#f2b898", "hazeHeight": 0.05, "cloudLight": "#ffc8a0", "cloudDark": "#7a6a8a", "cloudCover": 0.4, "cloudScale": 1.2, "cloudSeed": 8}, "fog": {"color": "#c8a8b0", "density": 0.002}, "lights": {"hemi": {"sky": "#9a9ac8", "ground": "#5a4a5a", "intensity": 1.15}, "key": {"color": "#ffb07a", "intensity": 2.8, "from": [0.7, 0.32, -0.6], "shadow": true}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.35, "radius": 0.7, "threshold": 0.9}, "ao": {"radius": 1.4, "intensity": 1}, "grade": {"saturation": 1.1, "contrast": 1.03, "lift": [0, 0, 0.01], "gain": [1.04, 0.98, 0.98], "gamma": 1, "vignette": 0}}});

/** add sky, fog and lights to a scene. The shadow box is fitted once around `focus` (never per frame). */
export const applyLook = (scene: THREE.Scene, look: LookPreset, focus = new THREE.Vector3(0, 2, 0), shadowExtent = 14) => {
  scene.add(buildSky(look.sky, 9000, new THREE.Vector3(...look.lights.key.from)));
  scene.fog = new THREE.FogExp2(look.fog.color, look.fog.density);
  const l = look.lights;
  scene.add(new THREE.HemisphereLight(l.hemi.sky, l.hemi.ground, l.hemi.intensity));
  const key = new THREE.DirectionalLight(l.key.color, l.key.intensity);
  key.position.copy(focus).addScaledVector(new THREE.Vector3(...l.key.from).normalize(), shadowExtent * 3);
  key.target.position.copy(focus);
  if (l.key.shadow !== false) {
    key.castShadow = true;
    key.shadow.mapSize.set(4096, 4096);
    Object.assign(key.shadow.camera, { left: -shadowExtent, right: shadowExtent, top: shadowExtent, bottom: -shadowExtent, near: 1, far: shadowExtent * 6 });
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = shadowExtent * 0.002;
    key.shadow.radius = l.key.softness ?? 4;
  }
  scene.add(key, key.target);
  return key;
};

/** soft dark blob under a character: the reference shows ground at luma ~9 directly under the feet */
export const contactShadow = (size = 3.2, opacity = 0.75) => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, `rgba(0,0,0,${opacity})`);
  grd.addColorStop(0.55, `rgba(0,0,0,${opacity * 0.45})`);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.62), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  m.renderOrder = 1;
  return m;
};

/** DESERT_DAY: hot clear Egyptian sun. High warm key with crisp, slightly soft shadows; deep blue sky paling to a dusty
 *  horizon; warm sand bounce from below; a visible sun with a bright corona. */
looks.add("DESERT_DAY", {"sky": {"top": "#3f78c8", "horizon": "#cfe0ee", "gradientHeight": 0.42, "haze": "#f1e6d2", "hazeHeight": 0.05, "cloudLight": "#ffffff", "cloudDark": "#d8dfea", "cloudCover": 0.12, "cloudScale": 0.8, "cloudSeed": 11, "sun": {"color": "#fffaf0", "size": 1.6, "intensity": 6, "glow": "#fff2d8", "glowSize": 6, "glowStrength": 0.55}}, "fog": {"color": "#e8dcc8", "density": 0.0016}, "lights": {"hemi": {"sky": "#bcd4f2", "ground": "#d8b07a", "intensity": 1.05}, "key": {"color": "#fff0d6", "intensity": 3.4, "from": [-0.62, 0.72, 0.42], "shadow": true, "softness": 2.5}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.35, "radius": 0.7, "threshold": 0.92}, "ao": {"radius": 1.4, "intensity": 1.1}, "grade": {"saturation": 1.06, "contrast": 1.04, "lift": [0.01, 0.005, 0], "gain": [1.02, 1.0, 0.96], "gamma": 1, "vignette": 0}}});
/** DESERT_SUNSET: the sun a hand above the horizon behind the pyramid (-Z): long shadows, orange rim light, a glowing
 *  amber sky fading to violet overhead, cool lavender fill in the shadows. */
looks.add("DESERT_SUNSET", {"sky": {"top": "#4a4f8a", "horizon": "#ffab5e", "gradientHeight": 0.38, "haze": "#ffcf8a", "hazeHeight": 0.06, "cloudLight": "#ffb47a", "cloudDark": "#8a5a7a", "cloudCover": 0.28, "cloudScale": 1.1, "cloudSeed": 4, "sun": {"color": "#fff0c0", "size": 2.2, "intensity": 5, "glow": "#ff9a40", "glowSize": 5, "glowStrength": 1.1}}, "fog": {"color": "#e8a070", "density": 0.0022}, "lights": {"hemi": {"sky": "#a49ad8", "ground": "#d0905a", "intensity": 1.75}, "key": {"color": "#ffa860", "intensity": 3.2, "from": [0.25, 0.16, -0.95], "shadow": true, "softness": 3}}, "post": {"toneMapping": "none", "exposure": 1, "bloom": {"strength": 0.5, "radius": 0.8, "threshold": 0.88}, "ao": {"radius": 1.4, "intensity": 1}, "grade": {"saturation": 1.1, "contrast": 1.04, "lift": [0.02, 0.0, 0.03], "gain": [1.05, 0.98, 0.94], "gamma": 1, "vignette": 0}}});

/** JUNGLE_DAY: late-morning sun high over a rainforest clearing: warm key through a humid green-gold haze, soft
 *  green bounce from the leaves, deep shade under the trees. */
looks.add("JUNGLE_DAY", {"sky": {"top": "#4f86c6", "horizon": "#d8e6d0", "gradientHeight": 0.4, "haze": "#cfdcb8", "hazeHeight": 0.08, "cloudLight": "#ffffff", "cloudDark": "#cdd8d0", "cloudCover": 0.3, "cloudScale": 1.0, "cloudSeed": 21, "sun": {"color": "#fff6e0", "size": 1.4, "intensity": 5, "glow": "#fff0c8", "glowSize": 6, "glowStrength": 0.5}}, "fog": {"color": "#b9c9a0", "density": 0.0042}, "lights": {"hemi": {"sky": "#d0e2f4", "ground": "#6a7a3a", "intensity": 1.7}, "key": {"color": "#fff0d0", "intensity": 3.6, "from": [-0.5, 0.78, 0.38], "shadow": true, "softness": 2.5}}, "post": {"toneMapping": "none", "exposure": 1.2, "bloom": {"strength": 0.32, "radius": 0.7, "threshold": 0.9}, "ao": {"radius": 1.6, "intensity": 1.0}, "grade": {"saturation": 1.08, "contrast": 1.04, "lift": [0.02, 0.03, 0.02], "gain": [1.02, 1.01, 0.96], "gamma": 1, "vignette": 0.1}}});
/** JUNGLE_DUSK: the sun low behind the canopy: amber haze, long shadows, cool green-blue fill. */
looks.add("JUNGLE_DUSK", {"sky": {"top": "#4a5a8a", "horizon": "#f6b070", "gradientHeight": 0.38, "haze": "#f0c088", "hazeHeight": 0.07, "cloudLight": "#ffc08a", "cloudDark": "#8a6a7a", "cloudCover": 0.3, "cloudScale": 1.1, "cloudSeed": 22, "sun": {"color": "#fff0c0", "size": 2.0, "intensity": 5, "glow": "#ffa050", "glowSize": 5, "glowStrength": 1.0}}, "fog": {"color": "#c8a070", "density": 0.0045}, "lights": {"hemi": {"sky": "#a0a8d0", "ground": "#5a5028", "intensity": 1.8}, "key": {"color": "#ffb070", "intensity": 3.3, "from": [0.35, 0.3, -0.88], "shadow": true, "softness": 3}}, "post": {"toneMapping": "none", "exposure": 1.12, "bloom": {"strength": 0.45, "radius": 0.8, "threshold": 0.88}, "ao": {"radius": 1.6, "intensity": 1.1}, "grade": {"saturation": 1.1, "contrast": 1.05, "lift": [0.02, 0.0, 0.03], "gain": [1.05, 0.98, 0.93], "gamma": 1, "vignette": 0.12}}});

/** SEA_DAY: Caribbean noon-ish sun: deep blue sky with bright cumulus, a visible sun, warm key with crisp shadows,
 *  blue bounce from the sea, thin sea haze on the horizon. */
looks.add("SEA_DAY", {"sky": {"top": "#2f6fc4", "horizon": "#cfe3f2", "gradientHeight": 0.4, "haze": "#e6f0f6", "hazeHeight": 0.04, "cloudLight": "#ffffff", "cloudDark": "#c4d0e0", "cloudCover": 0.38, "cloudScale": 1.0, "cloudSeed": 14, "sun": {"color": "#fffaf0", "size": 1.5, "intensity": 6, "glow": "#fff4dc", "glowSize": 6, "glowStrength": 0.5}}, "fog": {"color": "#c8dcec", "density": 0.0011}, "lights": {"hemi": {"sky": "#cfe2ff", "ground": "#6a7a8a", "intensity": 1.35}, "key": {"color": "#fff1dc", "intensity": 3.3, "from": [-0.55, 0.62, 0.45], "shadow": true, "softness": 2.5}}, "post": {"toneMapping": "none", "exposure": 1.05, "bloom": {"strength": 0.3, "radius": 0.7, "threshold": 0.92}, "ao": {"radius": 1.4, "intensity": 1.0}, "grade": {"saturation": 1.08, "contrast": 1.05, "lift": [0.0, 0.005, 0.015], "gain": [1.02, 1.0, 0.98], "gamma": 1, "vignette": 0.08}}});
/** SEA_NIGHT: the deck party: blue moonlight from behind, warm lanterns, stars hidden by thin cloud. */
looks.add("SEA_NIGHT", {"sky": {"top": "#0c1430", "horizon": "#2a3a64", "gradientHeight": 0.4, "haze": "#34446c", "hazeHeight": 0.04, "cloudLight": "#5a6a94", "cloudDark": "#141c34", "cloudCover": 0.3, "cloudScale": 1.1, "cloudSeed": 6, "sun": {"color": "#e8f0ff", "size": 1.2, "intensity": 3, "glow": "#8aa0d0", "glowSize": 5, "glowStrength": 0.4}}, "fog": {"color": "#1a2440", "density": 0.003}, "lights": {"hemi": {"sky": "#5a70b0", "ground": "#2a2030", "intensity": 1.2}, "key": {"color": "#a8c0ff", "intensity": 1.1, "from": [0.4, 0.55, -0.7], "shadow": true, "softness": 3}}, "post": {"toneMapping": "none", "exposure": 1.1, "bloom": {"strength": 0.55, "radius": 0.8, "threshold": 0.85}, "ao": {"radius": 1.4, "intensity": 1.0}, "grade": {"saturation": 1.05, "contrast": 1.04, "lift": [0.0, 0.0, 0.02], "gain": [1.0, 0.98, 1.02], "gamma": 1, "vignette": 0.12}}});
/** SEA_FOG: grey morning fog, soft light, a pale disc of sun, flattened shadows. */
looks.add("SEA_FOG", {"sky": {"top": "#9aa8b4", "horizon": "#c8d0d6", "gradientHeight": 0.5, "haze": "#d4dadf", "hazeHeight": 0.08, "cloudLight": "#e0e4e8", "cloudDark": "#a0a8b0", "cloudCover": 0.7, "cloudScale": 1.2, "cloudSeed": 9, "sun": {"color": "#fff8ee", "size": 2.2, "intensity": 1.6, "glow": "#f0eee8", "glowSize": 4, "glowStrength": 0.5}}, "fog": {"color": "#c4ccd2", "density": 0.0065}, "lights": {"hemi": {"sky": "#dfe6ee", "ground": "#6a7078", "intensity": 1.9}, "key": {"color": "#fff6ea", "intensity": 1.4, "from": [-0.4, 0.8, 0.4], "shadow": true, "softness": 6}}, "post": {"toneMapping": "none", "exposure": 1.05, "bloom": {"strength": 0.25, "radius": 0.7, "threshold": 0.92}, "ao": {"radius": 1.4, "intensity": 1.0}, "grade": {"saturation": 0.92, "contrast": 1.02, "lift": [0.01, 0.01, 0.015], "gain": [1.0, 1.0, 1.0], "gamma": 1, "vignette": 0.1}}});
/** CAFE_WARM: a modern coffee shop interior: warm pendant light, soft window fill. */
looks.add("CAFE_WARM", {"sky": {"top": "#cfd9e6", "horizon": "#e6ecf2", "gradientHeight": 0.5, "haze": "#e6ecf2", "hazeHeight": 0.03, "cloudLight": "#ffffff", "cloudDark": "#e6ecf2", "cloudCover": 0.0, "cloudScale": 1, "cloudSeed": 2}, "fog": {"color": "#d8c8b8", "density": 0.0008}, "lights": {"hemi": {"sky": "#f2e4d2", "ground": "#6a5444", "intensity": 1.6}, "key": {"color": "#ffe2bc", "intensity": 2.6, "from": [-0.6, 0.75, 0.5], "shadow": true, "softness": 4}}, "post": {"toneMapping": "none", "exposure": 1.05, "bloom": {"strength": 0.35, "radius": 0.7, "threshold": 0.9}, "ao": {"radius": 1.2, "intensity": 1.2}, "grade": {"saturation": 1.05, "contrast": 1.04, "lift": [0.01, 0.005, 0.0], "gain": [1.05, 1.0, 0.93], "gamma": 1, "vignette": 0.1}}});
