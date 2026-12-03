// The sea model (src/lib/sea.mjs): wind, sailing, rowing, steering, floating.
// (The færing is rowed; the knarr and the longship sail.)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { compass, initial, pointOfSail, step, wind, wrap, yawTo } from '../src/lib/sea.mjs';
import { faering as rowboat, knarr as sloop, longship as galleon } from '../src/vessels.mjs';

const afloat = (w = { yaw: 0, strength: 1 }) => ({ floating: true, inWater: false, grounded: false, wind: w });
const run = (ship, input, ticks, env = afloat(), s = initial(0)) => {
  let r;
  for (let t = 0; t < ticks; t++) {
    r = step(s, input, ship.sea, env);
    s = r.state;
  }
  return { s, r };
};

test('the wind veers and stays in range', () => {
  for (let t = 0; t < 300000; t += 7919) {
    const w = wind(t);
    assert.ok(w.yaw >= 0 && w.yaw < 360 && w.strength >= 0.6 && w.strength <= 1, JSON.stringify(w));
  }
  assert.notEqual(wind(0).yaw, wind(24000).yaw);
});

test('a ship sails fastest off the wind and slowly into it, but never stops', () => {
  assert.ok(pointOfSail(90, 0) > pointOfSail(0, 0) - 0.2);
  assert.ok(pointOfSail(180, 0) < pointOfSail(90, 0));
  assert.ok(pointOfSail(180, 0) >= 0.2);
});

test('W hoists sail and the sloop gets going; S takes it in', () => {
  const { s } = run(sloop, { fwd: 1, side: 0 }, 200);
  assert.equal(s.sail, 1);
  assert.ok(s.speed > sloop.sea.top * 0.7, `speed ${s.speed}`);
  const slowed = run(sloop, { fwd: -1, side: 0 }, 200, afloat(), s).s;
  assert.ok(slowed.speed < s.speed * 0.1, `still sailing at ${slowed.speed}`);
});

test('a rowboat needs no wind, and backs with S', () => {
  const ahead = run(rowboat, { fwd: 1, side: 0 }, 100, afloat({ yaw: 180, strength: 0.6 })).s;
  assert.ok(ahead.speed > rowboat.sea.top * 0.9);
  const back = run(rowboat, { fwd: -1, side: 0 }, 100).s;
  assert.ok(back.speed < 0);
});

test('A turns left (towards east when heading south), and big ships turn slower', () => {
  const s = run(sloop, { fwd: 1, side: 1 }, 30).s;
  assert.ok(s.yaw < 0, `yaw ${s.yaw}`);
  const g = run(galleon, { fwd: 1, side: 1 }, 30).s;
  assert.ok(Math.abs(g.yaw) < Math.abs(s.yaw));
});

test('heading south moves +z', () => {
  const { r } = run(sloop, { fwd: 1, side: 0 }, 100);
  assert.ok(r.vz > 0 && Math.abs(r.vx) < 1e-6);
});

test('floating, sinking, rising and running aground', () => {
  assert.equal(step(initial(), {}, sloop.sea, afloat()).vy, 0);
  assert.ok(step(initial(), {}, sloop.sea, { ...afloat(), floating: false, inWater: true }).vy > 0);
  assert.ok(step(initial(), {}, sloop.sea, { ...afloat(), floating: false }).vy < 0);
  const moving = run(sloop, { fwd: 1, side: 0 }, 200).s;
  const beached = step(moving, { fwd: 1 }, sloop.sea, { ...afloat(), floating: false, grounded: true }).state;
  assert.ok(beached.speed < moving.speed * 0.85);
});

test('land under the bow stops her dead; she can still back off it', () => {
  const going = run(sloop, { fwd: 1, side: 0 }, 200).s;
  const hit = step(going, { fwd: 1 }, sloop.sea, { ...afloat(), ahead: true }).state;
  assert.equal(hit.speed, 0);
  const back = step({ ...hit, sail: 0 }, { fwd: -1 }, sloop.sea, { ...afloat(), ahead: true }).state;
  assert.ok(back.speed < 0, 'she cannot back away from the shore');
  assert.equal(step(back, { fwd: -1 }, sloop.sea, { ...afloat(), astern: true }).state.speed, 0);
});

test('every ship feels for land as far as its hull reaches', () => {
  for (const ship of [rowboat, sloop, galleon]) assert.ok(ship.reach > 1 && ship.reach < 10, `${ship.id}: ${ship.reach}`);
});
