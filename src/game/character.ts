import * as THREE from "three";
import { Mesher, M, UG, blobShadow, solid, basic } from "./gfx";
import type { Engine } from "./engine";

export interface CharOpts {
  name: string;
  color?: string; // subtitle colour
  skin: number;
  hair: number;
  hairStyle: "short" | "long" | "bun" | "pony" | "bald" | "curly";
  coat: number;
  pants: number;
  boots?: number;
  glove?: number;
  hat?: { type: "beanie" | "cap"; color: number; pom?: number } | null;
  scarf?: number | null;
  scale?: number;
  elder?: boolean;
  glasses?: boolean;
  beard?: number | null;
  vest?: number | null;
}

type Pose = Record<string, number[]>;
const KEYS = ["hips", "spine", "chest", "neck", "head", "shL", "elL", "wrL", "shR", "elR", "wrR", "thL", "knL", "anL", "thR", "knR", "anR", "root", "off"];
const newPose = (): Pose => {
  const p: Pose = {};
  KEYS.forEach((k) => (p[k] = [0, 0, 0]));
  return p;
};
const mix = (P: Pose, k: string, v: number[], w: number) => {
  const a = P[k];
  for (let i = 0; i < v.length; i++) a[i] += (v[i] - a[i]) * w;
};
/** side 'L'|'R': fwd = raise forward, out = away from the body, bend = elbow flexion. */
const arm = (P: Pose, s: "L" | "R", fwd: number, out: number, bend: number, w: number) => {
  mix(P, "sh" + s, [-fwd, 0, (s === "L" ? 1 : -1) * out], w);
  mix(P, "el" + s, [-bend, 0, 0], w);
};

const L1 = 0.38,
  L2 = 0.37;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

interface Emo {
  br: number;
  tilt: number;
  asym: number;
  curve: number;
  open: number;
  eye: number;
  w: number;
}
const EMO: Record<string, Emo> = {
  neutral: { br: 0, tilt: 0, asym: 0, curve: 0.35, open: 0, eye: 1, w: 1 },
  happy: { br: 0.012, tilt: -0.08, asym: 0, curve: 1, open: 0.25, eye: 0.88, w: 1.15 },
  worried: { br: 0.015, tilt: 0.5, asym: 0, curve: -0.55, open: 0, eye: 1.08, w: 0.9 },
  surprised: { br: 0.04, tilt: 0, asym: 0, curve: 0, open: 0.85, eye: 1.3, w: 0.7 },
  sad: { br: 0, tilt: 0.6, asym: 0, curve: -0.85, open: 0, eye: 0.85, w: 0.9 },
  confused: { br: 0.012, tilt: 0.15, asym: 0.03, curve: -0.2, open: 0.12, eye: 1.05, w: 0.8 },
  relieved: { br: 0, tilt: 0.3, asym: 0, curve: 0.85, open: 0.05, eye: 0.6, w: 1.1 },
  serious: { br: -0.005, tilt: -0.25, asym: 0, curve: 0.0, open: 0, eye: 0.95, w: 1 },
  cold: { br: 0, tilt: 0.25, asym: 0, curve: -0.25, open: 0.1, eye: 0.55, w: 0.9 },
  dizzy: { br: 0.01, tilt: 0.35, asym: 0, curve: -0.3, open: 0.12, eye: 0.6, w: 0.9 },
};

