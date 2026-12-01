// The Vikings' places in the world, one layout each for both editions
// (tools/structure.mjs writes a Bedrock .mcstructure and a Java template):
//  - the Longhouse: a farmstead in the plains and taiga, wattle-and-daub walls on a
//    frame of logs under a thatched roof, a hearth, benches, a chest, shields on the
//    walls and a runestone by the door; a warrior and a shieldmaiden live there. The
//    Longhouse Kit builds the same one.
//  - the Ring Fortress, after Trelleborg: a round rampart with a palisade and four
//    gates, two roads crossing in the middle, and a longhouse in each quarter - one
//    of them the Jarl's hall. Warriors and shieldmaidens keep the gates.
//  - the Burial Mound: a grassy mound over a stone chamber, the grave goods in a
//    chest, and the draugr who guard them.
// Coordinates: x east, y up, z south. Layouts give a kind of block (BLOCKS in
// tools/structure.mjs) or null to leave the world as it is.
//
// Structures can't bring mobs with them on Bedrock, so marker blocks stand where the
// people are: when a player first comes near, each calls up its being and is gone
// (scripts/crew.js). The Java templates have them in them.

/** A small deterministic hash in [0, 1) so a place is the same every build. */
function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const SHIELD_CYCLE = ['red_white', 'swirl', 'raven', 'green_cross'];

/**
 * A longhouse: `w` wide and `l` long (walls included, both odd), its corner at (x0, z0),
 * running along z (or along x with `alongX`). Doors in the middle of both gable ends.
 * Returns kind(x, h, z) -> block kind, or undefined outside it.
 */
function hall({ x0, z0, w, l, alongX = false, wallH = 3, wall = 'daub', gable = 'planks', fancy = false, shields = true, door = 'both' }) {
  return (X, h, Z) => {
    // Local coordinates: u across the house, v along it.
    const u = alongX ? Z - z0 : X - x0, v = alongX ? X - x0 : Z - z0;
    const half = (w - 1) / 2, du = Math.abs(u - half);
    const roofTop = wallH + half + 1; // the ridge
    // The roof overhangs the walls by one block all round.
    if (u < -1 || u > w || v < -1 || v > l) return undefined;
    const inU = u >= 0 && u < w, inV = v >= 0 && v < l;
    const sideWall = (u === 0 || u === w - 1) && inV;
    const endWall = (v === 0 || v === l - 1) && inU;
    // Thatch: one step in and one up from the eaves to the ridge.
    if (h >= wallH && h <= roofTop) {
      const k = h - wallH; // 0 at the eaves
      if (Math.round(du) === half + 1 - k && v >= -1 && v <= l) return 'thatch';
      if (du < half + 1 - k && (v === 0 || v === l - 1)) return gable;
      if (du < half + 1 - k && inV) return 'air';
    }
    // Crossed gable boards above the ridge at both ends.
    if (h === roofTop + 1 && (v === -1 || v === l) && Math.round(du) === 1) return 'carved';
    if (h === roofTop + 1 && (v === -1 || v === l) && du === 0) return fancy ? 'gold' : undefined;
    if (h < 0 || h >= wallH) return undefined;
    const mid = Math.round((l - 1) / 2);
    if (endWall) {
      const doorHere = (door === 'both' || (door === 'end' && v === l - 1)) && du === 0 && h < 2;
      if (doorHere) return 'air';
      return u === 0 || u === w - 1 ? 'log_y' : gable;
    }
    if (sideWall) {
      if (v % 3 === 0 || v === l - 1) return 'log_y';
      if (h === 1 && v === mid) return 'window';
      return fancy ? 'carved' : wall;
    }
    // Shields hung on the outside of the long walls.
    if (shields && h === 1 && (u === -1 || u === w) && inV && v % 3 === 2 && v !== mid) {
      const design = SHIELD_CYCLE[(v + (u < 0 ? 0 : 1)) % SHIELD_CYCLE.length];
      const against = u < 0 ? (alongX ? 'south' : 'east') : (alongX ? 'north' : 'west');
      return `shield_${design}_${against}`;
    }
    if (!inU || !inV) return undefined;
    // Inside: the hearth in the middle, benches along the walls.
    if (h === 0 && du === 0 && v === mid) return 'campfire';
    if (h === 0 && Math.round(du) === half - 1 && v >= 2 && v <= l - 3 && v !== mid) return 'bench';
    return 'air';
  };
}

// ---------------------------------------------------------------- the longhouse

