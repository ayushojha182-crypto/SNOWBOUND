import * as THREE from "three";
import { U, M, disposeTree, glowMat } from "./gfx";

export interface LightPreset {
  sky: number;
  hemiS: number;
  hemiG: number;
  hemiI: number;
  dirC: number;
  dirI: number;
  dir: [number, number, number];
  win: number; // 0 day .. 1 night (window / street light glow)
  fog: number;
  warmI: number;
  warmC: number;
}
export const LIGHTS: Record<string, LightPreset> = {
  day: { sky: 0xcfe6f7, hemiS: 0xe6f2ff, hemiG: 0xb4c4d6, hemiI: 1.05, dirC: 0xfff0d8, dirI: 1.15, dir: [6, 10, 7], win: 0.0, fog: 0.006, warmI: 0, warmC: 0xffc070 },
  overcast: { sky: 0xb7c5d6, hemiS: 0xd2deea, hemiG: 0x93a1b3, hemiI: 1.1, dirC: 0xe4eaf2, dirI: 0.55, dir: [5, 10, 6], win: 0.25, fog: 0.012, warmI: 0, warmC: 0xffc070 },
  storm: { sky: 0x7d93b0, hemiS: 0xa4b9d8, hemiG: 0x56667f, hemiI: 1.0, dirC: 0xb3c8ff, dirI: 0.5, dir: [-4, 9, 5], win: 0.55, fog: 0.02, warmI: 0, warmC: 0xffc070 },
  dusk: { sky: 0x8e86ad, hemiS: 0xd0b6d8, hemiG: 0x5a5878, hemiI: 0.9, dirC: 0xffa56a, dirI: 0.85, dir: [-8, 4, 6], win: 0.85, fog: 0.014, warmI: 0, warmC: 0xffa050 },
  night: { sky: 0x101c38, hemiS: 0x5870b0, hemiG: 0x1d2640, hemiI: 0.85, dirC: 0x7c98dc, dirI: 0.45, dir: [-5, 9, 5], win: 1.0, fog: 0.016, warmI: 0, warmC: 0xffb060 },
  dark: { sky: 0x070c1b, hemiS: 0x31457a, hemiG: 0x10162a, hemiI: 0.55, dirC: 0x6580c0, dirI: 0.3, dir: [-5, 9, 5], win: 0.8, fog: 0.016, warmI: 0, warmC: 0xffc070 },
  warmRoom: { sky: 0xb9c8da, hemiS: 0xfff0dc, hemiG: 0xb59d88, hemiI: 1.15, dirC: 0xffe2b8, dirI: 0.7, dir: [3, 9, 8], win: 0.3, fog: 0.004, warmI: 0, warmC: 0xffc070 },
  nightRoom: { sky: 0x121d3a, hemiS: 0xf0c890, hemiG: 0x4a3a40, hemiI: 0.85, dirC: 0x9db4ff, dirI: 0.3, dir: [-3, 9, 6], win: 1.0, fog: 0.004, warmI: 18, warmC: 0xffb25a },
  lantern: { sky: 0x070c1b, hemiS: 0x3a4f8a, hemiG: 0x141b30, hemiI: 0.6, dirC: 0x6580c0, dirI: 0.3, dir: [-5, 9, 5], win: 0.9, fog: 0.016, warmI: 12, warmC: 0xffd890 },
  sunrise: { sky: 0xf6d2b0, hemiS: 0xfff0dc, hemiG: 0xbac8e0, hemiI: 1.1, dirC: 0xffc27a, dirI: 1.35, dir: [-9, 5, 6], win: 0.35, fog: 0.007, warmI: 0, warmC: 0xffc070 },
};

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t;
export const lin = (t: number) => t;

interface Task {
  t: number;
  dur: number;
  fn: (k: number) => void;
  ease: (t: number) => number;
  res: () => void;
}

