import * as THREE from "three";
import type { Engine } from "./engine";
import { Character, makePhone } from "./character";
import { Mesher, M, UG } from "./gfx";
import { Kit, makeCar, makeDoor, house, shop, shelterBuilding, roadX, utilityPole, wire, scatterTrees, ground, sofa, table, rug, bookshelf, plant, bench, lampPost, snowman, cot, fence } from "./props";
import { Stage, mkChar, begin, put, finish, cam, item, sparks, flashing, iconSprite, drive, interior, snowWindow, street, fly, lampProp, label } from "./stageKit";

const PI = Math.PI;
const hall = (E: Engine, ox: number) => {
  const k = new Kit();
  k.plain = true;
  k.m.push(ox, 0, 0);
  k.m.box([18, 0.3, 14], 0xcdb28a, [0, -0.15, 0]);
  k.m.box([18, 4.4, 0.3], 0xf4e4c1, [0, 2.2, -6]);
  k.m.box([0.3, 4.4, 14], 0xf0dcb4, [-9, 2.2, 0]);
  k.m.box([0.3, 4.4, 14], 0xf0dcb4, [9, 2.2, 0]);
  k.m.box([18, 0.12, 0.2], 0xd9573f, [0, 3.4, -5.8]);
  for (const x of [-6, 0, 6]) k.m.box([1.5, 1.3, 0.1], 0xfdf8ee, [x, 2.5, -5.8]).win([1.3, 1.1, 0.06], 0x6f8cab, [x, 2.5, -5.76]);
  for (let i = 0; i < 5; i++) cot(k, -5.2 + i * 2.6, -4.6, PI / 2, [0x4a90d9, 0xd9573f, 0x4aa86a, 0xf0a030, 0x9a6ad0][i]);
  for (let i = 0; i < 5; i++) cot(k, -5.2 + i * 2.6, -1.8, PI / 2, [0xf0a030, 0x4a90d9, 0x9a6ad0, 0xd9573f, 0x4aa86a][i]);
  table(k, 6.8, 3.0, 2.4, 0.9, 0.8, 0xb07b4a);
  k.m.pop();
  const g = finish(E, k);
  const sg = label(["COMMUNITY SHELTER", "Warm · Safe · Together"], 5, 1.2, "#2b4a82", "#fff6d8", ox, 3.1, -5.7);
  E.stage.add(sg);
  const lamps = [-5, 0, 5].map((x) => {
    const m = new THREE.Mesh(UG.box, new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
    m.scale.set(1.4, 0.1, 0.5);
    m.position.set(ox + x, 4.0, -1);
    E.stage.add(m);
    return m;
  });
  void lamps;
  return g;
};

// ============================================================ LEVEL 9
export function L9(E: Engine): Stage {
  begin(E, { light: "dusk", fall: 0.6, wind: 0.4, snow: [0.8, 0.95], warm: [80, 3.2, 2] });
  const k = new Kit();
  street(k, { seed: 71, skip: [[-12, 12]], trees: 26 });
  shelterBuilding(k, 0, -12, 0);
  bench(k, 9, -5.0, 0);
  finish(E, k);
  hall(E, 80);
  const rosa = mkChar(E, "rosa", 0.4, -7.2, 0);
  const clip = rosa.hold(item("clip"), "L");
  clip.position.set(0, -0.05, 0.08);
  const alder = mkChar(E, "alder", -1.4, -6.2, PI / 2);
  const joe = mkChar(E, "joe", -2.8, -6.2, PI / 2);
  const crowd = mkChar(E, "crowd2", -4.2, -6.2, PI / 2);
  const sam = mkChar(E, "sam", -14, -4.6, PI / 2);
  const lena = mkChar(E, "lena", -15.4, -4.6, PI / 2);
  const mia = mkChar(E, "mia", -16.4, -4.6, PI / 2);
  const bag = sam.hold(item("bag"), "L");
  bag.position.set(0, -0.2, 0);
  const bl = mia.hold(item("blanket"), "L");
  bl.position.set(0, -0.1, 0.05);
  [alder, joe, crowd].forEach((c) => c.look(rosa));
  const inDoor = async (cs: Character[]) => {
    await Promise.all(cs.map((c, i) => (async () => { await E.wait(i * 0.5); await c.walkPath([[0.0, -7.0], [0.0, -8.3]], { speed: 1.2 }); c.root.visible = false; })()));
  };
  const toHall = (cs: Character[]) => {
    E.setWeather({ fall: 0 });
    E.setLight("warmRoom");
    E.setSnowAnchor(null);
    cam(E, [86, 3.2, 8.6], [80, 1.1, -1.8], { cut: true, fov: 46, drift: 0.15 });
    E.warm.position.set(80, 3.2, 1);
    cs.forEach((c, i) => {
      c.root.visible = true;
      c.prints = false;
      c.act("shiver", false).emote("happy");
      c.place(80 - 1 + i * 0.9, 6.4, PI);
    });
  };
  return {
    intro: async () => {
      cam(E, [-7.5, 3.6, 5.6], [-2.5, 1.5, -6.6], { cut: true, fov: 50 });
      await Promise.all([sam.walkTo(-6.4, -4.6, { speed: 1.5 }), lena.walkTo(-7.8, -4.6, { speed: 1.5 }), mia.walkTo(-8.8, -4.6, { speed: 1.5 })]);
      sam.faceTo(0, -7);
      rosa.act("wave", 2);
      rosa.emote("happy");
      await rosa.say("Welcome! Please check in with me.");
      alder.emote("worried");
      alder.bubble("🥶", 2);
      await E.wait(0.3);
      await sam.say("It's busy… the elders are waiting too.");
    },
    best: async () => {
      cam(E, [-2, 2.6, 2.4], [-3.5, 1.4, -6.4], { fov: 48 });
      await Promise.all([sam.walkTo(-5.2, -5.0, { speed: 1.4 }), lena.walkTo(-6.6, -5.0, { speed: 1.4 }), mia.walkTo(-7.4, -5.0, { speed: 1.4 })]);
      sam.emote("happy").act("give", 1.4);
      await sam.say("Please, go ahead of us.");
      alder.emote("happy");
      joe.emote("happy");
      await alder.say("Thank you, dear.");
      await Promise.all([alder.walkTo(-0.2, -6.2, { speed: 0.9 }), joe.walkTo(-1.6, -6.2, { speed: 0.9 })]);
      rosa.faceTo(-1, -6.2);
      rosa.act("talk", 1.6);
      await rosa.say("Names, please. Cots are ready for you!");
      await inDoor([alder, joe, rosa]);
      await Promise.all([sam.walkTo(-0.6, -6.4, { speed: 1.5 }), lena.walkTo(-1.8, -6.4, { speed: 1.5 }), mia.walkTo(-2.8, -6.4, { speed: 1.5 })]);
      await inDoor([sam, lena, mia, crowd]);
      toHall([alder, joe, sam, lena, mia, rosa]);
      const spots = [-5.2, -2.6, 0, 2.6, 5.2];
      const mine = [joe, alder, sam, lena, mia];
      rosa.place(80 + 0.5, 5.6, PI).act("point");
      await Promise.all(
        mine.map((c, i) => (async () => {
          await E.wait(i * 0.35);
          await c.walkTo(80 + spots[i], -3.2, { speed: 1.5 });
          await c.faceYaw(0);
          c.sitDown(0.5);
        })())
      );
      await rosa.say("Cots 1 to 5 are yours. Keep the aisles clear!");
      mine.forEach((c) => c.emote("relieved"));
      mia.act("cheer", 1.2);
      await sam.say("Warm, safe and together.");
      await E.wait(0.6);
    },
    bad: [
      async () => {
        cam(E, [-2, 2.6, 2.4], [-3.5, 1.4, -6.4], { fov: 48 });
        sam.emote("worried");
        await sam.say("I'll just go straight in!");
        await sam.walkPath([[-4.4, -4.6], [-0.6, -5.0]], { speed: 1.9 });
        rosa.faceTo(-0.6, -5);
        rosa.act("surprise", 2.5);
        rosa.emote("surprised");
        [alder, joe, crowd].forEach((c) => (c.look(sam), c.emote("surprised")));
        crowd.bubble("😠", 2);
        await rosa.say("Please check in first! We need to know who's inside.");
        sam.emote("worried").act("bow", 1.8);
        await sam.say("Oh, sorry… I forgot the line.");
        await sam.walkTo(-4.8, -4.9, { speed: 1.4 });
        sam.faceTo(0, -7);
      },
      async () => {
        await Promise.all([sam.walkTo(-0.8, -5.2, { speed: 1.6 }), lena.walkTo(-1.8, -5.2, { speed: 1.6 }), mia.walkTo(-2.8, -5.2, { speed: 1.6 })]);
        await inDoor([sam, lena, mia, rosa]);
        toHall([sam, lena, mia, rosa, alder, joe]);
        const spots = [-5.2, -2.6, 0, 2.6, 5.2];
        const bags: THREE.Object3D[] = [];
        spots.forEach((x, i) => {
          const b = i % 2 ? item("stack") : item("bag");
          b.scale.setScalar(1.4);
          b.position.set(80 + x, 0.5, -4.6);
          b.visible = false;
          E.stage.add(b);
          bags.push(b);
        });
        await sam.walkTo(80 - 0.8, -2.8);
        sam.faceYaw(0);
        for (const b of bags) {
          b.visible = true;
          await E.wait(0.45);
        }
        rosa.place(80 + 3, 5.5, PI).walkTo(80 + 1.5, -1.4);
        alder.place(80 - 3, 6.5, PI).walkTo(80 - 3, 1.5);
        joe.place(80 - 4.2, 6.5, PI).walkTo(80 - 4.2, 1.5);
        await E.wait(2.6);
        alder.emote("worried");
        joe.emote("worried").bubble("😟", 2);
        rosa.faceTo(80 - 0.8, -2.8);
        rosa.act("talk", 3);
        await rosa.say("Bags are blocking the cots. Please pack them closer.");
        sam.emote("worried");
        await sam.say("Oops. Let's keep our things small and share space.");
      },
    ],
  };
}

// ============================================================ LEVEL 10
export function L10(E: Engine): Stage {
  begin(E, { light: "nightRoom", fall: 0.9, wind: 0.8, snow: [0.85, 1], warm: [0, 2.4, 0.2] });
  const k = new Kit();
  interior(k, { wall: 0xbfd6b8, floor: 0x8a6a4c, seed: 91 });
  sofa(k, 0, -2.55, 0, 0xd9805f, 3.2);
  rug(k, 0, 0.4, 4.4, 3.0, 0xb85a6a);
  table(k, -2.6, -0.6, 0.9, 0.9, 0.45, 0xb07b4a);
  bookshelf(k, 4.1, -1.2, -PI / 2, 2.0, 2.2);
  plant(k, -3.8, -3.0);
  finish(E, k);
  snowWindow(E);
  const lamp = lampProp(3.4, -3.0);
  E.stage.add(lamp.g);
  const joe = mkChar(E, "joe", 0, -2.25, 0, { indoor: true }).sitDown();
  joe.emote("dizzy").act("ill");
  const lena = mkChar(E, "lena", -1.6, -1.2, 0.5, { indoor: true });
  const sam = mkChar(E, "sam", 1.6, -0.8, -0.4, { indoor: true });
  const mia = mkChar(E, "mia", -0.9, -0.3, 0.2, { indoor: true });
  const pills = item("meds");
  pills.position.set(-2.6, 0.5, -0.6);
  E.stage.add(pills);
  const mug = item("mug");
  mug.position.set(-2.4, 0.5, -0.45);
  E.stage.add(mug);
  const amb = makeCar({ kind: "van", color: 0xfafafa, lightbar: true, stripe: 0xe0463f });
  amb.position.set(-30, 0, -9.2);
  amb.rotation.y = PI / 2;
  E.stage.add(amb);
  const medics = [mkChar(E, "medic", -2, 8.5, PI, { prints: false }), mkChar(E, "medic", 2, 8.5, PI, { prints: false })];
  medics.forEach((m) => (m.root.visible = false));
  const callIn = async () => {
    const ph = sam.hold(makePhone());
    sam.act("call");
    sam.emote("serious");
    await sam.say("Emergency? My grandfather is pale and dizzy, with chest discomfort.");
    await sam.say("We're at 12 Pine Road. He's awake. Yes, I'll stay on the line.");
    const hl = label(["☎ Help is on the way"], 2.0, 0.5, "#e6f7e9", "#1f7a45", 1.2, 2.5, -0.8);
    E.stage.add(hl);
    lena.emote("serious");
    await lena.say("The dispatcher says: keep him seated, and stay calm.");
    sam.act("call", false);
    ph.visible = false;
    E.stage.remove(hl);
  };
  return {
    intro: async () => {
      cam(E, [3.2, 2.7, 7.0], [0, 1.1, -1.4], { cut: true, fov: 44 });
      await E.wait(0.8);
      joe.bubble("😵", 2.6);
      await joe.say("I feel dizzy… and my chest feels tight.", undefined, false);
      lena.emote("worried").look(joe);
      mia.emote("worried").look(joe);
      cam(E, [1.8, 2.0, 4.2], [0, 1.2, -1.8]);
      await lena.say("Joe looks pale! What should we do?");
    },
    best: async () => {
      sam.look(null);
      await callIn();
      amb.position.x = -30;
      cam(E, [0, 1.8, 8.5], [0, 1.7, -10], { fov: 28, k: 3 });
      flashing(E, amb, true);
      E.sfx?.("siren");
      await drive(E, amb, [[-3.0, -9.2]], 8, { ease: true });
      cam(E, [3.2, 2.7, 7.2], [0, 1.1, -1.2], { fov: 44 });
      medics.forEach((m, i) => {
        m.root.visible = true;
        m.place(-1.2 + i * 2.4, 7.5, PI);
        m.walkTo(-0.8 + i * 1.6, -0.6, { run: true });
      });
      await E.wait(3.2);
      medics.forEach((m) => (m.act("bow", 2), m.faceTo(0, -2.4)));
      joe.emote("relieved");
      joe.act("ill", false);
      await medics[0].say("We're here, sir. Let's take a good look at you.");
      lena.emote("relieved");
      await joe.say("Thank you. I feel safer now.", undefined, false);
    },
    bad: [
      async () => {
        lena.emote("serious");
        await lena.say("I'll bring his pills and a hot drink.");
        const p = item("pill");
        await Promise.all([lena.walkTo(-1.8, -0.8), E.wait(0.3)]);
        lena.carry(pills);
        await lena.walkTo(-0.6, -1.5);
        lena.release(E.stage)?.removeFromParent();
        void p;
        await E.wait(0.6);
        joe.bubble("😵", 2);
        mia.emote("worried");
        await mia.say("Grandpa isn't getting better!");
        sam.emote("serious");
        await sam.say("Those pills aren't meant for him. We need professionals!");
        await callIn();
      },
      async () => {
        sam.emote("neutral");
        await sam.say("Let's wait until the storm passes.");
        const t = label(["⏱ One hour later…"], 1.8, 0.45, "#fff6d8", "#3b2a14", 0, 2.7, 0.5);
        E.stage.add(t);
        E.setWeather({ fall: 1, wind: 1 });
        await E.wait(2.2);
        E.stage.remove(t);
        joe.emote("sad").bubble("😵", 2.2);
        mia.emote("surprised").bubble("❗", 2);
        await mia.say("Grandpa looks worse!");
        sam.emote("worried");
        await sam.say("We should have called right away. Calling now!");
        await callIn();
      },
    ],
  };
}

// ============================================================ LEVEL 11
export function L11(E: Engine): Stage {
  begin(E, { light: "overcast", fall: 0.45, wind: 0.7, snow: [0.9, 1] });
  const k = new Kit();
  ground(k, 170);
  roadX(k, -50, 50, 0, 7, true);
  scatterTrees(k, { x0: -50, x1: 50, z0: -24, z1: -8, n: 70, seed: 111 });
  scatterTrees(k, { x0: -50, x1: 50, z0: 8, z1: 24, n: 70, seed: 112 });
  utilityPole(k, -20, -5.3, 0);
  utilityPole(k, 7, -5.3, 0);
  utilityPole(k, 34, -5.3, 0);
  wire(k, [-20, 7, -5.3], [7, 7, -5.3], 0.7);
  wire(k, [7, 7, -5.3], [34, 7, -5.3], 0.7);
  wire(k, [7, 6.6, -5.3], [5.6, 0.12, -1.0], 0.2, 0x111318);
  // fallen tree across the road
  k.m.cyl([0.9, 9.5, 0.9], 0x6b4a2f, [3.2, 0.55, 0.3], [PI / 2, 0, 0.08]);
  for (const [z, s] of [[-3.6, 1.8], [-1.6, 2.2], [1.8, 2.1], [3.6, 1.7]] as [number, number][]) k.m.sph([s * 1.3, s * 0.9, s * 1.3], 0x2f6f4e, [3.0, 0.75, z]);
  k.m.cap("box", [0.9, 0.16, 8.5], [3.2, 1.0, 0.3]);
  k.m.cap("dome", [2.2, 0.6, 2.4], [3, 1.4, -1.6]);
  k.m.cap("dome", [2.2, 0.6, 2.4], [3, 1.4, 1.8]);
  finish(E, k);
  const sp = sparks(E, 5.6, 0.2, -1.0);
  const tape = new THREE.Group();
  const tm = new Mesher();
  for (const [x, z] of [[8.6, -2.8], [8.6, 2.8], [1.4, -3.4], [1.4, 3.4]] as [number, number][]) tm.cyl([0.5, 0.06, 0.5], 0x2c3038, [x, 0.03, z]).cone([0.42, 0.7, 0.42], 0xff7a1a, [x, 0.4, z]);
  tm.box([0.06, 0.06, 5.6], 0xffd23a, [8.6, 0.8, 0]).box([7.2, 0.06, 0.06], 0xffd23a, [5, 0.8, 3.0]).box([7.2, 0.06, 0.06], 0xffd23a, [5, 0.8, -3.0]);
  tape.add(tm.build(M.char));
  tape.visible = false;
  E.stage.add(tape);
  const alex = mkChar(E, "alex", -12, 3.2, PI / 2);
  const nb = mkChar(E, "crowd1", -14.5, 3.6, PI / 2);
  const mia = mkChar(E, "mia", -16, 3.0, PI / 2);
  const truck = makeCar({ kind: "van", color: 0xffa21a, lightbar: true });
  truck.position.set(46, 0, -1.9);
  truck.rotation.y = -PI / 2;
  E.stage.add(truck);
  const crew = [mkChar(E, "worker", 18, 4.4, -PI / 2), mkChar(E, "worker", 19.4, 5, -PI / 2)];
  crew.forEach((c) => (c.root.visible = false));
  const approach = async () => {
    cam(E, [-11, 4.2, 11.5], [2.5, 1.0, -0.5], { cut: true, fov: 48 });
    alex.walkTo(-6.8, 3.2, { speed: 1.5 });
    nb.walkTo(-8.6, 3.8, { speed: 1.5 });
    mia.walkTo(-10.2, 3.2, { speed: 1.5 });
    await E.wait(3.4);
  };
  return {
    intro: async () => {
      await approach();
      alex.look(new THREE.Vector3(5.6, 0.5, -1));
      alex.emote("surprised").bubble("⚡", 2.6);
      await alex.say("A branch is blocking the road, and a cable is hanging down!");
      sp.on = true;
      E.sfx?.("zap");
      await E.wait(0.8);
      nb.emote("confused");
      await nb.say("It's sparking!");
      sp.on = false;
      await E.wait(0.4);
    },
    best: async () => {
      alex.emote("serious");
      await alex.say("Stay far back! That cable could be live.");
      alex.act("wave", 2);
      nb.emote("surprised");
      nb.faceTo(5, 0);
      sp.on = true;
      await E.wait(0.8);
      sp.on = false;
      nb.walkTo(-9, 3.8, { speed: 1.4 });
      const ph = alex.hold(makePhone());
      alex.act("call");
      await alex.say("I'm calling the power company to report it.");
      alex.act("call", false);
      ph.visible = false;
      truck.userData.flashOn = true;
      flashing(E, truck, true);
      cam(E, [18, 3.4, 9], [7, 1.2, 0], { fov: 48 });
      await drive(E, truck, [[22, -1.9]], 7, { ease: true });
      crew.forEach((c, i) => {
        c.root.visible = true;
        c.place(20.5 + i * 1.3, 1.3 + i * 0.6, -PI / 2);
        c.walkTo(10.5, 3.0 - i * 4.5, { speed: 1.6 });
      });
      await E.wait(3.4);
      tape.visible = true;
      crew[0].act("point", 2.5);
      alex.emote("relieved");
      await crew[0].say("Thanks for calling. We'll make it safe.");
      await alex.say("Report it, stay back, and follow the detour.");
    },
    bad: [
      async () => {
        alex.emote("serious");
        await alex.say("I'll just drag that branch away.");
        cam(E, [-2, 3.0, 8], [4.6, 1.0, 0]);
        await alex.walkTo(2.2, 0.8, { speed: 1.5 });
        sp.on = true;
        E.sfx?.("zap");
        alex.emote("surprised").act("surprise", 1.8);
        alex.bubble("⚡", 2.2);
        await E.wait(0.5);
        await alex.walkTo(-3.5, 3.0, { run: true });
        sp.on = false;
        alex.emote("worried");
        await alex.say("That cable is live! I could have been seriously hurt.");
      },
      async () => {
        alex.emote("neutral");
        await alex.say("I'll walk around the wire.");
        cam(E, [-2, 3.0, 8], [4.6, 1.0, 0]);
        await alex.walkTo(3.4, 3.4, { speed: 1.5 });
        sp.on = true;
        E.sfx?.("zap");
        alex.emote("surprised").act("surprise", 1.8);
        alex.bubble("❗", 2.2);
        await E.wait(0.4);
        await alex.walkTo(-3.5, 3.4, { run: true });
        sp.on = false;
        nb.emote("surprised");
        await nb.say("Don't go near it! Wires can electrify the ground!");
      },
    ],
  };
}

// ============================================================ LEVEL 12
export function L12(E: Engine): Stage {
  begin(E, { light: "overcast", fall: 0.45, wind: 0.45, snow: [0.9, 1], fogK: 0.5 });
  const k = new Kit();
  ground(k, 170);
  roadX(k, -40, 40, 0, 7, true);
  house(k, -16, -12.5, 0, { wall: 0xf3a3a8, roof: 0x4b5a9a, lit: 3 });
  house(k, -8, -12.5, 0, { wall: 0xb8dca4, roof: 0x8a5a3c, lit: 5 });
  house(k, 3, 12.5, PI, { wall: 0xf6dc8c, roof: 0xb4503c, lit: 7 });
  house(k, 11, 12.5, PI, { wall: 0x9fd0e8, roof: 0x6b4c8a, lit: 6 });
  shop(k, 22, -12, 0, { wall: 0xfafafa, roof: 0xd9473f, awning: [0xd9473f, 0xffffff], w: 8 });
  scatterTrees(k, { x0: -40, x1: 40, z0: -30, z1: -20, n: 26, seed: 121 });
  scatterTrees(k, { x0: -40, x1: 40, z0: 20, z1: 30, n: 26, seed: 122 });
  for (const x of [-24, -2, 16, 30]) lampPost(k, x, -5.9, 0);
  finish(E, k);
  const cl = label(["CLINIC"], 2.6, 0.7, "#ffffff", "#d9473f", 22, 4.7, -8.9);
  E.stage.add(cl);
  const icons = [
    iconSprite("🧣", 3.2).translateX(-12).translateY(7).translateZ(-11),
    iconSprite("💧", 3.2).translateX(7).translateY(7).translateZ(11),
    iconSprite("💊", 3.2).translateX(22).translateY(8.6).translateZ(-10),
  ];
  icons.forEach((i) => E.stage.add(i));
  const truck = makeCar({ kind: "van", color: 0xf2f2f2, lightbar: true, stripe: 0xff8a1a });
  truck.position.set(-28, 0, 1.9);
  truck.rotation.y = PI / 2;
  E.stage.add(truck);
  flashing(E, truck, true);
  const dana = mkChar(E, "dana", -24, 4.9, PI / 2);
  const cd = dana.hold(item("clip"), "L");
  cd.position.set(0, -0.05, 0.08);
  const north = [mkChar(E, "crowd0", -13.5, -7.8, 0), mkChar(E, "crowd3", -10.8, -7.8, 0)];
  const center = [mkChar(E, "crowd1", 5, 7.8, PI), mkChar(E, "crowd2", 8, 7.8, PI)];
  const clinic = [mkChar(E, "medic", 21, -7.4, 0), mkChar(E, "rosa", 23.4, -7.4, 0)];
  const all = [...north, ...center, ...clinic];
  const drop = async (name: string, x: number, z: number, n: number) => {
    const objs: THREE.Object3D[] = [];
    for (let i = 0; i < n; i++) {
      const b = item(name);
      b.scale.setScalar(2.2);
      b.position.set(x + (i - n / 2) * 0.9, 3, z + (i % 2) * 0.7);
      E.stage.add(b);
      objs.push(b);
    }
    await Promise.all(objs.map((o, i) => (async () => { await E.wait(i * 0.25); await E.moveTo(o, o.position.x, 0, o.position.z, 0.5, (t) => t * t); })()));
    return objs;
  };
  const overview = () => cam(E, [-1, 31, 24], [-1, 0, -3], { fov: 44, drift: 0.3 });
  return {
    intro: async () => {
      cam(E, [-1, 31, 24], [-1, 0, -3], { cut: true, fov: 44, drift: 0.3 });
      all.forEach((c) => c.look(null));
      dana.look(new THREE.Vector3(-8, 1, -8));
      await E.wait(1.0);
      dana.act("point", 3);
      cam(E, [-18, 11, 6], [-12, 1, -9], { fov: 44 });
      north.forEach((c) => c.emote("cold").act("shiver"));
      await dana.say("The north streets are freezing. They need blankets.");
      cam(E, [-2, 11, 28], [7, 1, 8], { fov: 44 });
      center.forEach((c) => c.emote("worried"));
      await dana.say("The town center has run out of water.");
      cam(E, [12, 11, 8], [22, 1, -8], { fov: 44 });
      clinic.forEach((c) => c.emote("worried"));
      await dana.say("And the clinic needs medicine, urgently.");
      overview();
      dana.emote("serious");
      await dana.say("One truck. Three needs. How do we share it?");
    },
    best: async () => {
      dana.emote("happy");
      await dana.say("Medicine first, then water, then blankets!");
      overview();
      await drive(E, truck, [[22, 1.9]], 10, { ease: true });
      const a = await drop("aid", 22, -5.2, 3);
      clinic.forEach((c) => c.emote("happy").act("cheer", 2));
      icons[2].visible = false;
      await E.wait(1.0);
      await drive(E, truck, [[6, 1.9]], 9, { ease: true });
      const b = await drop("water", 6.5, 5.6, 3);
      center.forEach((c) => c.emote("happy").act("cheer", 2));
      icons[1].visible = false;
      await E.wait(0.8);
      await drive(E, truck, [[-11, 1.9]], 9, { ease: true });
      const c = await drop("blanket", -12, -5.2, 3);
      north.forEach((n) => n.emote("happy").act("cheer", 2).act("shiver", false));
      icons[0].visible = false;
      void a;
      void b;
      void c;
      await E.wait(1.0);
      await dana.say("Everyone got what they needed most!");
    },
    bad: [
      async () => {
        dana.emote("neutral");
        await dana.say("Let's unload at the closest street.");
        await drive(E, truck, [[-11, 1.9]], 10, { ease: true });
        await drop("blanket", -12, -5.2, 3);
        await drop("water", -9.5, -5.6, 3);
        await drop("aid", -14, -5.6, 3);
        north.forEach((n) => n.emote("happy").act("shiver", false).act("cheer", 2));
        await E.wait(1.0);
        [...center, ...clinic].forEach((c) => c.emote("sad").bubble("😟", 3));
        icons[1].scale.setScalar(4);
        await dana.say("The clinic and the center are still waiting…");
      },
      async () => {
        dana.emote("neutral");
        await dana.say("Everyone gets the same box. That's fair, right?");
        await drive(E, truck, [[-11, 1.9]], 11, { ease: true });
        await drop("blanket", -12, -5.2, 3);
        await drive(E, truck, [[6, 1.9]], 11, { ease: true });
        await drop("blanket", 6.5, 5.6, 3);
        await drive(E, truck, [[22, 1.9]], 11, { ease: true });
        await drop("blanket", 22, -5.2, 3);
        north.forEach((n) => n.emote("happy").act("shiver", false));
        center.forEach((c) => c.emote("confused").bubble("💧❓", 3));
        clinic.forEach((c) => c.emote("confused").bubble("💊❓", 3));
        await E.wait(1.4);
        await dana.say("Equal isn't always fair. They needed different things.");
      },
    ],
  };
}

// ============================================================ LEVEL 13
export function L13(E: Engine): Stage {
  begin(E, { light: "dusk", fall: 0.4, wind: 0.4, snow: [0.92, 1] });
  const k = new Kit();
  ground(k, 170);
  roadX(k, -45, 45, -17, 6, true);
  roadX(k, -45, 45, 20, 6, true);
  k.g.box([26, 0.12, 20], 0xc9ced6, [0, 0.06, 0]);
  k.m.cyl([4.2, 0.7, 4.2], 0x9aa4b4, [0, 0.35, 0]).cyl([0.8, 1.6, 0.8], 0x9aa4b4, [0, 1.1, 0]);
  k.m.cap("dome", [4.0, 0.3, 4.0], [0, 0.7, 0]);
  k.m.cap("dome", [1.0, 0.3, 1.0], [0, 1.9, 0]);
  shop(k, -10, -22, 0, { wall: 0xf6a99b, roof: 0x4f78b8, awning: [0xd9573f, 0xfdf7ea], w: 9 });
  shop(k, 5, -22, 0, { wall: 0xa9c4f0, roof: 0x8a5a3c, awning: [0x3f7a58, 0xfdf7ea], w: 8 });
  house(k, 18, -22, 0, { wall: 0xf6dc8c, roof: 0xb4503c, lit: 7 });
  bench(k, -7, 6.5, PI);
  bench(k, 7, 6.5, PI);
  bench(k, -9.5, -1, PI / 2);
  for (const [x, z] of [[-11, -8], [11, -8], [-11, 8], [11, 8]]) lampPost(k, x, z, 0);
  scatterTrees(k, { x0: -40, x1: 40, z0: -40, z1: -28, n: 24, seed: 131 });
  scatterTrees(k, { x0: -40, x1: 40, z0: 28, z1: 40, n: 24, seed: 132 });
  finish(E, k);
  const board = new THREE.Group();
  board.add(new Mesher().box([0.15, 2.6, 0.15], 0x59606b, [-1.4, 1.3, 0]).box([0.15, 2.6, 0.15], 0x59606b, [1.4, 1.3, 0]).build(M.vc));
  const bs = label(["OFFICIAL TOWN INFO", "Roads: CLOSED", "Shelter: OPEN"], 3.2, 1.5, "#e6f7e9", "#1f5a38", 0, 2.1, 0.05);
  board.add(bs);
  put(E, board, 7.6, 0, -2.6, -0.5);
  const rumor = label(["ALERT!!", "Roads OPEN, Shelter CLOSED!", "FORWARD TO ALL!"], 3.4, 1.5, "#fff2a8", "#b3261e", 0, 4.0, 0);
  rumor.scale.setScalar(0.001);
  E.stage.add(rumor);
  const mia = mkChar(E, "mia", -1.4, 1.8, PI);
  const alex = mkChar(E, "alex", 2.4, 1.6, -PI * 0.8);
  const sam = mkChar(E, "sam", -3.6, -1.2, PI * 0.6);
  const lena = mkChar(E, "lena", 3.8, -2.0, -PI * 0.6);
  const rosa = mkChar(E, "rosa", 0.6, -4.4, 0);
  const all = [mia, alex, sam, lena, rosa];
  const phs = all.map((c) => c.hold(makePhone()));
  void phs;
  const ring = () => {
    all.forEach((c) => c.look(rumor));
  };
  const spread = async (n: number) => {
    for (let i = 0; i < n; i++) {
      const a = all[i % all.length],
        b = all[(i + 2) % all.length];
      fly(E, "✉️", [a.pos.x, 1.9, a.pos.z], [b.pos.x, 1.9, b.pos.z], 1.1, 0.6, 1.5);
      await E.wait(0.3);
    }
  };
  return {
    intro: async () => {
      cam(E, [-1, 4.4, 13.5], [0.8, 1.7, -0.5], { cut: true, fov: 48 });
      all.forEach((c) => c.act("read"));
      await E.wait(0.8);
      E.tween(rumor.scale, { x: 1, y: 1, z: 1 }, 0.5);
      E.sfx?.("ping");
      ring();
      alex.emote("surprised");
      await alex.say("Did you see this message?");
      sam.emote("confused").bubble("❓", 2.4);
      lena.emote("confused").bubble("😕", 2.4);
      await E.wait(0.4);
      mia.emote("confused");
      await mia.say("Is it true? Nobody knows…");
    },
    best: async () => {
      mia.act("read", false).emote("serious");
      await mia.say("Let me check the official town information first.");
      cam(E, [6.5, 2.8, 4.5], [9, 1.6, -3.5], { fov: 46 });
      await mia.walkTo(8.4, -1.8);
      mia.faceYaw(PI + 0.5);
      mia.look(bs);
      mia.emote("happy");
      await E.wait(0.8);
      fly(E, "❌", [0, 4.4, 0], [0, 6, 0], 1.0, 1.0, 0.2);
      E.tween(rumor.scale, { x: 0.001, y: 0.001, z: 0.001 }, 0.6);
      await mia.say("The rumor is false! Roads are closed, the shelter is open.");
      cam(E, [-1, 3.6, 10.5], [1.5, 1.6, -0.2]);
      await mia.walkTo(1.0, 1.0);
      all.forEach((c) => c.look(null));
      for (const c of [alex, sam, lena, rosa]) fly(E, "✅", [mia.pos.x, 2.0, mia.pos.z], [c.pos.x, 2.0, c.pos.z], 0.9, 0.6, 1);
      await E.wait(0.9);
      all.forEach((c) => c.act("read", false).emote("relieved"));
      mia.emote("happy");
      await mia.say("Please share the official info, not the rumor.");
    },
    bad: [
      async () => {
        mia.emote("happy");
        await mia.say("Just in case, I'll forward it to everyone!");
        await spread(10);
        const far: [number, number, number][] = [[-24, 6, -22], [26, 6, -20], [-20, 6, 22], [24, 6, 20]];
        for (const f of far) fly(E, "✉️", [0, 2, 0], f, 2.6, 0.9, 4);
        E.sfx?.("ping");
        sam.emote("worried").walkTo(-8, 17, { run: true });
        lena.emote("worried").walkTo(8, -17, { run: true });
        await E.wait(1.8);
        alex.emote("worried");
        await alex.say("Wait… people are heading to a closed road!");
        mia.emote("worried");
        await mia.say("Oh no. I should have checked first.");
      },
      async () => {
        mia.emote("neutral");
        await mia.say("It's not my problem.");
        mia.act("read", false);
        await mia.walkTo(-1, 9, { speed: 1.3 });
        await spread(10);
        [alex, lena, rosa].forEach((c) => c.emote("confused").bubble("❓", 3));
        cam(E, [-1, 3.6, 10.5], [0, 1.6, -0.2]);
        await E.wait(1.2);
        await sam.say("Everyone's confused. Nobody is correcting it.");
        rosa.emote("worried");
      },
    ],
  };
}

// ============================================================ LEVEL 14
export function L14(E: Engine): Stage {
  begin(E, { light: "night", fall: 1, wind: 1, snow: [0.95, 1], fogK: 1.2 });
  const k = new Kit();
  street(k, { seed: 141, skip: [[-5, 5]], trees: 40, lit: 0b111 });
  const hs = house(k, 0, -12.5, 0, { wall: 0xf2b49c, roof: 0x3f6fa8, lit: 7 });
  fence(k, -3.2, -6.4, 3, 0);
  fence(k, 3.2, -6.4, 3, 0);
  finish(E, k);
  const sg = label(["EVACUATION ROUTE →", "Shelter · 5 km"], 3.2, 1.0, "#1f7a45", "#ffffff", 9, 3.2, -4.6);
  const post = new Mesher().box([0.14, 3.4, 0.14], 0x59606b, [9, 1.7, -4.7]).build(M.vc);
  E.stage.add(sg, post);
  const door = makeDoor(0xc4553d);
  put(E, door, hs.door.x - 0.45, 0, hs.door.z);
  const police = makeCar({ kind: "police", color: 0xf4f7fb, lightbar: true });
  police.position.set(-7, 0, 2.0);
  police.rotation.y = PI / 2;
  E.stage.add(police);
  flashing(E, police, true);
  const reed = mkChar(E, "reed", -3.4, 3.4, PI * 0.7);
  const sam = mkChar(E, "sam", -0.9, -8.4, 0.3);
  const lena = mkChar(E, "lena", 0.7, -8.2, -0.3);
  const mia = mkChar(E, "mia", 0.0, -7.6, 0);
  const tv = item("tv");
  tv.position.set(-2.4, 0, -7.8);
  tv.scale.setScalar(1.3);
  E.stage.add(tv);
  const bag = item("bag");
  bag.position.set(1.5, 0, -7.4);
  bag.scale.setScalar(1.4);
  E.stage.add(bag);
  const car = makeCar({ color: 0xe2503d });
  car.position.set(6.5, 0, 2.6);
  car.rotation.y = PI / 2;
  E.stage.add(car);
  const bus = makeCar({ kind: "van", color: 0xffd23a, lightbar: false });
  bus.position.set(34, 0, 2.0);
  bus.rotation.y = -PI / 2;
  E.stage.add(bus);
  return {
    intro: async () => {
      cam(E, [-6.5, 3.4, 10], [-0.5, 1.4, -3], { cut: true, fov: 50 });
      reed.look(sam);
      sam.look(reed);
      lena.look(reed);
      reed.act("point", 3.4);
      reed.emote("serious");
      await reed.say("Evacuation order! Please leave now using the marked route.");
      E.sfx?.("siren");
      sam.emote("worried");
      lena.emote("worried");
      mia.emote("worried").look(sam);
      cam(E, [3, 2.3, -1.2], [0, 1.2, -8.2], { fov: 46 });
      await sam.say("What do we take? The TV? The furniture?");
    },
    best: async () => {
      sam.look(null);
      lena.look(null);
      sam.emote("serious");
      await sam.say("Only essentials: the go-bag. Everyone ready?");
      const ph = sam.hold(makePhone());
      sam.act("call");
      await sam.say("Mom, we're evacuating along the marked route.");
      sam.act("call", false);
      ph.visible = false;
      await sam.walkTo(1.4, -7.1, { speed: 1.5 });
      bag.removeFromParent();
      sam.carry(bag);
      bag.scale.setScalar(1.6);
      cam(E, [-6, 3.2, 3], [2, 1.2, -4], { fov: 48 });
      await Promise.all([sam.walkPath([[1.2, -5.0], [3.8, 3.4], [16, 3.4]], { speed: 1.9 }), lena.walkPath([[0.6, -5.0], [2.8, 3.4], [15, 3.4]], { speed: 1.9 }), mia.walkPath([[0.2, -5.0], [3.0, 3.4], [14, 3.4]], { speed: 1.9 })]);
      cam(E, [26, 3.2, 8], [20, 1.2, 1]);
      [sam, lena, mia].forEach((c) => c.emote("relieved"));
      drive(E, bus, [[24, 2.0]], 8, { ease: true });
      await E.wait(2.6);
      await sam.say("Calm, quick and on the official route.");
    },
    bad: [
      async () => {
        sam.look(null);
        await sam.say("It's probably not that serious. Let's wait and see.");
        cam(E, [-6, 3.2, 7], [1, 1.2, -2], { fov: 48 });
        const convoy = [makeCar({ color: 0x3f7ad8 }), makeCar({ color: 0x4aa86a }), makeCar({ color: 0xf0a030 })];
        convoy.forEach((c, i) => {
          c.position.set(-40 - i * 8, 0, -1.9);
          c.rotation.y = PI / 2;
          E.stage.add(c);
          drive(E, c, [[60, -1.9]], 9);
        });
        await E.wait(4.0);
        E.setWeather({ fall: 1, wind: 1.3 });
        reed.walkTo(-1, -3.6, { speed: 2 });
        mia.emote("worried").bubble("😟", 2.6);
        await E.wait(2.0);
        reed.faceTo(0, -8);
        await reed.say("The road is getting dangerous! You must leave right now!");
        sam.emote("worried");
        await sam.say("We should have gone when we were told.");
      },
      async () => {
        sam.look(null);
        await sam.say("We can't leave the TV and furniture behind!");
        cam(E, [-3.5, 3.8, 10.5], [2.5, 1.2, -1.8], { fov: 50 });
        const stuff = [tv, item("stack"), item("bag"), item("stack")];
        stuff.slice(1).forEach((s) => (s.visible = false, E.stage.add(s)));
        for (let i = 0; i < 4; i++) {
          const who = i % 2 ? lena : sam;
          const o = stuff[i];
          o.visible = true;
          if (o !== tv) o.position.set(0.5 + i * 0.3, 0, -7.4);
          o.removeFromParent();
          E.stage.add(o);
          await who.walkTo(o.position.x, o.position.z + 0.7, { speed: 1.8 });
          who.carry(o);
          await who.walkTo(6.2, 1.2 + i * 0.1, { speed: 1.7 });
          const r = who.release(E.stage);
          if (r) await E.moveTo(r, 6.5 + (i % 2) * 0.1, 1.55 + Math.floor(i / 2) * 0.6, 2.6, 0.4);
          who.act("carry", false);
        }
        E.setWeather({ fall: 1, wind: 1.3 });
        await E.wait(2.0);
        mia.emote("sad").bubble("🥶", 3);
        reed.walkTo(2, -2, { speed: 2 });
        await E.wait(1.2);
        await reed.say("Too late to pack more! Go now, the roads are getting worse!");
        sam.emote("worried");
        await sam.say("Belongings can be replaced. People can't.");
      },
    ],
  };
}

// ============================================================ LEVEL 15
export function L15(E: Engine): Stage {
  begin(E, { light: "sunrise", fall: 0.0, wind: 0.2, snow: [1, 1] });
  const k = new Kit();
  street(k, { seed: 151, skip: [[-5, 5]], trees: 40, lit: 0b010 });
  house(k, 0, -12.5, 0, { wall: 0xc9a9e8, roof: 0x4b5a9a, lit: 0b110 });
  snowman(k, 6.5, -7.8);
  snowman(k, -12, 7.6);
  wire(k, [-18, 7.2, -5.9], [4.6, 7.0, -5.9], 0.5);
  wire(k, [4.6, 7.0, -5.9], [1.4, 0.15, -2.6], 0.2, 0x111318);
  finish(E, k);
  const pk = new Kit();
  utilityPole(pk, 0, 0, 0, 7.5);
  const pole = pk.finish();
  pole.position.set(7.0, 0, -5.9);
  pole.rotation.z = 0.32;
  E.stage.add(pole);
  const sp = sparks(E, 1.4, 0.3, -2.6);
  const hz = new THREE.Group();
  const hm = new Mesher();
  for (const [x, z] of [[-1, -4.4], [4, -4.4], [-1, -0.6], [4, -0.6]] as [number, number][]) hm.cyl([0.5, 0.06, 0.5], 0x2c3038, [x, 0.03, z]).cone([0.42, 0.7, 0.42], 0xff7a1a, [x, 0.4, z]);
  hm.box([5, 0.06, 0.06], 0xffd23a, [1.5, 0.8, -4.4]).box([5, 0.06, 0.06], 0xffd23a, [1.5, 0.8, -0.6]);
  hz.add(hm.build(M.char));
  hz.visible = false;
  E.stage.add(hz);
  const alex = mkChar(E, "alex", -14, 3.2, PI / 2);
  const sam = mkChar(E, "sam", -9, -7.6, 0.4);
  const lena = mkChar(E, "lena", 8.5, 6.6, PI);
  const alder = mkChar(E, "alder", 0.2, -8.6, 0.3);
  const mia = mkChar(E, "mia", 6.0, -7.0, 0.6);
  const shov = [sam, lena].map((c) => {
    const s = item("shovel");
    c.hold(s, "R");
    s.rotation.set(1.0, 0, 0);
    s.position.set(0, -0.1, 0.05);
    return s;
  });
  void shov;
  const crew = mkChar(E, "worker", 30, 4.4, -PI / 2);
  crew.root.visible = false;
  const reed = mkChar(E, "reed", 24, 4, -PI / 2);
  reed.root.visible = false;
  const van = makeCar({ kind: "van", color: 0xffa21a, lightbar: true });
  van.position.set(46, 0, -1.9);
  van.rotation.y = -PI / 2;
  E.stage.add(van);
  return {
    intro: async () => {
      cam(E, [-6, 3.0, 8.2], [1, 1.5, -2.4], { cut: true, fov: 48 });
      E.sfx?.("birds");
      alex.walkTo(-3.2, 3.4, { speed: 1.5 });
      await E.wait(2.6);
      alex.look(new THREE.Vector3(4, 4, -5.9));
      alex.emote("happy");
      await alex.say("The storm is over! The sun is out!");
      alex.emote("worried").bubble("⚠️", 2.6);
      await alex.say("But that pole near the road looks damaged.");
      sam.emote("happy");
      sam.act("wave", 1.6);
      await sam.say("Neighbors are starting to dig out!");
    },
    best: async () => {
      alex.look(null).emote("serious");
      await alex.say("I'll stay back, report it, and wait for the all-clear.");
      const ph = alex.hold(makePhone());
      alex.act("call");
      await E.wait(2.0);
      alex.act("call", false);
      ph.visible = false;
      hz.visible = true;
      flashing(E, van, true);
      cam(E, [14, 3.4, 9], [3, 1.4, -1.6], { fov: 48 });
      drive(E, van, [[16, -1.9]], 7, { ease: true });
      await E.wait(3.0);
      crew.root.visible = true;
      crew.place(15.5, 1.6, -PI / 2);
      crew.walkTo(6, -2.8, { speed: 1.6 });
      reed.root.visible = true;
      reed.place(16, 4, -PI / 2);
      reed.walkTo(8, 3.0, { speed: 1.6 });
      await E.wait(3.6);
      reed.act("point", 2).emote("happy");
      await reed.say("Thanks for reporting. The crew will fix it. Other areas are clear.");
      cam(E, [-4, 3.4, 8.4], [0, 1.4, -4.5], { fov: 50 });
      [sam, lena, alex].forEach((c) => c.look(null).emote("happy"));
      sam.act("shovel");
      lena.walkTo(-3.5, -4.2, { speed: 1.6 });
      lena.act("shovel");
      alex.walkTo(-1.4, -4.6, { speed: 1.6 });
      alex.act("shovel");
      alder.act("wave", 4);
      alder.emote("happy");
      mia.act("cheer", 3);
      await E.wait(3.4);
      await alder.say("What wonderful neighbors!");
      E.sfx?.("cheer");
    },
    bad: [
      async () => {
        alex.look(null).emote("neutral");
        await alex.say("I'll go take a closer look.");
        cam(E, [-6, 3.0, 8], [3, 1.2, -2.4]);
        await alex.walkTo(0.6, 0.6, { speed: 1.5 });
        sp.on = true;
        E.sfx?.("zap");
        alex.emote("surprised").act("surprise", 1.6).bubble("⚡", 2.2);
        await E.wait(0.5);
        await alex.walkTo(-6, 3.4, { run: true });
        sp.on = false;
        reed.root.visible = true;
        reed.place(18, 4, -PI / 2);
        reed.walkTo(2, 4, { speed: 2.2 });
        await E.wait(3.4);
        reed.act("wave", 2).emote("serious");
        await reed.say("Stay far from damaged poles until crews say it's safe!");
        alex.emote("worried");
      },
      async () => {
        alex.emote("neutral");
        await alex.say("Cleanup isn't my job. I'll go home.");
        await alex.walkTo(-18, 3.4, { speed: 1.5 });
        cam(E, [4, 2.8, -1.6], [0.2, 1.3, -8.4], { fov: 46 });
        sam.act("shovel");
        lena.walkTo(-6, -8.5, { speed: 1.5 });
        lena.act("shovel");
        alder.emote("sad").bubble("❄", 3);
        await E.wait(2.0);
        await alder.say("My path is still buried… I wish someone would help.");
        sam.emote("worried");
      },
    ],
  };
}

