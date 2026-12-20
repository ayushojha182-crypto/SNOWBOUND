import * as THREE from "three";
import type { Engine } from "./engine";
import { Stage, begin, finish, mkChar, cam, street } from "./stageKit";
import { Kit, makeCar, snowman, bench } from "./props";
import { L1, L2, L3, L4, L5, L6, L7, L8 } from "./stagesA";
import { L9, L10, L11, L12, L13, L14, L15 } from "./stagesB";

export type { Stage };
const builders = [L1, L2, L3, L4, L5, L6, L7, L8, L9, L10, L11, L12, L13, L14, L15];
export const buildStage = (E: Engine, idx: number): Stage => builders[idx](E);

/** Decorative scene behind the main menu. */
export function buildMenu(E: Engine) {
  begin(E, { light: "dusk", fall: 0.75, wind: 0.5, snow: [0.85, 0.85] });
  const k = new Kit();
  street(k, { seed: 7, trees: 34, lit: 0b111 });
  snowman(k, 5.5, -8.2);
  bench(k, -6, -4.8, 0);
  finish(E, k);
  const car = makeCar({ color: 0xe2503d });
  car.position.set(-8, 0, 2.2);
  car.rotation.y = Math.PI / 2;
  E.stage.add(car);
  const sam = mkChar(E, "sam", -1.4, -3.3, 0.35);
  const mia = mkChar(E, "mia", 0.2, -3.0, 0.0);
  const lena = mkChar(E, "lena", 1.8, -3.3, -0.35);
  sam.look(new THREE.Vector3(3, 1.6, 9));
  mia.look(new THREE.Vector3(3, 1.4, 9)).act("wave");
  lena.look(new THREE.Vector3(3, 1.6, 9));
  [sam, mia, lena].forEach((c) => c.emote("happy"));
  sam.act("talk", 4);
  cam(E, [4.2, 1.9, 5.6], [0.2, 1.4, -3.2], { cut: true, fov: 42, drift: 0.5, k: 1.2 });
  E.tick((_, t) => {
    if (Math.floor(t * 0.2) % 3 === 0) lena.act("wave", 2.5);
  });
}
