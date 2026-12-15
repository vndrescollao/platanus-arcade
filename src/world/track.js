// Construye la pista jugable de un circuito: línea central, progreso, atajos, corredor,
// rejilla de superficie para colisiones y elementos especiales (rampas, turbos, cajas).
import { S, TYPE_SURF } from './surface.js';
import { WORLD } from './map.js';
import { distToSeg } from '../util.js';

const MARGIN = 150;

// Suaviza sólo cerca de las esquinas (radio r) para que la línea central siga las calles.
function cornerPts(pts, r = 14) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = Math.min(r, L / 2.2) / L;
    out.push(a, [a[0] + (b[0] - a[0]) * d, a[1] + (b[1] - a[1]) * d], [b[0] - (b[0] - a[0]) * d, b[1] - (b[1] - a[1]) * d]);
  }
  return out;
}

function chaikin(pts, iters) {
  let p = pts;
  for (let k = 0; k < iters; k++) {
    const out = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = out;
  }
  return p;
}

function resample(pts, step, closed) {
  const src = closed ? [...pts, pts[0]] : pts;
  const out = [[src[0][0], src[0][1]]];
  let carry = 0;
  for (let i = 0; i < src.length - 1; i++) {
    const [ax, ay] = src[i], [bx, by] = src[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    let d = step - carry;
    while (d <= len) {
      const t = d / len;
      out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
      d += step;
    }
    carry = len - (d - step);
  }
  if (closed) {
    const l = out[out.length - 1];
    if (Math.hypot(l[0] - out[0][0], l[1] - out[0][1]) < step * 0.5) out.pop();
  }
  return out;
}

export class Track {
  constructor(circuit, world) {
    this.c = circuit;
    this.world = world;
    // Línea central suavizada (para progreso e IA). Rotamos para que la meta sea el índice 0.
    const smooth = chaikin(cornerPts(circuit.route), 3);
    let pts = resample(smooth, 2, true);
    let best = 0, bd = Infinity;
    const [sx, sy] = circuit.route[0];
    pts.forEach(([x, y], i) => { const d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = i; } });
    pts = [...pts.slice(best), ...pts.slice(0, best)];
    this.pts = pts;
    this.n = pts.length;
    this.cum = new Float32Array(this.n + 1);
    for (let i = 1; i <= this.n; i++) {
      const a = pts[i - 1], b = pts[i % this.n];
      this.cum[i] = this.cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    this.length = this.cum[this.n];
    this.dirs = pts.map((p, i) => {
      const q = pts[(i + 1) % this.n];
      return Math.atan2(q[1] - p[1], q[0] - p[0]);
    });
    // Curvatura aproximada a 30 m (para que la IA frene antes de curvas).
    this.curv = pts.map((p, i) => {
      const a = this.dirs[i], b = this.dirs[(i + 12) % this.n];
      let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      return d;
    });

    // Atajos: polilínea con progreso inicial y final sobre la ruta principal.
    this.shortcuts = circuit.shortcuts.map((sc) => {
      const p = resample(sc.pts, 2, false);
      const s0 = this.nearest(sc.pts[0][0], sc.pts[0][1]).s;
      const s1 = this.nearest(sc.pts[sc.pts.length - 1][0], sc.pts[sc.pts.length - 1][1]).s;
      const cum = [0];
      for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      return { ...sc, p, cum, len: cum[cum.length - 1], s0, s1 };
    });

    // Región jugable
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of [...circuit.route, ...circuit.shortcuts.flatMap((s) => s.pts)]) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    this.rx = Math.max(0, Math.floor(x0 - MARGIN));
    this.ry = Math.max(0, Math.floor(y0 - MARGIN));
    this.rw = Math.min(world.w || WORLD.w, Math.ceil(x1 + MARGIN)) - this.rx;
    this.rh = Math.min(world.h || WORLD.h, Math.ceil(y1 + MARGIN)) - this.ry;

    // Elementos especiales
    this.specials = [];
    const snap = (x, y) => { const n = this.nearest(x, y); return n.d < 12 ? n : null; };
    for (const [x, y, a] of circuit.boosts) {
      const n = snap(x, y);
      const ang = n ? this.dirs[n.i] : (a * Math.PI) / 180;
      this.specials.push({ type: 'boost', x: n ? n.x : x, y: n ? n.y : y, a: ang, w: 6, l: 5 });
    }
    for (const r of circuit.ramps) {
      this.specials.push({ type: r.mega ? 'megaramp' : 'ramp', x: r.x, y: r.y, a: (r.a * Math.PI) / 180, w: r.w, l: r.l, lift: r.lift || 0 });
    }
    this.itemRows = circuit.items.map(([x, y]) => {
      const n = this.nearest(x, y);
      const a = this.dirs[n.i];
      const boxes = [];
      for (let k = -1.5; k <= 1.5; k++) boxes.push({ x: n.x + Math.cos(a + Math.PI / 2) * k * 3.6, y: n.y + Math.sin(a + Math.PI / 2) * k * 3.6 });
      return { s: n.s, boxes };
    });

    this.buildSurface();
  }

  // Punto más cercano de la línea central (búsqueda global).
  nearest(x, y) {
    let best = { d: Infinity };
    for (let i = 0; i < this.n; i++) {
      const a = this.pts[i], b = this.pts[(i + 1) % this.n];
      const r = distToSeg(x, y, a[0], a[1], b[0], b[1]);
      if (r.d < best.d) best = { d: r.d, i, x: r.x, y: r.y, s: this.cum[i] + r.t * (this.cum[i + 1] - this.cum[i]) };
    }
    return best;
  }

  // Búsqueda local alrededor de un índice conocido.
  nearestLocal(x, y, i0, back = 15, fwd = 40) {
    let best = { d: Infinity };
    for (let k = -back; k <= fwd; k++) {
      const i = (((i0 + k) % this.n) + this.n) % this.n;
      const a = this.pts[i], b = this.pts[(i + 1) % this.n];
      const r = distToSeg(x, y, a[0], a[1], b[0], b[1]);
      if (r.d < best.d) best = { d: r.d, i, x: r.x, y: r.y, s: this.cum[i] + r.t * (this.cum[i + 1] - this.cum[i]) };
    }
    return best;
  }

  pointAt(s) {
    s = ((s % this.length) + this.length) % this.length;
    let lo = 0, hi = this.n;
    while (lo < hi - 1) { const m = (lo + hi) >> 1; if (this.cum[m] <= s) lo = m; else hi = m; }
    const a = this.pts[lo], b = this.pts[(lo + 1) % this.n];
    const seg = this.cum[lo + 1] - this.cum[lo] || 1;
    const t = (s - this.cum[lo]) / seg;
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, a: this.dirs[lo], i: lo };
  }

  // ---------- Rejilla de superficie (1 m) ----------
  buildSurface() {
    const { rx, ry, rw, rh } = this;
    const cv = document.createElement('canvas');
    cv.width = rw; cv.height = rh;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.translate(-rx, -ry);
    const fill = (code) => `rgb(${code * 20},0,0)`;
    for (const f of this.world.features) {
      if (f.bb[2] < rx || f.bb[0] > rx + rw || f.bb[3] < ry || f.bb[1] > ry + rh) continue;
      const code = TYPE_SURF[f.type];
      if (code === undefined) continue;
      if (f.type === 'tree') { ctx.fillStyle = fill(code); ctx.beginPath(); ctx.arc(f.x, f.y, 1.1, 0, Math.PI * 2); ctx.fill(); continue; }
      drawShape(ctx, f, fill(code), f.type === 'rail' ? 1.4 : undefined);
    }
    for (const sp of this.specials) {
      ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(sp.a);
      ctx.fillStyle = fill(TYPE_SURF[sp.type]);
      ctx.fillRect(-sp.l / 2, -sp.w / 2, sp.l, sp.w);
      ctx.restore();
    }
    const img = ctx.getImageData(0, 0, rw, rh).data;
    const grid = new Uint8Array(rw * rh);
    // Los bordes antialias mezclan códigos (p. ej. calle+edificio = "agua"): se toman del vecino exacto.
    const exact = (i) => { const r = img[i * 4]; return r % 20 === 0 ? r / 20 : -1; };
    for (let i = 0; i < rw * rh; i++) {
      let c = exact(i);
      if (c < 0) {
        const x = i % rw;
        const nb = [x > 0 ? i - 1 : -1, i - rw, x < rw - 1 ? i + 1 : -1, i + rw];
        for (const j of nb) { if (j >= 0 && j < rw * rh) { const e = exact(j); if (e >= 0) { c = e; break; } } }
        if (c < 0) c = Math.round(img[i * 4] / 20);
      }
      grid[i] = Math.min(12, c);
    }

    // Corredor: lo que queda fuera de la ruta y sus atajos se cierra con vallas.
    const cc = document.createElement('canvas');
    cc.width = rw; cc.height = rh;
    const c2 = cc.getContext('2d', { willReadFrequently: true });
    c2.translate(-rx, -ry);
    c2.strokeStyle = '#fff'; c2.lineCap = 'round'; c2.lineJoin = 'round';
    const half = (this.c.corridor || this.c.width + 14) / 2;
    c2.lineWidth = half * 2;
    c2.beginPath();
    this.c.route.forEach(([x, y], i) => (i ? c2.lineTo(x, y) : c2.moveTo(x, y)));
    c2.closePath(); c2.stroke();
    for (const sc of this.c.shortcuts) {
      c2.lineWidth = sc.width + 6;
      c2.beginPath();
      sc.pts.forEach(([x, y], i) => (i ? c2.lineTo(x, y) : c2.moveTo(x, y)));
      c2.stroke();
    }
    c2.fillStyle = '#fff';
    for (const poly of this.c.open || []) { c2.beginPath(); poly.forEach(([x, y], i) => (i ? c2.lineTo(x, y) : c2.moveTo(x, y))); c2.closePath(); c2.fill(); }
    const cm = c2.getImageData(0, 0, rw, rh).data;
    this.inCorr = new Uint8Array(rw * rh);
    for (let i = 0; i < rw * rh; i++) {
      const inside = cm[i * 4 + 3] > 100;
      this.inCorr[i] = inside ? 1 : 0;
      if (!inside && grid[i] !== S.SOLID && grid[i] !== S.WATER) grid[i] = S.OUT;
    }
    this.grid = grid;
  }

  surf(x, y) {
    const gx = Math.floor(x) - this.rx, gy = Math.floor(y) - this.ry;
    if (gx < 0 || gy < 0 || gx >= this.rw || gy >= this.rh) return S.OUT;
    return this.grid[gy * this.rw + gx];
  }

  solidAt(x, y) {
    const s = this.surf(x, y);
    return s === S.SOLID || s === S.OUT;
  }
}

// Dibuja la forma geométrica de una entidad del mapa.
export function drawShape(ctx, f, style, lw) {
  ctx.fillStyle = style; ctx.strokeStyle = style;
  if (f.kind === 'rect') ctx.fillRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
  else if (f.kind === 'circle') { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
  else if (f.kind === 'poly') {
    ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
  } else if (f.kind === 'line') {
    ctx.lineWidth = lw || f.width; ctx.lineCap = f.type === 'rail' ? 'butt' : 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  }
}
