// Renders every being and thing (rest pose from several sides, moving, attacking)
// into build/preview/<id>.png, plus build/preview/sheet.png with the crew side by
// side at the same scale, and build/preview/hats.png with the hats.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build, buildHats } from './build.mjs';
import { render, sheet } from './render.mjs';
import { NS } from '../src/lib/constants.mjs';
import { MACHINES } from '../src/vessels.mjs';

const OUT = 'build/preview';
const { creatures, models } = await build({ quiet: true });
await mkdir(OUT, { recursive: true });

for (const m of [...creatures, ...MACHINES]) {
  const { geo, texture, animations } = models[m.id];
  const get = (n) => animations.animations[`animation.${NS}.${m.id}.${n}`];
  const moving = get('walk') ?? get('sail') ?? get('wave');
  const views = [
    render(geo.geometry, texture, { yaw: 35 }),
    render(geo.geometry, texture, { yaw: 215 }),
    render(geo.geometry, texture, { yaw: 90, pitch: 5 }),
    render(geo.geometry, texture, { yaw: 35, anim: moving, time: 0.3 }),
    render(geo.geometry, texture, { yaw: 35, anim: get('attack') ?? get('furled') ?? get('fire') ?? get('idle'), time: 0.3 }),
    render(geo.geometry, texture, { yaw: 0, pitch: 10, anim: get(m.anims?.cast ? 'cast' : m.anims?.squawk ? 'squawk' : 'idle'), time: 0.4 }),
  ];
  await writeFile(join(OUT, `${m.id}.png`), sheet(views, { cols: 3 }));
}

// The crew at the same scale, standing on the ground: 3 screen pixels per model pixel.
const scale = 3;
const cell = Math.ceil(2.4 * 16 * scale * 1.15);
const side = (id) => render(models[id].geo.geometry, models[id].texture, { size: cell, scale, floor: true, yaw: 35 });
await writeFile(join(OUT, 'sheet.png'), sheet(creatures.map((m) => m.id).map(side), { cols: 5, cell }));
const hats = buildHats();
await writeFile(join(OUT, 'hats.png'), sheet(Object.values(hats).map((h) => render(h.geo.geometry, h.texture, { yaw: 35, pitch: 20 })), { cols: 4 }));
console.log(`Wrote previews to ${OUT}/`);
