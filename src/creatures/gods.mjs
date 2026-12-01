// The gods of Asgard who come down to Yggdrasil: Odin the All-Father with his
// spear Gungnir, Thor with his hammer Mjölnir, and Idun with her apples of youth.
// They are mighty, leave you be unless you strike them, and each takes an offering
// and gives a gift (`gift`: what they want, what they give, how often).
import { beingAnims } from '../lib/anim.mjs';
import { addCubes, hold, humanoid } from '../lib/giant.mjs';
import { bone } from '../lib/parts.mjs';
import { mottle, region } from '../lib/texture.mjs';

const LEGS = bone('leg_l', 'leg_r', 'shin_l', 'shin_r');
const ARMS = bone('arm_l', 'arm_r', 'forearm_l', 'forearm_r');
const GOLD = { base: '#e8b830', layers: [mottle(0.1, { scale: 2 })] };
const HAFT = { base: '#6a4426', layers: [mottle(0.1)] };
const belt = (color, y, h = 1) => region(color, ({ p, face }) => face !== 'top' && face !== 'bottom' && p[1] >= y && p[1] < y + h);

/** Eyes on an 8-wide face; `patch` covers the right one (Odin gave it for wisdom). */
const godFace = ({ eye, skin, brows, patch = false }) => [
  { face: 'front', x: 1, y: 3, w: 2, h: 1, color: '#f0ece0' },
  { face: 'front', x: 2, y: 3, color: eye },
  { face: 'front', x: 5, y: 3, w: 2, h: 1, color: '#f0ece0' },
  { face: 'front', x: 5, y: 3, color: eye },
  { face: 'front', x: 1, y: 2, w: 2, h: 1, color: brows },
  { face: 'front', x: 5, y: 2, w: 2, h: 1, color: brows },
  ...(patch ? [{ face: 'front', x: 1, y: 2, w: 3, h: 2, color: '#1a1410' }, { face: 'front', x: 0, y: 1, w: 8, h: 1, color: '#1a1410' }] : []),
  { face: 'front', x: 0, y: 7, w: 8, h: 1, color: skin },
];

const godSounds = { ambient: 'mob.villager.idle', hurt: 'mob.irongolem.hit', death: 'mob.irongolem.death', step: 'step.cloth', pitch: [0.55, 0.65], interval: 20 };

// ---------------------------------------------------------------- Odin

const odinModel = humanoid({ scale: 1.15, headMarks: godFace({ eye: '#3a5a8a', skin: '#d8b090', brows: '#c8c4bc', patch: true }) });
{
  const { headTop, headBottom, headFront, hipY, chestTop } = odinModel.at;
  addCubes(odinModel, 'head', [
    // The wanderer's wide-brimmed hat.
    { origin: [-7, headTop - 1, -7], size: [14, 1, 14], mat: 'hat' },
    { origin: [-4.5, headTop - 1, -4.5], size: [9, 4, 9], mat: 'hat' },
    { origin: [-3.5, headTop + 3, -3.5], size: [7, 1, 7], mat: 'hat' },
    // A long grey beard down his chest.
    { origin: [-3.5, headBottom - 6, headFront - 1], size: [7, 8, 1], mat: 'beard' },
    { origin: [-2.5, headBottom - 9, headFront - 1], size: [5, 3, 1], mat: 'beard' },
    { origin: [-4.5, headBottom + 1, 3.5], size: [9, 6, 1], mat: 'beard' },
  ]);
  // His cloak, and Huginn and Muninn on his shoulders.
  addCubes(odinModel, 'chest', [
    { origin: [-5.5, hipY - 10, 2.5], size: [11, chestTop - hipY + 10, 1], mat: 'cloak' },
    { origin: [4, chestTop, -1.5], size: [2, 3, 4], mat: 'raven' },
    { origin: [4.5, chestTop + 2, -2.5], size: [1, 1, 1], mat: 'beak' },
    { origin: [-6, chestTop, -1.5], size: [2, 3, 4], mat: 'raven' },
    { origin: [-5.5, chestTop + 2, -2.5], size: [1, 1, 1], mat: 'beak' },
  ]);
  hold(odinModel, 'spear', { length: 30 });
}

