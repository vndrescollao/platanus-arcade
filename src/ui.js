// Utilidades de interfaz: texto con la fuente del tema, paneles y barras dibujados con Graphics.
// Para piezas con más carácter (encaje, cintas, escarapelas, logo) ver theme.js.
import { buildFont, FONT, FONT_SET, C } from './theme.js';

export function registerFont(scene) { buildFont(scene, 'px'); }

export function normText(t) {
  return String(t).toUpperCase().split('').map((c) => (FONT_SET.has(c) || c === '\n' ? c : '?')).join('');
}

// Texto pixelado. (x, y) apunta a la mayúscula: ox/oy 0 = izquierda/arriba, 0.5 = centro, 1 = derecha/abajo.
export function txt(scene, x, y, s, color = C.ink, scale = 1, ox = 0, oy = 0) {
  const t = scene.add.bitmapText(0, 0, 'px', normText(s)).setTint(color).setScale(scale).setOrigin(ox, 0);
  t._oy = oy;
  t.setPosition(Math.round(x), Math.round(y - (FONT.top + oy * FONT.cap) * scale));
  return t;
}

export function setTxt(t, s) { const n = normText(s); if (t.text !== n) t.setText(n); return t; }

// Mueve un texto creado con txt() manteniendo su anclaje vertical.
export function moveTxt(t, x, y) { t.setPosition(Math.round(x), Math.round(y - (FONT.top + (t._oy || 0) * FONT.cap) * t.scaleY)); return t; }

// Panel de papel con esquinas redondeadas y borde de 1 px.
export function panel(g, x, y, w, h, fill = C.paper, line = C.berry) {
  g.fillStyle(line, 1);
  g.fillRect(x + 2, y, w - 4, h); g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillRect(x, y + 2, w, h - 4);
  g.fillStyle(fill, 1);
  g.fillRect(x + 2, y + 1, w - 4, h - 2); g.fillRect(x + 1, y + 2, w - 2, h - 4);
}

// Barra de píldora (0..1) con brillo.
export function pill(g, x, y, w, h, v, color = C.rose, track = C.blush) {
  const r = (xx, ww, c) => { g.fillStyle(c, 1); g.fillRect(xx + 1, y, ww - 2, h); g.fillRect(xx, y + 1, ww, h - 2); };
  r(x, w, track);
  const fw = Math.round(w * Math.max(0, Math.min(1, v)));
  if (fw >= 2) { r(x, fw, color); g.fillStyle(0xffffff, 0.45).fillRect(x + 2, y + 1, Math.max(0, fw - 4), 1); }
}

// Barra segmentada de estadística (1..10).
export function statBar(g, x, y, v, max = 10, color = C.rose, seg = 5) {
  for (let i = 0; i < max; i++) {
    g.fillStyle(i < v ? color : C.lace, 1).fillRect(x + i * (seg + 1), y, seg, 4);
  }
}

export function ord(n) { return n + 'º'; }
