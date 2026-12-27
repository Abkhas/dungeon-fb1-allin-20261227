// The fight's visible feedback: sparks where a hit lands, damage numbers that rise and fade,
// a short hit-stop that freezes the frame for a beat, and screen shake. Everything is pooled and
// capped so the update loop allocates nothing while the room is busy.

const MAX_SPARKS = 220;
const MAX_NUMBERS = 48;

export function createEffects() {
  const sparks = [];
  for (let i = 0; i < MAX_SPARKS; i += 1) {
    sparks.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#ffb24d', grav: 0 });
  }
  const numbers = [];
  for (let i = 0; i < MAX_NUMBERS; i += 1) {
    numbers.push({ on: false, x: 0, y: 0, life: 0, max: 1, text: '', color: '#fff', size: 20, rise: 0 });
  }
  return { sparks, numbers, shake: 0, hitStop: 0, sparkAt: 0, numberAt: 0, flash: 0, ring: 0, ringX: 0, ringY: 0, ringColor: '#ffb24d' };
}

/** A burst of sparks at a world position (room-local tiles). */
export function burst(fx, x, y, count, color, speed) {
  for (let i = 0; i < count; i += 1) {
    const p = fx.sparks[fx.sparkAt];
    fx.sparkAt = (fx.sparkAt + 1) % MAX_SPARKS;
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    p.on = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(a) * v;
    p.vy = Math.sin(a) * v - speed * 0.25;
    p.life = 0.28 + Math.random() * 0.22;
    p.max = p.life;
    p.size = 1.4 + Math.random() * 2.2;
    p.color = color;
    p.grav = 6;
  }
}

/** A floating damage number or word. */
export function number(fx, x, y, text, color, size) {
  const n = fx.numbers[fx.numberAt];
  fx.numberAt = (fx.numberAt + 1) % MAX_NUMBERS;
  n.on = true;
  n.x = x;
  n.y = y;
  n.text = text;
  n.color = color;
  n.size = size;
  n.life = 0.85;
  n.max = 0.85;
  n.rise = 0;
}

/** A ring pulse: a kill, a door opening, a boss's theft. */
export function pulse(fx, x, y, color, strength) {
  fx.ring = Math.max(fx.ring, strength);
  fx.ringX = x;
  fx.ringY = y;
  fx.ringColor = color;
}

/** Advance every effect by one fixed step. */
export function stepEffects(fx, dt) {
  for (const p of fx.sparks) {
    if (!p.on) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.on = false;
      continue;
    }
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (const n of fx.numbers) {
    if (!n.on) continue;
    n.life -= dt;
    if (n.life <= 0) {
      n.on = false;
      continue;
    }
    n.rise += dt;
    n.y -= dt * 1.6;
  }
  if (fx.shake > 0) fx.shake = Math.max(0, fx.shake - dt * 3.2);
  if (fx.ring > 0) fx.ring = Math.max(0, fx.ring - dt * 2.4);
  if (fx.flash > 0) fx.flash = Math.max(0, fx.flash - dt * 4);
}
