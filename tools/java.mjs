// Generates the Java edition's resources (java/src/generated/resources) from the
// same spec as the Bedrock packs. GeckoLib reads the Bedrock geometry and
// animation formats directly, so models and animations are shared as-is.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { NS } from '../src/lib/constants.mjs';
import { eggIcon, hasGlow } from '../src/lib/texture.mjs';
import { initial, step } from '../src/lib/sea.mjs';
import { APPLE, MEAD, SWORDS, THUNDER } from '../src/items.mjs';
import { chariot } from '../src/chariot.mjs';
import { FLAGS, SHIPS } from '../src/vessels.mjs';
import { BLOCKING, shieldPicture } from '../src/shields.mjs';
import { PNG } from 'pngjs';
import { javaBlockFiles, TEXTURES } from '../src/blocks.mjs';
import { CHEST_TABLES, FORTRESS, fortressLayout, KIT, LONGHOUSE, longhouseLayout, MOUND, moundLayout, RAID, SERPENT, YGGDRASIL, yggdrasilLayout } from '../src/structures.mjs';
import { javaTemplate } from './structure.mjs';

const BEDROCK_TO_JAVA_SOUNDS = {
  'mob.ravager.ambient': 'entity.ravager.ambient',
  'mob.ravager.hurt': 'entity.ravager.hurt',
  'mob.ravager.death': 'entity.ravager.death',
  'mob.ravager.step': 'entity.ravager.step',
  'mob.irongolem.hit': 'entity.iron_golem.hurt',
  'mob.irongolem.death': 'entity.iron_golem.death',
  'mob.irongolem.walk': 'entity.iron_golem.step',
  'mob.blaze.breathe': 'entity.blaze.ambient',
  'mob.blaze.hit': 'entity.blaze.hurt',
  'mob.blaze.death': 'entity.blaze.death',
  'mob.drowned.say_water': 'entity.drowned.ambient_water',
  'mob.drowned.hurt_water': 'entity.drowned.hurt_water',
  'mob.drowned.death_water': 'entity.drowned.death_water',
  'mob.drowned.swim': 'entity.drowned.swim',
  'mob.breeze.idle_air': 'entity.breeze.idle_air',
  'mob.breeze.hurt': 'entity.breeze.hurt',
  'mob.breeze.death': 'entity.breeze.death',
  'mob.breeze.whirl': 'entity.breeze.whirl',
  'mob.hoglin.ambient': 'entity.hoglin.ambient',
  'mob.hoglin.hurt': 'entity.hoglin.hurt',
  'mob.hoglin.death': 'entity.hoglin.death',
  'mob.hoglin.step': 'entity.hoglin.step',
  'mob.endermen.idle': 'entity.enderman.ambient',
  'mob.endermen.hit': 'entity.enderman.hurt',
  'mob.endermen.death': 'entity.enderman.death',
  'mob.zombie.say': 'entity.zombie.ambient',
  'mob.zombie.hurt': 'entity.zombie.hurt',
  'mob.zombie.death': 'entity.zombie.death',
  'mob.zombie.step': 'entity.zombie.step',
  'mob.skeleton.say': 'entity.skeleton.ambient',
  'mob.skeleton.hurt': 'entity.skeleton.hurt',
  'mob.skeleton.death': 'entity.skeleton.death',
  'mob.skeleton.step': 'entity.skeleton.step',
  'mob.creeper.say': 'entity.creeper.hurt',
  'mob.creeper.death': 'entity.creeper.death',
  'mob.villager.idle': 'entity.villager.ambient',
  'mob.villager.hit': 'entity.villager.hurt',
  'mob.villager.death': 'entity.villager.death',
  'mob.pillager.idle': 'entity.pillager.ambient',
  'mob.pillager.hurt': 'entity.pillager.hurt',
  'mob.pillager.death': 'entity.pillager.death',
  'mob.evocation_illager.ambient': 'entity.evoker.ambient',
  'mob.evocation_illager.hurt': 'entity.evoker.hurt',
  'mob.evocation_illager.death': 'entity.evoker.death',
  'mob.vindicator.idle': 'entity.vindicator.ambient',
  'mob.vindicator.hurt': 'entity.vindicator.hurt',
  'mob.vindicator.death': 'entity.vindicator.death',
  'step.cloth': 'block.wool.step',
  'step.iron': 'block.metal.step',
  'step.sand': 'block.sand.step',
  'step.grass': 'block.grass.step',
  'beacon.ambient': 'block.beacon.ambient',
  'mob.allay.idle': 'entity.allay.ambient_without_item',
  'mob.polarbear.idle': 'entity.polar_bear.ambient',
  'mob.polarbear.hurt': 'entity.polar_bear.hurt',
  'mob.polarbear.death': 'entity.polar_bear.death',
  'mob.polarbear.step': 'entity.polar_bear.step',
  'mob.piglin.ambient': 'entity.piglin.ambient',
  'mob.piglin.hurt': 'entity.piglin.hurt',
  'mob.piglin.death': 'entity.piglin.death',
  'mob.piglin_brute.ambient': 'entity.piglin_brute.ambient',
  'mob.piglin_brute.hurt': 'entity.piglin_brute.hurt',
  'mob.piglin_brute.death': 'entity.piglin_brute.death',
  'mob.wanderingtrader.idle': 'entity.wandering_trader.ambient',
  'mob.wanderingtrader.hurt': 'entity.wandering_trader.hurt',
  'mob.wanderingtrader.death': 'entity.wandering_trader.death',
  'mob.fox.ambient': 'entity.fox.ambient',
  'mob.fox.hurt': 'entity.fox.hurt',
  'mob.fox.death': 'entity.fox.death',
  'mob.sniffer.idle': 'entity.sniffer.idle',
  'mob.sniffer.hurt': 'entity.sniffer.hurt',
  'mob.sniffer.death': 'entity.sniffer.death',
  'mob.slime.squish': 'entity.slime.squish',
  'mob.camel.ambient': 'entity.camel.ambient',
  'mob.camel.hurt': 'entity.camel.hurt',
  'mob.camel.death': 'entity.camel.death',
  'mob.camel.step': 'entity.camel.step',
  'mob.wolf.growl': 'entity.wolf.growl',
  'mob.wolf.hurt': 'entity.wolf.hurt',
  'mob.wolf.death': 'entity.wolf.death',
  'mob.wolf.step': 'entity.wolf.step',
  'mob.guardian.ambient': 'entity.guardian.ambient',
  'mob.guardian.hit': 'entity.guardian.hurt',
  'mob.guardian.flop': 'entity.guardian.flop',
  'mob.elderguardian.death': 'entity.elder_guardian.death',
  'mob.parrot.idle': 'entity.parrot.ambient',
  'mob.parrot.hurt': 'entity.parrot.hurt',
  'mob.parrot.death': 'entity.parrot.death',
  'mob.parrot.step': 'entity.parrot.step',
};

