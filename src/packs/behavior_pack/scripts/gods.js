// The gods and the monsters, the parts entity JSON can't do:
//  - offerings: give a god what it wants and it gives you a gift (once in a while)
//  - Thor calls lightning down on what he fights; Mjölnir calls it where you look
//  - the Fire Giant's blows set you alight
//  - Idun's Apple heals and strengthens, and takes away every bad effect
//  - Gleipnir binds Fenrir, but only once he is weakened
//  - a Yggdrasil Seed grows the world tree in front of you
import { system, world, ItemStack } from '@minecraft/server';
import { APPLE, BEINGS, GEAR, PLACES, THUNDER } from './data.js';
import { isCreative, NS, safely, takeItems, tell } from './util.js';

// ---------------------------------------------------------------- offerings

/** Picks a gift from a god's list (by weight). `roll` in [0, 1). */
export function pickGift(gift, roll = Math.random()) {
  const total = gift.gives.reduce((s, g) => s + (g.weight ?? 1), 0);
  let at = roll * total;
  for (const g of gift.gives) {
    at -= g.weight ?? 1;
    if (at < 0) return g;
  }
  return gift.gives[gift.gives.length - 1];
}

const fullId = (id) => (id.includes(':') ? id : `minecraft:${id}`);
const nameOf = (id) => safely(() => ({ translate: new ItemStack(fullId(id)).localizationKey })) ?? { text: id };
const godName = (god) => ({ translate: `entity.${god.typeId}.name` });

/** A player's offering to a god. Returns the gift given, or null. */
export function offer(player, god, now = world.getAbsoluteTime()) {
  const being = BEINGS[god.typeId];
  const gift = being?.gift;
  if (!gift) return null;
  const key = `${NS}:gift_${being.id}`;
  const last = safely(() => player.getDynamicProperty(key)) ?? -1e12;
  if (now - last < gift.cooldown * 20) {
    tell(player, `${NS}.gift.wait`, godName(god));
    return null;
  }
  if (gift.wants && !isCreative(player) && !takeItems(player, fullId(gift.wants), 1)) return null;
  const g = pickGift(gift);
  const n = (g.min ?? 1) + Math.floor(Math.random() * ((g.max ?? 1) - (g.min ?? 1) + 1));
  safely(() => player.setDynamicProperty(key, now));
  safely(() => god.dimension.spawnItem(new ItemStack(fullId(g.item), n), { x: player.location.x, y: player.location.y + 0.5, z: player.location.z }));
  safely(() => god.dimension.playSound('random.levelup', god.location, { pitch: 0.8 }));
  safely(() => god.playAnimation(`animation.${NS}.${being.id}.cast`));
  tell(player, `${NS}.gift`, godName(god));
  return g;
}

// ---------------------------------------------------------------- lightning

/** Lightning strikes at `at`. Returns the bolt. */
export function strike(dim, at) {
  return dim.spawnEntity('minecraft:lightning_bolt', { x: at.x, y: at.y, z: at.z });
}

/** Where Mjölnir's lightning falls for a player: what they look at, up to THUNDER.range blocks. */
export function thunderTarget(player) {
  const e = safely(() => player.getEntitiesFromViewDirection({ maxDistance: THUNDER.range }))?.find((h) => h.entity?.isValid)?.entity;
  if (e) return e.location;
  const b = safely(() => player.getBlockFromViewDirection({ maxDistance: THUNDER.range, includeLiquidBlocks: true }));
  if (b) return { x: b.block.location.x + 0.5, y: b.block.location.y + 1, z: b.block.location.z + 0.5 };
  return null;
}

/** entity id -> tick Thor may strike again */
const thunderReady = new Map();

function thorsThunder(thor, being) {
  const target = safely(() => thor.target);
  if (!target?.isValid) return false;
  const now = system.currentTick;
  if (now < (thunderReady.get(thor.id) ?? 0)) return false;
  thunderReady.set(thor.id, now + being.thunder.cooldown * 20);
  safely(() => thor.playAnimation(`animation.${NS}.${being.id}.cast`));
  safely(() => strike(thor.dimension, target.location));
  return true;
}

// ---------------------------------------------------------------- Idun's apple

const BAD = ['poison', 'wither', 'weakness', 'slowness', 'mining_fatigue', 'nausea', 'blindness', 'hunger', 'darkness', 'bad_omen', 'levitation', 'fatal_poison'];

