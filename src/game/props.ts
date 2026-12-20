import * as THREE from "three";
import { Mesher, M, UG, V3, glow, sign, solid, basic, rnd, blobShadow, disposeTree } from "./gfx";

export const PAL = {
  walls: [0xf2b49c, 0x9fd0e8, 0xf6dc8c, 0xb8dca4, 0xd9a9dc, 0xf3a3a8, 0xa9c4f0],
  roofs: [0x6b4c8a, 0x3f6fa8, 0xb4503c, 0x3f7a58, 0x8a5a3c, 0x4b5a9a],
  trim: 0xfdf8ee,
  brick: 0xb5573f,
  stone: 0xaab2bd,
  wood: 0x9a6a3e,
  warm: 0xffd98a,
  cool: 0x9bc4e6,
};

/** A batch of static scenery. Everything added here is merged into a few draw calls. */
export class Kit {
  m = new Mesher();
  g = new Mesher();
  r = new Mesher();
  glows: [number, number, number, number][] = [];
  trees: [number, number, number][] = [];
  group = new THREE.Group();
  plain = false;
  at(x: number, y: number, z: number) {
    return new THREE.Vector3(x, y, z).applyMatrix4(this.m.T);
  }
  finish() {
    const add = (m: Mesher, mat: THREE.Material) => this.group.add(m.build(mat));
    add(this.g, M.ground);
    add(this.r, M.road);
    add(this.m, this.plain ? M.char : M.vc);
    if (this.trees.length) this.group.add(...treeField(this.trees));
    this.glows.forEach(([x, y, z, s]) => {
      const g = glow(s);
      g.position.set(x, y, z);
      this.group.add(g);
    });
    return this.group;
  }
}

// ---------------------------------------------------------------- trees
let treeGeos: { main: THREE.BufferGeometry; cap: THREE.BufferGeometry } | null = null;
function getTreeGeos() {
  if (treeGeos) return treeGeos;
  const t = new Mesher(),
    c = new Mesher();
  t.cyl([0.36, 0.9, 0.36], 0x6b4a2f, [0, 0.45, 0]);
  const tiers: [number, number, number][] = [
    [1.25, 1.35, 0.55],
    [0.98, 1.2, 1.35],
    [0.68, 1.05, 2.1],
  ];
  const cols = [0x2e6f4e, 0x347a56, 0x3b8560];
  tiers.forEach(([r, h, y], i) => {
    t.cone([r * 2, h, r * 2], cols[i], [0, y + h / 2, 0]);
    const cy = y + h * 0.22,
      cr = r * (1 - 0.22) + 0.07;
    c.cap("cone", [cr * 2, h * 0.86, cr * 2], [0, cy, 0]);
  });
  t.cone([0.01, 0.01, 0.01], 0x3b8560, [0, 0, 0]);
  const main = (t.build(M.tree).children[0] as THREE.Mesh).geometry;
  const cap = (c.build().children[0] as THREE.Mesh).geometry;
  main.userData.shared = true;
  cap.userData.shared = true;
  treeGeos = { main, cap };
  return treeGeos;
}
export function treeField(list: [number, number, number][]) {
  const { main, cap } = getTreeGeos();
  const a = new THREE.InstancedMesh(main, M.tree, list.length);
  const b = new THREE.InstancedMesh(cap, M.cap, list.length);
  const mm = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    col = new THREE.Color();
  const r = rnd(list.length * 7 + 3);
  list.forEach(([x, z, s], i) => {
    mm.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r() * 6.28), new THREE.Vector3(s, s * (0.9 + r() * 0.3), s));
    a.setMatrixAt(i, mm);
    b.setMatrixAt(i, mm);
    const v = 0.82 + r() * 0.3;
    a.setColorAt(i, col.setRGB(v, v, v));
  });
  a.frustumCulled = b.frustumCulled = false;
  return [a, b];
}

// ---------------------------------------------------------------- ground and roads
export function ground(k: Kit, size = 160, col = 0x9ab08a) {
  k.g.box([size, 0.5, size], col, [0, -0.25, 0]);
  // distant hills
  const r = rnd(11);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + r() * 0.3,
      d = size * 0.5 + 6 + r() * 14,
      h = 12 + r() * 16,
      w = 26 + r() * 22;
    k.m.cone([w, h, w], i % 3 ? 0x9db3c9 : 0x8da4bd, [Math.cos(a) * d, h / 2 - 1, Math.sin(a) * d]);
  }
}
/** Straight road along the X axis centred on z. */
export function roadX(k: Kit, x0: number, x1: number, z: number, width = 7, sidewalks = true) {
  const len = x1 - x0,
    cx = (x0 + x1) / 2;
  k.r.box([len, 0.03, width], 0x4b515d, [cx, 0.015, z]);
  for (let x = x0 + 2; x < x1 - 1; x += 3.6) k.r.box([1.7, 0.01, 0.15], 0xf3e6a8, [x, 0.035, z]);
  k.r.box([len, 0.012, 0.1], 0xe8e8e8, [cx, 0.035, z - width / 2 + 0.35]);
  k.r.box([len, 0.012, 0.1], 0xe8e8e8, [cx, 0.035, z + width / 2 - 0.35]);
  if (sidewalks) {
    for (const s of [-1, 1]) {
      const sz = z + s * (width / 2 + 1.1);
      k.g.box([len, 0.05, 2.2], 0xc3c8d0, [cx, 0.025, sz]);
      k.g.box([len, 0.08, 0.22], 0x9ba1ab, [cx, 0.04, z + s * (width / 2 + 0.11)]);
      // snowbanks along the kerb
      const r = rnd(Math.floor(x0 * 7 + z * 3 + s));
      for (let x = x0 + 1; x < x1; x += 2.2 + r()) {
        const w = 1.8 + r() * 1.4;
        k.m.cap("dome", [w, 0.5 + r() * 0.5, 1.1 + r() * 0.5], [x, 0.05, z + s * (width / 2 + 0.55 + r() * 0.2)]);
      }
      k.m.cap("box", [len, 0.1, 2.2], [cx, 0.05, sz]);
    }
  }
}

