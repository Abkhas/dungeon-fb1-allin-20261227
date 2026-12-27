// Monster and boss behaviour, in one place: monsters read the light (lit, bright, dim) and move,
// heal, telegraph and strike from it; bosses run a small state machine with three attacks and a
// light theft of their own. Nothing here draws or plays sound; it calls the combat helpers and
// the effects pool, so the room's rules stay readable.

import { HERO, LIGHT, MONSTER } from './config.js';
import { kindById, lightResponse } from './monsters.js';
import { litAt } from './light.js';
import { canStand } from './player.js';
import { hurtHero, hurtMonster, stealLight } from './combat.js';
import { burst, number } from './effects.js';

/** Advance every monster in a room by one fixed step. */
export function updateMonsters(run, room, dt) {
  const player = run.player;
  const light = run.light;
  const loadout = run.loadout;
  const fx = run.fx;
  const audio = run.audio;
  const oilRatio = player.tank > 0 ? player.oil / player.tank : 0;
  const dim = oilRatio < LIGHT.dimThreshold;
  for (const m of room.monsters) {
    if (m.dead > 0) {
      m.dead += dt;
      continue;
    }
    if (m.pushT > 0) {
      m.pushT -= dt;
      if (canStand(room, m.x + m.pushX, m.y + m.pushY, 0.26)) {
        m.x += m.pushX;
        m.y += m.pushY;
      }
    }
    if (m.hurt > 0) m.hurt -= dt;
    if (m.stun > 0) {
      m.stun -= dt;
      continue;
    }
    const kind = kindById(m.kind);
    const lit = litAt(light, m.x, m.y);
    const bright = lit > 0.55;
    const response = lightResponse(kind, lit > 0.05, bright, dim);
    m.hp = Math.min(m.maxHp, m.hp + response.heal * m.maxHp * dt);
    if (response.burn > 0) {
      m.hp -= response.burn * dt;
      if (m.hp <= 0) {
        m.hp = 0;
        m.dead = 0.001;
      }
    }
    const dx = player.x - m.x;
    const dy = player.y - m.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    m.face = Math.atan2(dy, dx);
    m.phase += dt * 2.2;
    if (dist < MONSTER.aggro) m.alert = Math.min(1, m.alert + dt * 2);
    if (m.alert <= 0.05) continue;
    const reach = kind.reach;
    if (m.wind > 0) {
      m.wind -= dt;
      if (m.wind <= 0) {
        m.wind = 0;
        if (dist < reach + 0.5) {
          hurtHero(run, m.damage * response.damage, m.x, m.y, fx, audio);
        }
        m.atkCd = 0.7 + Math.random() * 0.4;
      }
      continue;
    }
    if (m.atkCd > 0) m.atkCd -= dt;
    if (dist <= reach * 0.92 && m.atkCd <= 0) {
      m.wind = MONSTER.telegraph;
      m.windMax = MONSTER.telegraph;
      continue;
    }
    let speed = m.speed * response.speed * loadout.darkSlow;
    if (kind.fearLight && bright && loadout.fear) speed *= 0.4;
    if (lit > 0.05 && loadout.litSlow < 1) speed *= loadout.litSlow;
    if (kind.moth && lit > 0.05) speed *= 1.15;
    const nx = (dx / dist) * speed * dt;
    const ny = (dy / dist) * speed * dt;
    if (canStand(room, m.x + nx, m.y + ny, 0.24)) {
      m.x += nx;
      m.y += ny;
    } else if (canStand(room, m.x + nx, m.y, 0.24)) {
      m.x += nx;
    } else if (canStand(room, m.x, m.y + ny, 0.24)) {
      m.y += ny;
    }
    if (lit > 0.05 && loadout.litDps > 0) {
      m.hp -= loadout.litDps * dt;
      if (m.hp <= 0) {
        m.hp = 0;
        m.dead = 0.001;
      }
    }
  }
}

/** Spawn a boss at its room's centre, with the state its own theft needs. */
export function spawnBoss(def) {
  return {
    def,
    x: 8,
    y: 4.5,
    hp: def.hp,
    maxHp: def.hp,
    state: 'idle',
    timer: 1.2,
    wind: 0,
    windMax: 0,
    phase: 1,
    hurt: 0,
    pushX: 0,
    pushY: 0,
    pushT: 0,
    face: Math.PI / 2,
    twin: null,
    shadow: null,
    theftTimer: 3,
    intro: 0,
    dead: 0,
  };
}

