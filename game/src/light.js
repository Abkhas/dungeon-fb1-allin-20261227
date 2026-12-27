// The light: the one system the whole game bends around. The lantern's radius is the hero's reach
// in the fight, how much of the floor is remembered, and what keeps monsters from healing. The mask
// painted here is what the renderer uses to punch light out of the dark: the cone shape of the
// equipped lens, the monster glows, the glints of loot, and the boss's own glow.
//
// Nothing here reads the DOM; it paints a canvas the renderer passes in, so the geometry stays
// testable and the simulation can ask lit() without touching a browser.

import { LIGHT, TILE } from './config.js';
import { DIRS } from './tiles.js';

/** A run's light state: the lantern's radius in tiles, its arc in radians, and where the cone points. */
export function createLight() {
  return {
    radius: LIGHT.radius,
    reach: LIGHT.radius,
    arc: 0.95,
    aim: 0,
    px: 8,
    py: 13,
    ox: 0,
    oy: 0,
    scale: 1,
    flat: 1,
    flicker: 1,
    theft: 0,
    theftRadius: 0,
    shown: LIGHT.radius,
  };
}

/**
 * The radius the lantern shows this frame: the equipped light, minus what the boss ate, plus a
 * small flicker so the edge breathes. This is the number the HUD's big counter and the cone on
 * the floor both read, so they never disagree.
 */
export function lightRadius(light, loadout, oil, tank) {
  const ratio = tank > 0 ? Math.max(0, Math.min(1, oil / tank)) : 0;
  const floor = LIGHT.radiusMin / LIGHT.radius;
  const oilScale = floor + (1 - floor) * Math.pow(ratio, 0.62);
  const base = LIGHT.radius * oilScale * loadout.radius;
  const eaten = light.theftRadius;
  const r = Math.max(LIGHT.radiusMin, base - eaten) * light.flicker;
  light.radius = r;
  light.reach = r;
  light.arc = loadout.arc;
  return r;
}

/** The light's warmth at a world position: 1 in the bright middle of the cone, 0 in the dark. */
export function litAt(light, px, py) {
  const dx = px - light.px;
  const dy = py - light.py;
  const d = Math.sqrt(dx * dx + dy * dy) / TILE;
  const r = light.radius;
  if (d > r + LIGHT.edge) return 0;
  const dist = 1 - Math.max(0, (d - r * 0.7) / (r * 0.3 + LIGHT.edge));
  if (light.arc >= 6.2) return dist;
  const angle = Math.atan2(dy, dx);
  let delta = angle - light.aim;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const half = light.arc / 2;
  if (Math.abs(delta) > half) return 0;
  const arc = 1 - Math.pow(Math.abs(delta) / half, 4);
  return dist * arc;
}

/** The four cones (a split lens) as centre angles: one for a plain lens, several for a split one. */
export function coneAngles(light, split, spread) {
  const n = Math.max(1, split | 0);
  if (n === 1) return [light.aim];
  const out = [];
  const step = spread / (n - 1);
  const start = light.aim - spread / 2;
  for (let i = 0; i < n; i += 1) out.push(start + step * i);
  return out;
}

/**
 * Paint the dark over the room and cut the lantern out of it, with the lens's own shape. `ctx` is
 * a context already transformed to room-local pixels (1 unit = TILE px). `glows` are points to
 * leave a little light around (monster eyes, loot glints, the boss).
 */
export function paintDarkness(ctx, room, light, loadout, glows, now) {
  const r = light.radius;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const dark = `rgba(4, 6, 10, ${0.47 - 0.08 * loadout.bright})`;
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // The room's walls stay a little visible even in the dark: the room is still there.
  ctx.setTransform(light.scale, 0, 0, light.scale * light.flat, light.ox, light.oy);
  const px = light.px;
  const py = light.py;
  const angles = coneAngles(light, loadout.split, loadout.spread);
  const edge = LIGHT.edge;
  ctx.globalCompositeOperation = 'destination-out';
  for (const angle of angles) {
    const grad = ctx.createRadialGradient(px, py, r * 0.1, px, py, r + edge);
    grad.addColorStop(0, 'rgba(0,0,0,0.94)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.86)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    if (light.arc >= 6.2) {
      ctx.beginPath();
      ctx.arc(px, py, r + edge, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const half = light.arc / 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, r + edge, angle - half, angle + half);
      ctx.closePath();
      ctx.fill();
    }
  }
  // A small ring around the hero's feet, so the hero is never lost in a narrow cone.
  const foot = ctx.createRadialGradient(px, py, 0.15, px, py, 1.1);
  foot.addColorStop(0, 'rgba(0,0,0,0.8)');
  foot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = foot;
  ctx.beginPath();
  ctx.arc(px, py, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Glows: eyes in the dark, loot glints, the boss's own light.
  for (const g of glows) {
    const gx = g.x;
    const gy = g.y;
    const gr = Math.max(0.16, g.r);
    const gg = ctx.createRadialGradient(gx, gy, 1, gx, gy, gr);
    gg.addColorStop(0, `rgba(0,0,0,${Math.min(0.9, g.a)})`);
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

/** The glow points a room has this frame: monster eyes, loot glints, trap pins, boss aura. */
export function collectGlows(room, light, now) {
  const glows = [];
  for (const m of room.monsters) {
    if (m.dead > 0) continue;
    const d = Math.hypot(m.x - light.px, m.y - light.py);
    if (d < light.radius + 2.5) continue;
    const eye = m.elite ? 0.5 : 0.28;
    glows.push({ x: m.x, y: m.y, r: 0.55, a: eye });
  }
  for (const l of room.loot) {
    if (l.taken) continue;
    glows.push({ x: l.x, y: l.y, r: 0.38, a: 0.22 });
  }
  if (room.boss && room.boss.hp > 0) glows.push({ x: room.boss.x, y: room.boss.y, r: 1.6, a: 0.4 });
  return glows;
}

/** The dir index pointing from one room to another, for the door glow on the far wall. */
export function dirToward(from, to) {
  const dx = to.gx - from.gx;
  const dy = to.gy - from.gy;
  for (let i = 0; i < DIRS.length; i += 1) if (DIRS[i].x === dx && DIRS[i].y === dy) return i;
  return 0;
}
