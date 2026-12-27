// The run: twelve floors, the rooms you walk between, the oil and years the Lantern charges,
// and the one fixed step that moves the hero, the monsters and the boss forward together. This
// is the only place that changes a room or a floor, so the rules of the debt live in one file.

import { FLOOR, LIGHT, YEARS } from './config.js';
import { generateFloor } from './floor.js';
import { DIRS } from './tiles.js';
import { createPlayer, heroLoadout, moveHero, beginSwing, advanceSwing, canDash, beginDash, tickDash, cycleSlot, takeRelic } from './player.js';
import { updateMonsters, updateBoss, updateBossExtra, spawnBoss } from './ai.js';
import { swingHit, chargeFloor } from './combat.js';
import { stepEffects, createEffects } from './effects.js';
import { createLight, lightRadius } from './light.js';
import { RELICS } from './relics.js';

const ROOM_LABEL = {
  start: 'THE DOOR YOU CAME THROUGH',
  room: 'A ROOM OF THE FLOOR',
  vault: 'THE VAULT',
  boss: 'THE BOSS ARENA',
  stairs: 'THE STAIRS DOWN',
};

export function createRun(seed, audio) {
  const run = {
    seed,
    floor: 0,
    rooms: [],
    room: null,
    roomIndex: 0,
    layout: null,
    player: createPlayer(),
    light: createLight(),
    loadout: null,
    fx: createEffects(),
    audio,
    screen: 'play',
    time: 0,
    message: '',
    messageT: 0,
    doorHint: null,
    stairT: 0,
    bossDefeated: false,
  };
  startFloor(run, 1);
  return run;
}

/** Generate a floor, place the hero at its start, and charge the Lantern's cut above floor one. */
export function startFloor(run, floor) {
  run.floor = floor;
  run.layout = generateFloor(floor, run.seed);
  run.rooms = run.layout.rooms;
  run.roomIndex = run.layout.start;
  run.room = run.rooms[run.roomIndex];
  run.room.visited = true;
  run.room.explored = true;
  run.room.lit = true;
  run.room.cleared = run.room.monsters.length === 0;
  run.player.x = 8;
  run.player.y = 13;
  run.player.aim = -Math.PI / 2;
  run.loadout = heroLoadout(run.player);
  run.light.px = run.player.x;
  run.light.py = run.player.y;
  run.light.aim = run.player.aim;
  run.light.radius = LIGHT.radius;
  run.light.theftRadius = 0;
  run.bossDefeated = false;
  run.stairT = 0;
  say(run, floor === 1 ? 'The Lantern wakes. The debt begins.' : `Floor ${floor}. The Lantern takes its cut.`);
  if (floor > 1) chargeFloor(run, run.fx, run.audio);
}

/** Show a short message on the HUD. */
export function say(run, text) {
  run.message = text;
  run.messageT = 2.4;
}

/** The room's label for the HUD's small header. */
export function roomLabel(room) {
  return ROOM_LABEL[room.kind] ?? ROOM_LABEL.room;
}

/** Walk into the room on the far side of a door, at the edge it opens on. */
export function enterRoom(run, door, fromIndex) {
  const toIndex = door.a === fromIndex ? door.b : door.a;
  const room = run.rooms[toIndex];
  const d = DIRS[door.dir];
  // Coming from `fromIndex` means the hero enters the far room on the edge facing back.
  const back = door.a === fromIndex ? d : { x: -d.x, y: -d.y };
  run.roomIndex = toIndex;
  run.room = room;
  room.visited = true;
  room.explored = true;
  room.lit = true;
  run.player.x = 8 - back.x * 7.2;
  run.player.y = 8 - back.y * 7.2;
  run.player.aim = Math.atan2(back.y, back.x) + Math.PI;
  if (run.loadout.roomOil > 0) {
    run.player.oil = Math.min(run.player.tank, run.player.oil + run.loadout.roomOil);
  }
  if (room.kind === 'boss' && room.boss === null) {
    room.boss = spawnBoss(room.bossDef);
    say(run, room.bossDef.name);
    run.audio.sting();
  }
  // A room left in the dark heals its monsters and re-arms its traps.
  if (room.visited && !room.cleared && room.monsters.some((m) => m.dead === 0)) {
    for (const m of room.monsters) {
      if (m.dead === 0) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.22);
    }
    for (const t of room.traps) t.armed = true;
    say(run, 'The dark healed what you left behind.');
  }
}

/** The door nearest the hero, if any, and whether the hero can pay its toll. */
export function findDoorHint(run) {
  const room = run.room;
  const player = run.player;
  let best = null;
  let bestDist = 1.9;
  for (const door of room.doors) {
    const d = DIRS[door.dir];
    const px = d.x < 0 ? 0.6 : d.x > 0 ? 15.4 : 8;
    const py = d.y < 0 ? 0.6 : d.y > 0 ? 15.4 : 8;
    const dist = Math.hypot(player.x - px, player.y - py);
    if (dist < bestDist) {
      bestDist = dist;
      best = door;
    }
  }
  return best;
}

