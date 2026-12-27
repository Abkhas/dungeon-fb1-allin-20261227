// The dungeon's shared structures: tile codes, a room and the floor graph, with the pure helpers
// that read and walk them. No drawing and no browser in here, so the generator and the simulation
// both build on the same definitions.

export const TILE_EMPTY = 0;
export const TILE_FLOOR = 1;
export const TILE_WALL = 2;
export const TILE_DOOR = 3;
export const TILE_VAULT = 4;
export const TILE_STAIR = 5;

/** The four axis directions, in the order the generator and the door placement use them. */
export const DIRS = [
  { x: 0, y: -1, name: 'north' },
  { x: 1, y: 0, name: 'east' },
  { x: 0, y: 1, name: 'south' },
  { x: -1, y: 0, name: 'west' },
];

/** A room's centre, in tiles, inside its own grid. */
export const CENTRE = 8;

/** Whether a room tile is walkable. */
export function walkable(tile) {
  return tile === TILE_FLOOR || tile === TILE_DOOR || tile === TILE_VAULT || tile === TILE_STAIR;
}

/** The tile at a room-local position, clamped to the room's edge. */
export function tileAt(room, x, y) {
  const tx = Math.max(0, Math.min(16, Math.floor(x)));
  const ty = Math.max(0, Math.min(16, Math.floor(y)));
  return room.tiles[ty * 17 + tx];
}

/** A fresh room: walled, floored, with its centre cleared for the spawn. */
export function makeRoom(index, gx, gy) {
  const tiles = new Uint8Array(17 * 17);
  for (let y = 0; y < 17; y += 1) {
    for (let x = 0; x < 17; x += 1) {
      const edge = x === 0 || y === 0 || x === 16 || y === 16;
      tiles[y * 17 + x] = edge ? TILE_WALL : TILE_FLOOR;
    }
  }
  return {
    index,
    gx,
    gy,
    tiles,
    doors: [],
    monsters: [],
    traps: [],
    loot: [],
    lit: false,
    explored: false,
    tolled: false,
    cleared: false,
    boss: null,
    kind: 'room',
    seed: 0,
    clearedAt: 0,
    visited: false,
    hazard: 0,
  };
}

/** The door object between two rooms, with the toll the generator priced it at. */
export function makeDoor(roomA, roomB, dir, toll, kind) {
  return { a: roomA, b: roomB, dir, toll, kind, open: false, from: -1, to: -1 };
}

/** The world position of a door on a room's edge, in room-local tile units. */
export function doorPosition(room, door) {
  const d = DIRS[door.dir];
  if (d.x !== 0) return { x: d.x < 0 ? 0 : 16, y: CENTRE };
  return { x: CENTRE, y: d.y < 0 ? 0 : 16 };
}

/** The position a hero enters a room at, a little inside its door. */
export function entryPosition(room, door) {
  const d = DIRS[door.dir];
  const p = doorPosition(room, door);
  return { x: p.x - d.x * 1.2, y: p.y - d.y * 1.2 };
}

/** Whether a room-local position stands on a walkable tile. */
export function isOpen(room, x, y) {
  return walkable(tileAt(room, x, y));
}
