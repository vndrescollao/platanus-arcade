// Constructor de entidades de mapa compartido por los mundos nuevos (mismo formato que map.js).
// Tipos con colisión: ver TYPE_SURF en surface.js. Lo que no está ahí (deco, hill, label...) es sólo arte.
import { distToSeg } from '../util.js';

export function bboxOf(pts, pad = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}

export function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function ellipse(cx, cy, rx, ry, n, closed = false) {
  const pts = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
  if (closed) pts.push(pts[0]);
  return pts;
}

const ROADISH = new Set(['road', 'bridge', 'dirt', 'pave', 'sidewalk', 'stairs']);

export function makeBuilder() {
  const F = [];
  const roads = [];
  const B = {
    F, roads,
    rect(type, x0, y0, x1, y1, layer, extra = {}) { const f = { kind: 'rect', type, x0, y0, x1, y1, layer, bb: [x0, y0, x1, y1], ...extra }; F.push(f); return f; },
    poly(type, pts, layer, extra = {}) { const f = { kind: 'poly', type, pts, layer, bb: bboxOf(pts), ...extra }; F.push(f); return f; },
    line(type, pts, width, layer, extra = {}) {
      const f = { kind: 'line', type, pts, width, layer, bb: bboxOf(pts, width / 2 + 1), ...extra };
      F.push(f);
      if (ROADISH.has(type) || extra.road) for (let i = 0; i < pts.length - 1; i++) roads.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], width / 2]);
      return f;
    },
    circle(type, x, y, r, layer, extra = {}) { const f = { kind: 'circle', type, x, y, r, layer, bb: [x - r, y - r, x + r, y + r], ...extra }; F.push(f); return f; },
    deco(d, x, y, extra = {}) { const r = extra.r || 6; const f = { kind: 'deco', type: 'deco', d, x, y, layer: 8, bb: [x - r, y - r, x + r, y + r], ...extra }; F.push(f); return f; },
    label(text, x, y, angle, size = 5) { F.push({ kind: 'label', type: 'label', text, x, y, angle, size, layer: 9, bb: [x - 40, y - 40, x + 40, y + 40] }); },
    nearRoad(x, y, m) {
      for (const [ax, ay, bx, by, hw] of roads) {
        if (x < Math.min(ax, bx) - hw - m || x > Math.max(ax, bx) + hw + m) continue;
        if (y < Math.min(ay, by) - hw - m || y > Math.max(ay, by) + hw + m) continue;
        if (distToSeg(x, y, ax, ay, bx, by).d < hw + m) return true;
      }
      return false;
    },
    // ¿Un rectángulo toca alguna calle (con margen m)?
    rectNearRoad(x0, y0, x1, y1, m) {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
      for (const [ax, ay, bx, by, hw] of roads) {
        if (Math.max(ax, bx) + hw + m < x0 || Math.min(ax, bx) - hw - m > x1 || Math.max(ay, by) + hw + m < y0 || Math.min(ay, by) - hw - m > y1) continue;
        // distancia del segmento al rectángulo (muestreo a lo largo del segmento)
        const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 1.5));
        for (let i = 0; i <= n; i++) {
          const px = ax + ((bx - ax) * i) / n, py = ay + ((by - ay) * i) / n;
          const dx = Math.max(Math.abs(px - cx) - hx, 0), dy = Math.max(Math.abs(py - cy) - hy, 0);
          if (Math.hypot(dx, dy) < hw + m) return true;
        }
      }
      return false;
    },
  };
  return B;
}