const javaItem = (id) => (id.includes(':') ? id : `minecraft:${id}`);
const javaSound = (s) => {
  const j = BEDROCK_TO_JAVA_SOUNDS[s];
  if (!j) throw new Error(`No Java sound mapped for Bedrock sound "${s}" (tools/java.mjs)`);
  return `minecraft:${j}`;
};

async function write(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n');
}

/** One record per being, read by the Java mod at startup (dk.ulfen.vikings.species.Species). */
function speciesRecord(m) {
  const w = m.weapon;
  return {
    id: m.id,
    kind: m.kind,
    health: m.health,
    xp: m.xp,
    width: m.size[0],
    height: m.size[1],
    speed: m.speed,
    attack: m.attack ?? 0,
    knockbackResistance: m.knockbackResistance ?? 0,
    followRange: m.followRange ?? 16,
    weapon: w ? { type: w.type, interval: w.interval ?? [1, 1], range: w.range ?? 0, burst: w.burst ?? 1, spread: w.spread ?? 0, damage: w.damage ?? 0 } : null,
    power: m.power ?? 'none',
    rally: m.rally ?? null,
    lookout: m.lookout ?? null,
    rage: m.rage ?? null,
    chill: m.chill ?? null,
    burn: m.burn ?? null,
    thunder: m.thunder ?? null,
    shield: m.shield ?? null,
    hunts: m.hunts ?? [],
    god: !!m.god,
    jotunn: !!m.jotunn,
    boss: !!m.boss,
    water: !!m.water,
    wild: m.wild ?? 'tame',
    bind: m.bind ?? null,
    gift: m.gift ? { wants: m.gift.wants ? javaItem(m.gift.wants) : null, cooldown: m.gift.cooldown, gives: m.gift.gives.map((g) => ({ item: javaItem(g.item), min: g.min ?? 1, max: g.max ?? 1, weight: g.weight ?? 1 })) } : null,
    tame: m.tame ? { items: m.tame.items.map(javaItem), chance: m.tame.chance } : null,
    shoulder: !!m.shoulder,
    traits: { noFall: !!m.traits.noFall, undead: !!m.traits.undead, burnsInDaylight: !!m.traits.burnsInDaylight, fireproof: !!m.traits.fireproof },
    sounds: {
      ambient: javaSound(m.sounds.ambient), hurt: javaSound(m.sounds.hurt), death: javaSound(m.sounds.death), step: javaSound(m.sounds.step),
      pitchMin: m.sounds.pitch[0], pitchMax: m.sounds.pitch[1], interval: m.sounds.interval,
    },
    spawn: m.spawn.map((s) => ({ biomes: s.biomes, placement: s.placement, weight: s.weight, min: s.group[0], max: s.group[1] })),
    egg: m.egg,
    animations: Object.keys(m.anims),
    glow: hasGlow(m.materials),
  };
}