// ---------------------------------------------------------------- buildings
export interface HouseO {
  w?: number;
  d?: number;
  h?: number;
  wall: number;
  roof: number;
  lit?: number; // bitmask of lit windows
  chimney?: boolean;
  noDoor?: boolean;
  rise?: number;
}
export function house(k: Kit, x: number, z: number, ry: number, o: HouseO) {
  const m = k.m;
  const w = o.w ?? 6,
    d = o.d ?? 5,
    h = o.h ?? 3.1,
    rise = o.rise ?? 1.7;
  m.push(x, 0, z, ry);
  m.box([w + 0.15, 0.4, d + 0.15], 0x8b93a1, [0, 0.2, 0]);
  m.box([w, h, d], o.wall, [0, h / 2, 0]);
  m.prism(w, d, rise, o.wall, [0, h, 0]);
  const ov = 0.5,
    a = Math.atan2(rise, d / 2),
    run = d / 2 + ov,
    L = run / Math.cos(a);
  for (const s of [1, -1]) {
    const py = h + rise - (run / 2) * Math.tan(a),
      pz = (s * run) / 2;
    const n: V3 = [0, Math.cos(a), s * Math.sin(a)];
    m.box([w + 0.7, 0.16, L], o.roof, [0, py - 0.08 * n[1], pz - 0.08 * n[2]], [s * a, 0, 0]);
    m.cap("box", [w + 0.62, 0.22, L - 0.1], [0, py + 0.0, pz], [s * a, 0, 0]);
  }
  m.box([w + 0.7, 0.14, 0.3], new THREE.Color(o.roof).multiplyScalar(0.8).getHex(), [0, h + rise + 0.02, 0]);
  m.cap("box", [w + 0.7, 0.22, 0.5], [0, h + rise + 0.07, 0]);
  if (o.chimney !== false) {
    const cx = w * 0.26,
      cz = -d * 0.2;
    const top = h + rise * 0.6 + 1.0;
    m.box([0.7, 1.9, 0.7], PAL.brick, [cx, top - 0.95, cz]);
    m.box([0.85, 0.14, 0.85], 0x8a4331, [cx, top, cz]);
    m.cap("box", [0.82, 0.2, 0.82], [cx, top + 0.07, cz]);
  }
  // windows
  const lit = o.lit ?? 0b111;
  const win = (wx: number, wy: number, wz: number, rot: number, bit: number) => {
    m.push(wx, wy, wz, rot);
    m.box([1.15, 1.25, 0.1], PAL.trim, [0, 0, 0.0]);
    m.win([0.92, 1.02, 0.06], lit & bit ? 0xffd27a : 0x6f8cab, [0, 0, 0.06]);
    m.box([0.92, 0.06, 0.08], PAL.trim, [0, 0, 0.09]);
    m.box([0.06, 1.02, 0.08], PAL.trim, [0, 0, 0.09]);
    m.box([1.35, 0.1, 0.3], PAL.trim, [0, -0.67, 0.1]);
    m.cap("box", [1.28, 0.14, 0.32], [0, -0.62, 0.12]);
    m.box([1.3, 0.1, 0.14], o.roof, [0, 0.66, 0.06]);
    m.cap("box", [1.25, 0.1, 0.16], [0, 0.71, 0.06]);
    m.pop();
  };
  win(-w * 0.3, h * 0.55, d / 2 + 0.01, 0, 1);
  win(w * 0.3, h * 0.55, d / 2 + 0.01, 0, 2);
  win(0, h * 0.55, -d / 2 - 0.01, Math.PI, 4);
  win(w / 2 + 0.01, h * 0.55, 0, Math.PI / 2, 4);
  win(-w / 2 - 0.01, h * 0.55, 0, -Math.PI / 2, 2);
  // porch
  m.box([1.9, 0.2, 1.0], PAL.stone, [0, 0.1, d / 2 + 0.5]);
  m.cap("box", [1.8, 0.1, 0.9], [0, 0.2, d / 2 + 0.52]);
  m.box([1.2, 2.3, 0.14], PAL.trim, [0, 1.15, d / 2 + 0.02]);
  m.win([0.92, 2.05, 0.05], 0xffd890, [0, 1.03, d / 2 + 0.05]);
  m.box([2.2, 0.14, 1.2], o.roof, [0, 2.7, d / 2 + 0.62]);
  m.cap("box", [2.1, 0.16, 1.1], [0, 2.77, d / 2 + 0.62]);
  m.box([0.1, 2.5, 0.1], PAL.trim, [-0.98, 1.3, d / 2 + 1.1]);
  m.box([0.1, 2.5, 0.1], PAL.trim, [0.98, 1.3, d / 2 + 1.1]);
  m.win([0.18, 0.18, 0.1], 0xfff1c0, [0.7, 2.45, d / 2 + 0.1]);
  m.pop();
  const gp = new THREE.Vector3(x, 2.45, z).add(new THREE.Vector3(Math.sin(ry) * (d / 2 + 0.2) + Math.cos(ry) * 0.7, 0, Math.cos(ry) * (d / 2 + 0.2) - Math.sin(ry) * 0.7));
  k.glows.push([gp.x, gp.y, gp.z, 1.3]);
  return { door: new THREE.Vector3(x + Math.sin(ry) * (d / 2 + 0.06) , 0, z + Math.cos(ry) * (d / 2 + 0.06)), front: new THREE.Vector3(x + Math.sin(ry) * (d / 2 + 1.8), 0, z + Math.cos(ry) * (d / 2 + 1.8)) };
}

/** Openable door (hinge on the left as seen from the front). Add to the scene at the house door. */
export function makeDoor(color = 0xc4553d) {
  const pivot = new THREE.Group();
  const g = new Mesher().rbox([0.9, 2.05, 0.08], color, [0.45, 1.03, 0], 0.03).sph([0.09, 0.09, 0.09], 0xf3d27a, [0.78, 1.0, 0.07]).box([0.55, 0.7, 0.02], new THREE.Color(color).multiplyScalar(0.85).getHex(), [0.45, 1.4, 0.05]).box([0.55, 0.7, 0.02], new THREE.Color(color).multiplyScalar(0.85).getHex(), [0.45, 0.55, 0.05]);
  pivot.add(g.build(M.char));
  return pivot;
}