export const LONGHOUSE = {
  size: [11, 0, 19],
  skirt: 2, // earth under it, so it sits on uneven ground
  clear: 10,
  bedrockChance: 220,
  javaSpacing: 30,
  javaSeparation: 10,
  chest: [3, 0, 14],
  door: [5, 16], // x, z of the doorway in the south gable
  folk: [['viking_warrior', [5, 0, 6]], ['shieldmaiden', [5, 0, 12]]],
};

export function longhouseLayout() {
  const [sx, , sz] = LONGHOUSE.size;
  const S = LONGHOUSE.skirt, sy = S + LONGHOUSE.clear;
  const folk = new Map(LONGHOUSE.folk.map(([id, [x, h, z]]) => [`${x},${h},${z}`, id]));
  const house = hall({ x0: 2, z0: 2, w: 7, l: 15, door: 'end' });
  const at = (x, y, z) => {
    const h = y - S;
    if (h < 0) return h === -1 ? (x >= 3 && x <= 7 && z >= 3 && z <= 15 ? 'coarse_dirt' : 'grass') : 'dirt';
    const who = folk.get(`${x},${h},${z}`);
    if (who) return `marker_${who}`;
    if (x === 3 && z === 14 && h === 0) return 'chest_east';
    if (x === 7 && z === 14 && h === 0) return 'barrel';
    if (x === 7 && z === 4 && h === 0) return 'crafting_table';
    if ((x === 3 || x === 7) && z === 8 && h === 1) return 'lantern';
    const k = house(x, h, z);
    if (k !== undefined) return k;
    // Outside: the path to the door, a runestone and a haystack.
    if (h === 0 && x === 9 && z === 18) return 'runestone';
    if (h === 1 && x === 9 && z === 18) return 'runestone';
    if (h === 0 && x === 0 && (z === 0 || z === 1)) return 'hay';
    return h < LONGHOUSE.clear - 1 ? 'air' : null;
  };
  return { size: [sx, sy, sz], at };
}

// ---------------------------------------------------------------- the ring fortress

export const FORTRESS = {
  size: [37, 0, 37],
  skirt: 3,
  clear: 10,
  radius: 17, // the palisade
  bedrockChance: 500,
  javaSpacing: 48,
  javaSeparation: 16,
  // The Jarl's hall is the north-east one; his chest at its far end.
  chest: [26, 0, 11],
  folk: [
    ['viking_jarl', [25, 0, 13]],
    ['viking_warrior', [18, 0, 4]], ['viking_warrior', [18, 0, 32]], ['viking_warrior', [4, 0, 18]], ['viking_warrior', [32, 0, 18]],
    ['shieldmaiden', [15, 0, 15]], ['shieldmaiden', [21, 0, 21]], ['shieldmaiden', [11, 0, 23]],
    ['raven_banner', [20, 0, 16]],
  ],
};

export function fortressLayout() {
  const F = FORTRESS;
  const [N, , ] = F.size;
  const S = F.skirt, sy = S + F.clear, c = (N - 1) / 2;
  const folk = new Map(F.folk.map(([id, [x, h, z]]) => [`${x},${h},${z}`, id]));
  // Four houses, 5 x 9, one in each quarter, their middles 7 out along both axes.
  const d = 7;
  const houses = [
    hall({ x0: c + d - 2, z0: c - d - 4, w: 5, l: 9, fancy: true }), // north-east: the Jarl's hall
    hall({ x0: c - d - 4, z0: c - d - 2, w: 5, l: 9, alongX: true }), // north-west
    hall({ x0: c - d - 2, z0: c + d - 4, w: 5, l: 9 }), // south-west
    hall({ x0: c + d - 4, z0: c + d - 2, w: 5, l: 9, alongX: true }), // south-east
  ];
  const chests = new Map([[`${F.chest[0]},${F.chest[2]}`, 'jarl_chest_south'], ['8,10', 'chest_east'], ['10,28', 'chest_north'], ['28,24', 'chest_west']]);
  const at = (x, y, z) => {
    const h = y - S;
    const r = Math.hypot(x - c, z - c);
    if (r > c + 0.5) return null;
    const road = Math.abs(x - c) <= 1 || Math.abs(z - c) <= 1;
    const R = F.radius;
    if (h < 0) {
      if (h < -1) return 'dirt';
      return road && r < R + 2 ? 'path' : 'grass';
    }
    // Carved gate posts either side of each gate.
    const post = Math.abs(r - R) < 1.2 && ((Math.abs(x - c) === 2 && Math.abs(z - c) > c / 2) || (Math.abs(z - c) === 2 && Math.abs(x - c) > c / 2));
    if (post) return h < 5 ? 'carved' : h === 5 ? 'lantern' : null;
    // The rampart: an earth bank round the palisade, cut through at the gates.
    const bank = Math.max(0, 3 - Math.abs(r - R) * 1.1);
    if (!road && h < Math.round(bank)) return h === Math.round(bank) - 1 ? 'grass' : 'dirt';
    if (!road && Math.abs(r - R) < 0.6 && h >= Math.round(bank) && h < Math.round(bank) + 3) {
      return h === Math.round(bank) + 2 && Math.round(Math.atan2(z - c, x - c) * 12) % 2 === 0 ? 'air' : 'palisade';
    }
    const who = folk.get(`${x},${h},${z}`);
    if (who) return `marker_${who}`;
    const chest = chests.get(`${x},${z}`);
    if (chest && h === 0) return chest;
    for (const house of houses) {
      const k = house(x, h, z);
      if (k !== undefined) return k;
    }
    // A runestone where the roads cross.
    if (x === c && z === c && h < 2) return 'runestone';
    if (x === c + 1 && z === c && h === 0) return 'lantern';
    return r < R - 1 && h < F.clear - 1 ? 'air' : null;
  };
  return { size: [N, sy, N], at };
}

