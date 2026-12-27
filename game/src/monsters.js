// The dungeon's monsters: 24 kinds, each with its own silhouette, colour and how it lives with the
// light. Every kind reads the same three facts: lit, bright and dim. Monsters that love the dark
// move faster and heal in it; monsters that fear the light slow down and take more damage in it;
// moths are drawn to the flame and die in it. Stats are per floor 1 and scale with depth.
//
// The renderer draws each kind from a small shape recipe below, so every kind is recognisable at
// 32px and the palette stays the game's own.

export const MONSTER_KINDS = [
  { id: 'shadeling', name: 'Shadeling', hp: 22, speed: 2.9, damage: 6, reach: 1.0, aggro: 8, fearLight: false, loveDark: true, shape: 'blob', color: '#7f8fb8', eye: '#ffe2a8', accent: '#2d3550', scale: 1.0, drop: 'oil', tier: 0 },
  { id: 'tallowmoth', name: 'Tallow Moth', hp: 12, speed: 3.8, damage: 3, reach: 0.8, aggro: 10, fearLight: false, loveDark: false, moth: true, shape: 'moth', color: '#e8dcc0', eye: '#ff7a2f', accent: '#7a6444', scale: 0.85, drop: 'oil', tier: 0 },
  { id: 'cinderrat', name: 'Cinder Rat', hp: 10, speed: 4.4, damage: 2, reach: 0.8, aggro: 9, fearLight: false, loveDark: false, shape: 'rat', color: '#9b6a4e', eye: '#ff4d55', accent: '#4a2a1e', scale: 0.75, drop: 'oil', tier: 0 },
  { id: 'wickwisp', name: 'Wick Wisp', hp: 16, speed: 2.4, damage: 4, reach: 0.7, aggro: 8, fearLight: false, loveDark: true, floating: true, shape: 'wisp', color: '#9fe8ff', eye: '#eaffff', accent: '#2b5a7a', scale: 0.9, drop: 'oil', tier: 0 },
  { id: 'miretoad', name: 'Mire Toad', hp: 30, speed: 1.9, damage: 7, reach: 1.2, aggro: 7, fearLight: false, loveDark: false, shape: 'toad', color: '#5f7d4f', eye: '#d8ff8a', accent: '#2b3a22', scale: 1.05, drop: 'oil', tier: 0 },
  { id: 'brinelurker', name: 'Brine Lurker', hp: 26, speed: 3.1, damage: 6, reach: 1.0, aggro: 9, fearLight: false, loveDark: true, shape: 'spider', color: '#3f5a6e', eye: '#7fb6ff', accent: '#1b2a36', scale: 1.0, drop: 'oil', tier: 1 },
  { id: 'ashhound', name: 'Ash Hound', hp: 24, speed: 4.7, damage: 5, reach: 0.9, aggro: 11, fearLight: false, loveDark: false, lunge: true, shape: 'hound', color: '#8a8578', eye: '#ffb24d', accent: '#3a362f', scale: 0.95, drop: 'oil', tier: 1 },
  { id: 'duskprowler', name: 'Dusk Prowler', hp: 32, speed: 3.5, damage: 8, reach: 1.1, aggro: 9, fearLight: false, loveDark: true, shape: 'cat', color: '#6b5f86', eye: '#c9a8ff', accent: '#2c2740', scale: 1.05, drop: 'gear', tier: 1 },
  { id: 'glowcap', name: 'Glowcap', hp: 20, speed: 1.6, damage: 4, reach: 1.0, aggro: 7, fearLight: false, loveDark: false, shape: 'cap', color: '#d8f0b0', eye: '#b9ff8a', accent: '#4f6a3a', scale: 0.9, drop: 'oil', tier: 1 },
  { id: 'lampwretch', name: 'Lamp Wretch', hp: 34, speed: 2.7, damage: 9, reach: 1.2, aggro: 9, fearLight: true, shape: 'wretch', color: '#c98a4b', eye: '#ffe2a8', accent: '#5a3520', scale: 1.1, drop: 'gear', tier: 1 },
  { id: 'glassmoth', name: 'Glass Moth', hp: 18, speed: 4.2, damage: 5, reach: 0.8, aggro: 10, fearLight: false, loveDark: false, moth: true, shape: 'moth', color: '#a9e4e0', eye: '#ffb24d', accent: '#4a6e6a', scale: 0.95, drop: 'oil', tier: 2 },
  { id: 'stairrat', name: 'Stair Rat', hp: 22, speed: 4.9, damage: 4, reach: 0.8, aggro: 10, fearLight: false, loveDark: false, shape: 'rat', color: '#b08a6a', eye: '#ffd08a', accent: '#5a3a2a', scale: 0.85, drop: 'oil', tier: 2 },
  { id: 'tollwisp', name: 'Toll Wisp', hp: 26, speed: 2.9, damage: 6, reach: 0.8, aggro: 9, fearLight: false, loveDark: true, floating: true, shape: 'wisp', color: '#c9a8ff', eye: '#fff0ff', accent: '#4a2f6a', scale: 0.95, drop: 'gear', tier: 2 },
  { id: 'brassmantis', name: 'Brass Mantis', hp: 40, speed: 3.9, damage: 11, reach: 1.3, aggro: 10, fearLight: false, loveDark: false, shape: 'mantis', color: '#c9a35a', eye: '#ffe2a8', accent: '#5a4420', scale: 1.1, drop: 'gear', tier: 2 },
  { id: 'quenchjack', name: 'Quenchjack', hp: 46, speed: 2.3, damage: 10, reach: 1.1, aggro: 8, fearLight: false, loveDark: false, quench: true, shape: 'jack', color: '#6a8aa8', eye: '#7fb6ff', accent: '#2a3d52', scale: 1.15, drop: 'oil', tier: 2 },
  { id: 'gravebellow', name: 'Grave Bellow', hp: 60, speed: 2.1, damage: 13, reach: 1.4, aggro: 8, fearLight: true, shape: 'bellow', color: '#7a6a5a', eye: '#ffb24d', accent: '#3a2f24', scale: 1.3, drop: 'gear', tier: 3 },
  { id: 'shardkite', name: 'Shard Kite', hp: 28, speed: 3.3, damage: 8, reach: 0.9, aggro: 9, fearLight: false, loveDark: true, shape: 'kite', color: '#8fb0d8', eye: '#eaffff', accent: '#2f445e', scale: 1.0, drop: 'gear', tier: 3 },
  { id: 'wormpriest', name: 'Worm Priest', hp: 52, speed: 2.0, damage: 9, reach: 1.0, aggro: 8, fearLight: false, loveDark: false, healer: true, shape: 'priest', color: '#c8b8a0', eye: '#ff7a2f', accent: '#5a4a3a', scale: 1.15, drop: 'gear', tier: 3 },
  { id: 'hollowchoir', name: 'Hollow Choir', hp: 38, speed: 2.6, damage: 7, reach: 1.0, aggro: 10, fearLight: false, loveDark: false, summoner: true, shape: 'choir', color: '#b8a8c8', eye: '#ffe2a8', accent: '#4a3a5a', scale: 1.1, drop: 'gear', tier: 3 },
  { id: 'cinderveil', name: 'Cinder Veil', hp: 44, speed: 3.4, damage: 12, reach: 1.0, aggro: 10, fearLight: false, loveDark: true, burning: true, shape: 'veil', color: '#e07a3a', eye: '#ffe2a8', accent: '#5a2a14', scale: 1.05, drop: 'gear', tier: 4 },
  { id: 'mireabbot', name: 'Mire Abbot', hp: 70, speed: 1.8, damage: 14, reach: 1.3, aggro: 7, fearLight: true, shape: 'abbot', color: '#6a8a6a', eye: '#d8ff8a', accent: '#2a3a2a', scale: 1.3, drop: 'gear', tier: 4 },
  { id: 'inkwing', name: 'Inkwing', hp: 36, speed: 4.4, damage: 9, reach: 0.9, aggro: 11, fearLight: false, loveDark: true, floating: true, shape: 'wing', color: '#3a3a5a', eye: '#ff4d55', accent: '#181828', scale: 1.05, drop: 'gear', tier: 4 },
  { id: 'saltking', name: 'Salt Knight', hp: 90, speed: 2.6, damage: 16, reach: 1.3, aggro: 9, fearLight: false, loveDark: false, armour: true, shape: 'knight', color: '#d8d0c0', eye: '#ffb24d', accent: '#5a5448', scale: 1.25, drop: 'gear', tier: 5 },
  { id: 'ashwraith', name: 'Ash Wraith', hp: 64, speed: 3.7, damage: 15, reach: 1.1, aggro: 10, fearLight: true, loveDark: true, shape: 'wraith', color: '#c8b8b0', eye: '#ff4d55', accent: '#4a3a3a', scale: 1.2, drop: 'gear', tier: 5 },
];

