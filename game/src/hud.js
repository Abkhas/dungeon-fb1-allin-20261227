// The HUD, drawn on its own canvas above the graded frame so its text stays crisp: the floor
// header, the giant years counter (the debt, the one number the game is about), health and the
// lantern's oil and reach, the floor's map with what each door asks, and the four equipped relics.
// Five panels, so the cover reads at a glance and nothing crowds the lantern.

import { FIELD, PALETTE, FONT } from './config.js';
import { doorPrice, roomLabel } from './world.js';
import { SLOTS } from './relics.js';

const PANEL = 'rgba(8, 11, 17, 0.74)';
const EDGE = 'rgba(255, 178, 77, 0.18)';
const SLOT_LABEL = { lens: 'LENS', oil: 'OIL', charm: 'CHARM', key: 'KEY' };

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, dpr: 1 };
  const pulse = new Map();

  function resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    canvas.width = w;
    canvas.height = h;
    view.dpr = dpr;
    view.scale = Math.min(w / FIELD.width, h / FIELD.height);
    view.x = (w - FIELD.width * view.scale) / 2;
    view.y = (h - FIELD.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function text(str, x, y, size, weight, color, align) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align ?? 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PANEL;
    roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1;
    roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 6);
    ctx.stroke();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function bar(x, y, w, h, frac, color, back) {
    ctx.fillStyle = back;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 1);
  }

  function header(run) {
    panel(18, 14, 236, 62);
    text('LANTERN DEBT', 32, 34, 11, 700, PALETTE.boneDim);
    text(`FLOOR ${run.floor} / 12`, 32, 56, 21, 800, PALETTE.bone);
    text(roomLabel(run.room).toUpperCase(), 32, 70, 9, 600, PALETTE.amber);
  }

  function years(run) {
    const p = run.player;
    const low = p.years <= 10;
    const col = low ? PALETTE.bloodBright : PALETTE.amberPale;
    panel(830, 14, 176, 92);
    text('YEARS LEFT', 848, 36, 10, 700, PALETTE.boneDim);
    ctx.save();
    ctx.shadowColor = low ? 'rgba(255,77,85,0.55)' : 'rgba(255,178,77,0.45)';
    ctx.shadowBlur = 18;
    text(String(Math.ceil(p.years)), 848, 92, 54, 800, col);
    ctx.restore();
    text('THE DEBT', 1004, 92, 10, 700, PALETTE.boneDim, 'right');
  }

  function vitals(run) {
    const p = run.player;
    panel(18, 500, 268, 122);
    text('HEALTH', 32, 522, 10, 700, PALETTE.boneDim);
    text(`${Math.max(0, Math.ceil(p.hp))}`, 272, 522, 10, 700, PALETTE.bone, 'right');
    bar(32, 528, 240, 8, p.hp / p.maxHp, p.hp / p.maxHp < 0.34 ? PALETTE.bloodBright : PALETTE.blood, '#1a0d11');
    text('OIL', 32, 558, 10, 700, PALETTE.boneDim);
    text(`${Math.round(p.oil)} / ${p.tank}`, 272, 558, 10, 700, PALETTE.bone, 'right');
    bar(32, 564, 240, 8, p.oil / p.tank, PALETTE.amber, '#22170a');
    text('REACH', 32, 592, 10, 700, PALETTE.boneDim);
    text(`${run.light.radius.toFixed(1)} TILES`, 272, 592, 10, 700, PALETTE.amberPale, 'right');
    // The priced decision: what the door under the hero's nose asks.
    if (run.doorHint) {
      const price = doorPrice(run, run.doorHint);
      const pay = price.kind === 'years' ? p.years >= price.amount : p.oil >= price.amount;
      const line = price.amount === 0 ? 'THIS DOOR OPENS FREE' : `E · THE DOOR ASKS ${price.amount} ${price.kind.toUpperCase()}`;
      text(line, 32, 612, 11, 800, pay ? PALETTE.amber : PALETTE.bloodBright);
    } else if (run.room.kind === 'stairs') {
      text('STAND ON THE STAIRS TO DESCEND', 32, 612, 11, 800, PALETTE.amber);
    } else {
      text('THE DARK HEALS WHAT YOU LEAVE', 32, 612, 11, 600, PALETTE.boneDim);
    }
  }

  function minimap(run, big) {
    const x = big ? 300 : 830;
    const y = big ? 120 : 118;
    const w = big ? 424 : 176;
    const h = big ? 424 : 176;
    panel(x, y, w, h);
    const pad = 14;
    const cell = (w - pad * 2) / 3;
    const cx = (r) => x + pad + r.gx * cell + cell / 2;
    const cy = (r) => y + pad + r.gy * cell + cell / 2;
    const bw = cell * 0.6;
    const bh = cell * 0.52;
    const room = run.room;
    text(big ? 'THE FLOOR' : 'THE FLOOR', x + 12, y + 16, 9, 700, PALETTE.boneDim);

    // The doors between known rooms, priced where they touch this room.
    for (const door of run.layout.doors) {
      const a = run.rooms[door.a];
      const b = run.rooms[door.b];
      if (!a.explored && !b.explored) continue;
      const ax = cx(a);
      const ay = cy(a);
      const bx = cx(b);
      const by = cy(b);
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      ctx.strokeStyle = door.open ? 'rgba(255,178,77,0.5)' : 'rgba(140,160,196,0.35)';
      ctx.lineWidth = big ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      if (door.a !== run.roomIndex && door.b !== run.roomIndex) continue;
      const price = doorPrice(run, door);
      const col = price.kind === 'years' ? PALETTE.bloodBright : PALETTE.amber;
      const label = price.amount === 0 ? 'free' : `${price.amount}${price.kind === 'years' ? 'y' : 'o'}`;
      ctx.fillStyle = 'rgba(6,9,14,0.85)';
      ctx.beginPath();
      ctx.arc(mx, my, big ? 11 : 7, 0, Math.PI * 2);
      ctx.fill();
      text(label, mx, my + (big ? 4 : 3), big ? 10 : 8, 700, col, 'center');
    }

    for (const r of run.rooms) {
      const rx = cx(r) - bw / 2;
      const ry = cy(r) - bh / 2;
      const current = r.index === run.roomIndex;
      let fill = '#131a26';
      let stroke = '#1f2a3a';
      if (r.explored) {
        fill = '#2f3b52';
        stroke = '#4a5a78';
      }
      if (current) {
        fill = 'rgba(255,178,77,0.30)';
        stroke = PALETTE.amber;
      }
      ctx.fillStyle = fill;
      ctx.fillRect(rx, ry, bw, bh);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = current ? 2 : 1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, bw - 1, bh - 1);
      if (r.kind === 'boss' && r.explored) {
        ctx.fillStyle = PALETTE.bloodBright;
        ctx.beginPath();
        ctx.arc(cx(r), cy(r), big ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (r.kind === 'vault' && r.explored) {
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(cx(r) - 2, cy(r) - 2, 4, 4);
      } else if (r.kind === 'stairs' && r.explored) {
        ctx.fillStyle = PALETTE.amberPale;
        ctx.beginPath();
        ctx.moveTo(cx(r) - 3, cy(r) - 2);
        ctx.lineTo(cx(r) + 3, cy(r) - 2);
        ctx.lineTo(cx(r), cy(r) + 3);
        ctx.closePath();
        ctx.fill();
      }
      if (current) {
        const p = run.player;
        ctx.fillStyle = PALETTE.bone;
        ctx.beginPath();
        ctx.arc(rx + bw * (p.x / 17), ry + bh * (p.y / 17), 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (room.kind === 'boss') {
      text('THE BOSS ARENA', x + 12, y + h - 10, 9, 700, PALETTE.bloodBright);
    }
  }

  function inventory(run) {
    const p = run.player;
    panel(830, 306, 176, 178);
    text('EQUIPPED', 846, 328, 10, 700, PALETTE.boneDim);
    text(`${p.inventory.length} RELICS`, 1004, 328, 9, 700, PALETTE.boneDim, 'right');
    SLOTS.forEach((slot, i) => {
      const relic = p.loadout[slot];
      const y = 342 + i * 34;
      const key = relic === null ? `none-${slot}` : relic.id;
      const last = pulse.get(slot);
      if (last !== undefined && last !== key) {
        pulse.set(slot, key);
        ctx.fillStyle = 'rgba(255,178,77,0.22)';
        ctx.fillRect(838, y, 160, 30);
      } else if (last === undefined) {
        pulse.set(slot, key);
      }
      ctx.fillStyle = relic === null ? '#2a3346' : relic.color;
      ctx.beginPath();
      ctx.arc(848, y + 15, 4, 0, Math.PI * 2);
      ctx.fill();
      text(SLOT_LABEL[slot], 860, y + 11, 8, 700, PALETTE.boneDim);
      text(relic === null ? 'EMPTY' : relic.name.toUpperCase(), 860, y + 25, 11, 700, relic === null ? PALETTE.boneDim : PALETTE.bone);
    });
  }

  function bossBar(run) {
    const boss = run.room.boss;
    if (!boss || boss.hp <= 0) return;
    const x = 302;
    const w = 420;
    text(boss.def.name, 512, 32, 13, 800, PALETTE.bone, 'center');
    bar(x, 40, w, 9, boss.hp / boss.maxHp, PALETTE.bloodBright, '#1a0d11');
    text(boss.def.title, 512, 64, 10, 600, PALETTE.boneDim, 'center');
  }

  function overlays(run) {
    if (run.messageT > 0 && run.message !== '') {
      ctx.font = `700 14px ${FONT}`;
      const w = ctx.measureText(run.message).width + 34;
      const y = run.room.boss !== null ? 72 : 108;
      panel(512 - w / 2, y, w, 30);
      text(run.message, 512, y + 20, 14, 700, PALETTE.amberPale, 'center');
    }
    if (run.screen === 'paused') {
      veil();
      text('PAUSED', 512, 300, 44, 800, PALETTE.bone, 'center');
      text('P OR ESC TO GO ON', 512, 330, 12, 700, PALETTE.boneDim, 'center');
    } else if (run.screen === 'dead') {
      veil();
      text(run.player.years <= 0 ? 'THE LANTERN KEPT THE REST' : 'THE DARK TOOK YOU', 512, 296, 34, 800, PALETTE.bloodBright, 'center');
      text(`FLOOR ${run.floor} · ${run.player.stats.kills} KILLED · ${Math.ceil(run.player.years)} YEARS LEFT`, 512, 328, 12, 700, PALETTE.boneDim, 'center');
      text('R: SAME FLOORS AGAIN · N: A NEW SEED', 512, 356, 12, 700, PALETTE.amber, 'center');
    } else if (run.screen === 'win') {
      veil();
      text('THE DEBT IS PAID', 512, 292, 40, 800, PALETTE.amberPale, 'center');
      text(`THE ASH MOTHER FALLS WITH ${Math.ceil(run.player.years)} YEARS STILL IN THE LANTERN.`, 512, 324, 12, 700, PALETTE.boneDim, 'center');
      text('R: WALK IT AGAIN · N: A NEW SEED', 512, 352, 12, 700, PALETTE.amber, 'center');
    }
  }

  function veil() {
    ctx.fillStyle = 'rgba(4,6,10,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function help(run) {
    const p = run.player;
    text('WASD MOVE · MOUSE AIM · CLICK SWING · E DOOR · SHIFT DASH · Q/F/C/V GEAR · M MAP · P PAUSE · K MUTE', 1004, 630, 9, 600, 'rgba(169,159,138,0.75)', 'right');
    if (!p.alive) return;
  }

  /** Draw the HUD for a run. `minimal` keeps only the five panels (the cover's rule). */
  function draw(run, opts) {
    const minimal = opts !== undefined && opts.minimal === true;
    const big = opts !== undefined && opts.map === true;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    header(run);
    years(run);
    vitals(run);
    minimap(run, big);
    inventory(run);
    if (!minimal) {
      bossBar(run);
      overlays(run);
      help(run);
    } else if (run.room.boss) {
      bossBar(run);
    }
  }

  return { draw, resize };
}
