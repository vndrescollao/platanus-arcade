// Tema visual "Copihue": paleta, fuente pixel (Tiny5), logo, paneles de encaje, cintas y adornos.
// Todas las pantallas lo usan; las nuevas también deberían (ver README, sección Interfaz).
import Phaser from 'phaser';
import { PX } from './gfx/pixel.js';
import tinyUrl from './assets/fonts/Tiny5.ttf?url';

export const GAME_TITLE = 'RUSH';

// ---------- Paleta ----------
export const CSS = {
  ink: '#6b1d45', // texto principal y contornos
  berry: '#c22a6b', // acentos fuertes, sombras de cintas
  rose: '#ff5c93', // selección, jugador 1
  pink: '#ff9cc2', // apoyos
  blush: '#ffd9e8', // fondo
  lace: '#ffc6dc', // tramas del fondo y agujeros del encaje
  paper: '#fff8f1', // paneles
  shade: '#f3a3c3', // sombra de paneles
  violet: '#8f6bff', // jugador 2
  violetD: '#5f3fd1',
  leaf: '#4cbf6b',
  leafD: '#2f9a55',
  gold: '#ffcf4a',
  sky: '#cfeeff',
  mute: '#c98aa8', // texto apagado
  white: '#ffffff',
};
export const C = Object.fromEntries(Object.entries(CSS).map(([k, v]) => [k, parseInt(v.slice(1), 16)]));
// Color por jugador humano.
export const PLAYER = [{ c: C.rose, d: C.berry, css: CSS.rose }, { c: C.violet, d: C.violetD, css: CSS.violet }];

// ---------- Fuente ----------
// Tiny5 (OFL) rasterizada sin antialias a un atlas BMFont. Los símbolos que no trae se dibujan a mano.
const FONT_SIZE = 8;
export const FONT = { cap: 5, top: 3, h: 12 }; // altura de mayúscula, margen para tildes, alto de celda
const SYMBOLS = {
  '▶': ['1...', '11..', '111.', '11..', '1...'],
  '◀': ['...1', '..11', '.111', '..11', '...1'],
  '▲': ['..1..', '.111.', '11111', '.....', '.....'],
  '▼': ['.....', '.....', '11111', '.111.', '..1..'],
  '✓': ['....1', '...11', '1.11.', '111..', '.1...'],
  '♥': ['11.11', '11111', '11111', '.111.', '..1..'],
  '·': ['..', '..', '11', '11', '..'],
  '█': ['1111', '1111', '1111', '1111', '1111'],
  8: ['.11.', '1..1', '.11.', '1..1', '.11.'], // el 8 de Tiny5 es una X: se redibuja
};
const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ .,:;!¡?¿-+/\'"()%#<>=_º*×ÁÉÍÓÚÑÜ' + Object.keys(SYMBOLS).filter((k) => k !== '8').join('');
export const FONT_SET = new Set(CHARS);

export async function loadFonts() {
  try {
    const f = new FontFace('Tiny5', `url(${tinyUrl})`);
    await f.load();
    document.fonts.add(f);
    return true;
  } catch (e) { console.warn('Tiny5 no cargó', e); return false; }
}

