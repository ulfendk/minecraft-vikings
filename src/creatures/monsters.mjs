// The monsters of the Norse myths: the jætter (the giants) - the Frost Giant of the
// snowy peaks and the Fire Giant from Muspelheim, in the Nether - Fenrir the great
// wolf, who can be bound with Gleipnir, and Jörmungandr, the Midgard Serpent, who
// lies in the deep sea and rises under ships that sail too far out.
import { beingAnims, quadAnims } from '../lib/anim.mjs';
import { addCubes, giant, hold } from '../lib/giant.mjs';
import { legs4 } from '../lib/parts.mjs';
import { fur, hex, mottle, region, shade, underside } from '../lib/texture.mjs';

// ---------------------------------------------------------------- the jætter

const giantFace = (eye, mouth = '#2a1a1a', glow = false) => [
  { face: 'front', x: 2, y: 3, w: 2, h: 2, color: glow ? '#fff0a0' : '#f0f4f8' },
  { face: 'front', x: 3, y: 4, color: eye },
  { face: 'front', x: 6, y: 3, w: 2, h: 2, color: glow ? '#fff0a0' : '#f0f4f8' },
  { face: 'front', x: 6, y: 4, color: eye },
  { face: 'front', x: 3, y: 7, w: 4, h: 1, color: mouth },
];

const frost = giant({ headMarks: giantFace('#3a8ad8'), shoulder: { w: 10, h: 5 } });
{
  const { headTop, headBottom, headFront } = frost.at;
  addCubes(frost, 'head', [
    // An icy beard and a crown of ice spikes.
    { origin: [-4, headBottom - 6, headFront - 1], size: [8, 7, 1], mat: 'ice' },
    { origin: [-2, headBottom - 10, headFront - 1], size: [4, 4, 1], mat: 'ice' },
    { origin: [-4, headTop, -2], size: [2, 3, 2], mat: 'ice' },
    { origin: [-1, headTop, -3], size: [2, 5, 2], mat: 'ice' },
    { origin: [2, headTop, -2], size: [2, 3, 2], mat: 'ice' },
  ]);
  hold(frost, 'staff', { length: 30 });
}

export const frostGiant = {
  id: 'frost_giant',
  name: 'Frost Giant',
  kind: 'hostile',
  jotunn: true,
  size: [1.4, 4.0],
  health: 120,
  speed: 0.24,
  attack: 14,
  knockbackResistance: 0.9,
  followRange: 28,
  xp: 40,
  weapon: { type: 'melee' },
  power: 'chill',
  chill: { seconds: 6 },
  traits: { noFall: true },
  spawn: [{ biomes: ['peaks'], placement: 'any', weight: 2, group: [1, 1] }],
  loot: [
    { item: 'packed_ice', min: 2, max: 6 },
    { item: 'vikings:hacksilver', min: 2, max: 6 },
    { item: 'vikings:giants_tooth', min: 1, max: 2 },
    { item: 'diamond', min: 1, max: 1, chance: 0.15 },
  ],
  sounds: { ambient: 'mob.ravager.ambient', hurt: 'mob.irongolem.hit', death: 'mob.irongolem.death', step: 'mob.irongolem.walk', pitch: [0.5, 0.6], interval: 10 },
  egg: ['#c8e0f0', '#3a8ad8'],
  model: frost,
  materials: {
    head: { base: '#a8c4d8', layers: [mottle(0.08)] },
    ice: { base: '#d8f0ff', shading: 0.06, layers: [mottle(0.12, { scale: 2 })] },
    body: { base: '#a8c4d8', layers: [mottle(0.08), region('#5a6a7a', ({ p }) => p[1] < 30 && p[1] > 22), region('#3a2a1a', ({ p }) => p[1] >= 30 && p[1] < 31.5)] },
    limb: { base: '#a8c4d8', layers: [mottle(0.08), region('#5a6a7a', ({ cube }) => cube.bone.startsWith('leg') || cube.bone.startsWith('shin'))] },
    shoulder: { base: '#d8f0ff', layers: [mottle(0.15)] },
    hand: '#a8c4d8',
    foot: '#4a3a2a',
    staff: { base: '#b8e0f8', layers: [mottle(0.15)] },
    tip: { base: '#e8f8ff', layers: [mottle(0.1)] },
  },
  anims: beingAnims(frost, { swing: 20, hold: true, slam: true }),
};

