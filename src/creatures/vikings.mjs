// The Norsemen: Warriors and Shieldmaidens you can hire with hacksilver, the Jarl of
// the ring fortress, the Raiders who come ashore from their longships, the Berserker
// in his bear pelt, and the Draugr who walk out of the burial mounds at night.
// Built with humanoid() (src/lib/giant.mjs), facing -z.
import { beingAnims } from '../lib/anim.mjs';
import { addCubes, carryShield, hold, humanoid } from '../lib/giant.mjs';
import { bone } from '../lib/parts.mjs';
import { mottle, region } from '../lib/texture.mjs';
import { bearPelt, boar, FUR_MATERIALS, HELM_MATERIALS, JARL_MATERIALS, spectacleHelm } from '../helmets.mjs';
import { shieldMaterials } from '../shields.mjs';

export const SKIN = ['#e8c0a0', '#d8a882', '#c89a72'];
const HAIR = { blond: '#d8b060', red: '#a8501e', brown: '#5a3a20', grey: '#a8a49c', black: '#2a2018' };
const STEEL = { base: '#c8ccd2', layers: [mottle(0.06)] };
const HAFT = { base: '#7a5230', layers: [mottle(0.1)] };
const GOLD = { base: '#e8b830', layers: [mottle(0.1, { scale: 2 })] };

const LEGS = bone('leg_l', 'leg_r', 'shin_l', 'shin_r');
const SHINS = bone('shin_l', 'shin_r');
const ARMS = bone('arm_l', 'arm_r', 'forearm_l', 'forearm_r');

/** A belt round the waist, `y` pixels up. */
const belt = (color, y, h = 1) => region(color, ({ p, face }) => face !== 'top' && face !== 'bottom' && p[1] >= y && p[1] < y + h);
/** Leg wraps (winingas): stripes round the shins. */
const wraps = (color) => region(color, ({ cube, p, face }) => SHINS({ cube }) && face !== 'top' && Math.round(p[1] * 2) % 3 === 0);

/** Eyes on an 8-wide face; `glow` for the draugr's cold blue eyes. */
const vikingFace = ({ eye = '#3a6aa8', skin = SKIN[0], brows = HAIR.brown, white = '#f0ece0', mouth = '#9a5a48' } = {}) => [
  { face: 'front', x: 1, y: 3, w: 2, h: 1, color: white },
  { face: 'front', x: 2, y: 3, color: eye },
  { face: 'front', x: 5, y: 3, w: 2, h: 1, color: white },
  { face: 'front', x: 5, y: 3, color: eye },
  { face: 'front', x: 1, y: 2, w: 2, h: 1, color: brows },
  { face: 'front', x: 5, y: 2, w: 2, h: 1, color: brows },
  { face: 'front', x: 3, y: 6, w: 2, h: 1, color: mouth },
  { face: 'front', x: 0, y: 7, w: 8, h: 1, color: skin },
];

/** A beard (and moustache) on the lower face; `braids` hang from the chin. */
const beard = ({ headBottom, headFront }, { long = 3, braids = false } = {}) => [
  { origin: [-3.5, headBottom - long + 2, headFront - 1], size: [7, long + 1, 1], mat: 'hair' },
  { origin: [-2.5, headBottom + 3, headFront - 1], size: [5, 1, 1], mat: 'hair' },
  ...(braids ? [
    { origin: [-2, headBottom - long - 2, headFront - 1], size: [1, 4, 1], mat: 'hair' },
    { origin: [1, headBottom - long - 2, headFront - 1], size: [1, 4, 1], mat: 'hair' },
  ] : []),
];

/** Hair at the back and sides of the head; `long` for a plait down the back. */
const hair = ({ headBottom }, { long = 0, helmet = false } = {}) => [
  // Under a helmet the mail covers the head; only a plait shows.
  ...(helmet ? [] : [
    { origin: [-4.5, headBottom + 1, 3.5], size: [9, 7, 1], mat: 'hair' },
    { origin: [-4.5, headBottom + 3, -2.5], size: [1, 5, 6], mat: 'hair' },
    { origin: [3.5, headBottom + 3, -2.5], size: [1, 5, 6], mat: 'hair' },
  ]),
  ...(long ? [{ origin: [-1, headBottom - long + 1, helmet ? 4.5 : 4], size: [2, long, 1], mat: 'hair' }] : []),
];