export const odin = {
  id: 'odin',
  name: 'Odin',
  kind: 'neutral',
  god: true,
  size: [0.7, 2.25],
  health: 300,
  speed: 0.24,
  attack: 14,
  knockbackResistance: 1,
  followRange: 24,
  xp: 0,
  weapon: { type: 'melee' },
  hunts: ['jotunn'],
  gift: { wants: 'vikings:mead', cooldown: 300, gives: [{ item: 'vikings:gungnir', weight: 1 }, { item: 'experience_bottle', min: 4, max: 8, weight: 5 }, { item: 'vikings:raven_banner', weight: 1 }] },
  traits: { noFall: true },
  spawn: [],
  loot: [],
  sounds: { ...godSounds, ambient: 'mob.evocation_illager.ambient' },
  egg: ['#4a5a7a', '#c8c4bc'],
  model: odinModel,
  materials: {
    head: { base: '#d8b090', layers: [mottle(0.05)] },
    hat: { base: '#3a4258', layers: [mottle(0.08)] },
    beard: { base: '#d0ccc4', layers: [mottle(0.12)] },
    cloak: { base: '#3a4a6a', layers: [mottle(0.08), region('#2a3450', ({ p }) => p[1] < 6)] },
    raven: { base: '#18181e', layers: [mottle(0.1)] },
    beak: '#2a2a30',
    body: { base: '#5a6478', layers: [mottle(0.06), belt('#3a2416', 15, 1), region('#e8b830', ({ p, face }) => face === 'front' && Math.abs(p[0]) < 0.6 && p[1] >= 15 && p[1] < 16)] },
    limb: { base: '#5a6478', layers: [mottle(0.06), region('#4a4038', LEGS)] },
    hand: '#d8b090',
    foot: '#3a2416',
    staff: { base: '#8a6440', layers: [mottle(0.1), region('#e8b830', ({ p }) => Math.round(p[2]) % 6 === 0)] },
    tip: GOLD,
  },
  anims: beingAnims(odinModel, { swing: 18, hold: true, slash: true, cast: true }),
};

// ---------------------------------------------------------------- Thor

const thorModel = humanoid({ scale: 1.25, chestW: 11, pelvisW: 10, headMarks: godFace({ eye: '#3a7ab8', skin: '#e0b08a', brows: '#b8441a' }) });
{
  const { headTop, headBottom, headFront, hipY, chestTop } = thorModel.at;
  addCubes(thorModel, 'head', [
    // Red hair and a braided red beard.
    { origin: [-4.5, headTop - 2, -4.5], size: [9, 3, 9], mat: 'beard' },
    { origin: [-4.5, headBottom, 3.5], size: [9, 7, 1], mat: 'beard' },
    { origin: [-3.5, headBottom - 4, headFront - 1], size: [7, 6, 1], mat: 'beard' },
    { origin: [-2.5, headBottom - 8, headFront - 1], size: [2, 4, 1], mat: 'beard' },
    { origin: [0.5, headBottom - 8, headFront - 1], size: [2, 4, 1], mat: 'beard' },
  ]);
  // Megingjörð, his belt of strength, and a short red cape.
  addCubes(thorModel, 'body', [{ origin: [-5.5, hipY + 1, -2.5], size: [11, 2, 5], mat: 'gold' }]);
  addCubes(thorModel, 'chest', [{ origin: [-6, hipY - 4, 2.5], size: [12, chestTop - hipY + 4, 1], mat: 'cape' }]);
  hold(thorModel, 'hammer', { length: 7 });
}

export const thor = {
  id: 'thor',
  name: 'Thor',
  kind: 'neutral',
  god: true,
  size: [0.85, 2.4],
  health: 400,
  speed: 0.28,
  attack: 18,
  knockbackResistance: 1,
  followRange: 28,
  xp: 0,
  weapon: { type: 'melee' },
  hunts: ['jotunn', 'monster'],
  power: 'thunder',
  thunder: { cooldown: 8 },
  gift: { wants: 'cooked_mutton', cooldown: 300, gives: [{ item: 'vikings:mjolnir', weight: 1 }, { item: 'vikings:goat_chariot', weight: 1 }, { item: 'vikings:mead', min: 2, max: 4, weight: 4 }] },
  traits: { noFall: true },
  spawn: [],
  loot: [],
  sounds: { ...godSounds, ambient: 'mob.ravager.ambient', pitch: [0.75, 0.85] },
  egg: ['#b8441a', '#8a8e96'],
  model: thorModel,
  materials: {
    head: { base: '#e0b08a', layers: [mottle(0.05)] },
    beard: { base: '#b8441a', layers: [mottle(0.14)] },
    gold: GOLD,
    cape: { base: '#9a1a1a', layers: [mottle(0.08)] },
    body: { base: '#7a7e86', layers: [region('#5a5e66', ({ i, j }) => (i + j) % 2 === 0)] },
    // Járngreipr, his iron gloves.
    limb: { base: '#e0b08a', layers: [mottle(0.05), region('#4a3a2a', LEGS), region('#7a7e86', ({ cube, p }) => ARMS({ cube }) && p[1] > 20)] },
    hand: '#5a5e66',
    foot: '#3a2416',
    haft: HAFT,
    blade: { base: '#9aa0aa', layers: [mottle(0.06), region('#c8962a', ({ face }) => face === 'left' || face === 'right')] },
  },
  anims: beingAnims(thorModel, { swing: 22, hold: true, slash: true, cast: true }),
};