type ActFn = (P: Pose, w: number, t: number, c: Character) => void;
const ACT: Record<string, ActFn> = {
  talk(P, w, t) {
    const a = Math.sin(t * 3.1),
      b = Math.sin(t * 2.3 + 1),
      c = Math.sin(t * 4.7);
    arm(P, "L", 0.45 + 0.2 * a, 0.2, 1.1 + 0.35 * b, w * 0.85);
    arm(P, "R", 0.5 + 0.2 * b, 0.22, 1.05 + 0.4 * a, w * 0.85);
    mix(P, "head", [0.02 + 0.05 * c, 0.1 * a, 0.03 * b], w);
    mix(P, "spine", [0, 0.06 * a, 0], w);
  },
  wave(P, w, t) {
    mix(P, "shR", [-0.2, 0, -2.45], w);
    mix(P, "elR", [-0.35, 0, 0.5 * Math.sin(t * 9)], w);
    mix(P, "head", [0, 0, 0.1], w);
    mix(P, "spine", [0, 0, 0.05], w);
  },
  point(P, w) {
    mix(P, "shR", [-1.5, 0, -0.12], w);
    mix(P, "elR", [-0.08, 0, 0], w);
    mix(P, "spine", [0.04, 0.12, 0], w);
    arm(P, "L", 0.15, 0.12, 0.4, w * 0.6);
  },
  shiver(P, w, t) {
    const tr = Math.sin(t * 41) * 0.035 + Math.sin(t * 27) * 0.02;
    arm(P, "L", 0.55, -0.55, 1.95, w);
    arm(P, "R", 0.5, -0.55, 1.95, w);
    mix(P, "shL", [-0.55 + tr, 0.4, -0.5], w);
    mix(P, "shR", [-0.5 - tr, -0.4, 0.5], w);
    mix(P, "spine", [0.16 + tr, tr, 0], w);
    mix(P, "head", [0.2, tr * 2, 0], w);
    mix(P, "hips", [0, tr, 0], w);
    mix(P, "thL", [-0.15, 0, 0.04], w);
    mix(P, "thR", [-0.15, 0, -0.04], w);
    mix(P, "knL", [0.3, 0, 0], w);
    mix(P, "knR", [0.3, 0, 0], w);
    mix(P, "anL", [-0.15, 0, 0], w);
    mix(P, "anR", [-0.15, 0, 0], w);
  },
  carry(P, w) {
    arm(P, "L", 0.62, -0.08, 1.12, w);
    arm(P, "R", 0.62, -0.08, 1.12, w);
    mix(P, "spine", [-0.07, 0, 0], w);
    mix(P, "head", [0.04, 0, 0], w);
  },
  give(P, w) {
    arm(P, "L", 0.95, 0.0, 0.5, w);
    arm(P, "R", 0.95, 0.0, 0.5, w);
    mix(P, "spine", [0.05, 0, 0], w);
  },
  read(P, w) {
    arm(P, "L", 0.85, -0.12, 1.55, w);
    arm(P, "R", 0.85, -0.12, 1.55, w);
    mix(P, "head", [0.38, 0, 0], w);
    mix(P, "neck", [0.1, 0, 0], w);
    mix(P, "spine", [0.05, 0, 0], w);
  },
  call(P, w) {
    mix(P, "shR", [-1.75, 0, -0.38], w);
    mix(P, "elR", [-1.75, 0, 0], w);
    mix(P, "head", [0, 0, 0.14], w);
    arm(P, "L", 0.3, 0.12, 1.2, w * 0.6);
  },
  surprise(P, w, t) {
    arm(P, "L", 0.55, 0.55, 0.95, w);
    arm(P, "R", 0.55, 0.55, 0.95, w);
    mix(P, "spine", [-0.14, 0, 0], w);
    mix(P, "head", [-0.1, 0, 0], w);
    P.off[1] += w * 0.02 * Math.sin(t * 20);
  },
  think(P, w) {
    mix(P, "shR", [-1.0, 0, -0.1], w);
    mix(P, "elR", [-2.15, 0, 0], w);
    arm(P, "L", 0.8, -0.3, 1.7, w);
    mix(P, "head", [0.06, 0.12, 0.1], w);
  },
  cheer(P, w, t) {
    const b = Math.sin(t * 8);
    mix(P, "shL", [-0.2, 0, 2.75 + b * 0.12], w);
    mix(P, "shR", [-0.2, 0, -2.75 - b * 0.12], w);
    mix(P, "elL", [-0.3, 0, 0], w);
    mix(P, "elR", [-0.3, 0, 0], w);
    mix(P, "head", [-0.12, 0, 0], w);
    P.off[1] += w * Math.abs(b) * 0.13;
  },
  reach(P, w) {
    mix(P, "shR", [-1.15, 0, -0.12], w);
    mix(P, "elR", [-0.35, 0, 0], w);
    mix(P, "spine", [0.12, 0, 0], w);
  },
  knock(P, w, t) {
    mix(P, "shR", [-1.2, 0, -0.1], w);
    mix(P, "elR", [-0.5 - 0.45 * Math.max(0, Math.sin(t * 12)), 0, 0], w);
    mix(P, "spine", [0.08, 0, 0], w);
  },
  ill(P, w, t) {
    mix(P, "spine", [0.34, 0, 0.05], w);
    mix(P, "head", [0.3, 0, 0.12], w);
    mix(P, "shR", [-0.55, 0, -0.1], w);
    mix(P, "elR", [-2.0, 0, 0], w);
    arm(P, "L", 0.3, 0.2, 0.9, w);
    P.off[0] += w * Math.sin(t * 1.5) * 0.004;
  },
  dizzy(P, w, t) {
    mix(P, "spine", [0.05, 0, Math.sin(t * 2.2) * 0.1], w);
    mix(P, "head", [0.1, 0, Math.sin(t * 2.2 + 1) * 0.16], w);
    mix(P, "shL", [-1.75, 0, 0.35], w);
    mix(P, "elL", [-1.7, 0, 0], w);
    arm(P, "R", 0.2, 0.4, 0.5, w);
    mix(P, "hips", [0, 0, Math.sin(t * 2.2) * 0.05], w);
  },
  lookAround(P, w, t) {
    mix(P, "head", [0.02, Math.sin(t * 1.3) * 0.85, 0], w);
    mix(P, "neck", [0, Math.sin(t * 1.3) * 0.25, 0], w);
    mix(P, "spine", [0, Math.sin(t * 1.3) * 0.12, 0], w);
  },
  fall(P, w) {
    mix(P, "shL", [-0.3, 0, 2.2], w);
    mix(P, "shR", [-0.3, 0, -2.2], w);
    mix(P, "head", [-0.3, 0, 0], w);
    mix(P, "root", [-1.45, 0, 0], w);
    P.off[1] += w * 0.22;
    mix(P, "thL", [-0.4, 0, 0.1], w);
    mix(P, "thR", [-0.1, 0, -0.1], w);
  },
  bow(P, w) {
    mix(P, "spine", [0.5, 0, 0], w);
    mix(P, "head", [0.2, 0, 0], w);
  },
  shovel(P, w, t) {
    const s = Math.sin(t * 2.4);
    arm(P, "L", 0.7, 0.0, 0.5 + 0.35 * s, w);
    arm(P, "R", 0.75, -0.05, 0.6 + 0.35 * s, w);
    mix(P, "spine", [0.3 + 0.2 * s, 0, 0], w);
    mix(P, "head", [-0.2, 0, 0], w);
    mix(P, "thL", [-0.2 - 0.1 * s, 0, 0.04], w);
    mix(P, "thR", [-0.2 - 0.1 * s, 0, -0.04], w);
    mix(P, "knL", [0.4 + 0.2 * s, 0, 0], w);
    mix(P, "knR", [0.4 + 0.2 * s, 0, 0], w);
    mix(P, "anL", [-0.2 - 0.1 * s, 0, 0], w);
    mix(P, "anR", [-0.2 - 0.1 * s, 0, 0], w);
  },
  hold(P, w) {
    // one arm holding a handheld item (flashlight / clipboard)
    arm(P, "R", 0.95, -0.02, 0.9, w);
    mix(P, "spine", [0.03, 0.05, 0], w);
  },
};
const ACT_ORDER = Object.keys(ACT);