/** Advance a boss: telegraph, lunge, theft, and the second phase's faster pattern. */
export function updateBoss(run, room, dt) {
  const boss = room.boss;
  if (!boss || boss.hp <= 0) return;
  const player = run.player;
  const fx = run.fx;
  const audio = run.audio;
  const def = boss.def;
  boss.phase = boss.hp / boss.maxHp <= def.phase2 ? 2 : 1;
  boss.intro = Math.min(1, boss.intro + dt * 0.8);
  if (boss.hurt > 0) boss.hurt -= dt;
  if (boss.pushT > 0) {
    boss.pushT -= dt;
    boss.x += boss.pushX;
    boss.y += boss.pushY;
  }
  const dx = player.x - boss.x;
  const dy = player.y - boss.y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  boss.face = Math.atan2(dy, dx);
  boss.theftTimer -= dt;
  if (boss.wind > 0) {
    boss.wind -= dt;
    if (boss.wind <= 0) {
      boss.wind = 0;
      const reach = def.theft === 'radius' ? 2.6 : 2.2;
      if (dist < reach + 0.9) {
        hurtHero(run, def.damage * (boss.phase === 2 ? 1.25 : 1), boss.x, boss.y, fx, audio);
        if (def.theft === 'radius') {
          stealLight(run, def.theftAmount * (boss.phase === 2 ? 1.4 : 1), fx);
          audio.theft();
        }
      }
      boss.timer = boss.phase === 2 ? 0.9 : 1.4;
      boss.state = 'idle';
    }
    return;
  }
  boss.timer -= dt;
  if (boss.timer > 0) {
    // Drift toward the hero between attacks.
    const speed = def.speed * (boss.phase === 2 ? 1.25 : 1);
    const nx = (dx / dist) * speed * dt;
    const ny = (dy / dist) * speed * dt;
    if (canStand(room, boss.x + nx, boss.y + ny, 0.7)) {
      boss.x += nx;
      boss.y += ny;
    }
    return;
  }
  // Pick an attack.
  if (def.theft === 'mirror' && boss.theftTimer <= 0 && boss.twin === null) {
    boss.theftTimer = 6;
    boss.twin = spawnTwin(run, boss);
    audio.bell();
  }
  if (def.theft === 'shadow' && boss.theftTimer <= 0 && boss.shadow === null) {
    boss.theftTimer = 7;
    boss.shadow = spawnShadow(run);
    audio.bell();
  }
  boss.state = 'telegraph';
  boss.wind = def.theft === 'radius' ? 0.9 : 0.65;
  boss.windMax = boss.wind;
  if (def.theft === 'radius') {
    burst(fx, boss.x, boss.y, 12, '#a37bd9', 5);
  }
}

/** The Mirror Warden's twin: a hero-shaped hunter with your reach. */
function spawnTwin(run, boss) {
  return { x: boss.x + 2, y: boss.y + 2, hp: 120, maxHp: 120, cd: 1.2, hurt: 0, face: 0 };
}

/** The Ash Mother's shadow: a hostile copy that grows behind the hero. */
function spawnShadow(run) {
  return { x: run.player.x, y: run.player.y + 1.4, hp: 1, cd: 0, face: 0 };
}

/** Advance the boss's extra enemy (the twin or the shadow). */
export function updateBossExtra(run, room, dt) {
  const boss = room.boss;
  if (!boss) return;
  const player = run.player;
  const fx = run.fx;
  const audio = run.audio;
  if (boss.twin) {
    const t = boss.twin;
    t.cd -= dt;
    if (t.hurt > 0) t.hurt -= dt;
    const dx = player.x - t.x;
    const dy = player.y - t.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    if (dist > 1.1) {
      t.x += (dx / dist) * 2.6 * dt;
      t.y += (dy / dist) * 2.6 * dt;
    } else if (t.cd <= 0) {
      hurtHero(run, 11, t.x, t.y, fx, audio);
      t.cd = 1.1;
    }
    t.face = Math.atan2(dy, dx);
    if (t.hp <= 0) {
      boss.twin = null;
      burst(fx, t.x, t.y, 10, '#9fb6d8', 6);
    }
  }
  if (boss.shadow) {
    const s = boss.shadow;
    s.cd -= dt;
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    // The shadow drags behind the hero and strikes when it catches up.
    const lag = 1.5;
    s.x += (dx / dist) * 3.1 * dt;
    s.y += (dy / dist) * 3.1 * dt;
    s.face = Math.atan2(dy, dx);
    if (dist < lag && s.cd <= 0) {
      hurtHero(run, 9, s.x, s.y, fx, audio);
      s.cd = 1.3;
    }
    if (s.hp <= 0) boss.shadow = null;
  }
}
