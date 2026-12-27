// The floor generator: twelve floors, each a graph of eight rooms on a small grid, drawn from the
// run's seed. Each floor has a start room, a stair room, and a branch that leads to a vault or to
// the floor's boss. Doors are priced by the generator: a room reached through a vault costs oil,
// a room deep behind a boss costs years, and the stair is always behind a priced door. Nothing is
// random at play time, so the same seed always builds the same dungeon.

import { CENTRE, DIRS, makeDoor, makeRoom, TILE_DOOR, TILE_STAIR, TILE_VAULT } from './tiles.js';
import { createRandom, mixSeed } from './random.js';
import { kindsForFloor, scaledStats } from './monsters.js';
import { bossForFloor } from './bosses.js';
import { FLOOR, LIGHT, YEARS } from './config.js';

/** The eight room slots on a floor's grid, in a fixed ring so every floor reads as a path. */
const SLOTS = [
  { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 },
  { x: 1, y: 1 }, { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 1, y: 2 },
];

const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [1, 4], [5, 4]];

/** One floor: rooms, doors, and where the stair, vault and boss sit. */
export function generateFloor(floor, seed) {
  const rng = createRandom(mixSeed(seed, floor * 977));
  const rooms = [];
  for (let i = 0; i < SLOTS.length; i += 1) {
    const slot = SLOTS[i];
    const room = makeRoom(i, slot.x, slot.y);
    room.seed = mixSeed(seed, floor * 7919 + i);
    rooms.push(room);
  }
  const doors = [];
  for (const [a, b] of LINKS) {
    if (!rng.chance(0.62)) continue;
    if (a === 0 && b === 1) continue;
    if (a === 1 && b === 0) continue;
    doors.push(makeDoor(a, b, directionBetween(SLOTS[a], SLOTS[b]), 0, 'room'));
  }
  // The path: room 0 is the start, room 7 is the stair room. Guarantee a way through.
  const start = rooms[0];
  const stairRoom = rooms[7];
  start.kind = 'start';
  stairRoom.kind = 'stairs';
  connectPath(rooms, doors, rng);
  const bossFloor = FLOOR.bosses.includes(floor);
  const vault = bossFloor ? null : pickRoom(rooms, rng, ['start', 'stairs']);
  if (vault !== null) vault.kind = 'vault';
  const bossRoom = bossFloor ? pickRoom(rooms, rng, ['start', 'stairs']) : null;
  if (bossRoom !== null) {
    bossRoom.kind = 'boss';
    bossRoom.bossDef = bossForFloor(floor);
    bossRoom.boss = null;
  }
  // Stairs: the stair tile sits on the room's far edge.
  const stairs = stairRoom.tiles;
  stairs[CENTRE * 17 + CENTRE] = TILE_STAIR;
  if (vault !== null) vault.tiles[CENTRE * 17 + CENTRE] = TILE_VAULT;
  // Price the doors: the stair door costs oil, the vault door costs more, the boss door costs years.
  for (const door of doors) {
    const a = rooms[door.a];
    const b = rooms[door.b];
    const toStair = a.kind === 'stairs' || b.kind === 'stairs';
    const toVault = a.kind === 'vault' || b.kind === 'vault';
    const toBoss = a.kind === 'boss' || b.kind === 'boss';
    if (toBoss) {
      door.kind = 'boss';
      door.toll = YEARS.perFloor;
    } else if (toVault) {
      door.kind = 'vault';
      door.toll = LIGHT.doorToll + 2;
    } else if (toStair) {
      door.kind = 'stair';
      door.toll = LIGHT.doorToll + 1;
    } else {
      door.kind = 'room';
      door.toll = LIGHT.doorToll;
    }
    placeDoorTiles(a, door);
    placeDoorTiles(b, door);
    a.doors.push(door);
    b.doors.push(door);
  }
  // Monsters: more and harder as the floor deepens, and an elite from mid-game.
  const kinds = kindsForFloor(floor);
  for (const room of rooms) {
    room.monsters = [];
    if (room.kind === 'boss') {
      const count = 2 + Math.floor(floor / 4);
      for (let i = 0; i < count; i += 1) room.monsters.push(rollMonster(room, rng, floor, kinds, false));
      continue;
    }
    if (room.kind === 'start') continue;
    const count = Math.min(9, 3 + Math.floor(floor * 0.55) + rng.int(2));
    for (let i = 0; i < count; i += 1) {
      const elite = floor >= 5 && rng.chance(0.16 + floor * 0.012);
      room.monsters.push(rollMonster(room, rng, floor, kinds, elite));
    }
    room.traps = rollTraps(room, rng, floor);
    room.loot = rollLoot(room, rng, floor);
    room.hazard = room.kind === 'vault' ? 2 : 0;
  }
  return { floor, rooms, doors, start: start.index, stair: stairRoom.index, vault: vault === null ? -1 : vault.index, boss: bossRoom === null ? -1 : bossRoom.index };
}

