// Keyboard and mouse in, one small snapshot out. Movement and attack are held states (the hero
// swings while the button is down); a gear swap, a dash or a door is an edge that fires once, so a
// held key never cycles the lens forty times a second. The snapshot is taken once per rendered
// frame, so a slow frame cannot double a dash.

const KEY_UP = ['KeyW', 'ArrowUp'];
const KEY_DOWN = ['KeyS', 'ArrowDown'];
const KEY_LEFT = ['KeyA', 'ArrowLeft'];
const KEY_RIGHT = ['KeyD', 'ArrowRight'];
const BLOCK = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);

export function createInput(stage) {
  const held = new Set();
  const edge = {
    dash: false,
    lens: false,
    oilSlot: false,
    charm: false,
    key: false,
    interact: false,
    pause: false,
    restart: false,
    newseed: false,
    mute: false,
    map: false,
  };
  const mouse = { down: false, x: window.innerWidth / 2, y: window.innerHeight / 2, moved: false };

  function onDown(e) {
    if (BLOCK.has(e.code)) e.preventDefault();
    held.add(e.code);
    if (e.code === 'Space') edge.attackHeld = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') edge.dash = true;
    if (e.code === 'KeyE') edge.interact = true;
    if (e.code === 'KeyQ') edge.lens = true;
    if (e.code === 'KeyF') edge.oilSlot = true;
    if (e.code === 'KeyC') edge.charm = true;
    if (e.code === 'KeyV') edge.key = true;
    if (e.code === 'KeyM') edge.map = true;
    if (e.code === 'KeyK') edge.mute = true;
    if (e.code === 'KeyR') edge.restart = true;
    if (e.code === 'KeyN') edge.newseed = true;
    if (e.code === 'KeyP' || e.code === 'Escape') edge.pause = true;
  }

  function onUp(e) {
    held.delete(e.code);
    if (e.code === 'Space') edge.attackHeld = false;
  }

  function onMove(e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.moved = true;
  }

  function onBlur() {
    held.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('mousemove', onMove);
  stage.addEventListener('mousedown', (e) => {
    if (e.button === 0) mouse.down = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());

  function axis(neg, pos) {
    let v = 0;
    for (const k of neg) if (held.has(k)) v -= 1;
    for (const k of pos) if (held.has(k)) v += 1;
    return v;
  }

  return {
    get mouse() {
      return mouse;
    },
    /** The held state plus the edges that have not fired yet; edges clear here. */
    take(aim) {
      const snap = {
        mx: axis(KEY_LEFT, KEY_RIGHT),
        my: axis(KEY_UP, KEY_DOWN),
        attack: mouse.down || held.has('Space'),
        dash: edge.dash,
        lens: edge.lens,
        oilSlot: edge.oilSlot,
        charm: edge.charm,
        key: edge.key,
        interact: edge.interact,
        aim,
      };
      edge.dash = false;
      edge.lens = false;
      edge.oilSlot = false;
      edge.charm = false;
      edge.key = false;
      edge.interact = false;
      return snap;
    },
    /** The held state only, for a second step in the same frame. */
    hold(aim) {
      return { mx: axis(KEY_LEFT, KEY_RIGHT), my: axis(KEY_UP, KEY_DOWN), attack: mouse.down || held.has('Space'), dash: false, lens: false, oilSlot: false, charm: false, key: false, interact: false, aim };
    },
    /** The one-shot game events (pause, restart, mute, map); clears them. */
    events() {
      const out = { pause: edge.pause, restart: edge.restart, newseed: edge.newseed, mute: edge.mute, map: edge.map };
      edge.pause = false;
      edge.restart = false;
      edge.newseed = false;
      edge.mute = false;
      edge.map = false;
      return out;
    },
    release() {
      held.clear();
      mouse.down = false;
    },
  };
}
