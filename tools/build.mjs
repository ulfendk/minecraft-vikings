// Generates the behavior pack and resource pack into build/, and the Java
// edition's resources into java/src/generated/resources.
import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { PNG } from 'pngjs';

import { CREATURES } from '../src/creatures/index.mjs';
import { FLAGS, MACHINES, SHIPS } from '../src/vessels.mjs';
import { HELMETS } from '../src/helmets.mjs';
import { chariot } from '../src/chariot.mjs';
import { BLOCKING } from '../src/shields.mjs';
import { bedrockBlock, bedrockGeometries, blocks, TEXTURES } from '../src/blocks.mjs';
import { CHEST_TABLES, FORTRESS, fortressLayout, KIT, LONGHOUSE, longhouseLayout, MOUND, moundLayout, RAID, SERPENT, YGGDRASIL, yggdrasilLayout } from '../src/structures.mjs';
import { animationFile } from '../src/lib/anim.mjs';
import { BEDROCK_BIOMES, buildChariot, buildChestLoot, buildEntity, buildLoot, buildShip, buildSpawnRules, buildStanding } from '../src/lib/behavior.mjs';
import { buildAnimationControllers, buildClientEntity, buildEntitySounds, buildMachineClient, buildRenderController } from '../src/lib/client.mjs';
import { MIN_ENGINE, NS, PACK_NAME, SCRIPT_SERVER_VERSION } from '../src/lib/constants.mjs';
import { packIcon } from '../src/lib/icon.mjs';
import { buildGeometry } from '../src/lib/model.mjs';
import { glowMask, hasGlow, hex, paintTexture } from '../src/lib/texture.mjs';
import { APPLE, buildItem, items, MEAD, recipes, SWORDS, THUNDER } from '../src/items.mjs';
import { langEntries, LOCALES } from '../src/i18n.mjs';
import { MARKED, markerId, mcstructure } from './structure.mjs';
import { buildJava } from './java.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'build');
const BP = join(OUT, 'behavior_pack');
const RP = join(OUT, 'resource_pack');

const UUID = {
  bpHeader: '291f11f1-00a1-4f3c-8596-979db47c15cd',
  bpData: '77fcccb7-4cb9-400b-bc54-54e83ac83b43',
  bpScript: '8b8c55f3-b546-45d4-bc13-8db38c0331d6',
  rpHeader: '08bd322a-ad55-4a4d-a60d-18c13bee98d2',
  rpResources: 'f068c2e0-1f71-4dba-8221-342222ebf929',
};

async function write(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n');
}

function manifests(version) {
  const v = version.split('.').map(Number);
  const metadata = { authors: ['Vikings contributors'], license: 'MIT' };
  const bp = {
    format_version: 2,
    header: { name: `${PACK_NAME} v${version} (Behavior)`, description: 'pack.description', uuid: UUID.bpHeader, version: v, min_engine_version: MIN_ENGINE },
    modules: [
      { type: 'data', uuid: UUID.bpData, version: v },
      { type: 'script', language: 'javascript', uuid: UUID.bpScript, version: v, entry: 'scripts/main.js' },
    ],
    dependencies: [
      { uuid: UUID.rpHeader, version: v },
      { module_name: '@minecraft/server', version: SCRIPT_SERVER_VERSION },
    ],
    metadata,
  };
  const rp = {
    format_version: 2,
    header: { name: `${PACK_NAME} v${version} (Resources)`, description: 'pack.description', uuid: UUID.rpHeader, version: v, min_engine_version: MIN_ENGINE },
    modules: [{ type: 'resources', uuid: UUID.rpResources, version: v }],
    dependencies: [{ uuid: UUID.bpHeader, version: v }],
    metadata,
  };
  return { bp, rp };
}