export function shop(k: Kit, x: number, z: number, ry: number, o: { wall: number; roof: number; awning: [number, number]; w?: number }) {
  const m = k.m;
  const w = o.w ?? 8,
    d = 6,
    h = 3.8;
  m.push(x, 0, z, ry);
  m.box([w + 0.15, 0.4, d + 0.15], 0x8b93a1, [0, 0.2, 0]);
  m.box([w, h, d], o.wall, [0, h / 2, 0]);
  m.box([w + 0.5, 0.35, d + 0.5], o.roof, [0, h + 0.15, 0]);
  m.cap("box", [w + 0.4, 0.3, d + 0.4], [0, h + 0.32, 0]);
  m.box([w * 0.7, 1.9, 0.14], 0x4a525e, [-w * 0.1, 1.6, d / 2 + 0.0]);
  m.win([w * 0.7 - 0.3, 1.65, 0.06], 0xffe1a0, [-w * 0.1, 1.6, d / 2 + 0.06]);
  m.box([w * 0.7, 0.08, 0.1], PAL.trim, [-w * 0.1, 1.6, d / 2 + 0.1]);
  m.box([1.2, 2.3, 0.14], PAL.trim, [w * 0.33, 1.15, d / 2 + 0.02]);
  m.win([0.95, 2.1, 0.06], 0xffd890, [w * 0.33, 1.05, d / 2 + 0.06]);
  // striped awning
  const n = 10,
    aw = (w * 0.9) / n;
  for (let i = 0; i < n; i++) m.box([aw, 0.1, 1.7], o.awning[i % 2], [-w * 0.45 + aw * (i + 0.5), 3.05 - 0.0, d / 2 + 0.9], [0.22, 0, 0]);
  m.cap("box", [w * 0.9, 0.14, 1.6], [0, 3.1, d / 2 + 0.9], [0.22, 0, 0]);
  m.box([w * 0.9, 0.4, 0.06], o.awning[0], [0, 2.68, d / 2 + 1.72]);
  for (const s of [-1, 1]) m.box([0.1, 2.9, 0.1], 0xdfe5ec, [s * w * 0.42, 1.45, d / 2 + 1.7]);
  m.pop();
  return { front: new THREE.Vector3(x + Math.sin(ry) * (d / 2 + 2.6), 0, z + Math.cos(ry) * (d / 2 + 2.6)) };
}

export function shelterBuilding(k: Kit, x: number, z: number, ry: number) {
  const m = k.m;
  const w = 15,
    d = 8,
    h = 4.2;
  m.push(x, 0, z, ry);
  m.box([w + 0.3, 0.5, d + 0.3], 0x8b93a1, [0, 0.25, 0]);
  m.box([w, h, d], 0xf4e4c1, [0, h / 2, 0]);
  m.box([w + 0.8, 0.3, d + 0.8], 0xd9573f, [0, h + 0.15, 0]);
  m.prism(w + 0.8, d + 0.8, 1.5, 0xd9573f, [0, h + 0.25, 0]);
  m.cap("box", [w + 0.6, 0.25, d + 0.6], [0, h + 0.3, 0]);
  const a = Math.atan2(1.5, (d + 0.8) / 2);
  for (const s of [1, -1]) m.cap("box", [w + 0.7, 0.3, (d + 0.8) / 2 / Math.cos(a)], [0, h + 0.25 + 1.5 / 2 + 0.05, (s * (d + 0.8)) / 4], [s * a, 0, 0]);
  // big windows
  for (const wx of [-5.4, -3.3, 3.3, 5.4]) {
    m.box([1.5, 1.7, 0.1], PAL.trim, [wx, 2.3, d / 2 + 0.01]);
    m.win([1.28, 1.48, 0.06], 0xffcf7a, [wx, 2.3, d / 2 + 0.06]);
    m.box([1.7, 0.1, 0.3], PAL.trim, [wx, 1.4, d / 2 + 0.1]);
    m.cap("box", [1.6, 0.14, 0.32], [wx, 1.46, d / 2 + 0.12]);
  }
  // doorway
  m.box([3.3, 3.0, 0.2], PAL.trim, [0, 1.5, d / 2 + 0.02]);
  m.win([2.9, 2.75, 0.06], 0xffcf80, [0, 1.38, d / 2 + 0.1]);
  m.box([4.2, 0.18, 1.8], 0xd9573f, [0, 3.35, d / 2 + 0.95]);
  m.cap("box", [4.1, 0.2, 1.7], [0, 3.44, d / 2 + 0.95]);
  m.box([0.14, 3.3, 0.14], PAL.trim, [-1.95, 1.65, d / 2 + 1.7]);
  m.box([0.14, 3.3, 0.14], PAL.trim, [1.95, 1.65, d / 2 + 1.7]);
  // steps + ramp
  m.box([4.6, 0.18, 1.4], PAL.stone, [0, 0.09, d / 2 + 0.85]);
  m.cap("box", [4.5, 0.1, 1.3], [0, 0.18, d / 2 + 0.9]);
  // red cross sign board
  m.box([1.6, 1.0, 0.1], PAL.trim, [0, 4.1 + 0.6, d / 2 + 0.06]);
  m.box([0.7, 0.2, 0.12], 0xe0463f, [0, 4.7, d / 2 + 0.12]);
  m.box([0.2, 0.7, 0.12], 0xe0463f, [0, 4.7, d / 2 + 0.12]);
  m.pop();
  const f = new THREE.Vector3(x + Math.sin(ry) * (d / 2 + 3.2), 0, z + Math.cos(ry) * (d / 2 + 3.2));
  const door = new THREE.Vector3(x + Math.sin(ry) * (d / 2 + 0.3), 0, z + Math.cos(ry) * (d / 2 + 0.3));
  const gp = k.at(x, 3.0, z).add(new THREE.Vector3(Math.sin(ry) * (d / 2 + 1.4), 0, Math.cos(ry) * (d / 2 + 1.4)));
  k.glows.push([gp.x, gp.y, gp.z, 5]);
  return { front: f, door };
}

