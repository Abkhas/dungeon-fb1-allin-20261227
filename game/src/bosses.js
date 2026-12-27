// The three named bosses, one on floor 4, floor 8 and floor 12, each stealing light in its own way:
// the Gloamfeeder eats your radius and leaves it eaten, the Mirror Warden mirrors your lantern and
// sends your double after you, the Ash Mother turns your own shadow hostile until you put your
// lantern down. Each boss is a small state machine with three attacks, a light-theft phase and a
// death that repays part of the debt.

export const BOSS_DEFS = [
  {
    id: 'gloamfeeder',
    name: 'THE GLOAMFEEDER',
    title: 'it eats the light and leaves the room wider',
    floor: 4,
    hp: 640,
    damage: 13,
    speed: 1.9,
    scale: 2.6,
    color: '#5a4a7a',
    eye: '#ff4d55',
    accent: '#241c33',
    shape: 'maw',
    /** It eats your radius: each lunge takes a quarter tile and does not give it back. */
    theft: 'radius',
    theftAmount: 0.55,
    phase2: 0.5,
    intro: 'THE GLOAMFEEDER unfolds from the dark and swallows the edge of your light.',
    defeat: 'The Gloamfeeder bursts, and the light it ate comes back as oil.',
  },
  {
    id: 'mirrorwarden',
    name: 'THE MIRROR WARDEN',
    title: 'it copies your lantern and sends the copy for you',
    floor: 8,
    hp: 980,
    damage: 17,
    speed: 2.3,
    scale: 2.4,
    color: '#9fb6d8',
    eye: '#eaffff',
    accent: '#2a3a52',
    shape: 'mirror',
    /** It mirrors your lantern: a twin hero with your reach hunts you while it lives. */
    theft: 'mirror',
    theftAmount: 1,
    phase2: 0.5,
    intro: 'THE MIRROR WARDEN raises a lantern that is not yours.',
    defeat: 'The Mirror Warden cracks, and your reflection goes with it.',
  },
  {
    id: 'ashmother',
    name: 'THE ASH MOTHER',
    title: 'she turns your shadow into a second enemy',
    floor: 12,
    hp: 1500,
    damage: 21,
    speed: 2.1,
    scale: 3.1,
    color: '#c8a888',
    eye: '#ff7a2f',
    accent: '#4a3020',
    shape: 'ash',
    /** She turns your shadow hostile: it grows behind you and strikes when you stand still. */
    theft: 'shadow',
    theftAmount: 1,
    phase2: 0.55,
    intro: 'THE ASH MOTHER stands up out of the ash, and your shadow stands with her.',
    defeat: 'The Ash Mother falls to ash, and the Lantern lets go of your years.',
  },
];

export function bossForFloor(floor) {
  return BOSS_DEFS.find((b) => b.floor === floor) ?? null;
}

/** The boss's stats for the floor it guards. */
export function bossStats(def) {
  return { hp: def.hp, damage: def.damage, speed: def.speed };
}
