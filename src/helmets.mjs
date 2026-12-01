// Helmets you can wear: the Viking Helmet (a spectacle helm with a nose guard - no
// horns, the Vikings never had any), the Jarl's Helmet with its gilt crest and boar,
// and the berserker's Bear Pelt. They are head armour, and the warriors wear the same
// cubes (src/creatures/vikings.mjs). Each is a small 3D model around a head in
// Bedrock player pixels: the head is the box x -4..4, y top-8..top, z -4..4, facing -z.
//
// Bedrock wears the model as an attachable bound to the player's head bone
// (tools/build.mjs); Java draws the same cubes as the item's model when it is on
// someone's head (tools/java.mjs converts them to block-model elements).
import { mottle, region } from './lib/texture.mjs';

/** The spectacle helm: a rounded iron cap, a brow band, rings round the eyes, a nose guard and mail at the back. */
export function spectacleHelm(top, { mat = 'helm', trim = 'trim', mail = 'mail', crest = false } = {}) {
  return [
    { origin: [-4.5, top - 2, -4.5], size: [9, 2, 9], mat },
    { origin: [-3.5, top, -3.5], size: [7, 1, 7], mat },
    { origin: [-0.5, top + (crest ? 1 : 0.5), -4], size: [1, crest ? 2 : 1, 8], mat: trim },
    { origin: [-4.5, top - 3, -4.5], size: [9, 1, 9], mat: trim },
    { origin: [-3.5, top - 5, -5], size: [3, 1, 1], mat: trim },
    { origin: [0.5, top - 5, -5], size: [3, 1, 1], mat: trim },
    { origin: [-0.5, top - 6, -5], size: [1, 3, 1], mat: trim },
    { origin: [-4.5, top - 8, 3.5], size: [9, 5, 1], mat: mail },
    { origin: [-4.5, top - 7, -1.5], size: [1, 4, 5], mat: mail },
    { origin: [3.5, top - 7, -1.5], size: [1, 4, 5], mat: mail },
  ];
}

/** A bear's head worn as a hood, its snout over the brow, the pelt hanging down the back. */
export function bearPelt(top, { mat = 'fur', nose = 'nose' } = {}) {
  return [
    { origin: [-4.5, top - 2, -4.5], size: [9, 3, 10], mat },
    { origin: [-2, top - 2, -7.5], size: [4, 3, 3], mat, marks: [{ face: 'front', x: 1, y: 0, w: 2, h: 1, color: '#141010' }] },
    { origin: [-1, top - 1, -8], size: [2, 1, 1], mat: nose },
    { origin: [-4, top + 1, -1], size: [2, 2, 1], mat },
    { origin: [2, top + 1, -1], size: [2, 2, 1], mat },
    { origin: [-4.5, top - 13, 4.5], size: [9, 11, 1], mat },
    // Paws over the shoulders.
    { origin: [-6.5, top - 9, -2], size: [2, 2, 4], mat },
    { origin: [4.5, top - 9, -2], size: [2, 2, 4], mat },
  ];
}

const TOP = 32;
const head = (cubes) => ({ bones: [{ name: 'head', pivot: [0, 24, 0], cubes }] });

const IRON = { base: '#9a9ea6', layers: [mottle(0.08)] };
const MAIL = { base: '#6a6e76', layers: [region('#3e4048', ({ i, j }) => (i + j) % 2 === 0)] };
export const HELM_MATERIALS = {
  helm: IRON,
  trim: { base: '#5a5e66', layers: [mottle(0.06)] },
  mail: MAIL,
};
export const JARL_MATERIALS = {
  helm: { base: '#b0b4bc', layers: [mottle(0.06)] },
  trim: { base: '#e0b030', layers: [mottle(0.08)] },
  mail: MAIL,
  boar: { base: '#e0b030', layers: [mottle(0.1)] },
};
export const FUR_MATERIALS = {
  fur: { base: '#4a3020', layers: [mottle(0.2, { scale: 2 })] },
  nose: '#141010',
};

/** A little gilt boar on the crest of the jarl's helmet. */
export const boar = (top) => [
  { origin: [-0.5, top + 3, -2], size: [1, 2, 4], mat: 'boar' },
  { origin: [-0.5, top + 3.5, -3], size: [1, 1, 1], mat: 'boar' },
];

export const HELMETS = {
  viking_helmet: { name: 'Viking Helmet', armor: 2, model: head(spectacleHelm(TOP)), materials: HELM_MATERIALS },
  jarls_helmet: { name: "Jarl's Helmet", armor: 3, model: head([...spectacleHelm(TOP, { crest: true }), ...boar(TOP)]), materials: JARL_MATERIALS },
  bear_pelt: { name: 'Bear Pelt', armor: 2, model: head(bearPelt(TOP)), materials: FUR_MATERIALS },
};