/** Geometry, texture (and glow mask) and animation file for each being and thing. */
export function buildModels(models = [...CREATURES, ...MACHINES, chariot]) {
  return Object.fromEntries(models.map((m) => {
    const geo = buildGeometry(`geometry.${NS}.${m.id}`, m.model);
    return [m.id, {
      geo,
      texture: paintTexture(geo, m.materials),
      glow: hasGlow(m.materials) ? glowMask(geo, m.materials) : null,
      animations: animationFile(m.id, m.anims),
    }];
  }));
}

/** The worn model and texture of each hat (src/hats.mjs), shared with Java. */
export function buildHats() {
  return Object.fromEntries(Object.entries(HELMETS).map(([id, h]) => {
    const geo = buildGeometry(`geometry.${NS}.${id}_worn`, h.model);
    return [id, { geo, texture: paintTexture(geo, h.materials, { shading: 0.08 }) }];
  }));
}

/** A hat on a Bedrock player: its model, bound to the player's head bone. */
function hatAttachable(id) {
  return {
    format_version: '1.10.0',
    'minecraft:attachable': {
      description: {
        identifier: `${NS}:${id}`,
        materials: { default: 'armor', enchanted: 'armor_enchanted' },
        textures: { default: `textures/models/${NS}/${id}`, enchanted: 'textures/misc/enchanted_item_glint' },
        geometry: { default: `geometry.${NS}.${id}_worn` },
        render_controllers: ['controller.render.armor'],
      },
    },
  };
}

/** What the Script API needs to know (scripts/data.js). */
function scriptData() {
  const beings = Object.fromEntries(CREATURES.map((m) => [`${NS}:${m.id}`, {
    id: m.id,
    kind: m.kind,
    power: m.power ?? null,
    rally: m.rally, lookout: m.lookout, rage: m.rage, chill: m.chill, burn: m.burn, thunder: m.thunder,
    gift: m.gift ?? null, bind: m.bind ?? null, boss: !!m.boss, water: !!m.water, god: !!m.god,
    shield: m.shield ?? null,
    shoulder: !!m.shoulder,
    anims: Object.keys(m.anims),
    health: m.health,
  }]));
  const gear = Object.fromEntries(items.map((i) => [`${NS}:${i.id}`, { id: i.id, kind: i.kind }]));
  const ships = Object.fromEntries(SHIPS.map((s) => [`${NS}:${s.id}`, { id: s.id, sea: s.sea, seats: s.seats.length, health: s.health, width: s.size[0], reach: s.reach }]));
  return {
    BEINGS: beings, GEAR: gear, SHIPS: ships, MEAD, APPLE, SWORDS, THUNDER, BLOCKING, RAID, KIT, SERPENT,
    CHARIOT: { id: chariot.id, airSpeed: chariot.airSpeed, ease: chariot.ease },
    FLAGS: FLAGS.map((f) => `${NS}:${f.id}`),
    MARKED,
    PLACES: {
      longhouse: { folk: LONGHOUSE.folk, chest: LONGHOUSE.chest, door: LONGHOUSE.door, skirt: LONGHOUSE.skirt, size: longhouseLayout().size },
      fortress: { folk: FORTRESS.folk, chest: FORTRESS.chest, skirt: FORTRESS.skirt, size: fortressLayout().size },
      mound: { folk: MOUND.folk, chest: MOUND.chest, skirt: MOUND.skirt, size: moundLayout().size },
      yggdrasil: { folk: YGGDRASIL.folk, chest: YGGDRASIL.chest, skirt: YGGDRASIL.skirt, size: yggdrasilLayout().size, seedAhead: YGGDRASIL.seedAhead },
    },
  };
}

/** The crew marker's texture: sand with a red X, the way vikings mark a spot. */
function markerTexture() {
  const png = new PNG({ width: 16, height: 16 });
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const rune = (x === 7 && y > 2 && y < 14) || (Math.abs(x - 7 - (y - 3)) < 1 && y < 8 && y > 2);
      const c = rune ? hex('#c02018') : hex((x * 7 + y * 3) % 5 === 0 ? '#6a5a44' : '#7a6a52');
      png.data.set(c, (y * 16 + x) * 4);
    }
  return PNG.sync.write(png);
}