/** One record per item (dk.ulfen.vikings.species.Gear). */
function itemRecord(i) {
  return {
    id: i.id,
    kind: i.kind,
    stack: i.stack ?? 64,
    sword: i.sword ? { ...i.sword, repair: javaItem(i.sword.repair) } : null,
    hat: i.hat ?? null,
    design: i.design ?? null,
    thunder: i.thunder ?? null,
  };
}

/** A plain rawhide-brown texture for the shield's rim. */
function rimTexture() {
  const png = new PNG({ width: 16, height: 16 });
  for (let i = 0; i < 256; i++) png.data.set([74 + (i % 3) * 4, 48, 32, 255], i * 4);
  return PNG.sync.write(png);
}

/** One record per ship (dk.ulfen.vikings.ship.ShipSpec). */
const shipRecord = (s) => ({ id: s.id, scale: s.scale, width: s.size[0], height: s.size[1], health: s.health, sea: s.sea, seats: s.seats, reach: s.reach });

/**
 * The sea model's answers for a set of situations, for the Java game test that
 * checks Sea.java against this file's original (src/lib/sea.mjs).
 */
function seaFixtures() {
  const out = [];
  const winds = [{ yaw: 0, strength: 1 }, { yaw: 90, strength: 0.8 }, { yaw: 200, strength: 0.6 }];
  for (const ship of SHIPS) {
    for (const [k, w] of winds.entries()) {
      let s = initial(k * 70);
      const inputs = [];
      for (let t = 0; t < 120; t++) inputs.push({ fwd: t < 60 ? 1 : t < 90 ? 0 : -1, side: t % 40 < 15 ? 1 : t % 40 < 25 ? -1 : 0 });
      const env = { floating: true, inWater: false, grounded: false, wind: w };
      const states = [];
      for (const input of inputs) {
        const r = step(s, input, ship.sea, env);
        s = r.state;
        states.push([r.state.yaw, r.state.speed, r.state.sail, r.vx, r.vz]);
      }
      out.push({ ship: ship.id, wind: w, start: k * 70, inputs: inputs.map((i) => [i.fwd, i.side]), states });
    }
  }
  return out;
}

