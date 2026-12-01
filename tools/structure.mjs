// Structure files for the longhouse, the ring fortress, the burial mound and Yggdrasil
// (src/structures.mjs):
// - Bedrock: a .mcstructure (little-endian NBT), placed by a world-generation feature.
//   Features don't place entities, so marker blocks stand where the people are and call
//   them up when a player first comes near (scripts/crew.js).
// - Java: a structure template .nbt (gzipped big-endian NBT) with the people in it,
//   placed by a jigsaw structure.
// The NBT writer is the same as minecraft-monsters' (and minecraft-lavagun's).
import { gzipSync } from 'node:zlib';

import { NS } from '../src/lib/constants.mjs';

const TAG = { end: 0, byte: 1, int: 3, double: 6, string: 8, list: 9, compound: 10 };
/** The block version the Bedrock palette is written for (1.21.60); newer games update it. */
const BLOCK_VERSION = 18168865;
/** Java world version (data version) of Minecraft 26.3. */
const JAVA_DATA_VERSION = 5023;

// Typed values are marked with a symbol, so a compound may have a key called "type"
// (a Java chest's block properties do).
const KIND = Symbol('nbt type');
export const byte = (value) => ({ [KIND]: TAG.byte, value });
export const double = (value) => ({ [KIND]: TAG.double, value });
export const list = (type, items) => ({ [KIND]: TAG.list, itemType: TAG[type], items });

function typeOf(value) {
  if (typeof value === 'number') return TAG.int;
  if (typeof value === 'string') return TAG.string;
  if (value[KIND] !== undefined) return value[KIND];
  return TAG.compound;
}

class Writer {
  parts = [];
  constructor(little) {
    this.little = little;
  }
  u8(n) {
    this.parts.push(Buffer.from([n & 0xff]));
  }
  i32(n) {
    const b = Buffer.alloc(4);
    this.little ? b.writeInt32LE(n) : b.writeInt32BE(n);
    this.parts.push(b);
  }
  f64(n) {
    const b = Buffer.alloc(8);
    this.little ? b.writeDoubleLE(n) : b.writeDoubleBE(n);
    this.parts.push(b);
  }
  str(s) {
    const data = Buffer.from(s, 'utf8');
    const len = Buffer.alloc(2);
    this.little ? len.writeUInt16LE(data.length) : len.writeUInt16BE(data.length);
    this.parts.push(len, data);
  }
  payload(type, value) {
    if (type === TAG.byte) this.u8(value.value);
    else if (type === TAG.int) this.i32(value);
    else if (type === TAG.double) this.f64(value.value);
    else if (type === TAG.string) this.str(value);
    else if (type === TAG.list) {
      this.u8(value.items.length ? value.itemType : TAG.end);
      this.i32(value.items.length);
      for (const item of value.items) this.payload(value.itemType, item);
    } else {
      for (const [name, v] of Object.entries(value)) {
        this.u8(typeOf(v));
        this.str(name);
        this.payload(typeOf(v), v);
      }
      this.u8(TAG.end);
    }
  }
}

/** An NBT file: an unnamed root compound. Bedrock is little-endian, Java big-endian. */
export function writeNbt(root, { little = true } = {}) {
  const w = new Writer(little);
  w.u8(TAG.compound);
  w.str('');
  w.payload(TAG.compound, root);
  return Buffer.concat(w.parts);
}

/** Reads back what writeNbt writes (for the validator). */
export function readNbt(buf, { little = true } = {}) {
  let at = 0;
  const u8 = () => buf[at++];
  const i32 = () => ((at += 4), little ? buf.readInt32LE(at - 4) : buf.readInt32BE(at - 4));
  const f64 = () => ((at += 8), little ? buf.readDoubleLE(at - 8) : buf.readDoubleBE(at - 8));
  const str = () => {
    const n = little ? buf.readUInt16LE(at) : buf.readUInt16BE(at);
    at += 2 + n;
    return buf.toString('utf8', at - n, at);
  };
  const payload = (type) => {
    if (type === TAG.byte) return u8();
    if (type === TAG.int) return i32();
    if (type === TAG.double) return f64();
    if (type === TAG.string) return str();
    if (type === TAG.list) {
      const t = u8(), n = i32();
      return Array.from({ length: n }, () => payload(t));
    }
    const out = {};
    for (let t = u8(); t !== TAG.end; t = u8()) out[str()] = payload(t);
    return out;
  };
  u8();
  str();
  return payload(TAG.compound);
}

