// Drawing only: the world's state in, pixels out. The room is drawn as a shallow 3D set (a
// foreshortened floor, a back wall with parallax bands, a low foreground wall), actors stand on
// contact shadows, the lantern's light is cut out of a darkness mask, and a warm haze sits over
// it. A WebGL post-pass grades the whole frame; if WebGL is missing the scene is blitted as-is.

import { FIELD, TILE, VIEW, PALETTE, FONT } from './config.js';
import { kindById } from './monsters.js';
import { paintDarkness, collectGlows, coneAngles, litAt } from './light.js';
import { TILE_WALL, TILE_VAULT, TILE_STAIR, DIRS } from './tiles.js';
import { createShader } from './shader.js';
import { doorPrice } from './world.js';

const ROOM = 17;
const OX = (FIELD.width - ROOM * TILE) / 2;
const OY = 92;
const FLAT = VIEW.flat;
const WALL = 1.6;
const BRAZIERS = [{ x: 3.4, y: 4.6 }, { x: 13.4, y: 12.4 }];

export function createRenderer(stage) {
  const shader = createShader(stage);
  const scene = document.createElement('canvas');
  const ctx = scene.getContext('2d');
  const mask = document.createElement('canvas');
  const mctx = mask.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, dpr: 1 };

  function resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    stage.width = w;
    stage.height = h;
    scene.width = w;
    scene.height = h;
    mask.width = w;
    mask.height = h;
    view.dpr = dpr;
    view.scale = Math.min(w / FIELD.width, h / FIELD.height);
    view.x = (w - FIELD.width * view.scale) / 2;
    view.y = (h - FIELD.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  const fonts = new Map();
  function font(size, weight) {
    const key = `${weight}|${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    return fonts.get(key);
  }

  /** Logical field pixels to device pixels: what every screen-space drawing uses. */
  function setScreen() {
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  }

  function setRoom() {
    setScreen();
    ctx.translate(OX, OY);
    ctx.scale(TILE, TILE * FLAT);
  }

  function toScreen(x, y) {
    return { x: OX + x * TILE, y: OY + y * TILE * FLAT };
  }

  function hash2(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function drawFloor(room, now) {
    setRoom();
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(-2, -2, ROOM + 4, ROOM + 4);
    for (let y = 0; y < ROOM; y += 1) {
      for (let x = 0; x < ROOM; x += 1) {
        const t = room.tiles[y * 17 + x];
        const n = hash2(x, y);
        if (t === TILE_WALL) {
          // Stone, raised: the far wall stands taller than the sides.
          const lift = y === 0 ? 0.95 : y === 16 ? 0.1 : 0.34;
          ctx.fillStyle = y === 0 ? '#4d5a75' : x === 0 || x === 16 ? '#5a6884' : '#39445c';
          ctx.fillRect(x, y - lift, 1.02, 1 + lift);
          ctx.fillStyle = 'rgba(190,210,255,0.14)';
          ctx.fillRect(x, y - lift, 1.02, 0.1);
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.fillRect(x, y + 0.88, 1.02, 0.14);
          continue;
        }
        let col;
        if (t === TILE_VAULT) col = '#4a3a62';
        else if (t === TILE_STAIR) col = '#4a4436';
        else col = n > 0.66 ? '#525f7a' : n > 0.33 ? '#4b5670' : '#454f68';
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1.02, 1.02);
        ctx.fillStyle = 'rgba(12,16,24,0.22)';
        ctx.fillRect(x, y, 1, 0.04);
        ctx.fillRect(x, y, 0.04, 1);
        if (n > 0.86) {
          ctx.fillStyle = 'rgba(255,178,77,0.06)';
          ctx.fillRect(x + 0.2, y + 0.2, 0.6, 0.6);
        }
      }
    }
  }

  /** The room's props: two braziers and the odd fallen stone, fixed by the room's own hash. */
  function drawProps(room) {
    setRoom();
    for (const b of BRAZIERS) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 0.06, 0.5, 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f2418';
      ctx.fillRect(b.x - 0.09, b.y - 0.52, 0.18, 0.54);
      ctx.fillStyle = '#43331f';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - 0.52, 0.4, 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - 0.62, 0.16, 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe2a8';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - 0.66, 0.07, 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = 2; y < ROOM - 1; y += 1) {
      for (let x = 2; x < ROOM - 1; x += 1) {
        const n = hash2(x * 7 + 3, y * 13 + 5);
        if (n < 0.93) continue;
        if (Math.abs(x - 8) < 2 && Math.abs(y - 8) < 2) continue;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(x + 0.16, y + 0.68, 0.56, 0.2);
        ctx.fillStyle = '#39445c';
        ctx.fillRect(x + 0.12, y + 0.5, 0.5, 0.3);
        ctx.fillStyle = 'rgba(190,210,255,0.16)';
        ctx.fillRect(x + 0.12, y + 0.5, 0.5, 0.08);
      }
    }
  }

  function drawWalls(room, now) {
    setRoom();
    // Bricks on the far wall's face.
    ctx.strokeStyle = 'rgba(10,14,20,0.55)';
    ctx.lineWidth = 0.04;
    for (let i = 0; i <= ROOM * 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i / 2, -0.95);
      ctx.lineTo(i / 2, 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -0.48);
    ctx.lineTo(ROOM, -0.48);
    ctx.stroke();
    // A shadow where the wall meets the floor.
    const g = ctx.createLinearGradient(0, 0, 0, 0.35);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ROOM, 0.35);
    // The side walls throw the same contact shadow, and the near edge falls off into the dark.
    const left = ctx.createLinearGradient(0, 0, 0.7, 0);
    left.addColorStop(0, 'rgba(0,0,0,0.7)');
    left.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = left;
    ctx.fillRect(0, 0, 0.7, ROOM);
    const right = ctx.createLinearGradient(ROOM, 0, ROOM - 0.7, 0);
    right.addColorStop(0, 'rgba(0,0,0,0.7)');
    right.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = right;
    ctx.fillRect(ROOM - 0.7, 0, 0.7, ROOM);
    const near = ctx.createLinearGradient(0, ROOM, 0, ROOM - 0.9);
    near.addColorStop(0, 'rgba(0,0,0,0.6)');
    near.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = near;
    ctx.fillRect(0, ROOM - 0.9, ROOM, 0.9);
    // The room falls off toward its corners, so the fight in the middle holds the eye.
    const vig = ctx.createRadialGradient(8, 8, 3, 8, 8, 11);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, ROOM, ROOM);
    // The doors: a recess cut through the stone with the lantern's light spilling out.
    for (const door of room.doors) {
      const d = DIRS[door.dir];
      const horizontal = d.x === 0;
      const x0 = horizontal ? 8 - 1.5 : d.x > 0 ? 16 : 0;
      const y0 = horizontal ? (d.y > 0 ? 16 : 0) : 8 - 1.5;
      const w = horizontal ? 3 : 1;
      const h = horizontal ? 1 : 3;
      ctx.fillStyle = '#0d1118';
      ctx.fillRect(x0, y0, w, h);
      const gx = x0 + w / 2;
      const gy = y0 + h / 2;
      const glow = ctx.createRadialGradient(gx, gy, 0.1, gx, gy, 2.6);
      glow.addColorStop(0, door.open ? 'rgba(255,178,77,0.6)' : 'rgba(255,122,47,0.45)');
      glow.addColorStop(1, 'rgba(255,122,47,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(gx - 2.6, gy - 2.6, 5.2, 5.2);
      ctx.fillStyle = door.open ? '#ffb24d' : '#c9671a';
      if (horizontal) {
        ctx.fillRect(x0, y0, 0.16, h);
        ctx.fillRect(x0 + w - 0.16, y0, 0.16, h);
      } else {
        ctx.fillRect(x0, y0, w, 0.16);
        ctx.fillRect(x0, y0 + h - 0.16, w, 0.16);
      }
    }
    // The stairs' own light.
    const stairs = ctx.createRadialGradient(8, 8, 0.1, 8, 8, 1.4);
    stairs.addColorStop(0, 'rgba(246,207,106,0.35)');
    stairs.addColorStop(1, 'rgba(246,207,106,0)');
    ctx.fillStyle = stairs;
    ctx.fillRect(6, 6, 4, 4);
  }

  function actor(ctx2, x, y, h, color, glow) {
    const p = toScreen(x, y);
    // Contact shadow.
    ctx2.save();
    setScreen();
    ctx2.fillStyle = 'rgba(0,0,0,0.55)';
    ctx2.beginPath();
    ctx2.ellipse(p.x, p.y, h * 0.28, h * 0.1, 0, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
    return p;
  }

  /** A hex colour darkened toward the room's ink: bodies sit in the dark, highlights come from the light. */
  function shade(hex, f) {
    const n = Number.parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * f);
    const g = Math.round(((n >> 8) & 255) * f);
    const b = Math.round((n & 255) * f);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function drawMonsterShape(c, shape, x, y, h, color, eye, accent, hurt, solid) {
    const body = solid === true ? color : hurt > 0 ? color : shade(color, 0.52);
    c.fillStyle = body;
    c.strokeStyle = 'rgba(0,0,0,0.5)';
    c.lineWidth = Math.max(1, h * 0.03);
    const top = y - h;
    switch (shape) {
      case 'rat':
        c.beginPath();
        c.ellipse(x, y - h * 0.4, h * 0.3, h * 0.22, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(x - h * 0.28, y - h * 0.42);
        c.quadraticCurveTo(x - h * 0.6, y - h * 0.5, x - h * 0.55, y - h * 0.7);
        c.strokeStyle = body;
        c.lineWidth = h * 0.05;
        c.stroke();
        break;
      case 'moth':
        c.beginPath();
        c.ellipse(x - h * 0.25, y - h * 0.6, h * 0.35, h * 0.28, -0.4, 0, Math.PI * 2);
        c.ellipse(x + h * 0.25, y - h * 0.6, h * 0.35, h * 0.28, 0.4, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(x, y - h * 0.6, h * 0.12, h * 0.3, 0, 0, Math.PI * 2);
        c.fillStyle = accent;
        c.fill();
        break;
      case 'wisp':
        c.beginPath();
        c.arc(x, y - h * 0.7, h * 0.28, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(x, y - h * 0.5);
        c.quadraticCurveTo(x - h * 0.2, y - h * 0.2, x, y);
        c.lineWidth = h * 0.12;
        c.strokeStyle = body;
        c.stroke();
        break;
      case 'toad':
        c.beginPath();
        c.ellipse(x, y - h * 0.3, h * 0.45, h * 0.28, 0, 0, Math.PI * 2);
        c.fill();
        break;
      case 'spider':
        c.beginPath();
        c.ellipse(x, y - h * 0.4, h * 0.3, h * 0.24, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = body;
        c.lineWidth = h * 0.04;
        for (let i = 0; i < 4; i += 1) {
          const a = -0.6 + i * 0.4;
          c.beginPath();
          c.moveTo(x, y - h * 0.4);
          c.lineTo(x + Math.cos(a) * h * 0.6, y - h * 0.4 + Math.sin(a) * h * 0.5);
          c.stroke();
          c.beginPath();
          c.moveTo(x, y - h * 0.4);
          c.lineTo(x - Math.cos(a) * h * 0.6, y - h * 0.4 + Math.sin(a) * h * 0.5);
          c.stroke();
        }
        break;
      case 'hound':
        c.beginPath();
        c.ellipse(x, y - h * 0.35, h * 0.38, h * 0.22, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.ellipse(x + h * 0.3, y - h * 0.55, h * 0.2, h * 0.16, 0, 0, Math.PI * 2);
        c.fill();
        break;
      case 'cat':
        c.beginPath();
        c.ellipse(x, y - h * 0.3, h * 0.34, h * 0.22, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(x + h * 0.16, y - h * 0.5);
        c.lineTo(x + h * 0.22, y - h * 0.72);
        c.lineTo(x + h * 0.28, y - h * 0.5);
        c.moveTo(x + h * 0.34, y - h * 0.5);
        c.lineTo(x + h * 0.4, y - h * 0.7);
        c.lineTo(x + h * 0.44, y - h * 0.5);
        c.fill();
        break;
      case 'cap':
        c.fillStyle = accent;
        c.fillRect(x - h * 0.08, y - h * 0.45, h * 0.16, h * 0.45);
        c.fillStyle = body;
        c.beginPath();
        c.ellipse(x, y - h * 0.55, h * 0.4, h * 0.22, 0, 0, Math.PI * 2);
        c.fill();
        break;
      case 'mantis':
      case 'jack':
      case 'knight':
      case 'bellow':
      case 'abbot':
      case 'priest':
      case 'choir':
        c.beginPath();
        c.ellipse(x, y - h * 0.42, h * 0.28, h * 0.4, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(x, y - h * 0.82, h * 0.16, 0, Math.PI * 2);
        c.fill();
        break;
      case 'veil':
      case 'wraith':
      case 'wing':
      case 'kite':
        c.beginPath();
        c.moveTo(x, y - h);
        c.quadraticCurveTo(x + h * 0.4, y - h * 0.5, x + h * 0.15, y);
        c.quadraticCurveTo(x, y - h * 0.15, x - h * 0.15, y);
        c.quadraticCurveTo(x - h * 0.4, y - h * 0.5, x, y - h);
        c.fill();
        break;
      case 'maw':
        c.beginPath();
        c.arc(x, y - h * 0.5, h * 0.55, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#0a0708';
        c.beginPath();
        c.arc(x, y - h * 0.45, h * 0.32, 0, Math.PI * 2);
        c.fill();
        break;
      case 'mirror':
        c.fillRect(x - h * 0.3, y - h, h * 0.6, h);
        c.fillStyle = '#d8ecff';
        c.fillRect(x - h * 0.22, y - h * 0.92, h * 0.44, h * 0.7);
        break;
      case 'ash':
        c.beginPath();
        c.moveTo(x - h * 0.44, y);
        c.quadraticCurveTo(x - h * 0.3, y - h * 0.6, x - h * 0.15, y - h * 0.74);
        c.lineTo(x + h * 0.15, y - h * 0.74);
        c.quadraticCurveTo(x + h * 0.3, y - h * 0.6, x + h * 0.44, y);
        c.closePath();
        c.fill();
        c.strokeStyle = body;
        c.lineWidth = h * 0.085;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(x - h * 0.3, y - h * 0.6);
        c.lineTo(x - h * 0.56, y - h * 0.22);
        c.moveTo(x + h * 0.3, y - h * 0.6);
        c.lineTo(x + h * 0.56, y - h * 0.22);
        c.stroke();
        c.beginPath();
        c.arc(x, y - h * 0.83, h * 0.17, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = accent;
        for (let i = -2; i <= 2; i += 1) {
          c.beginPath();
          c.moveTo(x + i * h * 0.1 - h * 0.035, y - h * 0.94);
          c.lineTo(x + i * h * 0.1, y - h * 1.1 - (i === 0 ? h * 0.07 : 0));
          c.lineTo(x + i * h * 0.1 + h * 0.035, y - h * 0.94);
          c.fill();
        }
        c.fillStyle = body;
        break;
      default:
        c.beginPath();
        c.ellipse(x, y - h * 0.4, h * 0.32, h * 0.34, 0, 0, Math.PI * 2);
        c.fill();
    }
    if (solid === true) return top;
    // Eyes.
    c.fillStyle = eye;
    c.beginPath();
    c.arc(x - h * 0.09, y - h * 0.55, Math.max(1.4, h * 0.05), 0, Math.PI * 2);
    c.arc(x + h * 0.09, y - h * 0.55, Math.max(1.4, h * 0.05), 0, Math.PI * 2);
    c.fill();
    // A warm top edge where the lantern catches the body.
    c.strokeStyle = accent;
    c.lineWidth = Math.max(1, h * 0.02);
    c.globalAlpha = 0.55;
    c.beginPath();
    c.ellipse(x, y - h * 0.62, h * 0.22, h * 0.09, 0, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
    c.globalAlpha = 1;
    // A cool rim from the cold side of the room, so a silhouette never melts into the dark.
    c.strokeStyle = 'rgba(127,182,255,0.26)';
    c.lineWidth = Math.max(1, h * 0.016);
    c.beginPath();
    c.arc(x, y - h * 0.5, h * 0.34, Math.PI * 1.02, Math.PI * 1.72);
    c.stroke();
    return top;
  }

  function drawMonster(run, m, now) {
    if (m.dead > 0 && m.dead > 0.6) return;
    const kind = kindById(m.kind);
    const p = toScreen(m.x, m.y);
    const h = TILE * 1.3 * kind.scale;
    actor(ctx, m.x, m.y, h);
    const lit = litAt(run.light, m.x, m.y);
    if (lit > 0.1) {
      ctx.save();
      setScreen();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(p.x, p.y - h * 0.5, 0, p.x, p.y - h * 0.5, h * 0.85);
      g.addColorStop(0, `rgba(255,178,77,${0.16 * lit})`);
      g.addColorStop(1, 'rgba(255,122,47,0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - h, p.y - h * 1.4, h * 2, h * 1.6);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    }
    ctx.save();
    setScreen();
    ctx.globalAlpha = m.dead > 0 ? Math.max(0, 1 - m.dead / 0.6) : 1;
    drawMonsterShape(ctx, kind.shape, p.x + 3, p.y + 5, h, 'rgba(0,0,0,0.45)', kind.eye, kind.accent, 0, true);
    drawMonsterShape(ctx, kind.shape, p.x, p.y, h, kind.color, kind.eye, kind.accent, m.hurt);
    ctx.restore();
    // Telegraph ring.
    if (m.wind > 0) {
      const t = 1 - m.wind / (m.windMax || 0.55);
      ctx.save();
      setScreen();
      ctx.strokeStyle = `rgba(255,77,85,${0.3 + t * 0.6})`;
      ctx.lineWidth = 2 + t * 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, TILE * 0.5 * t + 4, TILE * 0.2 * t + 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Health bar for the Bone Tally.
    if (run.room.hpBars && m.hp < m.maxHp) {
      ctx.save();
      setScreen();
      ctx.fillStyle = '#120c0e';
      ctx.fillRect(p.x - 18, p.y - h - 10, 36, 4);
      ctx.fillStyle = '#ff4d55';
      ctx.fillRect(p.x - 18, p.y - h - 10, 36 * Math.max(0, m.hp / m.maxHp), 4);
      ctx.restore();
    }
  }

  function drawHero(room, player, now) {
    const p = toScreen(player.x, player.y);
    const h = TILE * 3;
    actor(ctx, player.x, player.y, h);
    const s = player.swing;
    const swing = s.phase === 'idle' ? 0 : s.phase === 'windup' ? s.t / 0.06 : 1 - s.t / 0.16;
    const bob = Math.sin(player.walk * 1.6) * h * 0.012;
    ctx.save();
    setScreen();
    if (player.iframes > 0 && Math.floor(player.iframes * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    const cx = p.x;
    const by = p.y + bob;
    const cloth = player.hurtFlash > 0 ? '#ffd0d0' : '#7a5540';
    // The sweep of the weapon, drawn under the body so the hood stays clear.
    const reach = (s.reach || 1) * TILE;
    const arc = s.arc || 0.95;
    const hy = by - h * 0.55;
    if (s.phase !== 'idle') {
      const spread = arc * (0.5 - swing * 0.5);
      ctx.save();
      ctx.translate(cx, hy);
      ctx.scale(1, FLAT);
      ctx.strokeStyle = 'rgba(255,178,77,0.2)';
      ctx.lineWidth = (h * 0.16) / FLAT;
      ctx.beginPath();
      ctx.arc(0, 0, reach, s.angle - spread, s.angle + spread);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,226,168,0.9)';
      ctx.lineWidth = (h * 0.05) / FLAT;
      ctx.beginPath();
      ctx.moveTo(Math.cos(s.angle) * h * 0.22, Math.sin(s.angle) * h * 0.22);
      ctx.lineTo(Math.cos(s.angle) * h * 0.85, Math.sin(s.angle) * h * 0.85);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = '#8a6a50';
      ctx.lineWidth = h * 0.05;
      ctx.beginPath();
      ctx.moveTo(cx + h * 0.1, by - h * 0.55);
      ctx.lineTo(cx + Math.cos(player.aim) * h * 0.5, by - h * 0.55 + Math.sin(player.aim) * h * 0.25);
      ctx.stroke();
    }
    // Boots.
    ctx.fillStyle = '#2b1d16';
    ctx.fillRect(cx - h * 0.15, by - h * 0.14, h * 0.1, h * 0.14);
    ctx.fillRect(cx + h * 0.05, by - h * 0.14, h * 0.1, h * 0.14);
    // Cloak, shoulders to hem.
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.2, by - h * 0.66);
    ctx.lineTo(cx - h * 0.28, by - h * 0.03);
    ctx.quadraticCurveTo(cx, by + h * 0.03, cx + h * 0.28, by - h * 0.03);
    ctx.lineTo(cx + h * 0.2, by - h * 0.66);
    ctx.closePath();
    ctx.fill();
    // The hem catches the lantern from below.
    ctx.strokeStyle = 'rgba(255,178,77,0.5)';
    ctx.lineWidth = h * 0.022;
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.28, by - h * 0.03);
    ctx.quadraticCurveTo(cx, by + h * 0.03, cx + h * 0.28, by - h * 0.03);
    ctx.stroke();
    // A cool rim down the left side.
    ctx.strokeStyle = 'rgba(127,182,255,0.4)';
    ctx.lineWidth = Math.max(1, h * 0.014);
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.2, by - h * 0.64);
    ctx.lineTo(cx - h * 0.28, by - h * 0.05);
    ctx.stroke();
    // Shoulders and hood.
    ctx.fillStyle = '#8a6448';
    ctx.beginPath();
    ctx.ellipse(cx, by - h * 0.66, h * 0.24, h * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1d17';
    ctx.beginPath();
    ctx.arc(cx, by - h * 0.86, h * 0.19, 0, Math.PI * 2);
    ctx.fill();
    // The face in the hood, turned toward the aim.
    ctx.fillStyle = '#ffe9c8';
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(player.aim) * h * 0.055, by - h * 0.83, h * 0.115, h * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(50,32,24,0.7)';
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(player.aim) * h * 0.06, by - h * 0.79, h * 0.045, h * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    // The lantern arm, held out in the aim's direction.
    const lx = cx + Math.cos(player.aim) * h * 0.38;
    const ly = by - h * 0.6 + Math.sin(player.aim) * h * 0.2;
    ctx.strokeStyle = '#2a1c16';
    ctx.lineWidth = h * 0.055;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + h * 0.13, by - h * 0.64);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(lx - h * 0.075, ly - h * 0.1, h * 0.15, h * 0.2);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(lx - h * 0.035, ly - h * 0.05, h * 0.07, h * 0.1);
    ctx.restore();
  }

  function drawBoss(room, boss, now) {
    if (!boss) return;
    const def = boss.def;
    const p = toScreen(boss.x, boss.y);
    const h = TILE * def.scale;
    actor(ctx, boss.x, boss.y, h);
    ctx.save();
    setScreen();
    drawMonsterShape(ctx, def.shape, p.x + 6, p.y + 9, h, 'rgba(0,0,0,0.5)', def.eye, def.accent, 0, true);
    drawMonsterShape(ctx, def.shape, p.x, p.y, h, def.color, def.eye, def.accent, boss.hurt);
    // The twin / shadow extras.
    if (boss.twin) {
      const tp = toScreen(boss.twin.x, boss.twin.y);
      ctx.globalAlpha = 0.6;
      drawMonsterShape(ctx, 'mirror', tp.x, tp.y, TILE * 1.6, '#9fb6d8', '#eaffff', '#2a3a52', boss.twin.hurt);
    }
    if (boss.shadow) {
      const sp = toScreen(boss.shadow.x, boss.shadow.y);
      ctx.globalAlpha = 0.7;
      drawMonsterShape(ctx, 'wraith', sp.x, sp.y, TILE * 1.7, '#120c10', '#ff4d55', '#05070b', 0);
    }
    ctx.restore();
  }

  function drawFx(fx) {
    ctx.save();
    setScreen();
    for (const s of fx.sparks) {
      if (!s.on) continue;
      const p = toScreen(s.x, s.y);
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillStyle = s.color;
      ctx.fillRect(p.x - s.size / 2, p.y - s.size / 2, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const n of fx.numbers) {
      if (!n.on) continue;
      const p = toScreen(n.x, n.y);
      ctx.globalAlpha = Math.min(1, n.life / 0.3);
      ctx.font = `800 ${n.size}px system-ui, sans-serif`;
      ctx.fillStyle = '#0a0708';
      ctx.fillText(n.text, p.x + 1.5, p.y + 1.5);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, p.x, p.y);
    }
    if (fx.ring > 0) {
      const p = toScreen(fx.ringX, fx.ringY);
      ctx.globalAlpha = fx.ring;
      ctx.strokeStyle = fx.ringColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, (1 - fx.ring) * TILE * 2.2 + 6, ((1 - fx.ring) * TILE * 2.2 + 6) * FLAT, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLight(run) {
    const light = run.light;
    light.ox = view.x + OX * view.scale;
    light.oy = view.y + OY * view.scale;
    light.scale = TILE * view.scale;
    light.flat = FLAT;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    paintDarkness(mctx, run.room, light, run.loadout, collectGlows(run.room, light, run.time), run.time);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(mask, 0, 0);
    ctx.restore();
    // Warm glow on the lantern itself.
    ctx.save();
    setScreen();
    const p = toScreen(light.px, light.py);
    const r = light.radius * TILE;
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, 'rgba(255,178,77,0.3)');
    g.addColorStop(1, 'rgba(255,122,47,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * FLAT, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    for (const b of BRAZIERS) {
      const bp = toScreen(b.x, b.y - 0.6);
      const bg = ctx.createRadialGradient(bp.x, bp.y, 0, bp.x, bp.y, TILE * 1.7);
      bg.addColorStop(0, 'rgba(255,160,70,0.3)');
      bg.addColorStop(1, 'rgba(255,122,47,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y, TILE * 1.7, TILE * 1.7 * FLAT, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2c1e';
      ctx.fillRect(bp.x - 5, bp.y + 8, 10, 8);
      ctx.fillStyle = '#5a4028';
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y + 8, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y - 2, 6, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0c0';
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y - 4, 3, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The beams themselves: one faint line per cone the lens splits into.
    ctx.globalCompositeOperation = 'lighter';
    const angles = coneAngles(light, run.loadout.split, run.loadout.spread);
    for (const a of angles) {
      const len = light.radius * TILE * 0.96;
      const g2 = ctx.createLinearGradient(p.x, p.y, p.x + Math.cos(a) * len, p.y + Math.sin(a) * len * FLAT);
      g2.addColorStop(0, 'rgba(255,178,77,0.5)');
      g2.addColorStop(1, 'rgba(255,122,47,0.02)');
      ctx.strokeStyle = g2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 6);
      ctx.lineTo(p.x + Math.cos(a) * len, p.y - 6 + Math.sin(a) * len * FLAT);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function drawHaze(run) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, scene.height);
    g.addColorStop(0, 'rgba(18,26,48,0.34)');
    g.addColorStop(0.55, 'rgba(10,14,24,0.10)');
    g.addColorStop(1, 'rgba(0,0,0,0.26)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, scene.width, scene.height);
    ctx.restore();
  }

  /** What each door of the room asks, pinned to the door in the world. */
  function drawDoorTags(run) {
    setScreen();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `800 11px ${FONT}`;
    for (const door of run.room.doors) {
      const d = DIRS[door.dir];
      const pos = toScreen(d.x < 0 ? 0.9 : d.x > 0 ? 16.1 : 8, d.y < 0 ? 0.9 : d.y > 0 ? 16.1 : 8);
      const price = doorPrice(run, door);
      const label = price.amount === 0 ? 'FREE' : `${price.amount} ${price.kind === 'years' ? 'YEARS' : 'OIL'}`;
      const years = price.kind === 'years';
      const w = 78;
      const hgt = 21;
      const x = pos.x - w / 2;
      const y = pos.y + (d.y < 0 ? -46 : d.y > 0 ? 8 : -34);
      ctx.fillStyle = years ? 'rgba(52,10,14,0.88)' : 'rgba(38,25,8,0.88)';
      ctx.fillRect(x, y, w, hgt);
      ctx.strokeStyle = years ? '#ff4d55' : '#ffb24d';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, hgt - 1);
      ctx.fillStyle = years ? '#ff9a9e' : '#ffd08a';
      ctx.fillText(label, pos.x, y + 15);
    }
  }

  function draw(run, now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, scene.width, scene.height);
    const room = run.room;
    room.hpBars = run.loadout.hpBars;
    drawFloor(room, now);
    drawProps(room);
    drawWalls(room, now);
    // Sort actors by depth so nearer things draw over farther ones.
    const actors = [];
    for (const m of room.monsters) if (m.dead === 0) actors.push({ y: m.y, draw: () => drawMonster(run, m, now) });
    if (room.boss) actors.push({ y: room.boss.y, draw: () => drawBoss(room, room.boss, now) });
    actors.push({ y: run.player.y, draw: () => drawHero(room, run.player, now) });
    actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw();
    drawFx(run.fx);
    drawLight(run);
    drawHaze(run);
    drawDoorTags(run);
    if (shader !== null) {
      const p = toScreen(run.light.px, run.light.py);
      shader.draw(scene, stage.width, stage.height, p.x / FIELD.width, 1 - p.y / FIELD.height, now * 0.001, 0.85, run.fx.flash);
    } else {
      const c = stage.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(scene, 0, 0);
    }
  }

  /** Room-local tile coordinates under a screen point, for the mouse's aim. */
  function roomFromScreen(clientX, clientY) {
    const r = stage.getBoundingClientRect();
    const sx = (clientX - r.left) * view.dpr;
    const sy = (clientY - r.top) * view.dpr;
    const x = (sx - view.x) / view.scale;
    const y = (sy - view.y) / view.scale;
    return { x: (x - OX) / TILE, y: (y - OY) / (TILE * FLAT) };
  }

  return {
    draw,
    resize,
    roomFromScreen,
    toScreen,
    get view() {
      return view;
    },
    get hasShader() {
      return shader !== null;
    },
  };
}