function lootTable(pools, type = 'minecraft:entity') {
  return {
    type,
    pools: pools.map((l) => ({
      rolls: 1,
      ...(l.chance && l.chance < 1 ? { conditions: [{ condition: 'minecraft:random_chance', chance: l.chance }] } : {}),
      entries: [{
        type: 'minecraft:item',
        name: javaItem(l.item),
        functions: [
          { function: 'minecraft:set_count', count: { type: 'minecraft:uniform', min: l.min, max: l.max } },
          ...(l.chance ? [] : [{ function: 'minecraft:enchanted_count_increase', enchantment: 'minecraft:looting', count: { type: 'minecraft:uniform', min: 0, max: 1 } }]),
        ],
      }],
    })),
  };
}

function chestLoot(t) {
  const entries = (list) => list.map((l) => ({
    type: 'minecraft:item', name: javaItem(l.item), weight: l.weight ?? 1,
    functions: [{ function: 'minecraft:set_count', count: { type: 'minecraft:uniform', min: l.min, max: l.max } }],
  }));
  return {
    type: 'minecraft:chest',
    pools: [
      { rolls: { type: 'minecraft:uniform', min: t.rolls[0], max: t.rolls[1] }, entries: entries(t.entries) },
      ...(t.always ?? []).map((l) => ({ rolls: 1, entries: entries([l]) })),
    ],
  };
}

/** Bedrock recipe -> Java recipe. */
function javaRecipe(recipe) {
  const [type, body] = Object.entries(recipe)[0];
  const name = body.description.identifier.split(':')[1];
  const result = { id: javaItem(body.result.item), count: body.result.count ?? 1 };
  if (type === 'minecraft:recipe_shaped') {
    return [name, {
      type: 'minecraft:crafting_shaped', category: 'equipment', pattern: body.pattern,
      key: Object.fromEntries(Object.entries(body.key).map(([k, v]) => [k, javaItem(v.item)])),
      result,
    }];
  }
  if (type === 'minecraft:recipe_shapeless') {
    return [name, { type: 'minecraft:crafting_shapeless', category: 'misc', ingredients: body.ingredients.map((i) => javaItem(i.item)), result }];
  }
  throw new Error(`Unknown recipe type ${type}`);
}

async function itemModel(A, id, parent) {
  await write(join(A, 'models', 'item', `${id}.json`), { parent, textures: { layer0: `${NS}:item/${id}` } });
  await write(join(A, 'items', `${id}.json`), { model: { type: 'minecraft:model', model: `${NS}:item/${id}` } });
}

/**
 * A hat's worn model as a Java block model: the same cubes as the Bedrock
 * attachable, moved into item-model space. On a head, an item model is drawn 10/16
 * of a block across with its centre on the head's centre, so one player pixel is
 * 1.6 model units and the head's centre (0, 28, 0) is (8, 8, 8).
 */
function wornModel(id, { geo }) {
  const k = 1.6, r = (n) => Math.round(n * 1000) / 1000;
  const to = ([x, y, z]) => [r(8 + x * k), r(8 + (y - 28) * k), r(8 + z * k)];
  const uv = (u, v, w, h) => [u, v, u + w, v + h].map((n, i) => r((n * 16) / (i % 2 ? geo.height : geo.width)));
  const elements = geo.layout.map((c) => {
    const [w, h, d] = c.size, [u, v] = c.uv;
    const face = (rect) => ({ uv: uv(...rect), texture: '#0' });
    return {
      from: to(c.origin), to: to(c.origin.map((o, i) => o + c.size[i])),
      faces: {
        west: face([u, v + d, d, h]), north: face([u + d, v + d, w, h]), east: face([u + d + w, v + d, d, h]),
        south: face([u + 2 * d + w, v + d, w, h]), up: face([u + d, v, w, d]), down: face([u + d + w, v, w, d]),
      },
    };
  });
  return { textures: { 0: `${NS}:item/${id}_worn`, particle: `${NS}:item/${id}` }, elements };
}