const fire = giant({ headMarks: giantFace('#ff8a20', '#ff6a10', true), shoulder: { w: 10, h: 5 } });
{
  const { headTop, headBottom, headFront } = fire.at;
  addCubes(fire, 'head', [
    // Hair and beard of flame.
    { origin: [-5, headTop - 1, -4], size: [10, 4, 8], mat: 'flame' },
    { origin: [-3, headTop + 3, -2], size: [6, 3, 4], mat: 'flame' },
    { origin: [-4, headBottom - 5, headFront - 1], size: [8, 6, 1], mat: 'flame' },
  ]);
  hold(fire, 'sword', { length: 26 });
}

export const fireGiant = {
  id: 'fire_giant',
  name: 'Fire Giant',
  kind: 'hostile',
  jotunn: true,
  size: [1.4, 4.0],
  health: 140,
  speed: 0.25,
  attack: 15,
  knockbackResistance: 0.9,
  followRange: 28,
  xp: 50,
  weapon: { type: 'melee' },
  power: 'burn',
  burn: { seconds: 6 },
  traits: { noFall: true, fireproof: true },
  spawn: [{ biomes: ['nether'], placement: 'any', weight: 3, group: [1, 1] }],
  loot: [
    { item: 'magma_cream', min: 1, max: 4 },
    { item: 'gold_ingot', min: 1, max: 4 },
    { item: 'vikings:giants_tooth', min: 1, max: 2 },
    { item: 'netherite_scrap', min: 1, max: 1, chance: 0.1 },
  ],
  sounds: { ambient: 'mob.blaze.breathe', hurt: 'mob.blaze.hit', death: 'mob.blaze.death', step: 'mob.irongolem.walk', pitch: [0.4, 0.5], interval: 10 },
  egg: ['#2a1a14', '#ff6a10'],
  model: fire,
  materials: {
    head: { base: '#3a2420', layers: [mottle(0.15), region('#ff6a10', ({ i, j }) => (i * 7 + j * 3) % 11 === 0)] },
    flame: { base: '#ff8a20', glow: true, layers: [mottle(0.2, { scale: 2 }), region('#ffd040', ({ p }) => Math.round(p[1]) % 3 === 0)] },
    body: { base: '#3a2420', layers: [mottle(0.15), region('#ff6a10', ({ i, j }) => (i * 5 + j * 7) % 13 === 0)] },
    limb: { base: '#3a2420', layers: [mottle(0.15), region('#ff6a10', ({ i, j }) => (i * 3 + j * 5) % 11 === 0)] },
    shoulder: { base: '#1a1210', layers: [mottle(0.2)] },
    hand: '#3a2420',
    foot: '#1a1210',
    hilt: { base: '#1a1210', layers: [mottle(0.2)] },
    blade: { base: '#ff8a20', glow: true, layers: [mottle(0.15)] },
  },
  anims: beingAnims(fire, { swing: 20, hold: true, slash: true }),
};

// ---------------------------------------------------------------- Fenrir