const tag = (value, operator = '==') => ({ test: 'has_biome_tag', operator, value });
const square = { distribution: 'uniform', extent: [0, 16] };

/** Natural ground a place may be built over; anything else (a village, say) stops it. */
const GROUND = [
  'air', 'stone', 'granite', 'diorite', 'andesite', 'dirt', 'coarse_dirt', 'grass_block', 'podzol', 'gravel', 'snow', 'snow_layer', 'sand',
  'short_grass', 'tall_grass', 'fern', 'large_fern', 'dandelion', 'poppy', 'azure_bluet', 'oxeye_daisy', 'cornflower', 'bush', 'leaf_litter',
  'sweet_berry_bush', 'moss_carpet', 'moss_block', 'mossy_cobblestone', 'clay', 'pumpkin', 'firefly_bush', 'wildflowers', 'short_dry_grass', 'tall_dry_grass',
].map((b) => `minecraft:${b}`);

/** The places, their Bedrock features and where they go. */
const PLACES = {
  longhouse: { layout: longhouseLayout, spec: LONGHOUSE, biomes: ['plains', 'taiga'] },
  fortress: { layout: fortressLayout, spec: FORTRESS, biomes: ['plains', 'taiga', 'snowy'] },
  mound: { layout: moundLayout, spec: MOUND, biomes: ['plains', 'taiga', 'snowy', 'forest'] },
  yggdrasil: { layout: yggdrasilLayout, spec: YGGDRASIL, biomes: ['plains', 'forest', 'taiga'] },
};

async function buildStructures() {
  for (const [name, p] of Object.entries(PLACES)) {
    const layout = p.layout();
    await write(join(BP, 'structures', NS, `${name}.mcstructure`), mcstructure(layout));
    const [cx, , cz] = layout.size;
    const tags = p.biomes.flatMap((b) => BEDROCK_BIOMES[b]);
    await write(join(BP, 'features', `${name}_feature.json`), {
      format_version: '1.21.40',
      'minecraft:structure_template_feature': {
        description: { identifier: `${NS}:${name}_feature` },
        structure_name: `${NS}:${name}`,
        adjustment_radius: 4,
        facing_direction: 'random',
        constraints: { unburied: {}, block_intersection: { block_allowlist: GROUND } },
      },
    });
    await write(join(BP, 'feature_rules', `${name}.json`), {
      format_version: '1.21.40',
      'minecraft:feature_rules': {
        description: { identifier: `${NS}:${name}`, places_feature: `${NS}:${name}_feature` },
        conditions: {
          placement_pass: 'surface_pass',
          'minecraft:biome_filter': [{ all_of: [{ any_of: tags.map((t) => tag(t)) }, tag('ocean', '!='), tag('river', '!='), tag('beach', '!='), tag('mountains', '!=')] }],
        },
        distribution: {
          iterations: 1, scatter_chance: { numerator: 1, denominator: p.spec.bedrockChance }, coordinate_eval_order: 'xzy', x: square, z: square,
          y: `q.heightmap(v.worldx + ${Math.floor(cx / 2)}, v.worldz + ${Math.floor(cz / 2)}) - ${p.spec.skirt}`,
        },
      },
    });
  }
  for (const [name, t] of Object.entries(CHEST_TABLES)) await write(join(BP, 'loot_tables', 'chests', `${NS}_${name}.json`), buildChestLoot(t));

  // The markers: each calls up its being when a player first comes near, then is gone.
  const terrain = {};
  const sounds = { format_version: '1.21.40' };
  for (const id of MARKED) {
    const block = markerId(id);
    const name = block.split(':')[1];
    await write(join(BP, 'blocks', `${name}.json`), {
      format_version: '1.21.90',
      'minecraft:block': {
        description: { identifier: block, menu_category: { category: 'none' } },
        components: {
          'minecraft:geometry': 'minecraft:geometry.full_block',
          'minecraft:material_instances': { '*': { texture: `${NS}_marker`, render_method: 'opaque' } },
          'minecraft:destructible_by_mining': { seconds_to_destroy: 0.5 },
          'minecraft:loot': 'loot_tables/empty.json',
          'minecraft:tick': { interval_range: [20, 40], looping: true },
          [`${NS}:crew_marker`]: {},
        },
      },
    });
    sounds[block] = { sound: 'gravel' };
  }
  terrain[`${NS}_marker`] = { textures: `textures/blocks/${NS}/marker` };
  await write(join(RP, 'textures', 'blocks', NS, 'marker.png'), markerTexture());

  // The building blocks and the wall shields.
  for (const [name, png] of Object.entries(TEXTURES)) {
    await write(join(RP, 'textures', 'blocks', NS, `${name}.png`), png);
    terrain[`${NS}_${name}`] = { textures: `textures/blocks/${NS}/${name}` };
  }
  for (const b of blocks) {
    await write(join(BP, 'blocks', `${b.id}.json`), bedrockBlock(b));
    sounds[`${NS}:${b.id}`] = { sound: b.sound };
  }
  for (const [name, geo] of Object.entries(bedrockGeometries())) await write(join(RP, 'models', 'blocks', `${name}.geo.json`), geo);
  await write(join(RP, 'textures', 'terrain_texture.json'), { resource_pack_name: NS, texture_name: 'atlas.terrain', padding: 8, num_mip_levels: 4, texture_data: terrain });
  await write(join(RP, 'blocks.json'), sounds);
}