// ---------------------------------------------------------------- blocks

const no = byte(0);
const log = (name, axis) => ({ bedrock: [`minecraft:${name}`, { pillar_axis: axis }], java: [`minecraft:${name}`, { axis }] });
const fence = (name) => ({ bedrock: [`minecraft:${name}`], java: [`minecraft:${name}`, { east: 'false', west: 'false', north: 'false', south: 'false', waterlogged: 'false' }] });
const plain = (name) => ({ bedrock: [`minecraft:${name}`], java: [`minecraft:${name}`] });
const chest = (facing) => ({
  bedrock: ['minecraft:chest', { 'minecraft:cardinal_direction': facing }],
  java: ['minecraft:chest', { facing, type: 'single', waterlogged: 'false' }],
});

/** The marker blocks on Bedrock (blocks/marker_<id>.json): one per kind of being (and the banner). */
export const MARKED = ['viking_warrior', 'shieldmaiden', 'viking_jarl', 'draugr', 'raven_banner', 'odin', 'thor', 'idun'];
export const markerId = (id) => `${NS}:marker_${id}`;

const own = (name, states = {}, props) => ({ bedrock: [`${NS}:${name}`, states], java: [`${NS}:${name}`, props] });
const OPPOSITE = { north: 'south', south: 'north', east: 'west', west: 'east' };
const SIDES = ['north', 'south', 'east', 'west'];
const DESIGNS = ['red_white', 'swirl', 'raven', 'green_cross'];

/** Each kind of block in the layouts, per edition. Java properties are strings. */
const BLOCKS = {
  air: plain('air'),
  dirt: plain('dirt'),
  coarse_dirt: plain('coarse_dirt'),
  grass: plain('grass_block'),
  path: plain('dirt_path'),
  cobble: plain('cobblestone'),
  mossy: plain('mossy_cobblestone'),
  stone: plain('stone_bricks'),
  planks: plain('spruce_planks'),
  gold: plain('gold_block'),
  crafting_table: plain('crafting_table'),
  log_y: log('spruce_log', 'y'),
  palisade: log('spruce_log', 'y'),
  hay: { bedrock: ['minecraft:hay_block', { pillar_axis: 'y', deprecated: 0 }], java: ['minecraft:hay_block', { axis: 'y' }] },
  window: fence('spruce_fence'),
  bench: { bedrock: ['minecraft:spruce_slab', { 'minecraft:vertical_half': 'bottom' }], java: ['minecraft:spruce_slab', { type: 'bottom', waterlogged: 'false' }] },
  thatch: own('thatch'),
  daub: own('wattle_and_daub'),
  carved: own('carved_planks'),
  runestone: own('runestone'),
  bark: own('yggdrasil_bark'),
  ygg_leaves: own('yggdrasil_leaves'),
  water: { bedrock: ['minecraft:water', { liquid_depth: 0 }], java: ['minecraft:water', { level: '0' }] },
  lantern: { bedrock: ['minecraft:lantern', { hanging: no }], java: ['minecraft:lantern', { hanging: 'false', waterlogged: 'false' }] },
  soul_lantern: { bedrock: ['minecraft:soul_lantern', { hanging: no }], java: ['minecraft:soul_lantern', { hanging: 'false', waterlogged: 'false' }] },
  campfire: {
    bedrock: ['minecraft:campfire', { 'minecraft:cardinal_direction': 'north', extinguished: no }],
    java: ['minecraft:campfire', { facing: 'north', lit: 'true', signal_fire: 'false', waterlogged: 'false' }],
  },
  barrel: { bedrock: ['minecraft:barrel', { facing_direction: 1, open_bit: no }], java: ['minecraft:barrel', { facing: 'up', open: 'false' }] },
  // Chests facing each way, for the longhouses; the jarl's and the grave's have their own loot.
  ...Object.fromEntries(SIDES.map((f) => [`chest_${f}`, chest(f)])),
  ...Object.fromEntries(SIDES.map((f) => [`jarl_chest_${f}`, chest(f)])),
  ...Object.fromEntries(SIDES.map((f) => [`grave_chest_${f}`, chest(f)])),
  ...Object.fromEntries(SIDES.map((f) => [`ygg_chest_${f}`, chest(f)])),
  // Shields hung against the wall on side `f` of their block (Bedrock: the direction
  // it was placed in; Java: the way its face looks, the other way).
  ...Object.fromEntries(DESIGNS.flatMap((d) => SIDES.map((f) => [`shield_${d}_${f}`, own(`${d}_wall_shield`, { 'minecraft:cardinal_direction': f }, { facing: OPPOSITE[f] })]))),
  // Java puts the being in the template; Bedrock needs the marker, which turns into air.
  ...Object.fromEntries(MARKED.map((id) => [`marker_${id}`, { bedrock: [markerId(id)], java: ['minecraft:air'], entity: id }])),
};