const vikingSounds = { ambient: 'mob.vindicator.idle', hurt: 'mob.vindicator.hurt', death: 'mob.vindicator.death', step: 'step.cloth', pitch: [0.8, 0.95], interval: 16 };

/** A tunic over trousers, with leg wraps, a belt and boots. */
const clothes = (tunic, trousers, { wrap = '#d8d0b8', beltColor = '#3a2416', sleeves = true } = {}) => ({
  body: { base: tunic, layers: [mottle(0.06), belt(beltColor, 13, 1), region('#e8b830', ({ p, face }) => face === 'front' && Math.abs(p[0]) < 0.6 && p[1] > 13 && p[1] < 14)] },
  limb: { base: tunic, layers: [mottle(0.06), region(trousers, LEGS), wraps(wrap), ...(sleeves ? [] : [region(SKIN[1], ({ cube }) => ARMS({ cube }))])] },
  foot: '#3a2416',
});

// ---------------------------------------------------------------- Warrior

const war = humanoid({ headMarks: vikingFace({ brows: HAIR.red }) });
{
  addCubes(war, 'head', [...spectacleHelm(war.at.headTop), ...beard(war.at, { braids: true }), ...hair(war.at, { long: 5, helmet: true })]);
  hold(war, 'axe', { length: 11 });
}
const warShield = carryShield(war);

export const warrior = {
  id: 'viking_warrior',
  name: 'Viking Warrior',
  kind: 'companion',
  size: [0.6, 1.95],
  health: 30,
  speed: 0.27,
  attack: 6,
  followRange: 20,
  xp: 8,
  weapon: { type: 'melee' },
  shield: 'red_white',
  hunts: ['monster'],
  tame: { items: ['vikings:hacksilver'], chance: 0.34 },
  traits: {},
  spawn: [{ biomes: ['taiga', 'snowy'], placement: 'day', weight: 3, group: [1, 3] }],
  loot: [
    { item: 'vikings:hacksilver', min: 0, max: 2 },
    { item: 'vikings:bearded_axe', min: 1, max: 1, chance: 0.06 },
    { item: 'vikings:viking_helmet', min: 1, max: 1, chance: 0.08 },
    { item: 'vikings:red_white_shield', min: 1, max: 1, chance: 0.06 },
  ],
  sounds: vikingSounds,
  egg: ['#2e5a8a', '#b8262a'],
  model: war,
  materials: {
    head: { base: SKIN[0], layers: [mottle(0.05)] },
    hair: { base: HAIR.red, layers: [mottle(0.15)] },
    ...HELM_MATERIALS,
    ...clothes('#2e5a8a', '#6a5a44'),
    hand: SKIN[0],
    haft: HAFT,
    blade: STEEL,
    ...shieldMaterials('red_white', warShield),
  },
  anims: beingAnims(war, { swing: 26, hold: true, slash: true, shield: true }),
};

// ---------------------------------------------------------------- Shieldmaiden

const maid = humanoid({ headMarks: vikingFace({ eye: '#3a7a5a', brows: HAIR.blond, skin: SKIN[0] }) });
{
  addCubes(maid, 'head', [
    ...hair(maid.at, { long: 12 }),
    // Hair over the brow and a band round it.
    { origin: [-4.5, maid.at.headTop - 2, -4.5], size: [9, 2, 9], mat: 'hair' },
    { origin: [-4.5, maid.at.headTop - 3, -4.5], size: [9, 1, 1], mat: 'band' },
  ]);
  hold(maid, 'spear', { length: 22 });
}
const maidShield = carryShield(maid);

