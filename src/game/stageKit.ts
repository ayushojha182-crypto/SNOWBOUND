import * as THREE from "three";
import { Engine } from "./engine";
import { Character, CharOpts, makeBox } from "./character";
import { Mesher, M, UG, basic, sign, solid, rnd } from "./gfx";
import { Kit, Car, room, roadX, townRow, lampPost, scatterTrees, ground, bush } from "./props";

export interface Stage {
  intro(): Promise<void>;
  best(): Promise<void>;
  bad: [() => Promise<void>, () => Promise<void>];
}

type Pre = Omit<CharOpts, "name"> & { name: string };
export const PRE: Record<string, Pre> = {
  sam: { name: "Sam", color: "#ffd27a", skin: 0xe8b894, hair: 0x3a2a20, hairStyle: "short", coat: 0x3d6fb0, pants: 0x3a4058, hat: { type: "beanie", color: 0xe0553d, pom: 0xffffff }, scarf: 0xf0c04a, scale: 0.98 },
  lena: { name: "Lena", color: "#ff9fb0", skin: 0xf2cba8, hair: 0x7a3f22, hairStyle: "long", coat: 0xd9573f, pants: 0x453a58, hat: { type: "beanie", color: 0x3aa39c, pom: 0xffffff }, scarf: 0xf6e8c8, scale: 0.94 },
  mia: { name: "Mia", color: "#ffe27a", skin: 0xf2cba8, hair: 0x2b2018, hairStyle: "pony", coat: 0xf0a030, pants: 0x5a4a8a, hat: { type: "beanie", color: 0xd05a8a, pom: 0xffffff }, scarf: 0x5ac0c0, scale: 0.68 },
  alex: { name: "Alex", color: "#7ff0d8", skin: 0xc98f68, hair: 0x1e1a18, hairStyle: "curly", coat: 0x2fa89a, pants: 0x35384a, hat: { type: "beanie", color: 0xff8a2a, pom: 0xffffff }, scarf: 0xffffff, scale: 0.96 },
  alder: { name: "Mrs. Alder", color: "#e2b8ff", skin: 0xf0c8a8, hair: 0xe0e0e8, hairStyle: "bun", coat: 0x9a6ab0, pants: 0x56506a, scarf: 0xf0b0b0, glasses: true, elder: true, scale: 0.9 },
  joe: { name: "Grandpa Joe", color: "#c6e39a", skin: 0xe8b894, hair: 0xe6e6ea, hairStyle: "short", coat: 0x7a8a5a, pants: 0x5a5a60, glasses: true, beard: 0xe6e6ea, elder: true, scale: 0.94 },
  rosa: { name: "Rosa", color: "#ffb36b", skin: 0xb57a58, hair: 0x1a1414, hairStyle: "bun", coat: 0x3d7aa0, pants: 0x2f3a55, vest: 0xff8a1a, hat: { type: "beanie", color: 0x2c3e66 }, scale: 0.97 },
  reed: { name: "Officer Reed", color: "#9fc0ff", skin: 0xf2cba8, hair: 0x333333, hairStyle: "short", coat: 0x2b3f7a, pants: 0x1e2845, vest: 0xd4f03a, hat: { type: "cap", color: 0x2b3f7a }, scale: 1.02 },
  dana: { name: "Dana", color: "#b9ff9a", skin: 0x8d5a3c, hair: 0x151010, hairStyle: "long", coat: 0x6a4c9a, pants: 0x2f2f45, vest: 0xc6ff2a, hat: { type: "beanie", color: 0x2f6f3f }, scale: 0.97 },
  chen: { name: "Mr. Chen", color: "#ffd9a0", skin: 0xf0c8a0, hair: 0x222222, hairStyle: "short", coat: 0xf2ead8, pants: 0x3a4a5a, scarf: 0xd9573f, glasses: true, scale: 0.98 },
  medic: { name: "Medic", color: "#ff9a8a", skin: 0xd2a07a, hair: 0x2a1c14, hairStyle: "short", coat: 0x264a7a, pants: 0x1e2e4a, vest: 0xff5a3a, hat: { type: "cap", color: 0xffffff }, scale: 1.0 },
  worker: { name: "Utility Crew", color: "#ffc46b", skin: 0xe0b08a, hair: 0x4a3020, hairStyle: "short", coat: 0xff8a1a, pants: 0x2e3a50, hat: { type: "cap", color: 0xffd23a }, scale: 1.0 },
};
const CROWD: Pre[] = [
  { name: "Neighbor", skin: 0xf0c8a0, hair: 0x6a3a20, hairStyle: "short", coat: 0x8a5ab0, pants: 0x3a3a50, hat: { type: "beanie", color: 0x4aa3d8 }, scarf: 0xf2e2b0, scale: 0.97 },
  { name: "Neighbor", skin: 0x9a6a48, hair: 0x181210, hairStyle: "curly", coat: 0xe0a030, pants: 0x3a4a5a, hat: { type: "beanie", color: 0xd9573f }, scale: 0.95 },
  { name: "Neighbor", skin: 0xe8b894, hair: 0xc88a3a, hairStyle: "long", coat: 0x4aa070, pants: 0x504058, scarf: 0xffffff, scale: 0.93 },
  { name: "Neighbor", skin: 0xf2cba8, hair: 0x222222, hairStyle: "pony", coat: 0xd05a7a, pants: 0x3a3a50, hat: { type: "beanie", color: 0xffffff, pom: 0xd05a7a }, scale: 0.94 },
];