const fenrirModel = {
  bones: [
    { name: 'root', pivot: [0, 0, 0] },
    { name: 'body', parent: 'root', pivot: [0, 24, 0], cubes: [
      { origin: [-8, 18, -18], size: [16, 16, 22], mat: 'fur' },
      { origin: [-7, 19, 4], size: [14, 13, 14], mat: 'fur' },
      // A thick ruff round the neck, and the broken chain still on it.
      { origin: [-9, 20, -21], size: [18, 16, 6], mat: 'ruff' },
      { origin: [-9.5, 22, -18], size: [19, 2, 2], mat: 'chain' },
      { origin: [-1, 16, -18], size: [2, 6, 2], mat: 'chain' },
    ] },
    { name: 'head', parent: 'body', pivot: [0, 30, -20], cubes: [
      { origin: [-6, 26, -32], size: [12, 11, 12], mat: 'fur', marks: [
        { face: 'front', x: 2, y: 3, w: 2, h: 1, color: '#ffd030' },
        { face: 'front', x: 8, y: 3, w: 2, h: 1, color: '#ffd030' },
      ] },
      { origin: [-3.5, 26, -40], size: [7, 6, 8], mat: 'muzzle' },
      { origin: [-1.5, 30, -40.5], size: [3, 2, 1], mat: 'nose' },
      { origin: [-5.5, 37, -26], size: [3, 5, 2], mat: 'fur' },
      { origin: [2.5, 37, -26], size: [3, 5, 2], mat: 'fur' },
      // Fangs.
      { origin: [-3, 24.5, -39.5], size: [1, 2, 1], mat: 'fang' },
      { origin: [2, 24.5, -39.5], size: [1, 2, 1], mat: 'fang' },
      // Glowing eyes.
      { origin: [-4, 33, -32.1], size: [2, 1, 0], mat: 'eyes' },
      { origin: [2, 33, -32.1], size: [2, 1, 0], mat: 'eyes' },
    ] },
    { name: 'tail', parent: 'body', pivot: [0, 30, 18], rotation: [-30, 0, 0], cubes: [{ origin: [-3, 27, 17], size: [6, 6, 16], mat: 'fur' }] },
    ...legs4({ x: 8, front: -16, back: 10, w: 6, d: 6, h: 22, foot: 3, mat: 'leg', footMat: 'paw', parent: 'body' }),
  ],
};

export const fenrir = {
  id: 'fenrir',
  name: 'Fenrir',
  kind: 'companion',
  wild: 'hostile',
  boss: true,
  size: [2.0, 2.8],
  health: 250,
  speed: 0.34,
  attack: 16,
  knockbackResistance: 1,
  followRange: 32,
  xp: 100,
  tame: { items: ['vikings:gleipnir'], chance: 1 },
  // Gleipnir only holds him once he is weakened.
  bind: { below: 0.35 },
  traits: { noFall: true },
  spawn: [{ biomes: ['snowy'], placement: 'night', weight: 1, group: [1, 1] }],
  loot: [
    { item: 'golden_apple', min: 1, max: 1 },
    { item: 'leather', min: 4, max: 8 },
    { item: 'bone', min: 3, max: 8 },
  ],
  sounds: { ambient: 'mob.wolf.growl', hurt: 'mob.wolf.hurt', death: 'mob.wolf.death', step: 'mob.wolf.step', pitch: [0.4, 0.5], interval: 8 },
  egg: ['#3a3a40', '#ffd030'],
  model: fenrirModel,
  materials: {
    fur: { base: '#4a4a52', layers: [fur(0.2), mottle(0.1), underside('#6a6a72', { y: 21 })] },
    ruff: { base: '#3a3a40', layers: [fur(0.25)] },
    muzzle: { base: '#5a5a62', layers: [fur(0.15)] },
    nose: '#141414',
    fang: '#f0ece0',
    eyes: { base: '#ffd030', glow: true, shading: 0 },
    chain: { base: '#7a7e86', layers: [region('#4a4e56', ({ i, j }) => (i + j) % 2 === 0)] },
    leg: { base: '#4a4a52', layers: [fur(0.2)] },
    paw: '#2a2a30',
  },
  anims: quadAnims(fenrirModel, { swing: 26, walkLength: 1.6, runLength: 0.9 }),
};

// ---------------------------------------------------------------- Jörmungandr