/** The four-direction step between two slots, as a DIRS index. */
function directionBetween(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  for (let i = 0; i < DIRS.length; i += 1) if (DIRS[i].x === dx && DIRS[i].y === dy) return i;
  return 0;
}

/** The door tiles on a room's edge, three tiles wide, so a hero can always find the door. */
function placeDoorTiles(room, door) {
  const d = DIRS[door.dir];
  for (let k = -1; k <= 1; k += 1) {
    const x = d.x !== 0 ? (d.x < 0 ? 0 : 16) : CENTRE + k;
    const y = d.y !== 0 ? (d.y < 0 ? 0 : 16) : CENTRE + k;
    room.tiles[y * 17 + x] = TILE_DOOR;
  }
}

/** Open the links that make a path from the start to the stair (and the boss) if the graph misses one. */
function connectPath(rooms, doors, rng) {
  const target = [7, 3, 5];
  for (const goal of target) {
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length > 0) {
      const at = queue.shift();
      for (const door of doors) {
        const other = door.a === at ? door.b : door.b === at ? door.a : -1;
        if (other >= 0 && !seen.has(other)) {
          seen.add(other);
          queue.push(other);
        }
      }
    }
    if (seen.has(goal)) continue;
    // Bridge to the nearest seen room by a link the ring allows.
    let best = -1;
    let bestCost = Infinity;
    for (let i = 0; i < rooms.length; i += 1) {
      if (!seen.has(i)) continue;
      const cost = Math.abs(SLOTS[i].x - SLOTS[goal].x) + Math.abs(SLOTS[i].y - SLOTS[goal].y);
      if (cost < bestCost) {
        bestCost = cost;
        best = i;
      }
    }
    if (best < 0) continue;
    const bridge = makeDoor(Math.min(best, goal), Math.max(best, goal), directionBetween(SLOTS[Math.min(best, goal)], SLOTS[Math.max(best, goal)]), 0, 'room');
    doors.push(bridge);
  }
}

function pickRoom(rooms, rng, avoid) {
  const choices = rooms.filter((r) => !avoid.includes(r.kind));
  if (choices.length === 0) return null;
  return choices[rng.int(choices.length)];
}

/** A monster instance for a room, positioned away from the door edges and the centre. */
function rollMonster(room, rng, floor, kinds, elite) {
  const kind = kinds[rng.int(kinds.length)];
  const stats = scaledStats(kind, floor, elite);
  const x = 3 + rng.int(11);
  const y = 3 + rng.int(11);
  return {
    kind: kind.id,
    x: x + 0.5,
    y: y + 0.5,
    hp: stats.hp,
    maxHp: stats.hp,
    damage: stats.damage,
    speed: stats.speed,
    elite,
    alert: 0,
    wind: 0,
    windMax: 0,
    stun: 0,
    hurt: 0,
    face: 0,
    phase: rng() * 6.28,
    dead: 0,
    id: room.seed + room.monsters.length * 31,
  };
}

/** Trap instances: spike plates and snares, more of them deeper down. */
function rollTraps(room, rng, floor) {
  const traps = [];
  const count = Math.min(6, 1 + rng.int(2 + Math.floor(floor / 3)));
  for (let i = 0; i < count; i += 1) {
    const x = 2 + rng.int(13);
    const y = 2 + rng.int(13);
    if (Math.abs(x - CENTRE) < 2 && Math.abs(y - CENTRE) < 2) continue;
    traps.push({ x: x + 0.5, y: y + 0.5, armed: true, kind: rng.chance(0.5) ? 'spike' : 'snare', timer: 0 });
  }
  return traps;
}

/** Loot on the floor: a relic, oil, or a vial, with the odd coin pile. */
function rollLoot(room, rng, floor) {
  const loot = [];
  const count = room.kind === 'vault' ? 3 : 1 + (rng.chance(0.4) ? 1 : 0);
  for (let i = 0; i < count; i += 1) {
    const x = 2 + rng.int(13);
    const y = 2 + rng.int(13);
    const roll = rng();
    if (room.kind === 'vault' || roll < 0.34) {
      loot.push({ x: x + 0.5, y: y + 0.5, kind: 'relic', taken: false, glint: rng() * 6.28, tier: room.kind === 'vault' ? 2 : 1 });
    } else if (roll < 0.72) {
      loot.push({ x: x + 0.5, y: y + 0.5, kind: 'oil', amount: 16 + rng.int(10) + floor * 2, taken: false, glint: rng() * 6.28 });
    } else {
      loot.push({ x: x + 0.5, y: y + 0.5, kind: 'vial', amount: 18 + rng.int(10), taken: false, glint: rng() * 6.28 });
    }
  }
  return loot;
}