export const shieldmaiden = {
  id: 'shieldmaiden',
  name: 'Shieldmaiden',
  kind: 'companion',
  size: [0.6, 1.9],
  health: 26,
  speed: 0.29,
  attack: 5,
  followRange: 20,
  xp: 8,
  weapon: { type: 'melee' },
  shield: 'swirl',
  hunts: ['monster'],
  tame: { items: ['vikings:hacksilver'], chance: 0.34 },
  traits: {},
  spawn: [{ biomes: ['taiga', 'snowy'], placement: 'day', weight: 2, group: [1, 2] }],
  loot: [
    { item: 'vikings:hacksilver', min: 0, max: 2 },
    { item: 'vikings:spear', min: 1, max: 1, chance: 0.06 },
    { item: 'vikings:swirl_shield', min: 1, max: 1, chance: 0.06 },
  ],
  sounds: { ...vikingSounds, ambient: 'mob.villager.idle', hurt: 'mob.villager.hit', death: 'mob.villager.death', pitch: [1.2, 1.35] },
  egg: ['#3a6a3a', '#24508a'],
  model: maid,
  materials: {
    head: { base: SKIN[0], layers: [mottle(0.05)] },
    hair: { base: HAIR.blond, layers: [mottle(0.12)] },
    band: '#b8262a',
    ...clothes('#3a6a3a', '#5a4a36', { wrap: '#b8262a' }),
    hand: SKIN[0],
    staff: HAFT,
    tip: STEEL,
    ...shieldMaterials('swirl', maidShield),
  },
  anims: beingAnims(maid, { swing: 26, hold: true, slash: true, shield: true }),
};

// ---------------------------------------------------------------- Jarl

const jarlModel = humanoid({ headMarks: vikingFace({ eye: '#2a4a7a', brows: HAIR.grey, skin: SKIN[1] }), chestW: 9, pelvisW: 9 });
{
  const { headTop, hipY, chestTop } = jarlModel.at;
  addCubes(jarlModel, 'head', [...spectacleHelm(headTop, { crest: true }), ...boar(headTop), ...beard(jarlModel.at, { long: 5, braids: true })]);
  // A red cloak from the shoulders, pinned with a gold brooch.
  addCubes(jarlModel, 'chest', [
    { origin: [-5, hipY - 6, 2.5], size: [10, chestTop - hipY + 6, 1], mat: 'cloak' },
    { origin: [3, chestTop - 3, -2.5], size: [2, 2, 1], mat: 'gold' },
  ]);
  hold(jarlModel, 'sword', { length: 12 });
}
const jarlShield = carryShield(jarlModel, { r: 6 });

export const jarl = {
  id: 'viking_jarl',
  name: 'Jarl',
  kind: 'neutral',
  size: [0.65, 2.0],
  health: 80,
  speed: 0.27,
  attack: 9,
  knockbackResistance: 0.5,
  followRange: 24,
  xp: 40,
  weapon: { type: 'melee' },
  shield: 'raven',
  hunts: ['monster'],
  power: 'rally',
  rally: { radius: 16, seconds: 15, cooldown: 30 },
  traits: {},
  spawn: [],
  loot: [
    { item: 'vikings:hacksilver', min: 4, max: 10 },
    { item: 'vikings:jarls_helmet', min: 1, max: 1, chance: 0.5 },
    { item: 'vikings:ulfberht', min: 1, max: 1, chance: 0.25 },
    { item: 'vikings:raven_shield', min: 1, max: 1, chance: 0.3 },
    { item: 'gold_ingot', min: 1, max: 4 },
  ],
  sounds: { ...vikingSounds, pitch: [0.65, 0.75], interval: 14 },
  egg: ['#8a1418', '#e8b830'],
  model: jarlModel,
  materials: {
    head: { base: SKIN[1], layers: [mottle(0.05)] },
    hair: { base: HAIR.grey, layers: [mottle(0.12)] },
    ...JARL_MATERIALS,
    cloak: { base: '#8a1418', layers: [mottle(0.08), region('#e8b830', ({ p }) => p[1] < 8)] },
    gold: GOLD,
    ...clothes('#2a3a6a', '#3a3a3a', { wrap: '#e8b830' }),
    limb: { base: '#2a3a6a', layers: [mottle(0.06), region('#3a3a3a', LEGS), wraps('#e8b830'), region('#e8b830', ({ cube, p }) => ARMS({ cube }) && p[1] > 10 && p[1] < 11.5)] },
    hand: SKIN[1],
    hilt: GOLD,
    blade: STEEL,
    ...shieldMaterials('raven', jarlShield),
  },
  anims: beingAnims(jarlModel, { swing: 24, hold: true, slash: true, cast: true, shield: true }),
};

// ---------------------------------------------------------------- Raider

const raid = humanoid({ headMarks: vikingFace({ eye: '#5a3a20', brows: HAIR.black, skin: SKIN[2] }) });
{
  addCubes(raid, 'head', [...spectacleHelm(raid.at.headTop), ...beard(raid.at, { long: 4 })]);
  hold(raid, 'axe', { length: 12 });
}
const raidShield = carryShield(raid);

