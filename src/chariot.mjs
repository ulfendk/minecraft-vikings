// Thor's goat chariot: a two-wheeled chariot of oak and bronze, pulled by his two
// goats, Tanngrisnir and Tanngnjóstr (part of its model). It flies, the same way as
// Santa's sleigh in our Christmas mod: walk forward and it goes where you look.
import { horn } from './lib/giant.mjs';
import { legs4 } from './lib/parts.mjs';
import { fur, mottle, region, underside } from './lib/texture.mjs';

const r = (n) => Math.round(n * 100) / 100;

/** A goat facing -z: shaggy, bearded, with horns sweeping back. */
function goat() {
  const hornCubes = (side) => horn([side * 2, 22, -12], side, { segments: 3, size: 2, rise: 1, out: 1, back: 2.5, mat: 'horn' });
  return [
    { name: 'body', parent: 'root', pivot: [0, 13, 0], cubes: [{ origin: [-4, 9, -9], size: [8, 8, 17], mat: 'hide' }] },
    {
      name: 'head', parent: 'body', pivot: [0, 15, -8],
      cubes: [
        { origin: [-2, 13, -11], size: [4, 6, 4], mat: 'hide' },
        { origin: [-2.5, 17, -15], size: [5, 5, 6], mat: 'hide', marks: [{ face: 'left', x: 1, y: 1, color: '#2a1e10' }, { face: 'right', x: 4, y: 1, color: '#2a1e10' }] },
        { origin: [-1.5, 17, -18], size: [3, 3, 3], mat: 'muzzle' },
        { origin: [-1, 13, -16], size: [2, 4, 1], mat: 'beard' },
        { origin: [2.5, 20, -12], size: [2, 1, 1], mat: 'hide' },
        { origin: [-4.5, 20, -12], size: [2, 1, 1], mat: 'hide' },
        ...hornCubes(1),
        ...hornCubes(-1),
      ],
    },
    { name: 'tail', parent: 'body', pivot: [0, 16, 8], rotation: [-40, 0, 0], cubes: [{ origin: [-1, 15, 7.5], size: [2, 3, 1], mat: 'hide' }] },
    ...legs4({ x: 4, front: -8, back: 5, w: 2, d: 2, h: 9, foot: 1, mat: 'leg', footMat: 'hoof', parent: 'body' }),
  ];
}

/** A goat of the team: moved to `[dx, 0, dz]`, its bones prefixed, a bronze collar on. */
function harnessed(prefix, dx, dz) {
  const move = ([x, y, z]) => [x + dx, y, z + dz];
  return goat().map((b) => ({
    ...b,
    name: `${prefix}${b.name}`,
    parent: b.parent === 'root' ? 'chariot' : `${prefix}${b.parent}`,
    pivot: move(b.pivot),
    cubes: [
      ...(b.cubes ?? []).map((c) => ({ ...c, origin: move(c.origin), ...(c.pivot ? { pivot: move(c.pivot) } : {}) })),
      ...(b.name === 'body' ? [{ origin: move([-4.5, 14, -9.5]), size: [9, 2, 1], mat: 'bronze' }] : []),
    ],
  }));
}

/** Wheels, floor, the curved front and the shaft (the chariot faces -z). */
function chariotCubes() {
  const cubes = [];
  for (const x of [9, -11]) {
    cubes.push(
      // A spoked wheel: rim and hub.
      { origin: [x, 0, -6], size: [2, 2, 12], mat: 'bronze' },
      { origin: [x, 10, -6], size: [2, 2, 12], mat: 'bronze' },
      { origin: [x, 2, -8], size: [2, 8, 2], mat: 'bronze' },
      { origin: [x, 2, 6], size: [2, 8, 2], mat: 'bronze' },
      { origin: [x, 5, -1], size: [2, 2, 2], mat: 'bronze' },
      { origin: [x + 0.5, 2, -0.5], size: [1, 8, 1], mat: 'wood' },
      { origin: [x + 0.5, 5.5, -6], size: [1, 1, 12], mat: 'wood' },
    );
  }
  cubes.push(
    { origin: [-9, 5, -8], size: [18, 2, 18], mat: 'wood' },
    // The curved front and low sides, painted, with bronze edges.
    { origin: [-9, 7, -10], size: [18, 10, 2], mat: 'paint' },
    { origin: [-9, 17, -10], size: [18, 1, 2], mat: 'bronze' },
    { origin: [-9, 7, -8], size: [2, 7, 16], mat: 'paint' },
    { origin: [7, 7, -8], size: [2, 7, 16], mat: 'paint' },
    { origin: [-7, 7, 3], size: [14, 3, 6], mat: 'seat' },
    // The shaft to the goats, and the yoke.
    { origin: [-0.5, 11, -28], size: [1, 1, 18], mat: 'wood' },
    { origin: [-7, 13, -28], size: [14, 1, 1], mat: 'bronze' },
  );
  return cubes;
}

