// The things that are not creatures: the three ships (the færing, the knarr and the
// longship) and the three banners. Models are in Bedrock pixels facing -z; a ship's
// origin is its waterline, in the middle.
import { flagAnims, shipAnims } from './lib/anim.mjs';
import { hex, mottle, region, shade } from './lib/texture.mjs';
import { shieldColor } from './shields.mjs';

// ---------------------------------------------------------------- banner art

const dist = (x, y, cx, cy) => Math.hypot(x - cx, y - cy);

/** Is (x, y) inside the polygon? */
export function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** A raven with spread wings, facing the fly, on a 24 x 16 field (Y down). */
function raven(X, Y) {
  if (((X - 11) / 5.5) ** 2 + ((Y - 9.5) / 2.4) ** 2 < 1) return true;
  if (dist(X, Y, 16.6, 7.8) < 1.9) return true;
  if (inPoly(X, Y, [[18, 7.2], [21.5, 7.9], [18.2, 8.6]])) return true;
  if (inPoly(X, Y, [[8, 9], [13, 8.5], [15, 2], [12.5, 3.2], [11, 1.5], [9.5, 3.6], [7.5, 3]])) return true;
  if (inPoly(X, Y, [[6.5, 9], [2, 12.5], [3, 13.5], [7, 10.6]])) return true;
  if ((Math.abs(X - 11.5) < 0.4 || Math.abs(X - 13) < 0.4) && Y > 11.5 && Y < 14) return true;
  return false;
}

/** A gold serpent-dragon coiling across the field. */
function serpent(X, Y) {
  const yc = 8 + 3.2 * Math.sin((X - 3) / 3.2);
  if (X > 3 && X < 19 && Math.abs(Y - yc) < 1.1 + 0.4 * Math.sin(X / 2)) return true;
  if (dist(X, Y, 20, 8 + 3.2 * Math.sin(17 / 3.2)) < 2) return true;
  if (inPoly(X, Y, [[21, 6.5], [23.5, 7.5], [21.5, 8.5]])) return true;
  return X > 1 && X <= 3.5 && Math.abs(Y - 8) < 0.6;
}

/**
 * The designs, as colour at (X, Y) on a 24 x 16 field (X from the hoist at the pole,
 * Y from the top). Any size of cloth samples them.
 */
export const FLAG_DESIGNS = {
  // The raven banner (hrafnsmerki): a black raven on white, with a red border.
  raven_banner: (X, Y) => {
    if (Y < 1 || Y >= 15 || X >= 23) return '#9a1418';
    return raven(X, Y) ? '#141414' : (Math.floor(X + Y * 2) % 9 === 0 ? '#e0d8c4' : '#ece6d6');
  },
  // A gold dragon on red.
  dragon_banner: (X, Y) => (serpent(X, Y) ? '#e8b830' : Y < 1 || Y >= 15 ? '#6a0a0e' : '#a8161c'),
  // A sun wheel: a gold cross in a ring, on deep blue.
  sun_banner: (X, Y) => {
    const r = dist(X, Y, 12, 8);
    if (r > 5 && r < 6.4) return '#e8b830';
    if (r < 5 && (Math.abs(X - 12) < 0.8 || Math.abs(Y - 8) < 0.8)) return '#e8b830';
    return Y < 1 || Y >= 15 ? '#0e1e44' : '#1a3470';
  },
};

/**
 * A texture layer that paints a flag design on cloth cubes. `hoist`: z of the edge at
 * the pole; `len` and `top`/`h`: the cloth's size in pixels. The cloth runs along +z.
 */
const flagLayer = (design, { hoist, len, top, h }) => (c, { p }) => {
  const X = ((p[2] - hoist) / len) * 24, Y = ((top - p[1]) / h) * 16;
  return hex(FLAG_DESIGNS[design](Math.max(0, Math.min(23.99, X)), Math.max(0, Math.min(15.99, Y))));
};

/** Cloth bones cloth1..n hanging from the pole at (x, top, z), each `seg` pixels long. */
function clothBones(parent, [x, top, z], { segments, seg, h, mat = 'cloth', prefix = 'cloth' }) {
  const bones = [];
  for (let k = 1; k <= segments; k++) {
    const z0 = z + (k - 1) * seg;
    bones.push({ name: `${prefix}${k}`, parent: k === 1 ? parent : `${prefix}${k - 1}`, pivot: [x, top, z0], cubes: [{ origin: [x, top - h, z0], size: [0, h, seg], mat }] });
  }
  return bones;
}

