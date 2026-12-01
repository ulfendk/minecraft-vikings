// The Vikings' gear: axes, the seax, the spear and the Ulfberht sword, the round
// shields, the helmets, the ships and banners, mead, hacksilver and the Longhouse Kit.
// Icons are 16x16 pixel art drawn in code.
//
// Each item has a `kind` that both editions understand:
//   basic, sword, hammer (a sword that calls lightning), shield, ship, flag, hat, drink,
//   apple (Idun's), chariot, kit (the longhouse) and tree (the Yggdrasil Seed).
import { PNG } from 'pngjs';

import { NS } from './lib/constants.mjs';
import { hex, mix, pixelIcon, shade } from './lib/texture.mjs';
import { FLAG_DESIGNS, FLAGS, SHIPS } from './vessels.mjs';
import { HELMETS } from './helmets.mjs';
import { BLOCKING, SHIELD_NAMES, SHIELDS, shieldPicture } from './shields.mjs';
import { WALL_SHIELDS } from './blocks.mjs';

// ---------------------------------------------------------------- icon helpers

function canvas(draw) {
  const png = new PNG({ width: 16, height: 16 });
  png.data.fill(0);
  const set = (x, y, c) => {
    if (x < 0 || y < 0 || x > 15 || y > 15) return;
    png.data.set(hex(c), (y * 16 + x) * 4);
  };
  draw(set);
  return PNG.sync.write(png);
}

