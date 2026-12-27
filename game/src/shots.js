// The four staged scenes for screenshots/: each is built from the real generator and the real
// simulation, then frozen at a pose so the capture is a still of a room that actually plays. The
// scenes are reached by descending with the same startFloor() the game uses and fighting with the
// same stepRun(); only the last placements (where the hero stands, which door is under their nose,
// how hurt they are) are set by hand, because a screenshot needs a composition.

import { HERO } from './config.js';
import { createRun, startFloor, stepRun, findDoorHint } from './world.js';
import { heroLoadout, beginSwing, advanceSwing, takeRelic } from './player.js';
import { relicById } from './relics.js';
import { kindById, scaledStats, ELITE } from './monsters.js';
import { spawnBoss } from './ai.js';
import { number, burst, pulse } from './effects.js';
import { lightRadius } from './light.js';

const STEP = 1 / 60;

/** Descend to a floor the way the game does, topping the lantern up so the staging never dies. */
function descend(run, floor) {
  while (run.floor < floor) {
    run.player.years += 10;
    run.player.oil = run.player.tank;
    run.player.hp = run.player.maxHp;
    startFloor(run, run.floor + 1);
  }
  run.screen = 'play';
}

/** Drop everything the descent left on screen (sparks, numbers, the floor's message). */
function clearFx(run) {
  for (const s of run.fx.sparks) s.on = false;
  for (const n of run.fx.numbers) n.on = false;
  run.fx.ring = 0;
  run.fx.flash = 0;
  run.message = '';
  run.messageT = 0;
}

/** Walk into a room of the floor without crossing the graph: the room is already generated. */
function goToRoom(run, index, x, y, aim) {
  const room = run.rooms[index];
  run.roomIndex = index;
  run.room = room;
  room.visited = true;
  room.explored = true;
  room.lit = true;
  if (room.kind === 'boss' && room.boss === null) room.boss = spawnBoss(room.bossDef);
  const p = run.player;
  p.x = x;
  p.y = y;
  p.aim = aim;
  run.light.px = x;
  run.light.py = y;
  run.light.aim = aim;
  run.loadout = heroLoadout(p);
  run.light.radius = lightRadius(run.light, run.loadout, p.oil, p.tank);
}

/** A monster of a kind at a floor, built exactly as the generator builds one. */
function makeMonster(kindId, x, y, floor, elite) {
  const kind = kindById(kindId);
  const stats = scaledStats(kind, floor, elite);
  return {
    kind: kindId,
    x,
    y,
    hp: stats.hp,
    maxHp: stats.hp,
    damage: stats.damage,
    speed: stats.speed,
    elite,
    alert: 1,
    wind: 0,
    windMax: 0,
    stun: 0,
    hurt: 0,
    face: 0,
    phase: x,
    dead: 0,
    id: 9000 + Math.round(x * 100 + y * 10),
  };
}

/** Replace a room's monsters with an exact set, so the composition is the one on the sheet. */
function setMonsters(room, list) {
  room.monsters = list;
  room.cleared = list.length === 0;
}

/** Put the hero's weapon mid-swing toward an aim: the arc the renderer draws from this state. */
function swingPose(run, aim) {
  const p = run.player;
  p.lightRadius = run.light.radius;
  beginSwing(p, aim, run.loadout);
  advanceSwing(p, HERO.windup + 0.002);
  advanceSwing(p, 0.075);
}

/** Let the real simulation run for a while with an auto-aiming hero, so hits, numbers and kills
 * are the game's own. Returns nothing; the caller reads the state after. */
