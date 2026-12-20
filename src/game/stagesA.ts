import * as THREE from "three";
import type { Engine } from "./engine";
import { Character, makeBox, makePhone, makeFlashlight } from "./character";
import { Mesher, M, UG, solid } from "./gfx";
import { Kit, makeCar, makeDoor, house, roadX, utilityPole, wire, barrier, roadSign, scatterTrees, ground, cone, sofa, table, rug, tvStand, bookshelf, plant, kitchen, shop, bench, snowman, fence, type Car } from "./props";
import { Stage, mkChar, begin, put, finish, cam, item, gas, flashing, drive, interior, snowWindow, street, ferry, fly, lampProp, label, bedProp } from "./stageKit";

const PI = Math.PI;
const follow = (E: Engine, o: THREE.Object3D, off: [number, number, number], look: [number, number, number] = [0, 1, 0]) => {
  const st = { on: true };
  E.tick(() => {
    if (!st.on) return;
    E.cpos.set(o.position.x + off[0], off[1], o.position.z + off[2]);
    E.clook.set(o.position.x + look[0], look[1], o.position.z + look[2]);
  });
  return st;
};
const openDoor = (E: Engine, d: THREE.Group, open = true, dir = 1) => E.tween(d.rotation, { y: open ? 1.6 * dir : 0 }, 0.9);
const setCar = (E: Engine, car: Car, x: number, z: number, ry: number) => {
  car.position.set(x, 0, z);
  car.rotation.y = ry;
  E.stage.add(car);
  return car;
};

// ============================================================ LEVEL 1
export function L1(E: Engine): Stage {
  begin(E, { light: "warmRoom", fall: 0.35, wind: 0.35, snow: [0, 0.16], warm: [0, 2.6, 0.5] });
  const k = new Kit();
  interior(k, { wall: 0xf0d9b9, floor: 0xb98a5a });
  tvStand(k, -4.05, -0.2, PI / 2);
  sofa(k, 1.9, 0.4, -PI / 2, 0x5b7fb8, 2.8);
  rug(k, -0.5, 0.4, 3.6, 2.8, 0xc9694f);
  table(k, -0.6, 0.4, 0.8, 1.4, 0.45, 0xb07b4a);
  bookshelf(k, 4.15, -1.7, -PI / 2);
  plant(k, -3.8, -3.0);
  finish(E, k);
  snowWindow(E);
  const lamp = lampProp(3.7, -3.0);
  E.stage.add(lamp.g);
  const tv = label(["⚠ STORM", "WARNING"], 1.7, 0.9, "#d6322e", "#ffffff", -3.97, 1.15, -0.2);
  tv.rotation.y = PI / 2;
  E.stage.add(tv);
  E.tick((_, t) => (tv.material as THREE.MeshBasicMaterial).color.setScalar(Math.floor(t * 2) % 2 ? 1 : 0.7));
  const sam = mkChar(E, "sam", 1.8, 0.95, -PI / 2, { indoor: true }).sitDown();
  const lena = mkChar(E, "lena", 1.8, -0.2, -PI / 2, { indoor: true }).sitDown();
  const mia = mkChar(E, "mia", -2.4, 1.7, -PI / 2, { indoor: true });
  [sam, lena, mia].forEach((c) => c.look(tv));
  const storm = async () => {
    E.setWeather({ fall: 1, wind: 1 });
    E.setLight("nightRoom");
    cam(E, [0.6, 1.9, 1.9], [0, 1.9, -3.5], { fov: 50 });
    E.sfx?.("wind");
    await E.wait(2.4);
  };
  const crew = () => cam(E, [2.8, 2.3, 5.4], [0.6, 1.0, 0.5]);
  return {
    intro: async () => {
      cam(E, [4.2, 3.0, 8.4], [-0.4, 1.1, 0.2], { cut: true, fov: 46 });
      await E.wait(0.9);
      mia.emote("surprised");
      mia.act("point", 3);
      await mia.say("Look! A winter storm warning for Pinevale!");
      sam.emote("worried");
      await sam.say("Heavy snow and strong wind are coming.");
      lena.emote("worried");
      lena.look(sam);
      sam.look(lena);
      crew();
      await lena.say("We have to decide what to do.");
    },
    best: async () => {
      const ph = sam.hold(makePhone());
      sam.look(null).emote("serious").act("read");
      await sam.say("First, let's read the official warning.");
      lena.emote("happy").look(null);
      await lena.say("Then we get ready together!");
      sam.act("read", false);
      ph.visible = false;
      sam.standUp();
      lena.standUp();
      const box = makeBox(0.5, 0.34, 0.4);
      box.position.set(3.0, 0.17, -2.4);
      E.stage.add(box);
      const water = item("water");
      water.position.set(-3.1, 0, -2.5);
      E.stage.add(water);
      const fl = item("flash");
      fl.position.set(3.4, 0.9, -1.0);
      E.stage.add(fl);
      cam(E, [3.8, 2.7, 6.6], [0.2, 0.9, -0.4]);
      mia.emote("happy").look(null);
      await Promise.all([
        ferry(E, lena, box, [2.5, -1.9], [0.2, -0.2], [-0.6, 0.6, 0.0]),
        ferry(E, mia, water, [-2.9, -2.1], [-1.6, 0.9], [-0.6, 0.5, 0.75]),
        ferry(E, sam, fl, [3.0, -1.1], [0.3, 0.9], [-0.6, 0.5, 0.35]),
      ]);
      [sam, lena, mia].forEach((c) => c.emote("happy"));
      mia.act("cheer", 1.5);
      await sam.say("Supplies, a light, and a plan. We're ready!");
      E.setWeather({ fall: 0.95, wind: 0.85 });
      E.setLight("nightRoom");
      await Promise.all([sam.walkTo(-0.9, -2.2), lena.walkTo(0.5, -2.3), mia.walkTo(-0.2, -1.7)]);
      await Promise.all([sam.faceYaw(PI), lena.faceYaw(PI), mia.faceYaw(PI)]);
      cam(E, [0.9, 1.8, 1.9], [0, 1.9, -3.5], { fov: 50 });
      [sam, lena, mia].forEach((c) => c.emote("relieved"));
      await lena.say("Let it snow. We're ready.");
      await E.wait(1);
    },
    bad: [
      async () => {
        sam.look(null).emote("neutral");
        await sam.say("Forecasts are often wrong. Let's relax.");
        lena.emote("happy");
        await storm();
        crew();
        sam.emote("surprised").bubble("❗", 2.4);
        await sam.say("It's snowing hard already!");
        lena.emote("worried").look(null);
        mia.emote("cold").act("shiver");
        await lena.say("And we have no supplies ready…");
      },
      async () => {
        const ph = sam.hold(makePhone());
        sam.look(null).act("read").emote("happy");
        await sam.say("A neighbor says the storm will miss us!");
        lena.emote("confused");
        await lena.say("Who told them that?");
        sam.act("read", false);
        ph.visible = false;
        await storm();
        crew();
        sam.emote("surprised").bubble("❗", 2.4);
        await sam.say("That message was wrong!");
        lena.emote("worried");
        mia.emote("cold").act("shiver");
        await lena.say("We should have checked first.");
      },
    ],
  };
}