export function mkChar(E: Engine, key: string, x: number, z: number, yaw = 0, o: { indoor?: boolean; prints?: boolean; y?: number; parent?: THREE.Object3D } = {}) {
  const base = key.startsWith("crowd") ? CROWD[Number(key.slice(5)) % CROWD.length] : PRE[key];
  const opts = { ...base } as CharOpts;
  if (o.indoor) {
    opts.hat = null;
    opts.scarf = null;
  }
  const c = new Character(opts, E);
  c.place(x, z, yaw, o.y ?? 0);
  c.prints = o.prints ?? !o.indoor;
  (o.parent ?? E.stage).add(c.root);
  return c;
}

export function begin(E: Engine, o: { light: string; fall: number; wind: number; snow: [number, number]; fogK?: number; warm?: [number, number, number] | null }) {
  E.reset();
  E.setLight(o.light, true);
  E.setWeather({ fall: o.fall, wind: o.wind, snow: o.snow, fogK: o.fogK ?? 1 }, true);
  if (o.warm) E.warm.position.set(...o.warm);
}
export function put<T extends THREE.Object3D>(E: Engine, o: T, x = 0, y = 0, z = 0, ry = 0): T {
  o.position.set(x, y, z);
  o.rotation.y = ry;
  E.stage.add(o);
  return o;
}
export const finish = (E: Engine, k: Kit) => {
  const g = k.finish();
  E.stage.add(g);
  return g;
};
export const cam = (E: Engine, pos: [number, number, number], look: [number, number, number], o: { fov?: number; cut?: boolean; k?: number; drift?: number } = {}) => E.shot(pos, look, o);

