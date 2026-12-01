// Pack icon: a longship with a dragon on its prow, its striped sail full and a row
// of shields along its side, on a cold northern sea under the midnight sun. Drawn
// at 32x32 and scaled up.
import { PNG } from 'pngjs';
import { hex, mix } from './texture.mjs';
import { shieldColor } from '../shields.mjs';

export function packIcon(scale = 8) {
  const N = 32;
  const px = Array.from({ length: N }, () => new Array(N));
  const sky = [hex('#1a2a4a'), hex('#5a6a9a'), hex('#e8a060')];
  for (let y = 0; y < N; y++) {
    const t = y / 22;
    const c = t < 0.6 ? mix(sky[0], sky[1], t / 0.6) : mix(sky[1], sky[2], Math.min(1, (t - 0.6) / 0.4));
    for (let x = 0; x < N; x++) px[y][x] = c;
  }
  const set = (x, y, c) => { if (y >= 0 && y < N && x >= 0 && x < N) px[y][x] = typeof c === 'string' ? hex(c) : c; };
  // The low sun on the horizon.
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - 7, y - 22) < 4 && y < 23) set(x, y, mix(hex('#fff0b0'), hex('#ffb060'), (y - 18) / 5));
  // The sea, with glints.
  for (let y = 23; y < N; y++) for (let x = 0; x < N; x++) {
    const c = mix(hex('#24507a'), hex('#0c1c34'), (y - 23) / 9);
    set(x, y, (x * 5 + y * 3) % 11 === 0 ? mix(c, hex('#f0d0a0'), 0.5) : c);
  }
  // The hull: long and low, rising to the stems.
  for (let y = 21; y <= 25; y++) {
    const inset = Math.max(0, y - 22) * 2;
    for (let x = 4 + inset; x <= 27 - inset; x++) set(x, y, y === 22 ? '#a8161c' : '#4a3020');
  }
  // The stern curling up (left) and the dragon's neck and head (right).
  for (const [x, y] of [[3, 21], [2, 20], [2, 19], [3, 18], [4, 18]]) set(x, y, '#4a3020');
  for (const [x, y] of [[28, 21], [29, 20], [29, 19], [29, 18], [30, 17], [29, 16], [30, 16], [31, 16]]) set(x, y, '#a8161c');
  set(30, 15, '#e8b830'); set(29, 15, '#e8b830'); set(30, 16, '#f0d040');
  // Shields along the side.
  for (let k = 0; k < 6; k++) {
    const cx = 7 + k * 3.4;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 1 && !(dx === 0 || dy === 0)) continue;
      set(Math.round(cx) + dx, 21 + dy, shieldColor(k % 2 ? 'raven' : 'red_white', dx / 1.6, -dy / 1.6));
    }
  }
  // The mast and the striped square sail.
  for (let y = 3; y < 20; y++) set(16, y, '#3a2416');
  for (let x = 8; x <= 24; x++) set(x, 4, '#3a2416');
  for (let y = 5; y < 18; y++) {
    const belly = Math.round(Math.sin(((y - 5) / 12) * Math.PI) * 1.2);
    for (let x = 9 - belly; x <= 23 + belly; x++) set(x, y, Math.floor((x - 9 + belly) / 2) % 2 === 0 ? '#b8262a' : '#ece4d2');
  }
  // A gilt vane at the masthead.
  set(17, 2, '#e8b830'); set(18, 2, '#e8b830'); set(17, 3, '#e8b830');

  const png = new PNG({ width: N * scale, height: N * scale });
  for (let y = 0; y < N * scale; y++) for (let x = 0; x < N * scale; x++) {
    png.data.set(px[Math.floor(y / scale)][Math.floor(x / scale)], (y * N * scale + x) * 4);
  }
  return PNG.sync.write(png);
}