/** The longhouse, the ring fortress and the burial mound: templates, jigsaw structures, where they go, and their chests' loot. */
async function buildStructures(D) {
  const land = ['#minecraft:is_taiga', 'minecraft:plains', 'minecraft:sunflower_plains'];
  const snowy = ['minecraft:snowy_plains', 'minecraft:snowy_taiga'];
  const sets = {
    longhouse: { layout: longhouseLayout(), spec: LONGHOUSE, salt: 518236457, biomes: land },
    fortress: { layout: fortressLayout(), spec: FORTRESS, salt: 918273641, biomes: [...land, ...snowy] },
    mound: { layout: moundLayout(), spec: MOUND, salt: 271828183, biomes: [...land, ...snowy, '#minecraft:is_forest'] },
    yggdrasil: { layout: yggdrasilLayout(), spec: YGGDRASIL, salt: 161803398, biomes: [...land, '#minecraft:is_forest'] },
  };
  for (const [name, s] of Object.entries(sets)) {
    await write(join(D, 'structure', `${name}.nbt`), javaTemplate(s.layout));
    await write(join(D, 'worldgen', 'template_pool', `${name}.json`), {
      elements: [{ weight: 1, element: { element_type: 'minecraft:single_pool_element', location: `${NS}:${name}`, processors: { processors: [] }, projection: 'rigid' } }],
      fallback: 'minecraft:empty',
    });
    await write(join(D, 'worldgen', 'structure', `${name}.json`), {
      type: 'minecraft:jigsaw',
      biomes: `#${NS}:has_structure/${name}`,
      step: 'surface_structures',
      spawn_overrides: {},
      terrain_adaptation: 'beard_thin',
      start_pool: `${NS}:${name}`,
      size: 1,
      start_height: { absolute: -s.spec.skirt },
      project_start_to_heightmap: 'WORLD_SURFACE_WG',
      max_distance_from_center: 80,
      use_expansion_hack: false,
    });
    await write(join(D, 'worldgen', 'structure_set', `${name}s.json`), {
      structures: [{ structure: `${NS}:${name}`, weight: 1 }],
      placement: { type: 'minecraft:random_spread', spacing: s.spec.javaSpacing, separation: s.spec.javaSeparation, salt: s.salt, exclusion_zone: { other_set: 'minecraft:villages', chunk_count: 4 } },
    });
    await write(join(D, 'tags', 'worldgen', 'biome', 'has_structure', `${name}.json`), { values: s.biomes });
  }
  for (const [name, t] of Object.entries(CHEST_TABLES)) await write(join(D, 'loot_table', 'chests', `${name}.json`), chestLoot(t));
}

/**
 * A round shield as a Java item model: a disc of rows (like the Bedrock models),
 * the boss standing out, painted from its own texture, held like a vanilla shield.
 */