// ---------------------------------------------------------------- street furniture
export function lampPost(k: Kit, x: number, z: number, ry = 0) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.cyl([0.2, 0.3, 0.2], 0x3b4a4a, [0, 0.15, 0]);
  m.cyl([0.12, 4.0, 0.12], 0x3f4f50, [0, 2.1, 0]);
  m.box([0.9, 0.09, 0.09], 0x3f4f50, [0.4, 4.1, 0]);
  m.rbox([0.5, 0.15, 0.3], 0x354343, [0.85, 4.12, 0], 0.05);
  m.win([0.36, 0.06, 0.2], 0xffe6a8, [0.85, 4.02, 0]);
  m.cap("dome", [0.62, 0.22, 0.4], [0.85, 4.19, 0]);
  m.pop();
  const q = new THREE.Vector3(0.85, 3.95, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, ry).add(new THREE.Vector3(x, 0, z));
  k.glows.push([q.x, q.y, q.z, 3.4]);
}
export function fence(k: Kit, x: number, z: number, len: number, ry = 0, col = 0xf1ece0) {
  const m = k.m;
  m.push(x, 0, z, ry);
  for (let i = 0; i <= len; i += 0.55) m.box([0.12, 0.95, 0.06], col, [-len / 2 + i, 0.48, 0]);
  m.box([len, 0.08, 0.05], col, [0, 0.35, 0.04]);
  m.box([len, 0.08, 0.05], col, [0, 0.72, 0.04]);
  m.cap("box", [len, 0.1, 0.12], [0, 0.95, 0]);
  m.pop();
}
export function bench(k: Kit, x: number, z: number, ry = 0) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.box([1.8, 0.08, 0.5], 0xa5703f, [0, 0.5, 0]);
  m.box([1.8, 0.5, 0.07], 0xa5703f, [0, 0.8, -0.24], [-0.15, 0, 0]);
  for (const s of [-1, 1]) m.box([0.08, 0.5, 0.5], 0x30363f, [s * 0.8, 0.25, 0]);
  m.cap("box", [1.75, 0.1, 0.46], [0, 0.54, 0.02]);
  m.cap("box", [1.75, 0.08, 0.09], [0, 1.03, -0.28], [-0.15, 0, 0]);
  m.pop();
}
export function mailbox(k: Kit, x: number, z: number, ry = 0) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.box([0.1, 1.0, 0.1], 0x6b4a2f, [0, 0.5, 0]);
  m.rbox([0.4, 0.3, 0.55], 0x3f6fa8, [0, 1.1, 0], 0.08);
  m.box([0.04, 0.18, 0.04], 0xe0463f, [0.22, 1.2, 0.1]);
  m.cap("dome", [0.42, 0.14, 0.58], [0, 1.25, 0]);
  m.pop();
}
export function snowman(k: Kit, x: number, z: number, ry = 0) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.sph([1.1, 0.9, 1.1], 0xf4f8ff, [0, 0.42, 0]);
  m.sph([0.8, 0.7, 0.8], 0xf4f8ff, [0, 1.12, 0]);
  m.sph([0.55, 0.5, 0.55], 0xf4f8ff, [0, 1.6, 0]);
  m.cone([0.1, 0.3, 0.1], 0xff8a2a, [0, 1.6, 0.34], [Math.PI / 2, 0, 0]);
  m.sph([0.07, 0.07, 0.07], 0x222, [-0.12, 1.68, 0.25]).sph([0.07, 0.07, 0.07], 0x222, [0.12, 1.68, 0.25]);
  m.cyl([0.5, 0.06, 0.5], 0x2b3a67, [0, 1.85, 0]).cyl([0.32, 0.26, 0.32], 0x2b3a67, [0, 1.99, 0]);
  m.cyl([0.62, 0.12, 0.62], 0xe0463f, [0, 1.35, 0]);
  m.pop();
}
export function crate(k: Kit, x: number, y: number, z: number, ry = 0, col = 0xc8894e, s = 1) {
  k.m.push(x, y, z, ry, s);
  k.m.rbox([0.8, 0.55, 0.6], col, [0, 0.275, 0], 0.04);
  k.m.box([0.82, 0.08, 0.62], new THREE.Color(col).multiplyScalar(0.8).getHex(), [0, 0.3, 0]);
  k.m.box([0.2, 0.2, 0.03], 0xf4ead0, [0, 0.3, 0.31]);
  k.m.pop();
}
export function cone(k: Kit, x: number, z: number) {
  k.m.push(x, 0, z);
  k.m.cyl([0.5, 0.06, 0.5], 0x2c3038, [0, 0.03, 0]).cone([0.42, 0.7, 0.42], 0xff7a1a, [0, 0.4, 0]).cyl([0.3, 0.1, 0.3], 0xffffff, [0, 0.4, 0]);
  k.m.cap("cone", [0.2, 0.2, 0.2], [0, 0.65, 0]);
  k.m.pop();
}
export function barrier(k: Kit, x: number, z: number, ry = 0, len = 3) {
  const m = k.m;
  m.push(x, 0, z, ry);
  for (const s of [-1, 1]) m.box([0.1, 1.0, 0.5], 0x4a4f58, [s * (len / 2 - 0.2), 0.5, 0]);
  for (let i = 0; i < 6; i++) m.box([len / 6, 0.28, 0.06], i % 2 ? 0xffffff : 0xe8452c, [-len / 2 + (len / 6) * (i + 0.5), 0.88, 0]).box([len / 6, 0.28, 0.06], i % 2 ? 0xe8452c : 0xffffff, [-len / 2 + (len / 6) * (i + 0.5), 0.5, 0]);
  m.cap("box", [len, 0.1, 0.1], [0, 1.02, 0]);
  m.pop();
}
export function utilityPole(k: Kit, x: number, z: number, ry = 0, h = 7.5) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.cyl([0.28, h, 0.28], 0x6b4f35, [0, h / 2, 0]);
  m.box([0.14, 0.14, 2.4], 0x5a432d, [0, h - 0.5, 0]).box([0.14, 0.14, 1.8], 0x5a432d, [0, h - 1.5, 0]);
  for (const zz of [-1.0, 0, 1.0]) m.cyl([0.1, 0.25, 0.1], 0xcfd6e4, [0, h - 0.3, zz]);
  m.cap("box", [0.3, 0.14, 2.5], [0, h - 0.43, 0]);
  m.pop();
}
export function wire(k: Kit, a: V3, b: V3, sag = 0.4, col = 0x20242c) {
  const n = 6;
  let prev = new THREE.Vector3(...a);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const p = new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t);
    const mid = prev.clone().add(p).multiplyScalar(0.5),
      dir = p.clone().sub(prev),
      len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    k.m.box([0.05, 0.05, len + 0.02], col, [mid.x, mid.y, mid.z], [e.x, e.y, e.z]);
    prev = p;
  }
}
export function bush(k: Kit, x: number, z: number, s = 1, col = 0x3f7a58) {
  k.m.push(x, 0, z, 0, s);
  k.m.sph([1.2, 0.9, 1.0], col, [0, 0.4, 0]).sph([0.8, 0.7, 0.7], col, [0.6, 0.3, 0.2]);
  k.m.cap("dome", [1.1, 0.4, 0.9], [0, 0.65, 0]);
  k.m.pop();
}
export function roadSign(k: Kit, x: number, z: number, ry: number, text: string[], bg = "#e8452c", fg = "#fff", w = 1.7, h = 1.1) {
  const g = sign(text, w, h, bg, fg, (c, W, H) => {
    c.strokeStyle = fg;
    c.lineWidth = 12;
    c.strokeRect(10, 10, W - 20, H - 20);
  });
  g.position.set(x, 2.1 + h / 2, z);
  g.rotation.y = ry;
  const post = new Mesher().box([0.12, 2.8, 0.12], 0x59606b, [0, 1.4, -0.08]);
  const pg = post.build();
  pg.position.set(x + Math.sin(ry) * -0.08, 0, z + Math.cos(ry) * -0.08);
  pg.rotation.y = ry;
  k.group.add(g, pg);
  return g;
}

