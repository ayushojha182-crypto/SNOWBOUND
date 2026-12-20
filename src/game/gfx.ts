import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Global uniforms shared by every snow-aware material (one value drives the whole world). */
export const U = {
  uSnow: { value: 0 },
  uTime: { value: 0 },
  uWind: { value: new THREE.Vector2(0.3, 0.1) },
};

const NOISE = /* glsl */ `
float shash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float snz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(shash(i),shash(i+vec2(1,0)),f.x),mix(shash(i+vec2(0,1)),shash(i+vec2(1,1)),f.x),f.y);}
`;

interface SnowOpts {
  bias?: number;
  gain?: number;
  s0?: number;
  s1?: number;
  sway?: boolean;
}

/** Adds procedural, noise-masked snow coverage (top facing surfaces) and optional wind sway. */
export function snowify<T extends THREE.Material>(mat: T, o: SnowOpts = {}): T {
  const bias = o.bias ?? 0,
    gain = o.gain ?? 1.15,
    s0 = o.s0 ?? 0.3,
    s1 = o.s1 ?? 0.65;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSnow = U.uSnow;
    sh.uniforms.uTime = U.uTime;
    sh.uniforms.uWind = U.uWind;
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime; uniform vec2 uWind;
        varying vec3 vSnowN; varying vec3 vSnowP;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        ${
          o.sway
            ? `vec3 ip = modelMatrix[3].xyz;
        #ifdef USE_INSTANCING
          ip += instanceMatrix[3].xyz;
        #endif
        float hh = max(transformed.y, 0.0);
        float lean = hh*hh*0.0085;
        transformed.xz += uWind * lean * (1.0 + 0.25*sin(uTime*2.1 + ip.x*0.7 + ip.z*0.5));
        transformed.x += sin(uTime*1.7 + ip.x*0.9 + ip.z*0.3 + hh*0.8) * 0.012 * hh * hh * (0.4 + length(uWind));
        transformed.z += cos(uTime*1.4 + ip.z*0.8 + hh*0.6) * 0.010 * hh * hh * (0.4 + length(uWind));`
            : ""
        }`
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 sW = vec4(transformed,1.0);
        vec3 sN = objectNormal;
        #ifdef USE_INSTANCING
          sW = instanceMatrix * sW; sN = mat3(instanceMatrix) * sN;
        #endif
        vSnowP = (modelMatrix * sW).xyz;
        vSnowN = mat3(modelMatrix) * sN;`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uSnow; varying vec3 vSnowN; varying vec3 vSnowP;
        ${NOISE}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          float sUp = normalize(vSnowN).y;
          float nz = snz(vSnowP.xz*1.3 + vSnowP.y*0.7)*0.65 + snz(vSnowP.xz*4.7 + 3.1)*0.35;
          float amt = uSnow*${gain.toFixed(3)} - ${bias.toFixed(3)};
          float cov = smoothstep(${s0.toFixed(3)}, ${s1.toFixed(3)}, sUp) * smoothstep(nz*0.7, nz*0.7+0.22, amt);
          vec3 sc = mix(vec3(0.90,0.95,1.0), vec3(1.0), snz(vSnowP.xz*9.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, sc, cov);
        }`
      );
  };
  mat.customProgramCacheKey = () => `snow${bias}_${gain}_${s0}_${s1}_${o.sway ? 1 : 0}`;
  return mat;
}

function capMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0xf4f9ff });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnow = U.uSnow;
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uSnow; attribute vec3 aBase; attribute vec3 aUp;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 cw = (modelMatrix*vec4(aBase,1.0)).xyz;
        #ifdef USE_INSTANCING
          cw += instanceMatrix[3].xyz;
        #endif
        float chh = fract(sin(dot(cw.xz + cw.y*0.37, vec2(12.9898,78.233)))*43758.5453);
        float cs = smoothstep(chh*0.5+0.03, chh*0.5+0.55, uSnow);
        float hgt = dot(transformed - aBase, aUp);
        transformed -= aUp * (hgt*(1.0-cs) + 0.05*(1.0-cs));`
      );
  };
  m.customProgramCacheKey = () => "snowcap";
  return m;
}

export const M = {
  vc: snowify(new THREE.MeshLambertMaterial({ vertexColors: true }), { gain: 1.1, bias: 0.05 }),
  ground: snowify(new THREE.MeshLambertMaterial({ vertexColors: true }), { gain: 1.25, bias: 0.0, s0: 0.5, s1: 0.9 }),
  road: snowify(new THREE.MeshLambertMaterial({ vertexColors: true }), { gain: 1.1, bias: 0.24, s0: 0.5, s1: 0.9 }),
  tree: snowify(new THREE.MeshLambertMaterial({ vertexColors: true }), { gain: 1.2, bias: 0.12, s0: 0.2, s1: 0.5, sway: true }),
  cap: capMaterial(),
  win: new THREE.MeshBasicMaterial({ vertexColors: true }),
  char: new THREE.MeshLambertMaterial({ vertexColors: true }),
};