function shieldModel(id) {
  const r = 6, rows = [];
  const tex = `#face`;
  for (let k = -r; k < r; k++) {
    const y = k + 0.5, half = Math.round(Math.sqrt(r * r - y * y));
    const uv = [8 - half, 7 - k, 8 + half, 8 - k];
    const edge = { uv: [0, 0, 1, 1], texture: '#rim' };
    rows.push({ from: [8 - half, 8 + k, 7], to: [8 + half, 9 + k, 8], faces: { north: { uv, texture: tex }, south: { uv, texture: tex }, east: edge, west: edge, up: edge, down: edge } });
  }
  rows.push({ from: [7, 7, 6], to: [9, 9, 7], faces: Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map((f) => [f, { uv: [7, 7, 9, 9], texture: tex }])) });
  return {
    textures: { face: `${NS}:item/${id}_held`, rim: `${NS}:item/${id}_rim`, particle: `${NS}:item/${id}` },
    elements: rows,
    // The vanilla shield's display transforms (models/item/shield.json), for a model drawn at z 6..8.
    display: {
      thirdperson_righthand: { rotation: [0, 90, 0], translation: [10, 6, -4], scale: [1, 1, 1] },
      thirdperson_lefthand: { rotation: [0, 90, 0], translation: [10, 6, 12], scale: [1, 1, 1] },
      firstperson_righthand: { rotation: [0, 180, 5], translation: [-10, 2, -10], scale: [1.25, 1.25, 1.25] },
      firstperson_lefthand: { rotation: [0, 180, 5], translation: [10, 0, -10], scale: [1.25, 1.25, 1.25] },
      gui: { rotation: [15, -25, -5], translation: [2, 3, 0], scale: [0.65, 0.65, 0.65] },
      fixed: { rotation: [0, 180, 0], translation: [-2, 4, -5], scale: [0.5, 0.5, 0.5] },
      ground: { rotation: [0, 0, 0], translation: [4, 4, 2], scale: [0.25, 0.25, 0.25] },
    },
  };
}

/** The same shield, raised to block (the vanilla shield_blocking.json transforms). */
function shieldBlockingModel(id) {
  return {
    parent: `${NS}:item/${id}_held`,
    display: {
      thirdperson_righthand: { rotation: [45, 135, 0], translation: [3.51, 11, -2], scale: [1, 1, 1] },
      thirdperson_lefthand: { rotation: [45, 135, 0], translation: [13.51, 3, 5], scale: [1, 1, 1] },
      firstperson_righthand: { rotation: [0, 180, -5], translation: [-15, 5, -11], scale: [1.25, 1.25, 1.25] },
      firstperson_lefthand: { rotation: [0, 180, -5], translation: [5, 5, -11], scale: [1.25, 1.25, 1.25] },
      gui: { rotation: [15, -25, -5], translation: [2, 3, 0], scale: [0.65, 0.65, 0.65] },
    },
  };
}