// ---------------------------------------------------------------- the burial mound

export const MOUND = {
  size: [15, 0, 15],
  skirt: 2,
  clear: 7,
  bedrockChance: 260,
  javaSpacing: 32,
  javaSeparation: 10,
  chest: [7, 0, 4],
  folk: [['draugr', [5, 0, 7]], ['draugr', [9, 0, 7]]],
};

export function moundLayout() {
  const M = MOUND;
  const [N, , ] = M.size;
  const S = M.skirt, sy = S + M.clear, c = (N - 1) / 2;
  const folk = new Map(M.folk.map(([id, [x, h, z]]) => [`${x},${h},${z}`, id]));
  const at = (x, y, z) => {
    const h = y - S;
    const r = Math.hypot(x - c, z - c);
    if (r > 7.3) return null;
    if (h < -1) return 'dirt';
    // The chamber: 5 x 5 inside, 3 high, stone walls, a stone floor.
    const inX = x >= 5 && x <= 9, inZ = z >= 3 && z <= 9;
    const shellX = x >= 4 && x <= 10, shellZ = z >= 2 && z <= 10;
    if (h === -1) return shellX && shellZ ? 'stone' : 'dirt';
    // The way in from the south: a passage two high, lined with stone.
    const passage = x === c && z >= 10 && z <= 14 && h <= 1;
    const passageWall = (x === c - 1 || x === c + 1) && z >= 10 && z <= 14 && h <= 2;
    const who = folk.get(`${x},${h},${z}`);
    if (who) return `marker_${who}`;
    if (x === M.chest[0] && z === M.chest[2] && h === 0) return 'grave_chest_south';
    if (passage) return 'air';
    if (inX && inZ && h <= 2) {
      if ((x === 5 || x === 9) && (z === 3 || z === 9) && h === 0) return 'soul_lantern';
      return 'air';
    }
    // The dome of earth: grass on top.
    const top = Math.round(5.2 * Math.sqrt(Math.max(0, 1 - (r / 7.4) ** 2)));
    if (shellX && shellZ && h <= 3 && !(passage)) {
      if (h === 3 || !(inX && inZ)) return hash(x, h, z) < 0.3 ? 'mossy' : 'cobble';
    }
    if (passageWall) return hash(x, h, z) < 0.4 ? 'mossy' : 'cobble';
    if (h < top) return h === top - 1 ? 'grass' : 'dirt';
    // A runestone by the entrance.
    if (x === c + 2 && z === 14 && h <= 1) return 'runestone';
    return h < M.clear - 1 && r < 7 ? 'air' : null;
  };
  return { size: [N, sy, N], at };
}

// ---------------------------------------------------------------- Yggdrasil

/**
 * Yggdrasil, the world tree: a huge ash with a trunk seven blocks across, roots that
 * plunge into the ground, great branches and a crown of leaves high above. At its
 * roots, the Well of Urd; and there the gods come: Odin, Thor and Idun.
 */