// ---------------------------------------------------------------- items
const itemCache = new Map<string, THREE.BufferGeometry>();
export function item(kind: string): THREE.Group {
  const m = new Mesher();
  switch (kind) {
    case "water":
      m.cyl([0.2, 0.3, 0.2], 0x57b6f0, [0, 0.15, 0]).cyl([0.1, 0.06, 0.1], 0xffffff, [0, 0.33, 0]).box([0.14, 0.1, 0.02], 0xffffff, [0, 0.15, 0.1]);
      break;
    case "can":
      m.cyl([0.12, 0.17, 0.12], 0xd6dbe2, [0, 0.085, 0]).cyl([0.125, 0.09, 0.125], 0xd9573f, [0, 0.085, 0]);
      break;
    case "flash":
      m.cyl([0.07, 0.3, 0.07], 0xe8453a, [0, 0.15, 0]).cyl([0.11, 0.08, 0.11], 0x30343e, [0, 0.33, 0]).win([0.08, 0.02, 0.08], 0xfff2b8, [0, 0.38, 0]);
      break;
    case "aid":
      m.rbox([0.34, 0.24, 0.14], 0xf6f6f6, [0, 0.12, 0], 0.03).box([0.14, 0.05, 0.02], 0xe0463f, [0, 0.12, 0.075]).box([0.05, 0.14, 0.02], 0xe0463f, [0, 0.12, 0.075]);
      break;
    case "meds":
      m.cyl([0.1, 0.18, 0.1], 0xf0a030, [0, 0.09, 0]).cyl([0.11, 0.05, 0.11], 0xffffff, [0, 0.2, 0]).box([0.08, 0.08, 0.01], 0xffffff, [0, 0.09, 0.055]);
      break;
    case "bank":
      m.rbox([0.22, 0.04, 0.12], 0x2d323d, [0, 0.03, 0], 0.015).win([0.03, 0.01, 0.03], 0x6aff9a, [0.08, 0.055, 0]);
      break;
    case "blanket":
      m.cyl([0.2, 0.34, 0.2], 0xd9573f, [0, 0.1, 0], [0, 0, Math.PI / 2]).cyl([0.205, 0.06, 0.205], 0xf4d37a, [0, 0.1, 0], [0, 0, Math.PI / 2]);
      break;
    case "candle":
      m.cyl([0.06, 0.2, 0.06], 0xfff0d0, [0, 0.1, 0]).win([0.03, 0.06, 0.03], 0xffb040, [0, 0.23, 0]);
      break;
    case "teddy":
      m.sph([0.2, 0.22, 0.2], 0xb5753a, [0, 0.1, 0]).sph([0.15, 0.15, 0.15], 0xb5753a, [0, 0.27, 0]).sph([0.06, 0.06, 0.06], 0xb5753a, [-0.06, 0.35, 0]).sph([0.06, 0.06, 0.06], 0xb5753a, [0.06, 0.35, 0]);
      break;
    case "choc":
      m.box([0.22, 0.04, 0.12], 0x6a3a22, [0, 0.02, 0]).box([0.24, 0.045, 0.06], 0xe0463f, [0, 0.022, 0]);
      break;
    case "bread":
      m.sph([0.3, 0.16, 0.16], 0xd9a05a, [0, 0.08, 0]);
      break;
    case "bag":
      m.rbox([0.32, 0.42, 0.18], 0x3f6fa8, [0, 0.21, 0], 0.06).rbox([0.24, 0.16, 0.06], 0xf0a030, [0, 0.12, 0.1], 0.03);
      break;
    case "tv":
      m.rbox([0.9, 0.55, 0.1], 0x1e2028, [0, 0.4, 0], 0.03).box([0.8, 0.45, 0.02], 0x3a5aa0, [0, 0.4, 0.055]);
      break;
    case "stack":
      m.rbox([0.5, 0.3, 0.4], 0xc8894e, [0, 0.15, 0], 0.03).rbox([0.46, 0.3, 0.36], 0xb9783f, [0.02, 0.45, 0], 0.03).rbox([0.42, 0.3, 0.34], 0xd89a5e, [-0.02, 0.75, 0], 0.03);
      break;
    case "shovel":
      m.cyl([0.04, 1.1, 0.04], 0x9a6a3e, [0, 0.55, 0]).box([0.3, 0.02, 0.34], 0xe0463f, [0, 0.0, 0.0]);
      break;
    case "clip":
      m.rbox([0.26, 0.34, 0.02], 0x8a5a3c, [0, 0, 0], 0.01).box([0.2, 0.28, 0.01], 0xffffff, [0, -0.01, 0.012]).box([0.1, 0.04, 0.02], 0x888, [0, 0.16, 0.015]);
      break;
    case "cane":
      m.cyl([0.04, 0.8, 0.04], 0x6b4a2f, [0, -0.2, 0]).cyl([0.07, 0.05, 0.07], 0x6b4a2f, [0, 0.2, 0]);
      break;
    case "pill":
      m.cyl([0.14, 0.1, 0.14], 0xf6f6f6, [0, 0.05, 0]);
      break;
    case "mug":
      m.cyl([0.1, 0.12, 0.1], 0xf6f6f6, [0, 0.06, 0]).cyl([0.085, 0.02, 0.085], 0x7a4a2a, [0, 0.12, 0]);
      break;
    default:
      m.box([0.2, 0.2, 0.2], 0xffffff);
  }
  void itemCache;
  const g = m.build(M.char);
  return g;
}