const LAYERS = [
  { n: 2400, size: 0.05, fall: 1.4, box: [34, 20, 34], op: 0.9, maxPx: 6 },
  { n: 1300, size: 0.095, fall: 1.8, box: [22, 14, 22], op: 0.85, maxPx: 12 },
  { n: 380, size: 0.19, fall: 2.2, box: [12, 9, 12], op: 0.6, maxPx: 26 },
];

const snowVert = /* glsl */ `
attribute vec4 aRand;
uniform vec3 uOff; uniform vec3 uBox; uniform vec3 uCen;
uniform float uSize; uniform float uScale; uniform float uTime; uniform float uMax;
varying float vA;
void main(){
  vec3 base = aRand.xyz * uBox + uOff * (0.75 + 0.5*aRand.w);
  base.x += sin(uTime*1.3 + aRand.w*40.0)*0.28;
  base.z += cos(uTime*1.1 + aRand.x*30.0)*0.28;
  vec3 loc = mod(base - uCen, uBox) - uBox*0.5;
  vec3 p = loc + uCen;
  vec4 mv = modelViewMatrix * vec4(p,1.0);
  gl_Position = projectionMatrix * mv;
  float d = max(-mv.z, 0.4);
  gl_PointSize = min(uSize * uScale * (0.65+0.7*aRand.w) / d, uMax);
  vec3 f = abs(loc)/(uBox*0.5);
  vA = (1.0 - smoothstep(0.75,1.0,f.x)) * (1.0 - smoothstep(0.75,1.0,f.y)) * (1.0 - smoothstep(0.75,1.0,f.z)) * smoothstep(0.3, 1.2, d);
}`;
const snowFrag = /* glsl */ `
uniform vec3 uColor; uniform float uOp; varying float vA;
void main(){
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, r);
  if (a*vA < 0.01) discard;
  gl_FragColor = vec4(uColor, a*vA*uOp);
}`;

