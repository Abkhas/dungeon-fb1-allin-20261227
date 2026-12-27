// A small seeded random number generator (mulberry32) plus helpers the generator uses. The same
// seed always gives the same twelve floors, which is what makes a run repeatable and the
// screenshot scenes deterministic.

export function createRandom(seed) {
  let a = seed | 0;
  const random = function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  random.int = (n) => Math.floor(random() * n);
  random.range = (lo, hi) => lo + random() * (hi - lo);
  random.chance = (p) => random() < p;
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const t = list[i];
      list[i] = list[j];
      list[j] = t;
    }
    return list;
  };
  return random;
}

/** A hash of a seed and a number, so one world can have many independent streams. */
export function mixSeed(seed, salt) {
  let h = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) | 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) | 0;
}
