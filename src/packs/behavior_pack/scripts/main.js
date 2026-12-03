import { BlockVolume, ItemStack, system, world } from '@minecraft/server';
import { BEINGS, CHARIOT, FLAGS, ITEMS, PLACES, SHIPS } from './data.js';
import { initial, step } from './sea.js';
import { sail, setupShips } from './ships.js';
import { rage, rally, setupCrew } from './crew.js';
import { inFront, setupShields, testing as shieldTest, wouldBlock } from './shields.js';
import { buildLonghouse, findLanding, raid, setupRaids } from './raids.js';
import { canBind, growYggdrasil, pickGift, setupGods, strike } from './gods.js';
import { setupChariot, target as chariotTarget } from './chariot.js';
import { depth, rise, setupSerpent } from './serpent.js';
import { LOG, NS, safely } from './util.js';

setupShips();
setupCrew();
setupShields();
setupRaids();
setupGods();
setupChariot();
setupSerpent();

// ---------------------------------------------------------------- self test

/**
 * Used by tools/bds-test.sh (`scriptevent vikings:selftest`), after it has summoned
 * one of every entity: every being, ship and banner can be spawned and every item
 * exists; a longship sails; a shield blocks a blow from the front (and not from
 * behind); the Jarl rallies and the berserker rages; a raid finds its landing and
 * comes ashore; the Longhouse Kit builds a house with its door towards you.
 */
/** Where the planks are at y -58 in a box (for finding a misplaced longhouse). */
function scan(dim, x0, x1, z0, z1) {
  const out = [];
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const t = safely(() => dim.getBlock({ x, y: -60, z })?.typeId);
    if (t === 'minecraft:spruce_log') out.push(`${x},${z}`);
  }
  return out.slice(0, 12).join(' ');
}

