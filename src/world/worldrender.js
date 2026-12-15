// Horneado de trozos para los mundos nuevos. Reutiliza el gestor de trozos de Concepción (pool, stream,
// overlay del corredor, línea de meta) y cambia el dibujo por un "tema" de cada mundo:
//   theme.pal            colores del suelo (se cuantiza a ellos para quitar el antialias)
//   theme.ground(ctx, f) suelo en vectores (coordenadas en metros)
//   theme.texturize(R, data, cx, cy, ya, yb)  tramas de píxel por franjas
//   theme.shadow(sctx, f) máscara de sombra
//   theme.paint(P, f)    capa alta escrita directo en ImageData (rápido: sin fillRect por píxel)
//   theme.sprite(f)      sprite (lienzo) que se estampa encima, o null
//   theme.order(f), theme.isLow(f), theme.isHigh(f), theme.pad(f)
// Cada etapa cede el control (yield) para que ningún cuadro gaste más de ~3 ms en el mapa.
import { PXM, CHUNK } from '../config.js';
import { ChunkRenderer, drawSpecial } from './render.js';
import { makeQuantizer, ctxText } from '../gfx/pixel.js';
import { rgb } from '../gfx/worldsprites.js';

export const U = 1 / PXM;

// Pintor directo sobre ImageData del trozo. Coordenadas en metros (M) o píxeles del trozo (sin sufijo).
export class DataPainter {
  constructor(data, n, ox, oy) { this.d = data; this.n = n; this.ox = ox; this.oy = oy; }
  X(v) { return Math.round((v - this.ox) * PXM); }
  Y(v) { return Math.round((v - this.oy) * PXM); }
  px(x, y, c) {
    if (!c || x < 0 || y < 0 || x >= this.n || y >= this.n) return;
    const [r, g, b] = typeof c === 'string' ? rgb(c) : c, i = (y * this.n + x) * 4, d = this.d;
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  mix(x, y, c, a) {
    if (x < 0 || y < 0 || x >= this.n || y >= this.n) return;
    const [r, g, b] = typeof c === 'string' ? rgb(c) : c, i = (y * this.n + x) * 4, d = this.d;
    d[i] = d[i] + (r - d[i]) * a; d[i + 1] = d[i + 1] + (g - d[i + 1]) * a; d[i + 2] = d[i + 2] + (b - d[i + 2]) * a;
  }
  mul(x, y, kr, kg, kb) {
    if (x < 0 || y < 0 || x >= this.n || y >= this.n) return;
    const i = (y * this.n + x) * 4, d = this.d;
    d[i] *= kr; d[i + 1] *= kg; d[i + 2] *= kb;
  }
  rect(x, y, w, h, c) {
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(this.n, x + w), y1 = Math.min(this.n, y + h);
    if (x1 <= x0 || y1 <= y0 || !c) return;
    const [r, g, b] = typeof c === 'string' ? rgb(c) : c, d = this.d, n = this.n;
    for (let yy = y0; yy < y1; yy++) for (let i = (yy * n + x0) * 4, e = (yy * n + x1) * 4; i < e; i += 4) { d[i] = r; d[i + 1] = g; d[i + 2] = b; }
  }
  rectM(x0, y0, x1, y1, c) { const a = this.X(x0), b = this.Y(y0); this.rect(a, b, this.X(x1) - a, this.Y(y1) - b, c); }
  // elipse en metros, fn(nx, ny, d, X, Y) => color | null
  ellipseM(cx, cy, rx, ry, fn) {
    const X0 = this.X(cx - rx), X1 = this.X(cx + rx), Y0 = this.Y(cy - ry), Y1 = this.Y(cy + ry);
    const pcx = (cx - this.ox) * PXM, pcy = (cy - this.oy) * PXM, prx = rx * PXM, pry = ry * PXM;
    for (let y = Math.max(Y0, 0); y <= Math.min(Y1, this.n - 1); y++) for (let x = Math.max(X0, 0); x <= Math.min(X1, this.n - 1); x++) {
      const nx = (x + 0.5 - pcx) / prx, ny = (y + 0.5 - pcy) / pry, d = nx * nx + ny * ny;
      if (d > 1) continue;
      const col = fn(nx, ny, Math.sqrt(d), x, y);
      if (col) this.px(x, y, col);
    }
  }
  // línea gruesa en metros (para vigas, cables)
  lineM(ax, ay, bx, by, wM, c) {
    const L = Math.hypot(bx - ax, by - ay) * PXM, n = Math.max(1, Math.ceil(L));
    const w = Math.max(1, Math.round(wM * PXM));
    for (let i = 0; i <= n; i++) {
      const x = this.X(ax + ((bx - ax) * i) / n), y = this.Y(ay + ((by - ay) * i) / n);
      this.rect(x - (w >> 1), y - (w >> 1), w, w, c);
    }
  }
}

export class WorldRenderer extends ChunkRenderer {
  constructor(scene, world, track, depth, theme) {
    super(scene, world, track, depth);
    this.theme = theme;
    if (!theme.quant) theme.quant = makeQuantizer([...new Set(Object.values(theme.pal))]);
    // Índice con los márgenes del tema (copas, sombras y estructuras grandes como grúas o barcos).
    this.index = new Map(); this.big = [];
    for (const f of world.features) {
      const pad = theme.pad(f);
      const cx0 = Math.floor((f.bb[0] - pad) / CHUNK), cy0 = Math.floor((f.bb[1] - pad) / CHUNK);
      const cx1 = Math.floor((f.bb[2] + pad) / CHUNK), cy1 = Math.floor((f.bb[3] + pad) / CHUNK);
      if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > 400) { this.big.push(f); continue; }
      for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
        const k = cx + ',' + cy;
        if (!this.index.has(k)) this.index.set(k, []);
        this.index.get(k).push(f);
      }
    }
  }

  *bakeSteps(cx, cy) {
    const T = this.theme;
    let t0 = performance.now(), work = 0;
    const lap = (nm = '?') => { const t = performance.now(); work += t - t0; if (this.steps) this.steps.push([nm, t - t0]); t0 = t; };
    const slot = this.newSlot();
    this.baking = slot;
    const ctx = slot.tex.getContext();
    const n = this.size;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = T.pal.ground;
    ctx.fillRect(0, 0, n, n);
    const toWorld = [PXM, 0, 0, PXM, -cx * CHUNK * PXM, -cy * CHUNK * PXM];
    ctx.setTransform(...toWorld);
    const x0 = cx * CHUNK, y0 = cy * CHUNK, x1 = x0 + CHUNK, y1 = y0 + CHUNK;
    const list = (this.index.get(this.key(cx, cy)) || []).concat(this.big);
    list.sort((a, b) => a.layer - b.layer);
    const labels = [], high = [];
    const sctx = this.shadowCtx;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, n, n);
    sctx.setTransform(...toWorld);
    sctx.fillStyle = '#000';
    let tb = performance.now();
    for (const f of list) {
      const pad = T.pad(f);
      if (f.bb[2] + pad < x0 || f.bb[0] - pad > x1 || f.bb[3] + pad < y0 || f.bb[1] - pad > y1) continue;
      if (f.type === 'label') { labels.push(f); continue; }
      if (f.hidden) continue;
      if (f.type === 'deco') {
        const r = T.clearR ? T.clearR(f) : -1;
        if (r >= 0 && !this.clearOfTrack(f, r)) continue;
        T.shadow(sctx, f);
        high.push(f);
        continue;
      }
      if (T.isLow(f) && f.bb[2] >= x0 && f.bb[0] <= x1 && f.bb[3] >= y0 && f.bb[1] <= y1) { const q = performance.now(); T.ground(ctx, f); if (this.steps) this.steps.push(['g:' + f.type + (f.kind || ''), performance.now() - q]); }
      if (T.isHigh(f)) { T.shadow(sctx, f); high.push(f); }
      if (performance.now() - tb > 2.5) { lap('collect'); yield; t0 = performance.now(); tb = t0; }
    }
    for (const sp of this.track.specials) {
      if (Math.abs(sp.x - (x0 + CHUNK / 2)) < CHUNK && Math.abs(sp.y - (y0 + CHUNK / 2)) < CHUNK) drawSpecial(ctx, sp);
    }
    lap('specials'); yield; t0 = performance.now();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const img = ctx.getImageData(0, 0, n, n);
    lap('getimg'); yield; t0 = performance.now();
    const BANDS = 12, bh = n / BANDS;
    for (let k = 0; k < BANDS; k++) {
      T.quant(img, k * bh * n * 4, (k + 1) * bh * n * 4);
      T.texturize(this, img.data, cx, cy, k * bh, (k + 1) * bh);
      lap('tex'); yield; t0 = performance.now();
    }
    const sh = this.shadowCtx.getImageData(0, 0, n, n).data;
    lap('shget'); yield; t0 = performance.now();
    const d = img.data;
    const [kr, kg, kb] = T.shadowTint || [0.62, 0.66, 0.8];
    for (let k = 0; k < 4; k++) {
      for (let i = 3 + (k * d.length) / 4, e = ((k + 1) * d.length) / 4; i < e; i += 4) {
        if (sh[i] > 110) { d[i - 3] = (d[i - 3] * kr) | 0; d[i - 2] = (d[i - 2] * kg) | 0; d[i - 1] = (d[i - 1] * kb + 4) | 0; }
      }
      lap('shadow'); yield; t0 = performance.now();
    }
    // Capa alta: primero lo que se escribe en los datos (edificios, grúas, muelles), luego los sprites.
    const P = new DataPainter(d, n, x0, y0);
    P.world = this.world; P.track = this.track; P.R = this;
    high.sort((a, b) => T.order(a) - T.order(b) || ((a.y ?? a.bb[1]) - (b.y ?? b.bb[1])));
    tb = performance.now();
    const sprites = [];
    for (const f of high) {
      const s = T.sprite(f);
      if (s) { sprites.push([s, f]); continue; }
      { const q = performance.now(); T.paint(P, f); if (this.steps) this.steps.push(['p:' + (f.style || f.d || f.type), performance.now() - q]); }
      if (performance.now() - tb > 2.5) { lap('paint'); yield; t0 = performance.now(); tb = t0; }
    }
    for (let k = 0; k < 4; k++) { ctx.putImageData(img, 0, 0, 0, (k * n) / 4, n, n / 4); if (k < 3) { lap('put'); yield; t0 = performance.now(); } }
    lap('put'); yield; t0 = performance.now();
    tb = performance.now();
    for (const [s, f] of sprites) {
      const cv = typeof s === 'function' ? s() : s;
      ctx.drawImage(cv, Math.round((f.x - x0) * PXM - cv.width / 2), Math.round((f.y - y0) * PXM - cv.height / 2));
      if (performance.now() - tb > 2.5) { lap('sprites'); yield; t0 = performance.now(); tb = t0; }
    }
    lap('sprites'); yield; t0 = performance.now();
    const img2 = ctx.getImageData(0, 0, n, n);
    lap('getimg2'); yield; t0 = performance.now();
    for (let k = 0; k < 8; k++) { this.overlay(img2, cx, cy, (k * CHUNK) / 8, ((k + 1) * CHUNK) / 8); lap('overlay'); yield; t0 = performance.now(); }
    for (let k = 0; k < 4; k++) { ctx.putImageData(img2, 0, 0, 0, (k * n) / 4, n, n / 4); if (k < 3) { lap('put2'); yield; t0 = performance.now(); } }
    ctx.setTransform(...toWorld);
    for (const f of labels) drawLabel(ctx, f, T.pal.label || '#ffffff');
    this.drawStartLine(ctx, x0, y0);
    if (this.drawShortcutMarks) this.drawShortcutMarks(ctx, x0, y0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    slot.tex.refresh();
    slot.img.setPosition(x0, y0).setVisible(true);
    slot.used = this.tick;
    this.active.set(this.key(cx, cy), slot);
    this.baking = null;
    lap();
    this.bakeMs.push(work);
    if (this.bakeMs.length > 60) this.bakeMs.shift();
  }
}

function drawLabel(ctx, f, color) {
  ctx.save();
  ctx.translate(f.x, f.y);
  const a = Math.round(f.angle / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(f.angle - a) > 0.05) { ctx.restore(); return; }
  ctx.rotate(a);
  const w = f.text.length * 6 * U;
  const x = Math.round((-w / 2) * PXM) / PXM, y = Math.round(-3.5 * U * PXM) / PXM;
  ctxText(ctx, x + U, y + U, f.text, '#2a2238', U);
  ctxText(ctx, x, y, f.text, color, U);
  ctx.restore();
}

// Ruido fijo en coordenadas de mundo (tramas sin costuras entre trozos).
export const NOISE = (() => { let s = 0x9e3779b9; const a = new Float32Array(65536); for (let i = 0; i < a.length; i++) { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; a[i] = s / 4294967296; } return a; })();
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const hash2 = (a, b) => { let h = Math.floor(a * 7919 + b * 104729) | 0; h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
