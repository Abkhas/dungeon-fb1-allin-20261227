// The swing lands, and the hit is the whole point: for each cone the equipped lens splits the
// light into, every monster inside the reach and arc takes damage, a flash, a knockback and a
// number. Kills pay the debt back: a bright kill drops oil, a dark kill drops gear and costs
// years, and the light the lantern spent on the kill is what decides which.

import { HERO, LIGHT, MONSTER, YEARS } from './config.js';
import { kindById } from './monsters.js';
import { RELICS } from './relics.js';
import { litAt } from './light.js';
import { burst, number, pulse } from './effects.js';

const BASE_DAMAGE = 16;
const UNDEAD = new Set(['shadeling', 'wickwisp', 'ashwraith', 'gravebellow', 'shardkite', 'hollowchoir']);

/** Whether a monster kind is one the grave oil's light burns harder. */
export function isUndead(kindId) {
  return UNDEAD.has(kindId);
}

/** The cone centre angles a lens splits the swing into. */
export function coneCones(angle, split, spread) {
  const n = Math.max(1, split | 0);
  if (n === 1) return [angle];
  const out = [];
  const step = spread / (n - 1);
  const start = angle - spread / 2;
  for (let i = 0; i < n; i += 1) out.push(start + step * i);
  return out;
}

/** Whether a point is inside a cone of reach and arc from the hero. */
export function inCone(px, py, angle, arc, reach, mx, my) {
  const dx = mx - px;
  const dy = my - py;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d > reach) return false;
  if (arc >= 6.2) return true;
  let delta = Math.atan2(dy, dx) - angle;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return Math.abs(delta) <= arc / 2;
}

/** Resolve one landed swing against every monster and the boss. Returns the number of hits. */
export function swingHit(run, room, fx, audio) {
  const player = run.player;
  const s = player.swing;
  const loadout = run.loadout;
  const cones = coneCones(s.angle, s.split, s.spread);
  const oilRatio = player.tank > 0 ? player.oil / player.tank : 0;
  const hitIds = new Set();
  let hits = 0;
  for (const cone of cones) {
    for (const m of room.monsters) {
      if (m.dead > 0 || hitIds.has(m.id)) continue;
      if (!inCone(player.x, player.y, cone, s.arc, s.reach, m.x, m.y)) continue;
      hitIds.add(m.id);
      let dmg = BASE_DAMAGE * loadout.damage;
      if (loadout.lastLight > 0 && oilRatio < 0.2) dmg *= 1 + loadout.lastLight;
      if (loadout.undead && isUndead(m.kind)) dmg *= 1.35;
      hurtMonster(run, room, m, dmg, player.x, player.y, fx, audio);
      hits += 1;
    }
    if (room.boss && room.boss.hp > 0 && !hitIds.has('boss')) {
      if (inCone(player.x, player.y, cone, s.arc, s.reach, room.boss.x, room.boss.y)) {
        hitIds.add('boss');
        let dmg = BASE_DAMAGE * loadout.damage * 0.85;
        if (loadout.lastLight > 0 && oilRatio < 0.2) dmg *= 1 + loadout.lastLight;
        hurtBoss(run, room.boss, dmg, player.x, player.y, fx, audio);
        hits += 1;
      }
    }
  }
  if (hits > 0) {
    fx.hitStop = Math.max(fx.hitStop, MONSTER.hitStop);
    audio.hit();
  }
  return hits;
}

/** Damage a monster, flash it, shove it back, and kill it when its health runs out. */
export function hurtMonster(run, room, m, amount, fromX, fromY, fx, audio) {
  m.hp -= amount;
  m.hurt = 0.16;
  const dx = m.x - fromX;
  const dy = m.y - fromY;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  m.pushX = (dx / len) * HERO.knockback * 0.45;
  m.pushY = (dy / len) * HERO.knockback * 0.45;
  m.pushT = 0.16;
  m.alert = 1;
  number(fx, m.x, m.y - 0.55, String(Math.round(amount)), '#ffe2a8', 22);
  burst(fx, m.x, m.y, 6, '#ffb24d', 5);
  if (m.hp <= 0) killMonster(run, room, m, fx, audio);
}