const SEGMENTS = 10;
const serpentModel = (() => {
  const bones = [{ name: 'root', pivot: [0, 0, 0] }];
  // The head at the front (-z), the body trailing behind it in segments that taper.
  bones.push({ name: 'head', parent: 'root', pivot: [0, 12, -20], cubes: [
    { origin: [-9, 8, -42], size: [18, 10, 22], mat: 'scale', marks: [
      { face: 'left', x: 6, y: 2, w: 2, h: 2, color: '#ffe040' }, { face: 'right', x: 14, y: 2, w: 2, h: 2, color: '#ffe040' },
    ] },
    { origin: [-8, 2, -40], size: [16, 6, 18], mat: 'jaw' },
    // Fangs, horns and a crest.
    { origin: [-6, 6, -41], size: [2, 3, 2], mat: 'fang' },
    { origin: [4, 6, -41], size: [2, 3, 2], mat: 'fang' },
    { origin: [-8, 18, -24], size: [3, 6, 3], mat: 'horn', rotation: [-35, 0, 0] },
    { origin: [5, 18, -24], size: [3, 6, 3], mat: 'horn', rotation: [-35, 0, 0] },
    { origin: [-1, 18, -38], size: [2, 3, 16], mat: 'crest' },
    { origin: [-9.1, 14, -38], size: [0, 2, 2], mat: 'eyes' },
    { origin: [9.1, 14, -38], size: [0, 2, 2], mat: 'eyes' },
  ] });
  let parent = 'root', z = -20;
  for (let k = 1; k <= SEGMENTS; k++) {
    const w = Math.max(6, Math.round(16 - k * 1)), h = Math.max(6, Math.round(14 - k * 0.8)), len = 14;
    const name = `seg${k}`;
    bones.push({ name, parent, pivot: [0, 10, z], cubes: [
      { origin: [-w / 2, 10 - h / 2, z], size: [w, h, len], mat: 'scale' },
      { origin: [-0.5, 10 + h / 2, z + 2], size: [1, 2, len - 4], mat: 'crest' },
    ] });
    parent = name;
    z += len;
  }
  return { bones };
})();

/** The serpent swims in great sideways waves. */
function serpentAnims() {
  const wave = (len, amp) => {
    const out = {};
    for (let k = 1; k <= SEGMENTS; k++) {
      const keys = {};
      for (let i = 0; i <= 8; i++) {
        const p = i / 8;
        keys[(p * len).toFixed(2)] = [Math.round(3 * Math.sin((p - k * 0.1) * Math.PI * 2) * 100) / 100, Math.round(amp * Math.sin((p - k * 0.12) * Math.PI * 2) * 100) / 100, 0];
      }
      out[`seg${k}`] = { rotation: keys };
    }
    return out;
  };
  return {
    idle: { loop: true, animation_length: 4, bones: wave(4, 6) },
    walk: { loop: true, animation_length: 2, bones: wave(2, 12) },
    attack: { animation_length: 0.8, bones: { head: { rotation: { '0.0': [0, 0, 0], '0.3': [-25, 0, 0], '0.5': [15, 0, 0], '0.8': [0, 0, 0] } } } },
  };
}

const GREEN = '#2e6a4a';
export const jormungandr = {
  id: 'jormungandr',
  name: 'Jörmungandr',
  kind: 'hostile',
  boss: true,
  water: true,
  size: [2.5, 1.5],
  health: 400,
  speed: 0.9,
  attack: 18,
  knockbackResistance: 1,
  followRange: 40,
  xp: 150,
  weapon: { type: 'melee' },
  traits: { noFall: true, undead: false },
  spawn: [{ biomes: ['deep_ocean'], placement: 'water', weight: 1, group: [1, 1] }],
  loot: [
    { item: 'vikings:serpent_scale', min: 4, max: 8 },
    { item: 'heart_of_the_sea', min: 1, max: 1 },
    { item: 'prismarine_shard', min: 4, max: 10 },
  ],
  sounds: { ambient: 'mob.guardian.ambient', hurt: 'mob.guardian.hit', death: 'mob.elderguardian.death', step: 'mob.guardian.flop', pitch: [0.3, 0.4], interval: 10 },
  egg: [GREEN, '#ffe040'],
  model: serpentModel,
  materials: {
    scale: { base: GREEN, layers: [mottle(0.1), region(shade(hex(GREEN), 0.75), ({ i, j }) => (i + 2 * j) % 4 === 0), underside('#a8c070', { y: 6 })] },
    jaw: { base: '#a8c070', layers: [mottle(0.08), region('#5a1a1a', ({ face }) => face === 'top')] },
    fang: '#f0ece0',
    horn: { base: '#d8ccb0', layers: [mottle(0.1)] },
    crest: { base: '#1a4a3a', layers: [mottle(0.1)] },
    eyes: { base: '#ffe040', glow: true, shading: 0 },
  },
  anims: serpentAnims(),
};

export const MONSTERS = [frostGiant, fireGiant, fenrir, jormungandr];