const LEGS = ['leg_fl', 'leg_fr', 'leg_bl', 'leg_br'];
const TEAM = ['g1_', 'g2_'];

function swing(length, amp, offset, n = 8) {
  const out = {};
  for (let k = 0; k <= n; k++) out[r((k / n) * length).toFixed(2)] = [r(amp * Math.sin(((k / n) + offset) * Math.PI * 2)), 0, 0];
  return out;
}

export const chariot = {
  id: 'goat_chariot',
  name: "Thor's Goat Chariot",
  size: [1.4, 1.1],
  health: 30,
  // Blocks per tick in the air, and how quickly it gets there.
  airSpeed: 1.0,
  ease: 0.12,
  // Seats in blocks: the driver in front, a passenger behind.
  seats: [[0, 0.5, -0.1], [0, 0.5, 0.4]],
  model: {
    bones: [
      { name: 'root', pivot: [0, 0, 0] },
      { name: 'chariot', parent: 'root', pivot: [0, 0, 0], cubes: chariotCubes() },
      ...harnessed('g1_', 5, -36),
      ...harnessed('g2_', -5, -36),
    ],
  },
  materials: {
    hide: { base: '#8a7a68', layers: [fur(0.2), mottle(0.1), underside('#d8d0c0', { y: 11 })] },
    muzzle: { base: '#d8d0c0', layers: [mottle(0.08)] },
    beard: { base: '#e8e0d0', layers: [fur(0.2)] },
    horn: { base: '#4a3a2a', layers: [mottle(0.1), region('#6a5a48', ({ p }) => Math.round(p[1]) % 2 === 0)] },
    leg: { base: '#7a6a58', layers: [fur(0.15)] },
    hoof: '#2a2018',
    bronze: { base: '#c8902a', layers: [mottle(0.08)] },
    wood: { base: '#7a5230', layers: [mottle(0.1)] },
    paint: { base: '#9a1a1a', layers: [mottle(0.06), region('#e8b830', ({ face, j, fh }) => face !== 'top' && face !== 'bottom' && (j === 1 || j === fh - 2))] },
    seat: { base: '#4a3a2a', layers: [mottle(0.15)] },
  },
  anims: {
    idle: {
      loop: true, animation_length: 4,
      bones: Object.fromEntries(TEAM.flatMap((t, k) => [
        [`${t}head`, { rotation: { '0.0': [0, 0, 0], [k ? '1.5' : '1.0']: [10, 0, 0], [k ? '2.5' : '2.0']: [0, 0, 0], '4.0': [0, 0, 0] } }],
        [`${t}tail`, { rotation: { '0.0': [-40, 0, 0], '0.5': [-40, 0, 20], '1.0': [-40, 0, 0], '4.0': [-40, 0, 0] } }],
      ])),
    },
    move: {
      loop: true, animation_length: 0.5,
      bones: {
        chariot: { rotation: { '0.0': [0, 0, -1], '0.25': [0, 0, 1], '0.5': [0, 0, -1] } },
        ...Object.fromEntries(TEAM.flatMap((t, k) => [
          ...LEGS.map((leg) => [`${t}${leg}`, { rotation: swing(0.5, leg[4] === 'f' ? 45 : -40, (leg.endsWith('r') ? 0.1 : 0) + k * 0.25) }]),
          [`${t}head`, { rotation: swing(0.5, 8, k * 0.25) }],
        ])),
      },
    },
  },
};