export function eatApple(player) {
  for (const id of BAD) safely(() => player.removeEffect(id));
  for (const e of APPLE.effects) safely(() => player.addEffect(e.id, e.seconds * 20, { amplifier: e.amplifier }));
}

// ---------------------------------------------------------------- Gleipnir

/** Can Fenrir be bound now (is he weak enough)? */
export function canBind(fenrir) {
  const being = BEINGS[fenrir.typeId];
  if (!being?.bind) return false;
  const h = safely(() => fenrir.getComponent('minecraft:health'));
  return !!h && h.currentValue <= h.effectiveMax * being.bind.below;
}

// ---------------------------------------------------------------- the world tree

/** Grows Yggdrasil with its middle `ahead` blocks in front of `at` (looking `yaw`). Returns its corner. */
export function growYggdrasil(dim, at, yaw) {
  const s = world.structureManager.get(`${NS}:yggdrasil`);
  if (!s) return null;
  const p = PLACES.yggdrasil;
  const rad = (yaw * Math.PI) / 180;
  const cx = Math.floor(at.x - Math.sin(rad) * p.seedAhead), cz = Math.floor(at.z + Math.cos(rad) * p.seedAhead);
  const half = Math.floor(p.size[0] / 2);
  const corner = { x: cx - half, y: Math.floor(at.y) - p.skirt, z: cz - half };
  world.structureManager.place(s, dim, corner);
  return corner;
}

export function setupGods() {
  // Offerings, and Gleipnir on Fenrir.
  world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
    const { player, target, itemStack } = event;
    const being = BEINGS[target?.typeId];
    if (!being) return;
    if (being.gift) {
      const wants = being.gift.wants ? fullId(being.gift.wants) : null;
      event.cancel = true;
      system.run(() => safely(() => {
        if (wants && itemStack?.typeId !== wants) return tell(player, `${NS}.gift.wants`, godName(target), nameOf(wants));
        offer(player, target);
      }));
      return;
    }
    if (being.bind && itemStack?.typeId === `${NS}:gleipnir`) {
      if (!canBind(target)) {
        event.cancel = true;
        system.run(() => tell(player, `${NS}.bind.strong`));
        return;
      }
      system.runTimeout(() => safely(() => {
        if (target.getComponent('minecraft:is_tamed')) {
          tell(player, `${NS}.bound`);
          target.dimension.playSound('random.anvil_land', target.location, { pitch: 0.6 });
        }
      }), 2);
    }
  });

  // Thor's thunder: lightning on what he fights.
  system.runInterval(() => {
    for (const player of world.getPlayers()) {
      for (const e of safely(() => player.dimension.getEntities({ families: ['god'], location: player.location, maxDistance: 64 })) ?? []) {
        const being = BEINGS[e.typeId];
        if (being?.power === 'thunder') safely(() => thorsThunder(e, being));
      }
    }
  }, 10);

  // The Fire Giant's blows set you alight.
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity }) => {
    const being = BEINGS[damagingEntity?.typeId];
    if (being?.power === 'burn' && hitEntity?.isValid) safely(() => hitEntity.setOnFire(being.burn.seconds, true));
  });

  // Mjölnir calls the lightning; a Yggdrasil Seed grows the tree.
  world.afterEvents.itemUse.subscribe(({ source: player, itemStack }) => {
    const gear = GEAR[itemStack?.typeId];
    if (!gear || player.typeId !== 'minecraft:player') return;
    if (gear.kind === 'hammer') {
      const category = `${NS}_thunder`;
      if (safely(() => player.getItemCooldown(category)) > 0) return;
      const at = thunderTarget(player);
      if (!at) return;
      safely(() => player.startItemCooldown(category, THUNDER.cooldown * 20));
      safely(() => strike(player.dimension, at));
    }
    if (gear.kind === 'tree') {
      system.run(() => safely(() => {
        if (!growYggdrasil(player.dimension, player.location, player.getRotation().y)) return;
        if (!isCreative(player)) takeItems(player, itemStack.typeId, 1);
        tell(player, `${NS}.seed.grown`);
      }));
    }
  });

  world.afterEvents.itemCompleteUse.subscribe(({ itemStack, source }) => {
    if (GEAR[itemStack?.typeId]?.kind === 'apple') safely(() => eatApple(source));
  });

  world.afterEvents.entityRemove.subscribe(({ removedEntityId }) => thunderReady.delete(removedEntityId));
}