export class Engine {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1.6, 0.1, 220);
  hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  sun = new THREE.DirectionalLight(0xffffff, 1);
  warm = new THREE.PointLight(0xffc070, 0, 22, 1.6);
  stage = new THREE.Group();
  time = 0;
  simScale = 1;
  gen = 0;
  private tasks: Task[] = [];
  private tickers: ((dt: number, t: number) => void)[] = [];
  private raf = 0;
  private last = 0;
  private host!: HTMLElement;
  private ro?: ResizeObserver;
  private pr = 1;
  private prMax = 1;
  private acc = 0;
  private frames = 0;
  quality = 1;

  // camera director
  cpos = new THREE.Vector3(0, 6, 12);
  clook = new THREE.Vector3(0, 1, 0);
  cfov = 42;
  ck = 2.4;
  drift = 0;
  private curLook = new THREE.Vector3(0, 1, 0);
  private curFov = 42;
  vshift = 0;
  private curShift = 0;
  shake = 0;

  // lighting + weather
  private lcur: LightPreset = { ...LIGHTS.day };
  private ltgt: LightPreset = { ...LIGHTS.day };
  private tmpA = new THREE.Color();
  private tmpB = new THREE.Color();
  wx = { fall: 0, fallT: 0, wind: 0.3, windT: 0.3, fog: 0, fogK: 1, snow: 0, snowStart: 0, snowCap: 0.2, ang: 0.6, gustAmp: 0, gustT0: -99, gustDur: 3, nextGust: 6 };
  private layers: { pts: THREE.Points; u: Record<string, { value: unknown }>; off: THREE.Vector3; cfg: (typeof LAYERS)[number] }[] = [];
  snowAnchor: THREE.Vector3 | null = null;
  private anchorBox = 1;

  // tracks
  private prints!: THREE.InstancedMesh;
  private tracks!: THREE.InstancedMesh;
  private pi = 0;
  private ti = 0;
  onFrame?: (dt: number) => void;
  onSay?: (s: { who: string; text: string; color: string } | null) => void;
  sfx?: (name: string) => void;

  constructor(host: HTMLElement) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", alpha: false });
    this.prMax = Math.min(window.devicePixelRatio || 1, 1.5);
    this.pr = this.prMax;
    this.renderer.setPixelRatio(this.pr);
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
    this.scene.background = new THREE.Color(0xcfe6f7);
    this.scene.fog = new THREE.FogExp2(0xcfe6f7, 0.01);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.warm, this.stage);
    this.buildSnow();
    this.buildPrints();
    this.setLight("day", true);
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.camera.position.copy(this.cpos);
  }

  // ---------------- timeline helpers ----------------
  anim(dur: number, fn: (k: number) => void, e: (t: number) => number = ease): Promise<void> {
    return new Promise((res) => {
      this.tasks.push({ t: 0, dur: Math.max(0.0001, dur), fn, ease: e, res });
    });
  }
  wait(s: number) {
    return this.anim(s, () => {}, lin);
  }
  tick(fn: (dt: number, t: number) => void) {
    this.tickers.push(fn);
  }
  /** Tween a numeric property of an object. */
  tween<T extends object>(o: T, to: Partial<Record<keyof T, number>>, dur: number, e = ease) {
    const from: Record<string, number> = {};
    for (const k in to) from[k] = (o as Record<string, number>)[k];
    return this.anim(dur, (k) => {
      for (const p in to) (o as Record<string, number>)[p] = from[p] + ((to as Record<string, number>)[p] - from[p]) * k;
    }, e);
  }
  moveTo(o: THREE.Object3D, x: number, y: number, z: number, dur: number, e = ease) {
    const a = o.position.clone();
    return this.anim(dur, (k) => o.position.set(a.x + (x - a.x) * k, a.y + (y - a.y) * k, a.z + (z - a.z) * k), e);
  }
  reset() {
    this.gen++;
    this.tasks = [];
    this.tickers = [];
    disposeTree(this.stage);
    this.stage.clear();
    this.prints.count = 0;
    this.tracks.count = 0;
    this.pi = this.ti = 0;
    this.snowAnchor = null;
    this.simScale = 1;
    this.shake = 0;
    this.vshift = 0;
  }

  // ---------------- camera ----------------
  shot(pos: [number, number, number], look: [number, number, number], o: { fov?: number; cut?: boolean; k?: number; drift?: number } = {}) {
    this.cpos.set(...pos);
    this.clook.set(...look);
    this.cfov = o.fov ?? 42;
    this.ck = o.k ?? 2.4;
    this.drift = o.drift ?? 0.25;
    if (o.cut) {
      this.camera.position.copy(this.cpos);
      this.curLook.copy(this.clook);
      this.curFov = this.cfov;
    }
  }

  // ---------------- light + weather ----------------
  setLight(name: keyof typeof LIGHTS | string, instant = false) {
    this.ltgt = { ...LIGHTS[name] };
    if (instant) this.lcur = { ...this.ltgt };
  }
  setWeather(o: { fall?: number; wind?: number; snow?: [number, number]; fogK?: number }, instant = false) {
    const w = this.wx;
    if (o.fall !== undefined) {
      w.fallT = o.fall;
      if (instant) w.fall = o.fall;
    }
    if (o.wind !== undefined) {
      w.windT = o.wind;
      if (instant) w.wind = o.wind;
    }
    if (o.fogK !== undefined) w.fogK = o.fogK;
    if (o.snow) {
      w.snowStart = o.snow[0];
      w.snowCap = o.snow[1];
      w.snow = Math.max(w.snow, o.snow[0]);
    }
  }
  /** Snow falling only in a box (used to place snow outside a window). */
  setSnowAnchor(p: THREE.Vector3 | null, scale = 0.5) {
    this.snowAnchor = p;
    this.anchorBox = scale;
  }

  private buildSnow() {
    LAYERS.forEach((cfg, li) => {
      const g = new THREE.BufferGeometry();
      const pos = new Float32Array(cfg.n * 3);
      const r = new Float32Array(cfg.n * 4);
      for (let i = 0; i < cfg.n; i++) {
        r[i * 4] = Math.random();
        r[i * 4 + 1] = Math.random();
        r[i * 4 + 2] = Math.random();
        r[i * 4 + 3] = Math.random();
      }
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("aRand", new THREE.BufferAttribute(r, 4));
      const u = {
        uOff: { value: new THREE.Vector3() },
        uBox: { value: new THREE.Vector3(...(cfg.box as [number, number, number])) },
        uCen: { value: new THREE.Vector3() },
        uSize: { value: cfg.size },
        uScale: { value: 800 },
        uTime: U.uTime,
        uMax: { value: cfg.maxPx },
        uColor: { value: new THREE.Color(0xf4f9ff) },
        uOp: { value: cfg.op },
      };
      const mat = new THREE.ShaderMaterial({ vertexShader: snowVert, fragmentShader: snowFrag, uniforms: u, transparent: true, depthWrite: false });
      const pts = new THREE.Points(g, mat);
      pts.frustumCulled = false;
      pts.renderOrder = 10 + li;
      g.setDrawRange(0, 0);
      this.scene.add(pts);
      this.layers.push({ pts, u, off: u.uOff.value as THREE.Vector3, cfg });
    });
  }

  private buildPrints() {
    const mk = (w: number, d: number, n: number, col: number) => {
      const g = new THREE.PlaneGeometry(w, d);
      g.rotateX(-Math.PI / 2);
      const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: col, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), n);
      m.count = 0;
      m.frustumCulled = false;
      this.scene.add(m);
      return m;
    };
    this.prints = mk(0.17, 0.34, 160, 0x9fb4d0);
    this.tracks = mk(0.28, 0.8, 220, 0x8ea3bf);
  }
  private _mm = new THREE.Matrix4();
  private _qq = new THREE.Quaternion();
  addPrint(x: number, z: number, yaw: number) {
    this._mm.compose(new THREE.Vector3(x, 0.07, z), this._qq.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw), new THREE.Vector3(1, 1, 1));
    this.prints.setMatrixAt(this.pi, this._mm);
    this.pi = (this.pi + 1) % 160;
    this.prints.count = Math.min(160, this.prints.count + 1);
    this.prints.instanceMatrix.needsUpdate = true;
  }
  addTrack(x: number, z: number, yaw: number) {
    this._mm.compose(new THREE.Vector3(x, 0.055, z), this._qq.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw), new THREE.Vector3(1, 1, 1));
    this.tracks.setMatrixAt(this.ti, this._mm);
    this.ti = (this.ti + 1) % 220;
    this.tracks.count = Math.min(220, this.tracks.count + 1);
    this.tracks.instanceMatrix.needsUpdate = true;
  }

  // ---------------- main loop ----------------
  start() {
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min((now - this.last) / 1000, 0.1);
      this.last = now;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  get running() {
    return this.raf !== 0;
  }
  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
  resize() {
    const w = Math.max(1, this.host.clientWidth),
      h = Math.max(1, this.host.clientHeight);
    this.renderer.setPixelRatio(this.pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private update(rawDt: number) {
    // adaptive resolution
    this.acc += rawDt;
    this.frames++;
    if (this.acc > 2) {
      const fps = this.frames / this.acc;
      if (fps < 30 && this.pr > 0.7) {
        this.pr = Math.max(0.7, this.pr - 0.2);
        this.quality = Math.max(0.55, this.quality - 0.15);
        this.resize();
      } else if (fps > 56 && this.pr < this.prMax) {
        this.pr = Math.min(this.prMax, this.pr + 0.1);
        this.resize();
      }
      this.acc = 0;
      this.frames = 0;
    }
    const dt = Math.min(rawDt, 0.05);
    U.uTime.value += dt;
    // simulation (timeline, characters). Fast-forward uses sub-steps.
    const steps = Math.max(1, Math.ceil(this.simScale));
    const sdt = (dt * this.simScale) / steps;
    for (let s = 0; s < steps; s++) {
      this.time += sdt;
      this.stepTasks(sdt);
      for (let i = 0; i < this.tickers.length; i++) this.tickers[i](sdt, this.time);
    }
    this.updateWeather(dt);
    this.updateLight(dt);
    this.updateCamera(dt);
    this.onFrame?.(dt);
  }

  private stepTasks(dt: number) {
    if (!this.tasks.length) return;
    const list = this.tasks;
    const done: Task[] = [];
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      t.t += dt;
      const k = Math.min(1, t.t / t.dur);
      t.fn(t.ease(k));
      if (k >= 1) done.push(t);
    }
    if (done.length) {
      this.tasks = this.tasks.filter((t) => !done.includes(t));
      done.forEach((t) => t.res());
    }
  }

  private updateWeather(dt: number) {
    const w = this.wx;
    const k = 1 - Math.exp(-dt * 0.7);
    w.fall += (w.fallT - w.fall) * k;
    w.wind += (w.windT - w.wind) * k;
    const t = U.uTime.value;
    // gusts
    if (t > w.nextGust && w.windT > 0.15) {
      w.gustT0 = t;
      w.gustDur = 2.5 + Math.random() * 2.5;
      w.gustAmp = 0.8 + Math.random() * 1.4;
      w.nextGust = t + 7 + Math.random() * 11;
    }
    const gp = (t - w.gustT0) / w.gustDur;
    const gust = gp > 0 && gp < 1 ? Math.sin(gp * Math.PI) * w.gustAmp : 0;
    const ang = 0.6 + Math.sin(t * 0.11) * 0.9 + Math.sin(t * 0.37 + 1) * 0.3;
    const ws = w.wind * (1 + gust);
    U.uWind.value.set(Math.cos(ang) * ws, Math.sin(ang) * ws);
    // accumulation
    if (w.fall > 0.08 && w.snow < w.snowCap) w.snow = Math.min(w.snowCap, w.snow + ((w.snowCap - w.snowStart + 0.04) / 40) * w.fall * dt * Math.max(1, this.simScale > 1 ? 1 : 1));
    U.uSnow.value = w.snow;
    this.shake += ((gust > 1 ? gust * 0.012 : 0) - this.shake) * 0.1;

    const cen = this.snowAnchor ?? this.clook;
    const scaleBase = (this.renderer.domElement.height * 0.5) / Math.tan((this.camera.fov * Math.PI) / 360);
    this.layers.forEach((l, i) => {
      const sp = ws * 3.2 * (1 + i * 0.1);
      l.off.x += Math.cos(ang) * sp * dt;
      l.off.z += Math.sin(ang) * sp * dt;
      l.off.y -= (l.cfg.fall * (0.8 + w.fall * 0.5) + gust * 0.3) * dt;
      const u = l.u;
      (u.uCen.value as THREE.Vector3).set(cen.x, cen.y + (this.snowAnchor ? 0 : 2.5), cen.z);
      u.uScale.value = scaleBase;
      const bs = this.snowAnchor ? this.anchorBox : 1;
      (u.uBox.value as THREE.Vector3).set(l.cfg.box[0] * bs, l.cfg.box[1] * (this.snowAnchor ? 0.8 : 1), l.cfg.box[2] * bs);
      const dens = Math.min(1, w.fall * (i === 2 ? 0.9 : 1)) * this.quality;
      l.pts.geometry.setDrawRange(0, Math.floor(l.cfg.n * dens * (this.snowAnchor ? 0.7 : 1)));
      const lc = this.lcur;
      (u.uColor.value as THREE.Color).setHex(lc.win > 0.7 ? 0xcfe0ff : 0xf6faff);
      u.uOp.value = l.cfg.op * (lc.win > 0.7 ? 0.85 : 1);
      l.pts.visible = w.fall > 0.02;
    });
    const fog = this.scene.fog as THREE.FogExp2;
    fog.density = (this.lcur.fog + w.fall * 0.016 * w.fogK + gust * 0.002) * (this.snowAnchor ? 0.5 : 1);
    const show = w.snow > 0.2;
    this.prints.visible = this.tracks.visible = show;
  }

  private updateLight(dt: number) {
    const a = this.lcur,
      b = this.ltgt;
    const k = 1 - Math.exp(-dt * 1.8);
    const lc = (x: number, y: number) => this.tmpA.setHex(x).lerp(this.tmpB.setHex(y), k).getHex();
    a.sky = lc(a.sky, b.sky);
    a.hemiS = lc(a.hemiS, b.hemiS);
    a.hemiG = lc(a.hemiG, b.hemiG);
    a.dirC = lc(a.dirC, b.dirC);
    a.warmC = b.warmC;
    for (const key of ["hemiI", "dirI", "win", "fog", "warmI"] as const) a[key] += (b[key] - a[key]) * k;
    for (let i = 0; i < 3; i++) a.dir[i] += (b.dir[i] - a.dir[i]) * k;
    (this.scene.background as THREE.Color).setHex(a.sky);
    (this.scene.fog as THREE.FogExp2).color.setHex(a.sky);
    this.hemi.color.setHex(a.hemiS);
    this.hemi.groundColor.setHex(a.hemiG);
    this.hemi.intensity = a.hemiI * Math.PI;
    this.sun.color.setHex(a.dirC);
    this.sun.intensity = a.dirI * Math.PI;
    this.sun.position.set(a.dir[0] + this.clook.x, a.dir[1], a.dir[2] + this.clook.z);
    this.sun.target.position.copy(this.clook);
    this.warm.color.setHex(a.warmC);
    this.warm.intensity = a.warmI;
    const wb = 0.62 + a.win * 0.38;
    M.win.color.setRGB(wb, wb, wb);
    glowMat().opacity = 0.08 + a.win * 0.75;
  }

  private updateCamera(dt: number) {
    const k = 1 - Math.exp(-dt * this.ck);
    const t = U.uTime.value;
    const d = this.drift;
    const tx = this.cpos.x + Math.sin(t * 0.21) * d + (Math.random() - 0.5) * this.shake;
    const ty = this.cpos.y + Math.sin(t * 0.17 + 1) * d * 0.4 + (Math.random() - 0.5) * this.shake;
    const tz = this.cpos.z + Math.cos(t * 0.19) * d;
    const c = this.camera;
    c.position.x += (tx - c.position.x) * k;
    c.position.y += (ty - c.position.y) * k;
    c.position.z += (tz - c.position.z) * k;
    this.curLook.lerp(this.clook, k);
    c.lookAt(this.curLook);
    // fov compensation for narrow screens
    const aspect = c.aspect;
    this.curFov += (this.cfov - this.curFov) * k;
    const comp = aspect < 1.7 ? Math.pow(1.7 / aspect, 0.85) : 1;
    const f = (2 * Math.atan(Math.tan((this.curFov * Math.PI) / 360) * comp) * 180) / Math.PI;
    this.curShift += (this.vshift - this.curShift) * (1 - Math.exp(-dt * 3));
    if (Math.abs(f - c.fov) > 0.01 || Math.abs(this.curShift) > 0.0005 || c.view) {
      c.fov = f;
      const W = this.renderer.domElement.width,
        H = this.renderer.domElement.height;
      if (Math.abs(this.curShift) > 0.0005) c.setViewOffset(W, H, 0, Math.round(this.curShift * H), W, H);
      else c.clearViewOffset();
      c.updateProjectionMatrix();
    }
  }
}