// ============================================================ LEVEL 2
export function L2(E: Engine): Stage {
  begin(E, { light: "warmRoom", fall: 0.4, wind: 0.35, snow: [0.12, 0.3], warm: [0, 2.6, 0.5] });
  const k = new Kit();
  interior(k, { wall: 0xf6e2a8, floor: 0xd8c8a8, winX: 2.9, seed: 8 });
  kitchen(k, -2.2, -3.0);
  table(k, 0, 0.6, 2.8, 1.1, 0.8, 0xb07b4a);
  finish(E, k);
  snowWindow(E, 0.45, 2.9);
  const sam = mkChar(E, "sam", 0, -0.45, 0, { indoor: true });
  const lena = mkChar(E, "lena", -1.8, 0.6, PI / 2, { indoor: true });
  const mia = mkChar(E, "mia", 1.8, 0.7, -PI / 2, { indoor: true });
  const good = ["water", "water", "can", "can", "flash", "aid", "meds", "bank"];
  const fun = ["teddy", "choc", "candle", "candle", "choc"];
  const goodObjs = good.map((n, i) => {
    const o = item(n);
    o.position.set(-1.2 + i * 0.3, 0.835, 0.35 + (i % 2) * 0.35);
    E.stage.add(o);
    return o;
  });
  const funObjs = fun.map((n, i) => {
    const o = item(n);
    o.position.set(0.55 + (i % 3) * 0.3, 0.835, 0.35 + Math.floor(i / 3) * 0.4);
    E.stage.add(o);
    return o;
  });
  const lab = label(["Emergency kit?"], 1.6, 0.5, "#ffffff", "#223", 0, 1.9, 0.6);
  E.stage.add(lab);
  const bx = makeBox(1.0, 0.6, 0.7);
  bx.position.set(0.1, 0.3, 2.0);
  E.stage.add(bx);
  const toBox = (objs: THREE.Object3D[]) =>
    Promise.all(
      objs.map(async (o, i) => {
        await E.wait(i * 0.28);
        const a = o.position.clone();
        await E.anim(0.7, (t) => o.position.set(a.x + (0.1 - a.x) * t, a.y + (0.75 - a.y) * t + Math.sin(t * PI) * 0.7, a.z + (2.0 - a.z) * t), (t) => t);
        E.stage.remove(o);
      })
    );
  const stormIn = () => {
    E.setWeather({ fall: 1, wind: 0.9 });
    E.setLight("nightRoom");
  };
  return {
    intro: async () => {
      cam(E, [3.0, 2.8, 5.8], [0.2, 0.9, 0.4], { cut: true, fov: 46 });
      sam.look(lena);
      await E.wait(0.8);
      lena.emote("worried").look(sam);
      await lena.say("A big snowfall is coming. Let's pack an emergency kit.");
      sam.emote("serious").look(lab);
      sam.act("point", 3);
      await sam.say("We can only carry one box. What goes in?");
      mia.emote("confused").look(funObjs[0]);
      mia.act("think", 2.5);
      await mia.say("Hmm… I vote for the teddy bear!");
    },
    best: async () => {
      sam.look(null);
      lena.look(null).emote("happy");
      cam(E, [3.0, 2.8, 5.6], [0.3, 0.7, 1.0]);
      await toBox(goodObjs);
      lena.emote("happy");
      mia.emote("happy").act("cheer", 1.4);
      sam.emote("happy");
      await sam.say("Water, food, medicine, light and power!");
      stormIn();
      cam(E, [1.4, 1.9, 2.4], [2.9, 1.8, -3.5], { fov: 50 });
      sam.look(null);
      await E.wait(2.2);
      cam(E, [3.0, 2.8, 5.6], [0.3, 0.9, 0.8]);
      lena.emote("relieved");
      await lena.say("Good thing we packed early.");
    },
    bad: [
      async () => {
        lena.look(null);
        cam(E, [3.0, 2.8, 5.6], [0.3, 0.7, 1.0]);
        await toBox(funObjs);
        mia.emote("happy");
        await mia.say("Teddy and chocolate packed!");
        stormIn();
        E.setLight("dark");
        cam(E, [3.4, 3.0, 6.4], [0.2, 1.0, 0.5]);
        await E.wait(1.2);
        lena.emote("worried").bubble("❓", 2.4);
        sam.emote("worried").act("lookAround", 2);
        await lena.say("No water, no medicine, no flashlight…");
      },
      async () => {
        lena.look(null);
        sam.look(null);
        await sam.say("Let's wait and see how bad it gets.");
        stormIn();
        cam(E, [1.4, 1.9, 2.4], [2.9, 1.8, -3.5], { fov: 50 });
        await E.wait(1.8);
        cam(E, [3.7, 3.2, 7.0], [0.2, 0.9, 0.2]);
        sam.emote("surprised").bubble("❗", 2);
        lena.emote("worried");
        await sam.say("It's snowing hard! The shops will be packed!");
        await Promise.all([lena.walkTo(-1, 6.5, { run: true }), sam.walkTo(0.5, 6.5, { run: true }), mia.walkTo(1.2, 6.5, { run: true })]);
        await E.wait(0.6);
      },
    ],
  };
}

