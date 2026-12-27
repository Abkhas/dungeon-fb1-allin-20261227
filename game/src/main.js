// Boot and the loop. A run is created from the URL's seed (or a shot's own seed), the scene and
// the HUD are two canvases, and the simulation runs on a fixed 60 steps a second no matter how the
// browser's frames fall. `?shot=cover|system|deep|boss` opens one of the staged scenes instead.

import { STEP, FLOOR } from './config.js';
import { createRun, stepRun, tryDoor, roomLabel } from './world.js';
import { createRenderer } from './render.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const stage = document.getElementById('stage');
const hudCanvas = document.getElementById('hud');
const statusEl = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(stage);
const hud = createHud(hudCanvas);
const input = createInput(stage);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let seed = Number.parseInt(params.get('seed') ?? '20261227', 10);
if (!Number.isFinite(seed)) seed = 20261227;
let run = shotName === null ? createRun(seed, audio) : stageShot(shotName, audio);
if (shotName !== null) run.screen = 'pose';
let showMap = false;
let acc = 0;
let last = performance.now();
let frames = 0;
let lastFloor = run.floor;

/** The aim: at the mouse when the mouse has moved, otherwise where the hero is walking. */
function aimAt() {
  const p = run.player;
  if (input.mouse.moved !== true) {
    const held = input.hold(0);
    if (held.mx !== 0 || held.my !== 0) return Math.atan2(held.my, held.mx);
    return p.aim;
  }
  const room = renderer.roomFromScreen(input.mouse.x, input.mouse.y);
  return Math.atan2(room.y - p.y, room.x - p.x);
}

function restart() {
  run = createRun(seed, audio);
  run.screen = 'play';
  acc = 0;
  showMap = false;
  lastFloor = run.floor;
  input.release();
  audio.resume();
}

window.addEventListener('pointerdown', () => audio.resume());
window.addEventListener('keydown', () => audio.resume());

// The capture script and the console read this: the run's real state, not a mock.
window.__state = () => ({
  floor: run.floor,
  room: run.roomIndex,
  kind: run.room.kind,
  screen: run.screen,
  hp: Math.round(run.player.hp),
  years: Math.round(run.player.years),
  oil: Math.round(run.player.oil),
  radius: Math.round(run.light.radius * 10) / 10,
  kills: run.player.stats.kills,
  relics: run.player.inventory.length,
  boss: run.room.boss !== null ? Math.round(run.room.boss.hp) : 0,
  shader: renderer.hasShader,
  at: [Math.round(run.player.x * 100) / 100, Math.round(run.player.y * 100) / 100],
  view: renderer.view,
  light: { px: run.light.px, py: run.light.py, ox: run.light.ox, oy: run.light.oy, scale: run.light.scale, flat: run.light.flat, r: run.light.radius, arc: run.light.arc },
});

function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;

  const ev = input.events();
  if (ev.mute) {
    audio.resume();
    audio.toggleMute();
  }
  if (ev.map) showMap = !showMap;
  if (ev.newseed) {
    seed = (Math.random() * 1e9) | 0;
    restart();
  } else if (ev.restart) {
    restart();
  }
  if (ev.pause && (run.screen === 'play' || run.screen === 'paused')) {
    run.screen = run.screen === 'play' ? 'paused' : 'play';
  }

  const aim = aimAt();
  if (run.screen === 'play') {
    acc += dt;
    let first = true;
    let steps = 0;
    while (acc >= STEP && steps < 6) {
      acc -= STEP;
      steps += 1;
      const snap = first ? input.take(aim) : input.hold(aim);
      first = false;
      if (snap.interact && run.doorHint !== null) tryDoor(run, run.doorHint);
      stepRun(run, STEP, snap);
    }
  } else {
    acc = 0;
  }

  renderer.draw(run, now);
  hud.draw(run, { minimal: run.shotMinimal === true, map: showMap });

  if (run.floor !== lastFloor) {
    lastFloor = run.floor;
    statusEl.textContent = `Floor ${run.floor} of ${FLOOR.count}, ${roomLabel(run.room).toLowerCase()}`;
  }

  frames += 1;
  if (frames === 2) window.__shotReady = true;
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);