export async function buildJava({ creatures, models, items, blocks, hats, recipes, langs, icon, OUT }) {
  await rm(OUT, { recursive: true, force: true });
  const A = join(OUT, 'assets', NS);
  const D = join(OUT, 'data', NS);

  const writeGeo = async (id) => {
    const { geo, texture, glow, animations } = models[id];
    await write(join(A, 'geckolib', 'models', 'entity', `${id}.geo.json`), geo.geometry);
    await write(join(A, 'geckolib', 'animations', 'entity', `${id}.animation.json`), animations);
    await write(join(A, 'textures', 'entity', `${id}.png`), texture);
    if (glow) await write(join(A, 'textures', 'entity', `${id}_glowmask.png`), glow);
  };
  for (const [k, m] of creatures.entries()) {
    await writeGeo(m.id);
    await write(join(A, 'textures', 'item', `${m.id}_spawn_egg.png`), eggIcon(m.egg[0], m.egg[1], k + 3));
    await itemModel(A, `${m.id}_spawn_egg`, 'minecraft:item/generated');
    await write(join(D, 'loot_table', 'entities', `${m.id}.json`), lootTable(m.loot));
  }
  for (const t of [...SHIPS, ...FLAGS, chariot]) {
    await writeGeo(t.id);
    await write(join(D, 'loot_table', 'entities', `${t.id}.json`), lootTable([{ item: `${NS}:${t.id}`, min: 1, max: 1, chance: 1 }]));
  }

  for (const item of items) {
    await write(join(A, 'textures', 'item', `${item.id}.png`), item.icon);
    if (item.kind === 'hat') continue;
    if (item.kind === 'shield') {
      // Flat in the inventory, a round 3D shield in the hand, raised while blocking.
      await write(join(A, 'textures', 'item', `${item.id}_held.png`), shieldPicture(item.design, { margin: 2 }));
      await write(join(A, 'textures', 'item', `${item.id}_rim.png`), rimTexture());
      await write(join(A, 'models', 'item', `${item.id}.json`), { parent: 'minecraft:item/generated', textures: { layer0: `${NS}:item/${item.id}` } });
      await write(join(A, 'models', 'item', `${item.id}_held.json`), shieldModel(item.id));
      await write(join(A, 'models', 'item', `${item.id}_blocking.json`), shieldBlockingModel(item.id));
      const held = { type: 'minecraft:condition', property: 'minecraft:using_item',
        on_true: { type: 'minecraft:model', model: `${NS}:item/${item.id}_blocking` },
        on_false: { type: 'minecraft:model', model: `${NS}:item/${item.id}_held` } };
      await write(join(A, 'items', `${item.id}.json`), {
        model: {
          type: 'minecraft:select', property: 'minecraft:display_context',
          cases: [{ when: ['gui', 'ground', 'fixed'], model: { type: 'minecraft:model', model: `${NS}:item/${item.id}` } }],
          fallback: held,
        },
      });
      continue;
    }
    const handheld = item.kind === 'sword';
    await itemModel(A, item.id, handheld ? 'minecraft:item/handheld' : 'minecraft:item/generated');
  }
  // Hats: worn as their 3D model (drawn on the head because they have no armour
  // texture), shown flat everywhere else.
  for (const [id, h] of Object.entries(hats)) {
    await write(join(A, 'models', 'item', `${id}.json`), { parent: 'minecraft:item/generated', textures: { layer0: `${NS}:item/${id}` } });
    await write(join(A, 'textures', 'item', `${id}_worn.png`), h.texture);
    await write(join(A, 'models', 'item', `${id}_worn.json`), wornModel(id, h));
    await write(join(A, 'items', `${id}.json`), {
      model: {
        type: 'minecraft:select', property: 'minecraft:display_context',
        cases: [{ when: 'head', model: { type: 'minecraft:model', model: `${NS}:item/${id}_worn` } }],
        fallback: { type: 'minecraft:model', model: `${NS}:item/${id}` },
      },
    });
  }
  // Blocks: blockstates, models, textures, items and loot (they drop themselves).
  for (const [name, png] of Object.entries(TEXTURES)) await write(join(A, 'textures', 'block', `${name}.png`), png);
  for (const b of blocks) {
    const { models: bm, states } = javaBlockFiles(b);
    for (const [name, m] of Object.entries(bm)) await write(join(A, 'models', 'block', `${name}.json`), m);
    await write(join(A, 'blockstates', `${b.id}.json`), states);
    if (b.kind === 'wall') {
      await write(join(A, 'textures', 'item', `${b.id}.png`), TEXTURES[b.tex]);
      await itemModel(A, b.id, 'minecraft:item/generated');
    } else {
      await write(join(A, 'items', `${b.id}.json`), { model: { type: 'minecraft:model', model: `${NS}:block/${b.id}` } });
    }
    await write(join(D, 'loot_table', 'blocks', `${b.id}.json`), {
      type: 'minecraft:block',
      pools: [{ rolls: 1, entries: [{ type: 'minecraft:item', name: `${NS}:${b.id}` }], conditions: [{ condition: 'minecraft:survives_explosion' }] }],
    });
  }
  await write(join(D, 'blocks.json'), blocks.map((b) => ({ id: b.id, kind: b.kind, sound: b.javaSound, color: b.color, hardness: b.hardness, box: b.box ?? null })));
  await write(join(OUT, 'data', 'minecraft', 'tags', 'block', 'mineable', 'axe.json'), { replace: false, values: blocks.filter((b) => b.sound === 'wood').map((b) => `${NS}:${b.id}`) });
  await write(join(OUT, 'data', 'minecraft', 'tags', 'block', 'mineable', 'pickaxe.json'), { replace: false, values: blocks.filter((b) => b.sound === 'stone' || b.sound === 'gravel').map((b) => `${NS}:${b.id}`) });
  await write(join(OUT, 'data', 'minecraft', 'tags', 'block', 'mineable', 'hoe.json'), { replace: false, values: blocks.filter((b) => b.sound === 'grass').map((b) => `${NS}:${b.id}`) });

  // Undead vikings (Smite, healing and harming work the other way round), and the ones that burn in the sun.
  const tag = (pred) => ({ replace: false, values: creatures.filter(pred).map((m) => `${NS}:${m.id}`) });
  await write(join(OUT, 'data', 'minecraft', 'tags', 'entity_type', 'undead.json'), tag((m) => m.traits.undead));
  await write(join(OUT, 'data', 'minecraft', 'tags', 'entity_type', 'burn_in_daylight.json'), tag((m) => m.traits.burnsInDaylight));

  await write(join(D, 'species.json'), creatures.map(speciesRecord));
  await write(join(D, 'items.json'), items.map(itemRecord));
  await write(join(D, 'ships.json'), SHIPS.map(shipRecord));
  await write(join(D, 'rules.json'), {
    mead: MEAD, apple: APPLE, swords: SWORDS, thunder: THUNDER, blocking: BLOCKING, raid: RAID, kit: KIT, serpent: SERPENT,
    chariot: { airSpeed: chariot.airSpeed, ease: chariot.ease, width: chariot.size[0], height: chariot.size[1], health: chariot.health, seats: chariot.seats },
    flags: FLAGS.map((f) => ({ id: f.id, width: f.size[0], height: f.size[1], health: f.health })),
    places: {
      longhouse: { folk: LONGHOUSE.folk.map(([id, at]) => ({ id, at })), chest: LONGHOUSE.chest, door: LONGHOUSE.door, skirt: LONGHOUSE.skirt, size: longhouseLayout().size },
      fortress: { folk: FORTRESS.folk.map(([id, at]) => ({ id, at })), chest: FORTRESS.chest, skirt: FORTRESS.skirt, size: fortressLayout().size },
      mound: { folk: MOUND.folk.map(([id, at]) => ({ id, at })), chest: MOUND.chest, skirt: MOUND.skirt, size: moundLayout().size },
      yggdrasil: { folk: YGGDRASIL.folk.map(([id, at]) => ({ id, at })), chest: YGGDRASIL.chest, skirt: YGGDRASIL.skirt, size: yggdrasilLayout().size, seedAhead: YGGDRASIL.seedAhead },
    },
  });
  await write(join(D, 'sea_fixtures.json'), seaFixtures());
  for (const recipe of recipes) {
    const [name, body] = javaRecipe(recipe);
    await write(join(D, 'recipe', `${name}.json`), body);
  }
  await buildStructures(D);

  // Language files: Bedrock keys -> Java keys.
  for (const [locale, entries] of Object.entries(langs)) {
    const out = {};
    for (const [k, v] of entries) {
      let m;
      if ((m = k.match(new RegExp(`^entity\\.${NS}:(.+)\\.name$`)))) out[`entity.${NS}.${m[1]}`] = v;
      else if ((m = k.match(new RegExp(`^item\\.spawn_egg\\.entity\\.${NS}:(.+)\\.name$`)))) out[`item.${NS}.${m[1]}_spawn_egg`] = v;
      else if ((m = k.match(new RegExp(`^item\\.${NS}:(.+)\\.name$`)))) out[`item.${NS}.${m[1]}`] = v;
      else if ((m = k.match(new RegExp(`^tile\\.${NS}:(.+)\\.name$`)))) out[`block.${NS}.${m[1]}`] = v;
      else if (k.startsWith(`${NS}.`) || k.startsWith('itemGroup.')) out[k] = v;
    }
    await write(join(A, 'lang', `${locale.toLowerCase()}.json`), out);
  }

  await write(join(A, 'icon.png'), icon);
}