export function buildFont(scene, key = 'px') {
  if (scene.cache.bitmapFont.exists(key)) return;
  const cell = FONT.h, base = FONT.top + FONT.cap; // línea base dentro de la celda
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `${FONT_SIZE}px Tiny5`;
  const glyphs = [...CHARS].map((ch) => ({ ch, adv: SYMBOLS[ch] ? SYMBOLS[ch][0].length + 1 : Math.max(1, Math.round(meas.measureText(ch).width)) }));
  const width = glyphs.reduce((a, g) => a + g.adv + 2, 0);
  const cv = document.createElement('canvas'); cv.width = width; cv.height = cell;
  const ctx = cv.getContext('2d');
  ctx.font = `${FONT_SIZE}px Tiny5`; ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
  let x = 0;
  // la línea base de Tiny5 a 8 px queda 1 px bajo la última fila de la mayúscula
  for (const g of glyphs) {
    g.x = x;
    if (SYMBOLS[g.ch]) SYMBOLS[g.ch].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') ctx.fillRect(x + i, FONT.top + j, 1, 1); });
    else ctx.fillText(g.ch, x, base);
    x += g.adv + 2;
  }
  const d = ctx.getImageData(0, 0, cv.width, cv.height);
  for (let i = 3; i < d.data.length; i += 4) { const on = d.data[i] >= 110; d.data[i] = on ? 255 : 0; if (on) { d.data[i - 3] = d.data[i - 2] = d.data[i - 1] = 255; } }
  ctx.putImageData(d, 0, 0);
  scene.textures.addCanvas(key + '-atlas', cv);
  const xml = `<font><info face="${key}" size="${FONT_SIZE}"/><common lineHeight="${cell + 2}"/><chars>${glyphs.map((g) => `<char id="${g.ch.charCodeAt(0)}" x="${g.x}" y="0" width="${g.adv + 1}" height="${cell}" xoffset="0" yoffset="0" xadvance="${g.adv}"/>`).join('')}</chars></font>`;
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const tex = scene.textures.get(key + '-atlas');
  const data = Phaser.GameObjects.BitmapText.ParseXMLBitmapFont(doc, tex.get(), 0, 0, tex);
  scene.cache.bitmapFont.add(key, { data, texture: key + '-atlas', frame: null });
}