// ---------------------------------------------------------------- banners

const FLAG_SEGMENTS = 4;
const flagModel = () => {
  const top = 46, seg = 6, h = 16;
  return {
    bones: [
      { name: 'root', pivot: [0, 0, 0] },
      {
        name: 'pole', parent: 'root', pivot: [0, 0, 0],
        cubes: [
          { origin: [-3, 0, -3], size: [6, 2, 6], mat: 'base' },
          { origin: [-1, 2, -1], size: [2, 46, 2], mat: 'pole' },
          { origin: [-1.5, 48, -1.5], size: [3, 3, 3], mat: 'finial' },
        ],
      },
      ...clothBones('pole', [0, top, 1], { segments: FLAG_SEGMENTS, seg, h }),
    ],
  };
};

const NAMES_FLAG = { raven_banner: 'Raven Banner', dragon_banner: 'Dragon Banner', sun_banner: 'Sun Banner' };
export const FLAGS = Object.keys(FLAG_DESIGNS).map((design) => ({
  id: design,
  design,
  name: NAMES_FLAG[design],
  size: [0.6, 3.1],
  health: 6,
  model: flagModel(),
  materials: {
    base: { base: '#6a6e74', layers: [mottle(0.1)] },
    pole: { base: '#6a4426', layers: [mottle(0.1), region('#4a2e18', ({ p }) => Math.round(p[1]) % 8 === 0)] },
    finial: { base: '#e8b830', layers: [mottle(0.1)] },
    cloth: { base: '#141414', shading: 0.04, layers: [flagLayer(design, { hoist: 1, len: 24, top: 46, h: 16 }), mottle(0.05, { scale: 3 })] },
  },
  anims: flagAnims(FLAG_SEGMENTS),
}));

// ---------------------------------------------------------------- ships

const OAK = '#5e4228', OAK_DARK = '#3e2a18';
/** Clinker planking: overlapping strakes, a dark seam every `every` pixels up. */
const strakes = (every = 2) => (c, { p, face }) => (face !== 'top' && face !== 'bottom' && Math.round(p[1] * 2) % (every * 2) === 0 ? hex(OAK_DARK) : c);

/**
 * A Viking hull: long and low, tapering to stems that sweep up at both ends - a
 * dragon's head on the longship's prow and a curled tail at its stern, plain scrolls
 * on the others. Along its sides, a row of shields; oars out through the oar ports;
 * one mast with a yard and a square sail. All sizes in pixels.
 */
