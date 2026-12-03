// The sea model, shared by both editions: the wind, how a ship sails (or is rowed),
// turns and floats. The Bedrock scripts import this file as scripts/sea.js (the build
// copies it), and java/.../Sea.java is a line-for-line port, checked against
// fixtures this file writes (tools/java.mjs: data/vikings/sea_fixtures.json).
//
// Units: blocks and ticks; yaw in degrees the Minecraft way (0 = south, +z; 90 = west).

const DEG = Math.PI / 180;

/** Tidy rounding so both editions agree to the last digit in the fixtures. */
export const round = (n, d = 6) => Math.round(n * 10 ** d) / 10 ** d;

/**
 * The wind at a game time (ticks): the direction it blows *towards* (yaw) and its
 * strength (0.6 to 1). It veers slowly round the compass, once every three days,
 * with gusts on top.
 */
export function wind(time) {
  const t = Number(time % 7_200_000);
  const yaw = (((t / 72000) * 360 + 25 * Math.sin(t / 1900)) % 360 + 360) % 360;
  const strength = 0.8 + 0.2 * Math.sin(t / 1300) * Math.cos(t / 3100);
  return { yaw: round(yaw), strength: round(strength) };
}

/** Wrap an angle to -180..180. */
export const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/**
 * How well a ship heading `yaw` sails in a wind blowing towards `windYaw`: best
 * with the wind on the quarter, good running before it, poor close-hauled and
 * slow (but never stopped: it tacks) right into the wind.
 */
export function pointOfSail(yaw, windYaw) {
  const off = Math.abs(wrap(yaw - windYaw)); // 0 = wind from astern, 180 = head to wind
  if (off <= 45) return 0.85 + (off / 45) * 0.15;
  if (off <= 110) return 1;
  return Math.max(0.2, 1 - ((off - 110) / 70) * 0.8);
}

/** A ship at rest, heading `yaw`. */
export const initial = (yaw = 0) => ({ yaw: round(yaw), speed: 0, sail: 0, vy: 0 });

/**
 * One tick. `s`: { yaw, speed, sail (0..1), vy }. `input`: { fwd: -1/0/1, side: -1/0/1 (1 = left) }.
 * `spec`: the ship's sea numbers { top, accel, turn, rowed, reverse }.
 * `env`: { floating, inWater, grounded, ahead, astern, wind: { yaw, strength } }:
 *   floating - its waterline is at the surface (water just under it)
 *   inWater  - pushed under: it rises
 *   grounded - on land (a beached ship barely moves)
 *   ahead / astern - land under the bow / the stern: she stops dead rather than run
 *            her hull (and the crew sitting there) into it
 * Returns the next state and the velocity { vx, vy, vz }.
 */
export function step(s, input, spec, env) {
  const fwd = input.fwd ?? 0, side = input.side ?? 0;
  let { yaw, speed, sail } = s;
  let target;
  if (spec.rowed) {
    sail = fwd > 0 ? 1 : fwd < 0 ? -spec.reverse : 0;
    target = spec.top * sail;
  } else {
    // W hoists more sail, S takes it in; with the sails furled, S backs it slowly.
    sail = Math.min(1, Math.max(0, sail + fwd * 0.02));
    const w = env.wind;
    target = spec.top * sail * pointOfSail(yaw, w.yaw) * w.strength;
    if (sail === 0 && fwd < 0) target = -spec.top * spec.reverse;
  }
  if (env.grounded && !env.floating) target = 0;
  const accel = env.grounded && !env.floating ? 0.2 : spec.accel;
  speed += (target - speed) * accel;
  if (Math.abs(speed) < 0.0005 && target === 0) speed = 0;
  if ((env.ahead && speed > 0) || (env.astern && speed < 0)) speed = 0;
  // A ship turns with its rudder: hardly at all when still, best at speed.
  const steer = 0.25 + 0.75 * Math.min(1, Math.abs(speed) / spec.top);
  yaw = wrap(yaw - side * spec.turn * steer * (speed < 0 ? -1 : 1));
  let vy;
  if (env.inWater) vy = Math.min(0.06, s.vy + 0.02);
  else if (env.floating || env.grounded) vy = 0;
  else vy = Math.max(-0.6, s.vy - 0.04);
  const vx = -Math.sin(yaw * DEG) * speed, vz = Math.cos(yaw * DEG) * speed;
  return { state: { yaw: round(yaw), speed: round(speed), sail: round(sail), vy: round(vy) }, vx: round(vx), vy: round(vy), vz: round(vz) };
}

/** Speed shown on the HUD: blocks/tick -> km/h (a block a second is 3.6 km/h). */
export const kmh = (bpt) => Math.round(Math.abs(bpt) * 72);

/** 8-point compass name for a direction to travel (yaw). */
export function compass(yaw) {
  const names = ['s', 'sw', 'w', 'nw', 'n', 'ne', 'e', 'se'];
  return names[Math.round((((yaw % 360) + 360) % 360) / 45) % 8];
}

/** The yaw of the direction from (x0, z0) to (x1, z1). */
export const yawTo = (x0, z0, x1, z1) => round(Math.atan2(-(x1 - x0), z1 - z0) / DEG);

/**
 * The points to feel for land at: `reach` blocks ahead of (dir 1) or behind (dir -1) a
 * ship at (x, z) heading `yaw`, and half way there; each at its waterline and a block up.
 */
export function hullPoints(x, y, z, yaw, reach, dir) {
  const fx = -Math.sin(yaw * DEG) * dir, fz = Math.cos(yaw * DEG) * dir;
  const out = [];
  for (const k of [0.55, 1]) for (const dy of [0.3, 1.3]) out.push({ x: x + fx * reach * k, y: y + dy, z: z + fz * reach * k });
  return out;
}
