// The blocks: thatch, wattle and daub, carved planks and runestone to build a
// longhouse with (the longhouses and the ring fortress are built of them), and the
// painted shields that hang on its walls.
// Textures are painted here; tools/build.mjs and tools/java.mjs turn each spec into
// the Bedrock block JSON (and geometry) and the Java blockstates and models.
import { PNG } from 'pngjs';

import { NS } from './lib/constants.mjs';
import { hex, mix, noise3, shade } from './lib/texture.mjs';
import { SHIELD_NAMES, shieldPicture } from './shields.mjs';

// ---------------------------------------------------------------- textures

const css = (c) => `#${c.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const tone = (c, f) => css(shade(hex(c), f));
const mixCss = (a, b, t) => css(mix(hex(a), hex(b), t));
const grain = (x, y, seed) => noise3(x * 0.9, y * 0.9, seed * 7.3);

/** A 16x16 texture from fn(x, y) -> colour (null = transparent). */
export function paint(fn) {
  const png = new PNG({ width: 16, height: 16 });
  png.data.fill(0);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const c = fn(x, y);
      if (c) png.data.set(hex(c), (y * 16 + x) * 4);
    }
  return PNG.sync.write(png);
}

/** The runes of the younger futhark, as 3 x 5 strokes (a few of them). */
const RUNES = [
  ['X.X', 'XX.', 'X..', 'X..', 'X..'], // ᚠ
  ['X..', 'XX.', 'X.X', 'X.X', 'X.X'], // ᚢ
  ['X..', 'XX.', 'X.X', 'XX.', 'X..'], // ᚦ
  ['.X.', 'XX.', '.XX', '.X.', '.X.'], // ᚬ
  ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'], // ᚱ
  ['X..', 'XX.', 'X.X', 'X..', 'X..'], // ᚴ
  ['X.X', 'XX.', 'X.X', 'X.X', 'X.X'], // ᚼ
  ['.X.', 'XX.', '.X.', '.XX', '.X.'], // ᚾ
];

export const TEXTURES = {
  // Golden straw laid in courses, with darker shadows between.
  thatch: paint((x, y) => {
    const course = y % 4;
    const n = grain(x * 1.5, y, 2);
    if (course === 3) return tone('#8a6a2a', 0.85 + n * 0.1);
    return (x + Math.floor(y / 4)) % 3 === 0 ? tone('#d8b058', 0.9 + n * 0.15) : tone('#c8a048', 0.95 + n * 0.12);
  }),
  // Woven hazel showing through cream daub.
  wattle_and_daub: paint((x, y) => {
    const n = grain(x, y, 4);
    if (n > 0.72) return tone('#8a6a42', 0.9 + n * 0.1);
    return tone('#d8ccb0', 0.92 + grain(x * 2, y * 2, 5) * 0.12);
  }),
  // Oak planks carved with a running knot.
  carved_planks: paint((x, y) => {
    const board = Math.floor(y / 4);
    if (y % 4 === 3) return '#3e2a18';
    const knot = Math.abs(Math.sin((x + board * 4) * 0.8) * 1.5 - ((y % 4) - 1)) < 0.6;
    if (knot) return board % 2 ? '#c8962a' : '#3e2a18';
    return tone('#7a5230', 0.92 + grain(x, y, 6) * 0.12);
  }),
  // Grey granite, a band of runes painted red round it.
  runestone: paint((x, y) => {
    const n = grain(x, y, 8);
    const stone = tone('#8a8a8e', 0.86 + n * 0.22);
    if (y === 3 || y === 11) return '#a82a1a';
    if (y > 4 && y < 10) {
      const r = RUNES[Math.floor(x / 4) % RUNES.length], cx = x % 4;
      if (cx < 3 && r[y - 5][cx] === 'X') return '#b8301e';
    }
    return stone;
  }),
  // Yggdrasil's bark: deep grey-brown furrows, faintly gold in the cracks.
  yggdrasil_bark: paint((x, y) => {
    const furrow = Math.abs(((x + Math.round(Math.sin(y * 0.7) * 1.2)) % 4 + 4) % 4 - 1.5) < 0.6;
    const n = grain(x, y * 0.4, 9);
    if (furrow) return n > 0.85 ? '#a8882a' : tone('#2e2620', 0.9 + n * 0.15);
    return tone('#5a4a3a', 0.88 + n * 0.2);
  }),
  // Its leaves: green with a hint of gold, gaps to see through.
  yggdrasil_leaves: paint((x, y) => {
    const n = grain(x * 1.7, y * 1.7, 12);
    if (n < 0.18) return null;
    if (n > 0.9) return '#c8b040';
    return tone('#3a7a32', 0.8 + n * 0.35);
  }),
};

// ---------------------------------------------------------------- the blocks

/** The wall shields: a painted shield to hang on a wall, one per design. */
export const WALL_SHIELDS = ['red_white', 'swirl', 'raven', 'green_cross'];
for (const d of WALL_SHIELDS) TEXTURES[`${d}_wall_shield`] = shieldPicture(d);

/**
 * kind: cube (full block), leaves (a full block you can see through), wall (a plate
 * against a wall, on one of four sides).
 * sound: Bedrock block sound; javaSound: the Java SoundType; color: map colour.
 */
export const blocks = [
  { id: 'thatch', name: 'Thatch', kind: 'cube', tex: 'thatch', sound: 'grass', javaSound: 'GRASS', color: '#c8a048', hardness: 0.5 },
  { id: 'wattle_and_daub', name: 'Wattle and Daub', kind: 'cube', tex: 'wattle_and_daub', sound: 'gravel', javaSound: 'MUD_BRICKS', color: '#d8ccb0', hardness: 1.0 },
  { id: 'carved_planks', name: 'Carved Planks', kind: 'cube', tex: 'carved_planks', sound: 'wood', javaSound: 'WOOD', color: '#7a5230', hardness: 2.0 },
  { id: 'runestone', name: 'Runestone', kind: 'cube', tex: 'runestone', sound: 'stone', javaSound: 'STONE', color: '#8a8a8e', hardness: 2.5 },
  { id: 'yggdrasil_bark', name: 'Yggdrasil Bark', kind: 'cube', tex: 'yggdrasil_bark', sound: 'wood', javaSound: 'WOOD', color: '#5a4a3a', hardness: 3.0 },
  { id: 'yggdrasil_leaves', name: 'Yggdrasil Leaves', kind: 'leaves', tex: 'yggdrasil_leaves', sound: 'grass', javaSound: 'GRASS', color: '#3a7a32', hardness: 0.3 },
  ...WALL_SHIELDS.map((d) => ({
    id: `${d}_wall_shield`, design: d, name: `${SHIELD_NAMES[d][0]} (Wall)`, da: `${SHIELD_NAMES[d][1]} (væg)`, kind: 'wall', tex: `${d}_wall_shield`,
    box: [1, 1, 15, 15, 15, 16], sound: 'wood', javaSound: 'WOOD', color: '#7a5230', hardness: 0.5,
  })),
];

export const blockById = Object.fromEntries(blocks.map((b) => [b.id, b]));

/** Danish names of the blocks (the wall shields carry theirs). */
export const DA_BLOCKS = { thatch: 'Stråtag', wattle_and_daub: 'Lerklinet flet', carved_planks: 'Udskårne planker', runestone: 'Runesten', yggdrasil_bark: 'Yggdrasils bark', yggdrasil_leaves: 'Yggdrasils blade' };

/** Which side of its block a plate (a wall shield) is fixed to -> its turn about y (Bedrock, degrees). */
export const WALLS = { south: 0, east: 90, north: 180, west: 270 };

export const isPlate = (b) => b.kind === 'wall';

// ---------------------------------------------------------------- Bedrock

const tex = (name, render_method = 'opaque') => ({ texture: `${NS}_${name}`, render_method });

export function bedrockBlock(b) {
  const description = { identifier: `${NS}:${b.id}`, menu_category: { category: 'construction' } };
  const components = {
    'minecraft:destructible_by_mining': { seconds_to_destroy: b.hardness },
    'minecraft:destructible_by_explosion': { explosion_resistance: 3 },
    'minecraft:map_color': b.color,
    'minecraft:display_name': `tile.${NS}:${b.id}.name`,
  };
  const out = { format_version: '1.21.90', 'minecraft:block': { description, components } };
  if (b.kind === 'cube') {
    components['minecraft:geometry'] = 'minecraft:geometry.full_block';
    components['minecraft:material_instances'] = { '*': tex(b.tex) };
    if (b.id === 'thatch') components['minecraft:flammable'] = { catch_chance_modifier: 60, destroy_chance_modifier: 20 };
  } else if (b.kind === 'leaves') {
    components['minecraft:geometry'] = 'minecraft:geometry.full_block';
    components['minecraft:material_instances'] = { '*': tex(b.tex, 'alpha_test') };
    components['minecraft:light_dampening'] = 1;
  } else if (isPlate(b)) {
    description.traits = { 'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'] } };
    const [x0, y0, z0, x1, y1, z1] = b.box;
    components['minecraft:geometry'] = `geometry.${NS}.${b.id}`;
    components['minecraft:material_instances'] = { '*': tex(b.tex, 'alpha_test') };
    components['minecraft:collision_box'] = false;
    components['minecraft:selection_box'] = { origin: [x0 - 8, y0, z0 - 8], size: [x1 - x0, y1 - y0, z1 - z0] };
    components['minecraft:light_dampening'] = 0;
    // Hung on the side of the block the player clicked.
    components['minecraft:placement_filter'] = { conditions: [{ allowed_faces: ['side'] }] };
    out['minecraft:block'].permutations = Object.entries(WALLS).map(([wall, turn]) => ({
      condition: `q.block_state('minecraft:cardinal_direction') == '${wall}'`,
      components: { 'minecraft:transformation': { rotation: [0, turn, 0] } },
    }));
  }
  return out;
}

const geometry = (id, cubes) => ({
  format_version: '1.12.0',
  'minecraft:geometry': [{
    description: { identifier: `geometry.${NS}.${id}`, texture_width: 16, texture_height: 16 },
    bones: [{ name: 'block', pivot: [0, 0, 0], cubes }],
  }],
});

/** Block geometries the blocks need (resource pack models/blocks). */
export function bedrockGeometries() {
  const plate = (b) => {
    const [x0, y0, z0, x1, y1, z1] = b.box;
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    // Texture rows run top down: the plate's top (y1) is texture row 16 - y1.
    const front = { uv: [x0, 16 - y1], uv_size: [w, h] };
    return geometry(b.id, [{
      origin: [x0 - 8, y0, z0 - 8], size: [w, h, d],
      uv: {
        north: front, south: front,
        east: { uv: [x0, 16 - y1], uv_size: [d, h] }, west: { uv: [x1 - d, 16 - y1], uv_size: [d, h] },
        up: { uv: [x0 + 6, 16 - y1], uv_size: [w - 12, d] }, down: { uv: [x0 + 6, 16 - y0 - d], uv_size: [w - 12, d] },
      },
    }]);
  };
  return Object.fromEntries(blocks.filter(isPlate).map((b) => [`${NS}.${b.id}`, plate(b)]));
}

// ---------------------------------------------------------------- Java

const jtex = (name) => `${NS}:block/${name}`;

/** Java blockstates and block models for a block. */
export function javaBlockFiles(b) {
  const model = `${NS}:block/${b.id}`;
  const models = {};
  let states;
  if (b.kind === 'cube') {
    models[b.id] = { parent: 'minecraft:block/cube_all', textures: { all: jtex(b.tex) } };
  } else if (b.kind === 'leaves') {
    models[b.id] = { parent: 'minecraft:block/cube_all', textures: { all: jtex(b.tex) } };
  } else if (isPlate(b)) {
    // Facing north (the plate's front), fixed to the wall to its south.
    const [x0, y0, z0, x1, y1, z1] = b.box;
    const front = [x0, 16 - y1, x1, 16 - y0];
    models[b.id] = {
      parent: 'minecraft:block/block',
      textures: { plate: jtex(b.tex), particle: jtex(b.tex) },
      elements: [{
        from: [x0, y0, z0], to: [x1, y1, z1],
        faces: {
          north: { uv: front, texture: '#plate' },
          south: { uv: front, texture: '#plate' },
          east: { uv: [x0 + 6, 16 - y1, x0 + 6 + z1 - z0, 16 - y0], texture: '#plate' },
          west: { uv: [x1 - 6 - (z1 - z0), 16 - y1, x1 - 6, 16 - y0], texture: '#plate' },
          up: { uv: [x0 + 6, 16 - y1, x1 - 6, 16 - y1 + z1 - z0], texture: '#plate' },
          down: { uv: [x0 + 6, 16 - y0 - (z1 - z0), x1 - 6, 16 - y0], texture: '#plate' },
        },
      }],
    };
    states = { variants: Object.fromEntries(['north', 'east', 'south', 'west'].map((f, k) => [`facing=${f}`, { model, ...(k ? { y: k * 90 } : {}) }])) };
  }
  return { models, states: states ?? { variants: { '': { model } } } };
}

export { mixCss };