// ============================================================ LEVEL 3
export function L3(E: Engine): Stage {
  begin(E, { light: "nightRoom", fall: 0.6, wind: 0.5, snow: [0.3, 0.5], warm: [0, 2.6, -0.5] });
  const k = new Kit();
  interior(k, { wall: 0x6d86a8, floor: 0x7a5a42, seed: 13 });
  sofa(k, 0, -2.55, 0, 0xc9694f, 3.0);
  rug(k, 0, 0.2, 4.4, 3.2, 0x3f6a8f);
  table(k, 0, -0.35, 1.5, 0.8, 0.45, 0xb07b4a);
  bookshelf(k, -3.7, -3.0, 0, 1.6, 2.0);
  plant(k, 3.8, -3.0);
  finish(E, k);
  snowWindow(E);
  const lamp = lampProp(-3.6, -0.5);
  E.stage.add(lamp.g);
  const lamp2 = lampProp(3.6, -0.2);
  E.stage.add(lamp2.g);
  const sam = mkChar(E, "sam", -0.8, -2.25, 0, { indoor: true }).sitDown();
  const lena = mkChar(E, "lena", 0.8, -2.25, 0, { indoor: true }).sitDown();
  const mia = mkChar(E, "mia", -1.8, 0.6, 0.3, { indoor: true });
  const fl = item("flash");
  fl.position.set(0.3, 0.5, -0.35);
  E.stage.add(fl);
  const lantern = new Mesher().cyl([0.18, 0.1, 0.18], 0x30343e, [0, 0.05, 0]).cyl([0.16, 0.22, 0.16], 0xff9a30, [0, 0.21, 0]).cyl([0.2, 0.04, 0.2], 0x30343e, [0, 0.34, 0]).build(M.char);
  lantern.position.set(-0.4, 0.5, -0.35);
  lantern.visible = false;
  E.stage.add(lantern);
  const lights = (on: boolean) => {
    lamp.set(on);
    lamp2.set(on);
    E.setLight(on ? "nightRoom" : "dark");
  };
  return {
    intro: async () => {
      cam(E, [3.6, 2.7, 7.6], [0, 1.2, -1.2], { cut: true, fov: 46 });
      sam.look(lena);
      lena.look(sam);
      mia.look(lena);
      sam.emote("happy");
      await E.wait(1.0);
      await sam.say("What a cozy evening.");
      lights(false);
      E.sfx?.("power");
      sam.emote("surprised").look(null);
      lena.emote("surprised").look(null);
      mia.emote("worried").bubble("💡", 2.6);
      mia.look(lena);
      await E.wait(0.8);
      await lena.say("The power is out!");
      cam(E, [2.2, 2.2, 4.6], [0, 1.0, -1.2]);
      sam.emote("worried");
      await sam.say("The whole street is dark.");
    },
    best: async () => {
      cam(E, [2.4, 2.2, 4.4], [0, 1.0, -0.8]);
      sam.standUp();
      await sam.walkTo(0.4, -0.9);
      sam.look(null);
      const f = makeFlashlight();
      fl.visible = false;
      sam.hold(f);
      sam.act("hold");
      sam.emote("serious");
      await sam.say("Flashlights are safer than candles.");
      lantern.visible = true;
      E.warm.position.set(-0.4, 1.0, -0.2);
      E.setLight("lantern");
      const ph = lena.hold(makePhone());
      lena.act("read").emote("serious");
      await lena.say("I'll dim my phone and save the battery.");
      mia.emote("happy").look(lena);
      await lena.say("The power company says crews are working on it.");
      lena.emote("relieved");
      mia.emote("happy");
      await sam.say("Safe light, saved battery. We can wait.");
      ph.visible = true;
    },
    bad: [
      async () => {
        const candles = [0, 1, 2].map((i) => {
          const c = item("candle");
          c.position.set(-0.5 + i * 0.5, 0.5, -0.35 + (i % 2) * 0.2);
          E.stage.add(c);
          return c;
        });
        E.setLight("dark");
        cam(E, [2.4, 2.2, 4.4], [0, 1.0, -0.8]);
        sam.standUp();
        await sam.walkTo(0.4, -0.9);
        sam.look(null);
        sam.emote("serious");
        await sam.say("Candles for light, the stove for heat!");
        const gs = gas(E, 0.0, -0.6);
        gs.on = true;
        E.warm.position.set(0, 1.0, -0.4);
        E.setLight("lantern");
        await E.wait(1.2);
        lena.emote("dizzy").act("dizzy");
        mia.emote("dizzy").act("dizzy");
        sam.emote("dizzy").bubble("😵", 2.4);
        await lena.say("I smell fumes… I feel dizzy.");
        sam.act("dizzy", false);
        await sam.say("Put them out! Open a window!");
        gs.on = false;
        candles.forEach((c) => (c.visible = false));
      },
      async () => {
        cam(E, [2.2, 2.2, 4.6], [0, 1.0, -1.2]);
        const phs = [sam, lena].map((c) => c.hold(makePhone(0xbfe6ff)));
        sam.act("read").look(null);
        lena.act("read").look(null);
        await sam.say("Let's use the phone as a lamp and scroll for news.");
        await E.wait(1.6);
        sam.emote("surprised").bubble("🪫", 2.6);
        await sam.say("The battery just died!");
        phs.forEach((p) => ((p.userData.screen as THREE.Mesh).visible = false));
        sam.act("read", false);
        lena.act("read", false).emote("worried");
        mia.emote("worried");
        await lena.say("Now we can't call anyone if we need help.");
      },
    ],
  };
}