const faceMat = {
  white: solid(0xffffff),
  black: solid(0x1c1c28),
  red: solid(0x7a2a30),
  pink: solid(0xff9c9c, { transparent: true, opacity: 0.55 }),
};

const bubbleCache = new Map<string, THREE.SpriteMaterial>();
function bubbleMat(txt: string) {
  let m = bubbleCache.get(txt);
  if (!m) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff";
    x.strokeStyle = "#2a3b5e";
    x.lineWidth = 6;
    x.beginPath();
    x.arc(64, 58, 46, 0, Math.PI * 2);
    x.moveTo(52, 98);
    x.lineTo(40, 124);
    x.lineTo(76, 100);
    x.fill();
    x.stroke();
    x.font = "bold 60px 'Segoe UI Emoji','Apple Color Emoji',sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#2a3b5e";
    x.fillText(txt, 64, 62);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    m = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true });
    bubbleCache.set(txt, m);
  }
  return m;
}

export class Character {
  root = new THREE.Group();
  J: Record<string, THREE.Group> = {};
  name: string;
  yaw = 0;
  speed = 0;
  prints = true;
  P: Pose = newPose();
  private tmp = newPose();
  private w: Record<string, number> = {};
  private wt: Record<string, number> = {};
  private timers: Record<string, number> = {};
  private emo: Emo = { ...EMO.neutral };
  private emoT: Emo = { ...EMO.neutral };
  private t = Math.random() * 10;
  private phase = 0;
  private goal: { x: number; z: number; speed: number; res: () => void } | null = null;
  private faceGoal: { yaw: number; res: () => void } | null = null;
  private ws = 0; // walk weight
  private wr = 0; // run weight
  private sit = 0;
  private sitT = 0;
  private sitY = 0.46;
  private talkT = 0;
  private blinkT = 2 + Math.random() * 3;
  private blink = 0;
  private lookTarget: THREE.Vector3 | THREE.Object3D | null = null;
  private lookW = 0;
  private gaze = new THREE.Vector2();
  private stepAcc = 0;
  private stepSide = 1;
  private bubbleSp: THREE.Sprite | null = null;
  private bubbleT = 0;
  private scl: number;
  carryAnchor = new THREE.Group();
  holdR = new THREE.Group();
  holdL = new THREE.Group();
  private eyes: THREE.Group[] = [];
  private pupils: THREE.Group[] = [];
  private brows: THREE.Mesh[] = [];
  private mouthArc!: THREE.Mesh;
  private mouthOpen!: THREE.Mesh;
  hipsBase = 0.82;
  carrying: THREE.Object3D | null = null;
  holdOffsetY = 0;

  constructor(public o: CharOpts, public E: Engine) {
    this.name = o.name;
    this.scl = o.scale ?? 1;
    this.root.scale.setScalar(this.scl);
    this.build();
    this.root.add(blobShadow(0.42, 0.4));
    E.tick((dt) => this.update(dt));
    this.update(0.001);
  }