// ---------------------------------------------------------------- town fillers
/** Populate a street with houses, trees, lamps, fences. Row z = ±rowZ facing the road along X. */
export function townRow(k: Kit, o: { x0: number; x1: number; rowZ: number; seed: number; skip?: [number, number][]; lit?: number; gap?: number }) {
  const r = rnd(o.seed);
  const side = o.rowZ < 0 ? 1 : -1; // faces the road
  let x = o.x0;
  const out: { x: number; z: number; ry: number }[] = [];
  while (x < o.x1) {
    const w = 5 + r() * 2.2;
    const cx = x + w / 2;
    if (!o.skip?.some(([a, b]) => cx > a - w / 2 && cx < b + w / 2)) {
      const wall = PAL.walls[Math.floor(r() * PAL.walls.length)],
        roof = PAL.roofs[Math.floor(r() * PAL.roofs.length)];
      const ry = side === 1 ? 0 : Math.PI;
      house(k, cx, o.rowZ + (r() - 0.5) * 1.2, ry, { w, d: 4.6 + r() * 1.2, h: 2.9 + r() * 0.5, wall, roof, lit: o.lit ?? Math.floor(r() * 8), rise: 1.5 + r() * 0.6 });
      out.push({ x: cx, z: o.rowZ, ry });
      fence(k, cx, o.rowZ + side * 5.9, w - 0.6, 0);
      if (r() > 0.5) mailbox(k, cx + w / 2 - 0.5, o.rowZ + side * 6.4, 0);
      if (r() > 0.6) bush(k, cx - w / 2 + 0.6, o.rowZ + side * 3.5, 0.8 + r() * 0.4);
    }
    x += w + (o.gap ?? 1.4) + r() * 1.8;
  }
  return out;
}
export function scatterTrees(k: Kit, o: { x0: number; x1: number; z0: number; z1: number; n: number; seed: number; avoid?: (x: number, z: number) => boolean }) {
  const r = rnd(o.seed);
  for (let i = 0; i < o.n; i++) {
    const x = o.x0 + r() * (o.x1 - o.x0),
      z = o.z0 + r() * (o.z1 - o.z0);
    if (o.avoid?.(x, z)) continue;
    k.trees.push([x, z, 0.9 + r() * 0.9]);
  }
}

