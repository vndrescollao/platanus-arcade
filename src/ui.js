// Utilidades de interfaz: fuente pixelada, paneles y barras.
import Phaser from 'phaser';
import { fontCanvas, FONT_CHARS, FONT_CELL_H, normText } from './gfx/pixel.js';
import { PAL } from './config.js';

export function registerFont(scene) {
  if (scene.cache.bitmapFont.exists('px')) return;
  scene.textures.addCanvas('font', fontCanvas('#ffffff', '#0b0f03'));
  const data = Phaser.GameObjects.RetroFont.Parse(scene, {
    image: 'font', width: 6, height: FONT_CELL_H, chars: FONT_CHARS, charsPerRow: FONT_CHARS.length, spacing: { x: 0, y: 0 }, offset: { x: 0, y: 0 }, lineSpacing: 2,
  });
  scene.cache.bitmapFont.add('px', data);
}

// Texto pixelado. ox/oy: origen (0 izq, 0.5 centro, 1 der).
export function txt(scene, x, y, s, color = PAL.white, scale = 1, ox = 0, oy = 0) {
  const t = scene.add.bitmapText(Math.round(x), Math.round(y + (-2 + 3 * oy) * scale), 'px', normText(s)).setTint(color).setScale(scale).setOrigin(ox, oy);
  return t;
}

export function setTxt(t, s) { const n = normText(s); if (t.text !== n) t.setText(n); return t; }

// Panel con borde de 1 px.
export function panel(g, x, y, w, h, fill = PAL.panel, line = PAL.frame) {
  g.fillStyle(line, 1).fillRect(x, y, w, h);
  g.fillStyle(fill, 1).fillRect(x + 1, y + 1, w - 2, h - 2);
}

// Barra segmentada de estadística (1..10).
export function statBar(g, x, y, v, max = 10, color = PAL.lime, seg = 5) {
  for (let i = 0; i < max; i++) {
    g.fillStyle(i < v ? color : 0x2a300c, 1).fillRect(x + i * (seg + 1), y, seg, 4);
  }
}

export function ord(n) { return n + 'º'; }
