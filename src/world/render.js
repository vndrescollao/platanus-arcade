// Dibujo del mapa en trozos (chunks) en pixel art: se dibuja en canvas a PXM píxeles por metro,
// se cuantiza a la paleta del mapa (bordes nítidos, sin antialias) y se aplican tramas de píxel.
// Solo se mantienen en memoria los trozos cercanos a las cámaras.
import { PXM, CHUNK } from '../config.js';
import { S } from './surface.js';
import { drawShape } from './track.js';
import { makeQuantizer, ctxText } from '../gfx/pixel.js';
import { rng } from '../util.js';

export const MC = {
  shadow: '#121a0c',
  ground: '#24401a', grass: '#2f5a1f', grassHi: '#3f7228', park: '#336322', campus: '#356a24',
  forest: '#1d4417', forestHi: '#2a5a1f',
  tree0: '#1d4a1a', tree1: '#2f7d2a', tree2: '#5cb847',
  water: '#16466e', water1: '#1f5a8a', wave: '#5aa8d6',
  sand: '#7a6a38', sand1: '#948248',
  pave: '#56584e', pave1: '#63665a', plaza: '#6a6a5a', sidewalk: '#686a5c', curb: '#8c8f7c',
  road: '#33362f', road1: '#3a3d35', edge: '#d8dcc0', center: '#ff6ec7', dash: '#c8ccb0',
  bridge: '#43474a', bridgeEdge: '#8a9282',
  dirt: '#7a5a2e', dirt1: '#8d6a38',
  raildeck: '#4a3e38', rail: '#c8ccb0',
  roofA: '#9a4a36', roofB: '#4a6a78', roofC: '#7a6a90', roofD: '#a07a42', roofE: '#b85a44', roofF: '#5a7048',
  bEdge: '#1a1d14', win: '#ffe08a',
  lime: '#e1ff00', pink: '#ff6ec7', cyan: '#5ef0ff', violet: '#c9a2ff', white: '#f7ffd8', gold: '#ffe08a',
  orange: '#d9821f', stone: '#9aa08a', stoneD: '#6c725e', label: '#b8c48d', black: '#0b0f03',
};
const ROOFS = [MC.roofA, MC.roofB, MC.roofC, MC.roofD, MC.roofE, MC.roofF];
const ROOF_HI = { [MC.roofA]: '#c46a4e', [MC.roofB]: '#6c90a0', [MC.roofC]: '#a08cb8', [MC.roofD]: '#c8a060', [MC.roofE]: '#e07a5c', [MC.roofF]: '#7c9462' };
const ROOF_LO = { [MC.roofA]: '#6a3024', [MC.roofB]: '#304a56', [MC.roofC]: '#544868', [MC.roofD]: '#70542a', [MC.roofE]: '#843c2c', [MC.roofF]: '#3e5030' };
const quant = makeQuantizer([...new Set([...Object.values(MC), ...Object.values(ROOF_HI), ...Object.values(ROOF_LO)])]);
const U = 1 / PXM; // un píxel en metros

