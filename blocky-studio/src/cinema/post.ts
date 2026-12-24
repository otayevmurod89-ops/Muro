// Film look: MSAA half-float render -> depth of field -> bloom -> ACES-like curve, grade, vignette, fine grain.
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
export type Look = { exposure?: number; bloom?: number; dof?: { focus: number; range: number; max: number } | null; sat?: number; contrast?: number; tint?: [number, number, number]; vignette?: number; black?: number; /** Blender only: a photographed sky and where its sun stands */ sky?: string; sun?: [number, number, number]; fill?: number; ev?: number };
const vs = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}";
export class Film {
  readonly main: THREE.WebGLRenderTarget; private half: THREE.WebGLRenderTarget; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private c: THREE.WebGLRenderTarget; private d: THREE.WebGLRenderTarget;
  private bright: FullScreenQuad; private blur: FullScreenQuad; private final: FullScreenQuad; private dofq: FullScreenQuad; private mixq: FullScreenQuad; private low: THREE.WebGLRenderTarget;
  constructor(readonly r: THREE.WebGLRenderer, w: number, h: number) {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const, T = (k: number) => new THREE.WebGLRenderTarget(Math.round(w / k), Math.round(h / k), { ...o, depthBuffer: false });
    this.main = new THREE.WebGLRenderTarget(w, h, { ...o, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); this.half = T(1); this.low = T(2); this.a = T(4); this.b = T(4); this.c = T(12); this.d = T(12);
    const M = (fs: string, u: any) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: "varying vec2 vUv;" + fs, uniforms: u, depthTest: false, depthWrite: false }));
    this.bright = M("uniform sampler2D t;void main(){vec3 c=min(texture2D(t,vUv).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.35,3.,l),1.);}", { t: { value: null } });
    this.blur = M("uniform sampler2D t;uniform vec2 d;void main(){vec4 s=texture2D(t,vUv)*.196;s+=(texture2D(t,vUv+d*1.41)+texture2D(t,vUv-d*1.41))*.297;s+=(texture2D(t,vUv+d*3.29)+texture2D(t,vUv-d*3.29))*.094;s+=(texture2D(t,vUv+d*5.2)+texture2D(t,vUv-d*5.2))*.011;gl_FragColor=s;}", { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.dofq = M(`uniform sampler2D t,z;uniform vec2 px;uniform float n,f,fo,ra,mx;float D(vec2 u){float d=texture2D(z,u).r;return n*f/(f-d*(f-n));}float C(float d){float a=(d-fo);return clamp((abs(a)-ra)/(ra*3.+fo*.6),0.,1.)*mx*(a<0.?.7:1.);}
      void main(){float d0=D(vUv),c0=max(C(d0),1.);vec3 s=vec3(0.);float w=0.;for(int i=0;i<56;i++){float k=float(i)+.5,r=sqrt(k/56.)*c0,a=k*2.39996;vec2 u=vUv+vec2(cos(a),sin(a))*r*px;float c=C(D(u));float ww=smoothstep(r-1.5,r+1.,c)+.002;s+=min(texture2D(t,u).rgb,vec3(5.))*ww;w+=ww;}gl_FragColor=vec4(s/w,1.);}`, { t: { value: null }, z: { value: null }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, n: { value: 0.1 }, f: { value: 100 }, fo: { value: 2 }, ra: { value: 1 }, mx: { value: 10 } });
    this.mixq = M(`uniform sampler2D t,b,z;uniform vec2 px;uniform float n,f,fo,ra,mx;float D(vec2 u){float d=texture2D(z,u).r;return n*f/(f-d*(f-n));}float C(float d){float a=(d-fo);return clamp((abs(a)-ra)/(ra*3.+fo*.6),0.,1.)*mx*(a<0.?.7:1.);}
      void main(){float c=C(D(vUv));vec3 q=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)q+=texture2D(b,vUv+vec2(float(i),float(j))*px*1.6).rgb;gl_FragColor=vec4(mix(texture2D(t,vUv).rgb,q/9.,smoothstep(.4,2.2,c)),1.);}`, { t: { value: null }, b: { value: null }, z: { value: null }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, n: { value: 0.1 }, f: { value: 100 }, fo: { value: 2 }, ra: { value: 1 }, mx: { value: 10 } });
    this.final = M(`uniform sampler2D t,b1,b2;uniform float e,bl,sat,con,vig,seed,blk;uniform vec3 tint;uniform vec2 px;
      vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
      void main(){vec3 c=texture2D(t,vUv).rgb;vec3 l=(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb)*.25;c=max(vec3(0.),c+clamp(c-l,-.25,.25)*.35);
      c+=(texture2D(b1,vUv).rgb*.6+texture2D(b2,vUv).rgb)*bl;c*=e*tint;c=aces(c);float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,sat);c=pow(c,vec3(1./2.2));c=mix(vec3(.5),c,con);c=blk+c*(1.-blk);
      vec2 q=vUv-.5;c*=1.-vig*smoothstep(.25,.95,length(q*vec2(.9,1.1))*1.35);c+=(h(gl_FragCoord.xy)-.5)*.014;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
      { t: { value: null }, b1: { value: null }, b2: { value: null }, e: { value: 1 }, bl: { value: 0.3 }, sat: { value: 1.08 }, con: { value: 1.05 }, vig: { value: 0.3 }, seed: { value: 0 }, blk: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, px: { value: new THREE.Vector2(1 / w, 1 / h) } });
  }
  private pass(q: FullScreenQuad, out: THREE.WebGLRenderTarget | null, u: Record<string, any>) { const m = q.material as THREE.ShaderMaterial; for (const k in u) { const c = m.uniforms[k]; if (c.value?.isVector2 || c.value?.isVector3) c.value.set(...(u[k] as [number, number, number])); else c.value = u[k]; } this.r.setRenderTarget(out); q.render(this.r); }
  render(s: THREE.Scene, cam: THREE.PerspectiveCamera, L: Look, seed: number) {
    const { r } = this; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.main); r.clear(); r.render(s, cam); let src = this.main.texture;
    if (L.dof) { const u = { z: this.main.depthTexture, n: cam.near, f: cam.far, fo: L.dof.focus, ra: L.dof.range, mx: L.dof.max * this.main.width / 720 }; this.pass(this.dofq, this.low, { t: src, ...u }); this.pass(this.mixq, this.half, { t: src, b: this.low.texture, ...u }); src = this.half.texture; }
    const w = this.a.width, h = this.a.height, w2 = this.c.width, h2 = this.c.height;
    this.pass(this.bright, this.a, { t: src }); this.pass(this.blur, this.b, { t: this.a.texture, d: [1 / w, 0] }); this.pass(this.blur, this.a, { t: this.b.texture, d: [0, 1 / h] });
    this.pass(this.blur, this.c, { t: this.a.texture, d: [2 / w2, 0] }); this.pass(this.blur, this.d, { t: this.c.texture, d: [0, 2 / h2] }); this.pass(this.blur, this.c, { t: this.d.texture, d: [1 / w2, 0] }); this.pass(this.blur, this.d, { t: this.c.texture, d: [0, 1 / h2] });
    this.pass(this.final, null, { t: src, b1: this.a.texture, b2: this.d.texture, e: L.exposure ?? 1, bl: L.bloom ?? 0.25, sat: L.sat ?? 1.1, con: L.contrast ?? 1.06, vig: L.vignette ?? 0.28, blk: L.black ?? 0, tint: L.tint ?? [1, 1, 1], seed: (seed % 97) * 0.37 });
  }
}