// ---------------------------------------------------------------- effects
export function sparks(E: Engine, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const ms: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(UG.box, basic(i % 3 ? 0xfff3a0 : 0xffffff));
    m.scale.setScalar(0.06 + Math.random() * 0.05);
    g.add(m);
    ms.push(m);
  }
  const flash = new THREE.PointLight(0xaad0ff, 0, 8, 1.6);
  g.add(flash);
  E.stage.add(g);
  const st = { on: false };
  let acc = 0;
  E.tick((dt) => {
    acc += dt;
    g.visible = st.on;
    flash.intensity = st.on ? (Math.random() > 0.5 ? 14 : 2) : 0;
    if (!st.on || acc < 0.05) return;
    acc = 0;
    ms.forEach((m) => {
      m.position.set((Math.random() - 0.5) * 0.9, Math.random() * 0.7, (Math.random() - 0.5) * 0.9);
      m.visible = Math.random() > 0.3;
    });
  });
  return st;
}
export function gas(E: Engine, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0.5, z);
  const ps: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(UG.sph, new THREE.MeshBasicMaterial({ color: 0xa6c28a, transparent: true, opacity: 0.4, depthWrite: false }));
    m.material.userData.own = true;
    g.add(m);
    ps.push(m);
  }
  E.stage.add(g);
  const st = { on: false, k: 0 };
  E.tick((dt, t) => {
    st.k += ((st.on ? 1 : 0) - st.k) * Math.min(1, dt * 1.5);
    g.visible = st.k > 0.02;
    ps.forEach((m, i) => {
      const p = (t * 0.25 + i / ps.length) % 1;
      m.position.set(Math.sin(i * 2.3 + t * 0.5) * 0.7, p * 2.2, Math.cos(i * 1.7 + t * 0.4) * 0.7);
      m.scale.setScalar((0.5 + p * 1.2) * st.k);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.42 * (1 - p) * st.k;
    });
  });
  return st;
}
/** Make emergency lights (light bar / hazard) flash. */
export function flashing(E: Engine, car: Car, on = true) {
  car.userData.flashOn = on;
  if (car.userData.flashTick) return;
  car.userData.flashTick = true;
  let haz: THREE.Mesh[] = [];
  if (!car.flash.length) {
    const R = car.userData.R > 0.38 ? 2.35 : 2.05;
    for (const [x, z] of [[0.7, R], [-0.7, R], [0.7, -R], [-0.7, -R]]) {
      const m = new THREE.Mesh(UG.box, basic(0xffa020));
      m.scale.set(0.2, 0.12, 0.06);
      m.position.set(x, 0.9, z);
      car.add(m);
      haz.push(m);
    }
  }
  E.tick((_, t) => {
    const on = car.userData.flashOn;
    const ph = Math.floor(t * 4) % 2 === 0;
    car.flash.forEach((f, i) => (f.visible = on ? (i === 0 ? ph : !ph) : false));
    haz.forEach((h) => (h.visible = on && Math.floor(t * 2.5) % 2 === 0));
  });
}

let iconTex = new Map<string, THREE.SpriteMaterial>();
export function iconSprite(emoji: string, size = 3) {
  let m = iconTex.get(emoji);
  if (!m) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    x.fillStyle = "rgba(255,255,255,0.95)";
    x.strokeStyle = "#2a3b5e";
    x.lineWidth = 6;
    x.beginPath();
    x.arc(64, 64, 52, 0, Math.PI * 2);
    x.fill();
    x.stroke();
    x.font = "64px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(emoji, 64, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    m = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true });
    iconTex.set(emoji, m);
  }
  const s = new THREE.Sprite(m);
  s.scale.set(size, size, 1);
  s.renderOrder = 30;
  return s;
}
export function resetIcons() {
  iconTex = new Map();
}

