// Small helpers shared by the scripts.
import { EquipmentSlot, GameMode, world } from '@minecraft/server';

export const NS = 'vikings';
export const LOG = '[Vikings]';
export const DIMENSIONS = ['overworld', 'nether', 'the_end'];
export const NOT_PLAYING = [GameMode.Creative, GameMode.Spectator];

export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const scale = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const length = (a) => Math.hypot(a.x, a.y, a.z);
export const norm = (a) => {
  const l = length(a) || 1;
  return scale(a, 1 / l);
};
/** Horizontal direction (for knockback), `k` long. */
export const flat = (v, k = 1) => {
  const d = Math.hypot(v.x, v.z) || 1;
  return { x: (v.x / d) * k, z: (v.z / d) * k };
};
export const centre = (e) => ({ x: e.location.x, y: e.location.y + 0.9, z: e.location.z });

/** Run fn, ignoring entities that have unloaded or died in the meantime. */
export function safely(fn) {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

export function forEachDimension(fn) {
  for (const name of DIMENSIONS) {
    let dim;
    try {
      dim = world.getDimension(name);
    } catch {
      continue;
    }
    fn(dim);
  }
}

/** The item in an entity's main hand, if it has hands. */
export function mainHand(entity) {
  return safely(() => entity.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Mainhand));
}

export function setMainHand(entity, stack) {
  safely(() => entity.getComponent('minecraft:equippable')?.setEquipment(EquipmentSlot.Mainhand, stack));
}

export const isLiving = (e) => e.isValid && e.typeId !== 'minecraft:item' && e.typeId !== 'minecraft:xp_orb' && !!safely(() => e.getComponent('minecraft:health'));

export const isPlaying = (e) => e.typeId !== 'minecraft:player' || !NOT_PLAYING.includes(safely(() => e.getGameMode()));

export function particles(dim, type, at, n = 1, spread = 0.3) {
  for (let k = 0; k < n; k++) {
    safely(() => dim.spawnParticle(type, { x: at.x + (Math.random() - 0.5) * spread, y: at.y + (Math.random() - 0.5) * spread, z: at.z + (Math.random() - 0.5) * spread }));
  }
}

/** A line of particles from a to b. */
export function line(dim, type, a, b, step = 0.5) {
  const d = sub(b, a);
  const n = Math.max(1, Math.ceil(length(d) / step));
  for (let k = 0; k <= n; k++) safely(() => dim.spawnParticle(type, add(a, scale(d, k / n))));
}

export const isCreative = (p) => safely(() => p.getGameMode()) === GameMode.Creative;

/** Is mob griefing on (cannonballs break blocks only then)? */
export const mayGrief = () => safely(() => world.gameRules.mobGriefing) ?? true;

/** Take `n` of item `id` from a player's inventory; false (and nothing taken) if they have fewer. */
export function takeItems(player, id, n = 1) {
  const inv = safely(() => player.getComponent('minecraft:inventory')?.container);
  if (!inv) return false;
  let have = 0;
  for (let i = 0; i < inv.size; i++) {
    const s = inv.getItem(i);
    if (s?.typeId === id) have += s.amount;
  }
  if (have < n) return false;
  let left = n;
  for (let i = 0; i < inv.size && left > 0; i++) {
    const s = inv.getItem(i);
    if (s?.typeId !== id) continue;
    const take = Math.min(left, s.amount);
    left -= take;
    if (s.amount === take) inv.setItem(i, undefined);
    else {
      s.amount -= take;
      inv.setItem(i, s);
    }
  }
  return true;
}

/** Does the player have any of item `id`? */
export function hasItem(player, id) {
  const inv = safely(() => player.getComponent('minecraft:inventory')?.container);
  if (!inv) return false;
  for (let i = 0; i < inv.size; i++) if (inv.getItem(i)?.typeId === id) return true;
  return false;
}

/** An action-bar message: a translation key and its %1$s, %2$s… arguments (strings or {translate}). */
export function tell(player, key, ...args) {
  safely(() => player.onScreenDisplay.setActionBar({
    translate: key,
    with: { rawtext: args.map((a) => (typeof a === 'object' ? a : { text: String(a) })) },
  }));
}

export const floor = (p) => ({ x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z) });
export const isWater = (b) => b?.typeId === 'minecraft:water' || b?.typeId === 'minecraft:flowing_water';
export const blockAt = (dim, x, y, z) => safely(() => dim.getBlock({ x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) }));
