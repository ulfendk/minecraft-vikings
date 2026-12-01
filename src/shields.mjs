// The round shields: painted limewood with an iron boss and a rawhide rim. One
// design function paints them everywhere - the shield you carry (its icon and its
// 3D model in your hand), the shields on the warriors' arms, along the longship's
// rails and the ones hanging on longhouse walls - so they all agree.
//
// A design gives the colour at (u, v) on the face: the unit disc, u to the right,
// v up, (0, 0) the boss.
import { PNG } from 'pngjs';

import { hex } from './lib/texture.mjs';

const RIM = '#4a3020';
const BOSS = '#8a8e96';
const BOSS_HI = '#c8ccd2';

const angle = (u, v) => Math.atan2(v, u);

/** The painted designs (without rim and boss). */
export const SHIELD_DESIGNS = {
  // Red and white quarters, the classic.
  red_white: (u, v) => ((u >= 0) === (v >= 0) ? '#b8262a' : '#ece4d2'),
  // A white swirl of three arms on blue.
  swirl: (u, v) => {
    const r = Math.hypot(u, v), a = angle(u, v);
    const arm = ((a + r * 4.2) / (Math.PI * 2 / 3)) % 1;
    return (arm + 1) % 1 < 0.34 ? '#ece4d2' : '#24508a';
  },
  // Odin's raven, black on yellow.
  raven: (u, v) => (inRaven(u * 1.1, v * 1.1) ? '#161414' : '#e0b030'),
  // A yellow cross on green.
  green_cross: (u, v) => (Math.abs(u) < 0.16 || Math.abs(v) < 0.16 ? '#e8c040' : '#2e6a36'),
  // The raiders': black and red in eight wedges.
  raider: (u, v) => (Math.floor(((angle(u, v) + Math.PI) / (Math.PI * 2)) * 8) % 2 === 0 ? '#161414' : '#8a1418'),
  // Scales of the Midgard Serpent, green and gleaming.
  serpent: (u, v) => {
    const row = Math.floor((v + 1) * 5), col = Math.floor((u + 1) * 5 + (row % 2) * 0.5);
    const fu = (u + 1) * 5 + (row % 2) * 0.5 - col, fv = (v + 1) * 5 - row;
    return fv < 0.25 || Math.abs(fu - 0.5) > 0.42 ? '#1a4a3a' : fv > 0.7 ? '#5aa070' : '#2e6a4a';
  },
  // Bare limewood, unpainted.
  plain: (u, v) => (Math.round((u + 1) * 7) % 3 === 0 ? '#b88a56' : '#c89a64'),
};

/** A raven with spread wings, facing right, in the unit disc. */
function inRaven(u, v) {
  const body = ((u + 0.05) / 0.42) ** 2 + ((v + 0.05) / 0.2) ** 2 < 1;
  const head = Math.hypot(u - 0.42, v - 0.12) < 0.14;
  const beak = u > 0.5 && u < 0.72 && Math.abs(v - 0.1 + (u - 0.5) * 0.3) < 0.05 * (1 - (u - 0.5) / 0.22) + 0.01;
  // Wing: up and back from the shoulders, its trailing edge in three fingers.
  const wing = v > 0 && v < 0.75 && u > -0.45 + v * 0.1 && u < 0.18 - v * 0.35 && !(v > 0.5 && Math.floor((u + 1) * 12) % 2 === 0);
  const tail = u < -0.3 && u > -0.75 && Math.abs(v + 0.12 + (u + 0.3) * 0.35) < 0.1 + (-0.3 - u) * 0.25;
  const legs = v < -0.2 && v > -0.45 && (Math.abs(u - 0.02) < 0.03 || Math.abs(u - 0.14) < 0.03);
  return body || head || beak || wing || tail || legs;
}

/** The whole face: rim, boss and the painted design. */
export function shieldColor(design, u, v) {
  const r = Math.hypot(u, v);
  if (r > 0.88) return RIM;
  if (r < 0.2) return u + v > 0.12 ? BOSS_HI : BOSS;
  return SHIELD_DESIGNS[design](u, v);
}