export const raider = {
  id: 'viking_raider',
  name: 'Viking Raider',
  kind: 'hostile',
  size: [0.6, 1.95],
  health: 26,
  speed: 0.28,
  attack: 6,
  followRange: 24,
  xp: 10,
  weapon: { type: 'melee' },
  shield: 'raider',
  traits: {},
  spawn: [{ biomes: ['beach'], placement: 'night', weight: 3, group: [2, 3] }],
  loot: [
    { item: 'vikings:hacksilver', min: 1, max: 3 },
    { item: 'vikings:bearded_axe', min: 1, max: 1, chance: 0.08 },
    { item: 'vikings:raider_shield', min: 1, max: 1, chance: 0.08 },
    { item: 'vikings:viking_helmet', min: 1, max: 1, chance: 0.06 },
    { item: 'vikings:mead', min: 1, max: 1, chance: 0.12 },
  ],
  sounds: { ...vikingSounds, ambient: 'mob.pillager.idle', hurt: 'mob.pillager.hurt', death: 'mob.pillager.death' },
  egg: ['#2a2420', '#8a1418'],
  model: raid,
  materials: {
    head: { base: SKIN[2], layers: [mottle(0.05)] },
    hair: { base: HAIR.black, layers: [mottle(0.15)] },
    helm: { base: '#5a5e66', layers: [mottle(0.1)] },
    trim: { base: '#2a2c30', layers: [mottle(0.06)] },
    mail: HELM_MATERIALS.mail,
    ...clothes('#4a2a22', '#2a2420', { wrap: '#6a5a44' }),
    body: { base: '#6a6e76', layers: [region('#3e4048', ({ i, j }) => (i + j) % 2 === 0), belt('#2a1a10', 13, 1)] },
    hand: SKIN[2],
    haft: HAFT,
    blade: STEEL,
    ...shieldMaterials('raider', raidShield),
  },
  anims: beingAnims(raid, { swing: 28, hold: true, slash: true, shield: true }),
};

// ---------------------------------------------------------------- Berserker

const bers = humanoid({ headMarks: vikingFace({ eye: '#a82a1a', brows: HAIR.red, skin: SKIN[1], mouth: '#5a1a14' }), scale: 1.12 });
{
  addCubes(bers, 'head', [...bearPelt(bers.at.headTop), ...beard(bers.at, { long: 4 })]);
  hold(bers, 'axe', { length: 16 });
}

export const berserker = {
  id: 'berserker',
  name: 'Berserker',
  kind: 'hostile',
  size: [0.7, 2.1],
  health: 40,
  speed: 0.32,
  attack: 9,
  knockbackResistance: 0.3,
  followRange: 28,
  xp: 20,
  weapon: { type: 'melee' },
  power: 'rage',
  rage: { seconds: 10, cooldown: 25 },
  traits: {},
  spawn: [{ biomes: ['taiga', 'snowy'], placement: 'night', weight: 2, group: [1, 1] }],
  loot: [
    { item: 'vikings:bear_pelt', min: 1, max: 1, chance: 0.3 },
    { item: 'vikings:dane_axe', min: 1, max: 1, chance: 0.1 },
    { item: 'vikings:hacksilver', min: 0, max: 3 },
    { item: 'leather', min: 1, max: 3 },
  ],
  sounds: { ambient: 'mob.ravager.ambient', hurt: 'mob.vindicator.hurt', death: 'mob.vindicator.death', step: 'step.cloth', pitch: [0.9, 1.0], interval: 10 },
  egg: ['#4a3020', '#a82a1a'],
  model: bers,
  materials: {
    head: { base: SKIN[1], layers: [mottle(0.05), region('#2a4a8a', ({ face, i, j }) => face === 'front' && j >= 4 && j <= 5 && (i === 0 || i === 7))] },
    hair: { base: HAIR.red, layers: [mottle(0.15)] },
    ...FUR_MATERIALS,
    // Bare chest with blue war paint, fur trousers.
    body: { base: SKIN[1], layers: [mottle(0.05), region('#2a4a8a', ({ p, face }) => face === 'front' && Math.abs(Math.abs(p[0]) - 2) < 0.7 && p[1] > 16), belt('#3a2416', 13, 2)] },
    limb: { base: SKIN[1], layers: [mottle(0.05), region('#4a3020', LEGS), region('#2a4a8a', ({ cube, p }) => ARMS({ cube }) && (Math.abs(p[1] - 17.5) < 0.6 || Math.abs(p[1] - 15.5) < 0.6))] },
    hand: SKIN[1],
    foot: '#3a2416',
    haft: HAFT,
    blade: STEEL,
  },
  anims: beingAnims(bers, { swing: 32, hold: true, slash: true, rage: true }),
};

