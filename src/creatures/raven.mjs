// The Raven, one of Odin's two. Tame it with rotten flesh; then it follows you, sits
// when told, rides on your shoulder (sneak and use it), and croaks a warning when
// something hostile comes near.
import { parrotAnims } from '../lib/anim.mjs';
import { mottle, region } from '../lib/texture.mjs';

const BLACK = '#18181e';
const SHEEN = '#2a3448';
const model = {
  bones: [
    { name: 'root', pivot: [0, 0, 0] },
    { name: 'body', parent: 'root', pivot: [0, 3, 0], rotation: [-8, 0, 0], cubes: [{ origin: [-2, 3, -2.5], size: [4, 5, 6], mat: 'body' }] },
    {
      name: 'head', parent: 'body', pivot: [0, 8, -1.5],
      cubes: [
        { origin: [-1.5, 7, -5], size: [3, 3, 3], mat: 'head', marks: [
          { face: 'left', x: 0, y: 1, color: '#3a3020' }, { face: 'right', x: 2, y: 1, color: '#3a3020' },
        ] },
        // The heavy beak.
        { origin: [-0.5, 7.5, -7.5], size: [1, 2, 3], mat: 'beak' },
      ],
    },
    { name: 'wing_l', parent: 'body', pivot: [2, 7.5, -1], cubes: [{ origin: [2, 3.5, -2], size: [1, 4, 7], mat: 'wing' }] },
    { name: 'wing_r', parent: 'body', pivot: [-2, 7.5, -1], cubes: [{ origin: [-3, 3.5, -2], size: [1, 4, 7], mat: 'wing' }] },
    { name: 'tail', parent: 'body', pivot: [0, 4.5, 3.5], rotation: [12, 0, 0], cubes: [{ origin: [-1.5, 4, 3.5], size: [3, 1, 5], mat: 'tail' }] },
    { name: 'leg_l', parent: 'root', pivot: [1, 3, 0], cubes: [{ origin: [0.5, 0, -0.5], size: [1, 3, 1], mat: 'leg' }] },
    { name: 'leg_r', parent: 'root', pivot: [-1, 3, 0], cubes: [{ origin: [-1.5, 0, -0.5], size: [1, 3, 1], mat: 'leg' }] },
  ],
};

export const raven = {
  id: 'raven',
  name: 'Raven',
  kind: 'companion',
  size: [0.5, 0.7],
  health: 8,
  speed: 0.3,
  followRange: 16,
  xp: 2,
  tame: { items: ['rotten_flesh'], chance: 0.34 },
  shoulder: true,
  power: 'lookout',
  lookout: { radius: 12, cooldown: 8 },
  traits: { noFall: true },
  spawn: [{ biomes: ['taiga', 'snowy', 'forest'], placement: 'day', weight: 5, group: [1, 2] }],
  loot: [{ item: 'feather', min: 1, max: 2 }],
  sounds: { ambient: 'mob.parrot.idle', hurt: 'mob.parrot.hurt', death: 'mob.parrot.death', step: 'mob.parrot.step', pitch: [0.45, 0.55], interval: 9 },
  egg: [BLACK, '#3a4a6a'],
  model,
  materials: {
    body: { base: BLACK, layers: [mottle(0.1), region(SHEEN, ({ face, p }) => face === 'top' && Math.round(p[2]) % 2 === 0)] },
    head: { base: BLACK, layers: [mottle(0.08)] },
    beak: '#2a2a30',
    wing: { base: BLACK, layers: [mottle(0.1), region(SHEEN, ({ p }) => Math.round(p[2]) % 2 === 0 && p[1] > 5)] },
    tail: { base: BLACK, layers: [mottle(0.1)] },
    leg: '#2a2a30',
  },
  anims: parrotAnims(),
};