function selfTest() {
  const problems = [];
  const dim = world.getDimension('overworld');
  const at = { x: 0.5, y: -60, z: 20.5 };
  const spawned = {};
  for (const type of [...Object.keys(BEINGS), ...Object.keys(SHIPS), ...FLAGS, `${NS}:${CHARIOT.id}`]) {
    const e = safely(() => dim.spawnEntity(type, at));
    if (!e?.isValid) problems.push(`could not spawn ${type}`);
    else spawned[type] = e;
  }
  for (const id of ITEMS) {
    try {
      new ItemStack(id, 1);
    } catch {
      problems.push(`missing item ${id}`);
    }
  }
  // The sea model: a longship with full sail picks up speed.
  let s = initial(0);
  const ship = SHIPS[`${NS}:longship`];
  for (let t = 0; t < 100; t++) s = step(s, { fwd: 1, side: 0 }, ship.sea, { floating: true, inWater: false, grounded: false, wind: { yaw: 0, strength: 1 } }).state;
  if (!(s.speed > ship.sea.top * 0.5)) problems.push(`the longship only reached ${s.speed}`);

  // Shields: a warrior facing south blocks (sometimes) a raider in front, never one behind.
  const warrior = spawned[`${NS}:viking_warrior`];
  const raider = spawned[`${NS}:viking_raider`];
  if (warrior && raider) {
    safely(() => {
      warrior.teleport({ x: 0.5, y: -60, z: 30.5 }, { rotation: { x: 0, y: 0 } });
      raider.teleport({ x: 0.5, y: -60, z: 32.5 });
    });
    const src = { damagingEntity: raider };
    if (!inFront(warrior, raider.location)) problems.push('the raider is not in front of the warrior');
    if (!wouldBlock(warrior, src, 0)) problems.push('the warrior did not block a blow from the front');
    if (wouldBlock(warrior, src, 0.99)) problems.push('the warrior blocked beyond his chance');
    safely(() => raider.teleport({ x: 0.5, y: -60, z: 28.5 }));
    if (wouldBlock(warrior, src, 0)) problems.push('the warrior blocked a blow from behind');
  }
  if (shieldTest.mode === 'none') problems.push('shields are not set up');

  const jarl = spawned[`${NS}:viking_jarl`];
  if (jarl && !(safely(() => rally(jarl)) >= 1)) problems.push('the Jarl did not rally');
  const berserker = spawned[`${NS}:berserker`];
  if (berserker && !safely(() => rage(berserker))) problems.push('the berserker did not rage');

  // A raid: a bay of water to the east of a strip of land.
  safely(() => dim.fillBlocks(new BlockVolume({ x: 30, y: -62, z: 40 }, { x: 50, y: -61, z: 60 }), 'minecraft:water'));
  const landing = safely(() => findLanding(dim, { x: 22, y: -60, z: 50 }, { near: 12, far: 24 }));
  if (!landing) problems.push(`no raid landing found (top at 40,50: ${safely(() => dim.getTopmostBlock({ x: 40, z: 50 })?.typeId)} ${safely(() => dim.getTopmostBlock({ x: 40, z: 50 })?.location.y)}; at 22,50: ${safely(() => dim.getTopmostBlock({ x: 22, z: 50 })?.typeId)})`);
  else {
    const r = safely(() => raid(dim, landing));
    if (!r?.ship?.isValid || r.crew.filter((e) => e.isValid).length !== 4) problems.push('the raid did not come ashore');
    else {
      for (const e of [r.ship, ...r.crew]) safely(() => e.remove());
    }
  }

  // The kit: looking north from (-40, -60, -20), the door is 3 ahead at (-40, -60, -23).
  const corner = safely(() => buildLonghouse(dim, { x: -39.5, y: -60, z: -19.5 }, 180));
  if (!corner) problems.push('the Longhouse Kit built nothing');
  else {
    const door = dim.getBlock({ x: -40, y: -60, z: -23 })?.typeId;
    const above = dim.getBlock({ x: -40, y: -58, z: -23 })?.typeId;
    if (door !== 'minecraft:air' || above !== 'minecraft:spruce_planks') problems.push(`the longhouse door is not towards you (${door}, ${above}; corner ${JSON.stringify(corner)}; logs at ${scan(dim, -50, -35, -45, -15)})`);
    // Looking east: the door 3 ahead to the east.
    safely(() => buildLonghouse(dim, { x: -39.5, y: -60, z: 30.5 }, 270));
    const east = dim.getBlock({ x: -37, y: -60, z: 30 })?.typeId, eastAbove = dim.getBlock({ x: -37, y: -58, z: 30 })?.typeId;
    if (east !== 'minecraft:air' || eastAbove !== 'minecraft:spruce_planks') problems.push(`turned east, the longhouse door is not towards you (${east}, ${eastAbove})`);
  }

  // The gods give gifts from their lists; Gleipnir holds Fenrir only once he is weakened.
  for (const [type, b] of Object.entries(BEINGS)) {
    if (!b.gift) continue;
    for (const roll of [0, 0.5, 0.999]) if (!pickGift(b.gift, roll)?.item) problems.push(`${type} gave nothing`);
  }
  const fenrir = spawned[`${NS}:fenrir`];
  if (fenrir) {
    if (canBind(fenrir)) problems.push('Fenrir could be bound at full strength');
    safely(() => fenrir.getComponent('minecraft:health').setCurrentValue(10));
    if (!canBind(fenrir)) problems.push('Fenrir could not be bound when weak');
  }
  // Mjölnir's lightning, the chariot's flight, and the serpent's deep water.
  const bolt = safely(() => strike(dim, { x: -20, y: -60, z: -20 }));
  if (!bolt?.isValid) problems.push('no lightning');
  const up = chariotTarget({ x: 0, y: 0.6, z: 0.8 }, 1, false);
  if (!(up.y > 0 && up.z > 0)) problems.push('the chariot does not fly where you look');
  if (chariotTarget({ x: 0, y: -1, z: 0 }, 1, true).y !== 0) problems.push('the chariot digs into the ground');
  if (depth(dim, { x: 40, y: -60, z: 50 }) < 2) problems.push(`the bay is not deep: ${depth(dim, { x: 40, y: -60, z: 50 })}`);
  const serpent = safely(() => rise(dim, { x: 40, y: -60, z: 50 }));
  if (serpent) safely(() => serpent.remove());

  for (const e of Object.values(spawned)) safely(() => e.remove());
  console.log(problems.length ? `${LOG} selftest FAIL: ${problems.join('; ')}` : `${LOG} selftest PASS (shields: ${shieldTest.mode})`);
}

