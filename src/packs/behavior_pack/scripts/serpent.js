// The Midgard Serpent rises: now and then, when a player sails a ship far out over
// deep water, Jörmungandr comes up out of the deep near them. (Java: Serpent.java.)
import { Difficulty, system, world } from '@minecraft/server';
import { SERPENT, SHIPS } from './data.js';
import { isWater, NS, safely, tell } from './util.js';

/** How deep the water is under `at` (blocks of water, counting down from the surface). */
export function depth(dim, at) {
  let y = Math.floor(at.y), n = 0;
  // Find the surface first (the ship floats on it).
  while (n < 4 && !isWater(safely(() => dim.getBlock({ x: Math.floor(at.x), y, z: Math.floor(at.z) })))) {
    y--;
    n++;
  }
  let d = 0;
  while (d < 64 && isWater(safely(() => dim.getBlock({ x: Math.floor(at.x), y: y - d, z: Math.floor(at.z) })))) d++;
  return d;
}

/** Jörmungandr rises `SERPENT.distance` blocks from `at`, a few blocks under the surface. Returns it. */
export function rise(dim, at) {
  for (let k = 0; k < 8; k++) {
    const a = Math.random() * Math.PI * 2;
    const x = at.x + Math.cos(a) * SERPENT.distance, z = at.z + Math.sin(a) * SERPENT.distance;
    if (depth(dim, { x, y: at.y, z }) < 6) continue;
    const e = dim.spawnEntity(`${NS}:jormungandr`, { x, y: at.y - 4, z });
    for (const p of dim.getPlayers({ location: at, maxDistance: 96 })) {
      tell(p, `${NS}.serpent`);
      safely(() => p.playSound('mob.elderguardian.curse', { volume: 1.5, pitch: 0.6 }));
    }
    return e;
  }
  return null;
}

const last = new Map();

function maybeRise() {
  if (world.getDifficulty() === Difficulty.Peaceful) return;
  const now = system.currentTick;
  for (const player of world.getPlayers()) {
    const ship = safely(() => player.getComponent('minecraft:riding')?.entityRidingOn);
    if (!ship || !SHIPS[ship.typeId]) continue;
    if (now - (last.get(player.id) ?? -1e9) < SERPENT.cooldown * 60 * 20) continue;
    if (Math.random() * SERPENT.chance >= 1) continue;
    if (depth(player.dimension, ship.location) < SERPENT.depth) continue;
    last.set(player.id, now);
    safely(() => rise(player.dimension, ship.location));
  }
}

export function setupSerpent() {
  system.runInterval(() => safely(maybeRise), SERPENT.every * 20);
}