const solidCache = new Map<string, THREE.MeshLambertMaterial>();
export function solid(color: number, o: Partial<THREE.MeshLambertMaterialParameters> = {}) {
  const k = color + JSON.stringify(o);
  let m = solidCache.get(k);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, ...o });
    solidCache.set(k, m);
  }
  return m;
}
const basicCache = new Map<string, THREE.MeshBasicMaterial>();
export function basic(color: number, o: Partial<THREE.MeshBasicMaterialParameters> = {}) {
  const k = color + JSON.stringify(o);
  let m = basicCache.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, ...o });
    basicCache.set(k, m);
  }
  return m;
}

// ---------- unit geometry cache ----------
const unit = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
  sph: new THREE.SphereGeometry(0.5, 14, 10),
  cone: new THREE.ConeGeometry(0.5, 1, 12),
  dome: new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
};
Object.values(unit).forEach((g) => (g.userData.shared = true));
export const UG = unit;
const rboxCache = new Map<string, THREE.BufferGeometry>();
const capsuleCache = new Map<string, THREE.BufferGeometry>();
const prismCache = new Map<string, THREE.BufferGeometry>();

function prismGeo(w: number, d: number, rise: number) {
  const k = `${w}_${d}_${rise}`;
  let g = prismCache.get(k);
  if (!g) {
    const s = new THREE.Shape();
    s.moveTo(-d / 2, 0);
    s.lineTo(d / 2, 0);
    s.lineTo(0, rise);
    s.lineTo(-d / 2, 0);
    g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    g.translate(-w / 2, 0, 0);
    prismCache.set(k, g);
  }
  return g;
}

export type V3 = [number, number, number];
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3();

/** Collects shapes into three merged geometries: colored solids, glowing windows and snow caps. */
export class Mesher {
  p: THREE.BufferGeometry[] = [];
  c: THREE.BufferGeometry[] = [];
  w: THREE.BufferGeometry[] = [];
  T = new THREE.Matrix4();
  private stack: THREE.Matrix4[] = [];