  // ---------------------------------------------------------------- modelling
  private build() {
    const o = this.o;
    const J = this.J;
    const grp = (name: string, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      parent.add(g);
      J[name] = g;
      return g;
    };
    const mesh = (m: Mesher, parent: THREE.Object3D) => {
      const g = m.build(M.char);
      parent.add(g);
      return g;
    };
    const coat = o.coat,
      coatDark = new THREE.Color(coat).multiplyScalar(0.72).getHex(),
      boots = o.boots ?? 0x3b3347,
      glove = o.glove ?? coat,
      skinD = new THREE.Color(o.skin).multiplyScalar(0.88).getHex();
    const hips = grp("hips", this.root, 0, 0.82, 0);
    this.J.hips = hips;
    // pelvis
    mesh(new Mesher().sph([0.36, 0.28, 0.28], o.pants, [0, -0.02, 0]), hips);
    // spine + chest
    const spine = grp("spine", hips, 0, 0.04, 0);
    mesh(new Mesher().sph([0.45, 0.4, 0.34], coat, [0, 0.1, 0]).cyl([0.45, 0.05, 0.34], coatDark, [0, -0.07, 0]), spine);
    const chest = grp("chest", spine, 0, 0.2, 0);
    const cm = new Mesher()
      .sph([0.5, 0.46, 0.37], coat, [0, 0.11, 0])
      .sph([0.19, 0.19, 0.19], coat, [0.23, 0.25, 0])
      .sph([0.19, 0.19, 0.19], coat, [-0.23, 0.25, 0])
      .box([0.014, 0.42, 0.01], coatDark, [0, 0.1, 0.182]);
    if (o.vest) cm.sph([0.53, 0.38, 0.39], o.vest, [0, 0.1, 0]).box([0.54, 0.04, 0.4], 0xe9f0f5, [0, 0.0, 0]).box([0.54, 0.04, 0.4], 0xe9f0f5, [0, 0.2, 0]);
    if (o.scarf != null) cm.cyl([0.3, 0.1, 0.29], o.scarf, [0, 0.35, 0]).sph([0.1, 0.12, 0.08], o.scarf, [0.07, 0.25, 0.14]).box([0.09, 0.2, 0.04], o.scarf, [0.09, 0.15, 0.17], [0, 0, 0.1]);
    else cm.cyl([0.27, 0.08, 0.26], coatDark, [0, 0.35, 0]);
    mesh(cm, chest);
    // arms
    for (const s of [1, -1]) {
      const side = s === 1 ? "L" : "R";
      const sh = grp("sh" + side, chest, 0.26 * s, 0.26, 0);
      mesh(new Mesher().capsule(0.075, 0.12, coat, [0, -0.135, 0]), sh);
      const el = grp("el" + side, sh, 0, -0.27, 0);
      mesh(new Mesher().capsule(0.064, 0.11, coat, [0, -0.125, 0]).cyl([0.15, 0.04, 0.15], coatDark, [0, -0.225, 0]), el);
      const wr = grp("wr" + side, el, 0, -0.25, 0);
      mesh(new Mesher().sph([0.14, 0.14, 0.14], glove, [0, -0.045, 0]).sph([0.06, 0.07, 0.06], glove, [0.05 * s, -0.04, 0.045]), wr);
      const hold = side === "R" ? this.holdR : this.holdL;
      hold.position.set(0, -0.06, 0.02);
      wr.add(hold);
    }
    // legs
    for (const s of [1, -1]) {
      const side = s === 1 ? "L" : "R";
      const th = grp("th" + side, hips, 0.1 * s, 0, 0);
      mesh(new Mesher().capsule(0.088, 0.21, o.pants, [0, -0.19, 0]), th);
      const kn = grp("kn" + side, th, 0, -L1, 0);
      mesh(new Mesher().capsule(0.078, 0.2, o.pants, [0, -0.18, 0]).cyl([0.17, 0.17, 0.17], boots, [0, -0.28, 0]).cyl([0.19, 0.04, 0.19], new THREE.Color(boots).multiplyScalar(1.3).getHex(), [0, -0.2, 0]), kn);
      const an = grp("an" + side, kn, 0, -L2, 0);
      mesh(new Mesher().rbox([0.16, 0.12, 0.29], boots, [0, -0.015, 0.05], 0.05).rbox([0.165, 0.035, 0.3], 0xe8eef5, [0, -0.052, 0.05], 0.015), an);
    }
    // neck + head
    const neck = grp("neck", chest, 0, 0.36, 0);
    const head = grp("head", neck, 0, 0.05, 0);
    const hm = new Mesher().sph([0.52, 0.5, 0.5], o.skin, [0, 0.24, 0]).sph([0.07, 0.1, 0.05], o.skin, [0.255, 0.22, 0]).sph([0.07, 0.1, 0.05], o.skin, [-0.255, 0.22, 0]).sph([0.065, 0.055, 0.065], skinD, [0, 0.2, 0.254]);
    // hair
    const hc = o.hair;
    const st = o.hairStyle;
    if (st !== "bald") {
      hm.sph([0.55, 0.5, 0.53], hc, [0, 0.285, -0.025]);
      hm.sph([0.42, 0.13, 0.2], hc, [0, 0.415, 0.15]);
      hm.sph([0.1, 0.16, 0.08], hc, [0.235, 0.33, 0.07]).sph([0.1, 0.16, 0.08], hc, [-0.235, 0.33, 0.07]);
      if (st === "long") hm.capsule(0.12, 0.2, hc, [0, 0.0, -0.16], [0, 0, 0], [1.9, 1, 0.8]).sph([0.12, 0.3, 0.12], hc, [0.25, 0.1, -0.06]).sph([0.12, 0.3, 0.12], hc, [-0.25, 0.1, -0.06]);
      if (st === "bun") hm.sph([0.2, 0.2, 0.2], hc, [0, 0.55, -0.1]);
      if (st === "pony") hm.capsule(0.07, 0.2, hc, [0, 0.12, -0.3], [0.5, 0, 0]).sph([0.1, 0.1, 0.1], 0xff6f6f, [0, 0.33, -0.27]);
      if (st === "curly") for (let i = 0; i < 8; i++) hm.sph([0.16, 0.16, 0.16], hc, [Math.cos(i * 0.9) * 0.22, 0.4 + (i % 2) * 0.05, Math.sin(i * 0.9) * 0.2 - 0.04]);
    }
    if (o.hat) {
      const h = o.hat;
      if (h.type === "beanie") {
        hm.geo(UG.dome, h.color, [0, 0.31, -0.005], [0, 0, 0], [0.585, 0.5, 0.57]);
        hm.cyl([0.59, 0.075, 0.57], new THREE.Color(h.color).multiplyScalar(1.12).getHex(), [0, 0.335, 0]);
        if (h.pom != null) hm.sph([0.13, 0.13, 0.13], h.pom, [0, 0.57, -0.01]);
      } else {
        hm.geo(UG.dome, h.color, [0, 0.31, -0.01], [0, 0, 0], [0.57, 0.42, 0.56]);
        hm.box([0.33, 0.025, 0.2], new THREE.Color(h.color).multiplyScalar(0.8).getHex(), [0, 0.325, 0.3], [-0.1, 0, 0]);
        hm.box([0.1, 0.05, 0.02], 0xffd23a, [0, 0.42, 0.275]);
      }
    }
    if (o.glasses) {
      const tg = new THREE.TorusGeometry(0.05, 0.008, 6, 16);
      hm.geo(tg, 0x3a3a48, [0.09, 0.255, 0.255]).geo(tg, 0x3a3a48, [-0.09, 0.255, 0.255]).box([0.05, 0.01, 0.01], 0x3a3a48, [0, 0.26, 0.26]);
    }
    if (o.beard != null) hm.sph([0.36, 0.2, 0.2], o.beard, [0, 0.1, 0.13]).sph([0.16, 0.05, 0.06], o.beard, [0, 0.165, 0.245]);
    mesh(hm, head);

    // face
    const face = new THREE.Group();
    head.add(face);
    for (const s of [1, -1]) {
      const eye = new THREE.Group();
      eye.position.set(0.09 * s, 0.26, 0.222);
      const wh = new THREE.Mesh(UG.sph, faceMat.white);
      wh.scale.set(0.105, 0.125, 0.05);
      const pg = new THREE.Group();
      const pu = new THREE.Mesh(UG.sph, faceMat.black);
      pu.scale.set(0.062, 0.078, 0.03);
      pu.position.z = 0.02;
      const hl = new THREE.Mesh(UG.sph, faceMat.white);
      hl.scale.set(0.02, 0.022, 0.01);
      hl.position.set(0.012, 0.016, 0.038);
      pg.add(pu, hl);
      eye.add(wh, pg);
      face.add(eye);
      this.eyes.push(eye);
      this.pupils.push(pg);
      const br = new THREE.Mesh(UG.box, solid(o.elder ? 0xdddddd : o.hair));
      br.scale.set(0.085, 0.02, 0.022);
      br.position.set(0.09 * s, 0.35, 0.215);
      face.add(br);
      this.brows.push(br);
      const ch = new THREE.Mesh(UG.sph, faceMat.pink);
      ch.scale.set(0.07, 0.045, 0.02);
      ch.position.set(0.155 * s, 0.175, 0.2);
      ch.rotation.y = 0.5 * s;
      face.add(ch);
    }
    this.mouthArc = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 6, 14, Math.PI), faceMat.red);
    this.mouthArc.geometry.userData.shared = false;
    this.mouthArc.position.set(0, 0.135, 0.237);
    this.mouthOpen = new THREE.Mesh(UG.sph, faceMat.red);
    this.mouthOpen.position.set(0, 0.13, 0.232);
    face.add(this.mouthArc, this.mouthOpen);
    this.carryAnchor.position.set(0, 0.08, 0.42);
    chest.add(this.carryAnchor);
  }

  // ---------------------------------------------------------------- API
  /** Move the character instantly. */
  place(x: number, z: number, yaw?: number, y = 0) {
    this.root.position.set(x, y, z);
    if (yaw !== undefined) this.yaw = yaw;
    return this;
  }
  get pos() {
    return this.root.position;
  }
  walkTo(x: number, z: number, o: { run?: boolean; speed?: number } = {}) {
    return new Promise<void>((res) => {
      this.goal?.res();
      const sp = o.speed ?? (o.run ? 3.4 : 1.45) * (0.85 + 0.15 * this.scl) * (this.o.elder ? 0.7 : 1);
      this.goal = { x, z, speed: sp, res };
    });
  }
  async walkPath(pts: [number, number][], o: { run?: boolean; speed?: number } = {}) {
    for (const p of pts) await this.walkTo(p[0], p[1], o);
  }
  faceTo(x: number, z: number) {
    return this.faceYaw(Math.atan2(x - this.root.position.x, z - this.root.position.z));
  }
  faceYaw(yaw: number) {
    return new Promise<void>((res) => {
      this.faceGoal?.res();
      this.faceGoal = { yaw, res };
    });
  }
  faceObj(c: Character) {
    return this.faceTo(c.pos.x, c.pos.z);
  }
  /** Start (or stop with on=false) a looping body action. Optional auto-stop after seconds. */
  act(name: string, on: boolean | number = true) {
    if (typeof on === "number") {
      this.wt[name] = 1;
      this.timers[name] = on;
    } else {
      this.wt[name] = on ? 1 : 0;
      delete this.timers[name];
    }
    return this;
  }
  stopAll() {
    for (const k in this.wt) this.wt[k] = 0;
    return this;
  }
  emote(name: keyof typeof EMO | string) {
    this.emoT = { ...(EMO[name] ?? EMO.neutral) };
    return this;
  }
  look(t: THREE.Vector3 | THREE.Object3D | Character | null) {
    this.lookTarget = t instanceof Character ? t.head : t;
    return this;
  }
  get head() {
    return this.J.head;
  }
  sitDown(y = 0.46) {
    this.sitT = 1;
    this.sitY = y;
    return this;
  }
  standUp() {
    this.sitT = 0;
    return this;
  }
  /** Speak: opens the mouth, gestures and shows the subtitle. Resolves when finished. */
  async say(text: string, dur?: number, gesture = true) {
    const d = dur ?? Math.max(1.5, text.length * 0.052);
    this.talkT = d;
    if (gesture) this.act("talk", d);
    this.E.onSay?.({ who: this.name, text, color: this.o.color ?? "#ffffff" });
    await this.E.wait(d);
    this.E.onSay?.(null);
  }
  bubble(txt: string, secs = 2) {
    if (this.bubbleSp) this.root.remove(this.bubbleSp);
    const sp = new THREE.Sprite(bubbleMat(txt));
    sp.scale.set(0.5, 0.5, 1);
    sp.position.set(0.25, 2.2, 0);
    sp.renderOrder = 20;
    this.root.add(sp);
    this.bubbleSp = sp;
    this.bubbleT = secs;
  }
  hold(obj: THREE.Object3D, hand: "R" | "L" = "R") {
    const h = hand === "R" ? this.holdR : this.holdL;
    h.add(obj);
    return obj;
  }
  carry(obj: THREE.Object3D) {
    this.carrying = obj;
    this.root.updateMatrixWorld(true);
    this.carryAnchor.attach(obj);
    obj.position.set(0, 0, 0);
    obj.rotation.set(0, 0, 0);
    this.act("carry", true);
    return obj;
  }
  /** Put the carried object into another parent at the current world pose. */
  release(parent: THREE.Object3D) {
    const o = this.carrying;
    if (!o) return null;
    this.root.updateMatrixWorld(true);
    parent.attach(o);
    this.carrying = null;
    this.act("carry", false);
    return o;
  }
  idleLookAt(x: number, y: number, z: number) {
    this.lookTarget = new THREE.Vector3(x, y, z);
    return this;
  }

  // ---------------------------------------------------------------- simulation
  private update(dt: number) {
    if (dt <= 0) return;
    this.t += dt;
    const t = this.t,
      root = this.root;
    // locomotion
    let moved = 0;
    if (this.goal) {
      const g = this.goal;
      const dx = g.x - root.position.x,
        dz = g.z - root.position.z,
        dist = Math.hypot(dx, dz);
      if (dist < 0.06) {
        const r = g.res;
        this.goal = null;
        r();
      } else {
        const want = Math.atan2(dx, dz);
        const da = angDiff(want - this.yaw);
        this.yaw += clamp(da, -dt * 7, dt * 7);
        const al = Math.max(0, 1 - Math.abs(da) / 1.1);
        // slow down when approaching a goal for natural stops
        const sp = g.speed * Math.min(1, 0.35 + dist * 1.2);
        moved = Math.min(dist, sp * dt * al);
        root.position.x += Math.sin(this.yaw) * moved;
        root.position.z += Math.cos(this.yaw) * moved;
      }
    } else if (this.faceGoal) {
      const da = angDiff(this.faceGoal.yaw - this.yaw);
      this.yaw += clamp(da, -dt * 5, dt * 5);
      if (Math.abs(da) < 0.04) {
        const r = this.faceGoal.res;
        this.faceGoal = null;
        r();
      }
    }
    root.rotation.y = this.yaw;
    this.speed = damp(this.speed, moved / dt, 12, dt);
    const sp = this.speed / this.scl;
    this.ws = clamp(sp / 1.0, 0, 1) * (1 - this.wr);
    this.wr = clamp((sp - 2.2) / 1.0, 0, 1);
    const stride = (this.wr > 0.5 ? 2.3 : 1.45) * this.scl * (this.o.elder ? 0.8 : 1);
    this.phase += (moved / stride) * Math.PI * 2;
    // footprints
    if (moved > 0 && this.prints && this.E.wx.snow > 0.22) {
      this.stepAcc += moved;
      if (this.stepAcc > stride / 2) {
        this.stepAcc = 0;
        this.stepSide *= -1;
        const side = 0.1 * this.scl * this.stepSide;
        this.E.addPrint(root.position.x + Math.cos(this.yaw) * side, root.position.z - Math.sin(this.yaw) * side, this.yaw);
      }
    }

    // weights
    for (const k in this.wt) {
      const target = this.wt[k];
      const cur = this.w[k] ?? 0;
      this.w[k] = damp(cur, target, 7, dt);
      if (this.timers[k] !== undefined) {
        this.timers[k] -= dt;
        if (this.timers[k] <= 0) {
          this.wt[k] = 0;
          delete this.timers[k];
        }
      }
    }
    this.sit = damp(this.sit, this.sitT, 6, dt);

    // ---------------- build pose
    const P = this.P;
    for (const k of KEYS) P[k][0] = P[k][1] = P[k][2] = 0;
    const el = this.o.elder ? 1 : 0;
    // idle
    const br = Math.sin(t * 1.7);
    arm(P, "L", 0.03 + br * 0.015, 0.1, 0.16 + 0.03 * Math.sin(t * 1.1), 1);
    arm(P, "R", 0.03 - br * 0.015, 0.1, 0.16 + 0.03 * Math.sin(t * 1.1 + 1), 1);
    P.chest[0] = br * 0.014;
    P.neck[0] = -br * 0.008;
    P.shL[2] += br * 0.012;
    P.shR[2] -= br * 0.012;
    P.hips[2] = Math.sin(t * 0.45) * 0.018;
    P.spine[2] = -Math.sin(t * 0.45) * 0.012;
    P.head[1] = Math.sin(t * 0.37) * 0.05;
    P.spine[0] = 0.02 + el * 0.14;
    P.head[0] = -el * 0.1;
    P.thL[2] = 0.02;
    P.thR[2] = -0.02;
    // gait
    if (this.ws > 0.001 || this.wr > 0.001) {
      const g = this.tmp;
      const gait = (A: number, B: number, Aa: number, bendArm: number, lean: number, bounce: number, w: number) => {
        if (w < 0.001) return;
        const s = Math.sin(this.phase),
          c = Math.cos(this.phase);
        const fL = A * s,
          fR = -A * s;
        const bL = 0.1 + B * Math.max(0, c),
          bR = 0.1 + B * Math.max(0, -c);
        const toL = 0.28 * Math.max(0, -s) * (A / 0.5),
          toR = 0.28 * Math.max(0, s) * (A / 0.5);
        for (const k of KEYS) g[k][0] = g[k][1] = g[k][2] = 0;
        g.thL[0] = -fL;
        g.thR[0] = -fR;
        g.knL[0] = bL;
        g.knR[0] = bR;
        g.anL[0] = fL - bL + toL;
        g.anR[0] = fR - bR + toR;
        g.thL[2] = 0.02;
        g.thR[2] = -0.02;
        g.shL[0] = Aa * s;
        g.shR[0] = -Aa * s;
        g.shL[2] = 0.1;
        g.shR[2] = -0.1;
        g.elL[0] = -(bendArm + 0.3 * Math.max(0, -s) * Aa);
        g.elR[0] = -(bendArm + 0.3 * Math.max(0, s) * Aa);
        g.hips[1] = 0.14 * s * (A / 0.5);
        g.hips[2] = 0.03 * c;
        g.spine[1] = -0.2 * s * (A / 0.5);
        g.spine[0] = lean + el * 0.12;
        g.chest[1] = -0.05 * s;
        g.head[1] = 0.1 * s * (A / 0.5);
        g.head[0] = -lean * 0.6 - el * 0.1;
        g.off[1] = bounce * Math.abs(Math.cos(this.phase)) * 0.5;
        for (const k of KEYS) mix(P, k, g[k], w);
      };
      const amp = el ? 0.38 : 0.5;
      gait(amp, 0.9, el ? 0.25 : 0.42, 0.22, 0.05, 0.0, this.ws);
      gait(0.95, 1.55, 0.95, 1.35, 0.22, 0.04, this.wr);
    }
    // sit
    if (this.sit > 0.001) {
      const s = this.sit;
      mix(P, "thL", [-1.52, 0, 0.05], s);
      mix(P, "thR", [-1.52, 0, -0.05], s);
      mix(P, "knL", [1.52, 0, 0], s);
      mix(P, "knR", [1.52, 0, 0], s);
      mix(P, "anL", [0, 0, 0], s);
      mix(P, "anR", [0, 0, 0], s);
      mix(P, "spine", [0.03 + el * 0.1, 0, 0], s);
      arm(P, "L", 0.55, 0.05, 1.25, s * 0.7);
      arm(P, "R", 0.55, 0.05, 1.25, s * 0.7);
    }
    // actions
    for (let i = 0; i < ACT_ORDER.length; i++) {
      const n = ACT_ORDER[i];
      const w = this.w[n];
      if (w && w > 0.002) ACT[n](P, w, t, this);
    }
    // gaze / head
    this.updateGaze(dt);
    // jitter for talking
    const talking = this.talkT > 0 ? 1 : 0;
    if (talking) {
      this.talkT -= dt;
      P.head[0] += Math.sin(t * 6.1) * 0.025;
    }
    // ---------------- apply to joints
    const J = this.J;
    for (const k of KEYS) {
      if (k === "root" || k === "off") continue;
      J[k].rotation.set(P[k][0], P[k][1], P[k][2]);
    }
    // ground contact: lowest sole sits on the floor
    const sole = (th: number[], kn: number[], an: number[]) => {
      const f = -th[0],
        b = kn[0];
      const pitch = th[0] + kn[0] + an[0];
      return L1 * Math.cos(f) + L2 * Math.cos(f - b) + 0.07 * Math.cos(pitch) + 0.1 * Math.abs(Math.sin(pitch)) * 0.6;
    };
    const fix = Math.max(sole(P.thL, P.knL, P.anL), sole(P.thR, P.knR, P.anR));
    J.hips.position.y = fix + (this.sitY - fix) * this.sit + P.off[1];
    J.hips.position.x = P.off[0];
    // root tilt (falling)
    root.rotation.x = P.root[0];
    root.rotation.z = P.root[2];

    // face
    this.updateFace(dt, t);
    // bubble
    if (this.bubbleSp) {
      this.bubbleT -= dt;
      this.bubbleSp.position.y = 2.15 + Math.sin(t * 4) * 0.03;
      if (this.bubbleT <= 0) {
        this.root.remove(this.bubbleSp);
        this.bubbleSp = null;
      }
    }
  }

  private _v = new THREE.Vector3();
  private updateGaze(dt: number) {
    const P = this.P;
    const tgt = this.lookTarget;
    this.lookW = damp(this.lookW, tgt ? 1 : 0, 5, dt);
    let rawYaw = 0,
      rawPitch = 0;
    if (tgt && this.lookW > 0.01) {
      if ((tgt as THREE.Object3D).isObject3D) (tgt as THREE.Object3D).getWorldPosition(this._v);
      else this._v.copy(tgt as THREE.Vector3);
      const dx = this._v.x - this.root.position.x,
        dz = this._v.z - this.root.position.z,
        dy = this._v.y - (this.root.position.y + 1.6 * this.scl);
      const lx = dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw),
        lz = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw);
      rawYaw = Math.atan2(lx, lz);
      rawPitch = -Math.atan2(dy, Math.hypot(lx, lz));
      if (Math.abs(rawYaw) > 2.4) rawYaw = 0;
    }
    const w = this.lookW;
    const y = clamp(rawYaw, -1.1, 1.1) * w,
      p = clamp(rawPitch, -0.5, 0.5) * w;
    P.head[1] += y * 0.68;
    P.neck[1] += y * 0.32;
    P.head[0] += p * 0.7;
    P.neck[0] += p * 0.3;
    // eye gaze: finishes the remaining angle and adds small saccades
    const t = this.t;
    const sx = Math.sin(t * 0.9) * 0.004 + Math.sin(t * 2.3) * 0.003;
    this.gaze.x = damp(this.gaze.x, clamp((rawYaw - y) * 0.06 + (rawYaw !== 0 ? 0 : 0) + sx - P.head[1] * 0.03, -0.03, 0.03), 14, dt);
    this.gaze.y = damp(this.gaze.y, clamp(-(rawPitch - p) * 0.05 - P.head[0] * 0.02, -0.03, 0.03), 14, dt);
  }

  private updateFace(dt: number, t: number) {
    const e = this.emo,
      T = this.emoT;
    for (const k of ["br", "tilt", "asym", "curve", "open", "eye", "w"] as const) e[k] = damp(e[k], T[k], 7, dt);
    // blinking
    this.blinkT -= dt;
    if (this.blinkT <= 0) {
      this.blink = 0.15;
      this.blinkT = 2 + Math.random() * 3.5;
    }
    let bl = 0;
    if (this.blink > 0) {
      this.blink -= dt;
      bl = Math.sin(clamp(this.blink / 0.15, 0, 1) * Math.PI);
    }
    const eyeS = Math.max(0.08, e.eye * (1 - bl * 0.95));
    this.eyes.forEach((eye, i) => {
      eye.scale.set(1, eyeS, 1);
      this.pupils[i].position.set(this.gaze.x * (1 + 0.0), this.gaze.y, 0);
    });
    // eyebrows (index 0 = left)
    const baseY = 0.35;
    this.brows.forEach((b, i) => {
      const s = i === 0 ? 1 : -1;
      b.position.y = baseY + e.br + (i === 0 ? e.asym : 0) + (bl > 0.5 ? -0.004 : 0);
      b.rotation.z = -s * e.tilt * 0.5;
    });
    // mouth
    const talk = this.talkT > 0 ? (Math.abs(Math.sin(t * 11.3)) * 0.6 + Math.abs(Math.sin(t * 7.1)) * 0.4) : 0;
    const shiver = this.w.shiver > 0.4 ? Math.abs(Math.sin(t * 38)) * 0.25 * this.w.shiver : 0;
    const open = clamp(e.open + talk * 0.75 + shiver, 0, 1);
    const curve = e.curve;
    this.mouthOpen.visible = open > 0.06;
    this.mouthOpen.scale.set(0.05 + 0.04 * e.w + open * 0.01, 0.008 + open * 0.085, 0.03);
    this.mouthOpen.position.y = 0.135 - open * 0.025;
    this.mouthArc.visible = open < 0.5;
    this.mouthArc.rotation.z = curve > 0 ? Math.PI : 0;
    this.mouthArc.scale.set(e.w * (open > 0.2 ? 0.85 : 1), Math.max(0.05, Math.abs(curve)) * (1 - open * 0.7), 1);
    this.mouthArc.position.y = 0.135 + (curve > 0 ? 0.0225 : -0.0225) * Math.abs(curve) - open * 0.015;
  }
}