/** The oil or years a door costs, after the relics. */
export function doorPrice(run, door) {
  const loadout = run.loadout;
  if (loadout.doorYears > 0) return { kind: 'years', amount: loadout.doorYears };
  if (door.kind === 'boss') return { kind: 'years', amount: door.toll };
  if (loadout.vaultFree && door.kind === 'vault') return { kind: 'oil', amount: 0 };
  const amount = Math.max(0, door.toll * loadout.tollScale - loadout.tollFlat);
  return { kind: 'oil', amount };
}

/** Try to open a door: pay its toll, or say why not. Returns whether the hero went through. */
export function tryDoor(run, door) {
  if (door.open) {
    enterRoom(run, door, run.roomIndex);
    run.audio.door();
    return true;
  }
  const price = doorPrice(run, door);
  const player = run.player;
  if (price.kind === 'years') {
    if (player.years < price.amount) {
      say(run, `THE DOOR ASKS ${price.amount} YEARS. YOU HAVE ${player.years}.`);
      return false;
    }
    player.years -= price.amount;
  } else {
    if (player.oil < price.amount) {
      say(run, `THE DOOR ASKS ${price.amount} OIL. YOU HAVE ${Math.round(player.oil)}.`);
      return false;
    }
    player.oil -= price.amount;
  }
  door.open = true;
  player.stats.doors += 1;
  run.audio.door();
  enterRoom(run, door, run.roomIndex);
  return true;
}

/** Pick up loot the hero stands on. */
function pickUpLoot(run) {
  const room = run.room;
  const player = run.player;
  for (const item of room.loot) {
    if (item.taken) continue;
    if (Math.hypot(player.x - item.x, player.y - item.y) > 0.95) continue;
    item.taken = true;
    if (item.kind === 'relic') {
      const relic = item.relic ?? RELICS[Math.floor(Math.random() * RELICS.length)];
      takeRelic(player, relic);
      player.stats.loot += 1;
      run.audio.pickup();
      say(run, `${relic.name.toUpperCase()}: ${relic.blurb}.`);
    } else if (item.kind === 'oil') {
      player.oil = Math.min(player.tank, player.oil + item.amount);
      run.audio.pickup();
    } else {
      player.hp = Math.min(player.maxHp, player.hp + item.amount);
      run.audio.pickup();
    }
  }
}

/** One fixed step of the whole run. `input` is the frame's snapshot from the input module. */
export function stepRun(run, dt, input) {
  if (run.screen !== 'play') return;
  run.time += dt;
  run.player.stats.elapsed += dt;
  const player = run.player;
  const room = run.room;
  const light = run.light;
  run.loadout = heroLoadout(player);

  // Aim from the mouse.
  player.aim = input.aim;
  light.px = player.x;
  light.py = player.y;
  light.aim = player.aim;
  light.flicker = 0.95 + Math.sin(run.time * 13.1) * 0.025 + Math.sin(run.time * 7.7) * 0.02;
  const radius = lightRadius(light, run.loadout, player.oil, player.tank);
  player.lightRadius = radius;

  // Move.
  moveHero(player, room, input.mx, input.my, dt, run.loadout);
  tickDash(player, room, dt, run.loadout);

  // Swing.
  if (input.attack) beginSwing(player, player.aim, run.loadout);
  if (advanceSwing(player, dt) === 'land') swingHit(run, room, run.fx, run.audio);

  // Dash.
  if (input.dash && canDash(player, run.loadout)) beginDash(player, input.mx, input.my);

  // Gear swaps.
  if (input.lens) cycleSlot(player, 'lens');
  if (input.oilSlot) cycleSlot(player, 'oil');
  if (input.charm) cycleSlot(player, 'charm');
  if (input.key) cycleSlot(player, 'key');

  // The lantern burns.
  player.oil = Math.max(0, player.oil - LIGHT.burn * run.loadout.burn * dt);

  // Monsters and boss.
  updateMonsters(run, room, dt);
  if (room.boss && room.boss.hp > 0) {
    updateBoss(run, room, dt);
    updateBossExtra(run, room, dt);
    if (room.boss.hp <= 0 && !run.bossDefeated) {
      run.bossDefeated = true;
      say(run, room.boss.def.defeat);
      run.audio.sting();
      const cx = 8;
      room.loot.push({ x: cx - 1, y: 4.5, kind: 'relic', relic: RELICS[0], taken: false, glint: 0 });
      room.loot.push({ x: cx + 1, y: 4.5, kind: 'relic', relic: RELICS[1], taken: false, glint: 1 });
      if (run.floor === FLOOR.count) {
        run.screen = 'win';
      }
    }
  }

  pickUpLoot(run);
  stepEffects(run.fx, dt);

  // The door under the hero's nose.
  run.doorHint = findDoorHint(run);

  // The stairs: stand on them to go down.
  if (room.kind === 'stairs' && Math.hypot(player.x - 8, player.y - 8) < 1) {
    run.stairT += dt;
    if (run.stairT > 0.4 && run.floor < FLOOR.count) {
      startFloor(run, run.floor + 1);
    }
  } else {
    run.stairT = 0;
  }

  // The message fades.
  if (run.messageT > 0) {
    run.messageT -= dt;
    if (run.messageT <= 0) run.message = '';
  }

  // The debt.
  if (player.years <= 0) {
    player.years = 0;
    player.alive = false;
    run.screen = 'dead';
  }
  if (player.hp <= 0) {
    player.alive = false;
    run.screen = 'dead';
  }
}