// ============================================================ LEVEL 4
export function L4(E: Engine): Stage {
  begin(E, { light: "storm", fall: 1, wind: 0.9, snow: [0.45, 0.7], fogK: 1.5 });
  const k = new Kit();
  ground(k, 170);
  roadX(k, -50, 50, 0, 7, true);
  k.r.box([4, 0.06, 40], 0x4b515d, [-3, 0.03, 23]);
  for (let z = 6; z < 40; z += 3.5) k.r.box([0.14, 0.01, 1.6], 0xf3e6a8, [-3, 0.065, z]);
  scatterTrees(k, { x0: -50, x1: 50, z0: -22, z1: -7, n: 55, seed: 21 });
  scatterTrees(k, { x0: -50, x1: 50, z0: 7, z1: 22, n: 55, seed: 22, avoid: (x, z) => Math.abs(x + 3) < 4 && z > 0 });
  scatterTrees(k, { x0: -9, x1: 3, z0: 8, z1: 40, n: 30, seed: 23, avoid: (x) => Math.abs(x + 3) < 3.2 });
  house(k, -14, -12, 0, { wall: 0xf2b49c, roof: 0x6b4c8a, lit: 7 });
  fence(k, -14, -5.8, 6, 0);
  [-18, 4, 26].forEach((x) => utilityPole(k, x, -5.3, 0));
  wire(k, [-18, 7, -5.3], [4, 7, -5.3], 0.6);
  wire(k, [4, 7, -5.3], [26, 7, -5.3], 0.6);
  barrier(k, 9.5, 0, PI / 2, 7);
  cone(k, 9.5, 3.9);
  cone(k, 9.5, -3.9);
  cone(k, 8.5, 2.5);
  roadSign(k, 9.6, -4.4, -PI / 2, ["ROAD", "CLOSED"], "#e8452c", "#ffffff");
  finish(E, k);
  const door = makeDoor(0xc4553d);
  put(E, door, -14.45, 0, -9.94);
  const car = setCar(E, makeCar({ color: 0x3f7ad8 }), -6.5, -1.8, PI / 2);
  const sam = mkChar(E, "sam", -3.6, 1.3, PI / 2);
  const reed = mkChar(E, "reed", 8.0, 2.3, -PI / 2);
  return {
    intro: async () => {
      cam(E, [0.5, 3.9, 14.5], [1, 1.1, 0], { cut: true, fov: 46 });
      sam.look(reed);
      await E.wait(1.0);
      sam.emote("worried");
      await sam.say("I need to get to the store across town.");
      reed.act("wave", 3).emote("serious");
      reed.look(sam);
      await reed.say("Road closed ahead! Heavy snow. Stay safe!");
      sam.act("think", 2.2);
      await E.wait(0.6);
    },
    best: async () => {
      const ph = sam.hold(makePhone());
      sam.look(null).act("read").emote("serious");
      await sam.say("The official road report says: closed.");
      sam.act("read", false);
      ph.visible = false;
      sam.emote("relieved");
      await sam.say("I'll stay home. It's not worth the risk.");
      reed.act("cheer", 1.6).emote("happy");
      await Promise.all([sam.walkPath([[-14, 3.5], [-14, -4.4], [-14, -8.6]], { speed: 1.9 }), (async () => { await E.wait(1.2); cam(E, [-6, 3.6, 3.4], [-14, 1.4, -6], { fov: 44 }); })()]);
      await openDoor(E, door, true, 1);
      await sam.walkTo(-14, -10.2, { speed: 1.2 });
      sam.root.visible = false;
      await openDoor(E, door, false);
      E.setWeather({ fall: 0.55, wind: 0.5 });
      const plow = setCar(E, makeCar({ kind: "van", color: 0xffa21a, lightbar: true }), -46, 0, PI / 2);
      plow.position.z = 2.0;
      flashing(E, plow);
      cam(E, [-4, 3.6, 8], [2, 1.0, 0], { fov: 46 });
      await drive(E, plow, [[-10, 2.0], [-2, 2.0]], 7);
      await drive(E, plow, [[30, 2.0]], 7);
    },
    bad: [
      async () => {
        const st = follow(E, car, [7, 3.8, 5], [0, 0.8, 0]);
        sam.root.visible = false;
        flashing(E, car, false);
        await drive(E, car, [[-3.5, -1.8], [-3, 2.2], [-3, 12]], 6);
        await drive(E, car, [[-3.0, 19]], 5, { ease: true });
        E.setLight("dusk");
        E.tween(car.rotation, { y: car.rotation.y + 0.5 }, 0.8);
        await E.moveTo(car, -1.6, 0, 20.4, 0.8);
        flashing(E, car, true);
        sam.place(-4.6, 19.5, PI / 2);
        sam.root.visible = true;
        sam.emote("worried").bubble("❓", 2.8);
        E.sfx?.("bump");
        await sam.say("Stuck! This road wasn't cleared.");
        sam.act("lookAround", 2.5);
        st.on = false;
      },
      async () => {
        sam.root.visible = false;
        const st = follow(E, car, [5, 3.6, 7], [3, 0.8, 0]);
        await drive(E, car, [[-1, -1.8], [3.5, -1.8]], 6);
        E.sfx?.("skid");
        E.tween(car.rotation, { y: car.rotation.y + 0.9 }, 1.1);
        await E.moveTo(car, 7.4, 0, -3.3, 1.5, (t) => 1 - Math.pow(1 - t, 2));
        flashing(E, car, true);
        sam.place(5.0, -2.2, -PI / 2);
        sam.root.visible = true;
        sam.emote("worried").bubble("😬", 2.6);
        await sam.say("It was just a short trip…");
        st.on = false;
        cam(E, [-2, 3.2, 8], [6, 1.0, 0]);
        reed.faceTo(5, -2);
        await reed.walkTo(6.6, 1.0, { speed: 1.2 });
        reed.emote("serious");
        await reed.say("Please stay off the roads. I'll call a tow.");
      },
    ],
  };
}