// ---------------------------------------------------------------- driving
const angDiff = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
export async function drive(E: Engine, car: Car, pts: [number, number][], speed = 6, o: { ease?: boolean } = {}) {
  const R = car.userData.R as number;
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const [tx, tz] = pts[i];
    const sx = car.position.x,
      sz = car.position.z;
    const dx = tx - sx,
      dz = tz - sz,
      len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const head = Math.atan2(dx, dz);
    const last = o.ease && i === pts.length - 1;
    let prev = 0;
    await E.anim(
      (len / speed) * (last ? 1.7 : 1),
      (k) => {
        car.position.x = sx + dx * k;
        car.position.z = sz + dz * k;
        const d = angDiff(head - car.rotation.y);
        car.rotation.y += d * 0.1;
        const dist = len * (k - prev);
        prev = k;
        car.wheels.forEach((w) => (w.rotation.x += dist / R));
        car.front.forEach((f) => (f.rotation.y = Math.max(-0.5, Math.min(0.5, d * 0.8))));
        acc += dist;
        if (acc > 0.8 && E.wx.snow > 0.22) {
          acc = 0;
          const y = car.rotation.y;
          for (const lx of [-0.78, 0.78]) E.addTrack(car.position.x + Math.cos(y) * lx - Math.sin(y) * 1.3, car.position.z - Math.sin(y) * lx - Math.cos(y) * 1.3, y);
        }
      },
      last ? (t) => 1 - Math.pow(1 - t, 2.2) : (t) => t
    );
  }
  car.front.forEach((f) => (f.rotation.y = 0));
}