/** Kill a monster: pay the debt back in oil or gear, and take the dark's price in years. */
export function killMonster(run, room, m, fx, audio) {
  const player = run.player;
  const loadout = run.loadout;
  m.dead = 0.001;
  m.hp = 0;
  player.stats.kills += 1;
  const lit = litAt(run.light, m.x, m.y);
  const bright = lit > 0.55;
  burst(fx, m.x, m.y, m.elite ? 18 : 10, m.elite ? '#ff7a2f' : '#c9671a', 6);
  pulse(fx, m.x, m.y, bright ? '#ffb24d' : '#b32a33', 1);
  audio.kill();
  if (bright) {
    const gain = LIGHT.brightDrop * loadout.oilGain * (m.elite ? loadout.eliteOil : 1) + loadout.corpseOil;
    player.oil = Math.min(player.tank, player.oil + gain);
    player.stats.brightKills += 1;
    number(fx, m.x, m.y - 1.1, `+${Math.round(gain)} OIL`, '#ffb24d', 18);
    if (loadout.brightYear > 0) {
      player.years += loadout.brightYear;
      number(fx, m.x, m.y - 1.6, `+${loadout.brightYear} YR`, '#f6cf6a', 16);
    }
  } else {
    player.stats.darkKills += 1;
    if (loadout.lifesteal > 0) {
      player.hp = Math.min(player.maxHp, player.hp + loadout.lifesteal);
    }
    dropRelic(run, room, m.x, m.y, m.elite ? 2 : 1);
    if (run.floor >= 6) {
      const cost = Math.max(0, 1 - loadout.darkYears);
      if (cost > 0) {
        player.years = Math.max(0, player.years - cost);
        number(fx, m.x, m.y - 1.1, `-${cost} YR`, '#ff4d55', 18);
      }
    }
  }
  if (m.elite) audio.sting();
}

/** Put a relic on the floor near a kill, so the dark's reward is picked up, not granted. */
export function dropRelic(run, room, x, y, tier) {
  const known = new Set(run.player.inventory.map((r) => r.id));
  const choices = RELICS.filter((r) => !known.has(r.id) && r.slot !== 'lens');
  if (choices.length === 0) return;
  const relic = choices[Math.floor(Math.random() * choices.length)];
  room.loot.push({ x, y, kind: 'relic', relic, taken: false, glint: Math.random() * 6.28 });
}

/** Damage a boss, flash it, and hand the kill to the boss's own ending. */
export function hurtBoss(run, boss, amount, fromX, fromY, fx, audio) {
  boss.hp -= amount;
  boss.hurt = 0.16;
  const dx = boss.x - fromX;
  const dy = boss.y - fromY;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  boss.pushX = (dx / len) * 0.6;
  boss.pushY = (dy / len) * 0.6;
  boss.pushT = 0.16;
  number(fx, boss.x, boss.y - 1.4, String(Math.round(amount)), '#ffe2a8', 26);
  burst(fx, boss.x, boss.y, 10, '#ff7a2f', 7);
  if (boss.hp <= 0) boss.hp = 0;
}

/** The hero takes a hit: armour, i-frames, a shove and a red flash. */
export function hurtHero(run, amount, fromX, fromY, fx, audio) {
  const player = run.player;
  if (player.iframes > 0 || !player.alive) return;
  const loadout = run.loadout;
  const dmg = amount * loadout.armour;
  player.hp -= dmg;
  player.iframes = HERO.iframes * loadout.iframes;
  player.hurtFlash = 0.32;
  const dx = player.x - fromX;
  const dy = player.y - fromY;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  player.x += (dx / len) * 0.22 * loadout.pushResist;
  player.y += (dy / len) * 0.22 * loadout.pushResist;
  number(fx, player.x, player.y - 1, `-${Math.round(dmg)}`, '#ff4d55', 24);
  burst(fx, player.x, player.y, 8, '#b32a33', 4);
  fx.shake = 1;
  fx.flash = 0.55;
  audio.hurt();
  if (player.hp <= 0) {
    player.hp = 0;
    player.alive = false;
    run.screen = 'dead';
  }
}

/** The dark's price at the top of a floor: years taken by the Lantern itself. */
export function chargeFloor(run, fx, audio) {
  const player = run.player;
  player.years = Math.max(0, player.years - YEARS.perFloor);
  number(fx, player.x, player.y - 1.2, `-${YEARS.perFloor} YR`, '#ff4d55', 22);
  audio.bell();
  if (player.years <= 0) {
    player.alive = false;
    run.screen = 'dead';
  }
}

/** The boss's own light theft, applied through the key's discount. */
export function stealLight(run, amount, fx) {
  const light = run.light;
  const loadout = run.loadout;
  light.theftRadius += amount * loadout.theft;
  number(fx, run.player.x, run.player.y - 1.4, `LIGHT -${Math.round(amount * 10) / 10}`, '#a37bd9', 20);
}