// ---------- Sprites del tema (PX) ----------
const LOGO_GL = {
  '0': ['.#######.', '#########', '#########', '###...###', '###...###', '###...###', '###...###', '###...###', '#########', '#########', '.#######.'],
  '1': ['..####...', '.#####...', '######...', '...###...', '...###...', '...###...', '...###...', '...###...', '#########', '#########', '#########'],
  '2': ['.#######.', '#########', '#########', '......###', '.########', '#########', '########.', '###......', '#########', '#########', '#########'],
  '3': ['########.', '#########', '#########', '......###', '..#######', '..#######', '..#######', '......###', '#########', '#########', '########.'],
  '4': ['###...###', '###...###', '###...###', '###...###', '#########', '#########', '#########', '......###', '......###', '......###', '......###'],
  '5': ['#########', '#########', '#########', '###......', '########.', '#########', '.########', '......###', '#########', '#########', '########.'],
  '6': ['.########', '#########', '#########', '###......', '########.', '#########', '#########', '###...###', '#########', '#########', '.#######.'],
  '7': ['#########', '#########', '#########', '......###', '.....###.', '....###..', '...###...', '...###...', '...###...', '...###...', '...###...'],
  '8': ['.#######.', '#########', '#########', '###...###', '.#######.', '#########', '#########', '###...###', '#########', '#########', '.#######.'],
  '9': ['.#######.', '#########', '#########', '###...###', '#########', '#########', '.########', '......###', '#########', '#########', '########.'],
  '!': ['###', '###', '###', '###', '###', '###', '###', '...', '###', '###', '###'],
  '¡': ['###', '###', '###', '...', '###', '###', '###', '###', '###', '###', '###'],
  'º': ['.###.', '#####', '##.##', '#####', '.###.', '.....', '.....', '.....', '.....', '.....', '.....'],
  A: ['.#######.', '#########', '#########', '###...###', '###...###', '#########', '#########', '###...###', '###...###', '###...###', '###...###'],
  B: ['########.', '#########', '#########', '###...###', '########.', '########.', '#########', '###...###', '#########', '#########', '########.'],
  C: ['.########', '#########', '#########', '###......', '###......', '###......', '###......', '###......', '#########', '#########', '.########'],
  D: ['########.', '#########', '#########', '###...###', '###...###', '###...###', '###...###', '###...###', '#########', '#########', '########.'],
  E: ['#########', '#########', '#########', '###......', '########.', '########.', '########.', '###......', '#########', '#########', '#########'],
  F: ['#########', '#########', '#########', '###......', '########.', '########.', '########.', '###......', '###......', '###......', '###......'],
  G: ['.########', '#########', '#########', '###......', '###......', '###..####', '###..####', '###...###', '#########', '#########', '.#######.'],
  H: ['###...###', '###...###', '###...###', '###...###', '#########', '#########', '#########', '###...###', '###...###', '###...###', '###...###'],
  I: ['#########', '#########', '#########', '...###...', '...###...', '...###...', '...###...', '...###...', '#########', '#########', '#########'],
  J: ['#########', '#########', '#########', '......###', '......###', '......###', '......###', '###...###', '#########', '#########', '.#######.'],
  K: ['###...###', '###..###.', '###.###..', '######...', '#####....', '#####....', '######...', '###.###..', '###..###.', '###...###', '###...###'],
  L: ['###......', '###......', '###......', '###......', '###......', '###......', '###......', '###......', '#########', '#########', '#########'],
  M: ['###...###', '####.####', '#########', '#########', '###.#.###', '###...###', '###...###', '###...###', '###...###', '###...###', '###...###'],
  N: ['####..###', '####..###', '#####.###', '#####.###', '###.#####', '###.#####', '###..####', '###..####', '###...###', '###...###', '###...###'],
  O: ['.#######.', '#########', '#########', '###...###', '###...###', '###...###', '###...###', '###...###', '#########', '#########', '.#######.'],
  P: ['########.', '#########', '#########', '###...###', '###...###', '#########', '########.', '###......', '###......', '###......', '###......'],
  Q: ['.#######.', '#########', '#########', '###...###', '###...###', '###...###', '###.#.###', '###..####', '#########', '#########', '.#######.'],
  R: ['########.', '#########', '#########', '###...###', '###...###', '#########', '########.', '###.###..', '###..###.', '###...###', '###...###'],
  S: ['.########', '#########', '#########', '###......', '########.', '#########', '.########', '......###', '#########', '#########', '########.'],
  T: ['#########', '#########', '#########', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...'],
  U: ['###...###', '###...###', '###...###', '###...###', '###...###', '###...###', '###...###', '###...###', '#########', '#########', '.#######.'],
  V: ['###...###', '###...###', '###...###', '###...###', '###...###', '###...###', '####.####', '.#######.', '.#######.', '..#####..', '...###...'],
  W: ['###...###', '###...###', '###...###', '###...###', '###...###', '###.#.###', '#########', '#########', '####.####', '###...###', '##.....##'],
  X: ['###...###', '###...###', '.###.###.', '..#####..', '...###...', '...###...', '..#####..', '.###.###.', '###...###', '###...###', '###...###'],
  Y: ['###...###', '###...###', '###...###', '###...###', '#########', '.#######.', '..#####..', '...###...', '...###...', '...###...', '...###...'],
  Z: ['#########', '#########', '#########', '.....###.', '....###..', '...###...', '..###....', '.###.....', '#########', '#########', '#########'],
};
// Logo con letras propias de 9x11 (trazo 3), brillo, contorno, relieve y borde crema.
export function logoPX(text = GAME_TITLE, opts = {}) {
  const col = { top: '#ff8ab4', bot: CSS.rose, hi: '#ffe3ee', line: CSS.ink, ext: CSS.berry, rim: CSS.paper, ...opts };
  const lw = 9, lh = 11, gap = 2, sp = 7, ext = 3;
  const letters = [...text.toUpperCase()];
  const gw = (ch) => (LOGO_GL[ch] ? LOGO_GL[ch][0].length : lw);
  const width = letters.reduce((a, ch) => a + (ch === ' ' ? sp : gw(ch) + gap), 0) + ext + 6;
  const base = new PX(width, lh + ext + 6);
  let x = 3;
  for (const ch of letters) {
    const g = LOGO_GL[ch];
    if (!g) { x += sp; continue; }
    g.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') base.set(x + i, 3 + j, j === 1 && i < 3 ? col.hi : j < 5 ? col.top : col.bot); });
    x += g[0].length + gap;
  }
  base.outline(col.line);
  const out = new PX(base.w, base.h);
  for (let k = ext; k >= 1; k--) for (let y = 0; y < base.h; y++) for (let i = 0; i < base.w; i++) if (base.get(i, y)) out.set(i + k, y + k, k === ext ? col.line : col.ext);
  out.stamp(base, 0, 0);
  out.outline(col.rim, true);
  return out;
}

// Copihue, la flor nacional de Chile: campana alargada que cuelga.
export function copihuePX(petal = CSS.rose, dark = CSS.berry, light = '#ff9cc0') {
  const px = new PX(9, 20);
  px.tpl(0, 0, ['..g......', '...g.....', '....g....', '....g....', '...dPd...', '...PlP...', '..dPlPd..', '..PPlPP..', '..PPlPP..', '.dPPlPPd.',
    '.PPPlPPP.', '.PPPlPPP.', '.PPPlPPP.', 'dPPPlPPPd', 'PPPPlPPPP', 'PPdPPPdPP', 'Pd.PwP.dP', 'P...w...P', '....w....', '....c....'],
  { g: CSS.leafD, P: petal, d: dark, l: light, w: '#fff2d6', c: CSS.gold });
  px.outline(CSS.ink);
  return px;
}
export function leafPX() { const px = new PX(7, 4); px.tpl(0, 0, ['..LLL..', '.LLLLLg', 'gLLLLg.', '.ggg...'], { L: CSS.leaf, g: CSS.leafD }); return px; }
export function heartPX(c = CSS.rose, line = CSS.ink, hi = '#ffc2d8') {
  const px = new PX(9, 8);
  px.tpl(1, 1, ['.##.##.', '#H#####', '#######', '.#####.', '..###..', '...#...'], { '#': c, H: hi });
  px.outline(line);
  return px;
}
export function flowerPX(petal = CSS.rose, center = CSS.gold) {
  const px = new PX(7, 7);
  px.tpl(1, 1, ['.#.#.', '#####', '.#c#.', '#####', '.#.#.'], { '#': petal, c: center });
  return px;
}
// Panel de encaje: papel con borde de festón; el agujerito de cada festón deja ver el fondo.
export function scallopPX(w, h, fill = CSS.paper, line = CSS.berry, lace = CSS.lace, r = 3, step = 8) {
  const px = new PX(w + 2 * r + 2, h + 2 * r + 2);
  const ox = r + 1, oy = r + 1;
  px.rect(ox, oy, w, h, fill);
  const bump = (cx, cy) => px.ellipse(cx, cy, r + 0.5, r + 0.5, fill);
  for (let x = ox + step / 2; x < ox + w; x += step) { bump(x, oy); bump(x, oy + h); }
  for (let y = oy + step / 2; y < oy + h; y += step) { bump(ox, y); bump(ox + w, y); }
  bump(ox, oy); bump(ox + w, oy); bump(ox, oy + h); bump(ox + w, oy + h);
  if (lace) {
    for (let x = ox + step / 2; x < ox + w; x += step) { px.set(x, oy, lace); px.set(x, oy + h - 1, lace); }
    for (let y = oy + step / 2; y < oy + h; y += step) { px.set(ox, y, lace); px.set(ox + w - 1, y, lace); }
  }
  px.outline(line);
  return { px, ox, oy };
}
// Cinta con colas en V.
export function ribbonPX(w, h, fill = CSS.rose, dark = CSS.berry, line = CSS.ink, tail = 10) {
  const px = new PX(w + 2 * tail + 2, h + 6);
  for (let j = 0; j < h; j++) {
    const cut = Math.round(tail * 0.6 * (1 - Math.abs(j - (h - 1) / 2) / ((h - 1) / 2)));
    for (let i = cut; i < tail + 2; i++) { px.set(1 + i, 4 + j, dark); px.set(px.w - 2 - i, 4 + j, dark); }
  }
  px.rect(tail - 2, 2, w + 4, h, fill);
  for (let i = 2; i < w + 2; i++) px.set(tail - 2 + i, 3, '#ffa8c9');
  px.outline(line);
  return px;
}
// Escarapela con festón y colas.
export function rosettePX(r, fill = CSS.paper, ring = CSS.rose, line = CSS.ink, tailC = CSS.berry) {
  const s = 2 * r + 8;
  const px = new PX(s, s + 10);
  const cx = s / 2, cy = r + 4;
  if (tailC) for (let j = 0; j < 12; j++) { px.rect(cx - 7 + Math.floor(j / 3), cy + r - 4 + j, 5, 1, tailC); px.rect(cx + 2 - Math.floor(j / 3), cy + r - 4 + j, 5, 1, tailC); }
  for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; px.ellipse(cx + Math.cos(t) * (r - 1), cy + Math.sin(t) * (r - 1), 3.2, 3.2, ring); }
  px.ellipse(cx, cy, r - 1, r - 1, ring);
  px.ellipse(cx, cy, r - 4, r - 4, fill);
  px.outline(line);
  return px;
}
// Mosaico del fondo: rombos de encaje y florcitas.
export function lacePX() {
  const s = 40, px = new PX(s, s);
  px.rect(0, 0, s, s, CSS.blush);
  for (let i = 0; i < s; i++) { px.set(i, i, CSS.lace); px.set(s - 1 - i, i, CSS.lace); }
  px.stamp(flowerPX('#ffbcd5', '#fff3b0'), 17, 17);
  return px;
}
// Mando pequeño (indicador de mandos conectados).
export function padPX(c = CSS.berry) { const px = new PX(11, 7); px.tpl(0, 0, ['.#########.', '##.#####.##', '#...###.#.#', '##.#####.##', '###########', '###.....###', '.#.......#.'], { '#': c }); return px; }