function spar(run, steps, opts) {
  const guard = opts !== undefined && opts.guard !== false;
  run.screen = 'play';
  for (let i = 0; i < steps && run.screen === 'play'; i += 1) {
    const p = run.player;
    const room = run.room;
    let target = null;
    let best = 99;
    for (const m of room.monsters) {
      if (m.dead > 0) continue;
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d < best) {
        best = d;
        target = m;
      }
    }
    if (room.boss && room.boss.hp > 0 && !target) target = room.boss;
    const aim = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aim;
    const near = target !== null && best < run.light.radius * 0.8;
    const input = {
      mx: target !== null && !near ? Math.cos(aim) : 0,
      my: target !== null && !near ? Math.sin(aim) : 0,
      attack: near,
      dash: false,
      lens: false,
      oilSlot: false,
      charm: false,
      key: false,
      aim,
    };
    stepRun(run, STEP, input);
    if (guard) {
      p.years = Math.max(p.years, 12);
      if (p.hp < 40) p.hp = p.maxHp;
      if (p.oil < 25) p.oil = p.tank * 0.6;
    }
  }
}

/** The door of a room that leads to another room of the floor, if there is one. */
function doorTo(room, index) {
  return room.doors.find((d) => d.a === index || d.b === index) ?? null;
}

/** Freeze the run into the pose the renderer reads: light, loadout, the door under the nose. */
function settle(run) {
  run.screen = 'pose';
  run.loadout = heroLoadout(run.player);
  run.light.px = run.player.x;
  run.light.py = run.player.y;
  run.light.aim = run.player.aim;
  run.light.radius = lightRadius(run.light, run.loadout, run.player.oil, run.player.tank);
  run.room.hpBars = run.loadout.hpBars;
  run.doorHint = findDoorHint(run) ?? run.doorHint;
  return run;
}

