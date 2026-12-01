// The Norsemen and the raven, the parts entity JSON can't do:
//  - the Jarl rallies his people when hurt (speed and strength for every friendly Viking near)
//  - the Berserker goes into a rage when hurt (speed and strength for himself)
//  - the Draugr's touch chills (slowness)
//  - the tame Raven croaks when something hostile comes near, and rides on its
//    owner's shoulder (sneak and use it with an empty hand; sneak again to let it down)
//  - the markers in the longhouses, fortresses and mounds call up their people when a player comes near
//  - mead: healing and strength, and a little dizziness
import { Difficulty, system, world } from '@minecraft/server';
import { BEINGS, MARKED, MEAD } from './data.js';
import { forEachDimension, isLiving, NS, safely, tell } from './util.js';

const anim = (being, name) => `animation.${NS}.${being.id}.${name}`;
const play = (entity, being, name) => {
  if (being.anims.includes(name)) safely(() => entity.playAnimation(anim(being, name)));
};

/** entity id -> tick its power is ready again */
const cooldowns = new Map();
function ready(entity, seconds) {
  const now = system.currentTick;
  if (now < (cooldowns.get(entity.id) ?? 0)) return false;
  cooldowns.set(entity.id, now + seconds * 20);
  return true;
}

/** The Jarl's rally: every friendly Viking within the radius is faster and stronger for a while. Returns how many. */
export function rally(captain, being = BEINGS[captain.typeId]) {
  const r = being.rally;
  if (!ready(captain, r.cooldown)) return 0;
  play(captain, being, 'cast');
  captain.dimension.playSound('mob.evocation_illager.prepare_attack', captain.location, { pitch: 0.7, volume: 2 });
  const crew = captain.dimension.getEntities({ location: captain.location, maxDistance: r.radius, families: ['viking_folk'] });
  for (const e of crew) {
    safely(() => e.addEffect('speed', r.seconds * 20, { amplifier: 0 }));
    safely(() => e.addEffect('strength', r.seconds * 20, { amplifier: 0 }));
  }
  for (const p of captain.dimension.getPlayers({ location: captain.location, maxDistance: r.radius + 8 })) tell(p, `${NS}.rally`);
  return crew.length;
}

const ownerOf = (e) => safely(() => e.getComponent('minecraft:tameable')?.tamedToPlayer);
const isRaven = (e) => BEINGS[e?.typeId]?.shoulder;

/** The lookout: a tame raven croaks when a monster is near. Returns true if it did. */
export function lookout(parrot, being = BEINGS[parrot.typeId]) {
  const owner = ownerOf(parrot);
  if (!owner?.isValid) return false;
  const near = parrot.dimension.getEntities({ location: parrot.location, maxDistance: being.lookout.radius, families: ['monster'], closest: 1 })
    .find((e) => isLiving(e));
  if (!near || !ready(parrot, being.lookout.cooldown)) return false;
  play(parrot, being, 'squawk');
  parrot.dimension.playSound('mob.parrot.idle', parrot.location, { pitch: 0.5, volume: 1.5 });
  tell(owner, `${NS}.squawk`);
  return true;
}

/** player id -> { parrot, at, sneaking } */
const perches = new Map();

export function perch(player, parrot) {
  const r = player.getComponent('minecraft:rideable');
  if (!r || !r.addRider(parrot)) return false;
  perches.set(player.id, { parrot, at: system.currentTick, sneaking: true });
  tell(player, `${NS}.perch`);
  return true;
}

/** A marker in a longhouse, a fortress or a mound: call up its being, then it is gone. */
function muster(block) {
  const id = block.typeId.split(':')[1].replace(/^marker_/, '');
  if (!MARKED.includes(id)) return;
  const hostile = BEINGS[`${NS}:${id}`]?.kind === 'hostile';
  if (hostile && world.getDifficulty() === Difficulty.Peaceful) return;
  const { x, y, z } = block.location;
  block.setType('minecraft:air');
  const e = block.dimension.spawnEntity(`${NS}:${id}`, { x: x + 0.5, y, z: z + 0.5 });
  safely(() => e.triggerEvent(`${NS}:stay`));
}

/** The Berserker's rage: faster and stronger, and a howl. Returns true if it raged. */
export function rage(berserker, being = BEINGS[berserker.typeId]) {
  const r = being.rage;
  if (!ready(berserker, r.cooldown)) return false;
  play(berserker, being, 'cast');
  berserker.dimension.playSound('mob.ravager.roar', berserker.location, { pitch: 1.2, volume: 1.5 });
  safely(() => berserker.addEffect('speed', r.seconds * 20, { amplifier: 1 }));
  safely(() => berserker.addEffect('strength', r.seconds * 20, { amplifier: 1 }));
  for (const p of berserker.dimension.getPlayers({ location: berserker.location, maxDistance: 24 })) tell(p, `${NS}.rage`);
  return true;
}

export function setupCrew() {
  system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
    const call = ({ block }) => safely(() => muster(block));
    blockComponentRegistry.registerCustomComponent(`${NS}:crew_marker`, { onTick: call, onRandomTick: call });
  });

  world.afterEvents.entityHurt.subscribe(({ hurtEntity }) => {
    const being = BEINGS[hurtEntity.typeId];
    if (!being || !hurtEntity.isValid) return;
    if (being.power === 'rally') safely(() => rally(hurtEntity, being));
    if (being.power === 'rage') safely(() => rage(hurtEntity, being));
  });

  // The draugr's touch chills you to the bone.
  world.afterEvents.entityHitEntity.subscribe(({ damagingEntity, hitEntity }) => {
    const being = BEINGS[damagingEntity?.typeId];
    if (being?.power !== 'chill' || !hitEntity?.isValid) return;
    safely(() => hitEntity.addEffect('slowness', being.chill.seconds * 20, { amplifier: 1 }));
  });

  // Sneak and use your tame raven with an empty hand: up onto your shoulder.
  world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
    const { player, target, itemStack } = event;
    if (!isRaven(target) || !player.isSneaking || itemStack) return;
    if (safely(() => target.getComponent('minecraft:tameable')?.tamedToPlayerId) !== player.id) return;
    event.cancel = true;
    system.run(() => safely(() => perch(player, target)));
  });

  system.runInterval(() => {
    forEachDimension((dim) => {
      for (const e of dim.getEntities({ families: ['parrot_tame'] })) {
        const being = BEINGS[e.typeId];
        if (being?.power === 'lookout') safely(() => lookout(e, being));
      }
    });
    const now = system.currentTick;
    for (const [id, t] of cooldowns) if (now - t > 20 * 120) cooldowns.delete(id);
  }, 10);

  // A fresh sneak lets the raven down again.
  system.runInterval(() => {
    for (const [id, p] of perches) {
      const player = world.getEntity(id);
      if (!player?.isValid || !p.parrot.isValid) {
        perches.delete(id);
        continue;
      }
      const sneaking = player.isSneaking;
      if (sneaking && !p.sneaking && system.currentTick - p.at > 10) {
        safely(() => player.getComponent('minecraft:rideable').ejectRider(p.parrot));
        perches.delete(id);
        continue;
      }
      p.sneaking = sneaking;
    }
  }, 2);

  // Mead: healing, strength and a little dizziness.
  world.afterEvents.itemCompleteUse.subscribe(({ itemStack, source }) => {
    if (itemStack?.typeId !== `${NS}:mead`) return;
    for (const e of MEAD.effects) safely(() => source.addEffect(e.id, e.seconds * 20, { amplifier: e.amplifier }));
  });
}