// ---------- Ayudas para escenas ----------
function texOnce(scene, key, make) { if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make().canvas(1)); return key; }

// Texto grande con el estilo del logo (cuenta regresiva, puesto final). Se crea una vez por texto.
export function bigText(scene, s) { return texOnce(scene, 'th-big-' + s, () => logoPX(s)); }

// Prepara las texturas fijas del tema (llamar en el arranque).
export function buildThemeTextures(scene) {
  texOnce(scene, 'th-lace', lacePX);
  texOnce(scene, 'th-logo', () => logoPX(GAME_TITLE));
  texOnce(scene, 'th-copihue', () => copihuePX());
  texOnce(scene, 'th-copihue2', () => copihuePX('#ff8fb0', '#e05a8a', '#ffd0e0'));
  texOnce(scene, 'th-leaf', leafPX);
  texOnce(scene, 'th-heart', () => heartPX());
  texOnce(scene, 'th-heart-half', () => heartPX(CSS.pink));
  texOnce(scene, 'th-heart-p2', () => heartPX(CSS.violet, CSS.ink, '#c9b8ff'));
  texOnce(scene, 'th-heart-off', () => heartPX(CSS.blush, CSS.berry, CSS.blush));
  texOnce(scene, 'th-flower', () => flowerPX());
  texOnce(scene, 'th-flower-off', () => flowerPX(CSS.lace, CSS.white));
  texOnce(scene, 'th-flower-p2', () => flowerPX(CSS.violet, CSS.gold));
  texOnce(scene, 'th-pad', () => padPX());
}

