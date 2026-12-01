// Thor's goat chariot flies. The entity has no gravity and no input component of its
// own; every tick this script moves each chariot near a player (the same rules as the
// Java edition's Chariot.java, and Santa's sleigh in our Christmas mod):
//  - ridden, walking forward: it flies where the driver looks, up and down too, and
//    speeds up smoothly; walking backwards slows it, letting go makes it hover
//  - nobody in it: it falls (gently, no damage) and comes to rest on the ground
// Hitting it while sneaking picks it up again.
import { ItemStack, system, world } from '@minecraft/server';
import { CHARIOT } from './data.js';
import { NS, particles, safely, tell } from './util.js';
import { ridersOf } from './ships.js';

const TYPE = `${NS}:${CHARIOT.id}`;
/** chariot id -> { v: velocity, pilot: id of the last pilot } */
const state = new Map();

const isSolid = (block) => !!block && !block.isAir && !block.isLiquid && !/snow_layer|short_grass|tall_grass|fern|flower|sapling|carpet|torch/.test(block.typeId);

function onGround(e) {
  const { x, y, z } = e.location;
  return isSolid(safely(() => e.dimension.getBlock({ x: Math.floor(x), y: Math.floor(y - 0.05), z: Math.floor(z) })));
}

/** Blocks per tick the chariot should go, from the driver's input and where they look. */
export function target(look, forward, grounded) {
  const fwd = forward > 0.3 ? 1 : forward < -0.3 ? -0.35 : 0;
  if (!fwd) return { x: 0, y: 0, z: 0 };
  const speed = CHARIOT.airSpeed * fwd;
  // On the ground it won't dig in: looking down just rolls it along.
  const y = grounded && look.y < 0 ? 0 : look.y * speed;
  return { x: look.x * speed, y, z: look.z * speed };
}

function fly(e) {
  let s = state.get(e.id);
  if (!s) state.set(e.id, (s = { v: { x: 0, y: 0, z: 0 }, pilot: undefined }));
  const pilot = ridersOf(e).find((r) => r.typeId === 'minecraft:player');
  const grounded = onGround(e);
  if (pilot) {
    if (s.pilot !== pilot.id) tell(pilot, `${NS}.chariot`);
    s.pilot = pilot.id;
    const forward = safely(() => pilot.inputInfo.getMovementVector().y) ?? 0;
    const t = target(pilot.getViewDirection(), forward, grounded);
    for (const k of ['x', 'y', 'z']) s.v[k] += (t[k] - s.v[k]) * CHARIOT.ease;
    safely(() => e.setRotation({ x: 0, y: pilot.getRotation().y }));
  } else {
    s.pilot = undefined;
    s.v.x *= 0.8;
    s.v.z *= 0.8;
    s.v.y = Math.max(s.v.y - 0.06, -0.7);
  }
  if (grounded && s.v.y < 0) s.v.y = 0;
  safely(() => {
    e.clearVelocity();
    e.applyImpulse(s.v);
  });
  // Sparks from the wheels in the air, as from a thunderstorm.
  if (pilot && !grounded && Math.hypot(s.v.x, s.v.y, s.v.z) > 0.2) particles(e.dimension, 'minecraft:electric_spark_particle', { x: e.location.x, y: e.location.y + 0.2, z: e.location.z }, 1, 1.2);
}

export function setupChariot() {
  system.runInterval(() => {
    const seen = new Set();
    for (const player of world.getPlayers()) {
      const near = safely(() => player.dimension.getEntities({ type: TYPE, location: player.location, maxDistance: 96 })) ?? [];
      for (const e of near) {
        if (seen.has(e.id)) continue;
        seen.add(e.id);
        safely(() => fly(e));
      }
    }
    for (const id of state.keys()) if (!seen.has(id)) state.delete(id);
  }, 1);

  // A player who hits the chariot while sneaking picks it up again.
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: player, hitEntity: chariot }) => {
    if (player?.typeId !== 'minecraft:player' || chariot?.typeId !== TYPE || !player.isSneaking) return;
    safely(() => {
      if (ridersOf(chariot).length) return;
      const at = chariot.location;
      chariot.remove();
      player.dimension.spawnItem(new ItemStack(TYPE, 1), at);
    });
  });
}