export const YGGDRASIL = {
  size: [41, 0, 41],
  skirt: 4,
  clear: 52,
  trunk: 3.4, // radius
  top: 38, // where the crown is
  bedrockChance: 900,
  javaSpacing: 64,
  javaSeparation: 24,
  well: [28, 20], // x, z of the well's middle
  chest: [20, 0, 26],
  folk: [['odin', [14, 0, 26]], ['thor', [26, 0, 26]], ['idun', [20, 0, 29]]],
  // How far ahead of you a Yggdrasil Seed grows it (its middle).
  seedAhead: 24,
};

export function yggdrasilLayout() {
  const Y = YGGDRASIL;
  const [N, , ] = Y.size;
  const S = Y.skirt, sy = S + Y.clear, c = (N - 1) / 2;
  const folk = new Map(Y.folk.map(([id, [x, h, z]]) => [`${x},${h},${z}`, id]));
  // Branches: [angle (degrees), height they leave the trunk, length, rise per block].
  const branches = [[20, 22, 15, 0.45], [100, 26, 14, 0.5], [170, 20, 15, 0.4], [250, 24, 15, 0.45], [320, 28, 13, 0.55], [60, 31, 11, 0.6], [210, 32, 11, 0.6]];
  // Roots: [angle, length] - they arch out of the trunk and down into the ground.
  const roots = [[45, 15], [135, 14], [225, 15], [315, 14], [0, 11], [180, 11]];
  const R = Y.trunk;
  // Leaf clusters at the branch ends and the crown: [x, h, z, radius].
  const clusters = [[c, Y.top, c, 9]];
  const lines = [];
  for (const [a, h0, len, rise] of branches) {
    const dx = Math.cos((a * Math.PI) / 180), dz = Math.sin((a * Math.PI) / 180);
    lines.push({ dx, dz, h0, len, rise, from: R - 1 });
    clusters.push([c + dx * (R + len), h0 + len * rise + 1, c + dz * (R + len), 5.5]);
  }
  const rootLines = roots.map(([a, len]) => ({ dx: Math.cos((a * Math.PI) / 180), dz: Math.sin((a * Math.PI) / 180), len }));
  const [wx, wz] = Y.well;
  const at = (x, y, z) => {
    const h = y - S;
    const dx = x - c, dz = z - c;
    const r = Math.hypot(dx, dz);
    if (r > c + 0.5) return null;
    const who = folk.get(`${x},${h},${z}`);
    if (who) return `marker_${who}`;
    if (x === Y.chest[0] && z === Y.chest[2] && h === 0) return 'ygg_chest_south';
    // The Well of Urd: a round pool with a mossy stone rim.
    const rw = Math.hypot(x - wx, z - wz);
    if (rw < 2.6 && h < 0 && h >= -3) return 'water';
    if (rw >= 2.6 && rw < 3.6 && (h === 0 || h === -1)) return h === 0 ? 'mossy' : 'stone';
    // The trunk, flaring at the foot.
    const flare = R + Math.max(0, 3 - h) * 0.6;
    if (r < flare && h >= -S && h < Y.top) return 'bark';
    // The roots: thick arcs out of the trunk, down into the ground.
    for (const l of rootLines) {
      const t = dx * l.dx + dz * l.dz;
      if (t < R - 1 || t > R + l.len) continue;
      const off = Math.hypot(dx - l.dx * t, dz - l.dz * t);
      const k = (t - R) / l.len;
      const rh = Math.round(3.5 * (1 - k * k) - 2.5 * k);
      if (off < 1.6 - k * 0.6 && Math.abs(h - rh) <= 1) return 'bark';
    }
    // The branches.
    for (const l of lines) {
      const t = dx * l.dx + dz * l.dz;
      if (t < l.from || t > R + l.len) continue;
      const off = Math.hypot(dx - l.dx * t, dz - l.dz * t);
      const bh = l.h0 + (t - R) * l.rise;
      const thick = 1.4 - ((t - R) / l.len) * 0.7;
      if (Math.hypot(off, h - bh) < thick) return 'bark';
    }
    // The leaves, a little ragged.
    for (const [cx, ch, cz, cr] of clusters) {
      const d = Math.hypot(x - cx, (h - ch) * 1.3, z - cz);
      if (d < cr && (d < cr - 1.5 || hash(x, h, z) < 0.7)) return 'ygg_leaves';
    }
    if (h < 0) return h === -1 ? 'grass' : 'dirt';
    return h < 4 ? 'air' : null;
  };
  return { size: [N, sy, N], at };
}

// ---------------------------------------------------------------- loot