/** Which loot table each kind of chest is filled from (src/structures.mjs CHEST_TABLES). */
const CHEST_LOOT = Object.fromEntries(SIDES.flatMap((f) => [[`chest_${f}`, 'longhouse'], [`jarl_chest_${f}`, 'jarl'], [`grave_chest_${f}`, 'grave'], [`ygg_chest_${f}`, 'yggdrasil']]));

function forEachBlock(layout, fn) {
  const [sx, sy, sz] = layout.size;
  for (let x = 0; x < sx; x++) for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) fn(x, y, z, layout.at(x, y, z));
}

/** A layout as a Bedrock .mcstructure. */
export function mcstructure(layout) {
  const palette = [], seen = new Map(), indices = [], positionData = {};
  forEachBlock(layout, (x, y, z, kind) => {
    if (!kind) return indices.push(-1);
    if (!BLOCKS[kind]) throw new Error(`Unknown block kind ${kind}`);
    if (!seen.has(kind)) {
      const [name, states = {}] = BLOCKS[kind].bedrock;
      seen.set(kind, palette.length);
      palette.push({ name, states, version: BLOCK_VERSION });
    }
    if (CHEST_LOOT[kind]) {
      positionData[String(indices.length)] = {
        block_entity_data: {
          id: 'Chest', isMovable: byte(1), Findable: byte(0), x, y, z,
          LootTable: `loot_tables/chests/${NS}_${CHEST_LOOT[kind]}.json`, LootTableSeed: 0, Items: list('compound', []),
        },
      };
    }
    indices.push(seen.get(kind));
  });
  return writeNbt({
    format_version: 1,
    size: list('int', layout.size),
    structure: {
      block_indices: list('list', [list('int', indices), list('int', indices.map(() => -1))]),
      entities: list('compound', []),
      palette: { default: { block_palette: list('compound', palette), block_position_data: positionData } },
    },
    structure_world_origin: list('int', [0, 0, 0]),
  });
}

/** A layout as a Java structure template, with its crew standing at the markers. */
export function javaTemplate(layout) {
  const palette = [], seen = new Map(), blocks = [], entities = [];
  forEachBlock(layout, (x, y, z, kind) => {
    if (!kind) return;
    const b = BLOCKS[kind];
    if (!b) throw new Error(`Unknown block kind ${kind}`);
    if (!seen.has(kind)) {
      const [Name, props] = b.java;
      seen.set(kind, palette.length);
      palette.push(props ? { id: Name, properties: props } : { id: Name });
    }
    const block = { pos: list('int', [x, y, z]), state: seen.get(kind) };
    if (CHEST_LOOT[kind]) block.nbt = { id: 'minecraft:chest', LootTable: `${NS}:chests/${CHEST_LOOT[kind]}` };
    blocks.push(block);
    if (b.entity) {
      entities.push({
        pos: list('double', [x + 0.5, y, z + 0.5].map(double)),
        blockPos: list('int', [x, y, z]),
        nbt: { id: `${NS}:${b.entity}`, PersistenceRequired: byte(1) },
      });
    }
  });
  const root = {
    DataVersion: JAVA_DATA_VERSION,
    size: list('int', layout.size),
    palette: list('compound', palette),
    blocks: list('compound', blocks),
    entities: list('compound', entities),
  };
  return gzipSync(writeNbt(root, { little: false }));
}