// ============================================================ LEVEL 5
export function L5(E: Engine): Stage {
  begin(E, { light: "dusk", fall: 0.55, wind: 0.4, snow: [0.55, 0.8] });
  const k = new Kit();
  street(k, { seed: 31, skip: [[-3, 3]], lit: 0b111, trees: 26 });
  const hs = house(k, 0, -12.5, 0, { wall: 0xc9a9e8, roof: 0x4b5a9a, lit: 0 });
  fence(k, -3, -6.4, 3, 0);
  fence(k, 3.2, -6.4, 3, 0);
  snowman(k, 7, -7.5);
  finish(E, k);
  const door = makeDoor(0x8a5a3c);
  put(E, door, hs.door.x - 0.45, 0, hs.door.z);
  const alex = mkChar(E, "alex", -10, 3.4, PI / 2);
  const alder = mkChar(E, "alder", 0, -9.9, 0);
  alder.root.visible = false;
  const cane = alder.hold(item("cane"), "L");
  cane.position.set(0, -0.05, 0.05);
  const sam = mkChar(E, "sam", -10, 5.2, PI / 2);
  const lena = mkChar(E, "lena", -11.5, 5.2, PI / 2);
  sam.root.visible = lena.root.visible = false;
  const showAlder = async () => {
    await openDoor(E, door, true, 1);
    alder.root.visible = true;
    await alder.walkTo(0, -8.6, { speed: 0.8 });
  };
  return {
    intro: async () => {
      cam(E, [7, 3.2, 3.4], [-1, 1.5, -7.5], { cut: true, fov: 46 });
      alex.walkTo(-2.4, -5.6, { speed: 1.5 });
      await E.wait(3.2);
      alex.look(new THREE.Vector3(0, 2, -10));
      alex.emote("confused").bubble("❓", 2.6);
      await alex.say("Mrs. Alder's house is dark…");
      await showAlder();
      alder.emote("cold").act("shiver");
      alder.look(alex);
      cam(E, [3.8, 2.2, -2.2], [-0.6, 1.4, -8.2], { fov: 44 });
      await alder.say("Alex? My heater stopped, and the steps are buried…");
      alex.emote("worried");
    },
    best: async () => {
      alex.look(alder);
      await alex.walkTo(-0.6, -8.0, { speed: 1.4 });
      alex.act("wave", 1.4).emote("happy");
      await alex.say("Mrs. Alder, I'm here! What do you need?");
      alder.emote("worried");
      await alder.say("Warm blankets, and I can't clear the steps.");
      const ph = alex.hold(makePhone());
      alex.act("call");
      alex.emote("serious");
      await alex.say("I'll ask the neighbors to help. If it's urgent, I'll call emergency services.");
      alex.act("call", false);
      ph.visible = false;
      sam.root.visible = lena.root.visible = true;
      sam.place(-8, 3.6, PI / 2);
      lena.place(-9.5, 3.6, PI / 2);
      const bl = item("blanket");
      lena.carry(bl);
      const sh = item("shovel");
      sam.hold(sh, "R");
      sh.rotation.set(0.2, 0, 0);
      sh.position.set(0, 0.35, 0.1);
      cam(E, [6, 3.0, -1], [-1, 1.3, -7.8], { fov: 46 });
      sam.walkTo(1.6, -6.4);
      await lena.walkTo(-1.2, -7.6);
      lena.act("give");
      await E.wait(0.5);
      lena.release(E.stage)?.removeFromParent();
      lena.act("give", false);
      alder.act("shiver", false);
      alder.emote("happy");
      alder.act("wave", 1.8);
      lena.emote("happy");
      alex.emote("happy");
      await alder.say("Thank you, dear neighbors. I feel warm already!");
      await E.wait(0.8);
    },
    bad: [
      async () => {
        alex.look(alder);
        alex.emote("serious");
        await alex.say("I'll carry you to my place!");
        await alex.walkTo(-0.4, -8.0, { speed: 1.5 });
        alder.emote("worried");
        await Promise.all([alex.walkTo(1.0, -6.4, { speed: 1.0 }), alder.walkTo(2.2, -6.4, { speed: 0.9 })]);
        E.sfx?.("slip");
        alex.emote("surprised").bubble("❗", 2.2);
        alex.act("fall");
        alder.emote("surprised");
        await E.wait(1.2);
        alder.bubble("😮", 2);
        await alder.say("Oh my! Are you alright?");
        alex.act("fall", false);
        alex.emote("worried");
        await alex.say("I'm okay… but that was risky. Never again alone.");
      },
      async () => {
        alex.look(null);
        alex.emote("neutral");
        await alex.say("Someone else is probably checking on her.");
        await alex.walkTo(-12, 3.4, { speed: 1.4 });
        E.setWeather({ fall: 0.8, wind: 0.6 });
        cam(E, [4, 2.2, -2.6], [-0.6, 1.4, -8.4], { fov: 44 });
        alder.look(null).emote("sad");
        alder.act("shiver");
        alder.bubble("❄", 3);
        await alder.say("Nobody came… I'll wait by the window.");
        await alder.walkTo(0, -9.9, { speed: 0.7 });
        await E.wait(0.6);
      },
    ],
  };
}

