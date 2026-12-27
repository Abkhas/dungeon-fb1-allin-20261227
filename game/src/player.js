// The hero: a body of light with a lantern on one arm. Position lives in room-local tiles, so the
// light's reach, the swing's arc and the floor tiles all speak one unit. The swing is a small
// state machine: a short wind-up, an instant hit that lands where the mouse points, then recovery.
// Everything the fight reads (reach, arc, damage, burn, armour) comes from the four relic slots,
// merged here each step so a swap changes the very next swing.

import { HERO, LIGHT } from './config.js';
import { relicById, resolveLoadout, START_LOADOUT } from './relics.js';

/** Build the hero at the start of a run, with the plain Fan Lens and plain oil. */
export function createPlayer() {
  return {
    x: 8,
    y: 12,
    vx: 0,
    vy: 0,
    aim: -Math.PI / 2,
    hp: HERO.hp,
    maxHp: HERO.hp,
    oil: LIGHT.capacity,
    tank: LIGHT.capacity,
    years: HERO.years,
    loadout: {
      lens: relicById(START_LOADOUT[0]),
      oil: relicById(START_LOADOUT[1]),
      charm: null,
      key: null,
    },
    inventory: [],
    swing: { phase: 'idle', t: 0, angle: 0, reach: 0, arc: 0, split: 1, spread: 0, landed: false },
    iframes: 0,
    dashT: 0,
    dashCd: 0,
    dashX: 0,
    dashY: 0,
    hurtFlash: 0,
    walk: 0,
    alive: true,
    stats: { kills: 0, loot: 0, doors: 0, darkKills: 0, brightKills: 0, elapsed: 0 },
  };
}

/** The merged relic numbers for the current slots. Cheap: four small objects. */
export function heroLoadout(player) {
  return resolveLoadout(player.loadout);
}

/** The hero's speed in tiles a second, with the charm and the swing's drag. */
export function heroSpeed(player, loadout) {
  const swinging = player.swing.phase === 'windup' || player.swing.phase === 'recover' ? 0.55 : 1;
  return HERO.speed * loadout.speed * swinging;
}

/**
 * Move the hero by a direction vector (-1..1 on each axis) for one step, sliding along walls so a
 * corner never traps them. `dt` is the fixed step.
 */
export function moveHero(player, room, dx, dy, dt, loadout) {
  const len = Math.hypot(dx, dy);
  if (len < 0.0001) {
    player.vx *= 0.7;
    player.vy *= 0.7;
    return;
  }
  const speed = heroSpeed(player, loadout);
  const nx = (dx / len) * speed * dt;
  const ny = (dy / len) * speed * dt;
  const r = HERO.radius;
  // Try the full move, then each axis alone, so sliding around corners works.
  if (canStand(room, player.x + nx, player.y + ny, r)) {
    player.x += nx;
    player.y += ny;
  } else if (canStand(room, player.x + nx, player.y, r)) {
    player.x += nx;
  } else if (canStand(room, player.x, player.y + ny, r)) {
    player.y += ny;
  }
  player.vx = nx;
  player.vy = ny;
  player.walk += Math.hypot(nx, ny) * 9;
}

/** Whether the hero's body (a small circle) fits at a position without crossing a wall. */
export function canStand(room, x, y, r) {
  if (x - r < 0.1 || x + r > 16.9 || y - r < 0.1 || y + r > 16.9) return false;
  const steps = 4;
  for (let i = 0; i <= steps; i += 1) {
    for (let j = 0; j <= steps; j += 1) {
      const sx = x - r + (2 * r * i) / steps;
      const sy = y - r + (2 * r * j) / steps;
      const tile = room.tiles[Math.floor(sy) * 17 + Math.floor(sx)];
      if (tile === 2) return false;
    }
  }
  return true;
}

/** Start a swing toward `aim` if the hero is not mid-swing. Returns true when a swing began. */
export function beginSwing(player, aim, loadout) {
  const s = player.swing;
  if (s.phase !== 'idle') return false;
  s.phase = 'windup';
  s.t = 0;
  s.angle = aim;
  s.reach = player.lightRadius * loadout.reach;
  s.arc = loadout.arc;
  s.split = loadout.split;
  s.spread = loadout.spread;
  s.landed = false;
  player.aim = aim;
  return true;
}

/** Advance the swing state machine; returns 'land' on the one step the hit resolves. */
export function advanceSwing(player, dt) {
  const s = player.swing;
  if (s.phase === 'windup') {
    s.t += dt;
    if (s.t >= HERO.windup) {
      s.phase = 'recover';
      s.t = 0;
      s.landed = true;
      return 'land';
    }
  } else if (s.phase === 'recover') {
    s.t += dt;
    if (s.t >= HERO.recovery) {
      s.phase = 'idle';
      s.t = 0;
    }
  }
  return '';
}

/** Whether the hero can start a dash now. */
export function canDash(player, loadout) {
  return loadout.dash && player.dashCd <= 0 && player.dashT <= 0;
}

/** Begin a dash in a direction, with its short invulnerable window. */
export function beginDash(player, dx, dy) {
  const len = Math.hypot(dx, dy) || 1;
  player.dashX = dx / len;
  player.dashY = dy / len;
  player.dashT = 0.18;
  player.dashCd = 0.9;
  player.iframes = Math.max(player.iframes, 0.2);
}

/** Tick the dash and its cooldown. */
export function tickDash(player, room, dt, loadout) {
  if (player.dashT > 0) {
    const step = 13 * dt;
    if (canStand(room, player.x + player.dashX * step, player.y + player.dashY * step, HERO.radius)) {
      player.x += player.dashX * step;
      player.y += player.dashY * step;
    }
    player.dashT -= dt;
  }
  if (player.dashCd > 0) player.dashCd -= dt;
  if (player.iframes > 0) player.iframes = Math.max(0, player.iframes - dt * loadout.iframes);
}

/** Swap the equipped relic in a slot with the next one of that slot in the inventory. */
export function cycleSlot(player, slot) {
  const pool = player.inventory.filter((r) => r.slot === slot);
  if (pool.length === 0) return false;
  const current = player.loadout[slot];
  let index = current === null ? -1 : pool.indexOf(current);
  index = (index + 1) % pool.length;
  player.loadout[slot] = pool[index];
  return true;
}

/** Add a relic to the inventory, and equip it if the slot is empty. Returns the relic. */
export function takeRelic(player, relic) {
  player.inventory.push(relic);
  const slot = relic.slot;
  if (player.loadout[slot] === null) player.loadout[slot] = relic;
  return relic;
}
