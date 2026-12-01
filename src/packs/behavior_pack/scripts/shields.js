// The round shields. Bedrock items can't block by themselves, so the script does:
//  - a player sneaking with a shield in either hand turns aside blows (and arrows)
//    from the front, and the shield wears a little;
//  - a warrior carrying a shield (the warriors, shieldmaidens, the Jarl and the
//    raiders) now and then catches a blow from the front on it.
// The blocked hurt is cancelled before it happens (world.beforeEvents.entityHurt);
// where the game doesn't have that event, the damage is healed back straight after.
import { EquipmentSlot, system, world } from '@minecraft/server';
import { BEINGS, BLOCKING, GEAR } from './data.js';
import { isCreative, NS, safely, tell } from './util.js';

const isShield = (stack) => GEAR[stack?.typeId]?.kind === 'shield';

/** The shield a player holds (main hand first), and its slot. */
export function heldShield(player) {
  const eq = safely(() => player.getComponent('minecraft:equippable'));
  if (!eq) return null;
  for (const slot of [EquipmentSlot.Mainhand, EquipmentSlot.Offhand]) {
    const s = safely(() => eq.getEquipment(slot));
    if (isShield(s)) return { stack: s, slot };
  }
  return null;
}

/** Is `from` in front of `entity` (within BLOCKING.arc degrees of where it looks)? */
export function inFront(entity, from) {
  const d = { x: from.x - entity.location.x, z: from.z - entity.location.z };
  const len = Math.hypot(d.x, d.z);
  if (len < 0.01) return true;
  const yaw = entity.getRotation().y * (Math.PI / 180);
  const look = { x: -Math.sin(yaw), z: Math.cos(yaw) };
  const cos = (d.x * look.x + d.z * look.z) / len;
  return cos >= Math.cos((BLOCKING.arc * Math.PI) / 180);
}

/** Would this blow be blocked? Decides (with the warriors' chance) without changing anything. */
export function wouldBlock(hurt, source, roll = Math.random()) {
  const attacker = source?.damagingProjectile ?? source?.damagingEntity;
  if (!attacker?.isValid || attacker.id === hurt.id) return false;
  const from = attacker.location;
  if (hurt.typeId === 'minecraft:player') {
    return !!hurt.isSneaking && !!heldShield(hurt) && inFront(hurt, from);
  }
  const being = BEINGS[hurt.typeId];
  return !!being?.shield && roll < BLOCKING.mobChance && inFront(hurt, from);
}

/** After a blow was blocked: the clang, the shield raised, and some wear on a player's shield. */
export function afterBlock(hurt, damage) {
  safely(() => hurt.dimension.playSound('item.shield.block', hurt.location, { volume: 1, pitch: 0.9 + Math.random() * 0.2 }));
  if (hurt.typeId === 'minecraft:player') {
    tell(hurt, `${NS}.blocked`);
    if (isCreative(hurt)) return;
    const held = heldShield(hurt);
    if (!held) return;
    const dur = safely(() => held.stack.getComponent('minecraft:durability'));
    if (!dur) return;
    const wear = Math.max(1, Math.round(damage * BLOCKING.wear));
    const eq = hurt.getComponent('minecraft:equippable');
    if (dur.damage + wear >= dur.maxDurability) {
      eq.setEquipment(held.slot, undefined);
      safely(() => hurt.dimension.playSound('random.break', hurt.location));
    } else {
      dur.damage += wear;
      eq.setEquipment(held.slot, held.stack);
    }
    return;
  }
  const being = BEINGS[hurt.typeId];
  if (being?.anims.includes('block')) safely(() => hurt.playAnimation(`animation.${NS}.${being.id}.block`));
}

export const testing = { mode: 'none' };

export function setupShields() {
  const before = safely(() => world.beforeEvents.entityHurt);
  if (before) {
    testing.mode = 'before';
    before.subscribe((event) => {
      const { hurtEntity, damageSource, damage } = event;
      if (!safely(() => wouldBlock(hurtEntity, damageSource))) return;
      event.cancel = true;
      system.run(() => safely(() => afterBlock(hurtEntity, damage)));
    });
    return;
  }
  // Older games: heal the blow back, if it didn't kill.
  testing.mode = 'after';
  world.afterEvents.entityHurt.subscribe(({ hurtEntity, damageSource, damage }) => {
    if (!safely(() => wouldBlock(hurtEntity, damageSource))) return;
    safely(() => {
      const health = hurtEntity.getComponent('minecraft:health');
      health.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + damage));
      afterBlock(hurtEntity, damage);
    });
  });
}