/**
 * A texture layer painting a design on the front (and back) of shield cubes centred
 * at (cx, cy) with radius r pixels, facing -z (the front of a model).
 */
export const shieldLayer = (design, { cx, cy, r, axis = 'z' }) => (c, { p, face }) => {
  const sideways = axis === 'x';
  const front = sideways ? face === 'left' || face === 'right' : face === 'front' || face === 'back';
  if (!front) return hex(RIM);
  const u = sideways ? (p[2] - cx) / r : (p[0] - cx) / r;
  return hex(shieldColor(design, u, (p[1] - cy) / r));
};

/**
 * A round shield made of cubes: rows of a disc `r` pixels across the middle, one
 * pixel thick, standing in the x-y plane at z (axis 'z'), or in the z-y plane at x
 * (axis 'x', for shields along a ship's side), with the boss standing out at `out`.
 */
export function shieldCubes({ cx, cy, at, r, mat = 'shield', boss = 'boss', axis = 'z', out = -1, thick = 1 }) {
  const cubes = [];
  for (let k = -r; k < r; k++) {
    const y = k + 0.5;
    const half = Math.round(Math.sqrt(Math.max(0, r * r - y * y)));
    if (!half) continue;
    if (axis === 'z') cubes.push({ origin: [cx - half, cy + k, at], size: [2 * half, 1, thick], mat });
    else cubes.push({ origin: [at, cy + k, cx - half], size: [thick, 1, 2 * half], mat });
  }
  const b = Math.max(1, Math.round(r / 4));
  if (axis === 'z') cubes.push({ origin: [cx - b / 2, cy - b / 2, out < 0 ? at - 1 : at + thick], size: [b, b, 1], mat: boss });
  else cubes.push({ origin: [out < 0 ? at - 1 : at + thick, cy - b / 2, cx - b / 2], size: [1, b, b], mat: boss });
  return cubes;
}

/** The materials a shield's cubes need, painted with `design`. */
export function shieldMaterials(design, geometry, { mat = 'shield', boss = 'boss' } = {}) {
  return {
    [mat]: { base: RIM, shading: 0.04, layers: [shieldLayer(design, geometry)] },
    [boss]: { base: BOSS, layers: [(c, { face }) => hex(face === 'front' || face === 'top' || face === 'left' ? BOSS_HI : BOSS)] },
  };
}

/** A 16 x 16 painting of a shield (the item icon, and the wall shield's texture). */
export function shieldPicture(design, { size = 16, margin = 0.5 } = {}) {
  const png = new PNG({ width: size, height: size });
  png.data.fill(0);
  const R = size / 2 - margin;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5 - size / 2) / R, v = (size / 2 - y - 0.5) / R;
      if (Math.hypot(u, v) > 1) continue;
      png.data.set(hex(shieldColor(design, u, v)), (y * size + x) * 4);
    }
  return PNG.sync.write(png);
}

/**
 * Numbers for blocking, both editions. Players block hits from the front while they
 * hold a shield up (Java: use it; Bedrock: sneak with it in either hand); a warrior
 * with a shield turns a hit from the front aside now and then.
 */
export const BLOCKING = {
  // How wide "the front" is: degrees either side of where you face.
  arc: 100,
  // The chance a warrior's shield takes a blow from the front.
  mobChance: 0.4,
  durability: 336,
  // A blocked blow wears the shield by this much per point of damage (at least 1).
  wear: 1,
};

export const SHIELD_NAMES = {
  plain: ['Round Shield', 'Rundskjold'],
  red_white: ['Red and White Shield', 'Rødt og hvidt skjold'],
  swirl: ['Swirl Shield', 'Hvirvelskjold'],
  raven: ['Raven Shield', 'Ravneskjold'],
  green_cross: ['Green Cross Shield', 'Skjold med grønt kors'],
  raider: ['Raider Shield', 'Plyndrerskjold'],
  serpent: ['Serpent Scale Shield', 'Slangeskælsskjold'],
};

/** Shields you can carry: the plain one, and the painted ones (a plain shield and dye). */
export const SHIELDS = Object.keys(SHIELD_NAMES).map((design) => ({ id: design === 'plain' ? 'round_shield' : `${design}_shield`, design }));
