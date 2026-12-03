// Sails every ship, every tick: reads the helmsman's keys, runs the shared sea model
// (sea.js, the same as the Java edition's Sea.java) and moves the entity. Ships have
// no gravity and no input component of their own. Also: picking a ship up (sneak and
// hit it).
import { ItemStack, system, world } from '@minecraft/server';
import { compass, hullPoints, initial, kmh, step, wind } from './sea.js';
import { SHIPS } from './data.js';
import { blockAt, forEachDimension, isCreative, isWater, NS, safely, tell } from './util.js';

/** ship id -> { s, sailing, greeted } */
const ships = new Map();

function stateOf(e) {
  let p = ships.get(e.id);
  if (!p) {
    p = { s: initial(e.getRotation().y), sailing: undefined, greeted: null };
    ships.set(e.id, p);
  }
  return p;
}

export const shipState = (e) => ships.get(e.id)?.s;
export const ridersOf = (e) => safely(() => e.getComponent('minecraft:rideable')?.getRiders()) ?? [];
const helmsman = (e) => ridersOf(e).find((r) => r.typeId === 'minecraft:player');

function readInput(pilot) {
  if (!pilot) return { fwd: 0, side: 0 };
  try {
    const mv = pilot.inputInfo.getMovementVector();
    return { fwd: Math.abs(mv.y) < 0.3 ? 0 : Math.sign(mv.y), side: Math.abs(mv.x) < 0.3 ? 0 : Math.sign(mv.x) };
  } catch {
    return { fwd: 0, side: 0 };
  }
}

/** Is there something solid (land, not water or grass) at this point? */
const solid = (b) => !!b && !b.isAir && !b.isLiquid && (safely(() => b.isSolid) ?? true);

/** Is there land under the bow (dir 1) or the stern (dir -1)? */
export function landAt(e, dir) {
  const { x, y, z } = e.location;
  const reach = SHIPS[e.typeId]?.reach ?? 1;
  return hullPoints(x, y, z, e.getRotation().y, reach, dir).some((p) => solid(blockAt(e.dimension, p.x, p.y, p.z)));
}

/** Where the ship is: afloat, pushed under, aground or in the air; and land at the bow or stern. */
export function environment(e) {
  const { x, y, z } = e.location;
  const below = blockAt(e.dimension, x, y - 0.05, z);
  const inWater = isWater(blockAt(e.dimension, x, y + 0.05, z));
  const floating = isWater(below) && !inWater;
  const grounded = !!below && !below.isAir && !below.isLiquid;
  return { floating, inWater, grounded, ahead: landAt(e, 1), astern: landAt(e, -1), wind: wind(world.getAbsoluteTime()) };
}

export function sail(e, input) {
  const spec = SHIPS[e.typeId];
  const p = stateOf(e);
  const env = environment(e);
  // Moored with nobody aboard: leave it be.
  if (!input.pilot && env.floating && p.s.speed === 0 && p.s.sail === 0) return p;
  const r = step(p.s, input, spec.sea, env);
  p.s = r.state;
  safely(() => {
    e.clearVelocity();
    e.applyImpulse({ x: r.vx, y: r.vy, z: r.vz });
    e.setRotation({ x: 0, y: r.state.yaw });
  });
  const sailing = spec.sea.rowed ? Math.abs(r.state.speed) > 0.02 : r.state.sail > 0.15;
  if (sailing !== p.sailing) {
    p.sailing = sailing;
    safely(() => e.setProperty(`${NS}:sailing`, sailing));
  }
  return p;
}

function hud(pilot, e, p) {
  const spec = SHIPS[e.typeId];
  const env = environment(e);
  if (env.grounded && !env.floating) return tell(pilot, `${NS}.hud.beached`);
  if (spec.sea.rowed) return tell(pilot, `${NS}.hud.rowboat`, kmh(p.s.speed));
  const w = wind(world.getAbsoluteTime());
  tell(pilot, `${NS}.hud.ship`, `${Math.round(p.s.sail * 100)}%`, kmh(p.s.speed), { translate: `${NS}.dir.${compass(w.yaw)}` });
}

function tick() {
  const now = system.currentTick;
  forEachDimension((dim) => {
    for (const e of dim.getEntities({ families: ['ship'] })) {
      if (!SHIPS[e.typeId]) continue;
      const pilot = helmsman(e);
      const input = { ...readInput(pilot), pilot: !!pilot };
      const p = safely(() => sail(e, input));
      if (!p) continue;
      if (pilot && now % 5 === 0) {
        if (p.greeted !== pilot.id) {
          p.greeted = pilot.id;
          safely(() => pilot.sendMessage({ translate: SHIPS[e.typeId].sea.rowed ? `${NS}.hud.oars` : `${NS}.hud.helm` }));
        }
        hud(pilot, e, p);
      }
      if (!pilot) p.greeted = null;
    }
  });
}

export function setupShips() {
  system.runInterval(tick, 1);

  // Sneak and hit a ship with nobody aboard to pick it up.
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity: player, hitEntity: ship }) => {
    if (player?.typeId !== 'minecraft:player' || !SHIPS[ship?.typeId] || !player.isSneaking) return;
    safely(() => {
      if (ridersOf(ship).length) return;
      const at = ship.location;
      ships.delete(ship.id);
      ship.remove();
      if (!isCreative(player)) player.dimension.spawnItem(new ItemStack(ship.typeId, 1), at);
    });
  });

  // Ships and banners are put down facing the way the player who put them down looks.
  world.afterEvents.entitySpawn.subscribe(({ entity }) => {
    safely(() => {
      if (!entity.typeId.startsWith(`${NS}:`) || !(SHIPS[entity.typeId] || entity.typeId.endsWith('_banner'))) return;
      if (safely(() => entity.getDynamicProperty('vikings:raid'))) return;
      const [player] = entity.dimension.getPlayers({ location: entity.location, maxDistance: 8, closest: 1 });
      if (player) entity.setRotation({ x: 0, y: player.getRotation().y });
    });
  });
  world.afterEvents.entityRemove.subscribe(({ removedEntityId }) => ships.delete(removedEntityId));
}

