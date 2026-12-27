// All the game's sound, made with WebAudio and nothing else: a low ambient drone under the
// lantern's hum, and short procedural hits, hurts, pickups, doors, a boss sting and the bell. The
// mute flag is kept in localStorage, so a player who silences the game keeps it silenced.

import { STORE_KEY } from './config.js';

export function createAudio() {
  let ctx = null;
  let master = null;
  let ambient = null;
  let muted = false;
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORE_KEY) ?? '{}');
    muted = saved.muted === true;
  } catch {
    muted = false;
  }

  function ensure() {
    if (ctx !== null) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
    return ctx;
  }

  /** The ambient bed: two detuned low sines and a slow noise breath under everything. */
  function startAmbient() {
    ambient = ctx.createGain();
    ambient.gain.value = 0.12;
    ambient.connect(master);
    const low = ctx.createOscillator();
    low.type = 'sine';
    low.frequency.value = 55;
    const low2 = ctx.createOscillator();
    low2.type = 'sine';
    low2.frequency.value = 82.4;
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 12;
    lfo.connect(lfoGain);
    lfoGain.connect(low.frequency);
    low.connect(ambient);
    low2.connect(ambient);
    low.start();
    low2.start();
    lfo.start();
    // A breath of filtered noise, like a wick drawing air.
    const len = 2 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      last = (last + (Math.random() * 2 - 1) * 0.02) * 0.995;
      data[i] = last;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.8;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.35;
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(ambient);
    noise.start();
  }

  /** A short tone with a shape: frequency, length, type, gain. */
  function tone(freq, length, type, gain, sweepTo) {
    if (ctx === null) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (sweepTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), ctx.currentTime + length);
    env.gain.setValueAtTime(0.0001, ctx.currentTime);
    env.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + length);
    osc.connect(env);
    env.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + length + 0.02);
  }

  /** A burst of filtered noise, for hits and doors. */
  function noise(length, gain, freq, q) {
    if (ctx === null) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * length));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = freq;
    band.Q.value = q;
    const env = ctx.createGain();
    env.gain.value = gain;
    source.connect(band);
    band.connect(env);
    env.connect(master);
    source.start();
  }

  const audio = {
    resume() {
      ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master !== null) master.gain.value = muted ? 0 : 0.5;
      try {
        const saved = JSON.parse(window.localStorage.getItem(STORE_KEY) ?? '{}');
        saved.muted = muted;
        window.localStorage.setItem(STORE_KEY, JSON.stringify(saved));
      } catch {
        // Storage can be off: the mute lasts this visit only.
      }
      return muted;
    },
    hit() {
      if (ctx === null) return;
      noise(0.08, 0.5, 1800, 1.2);
      tone(180, 0.1, 'triangle', 0.12, 90);
    },
    kill() {
      if (ctx === null) return;
      tone(140, 0.22, 'sawtooth', 0.08, 60);
      noise(0.18, 0.3, 900, 0.9);
    },
    hurt() {
      if (ctx === null) return;
      tone(90, 0.3, 'square', 0.1, 50);
      noise(0.2, 0.35, 500, 0.7);
    },
    pickup() {
      if (ctx === null) return;
      tone(660, 0.1, 'triangle', 0.1);
      tone(990, 0.14, 'triangle', 0.08);
    },
    door() {
      if (ctx === null) return;
      noise(0.5, 0.4, 300, 0.6);
      tone(70, 0.4, 'sawtooth', 0.06, 45);
    },
    bell() {
      if (ctx === null) return;
      tone(880, 1.2, 'sine', 0.12);
      tone(1320, 1.0, 'sine', 0.06);
    },
    sting() {
      if (ctx === null) return;
      tone(220, 0.9, 'sawtooth', 0.12, 110);
      tone(330, 0.9, 'square', 0.06, 165);
    },
    theft() {
      if (ctx === null) return;
      tone(500, 0.6, 'sine', 0.1, 120);
    },
  };
  return audio;
}