export async function build({ quiet = false } = {}) {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  await rm(BP, { recursive: true, force: true });
  await rm(RP, { recursive: true, force: true });

  // Hand-written files first; generated files may add to the same folders.
  await cp(join(ROOT, 'src', 'packs', 'behavior_pack'), BP, { recursive: true });
  await cp(join(ROOT, 'src', 'packs', 'resource_pack'), RP, { recursive: true });
  // The sea model is shared with the scripts as-is.
  await copyFile(join(ROOT, 'src', 'lib', 'sea.mjs'), join(BP, 'scripts', 'sea.js'));

  const { bp, rp } = manifests(pkg.version);
  await write(join(BP, 'manifest.json'), bp);
  await write(join(RP, 'manifest.json'), rp);
  const icon = packIcon();
  await write(join(BP, 'pack_icon.png'), icon);
  await write(join(RP, 'pack_icon.png'), icon);

  const models = buildModels();
  const writeModel = async (id) => {
    const { geo, texture, animations } = models[id];
    await write(join(RP, 'models', 'entity', `${id}.geo.json`), geo.geometry);
    await write(join(RP, 'textures', 'entity', NS, `${id}.png`), texture);
    await write(join(RP, 'animations', `${id}.animation.json`), animations);
  };
  const dropsItself = (id) => write(join(BP, 'loot_tables', 'entities', `${NS}_${id}.json`), buildLoot([{ item: `${NS}:${id}`, min: 1, max: 1, chance: 1 }]));

  // The beings
  const sounds = {};
  for (const m of CREATURES) {
    await write(join(BP, 'entities', `${m.id}.json`), buildEntity(m));
    if (m.spawn.length) await write(join(BP, 'spawn_rules', `${m.id}.json`), buildSpawnRules(m));
    await write(join(BP, 'loot_tables', 'entities', `${NS}_${m.id}.json`), buildLoot(m.loot));
    await writeModel(m.id);
    await write(join(RP, 'animation_controllers', `${m.id}.animation_controllers.json`), buildAnimationControllers(m));
    await write(join(RP, 'entity', `${m.id}.entity.json`), buildClientEntity(m));
    sounds[`${NS}:${m.id}`] = buildEntitySounds(m);
  }

  // Ships: sails set while `sailing`, furled at anchor.
  const sailing = `query.property('${NS}:sailing')`;
  for (const s of SHIPS) {
    await write(join(BP, 'entities', `${s.id}.json`), buildShip(s));
    await dropsItself(s.id);
    await writeModel(s.id);
    await write(join(RP, 'entity', `${s.id}.entity.json`), buildMachineClient(s.id, s.anims, ['bob', { furled: `!${sailing}` }, { sail: sailing }], { scale: s.scale }));
  }
  // Thor's goat chariot.
  await write(join(BP, 'entities', `${chariot.id}.json`), buildChariot(chariot));
  await dropsItself(chariot.id);
  await writeModel(chariot.id);
  await write(join(RP, 'entity', `${chariot.id}.entity.json`), buildMachineClient(chariot.id, chariot.anims, ['idle', { move: 'query.modified_move_speed > 0.05' }]));

  // The banners.
  for (const f of FLAGS) {
    await write(join(BP, 'entities', `${f.id}.json`), buildStanding(f));
    await dropsItself(f.id);
    await writeModel(f.id);
    await write(join(RP, 'entity', `${f.id}.entity.json`), buildMachineClient(f.id, f.anims, ['wave']));
  }
  await write(join(BP, 'loot_tables', 'empty.json'), { pools: [] });

  await write(join(RP, 'render_controllers', 'being.render_controllers.json'), buildRenderController());
  await write(join(RP, 'sounds.json'), { entity_sounds: { entities: sounds } });

  // Items
  const data = scriptData();
  await write(join(BP, 'scripts', 'data.js'), [
    '// Generated by tools/build.mjs',
    `export const ITEMS = ${JSON.stringify(items.map((i) => `${NS}:${i.id}`))};`,
    ...Object.entries(data).map(([k, v]) => `export const ${k} = ${JSON.stringify(v, null, 2)};`),
    '',
  ].join('\n'));
  const itemTextures = {};
  for (const item of items) {
    await write(join(BP, 'items', `${item.id}.json`), buildItem(item));
    await write(join(RP, 'textures', 'items', NS, `${item.id}.png`), item.icon);
    itemTextures[`${NS}_${item.id}`] = { textures: `textures/items/${NS}/${item.id}` };
  }
  await write(join(RP, 'textures', 'item_texture.json'), { resource_pack_name: NS, texture_name: 'atlas.items', texture_data: itemTextures });
  const hats = buildHats();
  for (const [id, { geo, texture }] of Object.entries(hats)) {
    await write(join(RP, 'models', 'entity', `${id}_worn.geo.json`), geo.geometry);
    await write(join(RP, 'textures', 'models', NS, `${id}.png`), texture);
    await write(join(RP, 'attachables', `${id}.json`), hatAttachable(id));
  }
  for (const recipe of recipes) {
    const body = Object.values(recipe)[0];
    const name = body.description.identifier.split(':')[1];
    await write(join(BP, 'recipes', `${name}.json`), { format_version: '1.12', ...recipe });
  }

  await buildStructures();

  // Language
  const langs = {};
  for (const locale of LOCALES) {
    const entries = langEntries(locale, { creatures: CREATURES, items, blocks, things: [...MACHINES, chariot], version: pkg.version });
    langs[locale] = entries;
    const text = entries.map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
    for (const pack of [BP, RP]) await write(join(pack, 'texts', `${locale}.lang`), text);
  }
  for (const pack of [BP, RP]) await write(join(pack, 'texts', 'languages.json'), LOCALES);

  // Java edition resources
  await buildJava({ creatures: CREATURES, models, items, blocks, hats, recipes, langs, icon, OUT: join(ROOT, 'java', 'src', 'generated', 'resources') });

  if (!quiet) {
    console.log(`Built ${PACK_NAME} ${pkg.version}: ${CREATURES.length} beings, ${MACHINES.length + 1} things, ${items.length} items, ${blocks.length} blocks, ${recipes.length} recipes; Java resources in java/src/generated/resources`);
  }
  return { creatures: CREATURES, models, version: pkg.version };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  build().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
