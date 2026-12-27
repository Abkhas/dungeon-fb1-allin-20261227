// Every tuning number, colour and the game's one palette in a single place: Lantern Debt commits
// to one mood, warm lantern amber against a cold blue dark, held across every floor. The world
// renders at a fixed logical size and the renderer scales it to the window, so no rule here
// depends on the screen's size.
//
// Light is the whole game: LIGHT.radius is the hero's weapon reach, map memory and survival.

/** The fixed logical playfield the scene is drawn into. */
export const FIELD = { width: 1024, height: 640 };

/** The simulation's fixed step in seconds; the loop runs at 60 updates a second. */
export const STEP = 1 / 60;

export const TILE = 50;
export const ROOM_TILES = 17;
export const ROOM_STRIDE = ROOM_TILES + 1;

/** The perspective floor: vertical foreshortening and the vanishing point's height. */
export const VIEW = { flat: 0.62, vanish: 0.42, near: 1.16 };

export const PALETTE = {
  backdrop: '#06080c',
  ink: '#0a0d12',
  wallFar: '#141a25',
  wallMid: '#1b2331',
  wallNear: '#242d3d',
  floorFar: '#10151e',
  floorMid: '#151b26',
  floorNear: '#1a2230',
  tileLine: '#0b0f16',
  amber: '#ffb24d',
  amberDeep: '#c9671a',
  amberPale: '#ffe2a8',
  ember: '#ff7a2f',
  bone: '#e9e0cc',
  boneDim: '#a99f8a',
  blood: '#b32a33',
  bloodBright: '#ff4d55',
  green: '#8fd9a4',
  greenDeep: '#2f7d55',
  purple: '#a37bd9',
  blue: '#7fb6ff',
  steel: '#8f9bb0',
  shadow: '#05070b',
  gold: '#f6cf6a',
};

/** How a floor looks: one warm-near / cool-far ramp that darkens and cools as the debt deepens. */
export const FLOOR_MOODS = [
  { far: '#161b27', mid: '#1a2232', near: '#212a3c', wallFar: '#1d2432', wallMid: '#28313f', wallNear: '#39425a', haze: '#1a2133', fog: 0.22 },
  { far: '#151a26', mid: '#18202e', near: '#1f2737', wallFar: '#1b2230', wallMid: '#252e3e', wallNear: '#343d54', haze: '#171d2c', fog: 0.24 },
  { far: '#141926', mid: '#172030', near: '#1d2738', wallFar: '#1a2132', wallMid: '#243040', wallNear: '#33405a', haze: '#151b2a', fog: 0.26 },
  { far: '#131826', mid: '#162030', near: '#1c2637', wallFar: '#19212f', wallMid: '#23303f', wallNear: '#32415b', haze: '#141a29', fog: 0.28 },
  { far: '#121727', mid: '#152030', near: '#1b2537', wallFar: '#18202e', wallMid: '#22303e', wallNear: '#31405a', haze: '#131929', fog: 0.3 },
  { far: '#111628', mid: '#141f31', near: '#1a2438', wallFar: '#17202e', wallMid: '#21303e', wallNear: '#303f5a', haze: '#121828', fog: 0.32 },
  { far: '#101528', mid: '#131e31', near: '#192337', wallFar: '#161f2d', wallMid: '#20303d', wallNear: '#2f3e59', haze: '#111727', fog: 0.34 },
  { far: '#0f1428', mid: '#121d30', near: '#182236', wallFar: '#151e2c', wallMid: '#1f2f3c', wallNear: '#2e3d58', haze: '#101626', fog: 0.36 },
  { far: '#0e1327', mid: '#111c2f', near: '#172135', wallFar: '#141d2b', wallMid: '#1e2e3b', wallNear: '#2d3c57', haze: '#0f1525', fog: 0.38 },
  { far: '#0d1226', mid: '#101b2e', near: '#162034', wallFar: '#131c2a', wallMid: '#1d2d3a', wallNear: '#2c3b56', haze: '#0e1424', fog: 0.4 },
  { far: '#0c1125', mid: '#0f1a2d', near: '#151f33', wallFar: '#121b29', wallMid: '#1c2c39', wallNear: '#2b3a55', haze: '#0d1323', fog: 0.42 },
  { far: '#0b1024', mid: '#0e192c', near: '#141e32', wallFar: '#111a28', wallMid: '#1b2b38', wallNear: '#2a3954', haze: '#0c1222', fog: 0.45 },
];

export const LIGHT = {
  /** The lantern's radius at full tank, in tiles: also the hero's weapon reach and map memory. */
  radius: 4.2,
  radiusMin: 1.1,
  /** Oil burned per second while the lantern is lit. */
  burn: 0.62,
  /** Oil the lantern holds. */
  capacity: 100,
  /** Oil a door's toll costs when paid. */
  doorToll: 4,
  /** Oil that bright kills drop. */
  brightDrop: 7,
  /** Oil that dim kills drop (and better gear). */
  dimDrop: 2,
  /** Below this fraction of the tank the light is dim and monsters heal faster. */
  dimThreshold: 0.34,
  /** Monsters in the dark regain this fraction of health a second. */
  darkHeal: 0.045,
  /** The lit radius's soft edge, in world units. */
  edge: 0.35,
};

export const HERO = {
  radius: 0.3,
  speed: 4.4,
  hp: 100,
  /** Invulnerability after a hit, in seconds. */
  iframes: 0.6,
  /** Wind-up before a swing lands. */
  windup: 0.06,
  /** Recovery after a swing. */
  recovery: 0.16,
  /** The lantern's reach in tiles: the weapon's own range. */
  reach: 1,
  knockback: 5.4,
  /** Years the hero starts with. */
  years: 60,
};

export const YEARS = {
  /** Years the Lantern takes at the top of each floor. */
  perFloor: 3,
  /** Years a deep-floor monster's death in the dark can cost. */
  darkDeath: 2,
  /** Years the final boss costs if it wins. */
  ash: 12,
};

export const MONSTER = {
  aggro: 9.5,
  /** Telegraph before a strike lands. */
  telegraph: 0.55,
  /** Damage a telegraph strike deals before floor scaling. */
  strike: 9,
  knockback: 4.2,
  hitStop: 0.06,
  deathFade: 0.6,
  maxHpScale: 0.2,
};

export const FLOOR = {
  count: 12,
  rooms: 8,
  bosses: [4, 8, 12],
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = '"Cascadia Mono", "Consolas", monospace';

/** The key the mute flag and the best depth are kept under (this browser only). */
export const STORE_KEY = 'lantern-debt.v1';