// ============================================================ LEVEL 6
export function L6(E: Engine): Stage {
  begin(E, { light: "nightRoom", fall: 1, wind: 0.9, snow: [0.65, 0.85], warm: [0, 2.4, 0] });
  const k = new Kit();
  interior(k, { wall: 0xc6b3e6, floor: 0xa27c5a, seed: 41 });
  bedProp(k, -3.3, -1.3, 0);
  table(k, 3.2, -2.9, 1.8, 0.7, 0.75, 0xc9a273);
  rug(k, 0, 0.8, 3.6, 2.6, 0xe0728a);
  bookshelf(k, 4.1, 0.6, -PI / 2, 1.8, 2.0);
  finish(E, k);
  snowWindow(E);
  const lamp = lampProp(2.3, -3.0);
  E.stage.add(lamp.g);
  const bank = item("bank");
  bank.position.set(2.9, 0.79, -2.8);
  E.stage.add(bank);
  const mia = mkChar(E, "mia", -0.4, -0.2, 0.2, { indoor: true });
  const lena = mkChar(E, "lena", 1.5, -0.9, -0.5, { indoor: true });
  const ph = mia.hold(makePhone());
  const batt = label(["🔋 20%"], 1.0, 0.4, "#fff3cc", "#c0392b", 0, 2.1, 0);
  mia.root.add(batt);
  batt.position.set(0.4, 2.2, 0);
  const setBatt = (t: string, bg: string, fg: string) => {
    mia.root.remove(batt);
    const b2 = label([t], 1.0, 0.4, bg, fg);
    b2.position.set(0.5, 2.2, 0);
    mia.root.add(b2);
    return b2;
  };
  let curBatt: THREE.Object3D = batt;
  const swap = (t: string, bg: string, fg: string) => {
    mia.root.remove(curBatt);
    curBatt = setBatt(t, bg, fg);
  };
  const away: [number, number, number] = [6, 3, -16];
  return {
    intro: async () => {
      cam(E, [3.6, 2.8, 7.4], [-0.2, 1.2, -0.4], { cut: true, fov: 46 });
      mia.act("read").emote("worried");
      lena.look(mia);
      await E.wait(1.0);
      await mia.say("Dad is stuck at work… and my battery is 20%.");
      lena.emote("worried");
      cam(E, [2.2, 2.2, 4.6], [0.4, 1.2, 0.2]);
      await lena.say("We need a way to stay in touch.");
    },
    best: async () => {
      lena.emote("serious").act("talk", 2);
      await lena.say("Our plan: short texts, charged power bank.");
      mia.act("read", false);
      await mia.walkTo(2.4, -2.1);
      mia.faceYaw(PI);
      ph.visible = true;
      mia.act("read");
      mia.emote("happy");
      swap("🔌 Charging", "#d6f7e0", "#1f7a45");
      await mia.say("I'll plug in the power bank, then send a short text.");
      await fly(E, "✉️", [2.4, 1.6, -2.1], away, 1.8, 0.6, 2);
      await fly(E, "👍", away, [2.4, 1.6, -2.0], 1.8, 0.6, 2);
      mia.emote("happy");
      mia.act("cheer", 1.4);
      await mia.say("Dad says he's safe and will update us!");
      lena.emote("relieved");
      await lena.say("A short text keeps everyone informed.");
    },
    bad: [
      async () => {
        mia.emote("worried").act("read", false).act("call");
        await mia.say("I'll call everyone, again and again!");
        for (let i = 0; i < 3; i++) {
          fly(E, "📞", [0.4, 1.6, -0.2], away, 1.6, 0.6, 1.5);
          await E.wait(0.7);
          fly(E, "❌", away, [0.4, 1.6, -0.2], 1.6, 0.5, 1.5);
          await E.wait(0.5);
        }
        swap("🪫 3%", "#ffd6d6", "#b00020");
        await E.wait(1.2);
        mia.act("call", false);
        mia.act("read");
        mia.emote("surprised").bubble("🪫", 2.6);
        await mia.say("The phone just died!");
        ph.visible = false;
        lena.emote("worried");
        await lena.say("Now nobody can reach us.");
      },
      async () => {
        mia.emote("neutral");
        await mia.say("I'll stay quiet. They must know we're fine.");
        mia.act("read", false);
        ph.visible = false;
        E.setLight("lantern");
        for (let i = 0; i < 3; i++) {
          fly(E, "❓", away, [-0.5 + i * 0.3, 2.4, -2], 1.8, 0.7, 1.2);
          await E.wait(0.7);
        }
        lena.emote("worried").bubble("😟", 2.8);
        mia.emote("sad");
        await lena.say("Dad has been worrying all night…");
      },
    ],
  };
}