/**
 * Used by tools/bds-test.sh: `scriptevent vikings:structuretest` puts a longhouse, a
 * fortress and a mound down and checks a little later that their people have come
 * and their chests are there.
 */
function structureTest() {
  const dim = world.getDimension('overworld');
  const places = [
    { name: 'longhouse', corner: { x: 40, y: -64, z: -40 } },
    { name: 'fortress', corner: { x: 60, y: -64, z: -60 } },
    { name: 'mound', corner: { x: 110, y: -64, z: -40 } },
    { name: 'yggdrasil', corner: { x: 20, y: -64, z: -110 } },
  ];
  for (const p of places) {
    const s = world.structureManager.get(`${NS}:${p.name}`);
    if (!s) return console.log(`${LOG} structures FAIL: no ${p.name} structure`);
    world.structureManager.place(s, dim, p.corner);
  }
  let tries = 0;
  const check = system.runInterval(() => {
    const problems = [];
    for (const p of places) {
      const spec = PLACES[p.name], c = p.corner, dy = spec.skirt;
      for (const [id, [x, h, z]] of spec.folk) {
        const found = dim.getEntities({ type: `${NS}:${id}`, location: { x: c.x + x + 0.5, y: c.y + dy + h, z: c.z + z + 0.5 }, maxDistance: 4 });
        if (!found.length) problems.push(`no ${id} in the ${p.name}`);
      }
      const [x, h, z] = spec.chest;
      const chest = dim.getBlock({ x: c.x + x, y: c.y + dy + h, z: c.z + z })?.typeId;
      if (chest !== 'minecraft:chest') problems.push(`no chest in the ${p.name} (found ${chest})`);
    }
    if (problems.length && ++tries < 30) return;
    system.clearRun(check);
    console.log(problems.length ? `${LOG} structures FAIL: ${problems.join('; ')}` : `${LOG} structures PASS after ${tries + 1} s`);
  }, 20);
}

/**
 * Used by tools/bds-test.sh: `scriptevent vikings:ramtest` drives a longship at full sail
 * at a stone shore for 15 seconds and checks it stopped with its bow at the land, not in it.
 */
function ramTest() {
  const dim = world.getDimension('overworld');
  dim.fillBlocks(new BlockVolume({ x: -60, y: -62, z: 30 }, { x: -30, y: -61, z: 50 }), 'minecraft:water');
  dim.fillBlocks(new BlockVolume({ x: -29, y: -62, z: 30 }, { x: -20, y: -58, z: 50 }), 'minecraft:stone');
  const ship = dim.spawnEntity(`${NS}:longship`, { x: -50.5, y: -60, z: 40.5 });
  ship.setRotation({ x: 0, y: -90 });
  let t = 0;
  const run = system.runInterval(() => {
    if (!ship.isValid) {
      system.clearRun(run);
      return console.log(`${LOG} ramtest FAIL: the ship is gone after ${t} ticks`);
    }
    safely(() => sail(ship, { fwd: 1, side: 0, pilot: true }));
    if (++t < 300) return;
    system.clearRun(run);
    const { x, y, z } = ship.location;
    // The bow stops at the shore (x -29), not inside it.
    const ok = [x, y, z].every(Number.isFinite) && x + SHIPS[`${NS}:longship`].reach < -28.4 && x > -45;
    console.log(ok ? `${LOG} ramtest PASS at ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}` : `${LOG} ramtest FAIL at ${x} ${y} ${z}`);
    safely(() => ship.remove());
  }, 1);
}

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id === `${NS}:ramtest`) safely(ramTest);
  if (event.id === `${NS}:selftest`) safely(selfTest);
  if (event.id === `${NS}:structuretest`) safely(structureTest);
});

world.afterEvents.worldLoad.subscribe(() => console.log(`${LOG} loaded`));