/** Handy prop makers used by several levels. */
export function makeBox(w = 0.44, h = 0.3, d = 0.34, color = 0xc8894e) {
  const m = new Mesher().rbox([w, h, d], color, [0, 0, 0], 0.03).box([w * 0.2, h + 0.004, d + 0.004], 0xe8d3a2, [0, 0, 0]);
  const g = m.build(M.char);
  return g;
}
export function makePhone(glowCol = 0x9ad8ff) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(UG.box, solid(0x23252e));
  b.scale.set(0.07, 0.125, 0.012);
  const s = new THREE.Mesh(UG.box, basic(glowCol));
  s.scale.set(0.06, 0.108, 0.002);
  s.position.z = 0.007;
  g.add(b, s);
  g.rotation.set(-0.4, 0, 0);
  g.userData.screen = s;
  return g;
}
export function makeFlashlight(on = true) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(UG.cyl, solid(0xe84a3a));
  body.scale.set(0.055, 0.2, 0.055);
  body.rotation.x = Math.PI / 2;
  const head = new THREE.Mesh(UG.cyl, solid(0x333844));
  head.scale.set(0.08, 0.05, 0.08);
  head.rotation.x = Math.PI / 2;
  head.position.z = 0.12;
  g.add(body, head);
  if (on) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.2, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b8, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.geometry.rotateX(-Math.PI / 2);
    beam.geometry.translate(0, 0, 1.6);
    beam.scale.setScalar(1);
    beam.geometry.userData.shared = false;
    beam.position.z = 0.14;
    beam.userData.beam = true;
    g.add(beam);
  }
  g.position.set(0, -0.02, 0.1);
  return g;
}