// ---------------------------------------------------------------- Draugr

const DRAUGR_SKIN = '#7a8a8a';
const draug = humanoid({
  headMarks: [
    { face: 'front', x: 1, y: 3, w: 2, h: 1, color: '#141818' },
    { face: 'front', x: 5, y: 3, w: 2, h: 1, color: '#141818' },
    { face: 'front', x: 3, y: 5, w: 2, h: 2, color: '#2a3030' },
  ],
});
{
  const { headTop, headBottom, headFront } = draug.at;
  addCubes(draug, 'head', [
    ...spectacleHelm(headTop),
    ...hair(draug.at, { long: 8, helmet: true }),
    { origin: [-3.5, headBottom - 3, headFront - 1], size: [7, 4, 1], mat: 'hair' },
    // Cold blue eyes that glow in the dark.
    { origin: [-3, headTop - 4, headFront - 0.1], size: [2, 1, 0], mat: 'eyes' },
    { origin: [1, headTop - 4, headFront - 0.1], size: [2, 1, 0], mat: 'eyes' },
  ]);
  hold(draug, 'sword', { length: 10 });
}

export const draugr = {
  id: 'draugr',
  name: 'Draugr',
  kind: 'hostile',
  size: [0.6, 1.95],
  health: 30,
  speed: 0.25,
  attack: 6,
  knockbackResistance: 0.2,
  followRange: 20,
  xp: 10,
  weapon: { type: 'melee' },
  power: 'chill',
  chill: { seconds: 4 },
  traits: { undead: true },
  spawn: [{ biomes: ['taiga', 'snowy'], placement: 'night', weight: 6, group: [1, 3] }],
  loot: [
    { item: 'rotten_flesh', min: 0, max: 2 },
    { item: 'bone', min: 0, max: 2 },
    { item: 'vikings:hacksilver', min: 0, max: 2 },
    { item: 'vikings:viking_helmet', min: 1, max: 1, chance: 0.05 },
    { item: 'gold_nugget', min: 0, max: 3 },
  ],
  sounds: { ambient: 'mob.zombie.say', hurt: 'mob.zombie.hurt', death: 'mob.zombie.death', step: 'mob.zombie.step', pitch: [0.6, 0.7], interval: 14 },
  egg: ['#7a8a8a', '#4ac8f0'],
  model: draug,
  materials: {
    head: { base: DRAUGR_SKIN, layers: [mottle(0.12)] },
    hair: { base: '#c8c4b8', layers: [mottle(0.2)] },
    eyes: { base: '#6ad8ff', glow: true, shading: 0 },
    helm: { base: '#7a5a3a', layers: [mottle(0.25, { scale: 2 }), region('#5a6a6a', ({ i, j }) => (i * 7 + j * 3) % 5 === 0)] },
    trim: { base: '#5a4028', layers: [mottle(0.2)] },
    mail: { base: '#6a5a4a', layers: [region('#3a3028', ({ i, j }) => (i + j) % 2 === 0)] },
    body: { base: '#5a5446', layers: [mottle(0.2), region('#3a3428', ({ i, j }) => (i * 5 + j * 3) % 7 === 0), belt('#2a2018', 13, 1)] },
    limb: { base: '#5a5446', layers: [mottle(0.2), region(DRAUGR_SKIN, ({ cube, p }) => ARMS({ cube }) && p[1] < 14), region('#3a3428', LEGS)] },
    hand: DRAUGR_SKIN,
    foot: '#2a2420',
    hilt: { base: '#5a4028', layers: [mottle(0.2)] },
    blade: { base: '#8a7a68', layers: [mottle(0.2)] },
  },
  anims: beingAnims(draug, { swing: 20, hold: true, slash: true }),
};