/** The chests' loot, for both editions: { table: { rolls, entries, always? } }. */
export const CHEST_TABLES = {
  longhouse: {
    rolls: [3, 6],
    entries: [
      { item: 'vikings:hacksilver', min: 2, max: 6, weight: 10 },
      { item: 'vikings:mead', min: 1, max: 3, weight: 8 },
      { item: 'bread', min: 1, max: 4, weight: 8 },
      { item: 'cooked_cod', min: 2, max: 5, weight: 6 },
      { item: 'wheat', min: 3, max: 8, weight: 6 },
      { item: 'leather', min: 1, max: 3, weight: 5 },
      { item: 'iron_ingot', min: 1, max: 3, weight: 4 },
      { item: 'vikings:seax', min: 1, max: 1, weight: 2 },
      { item: 'vikings:round_shield', min: 1, max: 1, weight: 2 },
      { item: 'vikings:longhouse_kit', min: 1, max: 1, weight: 1 },
    ],
  },
  jarl: {
    rolls: [4, 7],
    always: [{ item: 'vikings:hacksilver', min: 8, max: 16 }],
    entries: [
      { item: 'gold_ingot', min: 2, max: 6, weight: 10 },
      { item: 'vikings:mead', min: 2, max: 4, weight: 8 },
      { item: 'emerald', min: 1, max: 4, weight: 6 },
      { item: 'vikings:raven_shield', min: 1, max: 1, weight: 4 },
      { item: 'vikings:dane_axe', min: 1, max: 1, weight: 3 },
      { item: 'vikings:jarls_helmet', min: 1, max: 1, weight: 2 },
      { item: 'vikings:ulfberht', min: 1, max: 1, weight: 1 },
      { item: 'vikings:longship', min: 1, max: 1, weight: 1 },
      { item: 'vikings:raven_banner', min: 1, max: 1, weight: 3 },
    ],
  },
  yggdrasil: {
    rolls: [4, 6],
    always: [{ item: 'vikings:iduns_apple', min: 1, max: 2 }],
    entries: [
      { item: 'golden_apple', min: 1, max: 2, weight: 8 },
      { item: 'vikings:mead', min: 2, max: 4, weight: 8 },
      { item: 'experience_bottle', min: 3, max: 8, weight: 8 },
      { item: 'vikings:gleipnir', min: 1, max: 1, weight: 3 },
      { item: 'vikings:yggdrasil_seed', min: 1, max: 1, weight: 2 },
      { item: 'enchanted_golden_apple', min: 1, max: 1, weight: 1 },
    ],
  },
  grave: {
    rolls: [4, 7],
    entries: [
      { item: 'vikings:hacksilver', min: 4, max: 12, weight: 10 },
      { item: 'gold_ingot', min: 1, max: 4, weight: 8 },
      { item: 'gold_nugget', min: 4, max: 12, weight: 8 },
      { item: 'bone', min: 2, max: 6, weight: 6 },
      { item: 'amethyst_shard', min: 1, max: 4, weight: 4 },
      { item: 'vikings:viking_helmet', min: 1, max: 1, weight: 3 },
      { item: 'vikings:bearded_axe', min: 1, max: 1, weight: 3 },
      { item: 'vikings:ulfberht', min: 1, max: 1, weight: 1 },
      { item: 'golden_apple', min: 1, max: 1, weight: 2 },
      { item: 'enchanted_book', min: 1, max: 1, weight: 2 },
    ],
  },
};

/** How the Longhouse Kit puts its house down: this far in front of you, door towards you. */
export const KIT = { ahead: 3 };

/**
 * Raids: now and then on a night by the sea, a longship comes ashore near a player
 * and its crew of raiders (and a berserker) attack. Checked every `every` seconds at
 * night for each player in the Overworld; a raid comes with chance 1 in `chance`,
 * and then not again for that player for `cooldown` minutes.
 */
/**
 * The Midgard Serpent rises: checked every `every` seconds for each player aboard a
 * ship over deep water (at least `depth` blocks); it comes with chance 1 in `chance`,
 * `distance` blocks off, and not again for that player for `cooldown` minutes.
 */
export const SERPENT = { every: 60, chance: 20, cooldown: 30, depth: 12, distance: 24 };

export const RAID = {
  every: 30, chance: 40, cooldown: 40,
  near: 22, far: 44, // how far from the player the ship lands
  crew: ['viking_raider', 'viking_raider', 'viking_raider', 'berserker'],
};