// ---------------------------------------------------------------- Idun

const idunModel = humanoid({ scale: 1.05, headMarks: godFace({ eye: '#3a8a4a', skin: '#f0c8a8', brows: '#d8a840' }) });
{
  const { headTop, headBottom, hipY } = idunModel.at;
  addCubes(idunModel, 'head', [
    // Long golden hair with a wreath of apple blossom.
    { origin: [-4.5, headTop - 2, -4.5], size: [9, 2, 9], mat: 'hair' },
    { origin: [-4.5, headBottom - 6, 3.5], size: [9, 14, 1], mat: 'hair' },
    { origin: [-4.5, headBottom - 2, -2.5], size: [1, 8, 6], mat: 'hair' },
    { origin: [3.5, headBottom - 2, -2.5], size: [1, 8, 6], mat: 'hair' },
    { origin: [-5, headTop - 1, -5], size: [10, 1, 10], mat: 'wreath' },
  ]);
  // A long green dress over the legs.
  addCubes(idunModel, 'body', [{ origin: [-4.5, 1, -2.5], size: [9, hipY + 1, 5], mat: 'dress' }]);
  // A basket of golden apples in her left hand.
  addCubes(idunModel, 'forearm_l', [
    { origin: [3.5, 5, -3], size: [4, 3, 5], mat: 'basket' },
    { origin: [4, 8, -2.5], size: [1, 1, 1], mat: 'apple' },
    { origin: [5.5, 8, -1], size: [1, 1, 1], mat: 'apple' },
    { origin: [4.5, 8, 0.5], size: [1, 1, 1], mat: 'apple' },
  ]);
}

export const idun = {
  id: 'idun',
  name: 'Idun',
  kind: 'neutral',
  god: true,
  size: [0.65, 2.05],
  health: 200,
  speed: 0.25,
  attack: 0,
  knockbackResistance: 1,
  followRange: 16,
  xp: 0,
  gift: { wants: 'bone_meal', cooldown: 120, gives: [{ item: 'vikings:iduns_apple', min: 1, max: 2, weight: 8 }, { item: 'vikings:yggdrasil_seed', weight: 1 }, { item: 'golden_apple', weight: 2 }] },
  traits: { noFall: true },
  spawn: [],
  loot: [],
  sounds: { ...godSounds, ambient: 'mob.villager.idle', hurt: 'mob.villager.hit', death: 'mob.villager.death', pitch: [1.1, 1.2] },
  egg: ['#3a8a4a', '#e8c040'],
  model: idunModel,
  materials: {
    head: { base: '#f0c8a8', layers: [mottle(0.05)] },
    hair: { base: '#e0b848', layers: [mottle(0.1)] },
    wreath: { base: '#f4e8f0', layers: [region('#5a9a4a', ({ i, j }) => (i + j) % 3 === 0)] },
    dress: { base: '#3a8a4a', layers: [mottle(0.06), region('#e8b830', ({ p }) => p[1] < 2.5)] },
    body: { base: '#3a8a4a', layers: [mottle(0.06), belt('#e8b830', 13, 1)] },
    limb: { base: '#f0c8a8', layers: [mottle(0.05), region('#3a8a4a', ({ cube, p }) => ARMS({ cube }) && p[1] > 15)] },
    hand: '#f0c8a8',
    foot: '#6a4426',
    basket: { base: '#a8804a', layers: [region('#7a5a30', ({ i, j }) => (i + j) % 2 === 0)] },
    apple: { base: '#f0c830', glow: true },
  },
  anims: beingAnims(idunModel, { swing: 16 }),
};

export const GODS = [odin, thor, idun];
