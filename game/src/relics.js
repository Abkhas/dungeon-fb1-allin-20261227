// The relics: 36 tools in four slots, each changing a fight in a way you can see. A lens reshapes
// the lantern's light (and so your reach and arc), an oil changes the flame's colour, what it
// burns and how fast it spends, a charm bends the debt itself, and a shadow key changes what the
// dark gives back. Four slots are equipped at once; the inventory holds everything found.
//
// Every effect is a plain multiplier the combat and light code read each frame, so swapping gear
// visibly changes the next swing and the cone drawn on the floor.

export const SLOTS = ['lens', 'oil', 'charm', 'key'];

export const RELICS = [
  // ---- lenses: they reshape the light cone on the floor ----
  { id: 'spear', slot: 'lens', name: 'Spear Lens', blurb: 'a narrow spear of light, 1.9x reach', color: '#ffd08a', arc: 0.62, reach: 1.9, damage: 1.05, burn: 1.15 },
  { id: 'wide', slot: 'lens', name: 'Fan Lens', blurb: 'a wide fan, 2.2x arc', color: '#ffb24d', arc: 2.2, reach: 1.0, damage: 0.85, burn: 1.0 },
  { id: 'ring', slot: 'lens', name: 'Ring Lens', blurb: 'light in every direction', color: '#ffe2a8', arc: 6.3, reach: 0.72, damage: 0.7, burn: 1.25 },
  { id: 'prism', slot: 'lens', name: 'Prism Cut', blurb: '3 split spears that scatter', color: '#9fe8ff', arc: 0.42, reach: 1.5, damage: 0.62, burn: 1.1, split: 3, spread: 0.75 },
  { id: 'twin', slot: 'lens', name: 'Twin Wick', blurb: 'two close spears, one cut each', color: '#ffb24d', arc: 0.4, reach: 1.55, damage: 0.85, burn: 1.1, split: 2, spread: 0.34 },
  { id: 'mirrorlens', slot: 'lens', name: 'Mirror Shard', blurb: 'light bounces off one wall', color: '#c9a8ff', arc: 0.5, reach: 1.6, damage: 0.9, burn: 1.05, bounce: 1 },
  { id: 'lancet', slot: 'lens', name: 'Lancet', blurb: 'a thin long blade of light', color: '#ff7a2f', arc: 0.3, reach: 2.15, damage: 1.3, burn: 1.25 },
  { id: 'smoke', slot: 'lens', name: 'Smoke Lens', blurb: 'short, thick, dims monsters', color: '#a99f8a', arc: 1.5, reach: 0.95, damage: 0.9, burn: 0.75, slow: 0.72 },
  { id: 'sieve', slot: 'lens', name: 'Sieve', blurb: 'light through many holes, all round', color: '#8fd9a4', arc: 6.3, reach: 0.95, damage: 0.55, burn: 0.9, split: 8, spread: 6.3 },
  { id: 'eclipse', slot: 'lens', name: 'Eclipse', blurb: 'reach 2.6, light barely shows', color: '#7fb6ff', arc: 0.55, reach: 2.6, damage: 1.15, burn: 0.85, dimLit: true },

  // ---- oils: they change the flame, what it burns and how fast ----
  { id: 'tallow', slot: 'oil', name: 'Tallow Oil', blurb: 'burns slow and plain', color: '#ffb24d', burn: 0.8, damage: 1, effect: 'plain' },
  { id: 'cinder', slot: 'oil', name: 'Cinder Oil', blurb: 'bright, short, monsters fear it', color: '#ff7a2f', burn: 1.35, damage: 1.1, effect: 'fear', bright: 1.15 },
  { id: 'graveoil', slot: 'oil', name: 'Grave Oil', blurb: 'burning light that hurts the dead', color: '#8fd9a4', burn: 1.05, damage: 1, effect: 'undead', bonus: 1.35 },
  { id: 'moonoil', slot: 'oil', name: 'Moonglass Oil', blurb: 'pale flame that spends slowly', color: '#b8d8ff', burn: 0.55, damage: 0.95, effect: 'thrift' },
  { id: 'lampblack', slot: 'oil', name: 'Lampblack Oil', blurb: 'dark flame; monsters look past you', color: '#8f9bb0', burn: 0.7, damage: 1.15, effect: 'sneak', radius: 0.82 },
  { id: 'quench', slot: 'oil', name: 'Quench Oil', blurb: 'cold flame, douses monsters', color: '#9fe8ff', burn: 0.95, damage: 0.95, effect: 'slow' },
  { id: 'sunrend', slot: 'oil', name: 'Sunrend Oil', blurb: 'a sun in a bottle; spends fast', color: '#ffe2a8', burn: 1.7, damage: 1.25, effect: 'burn', bright: 1.3 },
  { id: 'rotwax', slot: 'oil', name: 'Rotwax', blurb: 'poison smoke, damage over time', color: '#b9d96a', burn: 0.9, damage: 0.9, effect: 'poison' },
  { id: 'echo', slot: 'oil', name: 'Echo Oil', blurb: 'the flame repeats your strike', color: '#c9a8ff', burn: 1.15, damage: 0.8, effect: 'echo' },
  { id: 'emberdew', slot: 'oil', name: 'Emberdew', blurb: 'oil that drops from kills doubles', color: '#f6cf6a', burn: 0.85, damage: 1, effect: 'bounty' },

  // ---- charms: they bend the debt ----
  { id: 'pity', slot: 'charm', name: 'Pity Lamp', blurb: 'oil burns 20% slower', color: '#ffd08a', burn: 0.8 },
  { id: 'wicksaint', slot: 'charm', name: "Saint's Wick", blurb: 'monsters in your light lose hp', color: '#ffe2a8', litDps: 3.2 },
  { id: 'ashcrown', slot: 'charm', name: 'Crown of Ashes', blurb: 'monsters in the dark slow 20%', color: '#c8b8a0', darkSlow: 0.8 },
  { id: 'thimble', slot: 'charm', name: 'Thimble of Coins', blurb: 'bright kills drop 2x oil', color: '#f6cf6a', oilGain: 2 },
  { id: 'hingegrease', slot: 'charm', name: 'Hinge Grease', blurb: 'doors cost half their toll', color: '#b9d96a', toll: 0.5 },
  { id: 'bonetally', slot: 'charm', name: 'Bone Tally', blurb: 'shows monster health bars', color: '#e9e0cc', hpBars: true },
  { id: 'wardslate', slot: 'charm', name: 'Ward Slate', blurb: 'take 25% less damage', color: '#8f9bb0', armour: 0.75 },
  { id: 'spikedboots', slot: 'charm', name: 'Spiked Boots', blurb: 'shift dashes through danger', color: '#c9671a', dash: true },
  { id: 'hawkfeather', slot: 'charm', name: 'Hawk Feather', blurb: 'reach +15%', color: '#a99f8a', reach: 1.15 },
  { id: 'saintsigil', slot: 'charm', name: 'Saint Sigil', blurb: 'monsters in your light slow 15%', color: '#ffe2a8', litSlow: 0.85 },
  { id: 'ironmask', slot: 'charm', name: 'Iron Mask', blurb: 'half the knockback against you', color: '#8f9bb0', pushResist: 0.5 },
  { id: 'wicker', slot: 'charm', name: 'Wicker Soles', blurb: 'move 12% faster', color: '#c9a35a', speed: 1.12 },
  { id: 'votive', slot: 'charm', name: 'Votive Chain', blurb: 'each room entered: +2 oil', color: '#ffb24d', roomOil: 2 },
  { id: 'cracked', slot: 'charm', name: 'Cracked Lens', blurb: 'light radius +10%, burn +10%', color: '#9fe8ff', radius: 1.1, burn: 1.1 },
  { id: 'thirdwatch', slot: 'charm', name: 'Third Watch', blurb: 'iframes double after a hit', color: '#7fb6ff', iframes: 2 },
  { id: 'embervest', slot: 'charm', name: 'Ember Vest', blurb: 'max health +25', color: '#ff7a2f', hp: 25 },
  { id: 'bellrope', slot: 'charm', name: 'Bell Rope', blurb: 'rooms you leave dark stay dark', color: '#a99f8a', holdDark: true },
  { id: 'tinderbox', slot: 'charm', name: 'Tinderbox', blurb: 'doors open free but cost 1 year', color: '#ffd08a', doorYears: 1 },
  { id: 'guttercrown', slot: 'charm', name: 'Gutter Crown', blurb: 'loot from dim kills is +1 tier', color: '#b32a33', gearUp: 1 },
  { id: 'lastlight', slot: 'charm', name: 'Last Light', blurb: 'below 20% oil: damage +35%', color: '#ff4d55', lastLight: 0.35 },
  { id: 'coppernail', slot: 'charm', name: 'Copper Nail', blurb: 'kill in bright light: +1 year', color: '#c9671a', brightYear: 1 },
  { id: 'gravecandle', slot: 'charm', name: 'Grave Candle', blurb: 'the dead drop 1 extra oil', color: '#a99f8a', corpseOil: 1 },
  { id: 'woundknot', slot: 'charm', name: 'Wound Knot', blurb: 'heal 4 on each kill', color: '#8fd9a4', lifesteal: 4 },

  // ---- shadow keys: they change what the dark gives back ----
  { id: 'keytallow', slot: 'key', name: 'Tallow Key', blurb: 'dark kills drop better gear', color: '#ffb24d', darkGear: 1.35 },
  { id: 'keylantern', slot: 'key', name: 'Lantern Key', blurb: 'doors cost 2 oil less', color: '#ffe2a8', toll: 2 },
  { id: 'keypale', slot: 'key', name: 'Pale Key', blurb: 'vaults open without a toll', color: '#b8d8ff', vaultFree: true },
  { id: 'keyblood', slot: 'key', name: 'Blood Key', blurb: 'a dark kill costs 1 year less', color: '#ff4d55', darkYears: 1 },
  { id: 'keygrave', slot: 'key', name: 'Grave Key', blurb: 'elites drop double oil', color: '#8fd9a4', eliteOil: 2 },
  { id: 'keygloam', slot: 'key', name: 'Gloam Key', blurb: 'boss theft cut by a third', color: '#a37bd9', theft: 0.66 },
];