function shipModel({ L, W, draft, deck, rise = 6, head = 'scroll', shields = 0, oars = 0, mast = null, cargo = false }) {
  const E = 12; // the tapering ends
  const steps = 4, seg = E / steps;
  const hull = [
    { origin: [-W / 2, -draft, -L / 2 + E], size: [W, draft + deck, L - 2 * E], mat: 'hull' },
    // The deck, and the gunwale along the top of each side.
    { origin: [-W / 2 + 1, deck - 0.5, -L / 2 + 4], size: [W - 2, 0, L - 8], mat: 'deck' },
    { origin: [-W / 2, deck, -L / 2 + E], size: [1, 1, L - 2 * E], mat: 'rail' },
    { origin: [W / 2 - 1, deck, -L / 2 + E], size: [1, 1, L - 2 * E], mat: 'rail' },
  ];
  // The ends narrow and the sheer rises towards the stems.
  for (let k = 0; k < steps; k++) {
    const w = W - 2 * Math.round(((k + 1) * (W - 2)) / (2 * steps + 1));
    const bottom = -draft + k, top = deck + Math.round((k + 1) * (rise / steps));
    const size = [w, top - bottom, seg];
    hull.push({ origin: [-w / 2, bottom, -L / 2 + E - (k + 1) * seg], size, mat: 'hull' });
    hull.push({ origin: [-w / 2, bottom, L / 2 - E + k * seg], size, mat: 'hull' });
  }
  // The stems: posts that sweep up and out, two pixels wide.
  const end = deck + rise;
  const stem = (dir) => {
    const at = (o, d) => (dir < 0 ? -L / 2 - o - d : L / 2 + o);
    const box = (y, o, h, d) => ({ origin: [-1, y, at(o, d)], size: [2, h, d], mat: 'stem' });
    return [box(end - 4, 0, 5, 2), box(end, 1, 4, 2), box(end + 3, 2, 4, 2), box(end + 6, 3, 3, 2)];
  };
  hull.push(...stem(-1), ...stem(1));
  const top = end + 9; // the top of the stem posts
  const bones = [
    { name: 'root', pivot: [0, 0, 0] },
    { name: 'hull', parent: 'root', pivot: [0, 0, 0], cubes: hull },
  ];
  const ends = [];
  if (head === 'dragon') {
    // A dragon's head on the prow: neck, head with a long snout, open jaws, eyes,
    // horns and a crest; and at the stern a tail curling forward.
    const z0 = -L / 2 - 5;
    ends.push(
      { origin: [-1.5, top - 1, z0 - 1], size: [3, 4, 3], mat: 'dragon' },
      { origin: [-2, top + 2, z0 - 3], size: [4, 4, 5], mat: 'dragon', marks: [
        { face: 'left', x: 1, y: 1, color: '#f0d040' }, { face: 'right', x: 3, y: 1, color: '#f0d040' },
      ] },
      { origin: [-1.5, top + 3, z0 - 7], size: [3, 2, 4], mat: 'dragon' },
      { origin: [-1, top + 1, z0 - 6.5], size: [2, 1, 4], mat: 'jaw' },
      { origin: [-1.5, top + 6, z0 + 0.5], size: [1, 3, 1], mat: 'gilt' },
      { origin: [0.5, top + 6, z0 + 0.5], size: [1, 3, 1], mat: 'gilt' },
      { origin: [-0.5, top - 1, z0 + 2], size: [1, 5, 2], mat: 'gilt' },
    );
    const zs = L / 2 + 3;
    ends.push(
      { origin: [-1, top - 1, zs], size: [2, 3, 2], mat: 'stem' },
      { origin: [-1, top + 1, zs - 2], size: [2, 2, 3], mat: 'stem' },
      { origin: [-1, top - 1, zs - 3.5], size: [2, 2, 2], mat: 'gilt' },
    );
  } else {
    // Plain scrolls curling inwards at both ends.
    for (const dir of [-1, 1]) {
      const z = dir < 0 ? -L / 2 - 3 : L / 2 + 3;
      ends.push(
        { origin: [-1, top - 1, dir < 0 ? z - 2 : z], size: [2, 3, 2], mat: 'stem' },
        { origin: [-1, top + 1, dir < 0 ? z : z - 2], size: [2, 2, 2], mat: 'stem' },
        { origin: [-1, top - 1, dir < 0 ? z + 1.5 : z - 3.5], size: [2, 2, 2], mat: 'stem' },
      );
    }
  }
  bones.push({ name: 'ends', parent: 'hull', pivot: [0, 0, 0], cubes: ends });

  // Shields along both sides, overlapping the gunwale. Each row of a shield knows
  // where its shield's middle is (shieldZ, shieldY) for its paint.
  if (shields) {
    const r = 3, span = L - 2 * E - 2 * r;
    const cubes = [];
    for (let k = 0; k < shields; k++) {
      const cz = Math.round(-span / 2 + (span * k) / (shields - 1));
      for (const side of [-1, 1]) {
        const x = side > 0 ? W / 2 : -W / 2 - 1;
        const mat = k % 2 ? 'shield_b' : 'shield_a';
        for (let j = -r; j < r; j++) {
          const y = j + 0.5, half = Math.round(Math.sqrt(r * r - y * y));
          cubes.push({ origin: [x, deck + 1 + j, cz - half], size: [1, 1, 2 * half], mat, shieldZ: cz, shieldY: deck + 1 });
        }
        cubes.push({ origin: [side > 0 ? x + 1 : x - 1, deck + 0.5, cz - 0.5], size: [1, 1, 1], mat: 'boss' });
      }
    }
    bones.push({ name: 'shields', parent: 'hull', pivot: [0, 0, 0], cubes });
  }

  // Oars: each side's oars are one bone, so they pull together.
  if (oars) {
    for (const side of [-1, 1]) {
      const name = side > 0 ? 'oar_l' : 'oar_r';
      const cubes = [];
      const len = Math.round(W * 0.9) + 4;
      for (let k = 0; k < oars; k++) {
        const z = oars === 1 ? 0 : Math.round(-L / 2 + E + 4 + ((L - 2 * E - 8) * k) / (oars - 1));
        cubes.push({ origin: [side > 0 ? W / 2 : -W / 2 - len, deck - 1, z - 0.5], size: [len, 1, 1], mat: 'oar' });
        cubes.push({ origin: [side > 0 ? W / 2 + len - 4 : -W / 2 - len, deck - 1.5, z - 1], size: [4, 2, 2], mat: 'oar' });
      }
      bones.push({ name, parent: 'hull', pivot: [side * (W / 2), deck - 0.5, 0], rotation: [0, 0, side * 22], cubes });
    }
  }

  // Cargo amidships: casks, a chest and a bale under a hide.
  if (cargo) {
    bones.push({
      name: 'cargo', parent: 'hull', pivot: [0, deck, 0],
      cubes: [
        { origin: [-6, deck, 4], size: [4, 4, 4], mat: 'cask' },
        { origin: [-6, deck, 9], size: [4, 4, 4], mat: 'cask' },
        { origin: [1, deck, 5], size: [5, 3, 7], mat: 'chest' },
        { origin: [-4, deck, -14], size: [8, 4, 6], mat: 'hide' },
      ],
    });
  }

  // One mast, a yard, a square sail and a gilt weather vane at the top.
  const sails = [];
  if (mast) {
    const { h, w, sail, z = 0 } = mast;
    bones.push({
      name: 'mast1', parent: 'hull', pivot: [0, deck, z],
      cubes: [
        { origin: [-1, deck - 1, z - 1], size: [2, h + 1, 2], mat: 'mast' },
        { origin: [-w / 2, deck + h - 3, z - 0.5], size: [w, 1, 1], mat: 'mast' },
        { origin: [0, deck + h - 2, z + 1], size: [0, 3, 4], mat: 'gilt' },
      ],
    });
    sails.push('sail1_1');
    bones.push({
      name: 'sail1_1', parent: 'mast1', pivot: [0, deck + h - 3, z],
      cubes: [{ origin: [-w / 2 + 1, deck + h - 3 - sail, z + 0.5], size: [w - 2, sail, 1], mat: 'sail' }],
    });
  }
  return { model: { bones }, sails };
}