const BUILDERS = {
  /** The cover: a priced fork at a boss door, the hero mid-swing, the room closing in. */
  cover(audio) {
    const run = createRun(20260404, audio);
    descend(run, 4);
    clearFx(run);
    const bossIndex = run.layout.boss;
    let roomIndex = -1;
    let door = null;
    for (const room of run.rooms) {
      if (room.index === bossIndex || room.index === run.roomIndex) continue;
      const d = doorTo(room, bossIndex);
      if (d !== null) {
        roomIndex = room.index;
        door = d;
        break;
      }
    }
    if (roomIndex < 0) {
      roomIndex = run.rooms.findIndex((r) => r.index !== bossIndex && r.index !== run.roomIndex);
      door = run.rooms[roomIndex].doors[0];
    }
    goToRoom(run, roomIndex, 8.5, 13.6, -Math.PI / 2);
    run.doorHint = door;
    const p = run.player;
    for (const id of ['wide', 'cinder', 'wicksaint', 'bonetally', 'keylantern', 'votive']) {
      const relic = relicById(id);
      if (relic !== null && !p.inventory.some((r) => r.id === id)) takeRelic(p, relic);
    }
    p.loadout.lens = relicById('wide');
    p.loadout.oil = relicById('cinder');
    p.hp = 74;
    p.maxHp = 100;
    p.years = 27;
    p.oil = 71;
    p.stats.kills = 41;
    p.stats.doors = 9;
    run.loadout = heroLoadout(p);
    run.light.radius = lightRadius(run.light, run.loadout, p.oil, p.tank);
    setMonsters(run.room, [
      makeMonster('ashhound', 7.2, 11.3, 4, false),
      makeMonster('shadeling', 9.9, 11.0, 4, true),
      makeMonster('brinelurker', 10.6, 12.9, 4, false),
      makeMonster('tallowmoth', 6.1, 12.2, 4, false),
    ]);
    run.room.monsters[0].hp = Math.round(run.room.monsters[0].maxHp * 0.5);
    run.room.monsters[0].hurt = 0.16;
    run.room.monsters[1].wind = 0.38;
    run.room.monsters[1].windMax = 0.55;
    run.room.monsters[2].hurt = 0.16;
    swingPose(run, -Math.PI / 2 + 0.08);
    number(run.fx, 10.3, 10.4, '34', '#ffe2a8', 26);
    number(run.fx, 10.7, 11.8, '19', '#ffe2a8', 22);
    number(run.fx, 6.6, 10.2, '+7 OIL', '#ffb24d', 18);
    burst(run.fx, 8.5, 11.9, 16, '#ffb24d', 6);
    pulse(run.fx, 8.5, 11.9, '#ffb24d', 0.55);
    run.room.loot.push({ x: 6.0, y: 14.4, kind: 'relic', relic: relicById('prism'), taken: false, glint: 1.2 });
    run.room.loot.push({ x: 11.4, y: 14.2, kind: 'oil', amount: 24, taken: false, glint: 3.1 });
    run.message = 'THE BOSS DOOR ASKS 3 YEARS.';
    run.messageT = 2.4;
    run.shotMinimal = true;
    return settle(run);
  },

  /** The signature mechanic: a split lens cutting three beams, a gear swap just made. */
  system(audio) {
    const run = createRun(20260311, audio);
    descend(run, 5);
    clearFx(run);
    goToRoom(run, run.layout.vault >= 0 ? run.layout.vault : 3, 8.2, 10.4, -Math.PI / 2);
    const p = run.player;
    for (const id of ['prism', 'spear', 'cinder', 'sunrend', 'wicksaint', 'lastlight', 'keygloam', 'bonetally']) {
      const relic = relicById(id);
      if (relic !== null && !p.inventory.some((r) => r.id === id)) takeRelic(p, relic);
    }
    p.loadout.lens = relicById('prism');
    p.loadout.oil = relicById('cinder');
    p.loadout.charm = relicById('wicksaint');
    p.loadout.key = relicById('keygloam');
    p.hp = 88;
    p.years = 44;
    p.oil = 84;
    p.stats.kills = 63;
    p.stats.doors = 14;
    run.loadout = heroLoadout(p);
    run.light.radius = lightRadius(run.light, run.loadout, p.oil, p.tank);
    setMonsters(run.room, [
      makeMonster('brinelurker', 7.0, 7.6, 5, false),
      makeMonster('ashhound', 9.3, 7.9, 5, true),
      makeMonster('lampwretch', 8.4, 6.1, 5, false),
      makeMonster('glowcap', 10.6, 10.2, 5, false),
    ]);
    run.room.monsters[0].hp = Math.round(run.room.monsters[0].maxHp * 0.4);
    run.room.monsters[2].hurt = 0.16;
    run.room.monsters[2].hp = Math.round(run.room.monsters[2].maxHp * 0.25);
    swingPose(run, -Math.PI / 2 + 0.12);
    number(run.fx, 7.0, 6.9, '12', '#ffe2a8', 22);
    number(run.fx, 9.3, 6.8, '12', '#ffe2a8', 22);
    number(run.fx, 8.4, 5.4, '12', '#ffe2a8', 22);
    number(run.fx, 8.4, 4.9, 'PRISM CUT', '#9fe8ff', 15);
    burst(run.fx, 8.4, 6.2, 18, '#9fe8ff', 6);
    run.room.loot.push({ x: 5.6, y: 9.6, kind: 'relic', relic: relicById('graveoil'), taken: false, glint: 0.4 });
    run.message = 'PRISM CUT EQUIPPED: 3 SPLIT SPEARS.';
    run.messageT = 2.4;
    return settle(run);
  },

  /** A deep floor: the colder palette, elites, a floor mapped to its corners, the hero bleeding. */
  deep(audio) {
    const run = createRun(20260917, audio);
    descend(run, 9);
    clearFx(run);
    const index = run.rooms.findIndex((r) => r.kind === 'room');
    goToRoom(run, index >= 0 ? index : 3, 9.1, 10.8, -Math.PI / 2 - 0.25);
    const p = run.player;
    for (const id of ['lancet', 'spear', 'graveoil', 'sunrend', 'wicksaint', 'lastlight', 'hawkfeather', 'keyblood', 'guttercrown']) {
      const relic = relicById(id);
      if (relic !== null && !p.inventory.some((r) => r.id === id)) takeRelic(p, relic);
    }
    p.loadout.lens = relicById('lancet');
    p.loadout.oil = relicById('graveoil');
    p.loadout.charm = relicById('lastlight');
    p.loadout.key = relicById('keyblood');
    p.hp = 23;
    p.years = 17;
    p.oil = 48;
    p.stats.kills = 214;
    p.stats.doors = 47;
    run.loadout = heroLoadout(p);
    run.light.radius = lightRadius(run.light, run.loadout, p.oil, p.tank);
    for (const room of run.rooms) {
      room.explored = true;
      room.visited = true;
    }
    setMonsters(run.room, [
      makeMonster('saltking', 8.2, 7.9, 9, true),
      makeMonster('ashwraith', 10.2, 8.6, 9, true),
      makeMonster('cinderveil', 6.6, 9.4, 9, false),
      makeMonster('inkwing', 11.0, 11.2, 9, false),
    ]);
    for (const m of run.room.monsters) {
      m.maxHp = Math.round(m.maxHp * ELITE.hp);
      m.hp = m.maxHp;
      m.damage = m.damage * ELITE.damage;
    }
    run.room.monsters[0].hp = Math.round(run.room.monsters[0].maxHp * 0.62);
    run.room.monsters[0].wind = 0.44;
    run.room.monsters[0].windMax = 0.55;
    run.room.monsters[1].hp = Math.round(run.room.monsters[1].maxHp * 0.3);
    swingPose(run, -Math.PI / 2 - 0.2);
    number(run.fx, 9.1, 9.0, '-41', '#ff4d55', 26);
    number(run.fx, 8.2, 6.9, '21', '#ffe2a8', 22);
    number(run.fx, 6.1, 6.5, 'FLOOR 9', '#c9a8ff', 15);
    burst(run.fx, 9.1, 9.6, 14, '#b32a33', 5);
    run.room.loot.push({ x: 6.0, y: 11.6, kind: 'vial', amount: 22, taken: false, glint: 2.2 });
    run.message = 'FLOOR 9. THE LANTERN TAKES ITS CUT.';
    run.messageT = 2.4;
    return settle(run);
  },

  /** The Ash Mother's arena: the boss bar, a door priced in years, the hero one hit from the end. */
  boss(audio) {
    const run = createRun(20261212, audio);
    descend(run, 12);
    clearFx(run);
    const bossIndex = run.layout.boss;
    goToRoom(run, bossIndex, 8.5, 10.6, -Math.PI / 2 + 0.08);
    const p = run.player;
    for (const id of ['spear', 'lancet', 'sunrend', 'cinder', 'wicksaint', 'coppernail', 'keygrave', 'bellrope', 'embervest']) {
      const relic = relicById(id);
      if (relic !== null && !p.inventory.some((r) => r.id === id)) takeRelic(p, relic);
    }
    p.loadout.lens = relicById('spear');
    p.loadout.oil = relicById('sunrend');
    p.loadout.charm = relicById('coppernail');
    p.loadout.key = relicById('keygrave');
    p.maxHp = 100;
    p.hp = 18;
    p.years = 9;
    p.oil = 46;
    p.stats.kills = 318;
    p.stats.doors = 61;
    run.loadout = heroLoadout(p);
    run.light.radius = lightRadius(run.light, run.loadout, p.oil, p.tank);
    const boss = run.room.boss;
    boss.x = 8;
    boss.y = 6.4;
    boss.hp = Math.round(boss.maxHp * 0.36);
    boss.phase = 2;
    boss.wind = 0.5;
    boss.windMax = 0.9;
    boss.intro = 1;
    run.room.doors.forEach((d) => {
      d.open = true;
    });
    run.doorHint = run.room.doors[0];
    swingPose(run, -Math.PI / 2 + 0.08);
    number(run.fx, 8.9, 8.2, '22', '#ffe2a8', 26);
    number(run.fx, 8.4, 7.0, 'ASH MOTHER', '#ff7a2f', 15);
    burst(run.fx, 8.5, 8.8, 22, '#ff7a2f', 7);
    pulse(run.fx, 8.5, 8.8, '#ff7a2f', 0.8);
    run.message = 'SHE RAISES YOUR SHADOW.';
    run.messageT = 2.4;
    return settle(run);
  },
};

/** Build the run for a `?shot=` name. Falls back to the cover. */
export function stageShot(name, audio) {
  const build = BUILDERS[name] ?? BUILDERS.cover;
  return build(audio);
}