// Fondo de encaje de pantalla completa.
export function themeBg(scene, w, h, x = 0, y = 0) {
  return scene.add.tileSprite(x, y, w, h, 'th-lace').setOrigin(0, 0);
}
// Panel de encaje (x, y, w, h es el papel; el festón sobresale 4 px).
export function lacePanel(scene, x, y, w, h, opts = {}) {
  const fill = opts.fill || CSS.paper, line = opts.line || CSS.berry, lace = opts.lace === undefined ? CSS.lace : opts.lace;
  const key = `th-panel-${w}x${h}-${fill}-${line}-${lace}`;
  let off = 4;
  if (!scene.textures.exists(key)) {
    const s = scallopPX(w, h, fill, line, lace);
    off = s.ox;
    scene.textures.addCanvas(key, s.px.canvas(1));
    if (opts.shadow !== false) {
      const c = s.px.canvas(1), x2 = c.getContext('2d');
      x2.globalCompositeOperation = 'source-in'; x2.fillStyle = opts.shadowColor || CSS.shade; x2.fillRect(0, 0, c.width, c.height);
      scene.textures.addCanvas(key + '-sh', c);
    }
  }
  const items = [];
  if (opts.shadow !== false && scene.textures.exists(key + '-sh')) items.push(scene.add.image(x - off, y - off + 3, key + '-sh').setOrigin(0, 0));
  items.push(scene.add.image(x - off, y - off, key).setOrigin(0, 0));
  return items;
}
// Cinta de selección (centrada en cx; y es el borde superior de la franja).
export function ribbon(scene, cx, y, w, h = 20, colors = {}) {
  const fill = colors.fill || CSS.rose, dark = colors.dark || CSS.berry;
  const tail = Math.max(6, Math.round(h * 0.5));
  const key = `th-ribbon-${w}x${h}-${fill}`;
  texOnce(scene, key, () => ribbonPX(w, h, fill, dark, CSS.ink, tail));
  return scene.add.image(cx, y - 2, key).setOrigin(0.5, 0);
}
export function rosette(scene, x, y, r, opts = {}) {
  const key = `th-rosette-${r}-${opts.ring || CSS.rose}-${opts.tail === false ? 0 : 1}`;
  texOnce(scene, key, () => rosettePX(r, opts.fill || CSS.paper, opts.ring || CSS.rose, CSS.ink, opts.tail === false ? null : (opts.tailC || CSS.berry)));
  return scene.add.image(x, y, key).setOrigin(0.5, 0);
}
// Enredadera de copihues que cuelga desde arriba.
export function vine(scene, x, len, seed = 0, alt = false) {
  const g = scene.add.graphics();
  g.fillStyle(C.leafD, 1);
  const wob = (y) => Math.round(Math.sin((y + seed * 7) / 9) * 3);
  for (let y = 0; y < len; y++) g.fillRect(x + wob(y), y, 2, 1);
  const out = [g];
  for (let y = 8; y < len - 6; y += 14) out.push(scene.add.image(x + wob(y) + ((y / 14) % 2 ? -7 : 2), y, 'th-leaf').setOrigin(0, 0));
  const fl = scene.add.image(x + wob(len) - 8, len - 2, alt ? 'th-copihue2' : 'th-copihue').setOrigin(0, 0).setScale(2);
  out.push(fl);
  // balanceo suave
  scene.tweens.add({ targets: fl, angle: { from: -4, to: 4 }, duration: 1800 + seed * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  fl.setOrigin(0.5, 0).setX(x + wob(len) + 1);
  return out;
}
// Fila de íconos (flores o corazones) para estadísticas: v de max.
export function iconRow(scene, x, y, v, max, on = 'th-flower', off = 'th-flower-off', step = 8, list = null) {
  const arr = list || [];
  for (let i = 0; i < max; i++) {
    if (!arr[i]) arr[i] = scene.add.image(x + i * step, y, on).setOrigin(0, 0);
    arr[i].setTexture(i < v ? on : off);
  }
  return arr;
}