// ============================================================ LEVEL 7
export function L7(E: Engine): Stage {
  begin(E, { light: "overcast", fall: 0.55, wind: 0.4, snow: [0.7, 0.9] });
  const k = new Kit();
  street(k, { seed: 51, skip: [[-7, 7]], trees: 26 });
  shop(k, 0, -12, 0, { wall: 0xf6a99b, roof: 0x4f78b8, awning: [0xd9573f, 0xfdf7ea], w: 9 });
  bench(k, -8.5, -5.2, 0);
  finish(E, k);
  const sg = label(["CORNER SHOP"], 3.6, 0.8, "#3b4f8a", "#fff6d8", 0, 4.45, -8.9);
  E.stage.add(sg);
  const crates: THREE.Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const c = i % 2 ? item("water") : makeBox(0.5, 0.3, 0.4, i % 3 ? 0xc8894e : 0xd8a35e);
    c.position.set(-1.8 + i * 0.7, 0, -8.5);
    E.stage.add(c);
    crates.push(c);
  }
  const chen = mkChar(E, "chen", 2.8, -8.7, 0);
  const line = [mkChar(E, "crowd0", -2.2, -4.4, 0), mkChar(E, "crowd1", -2.2, -2.7, 0), mkChar(E, "sam", -2.2, -1.1, 0)];
  const alex = mkChar(E, "alex", -3.6, 5, 0);
  line.forEach((c) => c.look(chen));
  return {
    intro: async () => {
      cam(E, [-8, 3.2, 5.6], [-0.6, 1.3, -4.6], { cut: true, fov: 46 });
      alex.walkTo(-2.2, 0.8, { speed: 1.6 });
      await E.wait(1.4);
      chen.act("wave", 2);
      chen.emote("worried");
      await chen.say("Only a few water cases and bread left!");
      line[0].emote("worried");
      line[1].bubble("😟", 2);
      await line[1].say("Please, everyone, stay calm.");
      alex.emote("confused");
      await E.wait(0.5);
    },
    best: async () => {
      alex.emote("serious");
      await alex.say("I'll just take what my family needs.");
      const walkOne = async (c: Character, i: number) => {
        await c.walkTo(-1.2 + i * 0.7, -6.8);
        c.act("reach", 0.8);
        await E.wait(0.5);
        const cr = crates[i];
        c.carry(cr);
        await E.wait(0.3);
        c.act("carry");
        c.emote("happy");
        await c.walkTo(-6 - i, -4.2);
      };
      cam(E, [-6, 3.0, 2.6], [-1, 1.2, -6.8]);
      await Promise.all(line.slice(0, 2).map((c, i) => (async () => { await E.wait(i * 1.4); await walkOne(c, i); })()));
      await walkOne(line[2], 2);
      await walkOne(alex, 3);
      chen.emote("happy");
      chen.act("cheer", 1.5);
      await chen.say("Thank you for taking only what you need!");
      alex.look(null);
    },
    bad: [
      async () => {
        alex.emote("happy");
        await alex.say("I'll take it all, just in case!");
        const stack = item("stack");
        cam(E, [-6, 3.0, 2.6], [-1, 1.2, -6.8]);
        await alex.walkTo(0.4, -6.8, { run: true });
        alex.act("reach", 0.8);
        crates.forEach((c) => (c.visible = false));
        await E.wait(0.6);
        alex.carry(stack);
        stack.scale.setScalar(1.1);
        await alex.walkTo(0.4, -4.5, { speed: 1.0 });
        line.forEach((c) => c.emote("sad").look(alex));
        line[0].bubble("😟", 2.2);
        chen.emote("worried");
        await chen.say("Oh no… the shelves are empty.");
        line[2].emote("worried");
        await line[2].say("There's nothing left for us.");
      },
      async () => {
        alex.emote("worried");
        await alex.say("Hurry, before it all runs out!");
        cam(E, [-6, 3.0, 2.6], [-1, 1.2, -5.5]);
        await alex.walkTo(-1.2, -2.3, { run: true });
        line.forEach((c) => {
          c.emote("surprised");
          c.act("surprise", 2.2);
          c.look(alex);
        });
        line[0].bubble("❗", 2);
        line[1].bubble("😠", 2);
        chen.act("wave", 2.4).emote("serious");
        await chen.say("Please wait your turn, everyone!");
        alex.emote("sad");
        alex.act("bow", 2);
        await alex.say("Sorry… I panicked.");
      },
    ],
  };
}

