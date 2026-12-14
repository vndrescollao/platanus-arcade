// Entrada unificada: teclado (2 jugadores en un teclado) + mandos PS4/PS5 vía Gamepad API.
// Mapeo estándar de mandos (Chrome/Safari/Firefox con mapping "standard"):
// 0 Cruz, 1 Círculo, 2 Cuadrado, 3 Triángulo, 4 L1, 5 R1, 6 L2, 7 R2, 8 Share/Create, 9 Options,
// 12-15 cruceta arriba/abajo/izq/der, ejes 0/1 = stick izquierdo.

// Teclas físicas (KeyboardEvent.code) por jugador. Se conservan las del gabinete arcade original
// (P1: WASD + U/I/O..., P2: flechas + R/T/Y...) y se agregan atajos cómodos.
export const KEYMAP = [
  {
    up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
    item: ['KeyQ', 'Space', 'KeyU'], drift: ['ShiftLeft', 'KeyE', 'KeyI'],
    confirm: ['Space', 'KeyU', 'KeyQ'], back: ['KeyO', 'Escape'], start: ['Enter', 'Escape'],
  },
  {
    up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    item: ['Slash', 'Minus', 'Enter', 'KeyR', 'NumpadEnter'], drift: ['ShiftRight', 'Period', 'KeyT'],
    confirm: ['Slash', 'Minus', 'KeyR', 'NumpadEnter'], back: ['KeyY', 'Backspace'], start: ['Digit2', 'Backspace'],
  },
];

const ACTIONS = ['up', 'down', 'left', 'right', 'item', 'drift', 'confirm', 'back', 'start'];
const keysDown = new Set();

function onKey(e, down) {
  if (e.repeat && down) return;
  // Evita que flechas/espacio hagan scroll en el navegador.
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Tab'].includes(e.code)) e.preventDefault();
  if (down) keysDown.add(e.code); else keysDown.delete(e.code);
  if (down) lastKeyboardAt = performance.now();
}
let lastKeyboardAt = 0;

window.addEventListener('keydown', (e) => onKey(e, true));
window.addEventListener('keyup', (e) => onKey(e, false));
window.addEventListener('blur', () => keysDown.clear());

const DEAD = 0.22;

function readPad(index) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  // Ordenamos los mandos conectados: el primero va a J1, el segundo a J2.
  const list = [];
  for (const p of pads) if (p && p.connected) list.push(p);
  return list[index] || null;
}

function btn(pad, i) {
  const b = pad.buttons[i];
  if (!b) return 0;
  return typeof b === 'object' ? (b.pressed ? Math.max(b.value, 0.5) : b.value) : b;
}

export class PlayerInput {
  constructor(index) {
    this.index = index;
    this.state = {};
    this.prev = {};
    this.steer = 0; // -1..1 analógico
    this.throttle = 0; // -1..1
    this.padName = '';
    this.synthetic = null; // para pruebas automáticas
    for (const a of ACTIONS) { this.state[a] = false; this.prev[a] = false; }
    this.repeatAt = {};
  }

  poll() {
    for (const a of ACTIONS) this.prev[a] = this.state[a];
    const map = KEYMAP[this.index];
    const s = {};
    for (const a of ACTIONS) s[a] = map[a].some((c) => keysDown.has(c));
    let steer = (s.right ? 1 : 0) - (s.left ? 1 : 0);
    let accel = s.up ? 1 : 0;
    let brake = s.down ? 1 : 0;

    const pad = readPad(this.index);
    this.padName = pad ? pad.id : '';
    if (pad) {
      const ax = pad.axes[0] || 0;
      const ay = pad.axes[1] || 0;
      const sx = Math.abs(ax) > DEAD ? (ax - Math.sign(ax) * DEAD) / (1 - DEAD) : 0;
      const dl = btn(pad, 14) > 0.5, dr = btn(pad, 15) > 0.5, du = btn(pad, 12) > 0.5, dd = btn(pad, 13) > 0.5;
      if (Math.abs(sx) > Math.abs(steer)) steer = sx;
      if (dl) steer = -1; if (dr) steer = 1;
      const r2 = btn(pad, 7), l2 = btn(pad, 6);
      accel = Math.max(accel, btn(pad, 0) > 0.5 ? 1 : 0, r2 > 0.08 ? Math.min(1, r2 * 1.2) : 0);
      brake = Math.max(brake, btn(pad, 2) > 0.5 ? 1 : 0, l2 > 0.08 ? Math.min(1, l2 * 1.2) : 0);
      s.left = s.left || sx < -0.5 || dl;
      s.right = s.right || sx > 0.5 || dr;
      s.up = s.up || ay < -0.6 || du;
      s.down = s.down || ay > 0.6 || dd;
      s.drift = s.drift || btn(pad, 5) > 0.5 || btn(pad, 4) > 0.5;
      s.item = s.item || btn(pad, 1) > 0.5 || btn(pad, 3) > 0.5;
      s.confirm = s.confirm || btn(pad, 0) > 0.5;
      s.back = s.back || btn(pad, 1) > 0.5;
      s.start = s.start || btn(pad, 9) > 0.5;
    }

    if (this.synthetic) {
      const y = this.synthetic;
      for (const a of ACTIONS) if (y[a]) s[a] = true;
      if (typeof y.steer === 'number') steer = y.steer;
      if (typeof y.throttle === 'number') { accel = Math.max(0, y.throttle); brake = Math.max(0, -y.throttle); }
    }

    this.state = s;
    this.steer = Math.max(-1, Math.min(1, steer));
    this.throttle = accel - brake;
  }

  pressed(a) { return this.state[a] && !this.prev[a]; }
  held(a) { return this.state[a]; }

  // Navegación de menú con repetición al mantener presionado.
  nav(a, now) {
    if (this.pressed(a)) { this.repeatAt[a] = now + 380; return true; }
    if (this.state[a] && now >= (this.repeatAt[a] || Infinity)) { this.repeatAt[a] = now + 110; return true; }
    return false;
  }
}

export const inputs = [new PlayerInput(0), new PlayerInput(1)];

export function pollAll() { inputs[0].poll(); inputs[1].poll(); }

export function anyPressed(a) { return inputs[0].pressed(a) || inputs[1].pressed(a); }

export function connectedPads() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const out = [];
  for (const p of pads) if (p && p.connected) out.push(p.id);
  return out;
}

export function clearKeys() { keysDown.clear(); }