export function drawFeatureVis(ctx, f) {
  const t = f.type;
  switch (t) {
    case 'ground': case 'grass': case 'park': case 'campus': case 'forest': case 'sand': case 'pave': case 'plaza': case 'sidewalk':
      drawShape(ctx, f, MC[t]);
      if (t === 'sidewalk' && f.kind === 'rect') {
        ctx.strokeStyle = MC.curb; ctx.lineWidth = U;
        ctx.strokeRect(f.x0 + U / 2, f.y0 + U / 2, f.x1 - f.x0 - U, f.y1 - f.y0 - U);
      }
      if (t === 'plaza' && f.kind === 'rect') {
        ctx.fillStyle = MC.pave1;
        for (let x = Math.ceil(f.x0 / 4) * 4; x < f.x1; x += 4) for (let y = Math.ceil(f.y0 / 4) * 4; y < f.y1; y += 4) ctx.fillRect(x, y, U, U);
      }
      if (t === 'pave' && f.kind === 'line') {
        drawShape(ctx, { ...f, width: Math.max(1, f.width - 2 * U) }, MC.pave1);
      }
      break;
    case 'contour':
      ctx.strokeStyle = MC.forestHi; ctx.lineWidth = U;
      ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
      break;
    case 'water':
      drawShape(ctx, f, MC.water);
      break;
    case 'road': case 'bridge': {
      const w = f.width;
      if (t === 'bridge') drawShape(ctx, { ...f, width: w + 1 }, MC.bridgeEdge);
      drawShape(ctx, f, MC[t]);
      if (f.kind !== 'line') break;
      if (f.name !== 'ROTONDA') {
        strokeOffset(ctx, f.pts, w / 2 - 0.5, MC.edge, U);
        strokeOffset(ctx, f.pts, -(w / 2 - 0.5), MC.edge, U);
      }
      ctx.save();
      ctx.strokeStyle = f.avenue ? MC.center : MC.dash;
      ctx.lineWidth = U;
      ctx.setLineDash(f.avenue ? [] : [2.5, 3]);
      ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.restore();
      break;
    }
    case 'raildeck':
      drawShape(ctx, f, MC.raildeck);
      strokeOffset(ctx, f.pts, 0.8, MC.rail, U);
      strokeOffset(ctx, f.pts, -0.8, MC.rail, U);
      break;
    case 'dirt':
      drawShape(ctx, f, MC.dirt);
      drawShape(ctx, { ...f, width: f.width * 0.35 }, MC.dirt1);
      break;
    case 'building': {
      const h = f.h || 4;
      const off = Math.min(3, Math.round(h * 0.3 * PXM) / PXM);
      ctx.fillStyle = MC.shadow;
      if (f.kind === 'rect') ctx.fillRect(f.x0 + off, f.y0 + off, f.x1 - f.x0, f.y1 - f.y0);
      const roof = f.roof && MC[f.roof] ? MC[f.roof] : ROOFS[Math.abs(Math.floor((f.x0 || 0) * 7 + (f.y0 || 0) * 13)) % ROOFS.length];
      drawShape(ctx, f, roof);
      if (f.kind === 'rect') {
        ctx.strokeStyle = MC.bEdge; ctx.lineWidth = U;
        ctx.strokeRect(f.x0 + U / 2, f.y0 + U / 2, f.x1 - f.x0 - U, f.y1 - f.y0 - U);
        // Bordes con luz arriba-izquierda, parapeto y detalles de azotea.
        const w = f.x1 - f.x0, hh = f.y1 - f.y0;
        if (!f.cathedral && !f.station && w > 6 && hh > 6) {
          const hi = ROOF_HI[roof] || MC.curb, lo = ROOF_LO[roof] || MC.bEdge;
          ctx.fillStyle = hi; ctx.fillRect(f.x0 + U, f.y0 + U, w - 2 * U, U); ctx.fillRect(f.x0 + U, f.y0 + U, U, hh - 2 * U);
          ctx.fillStyle = lo; ctx.fillRect(f.x0 + U, f.y1 - 2 * U, w - 2 * U, U); ctx.fillRect(f.x1 - 2 * U, f.y0 + U, U, hh - 2 * U);
          ctx.strokeStyle = lo; ctx.lineWidth = U;
          ctx.strokeRect(f.x0 + 1.2, f.y0 + 1.2, w - 2.4, hh - 2.4);
          let seed = Math.abs(Math.floor(f.x0 * 31 + f.y0 * 17)) % 997;
          const rnd = () => { seed = (seed * 167 + 13) % 997; return seed / 997; };
          const n = 1 + Math.floor(rnd() * 3);
          for (let i = 0; i < n; i++) {
            const bw = 1.5 + Math.round(rnd() * 3), bh = 1.5 + Math.round(rnd() * 2);
            const bx = f.x0 + 2.5 + rnd() * Math.max(0, w - 5 - bw), by = f.y0 + 2.5 + rnd() * Math.max(0, hh - 5 - bh);
            ctx.fillStyle = MC.shadow; ctx.fillRect(Math.round(bx * PXM) / PXM + 2 * U, Math.round(by * PXM) / PXM + 2 * U, bw, bh);
            ctx.fillStyle = i % 2 ? MC.stone : hi; ctx.fillRect(Math.round(bx * PXM) / PXM, Math.round(by * PXM) / PXM, bw, bh);
          }
        }
        if (f.cathedral) {
          ctx.fillStyle = MC.pink;
          const cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2;
          ctx.fillRect(cx - 18, cy - U, 36, 2 * U); ctx.fillRect(cx - U, cy - 30, 2 * U, 60);
        }
        if (f.station) {
          ctx.fillStyle = MC.cyan;
          for (let x = f.x0 + 6; x < f.x1 - 4; x += 8) ctx.fillRect(x, f.y0 + 3, U, f.y1 - f.y0 - 6);
        }
      } else if (f.stadium) {
        ctx.strokeStyle = MC.lime; ctx.lineWidth = U;
        ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
        const [x0, y0, x1, y1] = f.bb;
        ctx.fillStyle = MC.tree1; ctx.fillRect((x0 + x1) / 2 - 50, (y0 + y1) / 2 - 30, 100, 60);
        ctx.strokeStyle = MC.white; ctx.strokeRect((x0 + x1) / 2 - 50, (y0 + y1) / 2 - 30, 100, 60);
      }
      break;
    }
    case 'tree': {
      const r = Math.round((f.canopy || 3) * PXM) / PXM;
      ctx.fillStyle = MC.shadow; ctx.beginPath(); ctx.arc(f.x + 0.7, f.y + 0.7, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = MC.tree0; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = MC.tree1; ctx.beginPath(); ctx.arc(f.x - r * 0.15, f.y - r * 0.15, r * 0.75, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = MC.tree2; ctx.beginPath(); ctx.arc(f.x - r * 0.35, f.y - r * 0.35, r * 0.32, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'rail':
      drawShape(ctx, f, MC.rail, 2 * U);
      break;
    case 'fountain':
      ctx.fillStyle = MC.stone; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = MC.water1; ctx.beginPath(); ctx.arc(f.x, f.y, f.r - 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = MC.cyan; ctx.beginPath(); ctx.arc(f.x, f.y, 1.2, 0, Math.PI * 2); ctx.fill();
      break;
    case 'tower':
      if (f.campanil) {
        ctx.fillStyle = MC.shadow; ctx.fillRect(f.x - 3, f.y - 3, 10, 10);
        ctx.fillStyle = MC.white; ctx.fillRect(f.x - 5, f.y - 5, 10, 10);
        ctx.strokeStyle = MC.pink; ctx.lineWidth = 2 * U; ctx.strokeRect(f.x - 5, f.y - 5, 10, 10);
        ctx.fillStyle = MC.pink; ctx.fillRect(f.x - U, f.y - 3, 2 * U, 3); ctx.fillRect(f.x, f.y - U, 2.5, 2 * U);
      } else if (f.arch) {
        ctx.fillStyle = MC.lime;
        ctx.fillRect(f.x - f.r, f.y - 1, 2, 4); ctx.fillRect(f.x + f.r - 2, f.y - 1, 2, 4); ctx.fillRect(f.x - f.r, f.y - 2, f.r * 2, 2);
      } else if (f.mirador) {
        ctx.fillStyle = MC.shadow; ctx.beginPath(); ctx.arc(f.x + 1.5, f.y + 1.5, f.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = MC.violet; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = MC.pink; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.45, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = MC.stoneD; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      break;
    default:
      break;
  }
}

function strokeOffset(ctx, pts, off, style, lw) {
  ctx.strokeStyle = style; ctx.lineWidth = lw;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const x = pts[i][0] - (dy / l) * off, y = pts[i][1] + (dx / l) * off;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
}

// Texto de calle en fuente pixel (después de cuantizar, para que quede nítido).
function drawLabel(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  const a = Math.round(f.angle / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(f.angle - a) > 0.05) { ctx.restore(); return; } // solo calles alineadas
  ctx.rotate(a);
  const w = f.text.length * 6 * U;
  ctxText(ctx, Math.round((-w / 2) * PXM) / PXM, Math.round(-3.5 * U * PXM) / PXM, f.text, MC.label, U);
  ctx.restore();
}

export function drawSpecial(ctx, sp) {
  ctx.save();
  ctx.translate(sp.x, sp.y); ctx.rotate(sp.a);
  if (sp.type === 'boost') {
    ctx.fillStyle = MC.water1; ctx.fillRect(-sp.l / 2, -sp.w / 2, sp.l, sp.w);
    ctx.fillStyle = MC.cyan;
    for (let k = -1; k <= 1; k++) {
      for (let j = 0; j < 8; j++) {
        const t = j / 7;
        const x = k * 1.6 - 0.8 + (1 - Math.abs(t - 0.5) * 2) * 1.6;
        const y = -sp.w / 2 + 0.7 + t * (sp.w - 1.4);
        ctx.fillRect(x, y, 2 * U, 2 * U);
      }
    }
  } else {
    const c = sp.type === 'megaramp' ? MC.pink : MC.lime;
    ctx.fillStyle = MC.shadow; ctx.fillRect(-sp.l / 2 + 0.6, -sp.w / 2 + 0.6, sp.l, sp.w);
    ctx.fillStyle = MC.stoneD; ctx.fillRect(-sp.l / 2, -sp.w / 2, sp.l, sp.w);
    ctx.fillStyle = c; ctx.fillRect(sp.l / 2 - 1.2, -sp.w / 2, 1.2, sp.w);
    for (let y = -sp.w / 2; y < sp.w / 2; y += 2) { ctx.fillStyle = c; ctx.fillRect(-sp.l / 2 + 0.6, y, sp.l - 1.8, U * 2); }
  }
  ctx.restore();
}

// Gestor de trozos para Phaser.
export class ChunkRenderer {
  constructor(scene, world, track, layerDepth = 0) {
    this.scene = scene;
    this.world = world;
    this.track = track;
    this.depth = layerDepth;
    this.size = CHUNK * PXM;
    this.pool = [];
    this.active = new Map();
    this.maxActive = 42;
    this.tick = 0;
    this.bakeMs = [];
    this.index = new Map();
    this.big = [];
    for (const f of world.features) {
      const cx0 = Math.floor(f.bb[0] / CHUNK), cy0 = Math.floor(f.bb[1] / CHUNK);
      const cx1 = Math.floor(f.bb[2] / CHUNK), cy1 = Math.floor(f.bb[3] / CHUNK);
      if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > 400) { this.big.push(f); continue; }
      for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
        const k = cx + ',' + cy;
        if (!this.index.has(k)) this.index.set(k, []);
        this.index.get(k).push(f);
      }
    }
  }

  key(cx, cy) { return cx + ',' + cy; }

  inRegion(cx, cy) {
    const t = this.track;
    return (cx + 1) * CHUNK > t.rx && cx * CHUNK < t.rx + t.rw && (cy + 1) * CHUNK > t.ry && cy * CHUNK < t.ry + t.rh;
  }

  bake(cx, cy) {
    const t0 = performance.now();
    let slot = this.pool.pop();
    if (!slot) {
      ChunkRenderer.uid = (ChunkRenderer.uid || 0) + 1;
      const key = 'chunk' + ChunkRenderer.uid;
      const cv = document.createElement('canvas');
      cv.width = cv.height = this.size;
      cv.getContext('2d', { willReadFrequently: true });
      const tex = this.scene.textures.addCanvas(key, cv);
      const img = this.scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(this.depth);
      img.setScale(1 / PXM);
      slot = { tex, img, key };
    }
    const ctx = slot.tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = MC.ground;
    ctx.fillRect(0, 0, this.size, this.size);
    ctx.setTransform(PXM, 0, 0, PXM, -cx * CHUNK * PXM, -cy * CHUNK * PXM);
    const x0 = cx * CHUNK, y0 = cy * CHUNK, x1 = x0 + CHUNK, y1 = y0 + CHUNK;
    const list = (this.index.get(this.key(cx, cy)) || []).concat(this.big);
    list.sort((a, b) => a.layer - b.layer);
    const labels = [];
    for (const f of list) {
      if (f.bb[2] < x0 || f.bb[0] > x1 || f.bb[3] < y0 || f.bb[1] > y1) continue;
      if (f.type === 'label') { labels.push(f); continue; }
      drawFeatureVis(ctx, f);
    }
    for (const sp of this.track.specials) {
      if (Math.abs(sp.x - (x0 + CHUNK / 2)) < CHUNK && Math.abs(sp.y - (y0 + CHUNK / 2)) < CHUNK) drawSpecial(ctx, sp);
    }
    // Cuantización + tramas
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const img = ctx.getImageData(0, 0, this.size, this.size);
    quant(img);
    this.texturize(img, cx, cy);
    this.overlay(img, cx, cy);
    ctx.putImageData(img, 0, 0);
    ctx.setTransform(PXM, 0, 0, PXM, -cx * CHUNK * PXM, -cy * CHUNK * PXM);
    for (const f of labels) drawLabel(ctx, f);
    this.drawStartLine(ctx, x0, y0);
    slot.tex.refresh();
    slot.img.setPosition(x0, y0).setVisible(true);
    slot.used = this.tick;
    this.active.set(this.key(cx, cy), slot);
    this.bakeMs.push(performance.now() - t0);
    if (this.bakeMs.length > 60) this.bakeMs.shift();
  }

  // Texturas de píxel: pasto moteado, olas en el agua, granos de arena.
  texturize(img, cx, cy) {
    const d = img.data, n = this.size;
    const R = rng((cx * 73856093) ^ (cy * 19349663));
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const pairs = [
      [hex(MC.grass), hex(MC.grassHi), 0.05], [hex(MC.park), hex(MC.grassHi), 0.05], [hex(MC.ground), hex(MC.grass), 0.06],
      [hex(MC.forest), hex(MC.forestHi), 0.06], [hex(MC.sand), hex(MC.sand1), 0.08], [hex(MC.road), hex(MC.road1), 0.04],
      [hex(MC.dirt), hex(MC.dirt1), 0.1],
    ];
    const water = hex(MC.water), wave = hex(MC.wave);
    const ox = cx * n, oy = cy * n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (r === water[0] && g === water[1] && b === water[2]) {
          const wy = (oy + y) % 14, wx = (ox + x + Math.floor((oy + y) / 14) * 9) % 30;
          if (wy === 0 && wx < 5) { d[i] = wave[0]; d[i + 1] = wave[1]; d[i + 2] = wave[2]; }
          continue;
        }
        for (const [a, c, p] of pairs) {
          if (r === a[0] && g === a[1] && b === a[2]) { if (R() < p) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } break; }
        }
      }
    }
  }

  // Fuera del circuito: trama oscura. Borde: valla de píxeles lima/rosa.
  overlay(img, cx, cy) {
    const t = this.track;
    const d = img.data, n = this.size;
    const gx0 = cx * CHUNK - t.rx, gy0 = cy * CHUNK - t.ry;
    const sh = [7, 10, 3];
    for (let my = 0; my < CHUNK; my++) {
      for (let mx = 0; mx < CHUNK; mx++) {
        const gx = gx0 + mx, gy = gy0 + my;
        let mode = 0; // 0 nada, 1 oscurecer, 2 valla
        if (gx < 0 || gy < 0 || gx >= t.rw || gy >= t.rh) mode = 1;
        else {
          const gi = gy * t.rw + gx;
          if (!t.inCorr[gi]) mode = 1;
          else {
            const s = t.grid[gi];
            if (s !== S.OUT && s !== S.SOLID && s !== S.WATER) {
              const nb = (xx, yy) => (xx < 0 || yy < 0 || xx >= t.rw || yy >= t.rh) ? true : t.grid[yy * t.rw + xx] === S.OUT;
              if (nb(gx + 1, gy) || nb(gx - 1, gy) || nb(gx, gy + 1) || nb(gx, gy - 1)) mode = 2;
            }
          }
        }
        if (!mode) continue;
        for (let py = 0; py < PXM; py++) {
          for (let px = 0; px < PXM; px++) {
            const X = mx * PXM + px, Y = my * PXM + py;
            const i = (Y * n + X) * 4;
            if (mode === 1) {
              d[i] = (d[i] * 0.5 + sh[0]) | 0; d[i + 1] = (d[i + 1] * 0.5 + sh[1]) | 0; d[i + 2] = (d[i + 2] * 0.55 + sh[2]) | 0;
            } else {
              const band = Math.floor((gx + gy) / 2) % 2 === 0;
              const edge = px === 0 || py === 0 || px === PXM - 1 || py === PXM - 1;
              const c = edge ? [11, 15, 3] : band ? [225, 255, 0] : [255, 110, 199];
              d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
            }
          }
        }
      }
    }
  }

  drawStartLine(ctx, x0, y0) {
    const p = this.track.pointAt(0);
    if (Math.abs(p.x - (x0 + CHUNK / 2)) > CHUNK || Math.abs(p.y - (y0 + CHUNK / 2)) > CHUNK) return;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.a);
    const w = this.track.c.width;
    for (let i = 0; i < 2; i++) for (let j = 0; j < w; j++) {
      ctx.fillStyle = (i + j) % 2 ? MC.white : MC.black;
      ctx.fillRect(-1 + i, -w / 2 + j, 1, 1);
    }
    ctx.restore();
  }

  update(points, budget = 1) {
    this.tick++;
    const need = [];
    for (const p of points) {
      const r = p.r || 110;
      const cx0 = Math.floor((p.x - r) / CHUNK), cx1 = Math.floor((p.x + r) / CHUNK);
      const cy0 = Math.floor((p.y - r) / CHUNK), cy1 = Math.floor((p.y + r) / CHUNK);
      for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
        if (!this.inRegion(cx, cy)) continue;
        const k = this.key(cx, cy);
        const a = this.active.get(k);
        if (a) a.used = this.tick;
        else need.push([cx, cy, Math.hypot((cx + 0.5) * CHUNK - p.x, (cy + 0.5) * CHUNK - p.y)]);
      }
    }
    need.sort((a, b) => a[2] - b[2]);
    let baked = 0;
    for (const [cx, cy] of need) {
      if (baked >= budget) break;
      if (this.active.has(this.key(cx, cy))) continue;
      if (this.active.size >= this.maxActive) this.evict();
      this.bake(cx, cy);
      baked++;
    }
    return need.length - baked;
  }

  evict() {
    let oldK = null, old = Infinity;
    for (const [k, s] of this.active) if (s.used < old) { old = s.used; oldK = k; }
    if (oldK) {
      const s = this.active.get(oldK);
      s.img.setVisible(false);
      this.active.delete(oldK);
      this.pool.push(s);
    }
  }

  destroy() {
    for (const s of [...this.active.values(), ...this.pool]) { s.img.destroy(); this.scene.textures.remove(s.key); }
    this.active.clear(); this.pool = [];
  }
}

// Mapa completo a baja resolución (para menús y minimapa).
export function drawOverview(world, scale, x0 = 0, y0 = 0, w = 2700, h = 3300) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
  for (const f of world.features) {
    if (f.bb[2] < x0 || f.bb[0] > x0 + w || f.bb[3] < y0 || f.bb[1] > y0 + h) continue;
    if (f.type === 'label' || f.type === 'contour') continue;
    if (f.type === 'tree') { ctx.fillStyle = MC.tree0; ctx.fillRect(f.x - 2, f.y - 2, 4, 4); continue; }
    if (f.type === 'building') { drawShape(ctx, f, MC.roofB); continue; }
    if (f.type === 'road' || f.type === 'bridge') { drawShape(ctx, { ...f, width: Math.max(f.width, 1.2 / scale) }, MC.curb); continue; }
    drawFeatureVis(ctx, f);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const img = ctx.getImageData(0, 0, cv.width, cv.height);
  quant(img);
  ctx.putImageData(img, 0, 0);
  return cv;
}