// ---------------------------------------------------------------- scene builders
/** The view outside a window: a snowy street, houses, trees. */
export function outsideView(k: Kit, seed = 5) {
  roadX(k, -45, 45, -10, 6, true);
  townRow(k, { x0: -34, x1: 34, rowZ: -22.5, seed, lit: 0b101 });
  scatterTrees(k, { x0: -30, x1: 30, z0: -34, z1: -26, n: 20, seed: seed + 1 });
  scatterTrees(k, { x0: -14, x1: 14, z0: -7.2, z1: -5.2, n: 4, seed: seed + 2 });
  lampPost(k, 6.5, -6.6, Math.PI);
  lampPost(k, -9, -6.6, Math.PI);
  bush(k, -3.8, -4.6, 1.1);
  bush(k, 3.9, -4.6, 1.0);
}
export function interior(k: Kit, o: { wall: number; floor: number; winX?: number; seed?: number }) {
  k.plain = true;
  room(k, { w: 9, d: 7, h: 3.2, wall: o.wall, floor: o.floor, winX: o.winX ?? 0, winW: 2.6 });
  outsideView(k, o.seed ?? 5);
}
export function snowWindow(E: Engine, scale = 0.45, x = 0) {
  E.setSnowAnchor(new THREE.Vector3(x, 2, -11.6), scale);
}
/** A snowy street with houses on both sides. */
export function street(k: Kit, o: { seed: number; skip?: [number, number][]; trees?: number; lamps?: boolean; houses?: boolean; len?: number; lit?: number }) {
  const L = o.len ?? 48;
  ground(k, 170);
  roadX(k, -L, L, 0, 7, true);
  if (o.houses !== false) {
    townRow(k, { x0: -L + 4, x1: L - 4, rowZ: -12.5, seed: o.seed, skip: o.skip, lit: o.lit });
    townRow(k, { x0: -L + 4, x1: L - 4, rowZ: 12.5, seed: o.seed + 9, skip: o.skip, lit: o.lit });
  }
  if (o.lamps !== false) for (let x = -L + 8; x < L; x += 16) lampPost(k, x, -5.9, 0), lampPost(k, x + 8, 5.9, Math.PI);
  scatterTrees(k, { x0: -L, x1: L, z0: -34, z1: -20, n: o.trees ?? 40, seed: o.seed + 3 });
  scatterTrees(k, { x0: -L, x1: L, z0: 20, z1: 34, n: o.trees ?? 40, seed: o.seed + 4 });
}
/** Walk to a pickup point, carry an object to a drop point and set it down. */
export async function ferry(E: Engine, c: Character, obj: THREE.Object3D, a: [number, number], b: [number, number], drop: [number, number, number]) {
  await c.walkTo(a[0], a[1]);
  await E.wait(0.12);
  c.carry(obj);
  await E.wait(0.3);
  await c.walkTo(b[0], b[1]);
  const o = c.release(E.stage);
  c.act("carry", false);
  if (o) await E.moveTo(o, drop[0], drop[1], drop[2], 0.35);
}
/** An emoji icon that flies along an arc and disappears (messages, deliveries...). */
export async function fly(E: Engine, emoji: string, a: [number, number, number], b: [number, number, number], dur = 1.4, size = 0.6, arc = 1) {
  const s = iconSprite(emoji, size);
  s.position.set(...a);
  E.stage.add(s);
  await E.anim(dur, (k) => s.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * arc, a[2] + (b[2] - a[2]) * k), (t) => t * t * (3 - 2 * t));
  E.stage.remove(s);
}
export function lampProp(x: number, z: number, on = true) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const m = new Mesher().cyl([0.3, 0.05, 0.3], 0x3b3340, [0, 0.025, 0]).cyl([0.05, 1.5, 0.05], 0x3b3340, [0, 0.8, 0]);
  g.add(m.build(M.vc));
  const shade = new THREE.Mesh(UG.cone, new THREE.MeshBasicMaterial({ color: 0xffe4a3 }));
  shade.scale.set(0.5, 0.45, 0.5);
  shade.position.y = 1.62;
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffd080, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75, map: glowTexture() }));
  gl.scale.set(2.6, 2.6, 1);
  gl.position.y = 1.6;
  g.add(shade, gl);
  const set = (v: boolean) => {
    (shade.material as THREE.MeshBasicMaterial).color.setHex(v ? 0xffe4a3 : 0x6a6254);
    gl.visible = v;
  };
  set(on);
  return { g, set };
}
let _gt: THREE.CanvasTexture | null = null;
export function glowTexture() {
  if (!_gt) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,235,170,1)");
    g.addColorStop(0.35, "rgba(255,190,90,0.4)");
    g.addColorStop(1, "rgba(255,160,60,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    _gt = new THREE.CanvasTexture(c);
  }
  return _gt;
}
/** Floating info label (billboard-like plane facing +z). */
export function label(text: string[] | string, w: number, h: number, bg = "#ffffff", fg = "#233", x = 0, y = 0, z = 0) {
  const s = sign(text, w, h, bg, fg, (c, W, H) => {
    c.strokeStyle = "rgba(30,50,90,.9)";
    c.lineWidth = 10;
    c.strokeRect(5, 5, W - 10, H - 10);
  });
  s.position.set(x, y, z);
  return s;
}
export function bedProp(k: Kit, x: number, z: number, ry = 0, blanket = 0x5b8fd8) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.rbox([1.9, 0.3, 2.7], 0x8a5a3c, [0, 0.3, 0], 0.05).rbox([1.8, 0.2, 2.5], 0xf4f0e6, [0, 0.55, 0], 0.08).rbox([1.82, 0.14, 1.6], blanket, [0, 0.68, 0.45], 0.06);
  m.rbox([1.7, 0.9, 0.12], 0x8a5a3c, [0, 0.7, -1.35], 0.04).rbox([0.7, 0.14, 0.4], 0xffffff, [-0.45, 0.72, -0.95], 0.06).rbox([0.7, 0.14, 0.4], 0xffffff, [0.45, 0.72, -0.95], 0.06);
  m.pop();
}
export { makeBox, sign, solid, rnd };
