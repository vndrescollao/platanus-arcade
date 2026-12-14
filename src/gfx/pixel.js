// Herramientas de pixel art: lienzo de píxeles sin antialias, contorno automático,
// cuantización a paleta y una fuente bitmap propia de 5x7.

export class PX {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.p = new Array(w * h).fill(null);
  }
  set(x, y, c) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.p[y * this.w + x] = c;
  }
  get(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; return this.p[y * this.w + x]; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  // Elipse rasterizada (centro en coordenadas de píxel, admite .5)
  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
    }
    return this;
  }
  line(x0, y0, x1, y1, c) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return this;
  }
  // Dibuja una plantilla de texto: cada carácter es una clave de la paleta ('.' o ' ' = vacío)
  tpl(x, y, rows, pal) {
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch !== '.' && ch !== ' ' && pal[ch]) this.set(x + i, y + j, pal[ch]); } });
    return this;
  }
  // Contorno de 1 px alrededor de lo opaco
  outline(c, diag = false) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      const n = this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1) ||
        (diag && (this.get(x + 1, y + 1) || this.get(x - 1, y - 1) || this.get(x + 1, y - 1) || this.get(x - 1, y + 1)));
      if (n) add.push([x, y]);
    }
    for (const [x, y] of add) this.set(x, y, c);
    return this;
  }
  // Reemplaza colores en una región
  recolor(from, to) { for (let i = 0; i < this.p.length; i++) if (this.p[i] === from) this.p[i] = to; return this; }
  stamp(other, ox, oy) {
    for (let y = 0; y < other.h; y++) for (let x = 0; x < other.w; x++) { const c = other.p[y * other.w + x]; if (c) this.set(ox + x, oy + y, c); }
    return this;
  }
  canvas(scale = 1) {
    const cv = document.createElement('canvas');
    cv.width = this.w * scale; cv.height = this.h * scale;
    const ctx = cv.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const c = this.p[y * this.w + x];
      if (c) { ctx.fillStyle = c; ctx.fillRect(x * scale, y * scale, scale, scale); }
    }
    return cv;
  }
}

// ---------- Cuantización de color a paleta (para el mapa) ----------
export function makeQuantizer(hexes) {
  const pal = hexes.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const lut = new Int16Array(32768).fill(-1);
  const find = (r, g, b) => {
    const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    let v = lut[k];
    if (v >= 0) return v;
    let best = 0, bd = Infinity;
    for (let i = 0; i < pal.length; i++) {
      const dr = pal[i][0] - r, dg = pal[i][1] - g, db = pal[i][2] - b;
      const d = dr * dr * 2 + dg * dg * 3 + db * db;
      if (d < bd) { bd = d; best = i; }
    }
    lut[k] = best;
    return best;
  };
  return (imgData) => {
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const p = pal[find(d[i], d[i + 1], d[i + 2])];
      d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
    }
    return imgData;
  };
}

// ---------- Fuente bitmap 5x7 ----------
const G = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '10001', '11001', '10101', '10011', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '¡': ['00100', '00000', '00100', '00100', '00100', '00100', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '¿': ['00100', '00000', '00100', '01000', '10000', '10001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '#': ['01010', '11111', '01010', '01010', '01010', '11111', '01010'],
  '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
  '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  'º': ['01110', '01010', '01110', '00000', '00000', '00000', '00000'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '·': ['00000', '00000', '00000', '00100', '00000', '00000', '00000'],
  '◀': ['00010', '00110', '01110', '11110', '01110', '00110', '00010'],
  '▶': ['01000', '01100', '01110', '01111', '01110', '01100', '01000'],
  '▲': ['00000', '00100', '01110', '11111', '00000', '00000', '00000'],
  '▼': ['00000', '00000', '11111', '01110', '00100', '00000', '00000'],
  '█': ['11111', '11111', '11111', '11111', '11111', '11111', '11111'],
  '♥': ['00000', '01010', '11111', '11111', '01110', '00100', '00000'],
};
// Letras con tilde: copiamos la base y agregamos el acento arriba (fila extra recortada).
function accent(base, mark) {
  const g = G[base].slice();
  if (mark === 'acute') return ['00010', '00100', ...g.slice(2).map((r, i) => (i === 0 ? r : r))].slice(0, 7).map((r, i) => (i < 2 ? r : g[i]));
  return g;
}
G['Á'] = ['00010', '00100', '01110', '10001', '11111', '10001', '10001'];
G['É'] = ['00010', '00100', '11111', '10000', '11110', '10000', '11111'];
G['Í'] = ['00010', '00100', '01110', '00100', '00100', '00100', '01110'];
G['Ó'] = ['00010', '00100', '01110', '10001', '10001', '10001', '01110'];
G['Ú'] = ['00010', '00100', '10001', '10001', '10001', '10001', '01110'];
G['Ñ'] = ['01101', '10010', '10001', '11001', '10101', '10011', '10001'];
G['Ü'] = ['01010', '00000', '10001', '10001', '10001', '10001', '01110'];
void accent;

export const FONT_CHARS = Object.keys(G).join('');
export const GLYPH_W = 5, GLYPH_H = 7;

// Imagen de la fuente para RetroFont de Phaser: una fila de glifos de 6x8 (con 1 px de espacio).
export function fontCanvas(color = '#ffffff', shadow = null) {
  const chars = FONT_CHARS;
  const cw = 6, ch = 8;
  const cv = document.createElement('canvas');
  cv.width = cw * chars.length; cv.height = ch;
  const ctx = cv.getContext('2d');
  [...chars].forEach((c, i) => {
    const g = G[c];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) {
      if (g[y][x] === '1') {
        if (shadow) { ctx.fillStyle = shadow; ctx.fillRect(i * cw + x + 1, y + 1, 1, 1); }
      }
    }
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) {
      if (g[y][x] === '1') { ctx.fillStyle = color; ctx.fillRect(i * cw + x, y, 1, 1); }
    }
  });
  return cv;
}

// Dibuja texto pixelado sobre un lienzo de píxeles.
export function pxText(px, x, y, text, color) {
  let cx = x;
  for (const c of text.toUpperCase()) {
    const g = G[c] || G['?'];
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j][i] === '1') px.set(cx + i, y + j, color);
    cx += 6;
  }
}

// Texto pixelado en un contexto 2D (escala de 1 unidad por píxel de fuente), para el mapa.
export function ctxText(ctx, x, y, text, color, unit) {
  ctx.fillStyle = color;
  let cx = x;
  for (const c of text.toUpperCase()) {
    const g = G[c] || G['?'];
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j][i] === '1') ctx.fillRect(cx + i * unit, y + j * unit, unit, unit);
    cx += 6 * unit;
  }
}

export function normText(t) {
  return String(t).toUpperCase().split('').map((c) => (G[c] ? c : c === '\n' ? '\n' : '?')).join('');
}