/** A shield on a ship's side, 6 pixels across, painted round its own middle. */
function shipShield(design) {
  return {
    base: '#4a3020',
    shading: 0.04,
    layers: [(c, { p, face, cube }) => {
      if (face !== 'left' && face !== 'right') return hex('#4a3020');
      return hex(shieldColor(design, (p[2] - cube.shieldZ) / 3, (p[1] - cube.shieldY) / 3));
    }],
  };
}

/** The materials every ship shares. `sail`: [canvas, stripe]; `paint`: the top strake. */
function shipMaterials({ paint, sail, deck, dragon = '#a8161c', shields = ['red_white', 'swirl'] }) {
  const [canvas, stripe] = sail;
  return {
    hull: { base: OAK, layers: [mottle(0.08), strakes(2), region(paint, ({ p, face }) => face !== 'top' && face !== 'bottom' && p[1] >= 1 && p[1] < 2.5), region('#241a12', ({ p }) => p[1] < -1)] },
    deck: { base: deck, layers: [mottle(0.08), region(shade(hex(deck), 0.78), ({ p }) => Math.round(p[0]) % 3 === 0)] },
    rail: { base: OAK_DARK, layers: [mottle(0.08)] },
    stem: { base: OAK, layers: [mottle(0.1), region('#c8962a', ({ p }) => Math.round(p[1]) % 3 === 0)] },
    dragon: { base: dragon, layers: [mottle(0.12), region('#e8b830', ({ p, face }) => face === 'top' && Math.round(p[2]) % 2 === 0)] },
    jaw: { base: '#e8e0c8', layers: [region('#3a0a0a', ({ face }) => face === 'top')] },
    gilt: { base: '#e0b030', layers: [mottle(0.1)] },
    mast: { base: '#7a5230', layers: [mottle(0.1)] },
    sail: { base: canvas, shading: 0.05, layers: [mottle(0.05, { scale: 4 }), region(stripe, ({ p }) => Math.floor((p[0] + 64) / 3) % 2 === 0)] },
    oar: { base: '#a07448', layers: [mottle(0.08)] },
    shield_a: shipShield(shields[0]),
    shield_b: shipShield(shields[1]),
    boss: '#9a9ea6',
    cask: { base: '#7a5230', layers: [mottle(0.08), region('#3a3a40', ({ p }) => Math.round(p[1] * 2) % 6 === 1)] },
    chest: { base: '#6a4426', layers: [mottle(0.08), region('#3a3a40', ({ i, j, fw }) => i === 0 || i === fw - 1 || j === 0)] },
    hide: { base: '#8a6a4a', layers: [mottle(0.15)] },
  };
}