const css = (c) => `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** A banner on a short pole, the cloth sampled from its design. */
function flagIcon(design) {
  return canvas((set) => {
    for (let y = 1; y < 16; y++) set(2, y, y === 1 ? '#e8b830' : '#6a4426');
    for (let y = 2; y < 11; y++) set(3, y, '#4a2e18');
    for (let y = 2; y < 11; y++)
      for (let x = 4; x < 16; x++) {
        const wave = Math.round(Math.sin((x - 4) / 2.2) * 0.6);
        const yy = y + wave;
        if (yy < 2 || yy > 10) continue;
        const X = ((x - 4 + 0.5) / 12) * 24, Y = ((y - 2 + 0.5) / 9) * 16;
        set(x, yy, FLAG_DESIGNS[design](Math.min(23.9, X), Math.min(15.9, Y)));
      }
  });
}

const STEEL = { W: '#e8ecf2', S: '#a8acb4', D: '#6a6e76', H: '#7a5230', h: '#5a3a20' };

const ICONS = {
  bearded_axe: [[
    '................',
    '........SSS.....',
    '.......SWWSS....',
    '.......SWWWHS...',
    '........SWWHS...',
    '.........SSHS...',
    '..........HDS...',
    '.........H..S...',
    '........H.......',
    '.......H........',
    '......H.........',
    '.....H..........',
    '....H...........',
    '...h............',
    '..h.............',
    '................',
  ], STEEL],
  dane_axe: [[
    '..........SSS...',
    '.........SWWSS..',
    '.........SWWWHS.',
    '..........SWHWS.',
    '...........HSWS.',
    '..........H..SS.',
    '.........H....S.',
    '........H.......',
    '.......H........',
    '......H.........',
    '.....H..........',
    '....H...........',
    '...H............',
    '..h.............',
    '.h..............',
    'h...............',
  ], STEEL],
  seax: [[
    '................',
    '................',
    '..............W.',
    '.............WS.',
    '............WWS.',
    '...........WWS..',
    '..........WWS...',
    '.........WWS....',
    '........WWS.....',
    '.......WWS......',
    '.....GDDS.......',
    '.....hHG........',
    '....hH..........',
    '...hH...........',
    '...h............',
    '................',
  ], { ...STEEL, G: '#c8962a' }],
  spear: [[
    '..............W.',
    '.............WSW',
    '............WWS.',
    '...........DWS..',
    '..........HD....',
    '.........H......',
    '........H.......',
    '.......H........',
    '......H.........',
    '.....H..........',
    '....H...........',
    '...H............',
    '..H.............',
    '.h..............',
    'h...............',
    '................',
  ], STEEL],
  ulfberht: [[
    '...............W',
    '..............WS',
    '.............WS.',
    '............WS..',
    '...........WS...',
    '..........WS....',
    '.........WS.....',
    '........WS......',
    '.......WS.......',
    '..G...WS........',
    '...G.GS.........',
    '....GG..........',
    '....GhG.........',
    '...hh..G........',
    '..GG............',
    '..GG............',
  ], { ...STEEL, G: '#e8b830' }],
  faering: [[
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..R..........R..',
    '..R..........R..',
    '..HR........RH..',
    'O.HHHHHHHHHHHH.O',
    '.OHBBBBBBBBBBHO.',
    '...HHHHHHHHHH...',
    '....HHHHHHHH....',
    '................',
    '................',
    '................',
  ], { R: '#4a2e18', H: '#6a4a2a', B: '#24508a', O: '#c8a070' }],
  knarr: [[
    '.......M........',
    '..YYYYYYYYYYY...',
    '..SSSSSSSSSSS...',
    '..YYYYYYYYYYY...',
    '..SSSSSSSSSSS...',
    '..YYYYYYYYYYY...',
    '..SSSSSSSSSSS...',
    '..YYYYYYYYYYY...',
    '.R.....M.....R..',
    '.R...CC.M.BB.R..',
    '.HRHHHHHHHHHRH..',
    '..HPPPPPPPPPH...',
    '...HHHHHHHHH....',
    '....HHHHHHH.....',
    '................',
    '................',
  ], { M: '#5a3a22', S: '#e8dcc0', Y: '#8a5a2a', R: '#4a2e18', H: '#6a4a2a', P: '#c88a2a', C: '#7a5230', B: '#8a6a4a' }],
  longship: [[
    '.......M........',
    '..WRWRWRWRWRW...',
    '..WRWRWRWRWRW...',
    '..WRWRWRWRWRW...',
    '..WRWRWRWRWRW...',
    '..WRWRWRWRWRW...',
    '..WRWRWRWRWRW...',
    'DD.....M......T.',
    'GD.....M......T.',
    '.D...........T..',
    '.DHaHbHaHbHaHT..',
    '..HHHHHHHHHHH...',
    '...HHHHHHHHH....',
    '................',
    '................',
    '................',
  ], { M: '#5a3a22', W: '#ece4d2', R: '#b8262a', D: '#a8161c', G: '#e8b830', T: '#5e4228', H: '#5e4228', a: '#b8262a', b: '#e0b030' }],
  viking_helmet: [[
    '................',
    '................',
    '.......TT.......',
    '.....IITTII.....',
    '....IIITTIII....',
    '...IIIITTIIII...',
    '...IIIITTIIII...',
    '...TTTTTTTTTT...',
    '...M.TTTTTT.M...',
    '...M.T.TT.T.M...',
    '...M.TTTTTT.M...',
    '...MM..TT..MM...',
    '....M..TT..M....',
    '................',
    '................',
    '................',
  ], { I: '#9a9ea6', T: '#5a5e66', M: '#6a6e76' }],
  jarls_helmet: [[
    '................',
    '......GGGG......',
    '.......GG.......',
    '.....IIGGII.....',
    '....IIIGGIII....',
    '...IIIIGGIIII...',
    '...IIIIGGIIII...',
    '...GGGGGGGGGG...',
    '...M.GGGGGG.M...',
    '...M.G.GG.G.M...',
    '...M.GGGGGG.M...',
    '...MM..GG..MM...',
    '....M..GG..M....',
    '................',
    '................',
    '................',
  ], { I: '#b0b4bc', G: '#e0b030', M: '#6a6e76' }],
  bear_pelt: [[
    '................',
    '..FF........FF..',
    '..FFFFFFFFFFFF..',
    '..FFFFFFFFFFFF..',
    '..FFKFFFFFFKFF..',
    '..FFFFFFFFFFFF..',
    '...FFFFLLFFFF...',
    '....FFLKKLFF....',
    '.....FLLLLF.....',
    '..FFFFFFFFFFFF..',
    '.FFFFFFFFFFFFFF.',
    '.FFFFFFFFFFFFFF.',
    '.FF.FFFFFFFF.FF.',
    '....FFFFFFFF....',
    '.....FFFFFF.....',
    '................',
  ], { F: '#4a3020', K: '#141010', L: '#6a4a30' }],
  mead: [[
    '................',
    '................',
    '..WWWWW.........',
    '..WHHHW.........',
    '...WHHHW........',
    '...WHHHW........',
    '....WHHHW.......',
    '....WHHHW.......',
    '.....WGGWW......',
    '.....WWWWWW.....',
    '......WWWWWW....',
    '........WWWWW...',
    '..........WWW...',
    '...........WG...',
    '............G...',
    '................',
  ], { W: '#e8dcc0', H: '#e0a030', G: '#c8962a' }],
  hacksilver: [[
    '................',
    '................',
    '...SS...........',
    '..SWSS....SSS...',
    '..SSSD...SWSSD..',
    '...SDD...SSSSD..',
    '..........DDD...',
    '......SSS.......',
    '.....SWSSS......',
    '.....SSSSD..SS..',
    '......DDD..SWSD.',
    '...SSSS....SSDD.',
    '..SWSSSD....D...',
    '..SSSSDD........',
    '...DDDD.........',
    '................',
  ], { S: '#c8ccd4', W: '#f4f6fa', D: '#8a8e96' }],
  mjolnir: [[
    '................',
    '..SSSSS.........',
    '.SWWWWSS........',
    '.SWSSSSSD.......',
    '.SSSSSSSD.......',
    '..DSSSSDD.......',
    '....DDHD........',
    '.......H........',
    '........H.......',
    '.........H......',
    '..........H.....',
    '...........H....',
    '............L...',
    '.............LL.',
    '.............LL.',
    '................',
  ], { ...STEEL, L: '#c8962a' }],
  gungnir: [[
    '...............G',
    '..............WG',
    '.............WS.',
    '............GS..',
    '...........GG...',
    '..........H.....',
    '.........H......',
    '........H.......',
    '.......G........',
    '......H.........',
    '.....H..........',
    '....H...........',
    '...G............',
    '..H.............',
    '.H..............',
    'H...............',
  ], { ...STEEL, G: '#e8b830', H: '#8a6440' }],
  iduns_apple: [[
    '................',
    '.......LB.......',
    '......LLB.......',
    '........B.......',
    '....GGGGGGGG....',
    '...GHHGGGGGGG...',
    '..GHHGGGGGGGGD..',
    '..GHGGGGGGGGGD..',
    '..GGGGGGGGGGGD..',
    '..GGGGGGGGGGDD..',
    '..GGGGGGGGGDDD..',
    '...GGGGGGGDDD...',
    '....GGGGDDDD....',
    '.....GG..DD.....',
    '................',
    '................',
  ], { G: '#f0c830', H: '#fff4b0', D: '#c8962a', L: '#4a9a3a', B: '#6a4426' }],
  gleipnir: [[
    '................',
    '.....WWWW.......',
    '...WW....WW.....',
    '..W........W....',
    '..W.........W...',
    '...W........W...',
    '....WW......W...',
    '......WWWWWW....',
    '...........W....',
    '..........W.....',
    '.........W......',
    '........W.......',
    '.......WWW......',
    '......W...W.....',
    '................',
    '................',
  ], { W: '#e8f0ff' }],
  giants_tooth: [[
    '................',
    '................',
    '.....WWWWWW.....',
    '....WWWWWWWW....',
    '....WWWWWWWWD...',
    '....WWWWWWWWD...',
    '.....WWWWWWD....',
    '.....WWWWWWD....',
    '.....WWW.WWD....',
    '.....WWW.WWD....',
    '......WW..WD....',
    '......WW..W.....',
    '......W...W.....',
    '................',
    '................',
    '................',
  ], { W: '#e8e0cc', D: '#a8a08c' }],
  serpent_scale: [[
    '................',
    '................',
    '......GGGG......',
    '....GGLLLLGG....',
    '...GLLLLLLLLG...',
    '..GLLLGGGGLLLG..',
    '..GLLGGGGGGLLG..',
    '..GLGGGGGGGGLG..',
    '..GGGGGGGGGGGG..',
    '...GGGGGGGGGG...',
    '....GGGGGGGG....',
    '.....GGGGGG.....',
    '......GGGG......',
    '.......GG.......',
    '................',
    '................',
  ], { G: '#2e6a4a', L: '#5aa070' }],
  goat_chariot: [[
    '................',
    '................',
    '..H.H...........',
    '.HHHHH..........',
    '.WWWW.R.........',
    '.WWWWWR.PPPPP...',
    '.W.W.W.RPPPPP...',
    '.W.W.W..PPPPP...',
    '........BBBBBB..',
    '.......B.....B..',
    '......B..B....B.',
    '......B.BBB...B.',
    '......B..B....B.',
    '.......B.....B..',
    '........BBBBB...',
    '................',
  ], { H: '#4a3a2a', W: '#8a7a68', R: '#c8902a', P: '#9a1a1a', B: '#c8902a' }],
  yggdrasil_seed: [[
    '................',
    '......LL........',
    '.....LLLL.......',
    '......LL........',
    '.......B........',
    '......SSSS......',
    '.....SSSSSS.....',
    '....SSGSSSSS....',
    '....SGSSSSSS....',
    '....SSSSSSSS....',
    '....SSSSSSSD....',
    '.....SSSSSDD....',
    '......SSDDD.....',
    '.......DD.......',
    '................',
    '................',
  ], { L: '#4a9a3a', B: '#6a4426', S: '#8a6a3a', G: '#e8c040', D: '#5a4428' }],
  longhouse_kit: [[
    '................',
    '.......TT.......',
    '......TTTT......',
    '.....TTTTTT.....',
    '....TTTTTTTT....',
    '...TTTTTTTTTT...',
    '..TTTTTTTTTTTT..',
    '.TTTTTTTTTTTTTT.',
    '..WWWWWWWWWWWW..',
    '..WLWWWDDWWWLW..',
    '..WWWWWDDWWWWW..',
    '..WWWWWDDWWWWW..',
    '..LLLLLLLLLLLL..',
    '................',
    '.SSSSSSSSSSSSSS.',
    '................',
  ], { T: '#c8a858', W: '#7a5a3a', L: '#4a3020', D: '#2a1a10', S: '#e8dcc0' }],
};

// ---------------------------------------------------------------- the items

/** Weapon numbers: damage (fist included), attack speed, durability, tier. */
export const SWORDS = {
  bearded_axe: { damage: 8, speed: -2.9, durability: 400, tier: 'iron', repair: 'iron_ingot', enchant: 14 },
  dane_axe: { damage: 11, speed: -3.3, durability: 600, tier: 'iron', repair: 'iron_ingot', enchant: 14 },
  seax: { damage: 5, speed: -1.6, durability: 300, tier: 'iron', repair: 'iron_ingot', enchant: 14 },
  spear: { damage: 7, speed: -2.6, durability: 350, tier: 'iron', repair: 'iron_ingot', enchant: 14 },
  ulfberht: { damage: 9, speed: -2.3, durability: 1800, tier: 'diamond', repair: 'iron_ingot', enchant: 22 },
  gungnir: { damage: 12, speed: -2.4, durability: 3000, tier: 'diamond', repair: 'gold_ingot', enchant: 25 },
  mjolnir: { damage: 14, speed: -3.0, durability: 3000, tier: 'diamond', repair: 'iron_block', enchant: 25 },
};

/** Mjölnir: use it and lightning strikes where you look, up to `range` blocks off. */
export const THUNDER = { range: 48, cooldown: 2 };

/** Mead: what drinking it does (both editions). */
export const MEAD = { effects: [{ id: 'regeneration', seconds: 8, amplifier: 0 }, { id: 'strength', seconds: 45, amplifier: 0 }, { id: 'nausea', seconds: 5, amplifier: 0 }], hunger: 2 };

/** Idun's Apple of youth: what eating it does (both editions); it also takes away every bad effect. */
export const APPLE = { effects: [{ id: 'regeneration', seconds: 15, amplifier: 1 }, { id: 'absorption', seconds: 120, amplifier: 2 }, { id: 'health_boost', seconds: 300, amplifier: 1 }, { id: 'speed', seconds: 60, amplifier: 0 }], hunger: 6 };

const NAMES = {
  bearded_axe: 'Bearded Axe', dane_axe: 'Dane Axe', seax: 'Seax', spear: 'Spear', ulfberht: 'Ulfberht Sword',
  mead: 'Mead', hacksilver: 'Hacksilver', longhouse_kit: 'Longhouse Kit',
  gungnir: 'Gungnir', mjolnir: 'Mjölnir', iduns_apple: "Idun's Apple", gleipnir: 'Gleipnir', giants_tooth: "Giant's Tooth",
  serpent_scale: 'Serpent Scale', goat_chariot: "Thor's Goat Chariot", yggdrasil_seed: 'Yggdrasil Seed',
};

export const items = [
  ...Object.entries(SWORDS).map(([id, s]) => ({ id, kind: id === 'mjolnir' ? 'hammer' : 'sword', name: NAMES[id], category: 'equipment', stack: 1, sword: s, ...(id === 'mjolnir' ? { thunder: THUNDER } : {}), icon: pixelIcon(...ICONS[id]) })),
  ...SHIELDS.map((s) => ({ id: s.id, kind: 'shield', design: s.design, name: SHIELD_NAMES[s.design][0], category: 'equipment', stack: 1, icon: shieldPicture(s.design) })),
  ...Object.entries(HELMETS).map(([id, h]) => ({ id, kind: 'hat', name: h.name, category: 'equipment', stack: 1, hat: { armor: h.armor }, icon: pixelIcon(...ICONS[id]) })),
  ...SHIPS.map((s) => ({ id: s.id, kind: 'ship', name: s.name, category: 'equipment', stack: 1, icon: pixelIcon(...ICONS[s.id]) })),
  ...FLAGS.map((f) => ({ id: f.id, kind: 'flag', name: f.name, category: 'items', stack: 16, icon: flagIcon(f.design) })),
  { id: 'mead', kind: 'drink', name: NAMES.mead, category: 'items', stack: 16, icon: pixelIcon(...ICONS.mead) },
  { id: 'hacksilver', kind: 'basic', name: NAMES.hacksilver, category: 'items', icon: pixelIcon(...ICONS.hacksilver) },
  { id: 'longhouse_kit', kind: 'kit', name: NAMES.longhouse_kit, category: 'items', stack: 16, icon: pixelIcon(...ICONS.longhouse_kit) },
  { id: 'iduns_apple', kind: 'apple', name: NAMES.iduns_apple, category: 'items', stack: 16, icon: pixelIcon(...ICONS.iduns_apple) },
  { id: 'gleipnir', kind: 'basic', name: NAMES.gleipnir, category: 'items', stack: 1, icon: pixelIcon(...ICONS.gleipnir) },
  { id: 'giants_tooth', kind: 'basic', name: NAMES.giants_tooth, category: 'items', icon: pixelIcon(...ICONS.giants_tooth) },
  { id: 'serpent_scale', kind: 'basic', name: NAMES.serpent_scale, category: 'items', icon: pixelIcon(...ICONS.serpent_scale) },
  { id: 'goat_chariot', kind: 'chariot', name: NAMES.goat_chariot, category: 'equipment', stack: 1, icon: pixelIcon(...ICONS.goat_chariot) },
  { id: 'yggdrasil_seed', kind: 'tree', name: NAMES.yggdrasil_seed, category: 'items', stack: 16, icon: pixelIcon(...ICONS.yggdrasil_seed) },
];

export const itemById = Object.fromEntries(items.map((i) => [i.id, i]));

// ---------------------------------------------------------------- recipes

const ref = (name) => (name.includes(':') ? name : `minecraft:${name}`);
const own = (id) => `${NS}:${id}`;

const shaped = (id, pattern, key, { result = own(id), count = 1, name = id } = {}) => ({
  'minecraft:recipe_shaped': {
    description: { identifier: `${NS}:${name}` },
    tags: ['crafting_table'],
    pattern,
    key: Object.fromEntries(Object.entries(key).map(([k, v]) => [k, { item: ref(v) }])),
    result: { item: result, count },
  },
});

const shapeless = (id, ingredients, { result = own(id), count = 1, name = id } = {}) => ({
  'minecraft:recipe_shapeless': {
    description: { identifier: `${NS}:${name}` },
    tags: ['crafting_table'],
    ingredients: ingredients.map((i) => ({ item: ref(i) })),
    result: { item: result, count },
  },
});

/** The dyes that paint a plain round shield into each design. */
const SHIELD_DYES = { red_white: ['red_dye', 'white_dye'], swirl: ['blue_dye', 'white_dye'], raven: ['yellow_dye', 'black_dye'], green_cross: ['green_dye', 'yellow_dye'], raider: ['black_dye', 'red_dye'], serpent: [`${NS}:serpent_scale`, `${NS}:serpent_scale`] };
const FLAG_WOOL = { raven_banner: ['white_wool', 'feather'], dragon_banner: ['red_wool', 'gold_ingot'], sun_banner: ['blue_wool', 'gold_nugget'] };

export const recipes = [
  shaped('bearded_axe', ['II', 'IS', 'NS'], { I: 'iron_ingot', S: 'stick', N: 'iron_nugget' }),
  shapeless('dane_axe', [own('bearded_axe'), 'iron_ingot', 'stick', 'stick']),
  shaped('seax', [' I', 'L '], { I: 'iron_ingot', L: 'leather' }),
  shaped('spear', ['  I', ' S ', 'L  '], { I: 'iron_ingot', S: 'stick', L: 'leather' }),
  shaped('ulfberht', [' D ', ' I ', 'GSG'], { D: 'diamond', I: 'iron_block', G: 'gold_ingot', S: 'stick' }),
  shaped('round_shield', ['PLP', 'PIP', ' P '], { P: 'oak_planks', I: 'iron_ingot', L: 'leather' }),
  ...SHIELDS.filter((s) => s.design !== 'plain').map((s) => shapeless(s.id, [own('round_shield'), ...SHIELD_DYES[s.design]])),
  shaped('viking_helmet', ['III', 'I I', 'N N'], { I: 'iron_ingot', N: 'iron_nugget' }),
  shaped('jarls_helmet', [' G ', 'GHG'], { G: 'gold_ingot', H: own('viking_helmet') }),
  shaped('bear_pelt', ['L L', 'LBL', 'L L'], { L: 'leather', B: 'bone' }),
  shaped('faering', ['S S', 'PPP'], { S: 'stick', P: 'spruce_planks' }),
  shaped('knarr', [' W ', 'SWS', 'PPP'], { W: 'white_wool', S: 'stick', P: 'spruce_planks' }),
  shaped('longship', ['RWR', 'HKH', 'LLL'], { R: 'red_wool', W: 'white_wool', H: own('round_shield'), K: own('knarr'), L: 'spruce_log' }),
  ...FLAGS.map((f) => shaped(f.id, ['WD', 'S ', 'S '], { W: FLAG_WOOL[f.id][0], D: FLAG_WOOL[f.id][1], S: 'stick' })),
  shapeless('mead', ['honey_bottle', 'wheat']),
  shapeless('hacksilver', ['iron_ingot', 'gold_nugget'], { count: 3 }),
  shaped('thatch', ['WW', 'WW'], { W: 'wheat' }, { count: 2 }),
  shaped('wattle_and_daub', ['SCS', 'CDC', 'SCS'], { S: 'stick', C: 'clay_ball', D: 'dirt' }, { count: 4 }),
  shaped('carved_planks', ['PPP', 'PFP', 'PPP'], { P: 'spruce_planks', F: 'flint' }, { count: 8 }),
  shapeless('runestone', ['stone', 'red_dye']),
  ...WALL_SHIELDS.map((d) => shapeless(`${d}_wall_shield`, [own(`${d}_shield`)])),
  // Gleipnir, as the dwarves made it: the sound of a cat's step (wool), a woman's beard
  // (string), the roots of a mountain (stone), a bear's sinews (leather), a fish's
  // breath (cod), a bird's spittle (a feather) - and a giant's tooth to bind it.
  shapeless('gleipnir', ['white_wool', 'string', 'stone', 'leather', 'cod', 'feather', own('giants_tooth')]),
  shaped('goat_chariot', ['G G', 'PRP', 'B B'], { G: 'goat_horn', P: 'oak_planks', R: 'red_wool', B: 'copper_block' }),
  shaped('longhouse_kit', ['TTT', 'LDL', 'PPP'], { T: 'hay_block', L: 'spruce_log', D: 'spruce_door', P: 'spruce_planks' }),
];

// ---------------------------------------------------------------- Bedrock

/** Bedrock item JSON. */
export function buildItem(item) {
  const c = {
    'minecraft:icon': `${NS}_${item.id}`,
    'minecraft:display_name': { value: `item.${NS}:${item.id}.name` },
    'minecraft:max_stack_size': item.stack ?? 64,
  };
  if (item.kind === 'sword' || item.kind === 'hammer') {
    const s = item.sword;
    c['minecraft:hand_equipped'] = { value: true };
    c['minecraft:damage'] = { value: s.damage - 1 };
    c['minecraft:durability'] = { max_durability: s.durability };
    c['minecraft:enchantable'] = { slot: 'sword', value: s.enchant };
    c['minecraft:repairable'] = { repair_items: [{ items: [ref(s.repair)], repair_amount: Math.round(s.durability / 4) }] };
    c['minecraft:can_destroy_in_creative'] = { value: false };
  }
  if (item.kind === 'shield') {
    // Carried in either hand; scripts/shields.js blocks blows from the front while you sneak.
    c['minecraft:allow_off_hand'] = { value: true };
    c['minecraft:hand_equipped'] = { value: true };
    c['minecraft:durability'] = { max_durability: BLOCKING.durability };
    c['minecraft:repairable'] = { repair_items: [{ items: ['minecraft:oak_planks', 'minecraft:spruce_planks', 'minecraft:birch_planks'], repair_amount: 84 }] };
    c['minecraft:enchantable'] = { slot: 'all', value: 1 };
    c['minecraft:can_destroy_in_creative'] = { value: false };
  }
  if (item.kind === 'ship') {
    c['minecraft:entity_placer'] = { entity: `${NS}:${item.id}`, use_on: ['minecraft:water', 'minecraft:flowing_water'] };
    c['minecraft:liquid_clipped'] = { value: true };
  }
  if (item.kind === 'flag') c['minecraft:entity_placer'] = { entity: `${NS}:${item.id}` };
  if (item.kind === 'hat') c['minecraft:wearable'] = { slot: 'slot.armor.head', protection: item.hat.armor };
  if (item.kind === 'hammer') c['minecraft:cooldown'] = { category: `${NS}_thunder`, duration: item.thunder.cooldown };
  if (item.kind === 'chariot') c['minecraft:entity_placer'] = { entity: `${NS}:${item.id}` };
  if (item.kind === 'apple') {
    c['minecraft:food'] = { nutrition: APPLE.hunger, saturation_modifier: 1.2, can_always_eat: true };
    c['minecraft:use_animation'] = 'eat';
    c['minecraft:use_modifiers'] = { use_duration: 1.6, movement_modifier: 0.35 };
    c['minecraft:glint'] = { value: true };
  }
  if (item.kind === 'drink') {
    c['minecraft:food'] = { nutrition: MEAD.hunger, saturation_modifier: 0.3, can_always_eat: true, using_converts_to: 'minecraft:glass_bottle' };
    c['minecraft:use_animation'] = 'drink';
    c['minecraft:use_modifiers'] = { use_duration: 1.6, movement_modifier: 0.35 };
  }
  return {
    format_version: '1.21.90',
    'minecraft:item': {
      description: { identifier: `${NS}:${item.id}`, menu_category: { category: item.category ?? 'items' } },
      components: c,
    },
  };
}

/** Lighter or darker version of a colour, for callers drawing their own icons. */
export const tint = (c, k) => css(k > 1 ? mix(hex(c), hex('#ffffff'), k - 1) : shade(hex(c), k));