  /** Push a transform (applies to everything added until pop()). */
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    this.stack.push(this.T.clone());
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(s, s, s));
    this.T.multiply(_m);
    return this;
  }
  pop() {
    this.T = this.stack.pop()!;
    return this;
  }
  private local(pos: V3, rot: V3, scl: V3) {
    _m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s.set(...scl));
    return new THREE.Matrix4().multiplyMatrices(this.T, _m);
  }
  private add(list: THREE.BufferGeometry[], g: THREE.BufferGeometry, col: number, pos: V3, rot: V3, scl: V3) {
    const geo = g.index ? g.toNonIndexed() : g.clone();
    geo.deleteAttribute("uv");
    geo.applyMatrix4(this.local(pos, rot, scl));
    const c = new THREE.Color(col);
    const n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    list.push(geo);
    return this;
  }
  box(s: V3, col: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    return this.add(this.p, unit.box, col, p, r, s);
  }
  /** s = [diameterX, height, diameterZ] */
  cyl(s: V3, col: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    return this.add(this.p, unit.cyl, col, p, r, s);
  }
  sph(s: V3, col: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    return this.add(this.p, unit.sph, col, p, r, s);
  }
  cone(s: V3, col: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    return this.add(this.p, unit.cone, col, p, r, s);
  }
  rbox(s: V3, col: number, p: V3 = [0, 0, 0], rad = 0.08, r: V3 = [0, 0, 0]) {
    const k = `${s.join("_")}_${rad}`;
    let g = rboxCache.get(k);
    if (!g) {
      g = new RoundedBoxGeometry(s[0], s[1], s[2], 2, Math.min(rad, Math.min(...s) / 2 - 0.001));
      rboxCache.set(k, g);
    }
    return this.add(this.p, g, col, p, r, [1, 1, 1]);
  }
  capsule(radius: number, length: number, col: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], scl: V3 = [1, 1, 1]) {
    const k = `${radius}_${length}`;
    let g = capsuleCache.get(k);
    if (!g) {
      g = new THREE.CapsuleGeometry(radius, length, 4, 10);
      capsuleCache.set(k, g);
    }
    return this.add(this.p, g, col, p, r, scl);
  }
  prism(w: number, d: number, rise: number, col: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    return this.add(this.p, prismGeo(w, d, rise), col, p, r, [1, 1, 1]);
  }
  geo(g: THREE.BufferGeometry, col: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    return this.add(this.p, g, col, p, r, s);
  }
  /** Glowing window pane (unlit material). */
  win(s: V3, col: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    return this.add(this.w, unit.box, col, p, r, s);
  }
  /** Snow cap: base is the bottom centre, grows from the surface as snow accumulates. */
  cap(kind: "box" | "dome" | "cone", s: V3, p: V3, r: V3 = [0, 0, 0]) {
    const base = kind === "box" ? unit.box : kind === "dome" ? unit.dome : unit.cone;
    const geo = base.toNonIndexed();
    geo.deleteAttribute("uv");
    if (kind !== "dome") geo.translate(0, 0.5, 0);
    geo.applyMatrix4(this.local(p, r, s));
    const n = geo.attributes.position.count;
    const b = new THREE.Vector3(0, 0, 0).applyMatrix4(this.local(p, r, [1, 1, 1]));
    const up = new THREE.Vector3(0, 1, 0).transformDirection(this.local([0, 0, 0], r, [1, 1, 1]));
    const bs = new Float32Array(n * 3),
      us = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      bs.set([b.x, b.y, b.z], i * 3);
      us.set([up.x, up.y, up.z], i * 3);
    }
    geo.setAttribute("aBase", new THREE.BufferAttribute(bs, 3));
    geo.setAttribute("aUp", new THREE.BufferAttribute(us, 3));
    this.c.push(geo);
    return this;
  }
  build(mat: THREE.Material = M.vc): THREE.Group {
    const g = new THREE.Group();
    const mk = (list: THREE.BufferGeometry[], m: THREE.Material) => {
      if (!list.length) return;
      const geo = mergeGeometries(list, false)!;
      geo.computeBoundingSphere();
      g.add(new THREE.Mesh(geo, m));
      list.forEach((x) => x.dispose());
    };
    mk(this.p, mat);
    mk(this.w, M.win);
    mk(this.c, M.cap);
    return g;
  }
}

/** Dispose per-stage geometry (shared unit geometries are flagged and kept). */
export function disposeTree(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    const mat = m.material as THREE.Material | undefined;
    if (mat && (mat as THREE.Material).userData.own) {
      const mm = mat as THREE.MeshBasicMaterial;
      mm.map?.dispose();
      mm.dispose();
    }
  });
}

// ---------- small shared textures ----------
let blobTex: THREE.CanvasTexture | null = null;
const blobGeo = new THREE.PlaneGeometry(1, 1);
blobGeo.userData.shared = true;
export function blobShadow(r: number, opacity = 0.35) {
  if (!blobTex) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(20,30,60,0.9)");
    g.addColorStop(1, "rgba(20,30,60,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.material.userData.own = true;
  m.rotation.x = -Math.PI / 2;
  m.scale.set(r * 2, r * 2, 1);
  m.position.y = 0.03;
  m.renderOrder = 1;
  return m;
}

let glowTex: THREE.CanvasTexture | null = null;
let glowMaterial: THREE.SpriteMaterial | null = null;
export const glowMat = () => {
  if (!glowMaterial) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,230,160,1)");
    g.addColorStop(0.3, "rgba(255,190,90,0.45)");
    g.addColorStop(1, "rgba(255,160,60,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    glowTex = new THREE.CanvasTexture(c);
    glowMaterial = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 });
  }
  return glowMaterial;
};
export function glow(size: number) {
  const s = new THREE.Sprite(glowMat());
  s.scale.set(size, size, 1);
  s.userData.glow = true;
  return s;
}

/** Canvas text sign plane. */
export function sign(text: string[] | string, w: number, h: number, bg = "#ffffff", fg = "#223", extra?: (c: CanvasRenderingContext2D, W: number, H: number) => void) {
  const lines = Array.isArray(text) ? text : [text];
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const x = c.getContext("2d")!;
  x.fillStyle = bg;
  x.fillRect(0, 0, c.width, c.height);
  extra?.(x, c.width, c.height);
  x.fillStyle = fg;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const fs = Math.min(c.height / (lines.length + 0.5), 84);
  x.font = `bold ${fs}px "Trebuchet MS", Arial, sans-serif`;
  lines.forEach((l, i) => x.fillText(l, c.width / 2, (c.height * (i + 1)) / (lines.length + 1), c.width * 0.92));
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  m.material.userData.own = true;
  return m;
}

export function rnd(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
