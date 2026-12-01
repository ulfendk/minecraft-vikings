// Every being in the add-on, in the order they appear in the creative menu and on the website.
import { berserker, draugr, jarl, raider, shieldmaiden, warrior } from './vikings.mjs';
import { raven } from './raven.mjs';
import { idun, odin, thor } from './gods.mjs';
import { fenrir, fireGiant, frostGiant, jormungandr } from './monsters.mjs';

export const CREATURES = [warrior, shieldmaiden, jarl, raider, berserker, draugr, raven, odin, thor, idun, frostGiant, fireGiant, fenrir, jormungandr];

export const KINDS = ['hostile', 'neutral', 'passive', 'companion'];
for (const c of CREATURES) {
  if (!KINDS.includes(c.kind)) throw new Error(`${c.id}: unknown kind ${c.kind}`);
  if (c.kind === 'companion' && !c.tame) throw new Error(`${c.id}: companions need tame items`);
}