// ---------------------------------------------------------------- interiors
export function room(k: Kit, o: { w: number; d: number; h: number; wall: number; floor: number; trim?: number; winX?: number; winW?: number }) {
  const { w, d, h } = o;
  const m = k.m;
  const t = o.trim ?? 0xfff6e8,
    wx = o.winX ?? 0,
    ww = o.winW ?? 2.6;
  const wy0 = 0.95,
    wy1 = 2.5;
  m.box([w + 1, 0.3, d + 1], o.floor, [0, -0.15, 0]);
  // rug-ish floor border
  m.box([w, 0.02, d], new THREE.Color(o.floor).multiplyScalar(1.08).getHex(), [0, 0.005, 0]);
  // back wall around window
  const bz = -d / 2;
  m.box([wx - ww / 2 + w / 2, h, 0.3], o.wall, [(-w / 2 + (wx - ww / 2)) / 2, h / 2, bz]);
  m.box([w / 2 - (wx + ww / 2), h, 0.3], o.wall, [((wx + ww / 2) + w / 2) / 2, h / 2, bz]);
  m.box([ww, wy0, 0.3], o.wall, [wx, wy0 / 2, bz]);
  m.box([ww, h - wy1, 0.3], o.wall, [wx, (h + wy1) / 2, bz]);
  // window frame + sill
  m.box([ww + 0.2, 0.12, 0.36], t, [wx, wy1, bz]).box([0.12, wy1 - wy0, 0.36], t, [wx - ww / 2, (wy0 + wy1) / 2, bz]).box([0.12, wy1 - wy0, 0.36], t, [wx + ww / 2, (wy0 + wy1) / 2, bz]);
  m.box([0.08, wy1 - wy0, 0.1], t, [wx, (wy0 + wy1) / 2, bz]).box([ww, 0.08, 0.1], t, [wx, (wy0 + wy1) / 2, bz]);
  m.box([ww + 0.4, 0.1, 0.6], t, [wx, wy0, bz - 0.1]);
  m.cap("box", [ww + 0.3, 0.16, 0.5], [wx, wy0 + 0.05, bz - 0.2]);
  // side walls
  m.box([0.3, h, d], o.wall, [-w / 2, h / 2, 0]);
  m.box([0.3, h, d], o.wall, [w / 2, h / 2, 0]);
  // baseboards
  m.box([w, 0.16, 0.08], t, [0, 0.08, bz + 0.19]);
  m.box([0.08, 0.16, d], t, [-w / 2 + 0.19, 0.08, 0]).box([0.08, 0.16, d], t, [w / 2 - 0.19, 0.08, 0]);
  // curtains
  const cc = new THREE.Color(o.wall).offsetHSL(0.5, 0.1, -0.12).getHex();
  m.box([0.5, 1.9, 0.12], cc, [wx - ww / 2 - 0.2, 1.65, bz + 0.25]).box([0.5, 1.9, 0.12], cc, [wx + ww / 2 + 0.2, 1.65, bz + 0.25]).cyl([0.05, ww + 1.4, 0.05], 0x6b4a2f, [wx, 2.65, bz + 0.25], [0, 0, Math.PI / 2]);
  // outside ground (visible through the window)
  k.g.box([160, 0.5, 160], 0x9ab08a, [0, -0.55, 0]);
}
export function sofa(k: Kit, x: number, z: number, ry: number, col = 0x5b7fb8, w = 2.8) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.rbox([w, 0.34, 0.95], col, [0, 0.3, 0], 0.1);
  m.rbox([w, 0.62, 0.28], col, [0, 0.7, -0.38], 0.1);
  for (const s of [-1, 1]) m.rbox([0.26, 0.6, 0.95], col, [s * (w / 2 - 0.13), 0.5, 0], 0.1);
  m.rbox([w - 0.6, 0.12, 0.7], new THREE.Color(col).multiplyScalar(1.15).getHex(), [0, 0.5, 0.05], 0.05);
  m.rbox([0.45, 0.4, 0.14], 0xf4c95d, [-w * 0.28, 0.75, -0.18], 0.06, [0.2, 0.2, 0.1]);
  for (const s of [-1, 1]) for (const zz of [-0.35, 0.35]) m.cyl([0.08, 0.14, 0.08], 0x4a3524, [s * (w / 2 - 0.12), 0.07, zz]);
  m.pop();
}
export function armchair(k: Kit, x: number, z: number, ry: number, col = 0xd9805f) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.rbox([1.0, 0.34, 0.95], col, [0, 0.3, 0], 0.1).rbox([1.0, 0.62, 0.25], col, [0, 0.7, -0.38], 0.1);
  for (const s of [-1, 1]) m.rbox([0.2, 0.55, 0.95], col, [s * 0.5, 0.48, 0], 0.08);
  m.pop();
}
export function table(k: Kit, x: number, z: number, w = 1.4, d = 0.8, h = 0.5, col = 0xb07b4a, ry = 0) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.rbox([w, 0.07, d], col, [0, h, 0], 0.03);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box([0.08, h, 0.08], 0x6b4a2f, [sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08)]);
  m.pop();
}
export function rug(k: Kit, x: number, z: number, w: number, d: number, col: number, ry = 0) {
  k.m.push(x, 0.015, z, ry);
  k.m.rbox([w, 0.03, d], col, [0, 0, 0], 0.015).rbox([w - 0.4, 0.035, d - 0.4], new THREE.Color(col).offsetHSL(0.02, 0, 0.12).getHex(), [0, 0, 0], 0.015);
  k.m.pop();
}
export function floorLamp(k: Kit, x: number, z: number, lit = true) {
  const m = k.m;
  m.push(x, 0, z);
  m.cyl([0.3, 0.05, 0.3], 0x3b3340, [0, 0.025, 0]).cyl([0.05, 1.5, 0.05], 0x3b3340, [0, 0.8, 0]);
  m.cone([0.5, 0.45, 0.5], lit ? 0xffe4a3 : 0xb7a98c, [0, 1.62, 0]);
  if (lit) m.win([0.3, 0.3, 0.3], 0xfff0c0, [0, 1.6, 0]);
  m.pop();
  if (lit) {
    const p = k.at(x, 1.6, z);
    k.glows.push([p.x, p.y, p.z, 2.4]);
  }
}
export function bookshelf(k: Kit, x: number, z: number, ry = 0, w = 2.0, h = 2.2) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.box([w, h, 0.45], 0x8a5a3c, [0, h / 2, 0]);
  const r = rnd(Math.floor(x * 10 + z));
  for (let row = 0; row < 4; row++) {
    const y = 0.3 + row * (h - 0.4) / 4;
    m.box([w - 0.1, 0.05, 0.47], 0x6b4328, [0, y, 0.01]);
    let bx = -w / 2 + 0.12;
    while (bx < w / 2 - 0.2) {
      const bw = 0.07 + r() * 0.1;
      m.box([bw, 0.3 + r() * 0.12, 0.3], [0xd9573f, 0x3f6fa8, 0xf0c04a, 0x3f7a58, 0x8a5a9a][Math.floor(r() * 5)], [bx + bw / 2, y + 0.2, 0.08]);
      bx += bw + 0.01;
    }
  }
  m.pop();
}
export function plant(k: Kit, x: number, z: number, s = 1) {
  k.m.push(x, 0, z, 0, s);
  k.m.cyl([0.4, 0.4, 0.4], 0xc4553d, [0, 0.2, 0]).sph([0.7, 0.8, 0.7], 0x3f9a5a, [0, 0.85, 0]).sph([0.5, 0.6, 0.5], 0x4aae68, [0.2, 1.2, 0.1]);
  k.m.pop();
}
export function heater(k: Kit, x: number, z: number, ry = 0, on = true) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.rbox([0.9, 0.7, 0.3], 0xe4e9ef, [0, 0.4, 0], 0.06).box([0.7, 0.4, 0.06], 0x2b2f38, [0, 0.45, 0.16]);
  for (let i = 0; i < 4; i++) m.win([0.62, 0.03, 0.04], on ? 0xff7a2a : 0x555, [0, 0.32 + i * 0.1, 0.17]);
  m.cyl([0.1, 0.06, 0.1], 0x555, [-0.3, 0.03, 0]).cyl([0.1, 0.06, 0.1], 0x555, [0.3, 0.03, 0]);
  m.pop();
  if (on) {
    const p = k.at(x, 0.5, z);
    k.glows.push([p.x, p.y, p.z, 2.0]);
  }
}
export function kitchen(k: Kit, x: number, z: number) {
  const m = k.m;
  m.push(x, 0, z);
  m.box([4.6, 0.9, 0.7], 0xe9e2d4, [0, 0.45, 0]).box([4.7, 0.08, 0.78], 0x6b7b8c, [0, 0.93, 0.02]);
  for (let i = 0; i < 5; i++) m.box([0.03, 0.7, 0.02], 0x9a9488, [-1.8 + i * 0.9, 0.45, 0.36]);
  m.rbox([1.0, 2.0, 0.8], 0xd8e4ee, [3.0, 1.0, 0.05], 0.06).box([0.04, 0.6, 0.04], 0x8a9298, [3.4, 1.2, 0.5]);
  m.box([4.6, 0.04, 0.4], 0x8a5a3c, [0, 1.8, -0.2]).box([4.6, 0.04, 0.4], 0x8a5a3c, [0, 2.2, -0.2]);
  m.pop();
}
export function cot(k: Kit, x: number, z: number, ry = 0, blanket = 0xd9573f) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.rbox([0.9, 0.18, 2.0], 0x4a5568, [0, 0.35, 0], 0.04);
  m.rbox([0.86, 0.14, 1.4], blanket, [0, 0.5, 0.2], 0.05).rbox([0.6, 0.12, 0.4], 0xffffff, [0, 0.52, -0.75], 0.05);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box([0.05, 0.3, 0.05], 0x30363f, [sx * 0.4, 0.15, sz * 0.9]);
  m.pop();
}
export function tvStand(k: Kit, x: number, z: number, ry = 0) {
  const m = k.m;
  m.push(x, 0, z, ry);
  m.rbox([2.0, 0.5, 0.55], 0x8a5a3c, [0, 0.25, 0], 0.04);
  m.rbox([1.9, 1.1, 0.1], 0x1c1f27, [0, 1.15, 0], 0.04);
  m.pop();
}