// ============================================================ LEVEL 8
export function L8(E: Engine): Stage {
  begin(E, { light: "nightRoom", fall: 1, wind: 1, snow: [0.75, 0.92], warm: [0, 2.4, 0.5] });
  const k = new Kit();
  interior(k, { wall: 0x9fb4cf, floor: 0x7d5c44, seed: 61 });
  sofa(k, -1.0, -2.55, 0, 0x7a5aa8, 3.0);
  rug(k, 0, 0.3, 4.6, 3.2, 0x3a5f7a);
  plant(k, 3.8, -3.0);
  bookshelf(k, -4.1, 0.2, PI / 2, 2.0, 2.2);
  finish(E, k);
  snowWindow(E);
  E.setLight("nightRoom");
  const hGroup = new THREE.Group();
  const hm = new Mesher();
  hm.rbox([0.9, 0.7, 0.3], 0xe4e9ef, [0, 0.4, 0], 0.06).box([0.7, 0.4, 0.06], 0x2b2f38, [0, 0.45, 0.16]);
  hGroup.add(hm.build(M.char));
  const coils = [0, 1, 2, 3].map((i) => {
    const c = new THREE.Mesh(UG.box, new THREE.MeshBasicMaterial({ color: 0x555555 }));
    c.scale.set(0.62, 0.03, 0.04);
    c.position.set(0, 0.32 + i * 0.1, 0.17);
    hGroup.add(c);
    return c;
  });
  put(E, hGroup, 3.3, 0, -2.0, -0.3);
  const heatSet = (on: boolean) => coils.forEach((c) => (c.material as THREE.MeshBasicMaterial).color.setHex(on ? 0xff7a2a : 0x555555));
  const grill = new THREE.Group();
  grill.add(new Mesher().sph([0.9, 0.6, 0.9], 0x23262e, [0, 0.8, 0]).cyl([0.06, 0.7, 0.06], 0x23262e, [0.3, 0.35, 0.3]).cyl([0.06, 0.7, 0.06], 0x23262e, [-0.3, 0.35, 0.3]).cyl([0.06, 0.7, 0.06], 0x23262e, [0, 0.35, -0.35]).build(M.char));
  grill.position.set(-4.2, 0, 3.2);
  E.stage.add(grill);
  const blankets = [0xd9573f, 0x4aa3a0, 0xf4d37a].map((c, i) => {
    const b = item("blanket");
    b.children.forEach((m) => ((m as THREE.Mesh).material = solid(c)));
    b.position.set(-2.6 + i * 0.5, 0.0, -1.5 + i * 0.2);
    E.stage.add(b);
    return b;
  });
  blankets.forEach((b) => (b.visible = false));
  const sam = mkChar(E, "sam", -0.3, -0.6, 0.4, { indoor: true });
  const lena = mkChar(E, "lena", -1.8, -0.6, -0.4, { indoor: true });
  const mia = mkChar(E, "mia", -1.0, 0.7, 0, { indoor: true });
  [sam, lena, mia].forEach((c) => c.emote("cold").act("shiver"));
  const co = label(["CO", "ALARM!"], 0.8, 0.6, "#d6322e", "#fff", 3.5, 2.4, -3.2);
  co.visible = false;
  E.stage.add(co);
  E.tick((_, t) => (co.visible && ((co.material as THREE.MeshBasicMaterial).color.setScalar(Math.floor(t * 4) % 2 ? 1 : 0.5), 0)));
  const smoke = gas(E, 3.3, -1.8);
  return {
    intro: async () => {
      cam(E, [4.4, 3.1, 8.8], [-0.4, 1.0, -0.6], { cut: true, fov: 48 });
      sam.bubble("❄", 2.5);
      await E.wait(0.8);
      await sam.say("It's freezing… the heat is out.");
      mia.bubble("🥶", 2.4);
      await mia.say("Brrr!");
      lena.emote("worried");
      cam(E, [2.2, 2.1, 4.8], [-0.8, 1.0, 0]);
      await lena.say("We need to warm up. But safely!");
    },
    best: async () => {
      [sam, lena, mia].forEach((c) => c.act("shiver", false));
      blankets.forEach((b) => (b.visible = true));
      sam.emote("serious");
      await sam.say("Layers and blankets first.");
      heatSet(true);
      const l2 = label(["↔ 1 m clear"], 1.4, 0.35, "#e6f7e9", "#1f7a45", 3.3, 1.35, -1.9);
      l2.rotation.y = -0.3;
      E.stage.add(l2);
      sam.walkTo(2.0, -0.8);
      await Promise.all([lena.walkTo(-0.4, -1.6), mia.walkTo(-1.3, -1.5)]);
      await Promise.all([lena.faceYaw(0), mia.faceYaw(0), sam.faceYaw(-0.3)]);
      sam.say("The heater stays far from anything that can burn.");
      [lena, mia].forEach((c) => c.emote("happy"));
      lena.sitDown();
      mia.sitDown(0.4);
      E.warm.position.set(3.0, 1.4, -1.0);
      E.setLight("lantern");
      await E.wait(3.0);
      sam.emote("relieved");
      await sam.say("Warm, cozy and safe.");
      lena.say("Safe heating keeps everyone well.");
    },
    bad: [
      async () => {
        [sam, lena, mia].forEach((c) => c.act("shiver", false));
        sam.emote("happy");
        await sam.say("The grill makes heat! Let's bring it inside.");
        await sam.walkTo(-4.0, 3.3);
        sam.carry(new THREE.Group());
        sam.walkTo(0.4, 0.4, { speed: 1.2 });
        await E.wait(0.2);
        grill.position.set(0, 0, 0);
        sam.carrying?.add(grill);
        grill.position.set(0, 0.0, 0.1);
        grill.scale.setScalar(0.55);
        await E.wait(2.2);
        const g = sam.release(E.stage);
        sam.act("carry", false);
        if (g) {
          g.remove(grill);
          E.stage.add(grill);
          grill.scale.setScalar(1);
          grill.position.set(0.5, 0, 0.6);
        }
        smoke.on = true;
        await E.wait(1.6);
        co.visible = true;
        E.sfx?.("alarm");
        [sam, lena, mia].forEach((c) => c.emote("dizzy").act("dizzy"));
        await lena.say("The CO alarm! Everybody out into fresh air!");
        [sam, lena, mia].forEach((c) => c.act("dizzy", false));
        await Promise.all([sam.walkTo(1.6, 7.2, { run: true }), lena.walkTo(-1, 7.2, { run: true }), mia.walkTo(0.3, 7.2, { run: true })]);
      },
      async () => {
        [sam, lena, mia].forEach((c) => c.act("shiver", false));
        blankets.forEach((b) => (b.visible = true));
        blankets.forEach((b, i) => b.position.set(2.5 + i * 0.3, 0.0, -1.5 + i * 0.2));
        cam(E, [3.4, 2.4, 5.2], [2.2, 1.0, -1.8]);
        await sam.say("Put the heater right by the blankets and curtains.");
        heatSet(true);
        hGroup.position.set(2.6, 0, -2.2);
        const scorch = new THREE.Mesh(UG.box, new THREE.MeshBasicMaterial({ color: 0x3a2412, transparent: true, opacity: 0 }));
        scorch.scale.set(0.5, 1.6, 0.05);
        scorch.position.set(2.0, 1.7, -3.1);
        E.stage.add(scorch);
        const sm = gas(E, 2.6, -2.6);
        sm.on = true;
        await E.tween(scorch.material as THREE.Material, { opacity: 0.8 }, 3.5);
        E.sfx?.("alarm");
        heatSet(false);
        lena.emote("surprised").bubble("❗", 2.4);
        await lena.say("It overheated and tripped! The curtain smells scorched!");
        sm.on = false;
        sam.emote("worried");
        await sam.say("Heaters need a safe distance. We got lucky.");
      },
    ],
  };
}