const BY_ID = new Map(RELICS.map((r) => [r.id, r]));
export function relicById(id) {
  return BY_ID.get(id) ?? null;
}

/** The starting four slots: the plain Fan Lens, plain oil, no charm, no key. */
export const START_LOADOUT = ['wide', 'tallow', null, null];

/** A relic's number, with a default when it does not carry one. */
export function num(relic, field, fallback) {
  if (relic === null || relic === undefined) return fallback;
  const value = relic[field];
  return value === undefined ? fallback : value;
}

/** The four equipped relics merged into the one multiplier set the simulation reads. */
export function resolveLoadout(equipped) {
  const out = {
    arc: 0.95, reach: 1, damage: 1, burn: 1, split: 1, spread: 0,
    color: '#ffb24d', oilEffect: 'plain', bonus: 1, radius: 1, slow: 1, dimLit: false,
    armour: 1, dash: false, hp: 0, speed: 1, iframes: 1, tollScale: 1, tollFlat: 0,
    doorYears: 0, darkGear: 1, vaultFree: false, darkYears: 1, eliteOil: 1, theft: 1,
    litDps: 0, darkSlow: 1, oilGain: 1, hpBars: false, litSlow: 1, pushResist: 1, roomOil: 0,
    gearUp: 0, lastLight: 0, brightYear: 0, corpseOil: 0, lifesteal: 0, holdDark: false,
    bright: 1, fear: false, undead: false, poison: false, echo: false, bounty: false, thrift: false, sneak: false,
  };
  for (const slot of SLOTS) {
    const relic = equipped[slot];
    if (relic === null || relic === undefined) continue;
    if (relic.arc !== undefined) out.arc = relic.arc;
    if (relic.reach !== undefined) out.reach *= relic.reach;
    if (relic.damage !== undefined) out.damage *= relic.damage;
    if (relic.burn !== undefined) out.burn *= relic.burn;
    if (relic.split !== undefined) out.split = relic.split;
    if (relic.spread !== undefined) out.spread = relic.spread;
    if (relic.color !== undefined) out.color = relic.color;
    if (relic.radius !== undefined) out.radius *= relic.radius;
    if (relic.slow !== undefined) out.slow *= relic.slow;
    if (relic.dimLit !== undefined) out.dimLit = relic.dimLit;
    if (relic.armour !== undefined) out.armour *= relic.armour;
    if (relic.dash !== undefined) out.dash = relic.dash;
    if (relic.hp !== undefined) out.hp += relic.hp;
    if (relic.speed !== undefined) out.speed *= relic.speed;
    if (relic.iframes !== undefined) out.iframes *= relic.iframes;
    if (relic.toll !== undefined) out.tollScale *= relic.toll;
    if (relic.tollFlat !== undefined) out.tollFlat += relic.tollFlat;
    if (relic.doorYears !== undefined) out.doorYears += relic.doorYears;
    if (relic.darkGear !== undefined) out.darkGear *= relic.darkGear;
    if (relic.vaultFree !== undefined) out.vaultFree = true;
    if (relic.darkYears !== undefined) out.darkYears = Math.max(out.darkYears, relic.darkYears);
    if (relic.eliteOil !== undefined) out.eliteOil = relic.eliteOil;
    if (relic.theft !== undefined) out.theft *= relic.theft;
    if (relic.litDps !== undefined) out.litDps += relic.litDps;
    if (relic.darkSlow !== undefined) out.darkSlow *= relic.darkSlow;
    if (relic.oilGain !== undefined) out.oilGain *= relic.oilGain;
    if (relic.hpBars !== undefined) out.hpBars = relic.hpBars;
    if (relic.litSlow !== undefined) out.litSlow *= relic.litSlow;
    if (relic.pushResist !== undefined) out.pushResist *= relic.pushResist;
    if (relic.roomOil !== undefined) out.roomOil += relic.roomOil;
    if (relic.gearUp !== undefined) out.gearUp += relic.gearUp;
    if (relic.lastLight !== undefined) out.lastLight = relic.lastLight;
    if (relic.brightYear !== undefined) out.brightYear = relic.brightYear;
    if (relic.corpseOil !== undefined) out.corpseOil = relic.corpseOil;
    if (relic.lifesteal !== undefined) out.lifesteal = relic.lifesteal;
    if (relic.holdDark !== undefined) out.holdDark = relic.holdDark;
    if (relic.bright !== undefined) out.bright *= relic.bright;
    const effect = relic.effect;
    if (effect === 'fear') out.fear = true;
    if (effect === 'undead') out.undead = true;
    if (effect === 'poison') out.poison = true;
    if (effect === 'echo') out.echo = true;
    if (effect === 'bounty') out.bounty = true;
    if (effect === 'thrift') out.thrift = true;
    if (effect === 'sneak') out.sneak = true;
  }
  return out;
}

/** Which relics a floor's loot may roll: deeper floors reach the rarer rows. */
export function relicPool(floor, rng) {
  const pool = RELICS.filter((r) => r.slot !== 'oil' || r.id === 'tallow' || r.id === 'cinder');
  const weight = (r) => {
    const rank = Math.floor(rng() * 3) + (floor >= 7 ? 1 : 0);
    return rank;
  };
  return pool.slice().sort((a, b) => weight(a) - weight(b));
}