// ---------------------------------------------------------------- vehicles
export interface CarO {
  color?: number;
  kind?: "sedan" | "van" | "police";
  lightbar?: boolean;
  stripe?: number;
}
const carGeoCache = new Map<string, THREE.BufferGeometry>();
function extrudeProfile(key: string, pts: [number, number][], width: number, bevel = 0.1) {
  const ck = key + width + bevel;
  let g = carGeoCache.get(ck);
  if (!g) {
    const s = new THREE.Shape();
    pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
    g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, steps: 1 });
    g.rotateY(-Math.PI / 2);
    g.translate(width / 2, 0, 0);
    g.computeVertexNormals();
    carGeoCache.set(ck, g);
  }
  return g;
}
let wheelGeo: THREE.BufferGeometry | null = null;
function getWheelGeo() {
  if (wheelGeo) return wheelGeo;
  const w = new Mesher();
  w.cyl([0.74, 0.26, 0.74], 0x1f222a, [0, 0, 0], [0, 0, Math.PI / 2]);
  w.cyl([0.64, 0.28, 0.64], 0x2a2e38, [0, 0, 0], [0, 0, Math.PI / 2]);
  w.cyl([0.44, 0.285, 0.44], 0xd7dee8, [0, 0, 0], [0, 0, Math.PI / 2]);
  w.cyl([0.3, 0.3, 0.3], 0x59616e, [0, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 5; i++) w.box([0.29, 0.06, 0.4], 0xaab3c0, [0, 0, 0], [(i * Math.PI) / 5, 0, 0]);
  w.cyl([0.12, 0.31, 0.12], 0xeef2f7, [0, 0, 0], [0, 0, Math.PI / 2]);
  wheelGeo = (w.build(M.char).children[0] as THREE.Mesh).geometry;
  wheelGeo.userData.shared = true;
  return wheelGeo;
}

export interface Car extends THREE.Group {
  wheels: THREE.Group[];
  front: THREE.Group[];
  flash: THREE.Mesh[];
  setLights(on: boolean): void;
}
export function makeCar(o: CarO = {}): Car {
  const kind = o.kind ?? "sedan";
  const col = o.color ?? (kind === "police" ? 0xf4f7fb : 0xe2503d);
  const dark = new THREE.Color(col).multiplyScalar(0.55).getHex();
  const car = new THREE.Group() as Car;
  const m = new Mesher();
  const van = kind === "van";
  const W = 1.5;
  let R = 0.37;
  if (!van) {
    const body: [number, number][] = [[-2.0, 0.32], [-2.0, 0.82], [-1.8, 0.92], [-1.25, 0.95], [-0.8, 1.4], [0.4, 1.4], [0.95, 0.95], [1.7, 0.88], [2.0, 0.72], [2.0, 0.32]];
    m.geo(extrudeProfile("sedan", body, W), col);
    // side windows + pillar
    const win: [number, number][] = [[-1.0, 0.99], [-0.74, 1.34], [0.36, 1.34], [0.82, 0.99]];
    m.geo(extrudeProfile("sedanwin", win, 1.72, 0), 0x2a3e52);
    m.box([1.76, 0.4, 0.07], col, [0, 1.17, -0.2]);
    const slab = (p1: [number, number], p2: [number, number], out: [number, number], width: number, th: number, c: number) => {
      const dz = p2[0] - p1[0],
        dy = p2[1] - p1[1],
        len = Math.hypot(dz, dy);
      const th0 = Math.atan2(dz, dy);
      m.box([width, len, th], c, [0, (p1[1] + p2[1]) / 2 + out[1] * 0.02, (p1[0] + p2[0]) / 2 + out[0] * 0.02], [th0, 0, 0]);
    };
    slab([0.97, 0.97], [0.44, 1.38], [0.62, 0.78], 1.5, 0.03, 0x2a3e52);
    slab([-1.22, 0.97], [-0.82, 1.38], [-0.7, 0.7], 1.5, 0.03, 0x2a3e52);
    // snow
    m.cap("dome", [1.45, 0.4, 1.55], [0, 1.4, -0.18]);
    m.cap("dome", [1.5, 0.34, 1.3], [0, 0.9, 1.32]);
    m.cap("dome", [1.5, 0.3, 0.95], [0, 0.9, -1.55]);
    m.cap("box", [1.4, 0.06, 0.55], [0, 1.0, 0.78], [0.62, 0, 0]);
    m.cap("box", [1.4, 0.05, 0.4], [0, 1.1, -1.05], [-0.7, 0, 0]);
    m.rbox([1.74, 0.16, 3.9], 0x2a2f3a, [0, 0.36, 0], 0.05);
    m.rbox([1.7, 0.2, 0.2], 0x3d4350, [0, 0.42, 2.04], 0.06).rbox([1.7, 0.2, 0.2], 0x3d4350, [0, 0.42, -2.04], 0.06);
    m.box([0.9, 0.2, 0.05], 0x1a1d24, [0, 0.62, 2.0]);
    m.win([0.3, 0.14, 0.06], 0xfff4cc, [0.6, 0.72, 1.98]).win([0.3, 0.14, 0.06], 0xfff4cc, [-0.6, 0.72, 1.98]);
    m.win([0.3, 0.12, 0.06], 0xff4a3a, [0.62, 0.78, -2.0]).win([0.3, 0.12, 0.06], 0xff4a3a, [-0.62, 0.78, -2.0]);
    for (const s of [-1, 1]) {
      m.rbox([0.1, 0.11, 0.18], col, [s * 0.95, 1.04, 0.62], 0.03).box([0.14, 0.04, 0.04], dark, [s * 0.88, 1.0, 0.6]);
      m.box([0.012, 0.6, 0.02], 0x1a1d24, [s * 0.865, 0.62, 0.78]).box([0.012, 0.6, 0.02], 0x1a1d24, [s * 0.865, 0.62, -0.62]).box([0.012, 0.02, 1.4], 0x1a1d24, [s * 0.865, 0.34, 0.08]);
      m.box([0.03, 0.04, 0.2], 0xe9eef4, [s * 0.87, 0.93, 0.35]).box([0.03, 0.04, 0.2], 0xe9eef4, [s * 0.87, 0.93, -0.85]);
      m.cyl([0.92, 0.04, 0.92], 0x14161c, [s * 0.86, 0.37, 1.3], [0, 0, Math.PI / 2]).cyl([0.92, 0.04, 0.92], 0x14161c, [s * 0.86, 0.37, -1.3], [0, 0, Math.PI / 2]);
    }
    if (o.stripe) m.box([1.52, 0.02, 3.2], o.stripe, [0, 0.935, -0.2]).box([0.02, 0.2, 3.6], o.stripe, [0.86, 0.62, 0]).box([0.02, 0.2, 3.6], o.stripe, [-0.86, 0.62, 0]);
    if (kind === "police") m.box([1.74, 0.22, 3.7], 0x2a4a9a, [0, 0.55, 0]).box([1.52, 0.02, 0.9], 0x2a4a9a, [0, 0.94, 1.3]);
  } else {
    R = 0.4;
    const body: [number, number][] = [[-2.3, 0.32], [-2.3, 1.95], [-2.1, 2.15], [0.8, 2.15], [1.4, 1.45], [2.2, 1.05], [2.3, 0.85], [2.3, 0.32]];
    m.geo(extrudeProfile("van", body, 1.6), col);
    m.geo(extrudeProfile("vanwin", [[0.95, 1.55], [1.28, 1.55], [0.92, 2.02]], 1.74, 0), 0x2a3e52);
    m.box([1.56, 0.65, 0.03], 0x2a3e52, [0, 1.76, 1.17], [0.62, 0, 0]);
    m.cap("dome", [1.6, 0.4, 3.0], [0, 2.15, -0.7]);
    m.rbox([1.74, 0.16, 4.3], 0x2a2f3a, [0, 0.36, 0], 0.05);
    m.rbox([1.7, 0.2, 0.2], 0x3d4350, [0, 0.45, 2.34], 0.06).rbox([1.7, 0.2, 0.2], 0x3d4350, [0, 0.45, -2.34], 0.06);
    m.win([0.3, 0.14, 0.06], 0xfff4cc, [0.6, 0.72, 2.28]).win([0.3, 0.14, 0.06], 0xfff4cc, [-0.6, 0.72, 2.28]);
    m.win([0.3, 0.3, 0.06], 0xff4a3a, [0.7, 1.0, -2.32]).win([0.3, 0.3, 0.06], 0xff4a3a, [-0.7, 1.0, -2.32]);
    for (const s of [-1, 1]) {
      m.box([0.012, 0.7, 0.02], 0x1a1d24, [s * 0.81, 1.0, 0.95]);
      m.cyl([1.0, 0.04, 1.0], 0x14161c, [s * 0.81, 0.4, 1.4], [0, 0, Math.PI / 2]).cyl([1.0, 0.04, 1.0], 0x14161c, [s * 0.81, 0.4, -1.3], [0, 0, Math.PI / 2]);
      m.rbox([0.1, 0.3, 0.14], 0x30363f, [s * 0.95, 1.5, 1.35], 0.03);
      if (o.stripe) m.box([0.02, 0.25, 3.0], o.stripe, [s * 0.81, 1.0, -0.8]).box([0.02, 0.6, 0.18], o.stripe, [s * 0.82, 1.35, -1.0]).box([0.02, 0.18, 0.6], o.stripe, [s * 0.82, 1.35, -1.0]);
    }
  }
  car.add(m.build(M.char));
  // wheels
  car.wheels = [];
  car.front = [];
  const wg = getWheelGeo();
  const wm = new THREE.MeshLambertMaterial({ vertexColors: true });
  const wz = van ? 1.45 : 1.3,
    wzb = van ? -1.3 : -1.3;
  for (const [sx, z, f] of [[1, wz, true], [-1, wz, true], [1, wzb, false], [-1, wzb, false]] as [number, number, boolean][]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.78, R, z);
    const spin = new THREE.Group();
    const mesh = new THREE.Mesh(wg, wm);
    mesh.scale.setScalar(R / 0.37);
    spin.add(mesh);
    pivot.add(spin);
    car.add(pivot);
    car.wheels.push(spin);
    if (f) car.front.push(pivot);
  }
  car.add(blobShadow(van ? 2.9 : 2.5, 0.45).translateZ(0));
  car.children[car.children.length - 1].scale.set(2.2, 4.6, 1);
  // light bar
  car.flash = [];
  if (o.lightbar || kind === "police" || (van && o.stripe)) {
    const y = van ? 2.4 : 1.52;
    const a = new THREE.Mesh(UG.box, basic(0xff3030)),
      b = new THREE.Mesh(UG.box, basic(0x3070ff));
    a.scale.set(0.4, 0.14, 0.2);
    b.scale.set(0.4, 0.14, 0.2);
    a.position.set(0.25, y, van ? 0.9 : -0.2);
    b.position.set(-0.25, y, van ? 0.9 : -0.2);
    const base = new THREE.Mesh(UG.box, solid(0x20242c));
    base.scale.set(1.0, 0.08, 0.26);
    base.position.set(0, y - 0.08, van ? 0.9 : -0.2);
    car.add(a, b, base);
    car.flash = [a, b];
  }
  car.setLights = () => {};
  car.userData.R = R;
  return car;
}
export { disposeTree };