/**
 * A ship. `sea` holds the numbers for the shared sea model (src/lib/sea.mjs):
 * top speed (blocks/tick), how fast it gets there, how fast it turns (degrees/tick),
 * and whether it is rowed (no wind) or sailed.
 */
function ship(o) {
  const built = shipModel(o.hull);
  const k = o.scale / 16;
  const blocks = (v) => Math.round(v * k * 1000) / 1000;
  return {
    id: o.id,
    name: o.name,
    scale: o.scale,
    size: o.size,
    health: o.health,
    sea: o.sea,
    // Seats in blocks from the entity's origin (the first is the helm).
    seats: o.seats.map(([x, y, z]) => [blocks(x), blocks(y), blocks(z)]),
    // How far the hull reaches fore and aft of the middle, stems included (blocks).
    reach: blocks(o.hull.L / 2 + 3),
    model: built.model,
    materials: shipMaterials(o.paint),
    anims: o.sea.rowed
      ? { ...shipAnims({ sails: [], flag: 0 }), sail: rowing() }
      : shipAnims({ sails: built.sails, flag: 0 }),
  };
}

function rowing() {
  const keys = (side) => {
    const out = {};
    for (let i = 0; i <= 8; i++) {
      const p = i / 8, a = Math.sin(p * Math.PI * 2);
      out[(p * 1.2).toFixed(2)] = [0, side * 30 * a, side * (22 + 12 * Math.cos(p * Math.PI * 2))].map((n) => Math.round(n * 100) / 100);
    }
    return out;
  };
  return { loop: true, animation_length: 1.2, bones: { oar_l: { rotation: keys(1) }, oar_r: { rotation: keys(-1) } } };
}

export const faering = ship({
  id: 'faering',
  name: 'Færing',
  scale: 1,
  size: [1.6, 0.7],
  health: 40,
  sea: { top: 0.26, accel: 0.03, turn: 3.6, rowed: true, reverse: 0.5 },
  hull: { L: 40, W: 12, draft: 3, deck: 4, rise: 5, head: 'scroll', oars: 1 },
  seats: [[0, 3, 8], [0, 3, -6]],
  paint: { paint: '#24508a', sail: ['#e8e0c8', '#e8e0c8'], deck: '#a87a4a' },
});

export const knarr = ship({
  id: 'knarr',
  name: 'Knarr',
  scale: 2,
  size: [2.6, 1.6],
  health: 140,
  sea: { top: 0.42, accel: 0.011, turn: 2.2, rowed: false, reverse: 0.08 },
  hull: { L: 56, W: 18, draft: 4, deck: 5, rise: 6, head: 'scroll', cargo: true, mast: { h: 38, w: 26, sail: 22, z: -2 } },
  seats: [[0, 6, 20], [4, 6, 12], [-4, 6, -4], [0, 6, -20]],
  paint: { paint: '#c88a2a', sail: ['#e8dcc0', '#8a5a2a'], deck: '#9a6e42' },
});

export const longship = ship({
  id: 'longship',
  name: 'Longship',
  scale: 2.5,
  size: [3.0, 1.4],
  health: 260,
  sea: { top: 0.56, accel: 0.012, turn: 1.8, rowed: false, reverse: 0.1 },
  hull: { L: 88, W: 16, draft: 3, deck: 4, rise: 7, head: 'dragon', shields: 10, oars: 7, mast: { h: 36, w: 30, sail: 24, z: 2 } },
  seats: [[0, 5, 36], [4, 5, 26], [-4, 5, 26], [4, 5, 14], [-4, 5, 14], [4, 5, -10], [-4, 5, -10], [4, 5, -22], [-4, 5, -22], [0, 5, -32]],
  paint: { paint: '#a8161c', sail: ['#ece4d2', '#b8262a'], deck: '#a87a4a', shields: ['red_white', 'raven'] },
});

export const SHIPS = [faering, knarr, longship];

/** Everything here that has a model, for the build. */
export const MACHINES = [...SHIPS, ...FLAGS];