/** The elite suffix added to a mid-game and deep monster's name, and what it changes. */
export const ELITE = { hp: 1.7, damage: 1.25, speed: 1.08, tint: '#ff7a2f' };

/**
 * What a kind does differently in the light. `lit` is inside the lantern's radius, `bright` is a
 * full tank, `dim` is a low tank. Returned as three multipliers so the simulation reads one place.
 */
export function lightResponse(kind, lit, bright, dim) {
  if (kind.moth) return { speed: lit ? 1.35 : 0.7, damage: 1, heal: 0, burn: lit ? 1.6 : 0 };
  if (kind.fearLight) {
    if (lit && bright) return { speed: 0.55, damage: 0.75, heal: 0, burn: 0 };
    if (lit) return { speed: 0.8, damage: 1, heal: 0, burn: 0 };
    return { speed: 1.15, damage: 1.1, heal: 0, burn: 0 };
  }
  if (kind.loveDark) {
    if (!lit) return { speed: 1.22, damage: 1.15, heal: 0.045, burn: 0 };
    if (dim) return { speed: 1.08, damage: 1.05, heal: 0.01, burn: 0 };
    return { speed: 0.92, damage: 1, heal: 0, burn: 0 };
  }
  if (!lit) return { speed: 1.1, damage: 1.05, heal: 0.035, burn: 0 };
  return { speed: 1, damage: 1, heal: 0, burn: 0 };
}

/** Kinds that may appear on a floor, from its depth: the list grows with the floors. */
export function kindsForFloor(floor) {
  return MONSTER_KINDS.filter((k) => k.tier <= Math.min(5, Math.floor((floor - 1) / 2.4)));
}

/** The kind object for an id (the generator stores ids, the simulation looks them up). */
const BY_ID = new Map(MONSTER_KINDS.map((k) => [k.id, k]));
export function kindById(id) {
  return BY_ID.get(id) ?? MONSTER_KINDS[0];
}

/** A monster's stats at a floor, before the elite multiplier. */
export function scaledStats(kind, floor, elite) {
  const depth = Math.max(0, floor - 1);
  const hpScale = 1 + depth * 0.34 + depth * depth * 0.012;
  const dmgScale = 1 + depth * 0.2;
  const eliteHp = elite ? ELITE.hp : 1;
  const eliteDmg = elite ? ELITE.damage : 1;
  return {
    hp: Math.round(kind.hp * hpScale * eliteHp),
    damage: kind.damage * dmgScale * eliteDmg,
    speed: kind.speed * (elite ? ELITE.speed : 1),
  };
}
