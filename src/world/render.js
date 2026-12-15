// Dibujo del mapa en trozos (chunks) en pixel art.
// 1) El suelo (pasto, agua, calles, plazas) se dibuja en vectores a PXM píxeles por metro y se cuantiza
//    a la paleta del mapa (bordes nítidos, sin antialias), con tramas de píxel.
// 2) Las sombras (edificios, árboles, torres) oscurecen el suelo con una máscara: el sol viene del noroeste.
// 3) Techos, árboles, autos, faroles e hitos de Concepción se pintan píxel a píxel encima.
// Solo se mantienen en memoria los trozos cercanos a las cámaras.
import { PXM, CHUNK } from '../config.js';
import { S } from './surface.js';
import { drawShape } from './track.js';
import { makeQuantizer, ctxText } from '../gfx/pixel.js';
import { rng, distToSeg } from '../util.js';
import { RIVER } from './map.js';
import { SP, treeSprite, carSprite, lampSprite, reedSprite, lilySprite, boatSprite, flowerbed } from '../gfx/mapsprites.js';

export const MC = {
  // Paleta cálida y luminosa (tarde de verano en Concepción): verdes vivos, veredas de baldosa crema,
  // asfalto gris azulado claro, agua turquesa.
  shadow: '#2a3a3a',
  ground: '#4f8c34', grass: '#58983a', grassHi: '#6eb246', grassLo: '#47802f', park: '#5ea23c', parkHi: '#7cc04c', campus: '#5a9c3a',
  forest: '#2c5a28', forestHi: '#3c7032',
  tree0: '#2a5a22', tree1: '#3e7e2e', tree2: '#5ea43a',
  water: '#2f86a0', water1: '#48a8bc', waterD: '#266f8a', wave: '#b4ecf0',
  sand: '#e2cc94', sand1: '#d2b880', sandWet: '#b89e70',
  pave: '#c4b496', pave1: '#b2a284', plaza: '#e6d4aa', plaza1: '#d4c094', sidewalk: '#ccbc9c', sidewalk1: '#bcab8a', curb: '#ece4cc',
  maicillo: '#dec08a', maicillo1: '#ccac76',
  road: '#4c505a', road1: '#565a64', road2: '#444852', edge: '#f2efe2', center: '#ffd040', dash: '#ece9dc',
  bridge: '#727884', bridge1: '#666c78', bridgeEdge: '#c4c6c4',
  dirt: '#a8804c', dirt1: '#bc9258',
  raildeck: '#5e5248', rail: '#bcbcb4', ballast: '#857c6c', sleeper: '#5a4632',
  lime: '#e1ff00', pink: '#ff6ec7', cyan: '#5ef0ff', violet: '#c9a2ff', white: '#f7ffd8', gold: '#ffe08a',
  orange: '#f0962a', stone: '#b4b8a2', stoneD: '#868c76', label: '#fff8e0', black: '#0b0f03',
  mow: '#64aa44', mow1: '#579a3a', track: '#c8603e', seatA: '#2f6cc0', seatB: '#f2c838',
};
const CANOPY_COLS = [SP.pi0, SP.pi1, SP.pi2, SP.pi3, SP.eu0, SP.eu1, SP.eu2, SP.eu3, SP.pl1, SP.pl2];
const quant = makeQuantizer([...new Set([...Object.values(MC), ...CANOPY_COLS])]);

// Dosel continuo del bosque: textura repetible hecha con copas de pinos y eucaliptos superpuestas.
let canopyPat = null;
function canopyPattern(ctx) {
  if (canopyPat) return canopyPat;
  const N = 300;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d');
  c.fillStyle = MC.forest; c.fillRect(0, 0, N, N);
  const r = rng(4242);
  for (let k = 0; k < 260; k++) {
    const v = r();
    const sp = treeSprite(v < 0.5 ? 'pine' : v < 0.93 ? 'euca' : 'platano', 2.6 + r() * 2.6, PXM, Math.floor(r() * 3));
    const x = Math.floor(r() * N), y = Math.floor(r() * N);
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      c.globalAlpha = 0.45; c.fillStyle = '#000';
      c.beginPath(); c.ellipse(x + dx + sp.width * 0.18, y + dy + sp.height * 0.16, sp.width / 2, sp.height / 2, 0, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
      c.drawImage(sp, x + dx - sp.width / 2, y + dy - sp.height / 2);
    }
  }
  canopyPat = ctx.createPattern(cv, 'repeat');
  return canopyPat;
}
const U = 1 / PXM; // un píxel en metros
const SUN = [0.34, 0.27]; // largo de sombra por metro de altura (hacia el sureste)

// Tonos de techos: [base, luz, sombra, borde]
// Techos más luminosos y variados (Concepción tiene fachadas de colores).
const FLAT = [
  ['#c4beb0', '#dcd8cc', '#a29e90', '#5e5a50'], ['#d8c6a4', '#ecdcbc', '#b4a282', '#6a5c44'],
  ['#a8c4c8', '#c6dcde', '#86a2a6', '#4a5e62'], ['#e0cc9c', '#f2e2b8', '#bca878', '#6e5e3c'],
  ['#ece6d6', '#fbf8ee', '#c8c0ac', '#6e685a'], ['#e4b4a0', '#f4cebe', '#c0907c', '#6e4c40'],
  ['#b8d4b4', '#d2e6cc', '#94b090', '#526650'], ['#f0d890', '#fbeab0', '#ccb46c', '#6e5e34'],
];
const TILE = [
  ['#c85a3c', '#e2784e', '#963e2a', '#56241a'], ['#d46a42', '#ec8a5a', '#a04a2e', '#5c2c1c'],
  ['#b84e3a', '#d46a4e', '#8a3628', '#4c1e16'], ['#dc7a4e', '#f09a66', '#a85a36', '#603620'],
];
const ZINC = [
  ['#6aa8a4', '#8cc6c0', '#4e8682', '#2e4c4a'], ['#b0703e', '#cc8c54', '#88542c', '#4a2e1a'],
  ['#b4bab8', '#d0d6d2', '#8e9492', '#505654'], ['#c04a3c', '#dc6a54', '#94362c', '#561c16'],
];
const UDEC = ['#f0e6cc', '#fff8e4', '#ccbea0', '#7a6e56'];

// ---------- Suelo (vectores, antes de cuantizar) ----------
export function drawFeatureVis(ctx, f) {
  if (f.look) f = { ...f, type: f.look }; // decorado sin superficie que se pinta como otro tipo (calles de villa)
  const t = f.type;
  switch (t) {
    case 'forest': {
      const pat = canopyPattern(ctx);
      pat.setTransform(new DOMMatrix().scale(1 / PXM));
      drawShape(ctx, f, pat);
      break;
    }
    case 'ground': case 'grass': case 'campus': case 'sand': case 'sidewalk':
      drawShape(ctx, f, MC[t]);
      if (t === 'sidewalk' && f.kind === 'rect') {
        ctx.fillStyle = MC.sidewalk1;
        for (let x = Math.ceil(f.x0 / 2) * 2; x < f.x1; x += 2) ctx.fillRect(x, f.y0, U, f.y1 - f.y0);
        for (let y = Math.ceil(f.y0 / 2) * 2; y < f.y1; y += 2) ctx.fillRect(f.x0, y, f.x1 - f.x0, U);
        ctx.strokeStyle = MC.curb; ctx.lineWidth = 2 * U;
        ctx.strokeRect(f.x0 + U, f.y0 + U, f.x1 - f.x0 - 2 * U, f.y1 - f.y0 - 2 * U);
      }
      break;
    case 'sandbar':
      drawShape(ctx, f, MC.sand);
      break;
    case 'lawn':
      drawShape(ctx, f, MC.park);
      ctx.strokeStyle = MC.curb; ctx.lineWidth = 2 * U;
      ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
      break;
    case 'park':
      drawShape(ctx, f, MC.park);
      if (f.foro && f.kind === 'rect') {
        ctx.fillStyle = MC.mow1;
        for (let x = f.x0; x < f.x1; x += 10) ctx.fillRect(x, f.y0, 5, f.y1 - f.y0);
      }
      break;
    case 'plaza':
      drawShape(ctx, f, MC.plaza);
      if (f.kind === 'rect') {
        ctx.fillStyle = MC.plaza1;
        if (f.mainPlaza) {
          // Baldosas en diagonal, como los senderos de la plaza.
          const cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2;
          ctx.save(); ctx.beginPath(); ctx.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0); ctx.clip();
          for (let k = -80; k <= 80; k += 3) {
            ctx.fillRect(cx + k - 60, cy - 60, U, 120);
            ctx.fillRect(cx - 60, cy + k - 60, 120, U);
          }
          ctx.strokeStyle = MC.curb; ctx.lineWidth = 3 * U;
          ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else {
          for (let x = Math.ceil(f.x0 / 3) * 3; x < f.x1; x += 3) ctx.fillRect(x, f.y0, U, f.y1 - f.y0);
          for (let y = Math.ceil(f.y0 / 3) * 3; y < f.y1; y += 3) ctx.fillRect(f.x0, y, f.x1 - f.x0, U);
        }
        ctx.strokeStyle = MC.curb; ctx.lineWidth = 2 * U;
        ctx.strokeRect(f.x0 + U, f.y0 + U, f.x1 - f.x0 - 2 * U, f.y1 - f.y0 - 2 * U);
      } else if (f.kind === 'circle') {
        ctx.strokeStyle = MC.plaza1; ctx.lineWidth = U;
        for (let r = 3; r < f.r; r += 3) { ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.stroke(); }
        ctx.strokeStyle = MC.curb; ctx.lineWidth = 2 * U;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r - U, 0, Math.PI * 2); ctx.stroke();
      }
      break;
    case 'walk': case 'pave': {
      // Senderos de parque en maicillo; galería y andén en baldosa.
      if (f.bike) { drawShape(ctx, f, MC.track); if (f.kind === 'line') drawShape(ctx, { ...f, width: U * 2 }, MC.maicillo); break; }
      const urban = f.gallery || f.name === 'ANDÉN';
      drawShape(ctx, f, urban ? MC.pave : MC.maicillo);
      if (f.kind === 'line') drawShape(ctx, { ...f, width: Math.max(U * 2, f.width - 4 * U) }, urban ? MC.pave1 : MC.maicillo1);
      if (f.kind === 'line' && urban) drawShape(ctx, { ...f, width: Math.max(U * 2, f.width - 8 * U) }, MC.pave);
      break;
    }
    case 'water': case 'lagoon':
      if (f.kind === 'rect') {
        // El río va plano aquí; la profundidad (bajíos, canal) se pinta con trama en texturize().
        drawShape(ctx, f, MC.waterD);
      } else {
        drawShape(ctx, f, MC.water1);
        const [x0, y0, x1, y1] = f.bb, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const sc = (k) => ({ ...f, pts: f.pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]) });
        drawShape(ctx, sc(0.9), MC.water);
        drawShape(ctx, { ...f, pts: f.pts.map(([x, y], i) => { const k = 0.52 + 0.06 * Math.sin(i * 0.45); return [cx + (x - cx) * k + 6, cy + (y - cy) * k - 3]; }) }, MC.waterD);
      }
      break;
    case 'road': case 'bridge': {
      const w = f.width;
      if (t === 'bridge') drawShape(ctx, { ...f, width: w + 1 }, MC.bridgeEdge);
      drawShape(ctx, f, MC[t]);
      if (f.kind !== 'line') break;
      if (t === 'bridge') {
        // veredas del puente
        drawShape(ctx, { ...f, width: w - 3.2 }, MC.bridge1);
        drawShape(ctx, { ...f, width: w - 3.6 }, MC.road);
      }
      if (f.name !== 'ROTONDA') {
        strokeOffset(ctx, f.pts, w / 2 - (t === 'bridge' ? 2.2 : 0.6), MC.edge, U);
        strokeOffset(ctx, f.pts, -(w / 2 - (t === 'bridge' ? 2.2 : 0.6)), MC.edge, U);
      }
      ctx.save();
      ctx.lineWidth = U;
      if (f.avenue || t === 'bridge') {
        // doble línea amarilla
        ctx.strokeStyle = MC.center; ctx.setLineDash([]);
        strokeOffset(ctx, f.pts, 2.5 * U, MC.center, U);
        strokeOffset(ctx, f.pts, -2.5 * U, MC.center, U);
        ctx.setLineDash([3, 4]);
        strokeOffset(ctx, f.pts, w / 4, MC.dash, U);
        strokeOffset(ctx, f.pts, -w / 4, MC.dash, U);
      } else {
        ctx.strokeStyle = MC.dash; ctx.setLineDash([2.5, 3.5]);
        ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'raildeck':
      drawShape(ctx, f, MC.raildeck);
      break;
    case 'railway':
      drawShape(ctx, f, MC.ballast);
      break;
    case 'pier': case 'boardwalk':
      drawShape(ctx, f, MC.dirt1);
      break;
    case 'dirt':
      drawShape(ctx, f, MC.dirt);
      drawShape(ctx, { ...f, width: f.width * 0.35 }, MC.dirt1);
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

// ---------- Sombras (máscara) ----------
function shadowOf(ctx, f) {
  if (f.type === 'building' || f.type === 'bldg') {
    const h = f.h || 4;
    const ox = Math.min(10, h * SUN[0]), oy = Math.min(8, h * SUN[1]);
    if (f.kind === 'rect') {
      ctx.beginPath();
      ctx.moveTo(f.x1, f.y0); ctx.lineTo(f.x1 + ox, f.y0 + oy); ctx.lineTo(f.x1 + ox, f.y1 + oy);
      ctx.lineTo(f.x0 + ox, f.y1 + oy); ctx.lineTo(f.x0, f.y1); ctx.lineTo(f.x0, f.y0); ctx.closePath(); ctx.fill();
      if (f.cathedral) { // torre del campanario
        const cy = (f.y0 + f.y1) / 2, tx = f.x1 - 14;
        ctx.beginPath(); ctx.moveTo(tx - 6, cy - 6); ctx.lineTo(tx + 6, cy - 6); ctx.lineTo(tx + 6 + 14, cy - 6 + 11); ctx.lineTo(tx + 6 + 14, cy + 6 + 11); ctx.lineTo(tx - 6 + 14, cy + 6 + 11); ctx.lineTo(tx - 6, cy + 6); ctx.closePath(); ctx.fill();
      }
      if (f.station) { const cx = (f.x0 + f.x1) / 2; ctx.fillRect(cx - 4 + 6, f.y0 - 2 + 4, 8, 10); }
    } else {
      ctx.save(); ctx.translate(ox, oy); drawShape(ctx, f, '#000'); ctx.restore();
    }
  } else if (f.type === 'tree' || (f.type === 'deco' && f.d === 'stree')) {
    const r = f.canopy || 3;
    ctx.beginPath(); ctx.ellipse(f.x + r * 0.45, f.y + r * 0.38, r * 0.95, r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
  } else if (f.type === 'tower') {
    if (f.campanil) { ctx.beginPath(); ctx.moveTo(f.x + 5, f.y - 5); ctx.lineTo(f.x + 5 + 14, f.y - 5 + 11); ctx.lineTo(f.x + 5 + 14, f.y + 5 + 11); ctx.lineTo(f.x - 5 + 14, f.y + 5 + 11); ctx.lineTo(f.x - 5, f.y + 5); ctx.closePath(); ctx.fill(); }
    else if (f.mirador) { ctx.beginPath(); ctx.arc(f.x + 3, f.y + 2.5, f.r + 0.5, 0, Math.PI * 2); ctx.fill(); }
    else if (f.pillar) { ctx.fillRect(f.x - 2 + 1, f.y - 3 + 1, 5, 7); }
  } else if (f.type === 'fountain' || f.type === 'basin') {
    ctx.beginPath(); ctx.arc(f.x + 0.8, f.y + 0.8, f.r, 0, Math.PI * 2); ctx.fill();
  } else if (f.type === 'deco' && f.d === 'arch') {
    ctx.fillRect(f.x - 13 + 4, f.y - 5 + 3, 26, 10);
  } else if (f.type === 'rail') {
    drawShape(ctx, { ...f, pts: f.pts.map(([x, y]) => [x + 0.4, y + 0.4]) }, '#000', 1.2);
  }
}

// ---------- Capa alta: píxeles enteros sobre el lienzo del trozo ----------
class PixelPainter {
  constructor(ctx, ox, oy) { this.c = ctx; this.ox = ox; this.oy = oy; }
  X(v) { return Math.round((v - this.ox) * PXM); }
  Y(v) { return Math.round((v - this.oy) * PXM); }
  rect(x0, y0, x1, y1, col) { const a = this.X(x0), b = this.Y(y0); this.c.fillStyle = col; this.c.fillRect(a, b, this.X(x1) - a, this.Y(y1) - b); }
  px(x, y, w, h, col) { this.c.fillStyle = col; this.c.fillRect(x, y, w, h); }
  // elipse rellena en píxeles, fn(nx, ny) => color | null, con coordenadas normalizadas
  ellipse(cx, cy, rx, ry, fn) {
    const X0 = this.X(cx - rx), X1 = this.X(cx + rx), Y0 = this.Y(cy - ry), Y1 = this.Y(cy + ry);
    const pcx = (cx - this.ox) * PXM, pcy = (cy - this.oy) * PXM, prx = rx * PXM, pry = ry * PXM;
    // Tramos horizontales del mismo color en un solo fillRect (las elipses grandes, como el estadio, son miles de píxeles).
    const c = this.c, xa = Math.max(X0, -2), xb = Math.min(X1, CHUNK * PXM + 2);
    for (let y = Math.max(Y0, -2); y <= Math.min(Y1, CHUNK * PXM + 2); y++) {
      const ny = (y + 0.5 - pcy) / pry;
      let run = null, rx0 = 0;
      for (let x = xa; x <= xb + 1; x++) {
        let col = null;
        if (x <= xb) {
          const nx = (x + 0.5 - pcx) / prx, d = nx * nx + ny * ny;
          if (d <= 1) col = fn(nx, ny, Math.sqrt(d), x, y) || null;
        }
        if (col !== run) {
          if (run) { c.fillStyle = run; c.fillRect(rx0, y, x - rx0, 1); }
          run = col; rx0 = x;
        }
      }
    }
  }
  img(cv, x, y) { this.c.drawImage(cv, Math.round((x - this.ox) * PXM - cv.width / 2), Math.round((y - this.oy) * PXM - cv.height / 2)); }
}

const hash = (a, b) => { let h = Math.floor(a * 7919 + b * 104729) | 0; h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

function drawBuilding(P, f) {
  if (f.kind !== 'rect') { if (f.stadium) drawStadium(P, f); return; }
  if (f.cathedral) return drawCathedral(P, f);
  if (f.station) return drawStation(P, f);
  const X0 = P.X(f.x0), Y0 = P.Y(f.y0), X1 = P.X(f.x1), Y1 = P.Y(f.y1);
  const w = X1 - X0, h = Y1 - Y0;
  if (w < 2 || h < 2) return;
  const style = f.style || 'flat';
  const tone = f.tone || 0;
  const T = style === 'udec' ? UDEC : style === 'tile' ? TILE[tone % 4] : style === 'zinc' ? ZINC[tone % 4] : FLAT[(tone + Math.floor(hash(f.y0, f.x0) * 8)) % 8];
  const [base, hi, lo, edge] = T;
  const c = P.c;
  const fill = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); };
  let seed = hash(f.x0, f.y0);
  const rnd = () => { seed = (seed * 9301 + 0.49297) % 1; return seed; };
  if (style === 'tile' || style === 'zinc') {
    // Techo a dos aguas: cumbrera en el eje largo. Mitad norte/oeste con luz, la otra en sombra.
    const horiz = w >= h;
    fill(X0, Y0, w, h, edge);
    if (horiz) {
      const mid = Y0 + Math.floor(h / 2);
      fill(X0 + 1, Y0 + 1, w - 2, mid - Y0 - 1, hi);
      fill(X0 + 1, mid, w - 2, Y1 - mid - 1, lo);
      if (style === 'tile') {
        for (let y = Y0 + 3; y < Y1 - 1; y += 3) if (Math.abs(y - mid) > 1) fill(X0 + 1, y, w - 2, 1, y < mid ? base : edge);
        for (let x = X0 + 2 + (tone % 3); x < X1 - 1; x += 4) for (let y = Y0 + 1; y < Y1 - 1; y += 3) if (((x + y) >> 1) % 2 === 0) fill(x, y, 1, 1, y < mid ? base : edge);
      } else {
        for (let x = X0 + 2; x < X1 - 1; x += 2) { fill(x, Y0 + 1, 1, mid - Y0 - 1, base); fill(x, mid, 1, Y1 - mid - 1, edge); }
      }
      fill(X0 + 1, mid - 1, w - 2, 1, style === 'tile' ? '#d88a64' : hi);
    } else {
      const mid = X0 + Math.floor(w / 2);
      fill(X0 + 1, Y0 + 1, mid - X0 - 1, h - 2, hi);
      fill(mid, Y0 + 1, X1 - mid - 1, h - 2, lo);
      if (style === 'tile') {
        for (let x = X0 + 3; x < X1 - 1; x += 3) if (Math.abs(x - mid) > 1) fill(x, Y0 + 1, 1, h - 2, x < mid ? base : edge);
        for (let y = Y0 + 2 + (tone % 3); y < Y1 - 1; y += 4) for (let x = X0 + 1; x < X1 - 1; x += 3) if (((x + y) >> 1) % 2 === 0) fill(x, y, 1, 1, x < mid ? base : edge);
      } else {
        for (let y = Y0 + 2; y < Y1 - 1; y += 2) { fill(X0 + 1, y, mid - X0 - 1, 1, base); fill(mid, y, X1 - mid - 1, 1, edge); }
      }
      fill(mid - 1, Y0 + 1, 1, h - 2, style === 'tile' ? '#d88a64' : hi);
    }
    if (f.house && w > 20 && h > 20) { // chimenea
      const cx = X0 + 4 + Math.floor(rnd() * (w - 10)), cy = Y0 + 4 + Math.floor(rnd() * (h - 10));
      fill(cx + 1, cy + 1, 4, 4, edge); fill(cx, cy, 4, 4, '#8a7a6a'); fill(cx + 1, cy + 1, 2, 2, '#2a2420');
    }
    return;
  }
  // Techo plano con parapeto (hormigón, jardín o pabellón UdeC)
  fill(X0, Y0, w, h, edge);
  fill(X0 + 1, Y0 + 1, w - 2, h - 2, style === 'garden' ? '#4a7a34' : base);
  fill(X0 + 1, Y0 + 1, w - 2, 1, hi); fill(X0 + 1, Y0 + 1, 1, h - 2, hi);
  fill(X0 + 1, Y1 - 2, w - 2, 1, lo); fill(X1 - 2, Y0 + 1, 1, h - 2, lo);
  fill(X0 + 3, Y0 + 3, w - 6, 1, lo); fill(X0 + 3, Y0 + 3, 1, h - 6, lo); // sombra interior del parapeto
  if (style === 'garden') {
    for (let i = 0; i < (w * h) / 40; i++) {
      const x = X0 + 4 + Math.floor(rnd() * (w - 8)), y = Y0 + 4 + Math.floor(rnd() * (h - 8));
      fill(x, y, 3, 3, '#2f6424'); fill(x, y, 2, 2, '#5a9a3a'); if (rnd() < 0.25) fill(x + 1, y, 1, 1, SP.fPink);
    }
    return;
  }
  if (style === 'udec') {
    // pabellón universitario: cornisa terracota y lucarnas en fila
    fill(X0, Y0, w, 1, '#a85a3e'); fill(X0, Y1 - 1, w, 1, '#7a3a28'); fill(X0, Y0, 1, h, '#a85a3e'); fill(X1 - 1, Y0, 1, h, '#7a3a28');
    if (w > 150 && h > 110) return drawUdecCourt(fill, rnd, X0, Y0, X1, Y1, T);
    const horiz = w >= h;
    if (horiz) for (let x = X0 + 8; x < X1 - 10; x += 12) { fill(x, Y0 + Math.floor(h / 2) - 3, 6, 6, '#7c96a4'); fill(x, Y0 + Math.floor(h / 2) - 3, 6, 1, '#c8dce4'); }
    else for (let y = Y0 + 8; y < Y1 - 10; y += 12) { fill(X0 + Math.floor(w / 2) - 3, y, 6, 6, '#7c96a4'); fill(X0 + Math.floor(w / 2) - 3, y, 6, 1, '#c8dce4'); }
    return;
  }
  if (style === 'shop') return drawShopFront(fill, rnd, X0, Y0, X1, Y1, T, f);
  // losa con juntas de dilatación y manchas de humedad
  for (let x = X0 + 9; x < X1 - 4; x += 9) fill(x, Y0 + 4, 1, h - 8, lo);
  for (let y = Y0 + 9; y < Y1 - 4; y += 9) fill(X0 + 4, y, w - 8, 1, lo);
  for (let i = 0; i < (w * h) / 26; i++) fill(X0 + 3 + Math.floor(rnd() * (w - 6)), Y0 + 3 + Math.floor(rnd() * (h - 6)), 1, 1, rnd() < 0.6 ? lo : hi);
  // detalles: estanque de agua, sala de máquinas, aires acondicionados, paneles solares, terraza
  if (w > 14 && h > 14) {
    const n = 2 + Math.floor(rnd() * 3) + Math.floor((w * h) / 9000);
    const box = (bx, by, bw, bh, top, sh = 2) => { fill(bx + sh, by + sh, bw, bh, '#2e2c28'); fill(bx, by, bw, bh, lo); fill(bx + 1, by + 1, bw - 2, bh - 2, top); fill(bx + 1, by + 1, bw - 2, 1, hi); };
    for (let i = 0; i < n; i++) {
      const bw = 7 + Math.floor(rnd() * 12), bh = 7 + Math.floor(rnd() * 9);
      const bx = X0 + 5 + Math.floor(rnd() * Math.max(1, w - bw - 10)), by = Y0 + 5 + Math.floor(rnd() * Math.max(1, h - bh - 10));
      const k = rnd();
      if (k < 0.22) { // estanque de agua sobre patas
        const r = 3 + Math.floor(rnd() * 2);
        for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) fill(bx + r + x + 2, by + r + y + 3, 1, 1, '#2a2a26');
        for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) {
          const d = (x + y) / (r * 2);
          fill(bx + r + x, by + r + y, 1, 1, x * x + y * y > (r - 1) * (r - 1) ? '#6a6a62' : d < -0.2 ? '#eeece2' : '#c4c2b8');
        }
      } else if (k < 0.45) { // caja de escalera con puerta
        box(bx, by, bw, bh, base, 3);
        fill(bx + 2, by + bh - 3, 3, 2, '#4a6a7a');
      } else if (k < 0.62) { // aires acondicionados
        for (let j = 0; j < 2 + Math.floor(rnd() * 3); j++) { fill(bx + j * 5 + 1, by + 1, 4, 4, '#3a3a36'); fill(bx + j * 5, by, 4, 4, '#d8d8d0'); fill(bx + j * 5 + 1, by + 1, 2, 2, '#7a7a74'); }
      } else if (k < 0.78 && bw > 10) { // paneles solares
        for (let j = 0; j < Math.floor(bw / 5); j++) { fill(bx + j * 5 + 1, by + 1, 4, bh, '#1a2030'); fill(bx + j * 5, by, 4, bh, '#2c4a7a'); for (let y = by + 2; y < by + bh; y += 3) fill(bx + j * 5, y, 4, 1, '#4a6aa0'); fill(bx + j * 5, by, 4, 1, '#8aaad8'); }
      } else if (k < 0.9) { // tragaluz
        box(bx, by, Math.min(bw, 10), 5, '#7c96a4', 1); fill(bx + 1, by + 1, Math.min(bw, 10) - 2, 1, '#c8dce4');
      } else { // terraza con quitasoles
        fill(bx, by, bw, bh, '#8a6a48');
        for (let y = by; y < by + bh; y += 2) fill(bx, y, bw, 1, '#9c7a54');
        const cols = [SP.fPink, '#3aa8a0', SP.fYel];
        for (let j = 0; j < 2; j++) { const ux = bx + 2 + j * 7, uy = by + 2; if (ux + 4 > bx + bw) break; fill(ux + 1, uy + 1, 5, 5, '#2e2c28'); fill(ux, uy, 5, 5, cols[(j + i) % 3]); fill(ux, uy, 2, 2, '#fff4e0'); }
      }
    }
    // antenas
    if (rnd() < 0.5) { const ax = X0 + 4 + Math.floor(rnd() * (w - 8)), ay = Y0 + 4 + Math.floor(rnd() * (h - 8)); fill(ax, ay, 1, 6, '#2a2a26'); fill(ax - 2, ay + 1, 5, 1, '#2a2a26'); fill(ax + 1, ay + 4, 4, 1, '#1a1a18'); }
  }
}

// Catedral de la Santísima Concepción: nave en cruz con techo de zinc gris azulado y torre frente a la plaza.
function drawCathedral(P, f) {
  const c = P.c;
  P.rect(f.x0, f.y0, f.x1, f.y1, MC.plaza);
  for (let x = f.x0; x < f.x1; x += 3) P.rect(x, f.y0, x + U, f.y1, MC.plaza1);
  const cy = (f.y0 + f.y1) / 2;
  // edificios de la misma manzana, al norte y al sur del templo
  const lw = (f.x1 - f.x0) / 3;
  for (let i = 0; i < 3; i++) for (const [ya, yb] of [[f.y0, f.y0 + 18], [f.y1 - 18, f.y1]]) {
    drawBuilding(P, { kind: 'rect', x0: f.x0 + i * lw + 1, y0: ya + 1, x1: f.x0 + (i + 1) * lw - 1, y1: yb - 1, style: i === 1 ? 'tile' : 'flat', tone: i + (ya > cy ? 2 : 0) });
  }
  const nave = [f.x0 + 6, cy - 10, f.x1 - 18, cy + 10];
  const tx = f.x0 + (f.x1 - f.x0) * 0.36;
  const trans = [tx - 8, cy - 24, tx + 8, cy + 24];
  const roof = (x0, y0, x1, y1, horiz) => {
    P.rect(x0, y0, x1, y1, '#3a4250');
    if (horiz) {
      const m = (y0 + y1) / 2;
      P.rect(x0 + U, y0 + U, x1 - U, m, '#8a98a8'); P.rect(x0 + U, m, x1 - U, y1 - U, '#5a6878');
      for (let x = x0 + 1; x < x1 - 0.5; x += 1) { P.rect(x, y0 + U, x + U, m, '#7a8898'); P.rect(x, m, x + U, y1 - U, '#4e5c6c'); }
      P.rect(x0, m - U, x1, m + U, '#c4ccd4');
    } else {
      const m = (x0 + x1) / 2;
      P.rect(x0 + U, y0 + U, m, y1 - U, '#8a98a8'); P.rect(m, y0 + U, x1 - U, y1 - U, '#5a6878');
      for (let y = y0 + 1; y < y1 - 0.5; y += 1) { P.rect(x0 + U, y, m, y + U, '#7a8898'); P.rect(m, y, x1 - U, y + U, '#4e5c6c'); }
      P.rect(m - U, y0, m + U, y1, '#c4ccd4');
    }
  };
  roof(...nave, true);
  roof(...trans, false);
  // cimborrio en el crucero
  P.ellipse(tx, cy, 6, 6, (nx, ny, d) => (d > 0.82 ? '#3a4250' : nx + ny < -0.2 ? '#d8dce0' : '#a8b0b8'));
  P.rect(tx - U, cy - 3, tx + U, cy + 3, MC.gold); P.rect(tx - 2, cy - U, tx + 2, cy + U, MC.gold);
  // torre del campanario (frente a la plaza, al oriente)
  const tw = f.x1 - 14;
  P.rect(tw - 7, cy - 7, tw + 7, cy + 7, '#6a6250');
  P.rect(tw - 6, cy - 6, tw + 6, cy + 6, '#e8e0cc');
  // techo piramidal: cuatro caras con distinta luz
  const X = P.X(tw), Y = P.Y(cy), R = 6 * PXM - 2;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const col = Math.abs(x) > Math.abs(y) ? (x < 0 ? '#f4eee0' : '#b8b09c') : (y < 0 ? '#fffaf0' : '#a8a08c');
    c.fillStyle = col; c.fillRect(X + x, Y + y, 1, 1);
  }
  c.fillStyle = MC.gold; c.fillRect(X - 1, Y - 6, 2, 12); c.fillRect(X - 4, Y - 2, 8, 2);
  // escalinata del atrio
  for (let k = 0; k < 4; k++) P.rect(f.x1 - 6 + k, cy - 12, f.x1 - 5 + k, cy + 12, k % 2 ? '#c8c0a8' : '#e8e0cc');
}

// Ex Estación de Ferrocarriles (hoy Gobierno Regional, con el mural de la historia de Concepción).
function drawStation(P, f) {
  P.rect(f.x0, f.y0, f.x1, f.y1, '#5a5444');
  P.rect(f.x0 + U, f.y0 + U, f.x1 - U, f.y1 - U, '#e6dcc4');
  P.rect(f.x0 + U, f.y0 + U, f.x1 - U, f.y0 + 2 * U, '#fbf4e2');
  for (let x = f.x0 + 5; x < f.x1 - 4; x += 7) { P.rect(x, f.y0 + 8, x + 3, f.y1 - 8, '#bcb296'); P.rect(x, f.y0 + 8, x + 3, f.y0 + 8 + U, '#fbf4e2'); }
  const cx = (f.x0 + f.x1) / 2;
  P.rect(cx - 6, f.y0 - 2, cx + 6, f.y0 + 10, '#5a5444');
  P.rect(cx - 5, f.y0 - 1, cx + 5, f.y0 + 9, '#f0e8d4');
  P.ellipse(cx, f.y0 + 4, 2.5, 2.5, (nx, ny, d) => (d > 0.7 ? '#3a3428' : '#fffaf0'));
  // mural de colores sobre el acceso
  const cols = ['#d8503a', '#e8b030', '#3a7ab8', '#4a9a5a', '#c85a9a'];
  for (let i = 0; i < 20; i++) P.rect(f.x0 + 8 + i * 4, f.y1 - 4, f.x0 + 12 + i * 4, f.y1 - 2, cols[i % cols.length]);
}

// Estadio Ester Roa: tribunas azules y amarillas, techo blanco en la tribuna poniente, pista atlética y cancha.
function drawStadium(P, f) {
  const [x0, y0, x1, y1] = f.bb;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  P.ellipse(cx, cy, rx, ry, (nx, ny, d, X, Y) => {
    if (d > 0.95) return '#5a5a52';
    if (d > 0.62) {
      const ang = Math.atan2(ny, nx);
      if (Math.abs(ang) > 2.1 && d > 0.66) return (X + Y) % 7 === 0 ? '#c8c8c0' : nx < -0.5 && ny < 0 ? '#ffffff' : '#e8e8e0'; // techo
      if (d > 0.93) return '#8a8a82';
      return Math.floor(d * 60) % 2 ? (Math.abs(ny) > 0.7 ? MC.seatB : MC.seatA) : '#1e3a6a';
    }
    if (d > 0.6) return '#e8e6dc';
    if (d > 0.48) return Math.floor(d * 90) % 3 === 0 ? '#e8d8c8' : MC.track;
    // cancha con franjas de corte
    const fx = nx * rx, fy = ny * ry;
    const inField = Math.abs(fx) < rx * 0.42 && Math.abs(fy) < ry * 0.4;
    if (inField && (Math.abs(Math.abs(fx) - rx * 0.42) < 0.3 || Math.abs(Math.abs(fy) - ry * 0.4) < 0.3 || Math.abs(fx) < 0.18)) return '#f4f4ec';
    if (inField && Math.abs(Math.hypot(fx, fy) - 7) < 0.25) return '#f4f4ec';
    return Math.floor((fx + 100) / 5) % 2 ? MC.mow : MC.mow1;
  });
}

function drawTower(P, f) {
  const c = P.c;
  if (f.campanil) {
    // Campanil UdeC: torre blanca de hormigón de 42 m, con reloj y remate escalonado.
    P.rect(f.x - 5, f.y - 5, f.x + 5, f.y + 5, '#8a8678');
    P.rect(f.x - 5 + U, f.y - 5 + U, f.x + 5 - U, f.y + 5 - U, '#f4f0e4');
    P.rect(f.x - 3.5, f.y - 3.5, f.x + 3.5, f.y + 3.5, '#d8d2c2');
    P.rect(f.x - 2, f.y - 2, f.x + 2, f.y + 2, '#fffcf2');
    P.rect(f.x - 0.5, f.y - 0.5, f.x + 0.5, f.y + 0.5, '#a85a3e');
    P.rect(f.x - 5 + U, f.y - 5 + U, f.x + 5 - U, f.y - 5 + 2 * U, '#ffffff');
  } else if (f.arch) {
    // monumento al centro de la rotonda
    P.ellipse(f.x, f.y, 3.2, 3.2, (nx, ny, d) => (d > 0.8 ? '#6a6a5e' : nx + ny < 0 ? '#d4ccb4' : '#b4ac94'));
    P.ellipse(f.x, f.y, 1.2, 1.2, () => MC.gold);
  } else if (f.mirador) {
    // Mirador Alemán: torre de piedra redonda con almenas y bandera.
    P.ellipse(f.x, f.y, f.r, f.r, (nx, ny, d, X, Y) => {
      if (d > 0.82) return (Math.floor(Math.atan2(ny, nx) * 5) % 2) ? '#c8bea8' : '#7a7262';
      if (d > 0.7) return '#5a5446';
      return ((X >> 1) + (Y >> 1)) % 2 ? '#9a6a44' : '#8a5c3a';
    });
    P.rect(f.x - U, f.y - 2.5, f.x + U, f.y, '#3a3a34');
    P.rect(f.x + U, f.y - 2.5, f.x + 1.5, f.y - 1.6, '#e8524a');
  } else if (f.pillar) {
    // pilas del Puente Viejo
    P.ellipse(f.x + 0.5, f.y, 3.2, 4.4, (nx, ny, d) => (d > 0.75 ? MC.wave : null));
    P.rect(f.x - 2, f.y - 3, f.x + 2, f.y + 3, '#5a5c58');
    P.rect(f.x - 2 + U, f.y - 3 + U, f.x + 2 - U, f.y + 3 - U, '#a4a69c');
    P.rect(f.x - 2 + U, f.y - 3 + U, f.x - 2 + 2 * U, f.y + 3 - U, '#c8cac0');
  } else {
    P.ellipse(f.x, f.y, f.r, f.r, () => MC.stoneD);
  }
}

function drawFountain(P, f) {
  // Pila de la plaza (Fuente de Ceres): taza de piedra octogonal, agua y la estatua dorada al centro.
  P.ellipse(f.x, f.y, f.r, f.r, (nx, ny, d, X, Y) => {
    if (d > 0.86) return nx + ny < 0 ? '#e0dccc' : '#a8a492';
    if (d > 0.78) return '#6a685c';
    if (d < 0.3) return null;
    return (X * 3 + Y * 5) % 11 === 0 ? MC.wave : d > 0.6 ? MC.water1 : '#4a8a98';
  });
  if (f.ceres) {
    P.ellipse(f.x, f.y, 2, 2, (nx, ny, d) => (d > 0.7 ? '#8a8676' : '#c8c4b4'));
    P.rect(f.x - 0.5, f.y - 1, f.x + 0.5, f.y + 0.7, '#c89a3a');
    P.rect(f.x - 0.34, f.y - 1, f.x + 0.17, f.y - 0.5, MC.gold);
  } else {
    P.ellipse(f.x, f.y, 1.4, 1.4, (nx, ny, d) => (d > 0.6 ? '#c8ecf0' : '#ffffff'));
  }
}

function drawRaildeck(P, f) {
  // Puente Ferroviario (1889): vía sobre durmientes y arriostramiento de acero en cruz, visto desde arriba.
  const [a, b] = f.pts;
  const x = a[0], ya = Math.min(a[1], b[1]), yb = Math.max(a[1], b[1]);
  const hw = f.width / 2;
  for (let y = ya; y < yb; y += 0.67) P.rect(x - 1.5, y, x + 1.5, y + U * 2, MC.sleeper);
  P.rect(x - 0.9, ya, x - 0.9 + U, yb, MC.rail); P.rect(x + 0.9 - U, ya, x + 0.9, yb, MC.rail);
  const steel = '#8c9a9c', steelD = '#4a5658';
  P.rect(x - hw, ya, x - hw + 2 * U, yb, steel); P.rect(x + hw - 2 * U, ya, x + hw, yb, steelD);
  const c = P.c;
  for (let y = ya; y < yb; y += 12) {
    // cruces de San Andrés
    const X0 = P.X(x - hw), X1 = P.X(x + hw), Y0 = P.Y(y), Y1 = P.Y(y + 12);
    const n = Y1 - Y0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      c.fillStyle = steel; c.fillRect(Math.round(X0 + (X1 - X0) * t), Y0 + i, 1, 1);
      c.fillStyle = steelD; c.fillRect(Math.round(X1 - 1 - (X1 - X0 - 1) * t), Y0 + i, 1, 1);
    }
    P.rect(x - hw, y, x + hw, y + U * 2, steel);
  }
}

function drawRailway(P, f) {
  const [a, b] = f.pts;
  const y = a[1], xa = Math.min(a[0], b[0]), xb = Math.max(a[0], b[0]);
  for (let x = xa; x < xb; x += 0.67) P.rect(x, y - 1.3, x + U * 2, y + 1.3, MC.sleeper);
  P.rect(xa, y - 0.8, xb, y - 0.8 + U, MC.rail); P.rect(xa, y + 0.8 - U, xb, y + 0.8, MC.rail);
}

function drawPier(P, f) {
  P.rect(f.x0, f.y0, f.x1, f.y1, '#5a3e26');
  for (let y = f.y0; y < f.y1; y += 0.67) P.rect(f.x0 + U, y, f.x1 - U, y + U * 3, (Math.floor(y * 3) % 2) ? '#a8804e' : '#9a7444');
  for (const yy of [f.y0, f.y1 - 0.5]) { P.rect(f.x0 - 0.5, yy, f.x0, yy + 0.5, '#3a2818'); P.rect(f.x1, yy, f.x1 + 0.5, yy + 0.5, '#3a2818'); }
}

// Muelle manejable: tablones de madera perpendiculares al paso, con pilotes en los bordes.
function drawBoardwalk(P, f) {
  const horiz = f.x1 - f.x0 > f.y1 - f.y0;
  P.rect(f.x0, f.y0, f.x1, f.y1, '#5a3e26');
  if (horiz) {
    for (let x = f.x0; x < f.x1; x += 0.67) P.rect(x, f.y0 + U, x + U * 3, f.y1 - U, (Math.floor(x * 3) % 2) ? '#c8965a' : '#b4844c');
    for (let x = f.x0; x < f.x1; x += 6) { P.rect(x, f.y0 - 0.5, x + 0.5, f.y0, '#3a2818'); P.rect(x, f.y1, x + 0.5, f.y1 + 0.5, '#3a2818'); }
    P.rect(f.x0, f.y0, f.x1, f.y0 + U, '#e8c088');
  } else {
    for (let y = f.y0; y < f.y1; y += 0.67) P.rect(f.x0 + U, y, f.x1 - U, y + U * 3, (Math.floor(y * 3) % 2) ? '#c8965a' : '#b4844c');
    for (let y = f.y0; y < f.y1; y += 6) { P.rect(f.x0 - 0.5, y, f.x0, y + 0.5, '#3a2818'); P.rect(f.x1, y, f.x1 + 0.5, y + 0.5, '#3a2818'); }
    P.rect(f.x0, f.y0, f.x0 + U, f.y1, '#e8c088');
  }
}

// Cancha de fútbol (pasto cortado a franjas) o de básquetbol (cemento), con líneas blancas.
function drawField(P, f) {
  const x0 = f.x - f.w / 2, y0 = f.y - f.h / 2, x1 = f.x + f.w / 2, y1 = f.y + f.h / 2;
  const foot = f.d === 'field';
  if (foot) for (let x = x0; x < x1; x += 4) P.rect(x, y0, Math.min(x1, x + 4), y1, Math.floor((x - x0) / 4) % 2 ? MC.mow : MC.mow1);
  else { P.rect(x0, y0, x1, y1, '#d0603e'); P.rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, '#3f7fbf'); }
  const W = '#f4f2e6', L = 2 * U;
  const lx0 = x0 + 1, ly0 = y0 + 1, lx1 = x1 - 1, ly1 = y1 - 1;
  P.rect(lx0, ly0, lx1, ly0 + L, W); P.rect(lx0, ly1 - L, lx1, ly1, W); P.rect(lx0, ly0, lx0 + L, ly1, W); P.rect(lx1 - L, ly0, lx1, ly1, W);
  P.rect(f.x - U, ly0, f.x + U, ly1, W);
  const r = foot ? 5 : 2.4;
  P.ellipse(f.x, f.y, r, r, (nx, ny, d) => (d > 0.82 ? W : null));
  const bw = foot ? 7 : 3.4, bd = foot ? 9 : 4.8;
  for (const [ex, s] of [[lx0, 1], [lx1, -1]]) {
    const a = s > 0 ? ex : ex - bd, b = s > 0 ? ex + bd : ex;
    P.rect(a, f.y - bw, b, f.y - bw + L, W); P.rect(a, f.y + bw - L, b, f.y + bw, W);
    P.rect(s > 0 ? b - L : a, f.y - bw, s > 0 ? b : a + L, f.y + bw, W);
    if (foot) { P.rect(s > 0 ? ex - 1.2 : ex, f.y - 2.6, s > 0 ? ex : ex + 1.2, f.y + 2.6, '#e8e8e8'); }
    else P.ellipse(s > 0 ? ex + 1.4 : ex - 1.4, f.y, 0.5, 0.5, () => '#ff8a2a');
  }
}

// Quitasol de playa a gajos, con toalla al lado y sombra suave.
function drawUmbrella(P, f) {
  const r = f.r || 1.5, c = typeof f.c === 'number' ? ['#ff6ec7', '#ff4a4a', '#3cc8f0', '#ffd84a', '#7cf07a'][f.c % 5] : f.c || '#ff6ec7', a = (f.v || 0) * 0.7;
  const tw = ['#3cc8f0', '#ffd84a', '#7cf07a', '#ff9a3c'][(f.v || 0) % 4];
  const tx = f.x + r * 0.9, ty = f.y + r * 0.4;
  P.rect(tx, ty, tx + 1, ty + 2, tw);
  for (let y = ty; y < ty + 2; y += 0.67) P.rect(tx, y, tx + 1, y + U, '#ffffff');
  P.ellipse(f.x + 0.6, f.y + 0.6, r, r * 0.8, () => '#c9a464');
  P.ellipse(f.x, f.y, r, r, (nx, ny, d) => {
    if (d > 0.88) return '#3a2a2a';
    if (d < 0.14) return '#f6f1e0';
    const seg = Math.floor((Math.atan2(ny, nx) + Math.PI + a) / (Math.PI / 4)) % 2;
    const base = seg ? c : '#f6f1e0';
    return (nx + ny < -0.5 && d > 0.5) ? lighten(base) : base;
  });
}
function lighten(hex) {
  if (hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16), m = (v) => Math.min(255, v + 28);
  return '#' + [m(n >> 16), m((n >> 8) & 255), m(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

// Pabellón grande de la UdeC: claustro con patio jardín al centro, lucarnas alrededor y máquinas en el techo.
function drawUdecCourt(fill, rnd, X0, Y0, X1, Y1, T) {
  const [base, hi, lo] = T, w = X1 - X0, h = Y1 - Y0;
  const m = Math.max(30, Math.floor(Math.min(w, h) * 0.26));
  const px0 = X0 + m, py0 = Y0 + m, px1 = X1 - m, py1 = Y1 - m;
  // juntas de losa en el ala
  for (let x = X0 + 12; x < X1 - 6; x += 12) { fill(x, Y0 + 4, 1, m - 8, lo); fill(x, py1 + 4, 1, m - 8, lo); }
  for (let y = Y0 + 12; y < Y1 - 6; y += 12) { fill(X0 + 4, y, m - 8, 1, lo); fill(px1 + 4, y, m - 8, 1, lo); }
  // lucarnas en el eje de cada ala
  const sky = (x, y) => { fill(x + 1, y + 1, 6, 4, '#4a4a42'); fill(x, y, 6, 4, '#7c96a4'); fill(x, y, 6, 1, '#c8dce4'); fill(x + 2, y + 1, 1, 3, '#a8c0cc'); };
  for (let x = X0 + 10; x < X1 - 14; x += 14) { sky(x, Y0 + Math.floor(m / 2) - 2); sky(x, py1 + Math.floor(m / 2) - 2); }
  for (let y = py0 + 6; y < py1 - 8; y += 14) { sky(X0 + Math.floor(m / 2) - 3, y); sky(px1 + Math.floor(m / 2) - 3, y); }
  // sala de máquinas y equipos de clima
  for (let i = 0; i < 3; i++) {
    const bx = X0 + 6 + Math.floor(rnd() * (w - 26)), by = rnd() < 0.5 ? Y0 + 4 : py1 + 4;
    fill(bx + 2, by + 2, 12, 8, '#2e2c28'); fill(bx, by, 12, 8, lo); fill(bx + 1, by + 1, 10, 6, '#d8d4c8');
    for (let k = 0; k < 3; k++) { fill(bx + 2 + k * 3, by + 2, 2, 2, '#3a3a36'); }
  }
  // patio: sombra del alero, jardín, cruz de senderos, pileta y árboles
  fill(px0 - 1, py0 - 1, px1 - px0 + 2, py1 - py0 + 2, '#5a5446');
  fill(px0, py0, px1 - px0, py1 - py0, '#5c9a3e');
  fill(px0, py0, px1 - px0, 3, '#3e6e2a'); fill(px0, py0, 3, py1 - py0, '#3e6e2a');
  for (let y = py0 + 3; y < py1; y += 4) for (let x = px0 + 3 + ((y >> 2) % 2) * 2; x < px1; x += 4) fill(x, y, 1, 1, '#6aa846');
  const cx = (px0 + px1) >> 1, cy = (py0 + py1) >> 1;
  fill(px0, cy - 2, px1 - px0, 5, '#e8d8b4'); fill(cx - 2, py0, 5, py1 - py0, '#e8d8b4');
  fill(px0, cy + 3, px1 - px0, 1, '#c8b48c'); fill(cx + 3, py0, 1, py1 - py0, '#c8b48c');
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = x * x + y * y; if (d <= 36) fill(cx + x, cy + y, 1, 1, d > 25 ? '#d8d0bc' : d > 9 ? '#4aa8d8' : '#9ad8f0'); }
  const tree = (x, y, r, a, b) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j; if (d <= r * r) { fill(x + i + 2, y + j + 2, 1, 1, '#2a4a20'); } }
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j; if (d <= r * r) fill(x + i, y + j, 1, 1, i + j < -r * 0.4 ? b : a); } };
  const qx = [(px0 + cx) >> 1, (cx + px1) >> 1], qy = [(py0 + cy) >> 1, (cy + py1) >> 1];
  for (const x of qx) for (const y of qy) {
    if (rnd() < 0.5) tree(x, y, 5, '#8a5cc8', '#b48ae8'); else tree(x, y, 5, '#3e7a2e', '#6aaa48');
    fill(x - 9, y + 7, 3, 2, SP.fPink); fill(x + 7, y - 8, 2, 2, '#ffd84a');
  }
}

// Locales comerciales: losa, toldo a rayas hacia la calle y letrero de colores.
const AWN = ['#e2483a', '#2f86e8', '#2fa860', '#ff9a3c', '#c84aa8', '#ffd040'];
function drawShopFront(fill, rnd, X0, Y0, X1, Y1, T, f) {
  const [base, hi, lo] = T, w = X1 - X0, h = Y1 - Y0;
  for (let i = 0; i < (w * h) / 30; i++) fill(X0 + 3 + Math.floor(rnd() * (w - 6)), Y0 + 3 + Math.floor(rnd() * (h - 6)), 1, 1, rnd() < 0.6 ? lo : hi);
  const side = f.front || 's', col = AWN[(f.tone || 0) % AWN.length], D = 7;
  const horiz = side === 'n' || side === 's';
  const ax = horiz ? X0 : side === 'w' ? X0 - D : X1, ay = horiz ? (side === 'n' ? Y0 - D : Y1) : Y0;
  const aw = horiz ? w : D, ah = horiz ? D : h;
  fill(ax + (horiz ? 0 : 2), ay + (horiz ? 2 : 0), aw, ah, '#3a3430');
  for (let k = 0; k < (horiz ? aw : ah); k++) {
    const c = Math.floor(k / 4) % 2 ? '#f6f1e0' : col;
    if (horiz) fill(ax + k, ay, 1, ah, c); else fill(ax, ay + k, aw, 1, c);
  }
  if (horiz) fill(ax, side === 'n' ? ay : ay + ah - 1, aw, 1, '#2a2420'); else fill(side === 'w' ? ax : ax + aw - 1, ay, 1, ah, '#2a2420');
  // letrero sobre la losa, pegado al frente
  const sl = Math.min(horiz ? w - 8 : h - 8, 40);
  const sx = horiz ? X0 + Math.floor((w - sl) / 2) : side === 'w' ? X0 + 2 : X1 - 7, sy = horiz ? (side === 'n' ? Y0 + 2 : Y1 - 7) : Y0 + Math.floor((h - sl) / 2);
  const sw = horiz ? sl : 5, sh = horiz ? 5 : sl;
  fill(sx, sy, sw, sh, '#1e1e2a');
  for (let k = 1; k < (horiz ? sw : sh) - 1; k += 2) if (rnd() < 0.8) { const c = rnd() < 0.5 ? '#ffffff' : col; if (horiz) fill(sx + k, sy + 1 + Math.floor(rnd() * 2), 1, 2, c); else fill(sx + 1 + Math.floor(rnd() * 2), sy + k, 2, 1, c); }
  // equipos de clima
  for (let i = 0; i < 2; i++) { const bx = X0 + 5 + Math.floor(rnd() * Math.max(1, w - 16)), by = Y0 + 8 + Math.floor(rnd() * Math.max(1, h - 20)); fill(bx + 1, by + 1, 6, 5, '#2e2c28'); fill(bx, by, 6, 5, '#d0ccc0'); fill(bx + 2, by + 1, 2, 2, '#5a5a52'); }
}

// Estacionamiento en superficie: asfalto con demarcación blanca (los autos van como decos aparte).
function drawParking(P, f) {
  const x0 = f.x - f.w / 2, y0 = f.y - f.h / 2, x1 = f.x + f.w / 2, y1 = f.y + f.h / 2;
  P.rect(x0, y0, x1, y1, '#8a8a84'); P.rect(x0 + U, y0 + U, x1 - U, y1 - U, '#5e5e5a');
  const W = '#e8e6d8';
  if (f.w >= f.h) {
    for (const yy of [y0 + 0.5, y1 - 5.5]) for (let x = x0 + 1; x <= x1 - 1; x += 2.6) P.rect(x, yy, x + U, yy + 5, W);
    if (f.h > 14) P.rect(x0 + 1, f.y - U / 2, x1 - 1, f.y + U / 2, '#d8c040');
  } else {
    for (const xx of [x0 + 0.5, x1 - 5.5]) for (let y = y0 + 1; y <= y1 - 1; y += 2.6) P.rect(xx, y, xx + 5, y + U, W);
    if (f.w > 14) P.rect(f.x - U / 2, y0 + 1, f.x + U / 2, y1 - 1, '#d8c040');
  }
}

// Graderías: escalones de asientos de colores con techo liviano.
function drawGrada(P, f) {
  const x0 = f.x - f.w / 2, y0 = f.y - f.h / 2, x1 = f.x + f.w / 2, y1 = f.y + f.h / 2;
  P.rect(x0, y0, x1, y1, '#6a6a62');
  const rows = Math.max(3, Math.floor((f.w >= f.h ? f.h : f.w) / 1.2));
  for (let r = 0; r < rows; r++) {
    const t = r / rows, c = r % 2 ? (f.c || '#2f6ad8') : '#e8e4d8';
    if (f.w >= f.h) P.rect(x0 + 0.5, y0 + t * f.h + 0.2, x1 - 0.5, y0 + (r + 1) / rows * f.h - 0.2, r % 2 ? c : '#b8b4a8');
    else P.rect(x0 + t * f.w + 0.2, y0 + 0.5, x0 + (r + 1) / rows * f.w - 0.2, y1 - 0.5, r % 2 ? c : '#b8b4a8');
  }
  if (f.w >= f.h) for (let x = x0 + 2; x < x1 - 1; x += 3) P.rect(x, y0 + 0.4, x + 1, y1 - 0.4, '#ffd040');
}

function drawPlayground(P, f) {
  P.ellipse(f.x, f.y, 10, 8, (nx, ny, d) => (d > 0.93 ? '#8a6a3a' : '#e8cf96'));
  P.rect(f.x - 6, f.y - 3, f.x - 1, f.y - 2, '#e2483a'); P.rect(f.x - 6, f.y - 3.4, f.x - 5.4, f.y - 1.6, '#3a3a40'); P.rect(f.x - 1.6, f.y - 3.4, f.x - 1, f.y - 1.6, '#3a3a40');
  P.rect(f.x + 2, f.y - 5, f.x + 3.2, f.y + 1, '#2f86e8'); P.rect(f.x + 1.6, f.y - 5.6, f.x + 3.6, f.y - 4.6, '#ffd040');
  P.ellipse(f.x + 1, f.y + 4, 2, 2, (nx, ny, d) => (d > 0.7 ? '#2a2a2a' : ((nx > 0) !== (ny > 0) ? '#ff6ec7' : '#7cf07a')));
  P.ellipse(f.x - 4, f.y + 3.4, 1.6, 1.6, (nx, ny, d) => (d > 0.75 ? '#5a3e26' : '#e2c878'));
}

function drawZebra(P, f) {
  const half = f.len / 2 - 1;
  if (f.dir === 'v') { for (let x = -half; x < half; x += 1.2) P.rect(f.x + x, f.y - 1.4, f.x + x + 0.6, f.y + 1.4, '#e8e6d8'); }
  else { for (let y = -half; y < half; y += 1.2) P.rect(f.x - 1.4, f.y + y, f.x + 1.4, f.y + y + 0.6, '#e8e6d8'); }
}

function drawArchLintel(P, f) {
  // Arco de Medicina: el pabellón cruza sobre el paso hacia el campus.
  P.rect(f.x - 13, f.y - 5, f.x + 13, f.y + 5, '#6a604c');
  P.rect(f.x - 13 + U, f.y - 5 + U, f.x + 13 - U, f.y + 5 - U, UDEC[0]);
  P.rect(f.x - 13 + U, f.y - 5 + U, f.x + 13 - U, f.y - 5 + 2 * U, UDEC[1]);
  P.rect(f.x - 13, f.y - 5, f.x + 13, f.y - 5 + U, '#a85a3e');
  P.rect(f.x - 13, f.y + 5 - U, f.x + 13, f.y + 5, '#7a3a28');
  for (let x = f.x - 10; x < f.x + 10; x += 4) P.rect(x, f.y - 1, x + 2, f.y + 1, '#7c96a4');
}

// Ruido fijo (256×256) en coordenadas de mundo: las tramas empalman sin costuras entre trozos.
const NOISE = (() => { const r = rng(9137), a = new Float32Array(65536); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();

// Texto de calle en fuente pixel (al final, para que quede nítido), con sombra para que se lea.
function drawLabel(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  const a = Math.round(f.angle / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(f.angle - a) > 0.05) { ctx.restore(); return; } // solo calles alineadas
  ctx.rotate(a);
  const w = f.text.length * 6 * U;
  const x = Math.round((-w / 2) * PXM) / PXM, y = Math.round(-3.5 * U * PXM) / PXM;
  ctxText(ctx, x + U, y + U, f.text, '#1a1c1a', U);
  ctxText(ctx, x, y, f.text, MC.label, U);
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

// Genera de antemano (una vez por sesión) los sprites y el dosel del bosque, para que no aparezcan
// como un costo inesperado a mitad de carrera.
// Se reparte en pasos cortos (prewarmStep) mientras se navegan los menús.
function* prewarmGen(ctx) {
  canopyPattern(ctx); yield;
  for (const kind of ['platano', 'pine', 'euca', 'palm', 'jaca', 'rose', 'bush', 'sakura']) {
    for (let R = 9; R <= 33; R++) { for (let v = 0; v < 4; v++) treeSprite(kind, R / PXM, PXM, v); yield; }
  }
  for (let c = 0; c < 8; c++) { carSprite(c, true); carSprite(c, false); }
  for (let v = 0; v < 5; v++) { reedSprite(v); lilySprite(v % 4); }
  lampSprite(); boatSprite(true); boatSprite(false);
}
let warm = null, warmDone = false;
export function prewarmStep(budgetMs = 3) {
  if (warmDone) return true;
  if (!warm) { const cv = document.createElement('canvas'); cv.width = cv.height = CHUNK * PXM; warm = prewarmGen(cv.getContext('2d', { willReadFrequently: true })); }
  const t0 = performance.now();
  while (performance.now() - t0 < budgetMs) if (warm.next().done) { warmDone = true; warm = null; return true; }
  return false;
}

// Gestor de trozos para Phaser.
const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Colores de bordes de pista
const BR = {
  red: [226, 58, 46], redD: [150, 32, 28], redHi: [255, 110, 90], white: [246, 242, 230], whiteD: [176, 172, 160],
  jersey: [226, 222, 208], jerseyHi: [250, 248, 238], jerseyD: [128, 124, 112],
  curb: [236, 228, 204], curbD: [168, 156, 130], yel: [255, 204, 40], yelD: [170, 130, 20], ink: [34, 32, 30],
  rub: [30, 30, 34], rubHi: [78, 78, 88], blue: [50, 110, 220],
};
// Neumático visto desde arriba (12×12): 0 hueco/sombra, 1 caucho, 2 brillo, 3 franja pintada
const TIRE = (() => {
  const t = new Uint8Array(144);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
    const r = Math.hypot(x - 5.5, y - 5.5);
    t[y * 12 + x] = r > 6 ? 0 : r > 4.8 ? 1 : r > 3.6 ? (x + y < 9 ? 2 : 3) : r > 2.2 ? 1 : 0;
  }
  return t;
})();
const NB12 = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const LOW = new Set(['vlow', 'walk', 'lagoon', 'sandbar', 'lawn', 'ground', 'grass', 'park', 'campus', 'forest', 'sand', 'pave', 'plaza', 'sidewalk', 'contour', 'water', 'road', 'bridge', 'raildeck', 'railway', 'pier', 'boardwalk', 'dirt']);

export class ChunkRenderer {
  constructor(scene, world, track, layerDepth = 0) {
    this.scene = scene;
    this.world = world;
    this.track = track;
    this.depth = layerDepth;
    this.size = CHUNK * PXM;
    this.pool = [];
    this.active = new Map();
    this.maxActive = 48;
    this.tick = 0;
    this.bakeMs = [];
    this.index = new Map();
    this.big = [];
    this.shadowCv = document.createElement('canvas');
    this.shadowCv.width = this.shadowCv.height = this.size;
    this.shadowCtx = this.shadowCv.getContext('2d', { willReadFrequently: true });
    for (const f of world.features) {
      // margen para copas de árboles y sombras que sobresalen de la caja de colisión
      const pad = f.canopy ? f.canopy * 1.6 + 1 : f.type === 'building' || f.type === 'bldg' ? 11 : f.type === 'tower' ? 16 : 0;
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

  key(cx, cy) { return cx + ',' + cy; }

  inRegion(cx, cy) {
    const t = this.track;
    return (cx + 1) * CHUNK > t.rx && cx * CHUNK < t.rx + t.rw && (cy + 1) * CHUNK > t.ry && cy * CHUNK < t.ry + t.rh;
  }

  // ¿Se puede manejar por ahí? (dentro del corredor y sin obstáculos). Lo decorativo no debe tapar la pista.
  drivable(x, y) {
    const t = this.track;
    const gx = Math.floor(x) - t.rx, gy = Math.floor(y) - t.ry;
    if (gx < 0 || gy < 0 || gx >= t.rw || gy >= t.rh) return false;
    const i = gy * t.rw + gx;
    if (!t.inCorr[i]) return false;
    const s = t.grid[i];
    return s !== S.OUT && s !== S.SOLID && s !== S.WATER;
  }
  clearOfTrack(f, r) {
    if (this.drivable(f.x, f.y)) return false;
    if (r <= 0.5) return true;
    const k = r * 0.7;
    return !(this.drivable(f.x + k, f.y) || this.drivable(f.x - k, f.y) || this.drivable(f.x, f.y + k) || this.drivable(f.x, f.y - k));
  }

  // Horneado completo de una vez (pre-carga antes de la largada y visor de mapa).
  bake(cx, cy) {
    const g = this.bakeSteps(cx, cy);
    while (!g.next().done);
  }

  newSlot() {
    let slot = this.pool.pop();
    if (!slot) {
      ChunkRenderer.uid = (ChunkRenderer.uid || 0) + 1;
      const key = 'chunk' + ChunkRenderer.uid;
      const cv = document.createElement('canvas');
      cv.width = cv.height = this.size;
      cv.getContext('2d', { willReadFrequently: true });
      const tex = this.scene.textures.addCanvas(key, cv);
      const img = this.scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(this.depth).setVisible(false);
      img.setScale(1 / PXM);
      slot = { tex, img, key };
    }
    return slot;
  }

  // Horneado por etapas: cada yield es un punto donde se puede seguir en el cuadro siguiente,
  // para que ningún cuadro gaste más de unos pocos milisegundos en el mapa.
  *bakeSteps(cx, cy) {
    let t0 = performance.now(), work = 0;
    const lap = (nm) => { const t = performance.now(); work += t - t0; if (this.steps) this.steps.push([nm, Math.round(t - t0)]); t0 = t; };
    const slot = this.newSlot();
    this.baking = slot;
    const ctx = slot.tex.getContext();
    const n = this.size;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = MC.ground;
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
    for (const f of list) {
      if (f.bb[2] < x0 - 20 || f.bb[0] > x1 + 10 || f.bb[3] < y0 - 20 || f.bb[1] > y1 + 10) continue;
      if (f.type === 'label') { labels.push(f); continue; }
      if (f.hidden) continue;
      if (f.type === 'deco') {
        if (f.d === 'stree' || f.d === 'car' || f.d === 'boat' || f.d === 'lamp') { if (!this.clearOfTrack(f, f.d === 'stree' ? f.canopy || 3 : f.d === 'car' ? 2.4 : 0.3)) continue; }
        if (f.d === 'stree') shadowOf(sctx, f);
        if (f.d === 'arch') shadowOf(sctx, f);
        high.push(f);
        continue;
      }
      if (f.bb[2] >= x0 && f.bb[0] <= x1 && f.bb[3] >= y0 && f.bb[1] <= y1 && LOW.has(f.type)) drawFeatureVis(ctx, f);
      if (f.type === 'building' || f.type === 'bldg' || f.type === 'tree' || f.type === 'tower' || f.type === 'fountain' || f.type === 'basin' || f.type === 'rail') {
        shadowOf(sctx, f);
        high.push(f);
      } else if (f.type === 'raildeck' || f.type === 'railway' || f.type === 'pier' || f.type === 'boardwalk') high.push(f);
    }
    for (const sp of this.track.specials) {
      if (Math.abs(sp.x - (x0 + CHUNK / 2)) < CHUNK && Math.abs(sp.y - (y0 + CHUNK / 2)) < CHUNK) drawSpecial(ctx, sp);
    }
    lap('s0'); yield; t0 = performance.now();
    // Cuantización + tramas + sombras, por franjas
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const img = ctx.getImageData(0, 0, n, n);
    lap('s1'); yield; t0 = performance.now();
    const BANDS = 8, bh = n / BANDS;
    for (let k = 0; k < BANDS; k++) { quant(img, k * bh * n * 4, (k + 1) * bh * n * 4); this.texturize(img, cx, cy, k * bh, (k + 1) * bh); lap('s2'); yield; t0 = performance.now(); }
    const sh = this.shadowCtx.getImageData(0, 0, n, n).data;
    lap('s3a'); yield; t0 = performance.now();
    const d = img.data;
    for (let k = 0; k < 4; k++) {
      for (let i = 3 + (k * d.length) / 4, e = ((k + 1) * d.length) / 4; i < e; i += 4) {
        if (sh[i] > 110) { d[i - 3] = (d[i - 3] * 0.7) | 0; d[i - 2] = (d[i - 2] * 0.72) | 0; d[i - 1] = (d[i - 1] * 0.8 + 14) | 0; }
      }
      lap('s3b'); yield; t0 = performance.now();
    }
    ctx.putImageData(img, 0, 0);
    lap('s3'); yield; t0 = performance.now();
    // Capa alta en píxeles enteros: vías, edificios, hitos, árboles (de norte a sur, para que se solapen bien).
    const P = new PixelPainter(ctx, x0, y0);
    const order = (f) => (f.type === 'raildeck' || f.type === 'railway' || f.type === 'pier' || f.type === 'boardwalk' ? 0 : f.type === 'deco' && (f.d === 'zebra' || f.d === 'flowers' || f.d === 'field' || f.d === 'court' || f.d === 'playground' || f.d === 'parking' || f.d === 'grada') ? 1 : f.type === 'deco' && f.d === 'umbrella' ? 2 : f.type === 'deco' && (f.d === 'car' || f.d === 'reed' || f.d === 'boat' || f.d === 'lily') ? 2 : f.type === 'building' || f.type === 'bldg' ? 3 : f.type === 'rail' ? 4 : 5);
    high.sort((a, b) => order(a) - order(b) || ((a.y ?? a.bb[1]) - (b.y ?? b.bb[1])));
    // Celdas tapadas por edificios: donde la pista pasa por debajo (la Galería), se restituye el suelo.
    const bmask = new Uint8Array(CHUNK * CHUNK);
    const cuts = [];
    for (const f of list) {
      if (f.kind !== 'line' || f.layer < 4 || !(f.type === 'road' || f.type === 'pave' || f.type === 'sidewalk')) continue;
      if (f.bb[2] < x0 || f.bb[0] > x1 || f.bb[3] < y0 || f.bb[1] > y1) continue;
      for (let i = 0; i < f.pts.length - 1; i++) {
        const [ax, ay] = f.pts[i], [bx, by] = f.pts[i + 1];
        if (ax === bx || ay === by) continue; // las calles rectas no cruzan edificios
        cuts.push([ax, ay, bx, by, f.width / 2]);
      }
    }
    for (const f of high) {
      if ((f.type !== 'building' && f.type !== 'bldg') || f.kind !== 'rect') continue;
      for (let y = Math.max(0, Math.floor(f.y0 - y0)); y < Math.min(CHUNK, Math.ceil(f.y1 - y0)); y++)
        for (let x = Math.max(0, Math.floor(f.x0 - x0)); x < Math.min(CHUNK, Math.ceil(f.x1 - x0)); x++) bmask[y * CHUNK + x] = 1;
    }
    let tb = performance.now();
    for (const f of high) {
      this.paintHigh(P, f);
      if (performance.now() - tb > 2.5) { lap('s4'); yield; t0 = performance.now(); tb = performance.now(); }
    }
    lap('s5'); yield; t0 = performance.now();
    // Fuera del circuito: trama oscura y valla, por franjas.
    const img2 = ctx.getImageData(0, 0, n, n);
    lap('s6a'); yield; t0 = performance.now();
    // Calles y senderos que cruzan manzanas (Diagonal, Galería, Andén): el techo no los tapa.
    if (cuts.length) {
      const g = img.data, o = img2.data;
      tb = performance.now();
      for (let my = 0; my < CHUNK; my++) {
        if (performance.now() - tb > 2.5) { lap('s6b'); yield; t0 = performance.now(); tb = performance.now(); }
        for (let mx = 0; mx < CHUNK; mx++) {
        if (!bmask[my * CHUNK + mx]) continue;
        const near = cuts.filter(([ax, ay, bx, by, hw]) => distToSeg(x0 + mx + 0.5, y0 + my + 0.5, ax, ay, bx, by).d <= hw + 0.8);
        if (!near.length) continue;
        for (let py = 0; py < PXM; py++) for (let px = 0; px < PXM; px++) {
          const wx = x0 + mx + (px + 0.5) / PXM, wy = y0 + my + (py + 0.5) / PXM;
          for (const [ax, ay, bx, by, hw] of near) {
            if (distToSeg(wx, wy, ax, ay, bx, by).d <= hw) { const i = ((my * PXM + py) * n + mx * PXM + px) * 4; o[i] = g[i]; o[i + 1] = g[i + 1]; o[i + 2] = g[i + 2]; break; }
          }
        }
        }
      }
    }
    lap('s6'); yield; t0 = performance.now();
    for (let k = 0; k < BANDS; k++) { this.overlay(img2, cx, cy, (k * CHUNK) / BANDS, ((k + 1) * CHUNK) / BANDS); lap('s7'); yield; t0 = performance.now(); }
    ctx.putImageData(img2, 0, 0);
    ctx.setTransform(...toWorld);
    for (const f of labels) drawLabel(ctx, f);
    this.drawStartLine(ctx, x0, y0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.drawShortcutMarks(ctx, x0, y0);
    ctx.setTransform(...toWorld);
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

  paintHigh(P, f) {
    switch (f.type) {
      case 'building': case 'bldg': drawBuilding(P, f); break;
      case 'tree': case 'deco':
        if (f.type === 'tree' || f.d === 'stree') {
          const v = Math.floor(hash(f.x, f.y) * 3);
          P.img(treeSprite(f.sp || 'platano', f.canopy || 3, PXM, f.v ?? v), f.x, f.y);
        } else if (f.d === 'car') P.img(carSprite(f.c, f.vert), f.x, f.y);
        else if (f.d === 'lamp') P.img(lampSprite(), f.x, f.y);
        else if (f.d === 'reed') P.img(reedSprite(f.v % 5), f.x, f.y);
        else if (f.d === 'lily') P.img(lilySprite(f.v % 4), f.x, f.y);
        else if (f.d === 'boat') P.img(boatSprite(!!f.v), f.x, f.y);
        else if (f.d === 'flowers') P.img(flowerbed(Math.round(f.w * PXM), Math.round(f.h * PXM), f.seed || 0, f.round !== false), f.x, f.y);
        else if (f.d === 'zebra') drawZebra(P, f);
        else if (f.d === 'arch') drawArchLintel(P, f);
        else if (f.d === 'field' || f.d === 'court') drawField(P, f);
        else if (f.d === 'playground') drawPlayground(P, f);
        else if (f.d === 'umbrella') drawUmbrella(P, f);
        else if (f.d === 'parking') drawParking(P, f);
        else if (f.d === 'grada') drawGrada(P, f);
        break;
      case 'tower': drawTower(P, f); break;
      case 'fountain': case 'basin': drawFountain(P, f); break;
      case 'raildeck': drawRaildeck(P, f); break;
      case 'railway': drawRailway(P, f); break;
      case 'pier': drawPier(P, f); break;
      case 'boardwalk': drawBoardwalk(P, f); break;
      case 'rail': {
        // baranda: pilares y pasamanos
        const [a, b] = f.pts;
        const x = a[0], ya = Math.min(a[1], b[1]), yb = Math.max(a[1], b[1]);
        P.rect(x - 0.5, ya, x + 0.5, yb, '#c8c6b8');
        P.rect(x - 0.5, ya, x - 0.5 + U, yb, '#f0eee0');
        for (let y = ya; y < yb; y += 3) P.rect(x - 0.5, y, x + 0.5, y + U, '#6a685c');
        break;
      }
      default: break;
    }
  }

  // Texturas de píxel: pasto moteado (con florcitas en los parques), olas en el agua, granos de arena, asfalto.
  texturize(img, cx, cy, ya = 0, yb = this.size) {
    const d = img.data, n = this.size;
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const key = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
    const T = new Map();
    const add = (base, list) => T.set(key(hex(base)), list.map(([c, p]) => [hex(c), p]));
    add(MC.grass, [[MC.grassHi, 0.05], [MC.grassLo, 0.05]]);
    add(MC.ground, [[MC.grass, 0.06], [MC.grassLo, 0.05]]);
    add(MC.park, [[MC.parkHi, 0.06], [MC.grass, 0.04], [SP.fYel, 0.003], [SP.fWhite, 0.003], [SP.fPink, 0.002]]);
    add(MC.campus, [[MC.parkHi, 0.05], [MC.grass, 0.05], [SP.fWhite, 0.002]]);
    add(MC.forest, [[MC.forestHi, 0.08], ['#4a3c26', 0.03]]);
    add(MC.sand, [[MC.sand1, 0.09], ['#f0dca8', 0.04]]);
    add(MC.road, [[MC.road1, 0.04], [MC.road2, 0.04]]);
    add(MC.bridge, [[MC.bridge1, 0.05]]);
    add(MC.dirt, [[MC.dirt1, 0.1]]);
    add(MC.maicillo, [[MC.maicillo1, 0.1], ['#ecd4a0', 0.04]]);
    add(MC.ballast, [['#5a5448', 0.25], ['#847a6a', 0.15]]);
    const waters = new Set([key(hex(MC.water)), key(hex(MC.water1)), key(hex(MC.waterD))]);
    const wave = hex(MC.wave), water1 = hex(MC.water1);
    const ox = cx * n, oy = cy * n;
    const kw = key(water1), waterM = hex(MC.water), waterDk = hex(MC.waterD);
    // Pasto con manchones grandes (más claro / más oscuro) en trama ordenada: nada de verde liso.
    const PATCH = new Map([[MC.ground, [MC.grass, MC.grassLo]], [MC.grass, [MC.grassHi, MC.grassLo]], [MC.park, [MC.parkHi, MC.grass]], [MC.campus, [MC.parkHi, MC.grass]]]
      .map(([b, [h, l]]) => [key(hex(b)), [hex(h), hex(l)]]));
    const pf = new Float32Array(CHUNK * CHUNK).fill(NaN);
    const field = (X, Y) => Math.sin(X * 0.083 + Y * 0.031) + Math.sin(X * 0.027 - Y * 0.071 + 1.3) + 0.7 * Math.sin(X * 0.19 + Y * 0.13 + 4.1) + 0.5 * Math.sin(X * 0.011 + Y * 0.017 + 2.2);
    const riv = (oy + yb) / PXM > RIVER.y0 && (oy + ya) / PXM < RIVER.y1;
    const rw = riv ? new Float32Array(CHUNK * CHUNK).fill(NaN) : null;
    let lastK = -1, lastList = null, lastWater = false;
    for (let y = ya; y < yb; y++) {
      const Y = (oy + y) / PXM, inRiv = riv && Y > RIVER.y0 && Y < RIVER.y1;
      const e = inRiv ? Math.min(Y - RIVER.y0, RIVER.y1 - Y) : 0, rowM = ((y / PXM) | 0) * CHUNK, brow = ((oy + y) & 3) * 4;
      for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4;
        let k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        if (k !== lastK) { lastK = k; lastWater = waters.has(k); lastList = lastWater ? null : T.get(k); }
        if (lastWater) {
          if (inRiv && k !== kw) {
            // Profundidad del Biobío: bajío junto a las riberas y vetas de corriente suaves,
            // con transición en trama ordenada (sin bloques de tono).
            const mi = rowM + ((x / PXM) | 0);
            if (Number.isNaN(rw[mi])) { const Xm = Math.floor((ox + x) / PXM) + 0.5, Ym = Math.floor(Y) + 0.5, em = Math.min(Ym - RIVER.y0, RIVER.y1 - Ym); rw[mi] = 16 * Math.sin(Xm * 0.009 + Ym * 0.004) + 9 * Math.sin(Xm * 0.027 - Ym * 0.011 + 1.7) - 22 * Math.exp(-(((em - 170) / 30) ** 2)) - 20 * Math.exp(-(((em - 300) / 24) ** 2)); }
            const v = Math.min(e, 58) + rw[mi];
            const b = BAYER[brow + ((ox + x) & 3)];
            const c = v + (b - 7.5) * 1.1 < 3 ? water1 : v + (b - 7.5) * 1.6 < 44 ? waterM : waterDk;
            d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
            k = c === water1 ? kw : -2;
          }
          const wy = (oy + y) % 16;
          if (wy > 1) continue;
          const wx = (ox + x + Math.floor((oy + y) / 16) * 11) % 34;
          if (wy === 0 && wx < 6) { const c = k === kw ? wave : water1; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; lastK = -1; }
          else if (wy === 1 && wx > 1 && wx < 4) { d[i] = water1[0]; d[i + 1] = water1[1]; d[i + 2] = water1[2]; lastK = -1; }
          continue;
        }
        if (!lastList) continue;
        const v = NOISE[(((oy + y) & 255) << 8) | ((ox + x) & 255)];
        const pc = PATCH.get(k);
        if (pc) {
          const mi = rowM + ((x / PXM) | 0);
          if (Number.isNaN(pf[mi])) pf[mi] = field(Math.floor((ox + x) / PXM), Math.floor(Y));
          const f = pf[mi] + (BAYER[brow + ((ox + x) & 3)] - 7.5) * 0.09;
          if (f > 1.15 || f < -1.25) { const c = f > 0 ? pc[0] : pc[1]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; if (v < 0.04) { const c2 = f > 0 ? pc[1] : pc[0]; d[i] = c2[0]; d[i + 1] = c2[1]; d[i + 2] = c2[2]; } continue; }
        }
        let acc = 0;
        for (const [c, p] of lastList) { acc += p; if (v < acc) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; break; } }
      }
    }
  }

  // Fuera del circuito: trama oscura (se sigue viendo la ciudad). Borde: valla de píxeles lima/rosa.
  overlay(img, cx, cy, ma = 0, mb = CHUNK) {
    const t = this.track;
    const d = img.data, n = this.size;
    const gx0 = cx * CHUNK - t.rx, gy0 = cy * CHUNK - t.ry;
    const G = t.grid, I = t.inCorr, RW = t.rw, RH = t.rh;
    const inb = (x, y) => x >= 0 && y >= 0 && x < RW && y < RH;
    const drivable = (v) => v !== S.OUT && v !== S.SOLID && v !== S.WATER;
    // Superficie manejable vecina dentro del corredor (para elegir el tipo de borde), o -1.
    const innerNb = (x, y) => {
      for (const [dx, dy] of NB12) { const xx = x + dx, yy = y + dy; if (inb(xx, yy)) { const j = yy * RW + xx; if (I[j] && drivable(G[j])) return G[j]; } }
      return -1;
    };
    const isOut = (x, y) => !inb(x, y) || G[y * RW + x] === S.OUT;
    for (let my = ma; my < mb; my++) {
      for (let mx = 0; mx < CHUNK; mx++) {
        const gx = gx0 + mx, gy = gy0 + my;
        // 0 nada · 1 oscurecer · 2 solera (borde interior) · 3 barrera (borde exterior)
        let mode = 0, kind = 0;
        if (!inb(gx, gy)) mode = 1;
        else {
          const gi = gy * RW + gx;
          const v = G[gi];
          if (!I[gi]) {
            mode = 1;
            if (v === S.OUT) {
              const s2 = innerNb(gx, gy);
              if (s2 >= 0) { mode = 3; kind = s2 === S.ROAD || s2 === S.BOOST || s2 === S.RAMP || s2 === S.MEGARAMP ? 0 : s2 === S.PAVE ? 1 : 2; }
            }
          } else if (v === S.WATER) mode = 1; // el agua se ve igual dentro y fuera del circuito
          else if (drivable(v) && (isOut(gx + 1, gy) || isOut(gx - 1, gy) || isOut(gx, gy + 1) || isOut(gx, gy - 1))) {
            mode = 2; kind = v === S.ROAD || v === S.BOOST ? 0 : 1;
          }
        }
        if (!mode) continue;
        const par = ((gx + gy) >> 1) & 1;
        for (let py = 0; py < PXM; py++) {
          for (let px = 0; px < PXM; px++) {
            const X = mx * PXM + px, Y = my * PXM + py;
            const i = (Y * n + X) * 4;
            let c = null;
            if (mode === 1) {
              d[i] = (d[i] * 0.88) | 0; d[i + 1] = (d[i + 1] * 0.89) | 0; d[i + 2] = (d[i + 2] * 0.9 + 6) | 0;
              continue;
            }
            if (mode === 2) {
              // Solera pintada: rojo y blanco en la calle, crema con borde en veredas y tierra.
              if (kind === 0) c = par ? BR.red : BR.white;
              else c = (px + py) % 6 < 3 ? BR.curb : BR.curbD;
              if (py === PXM - 1 || px === PXM - 1) c = kind === 0 ? (par ? BR.redD : BR.whiteD) : BR.curbD;
            } else if (kind === 0) {
              // Barrera de hormigón tipo New Jersey con franjas rojas.
              c = par ? BR.jersey : BR.red;
              if (py === 0 || px === 0) c = par ? BR.jerseyHi : BR.redHi;
              if (py === PXM - 1 || px === PXM - 1) c = BR.jerseyD;
            } else if (kind === 1) {
              // Valla peatonal amarilla y negra.
              c = ((X + Y) % 6) < 3 ? BR.yel : BR.ink;
              if (py === PXM - 1 || px === PXM - 1) c = BR.yelD;
            } else {
              // Muro de neumáticos: un neumático de 2 m, con franja pintada alternada.
              const v = TIRE[((gy & 1) * PXM + py) * 12 + (gx & 1) * PXM + px];
              if (!v) { d[i] = (d[i] * 0.55) | 0; d[i + 1] = (d[i + 1] * 0.57) | 0; d[i + 2] = (d[i + 2] * 0.62) | 0; continue; }
              const tk = ((gx >> 1) * 5 + (gy >> 1) * 3) % 3;
              c = v === 1 ? BR.rub : v === 2 ? BR.rubHi : tk === 0 ? BR.red : tk === 1 ? BR.white : BR.blue;
            }
            d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
          }
        }
      }
    }
  }

  // Entrada de cada atajo: chevrones pintados en el suelo (lima con borde oscuro), píxel a píxel.
  drawShortcutMarks(ctx, x0, y0) {
    for (const sc of this.track.shortcuts) {
      const p = sc.p;
      for (const dist of [3, 8, 13]) {
        const k = Math.min(p.length - 2, Math.round(dist / 2));
        const [ax, ay] = p[k], [bx, by] = p[k + 1];
        if (ax < x0 - 12 || ax > x0 + CHUNK + 12 || ay < y0 - 12 || ay > y0 + CHUNK + 12) continue;
        const a = Math.atan2(by - ay, bx - ax), ca = Math.cos(a), sa = Math.sin(a);
        const hw = Math.min(5, sc.width / 2 - 1.5);
        const R = Math.ceil((hw + 3) * PXM);
        const cx = (ax - x0) * PXM, cy = (ay - y0) * PXM;
        for (let py = Math.floor(cy - R); py <= cy + R; py++) {
          for (let px = Math.floor(cx - R); px <= cx + R; px++) {
            if (px < 0 || py < 0 || px >= this.size || py >= this.size) continue;
            const wx = (px + 0.5 - cx) / PXM, wy = (py + 0.5 - cy) / PXM;
            const u = wx * ca + wy * sa, v = -wx * sa + wy * ca;
            if (Math.abs(v) > hw + 0.35) continue;
            const f = u + Math.abs(v) * 0.75; // chevron que apunta hacia adelante
            if (f < -0.35 || f > 1.75) continue;
            const inner = f > 0 && f < 1.4 && Math.abs(v) < hw;
            ctx.fillStyle = inner ? (dist === 8 ? MC.pink : MC.lime) : MC.black;
            ctx.fillRect(px, py, 1, 1);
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

  // Mantiene horneados los trozos alrededor de las cámaras, repartiendo el trabajo entre cuadros.
  // points: [{x, y, r}] con r = radio visible. budgetMs: tiempo máximo por cuadro (se estira sólo
  // si falta un trozo que ya está a la vista). Pre-carga PREFETCH metros más allá de lo visible.
  stream(points, budgetMs = 3) {
    this.tick++;
    const PREFETCH = 60;
    const need = [];
    let urgent = false;
    const seen = new Set();
    for (const p of points) {
      const r = (p.r || 110) + PREFETCH;
      const cx0 = Math.floor((p.x - r) / CHUNK), cx1 = Math.floor((p.x + r) / CHUNK);
      const cy0 = Math.floor((p.y - r) / CHUNK), cy1 = Math.floor((p.y + r) / CHUNK);
      for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
        if (!this.inRegion(cx, cy)) continue;
        const k = this.key(cx, cy);
        // distancia del punto al trozo (0 si está dentro)
        const dx = Math.max(cx * CHUNK - p.x, 0, p.x - (cx + 1) * CHUNK), dy = Math.max(cy * CHUNK - p.y, 0, p.y - (cy + 1) * CHUNK);
        const dist = Math.hypot(dx, dy);
        if (dist > r) continue;
        const a = this.active.get(k);
        if (a) { a.used = this.tick; continue; }
        if (seen.has(k)) continue;
        seen.add(k);
        const vis = dist <= (p.r || 110);
        if (vis) urgent = true;
        need.push([cx, cy, dist - (vis ? 1e4 : 0), k]);
      }
    }
    need.sort((a, b) => a[2] - b[2]);
    this.pending = need.length;
    // Si el trozo en curso ya no hace falta, se descarta.
    if (this.job && !seen.has(this.job.k)) { this.pool.push(this.job.slot); this.job = null; this.baking = null; }
    this.urgent = urgent;
    const limit = urgent ? Math.max(budgetMs, 8) : budgetMs;
    const t0 = performance.now();
    let i = 0;
    while (performance.now() - t0 < limit) {
      if (!this.job) {
        while (i < need.length && (this.active.has(need[i][3]))) i++;
        if (i >= need.length) break;
        const [cx, cy, , k] = need[i++];
        if (this.active.size >= this.maxActive) this.evict();
        const gen = this.bakeSteps(cx, cy);
        this.job = { gen, k, slot: null };
        gen.next(); // primera etapa (asigna el lienzo)
        this.job.slot = this.baking;
        continue;
      }
      if (this.job.gen.next().done) this.job = null;
    }
    return need.length;
  }

  // Compatibilidad: hornea hasta `budget` trozos completos de inmediato (pre-carga).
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
    for (const [k, s] of this.active) if (s.used < old && s.used < this.tick) { old = s.used; oldK = k; }
    if (oldK) {
      const s = this.active.get(oldK);
      s.img.setVisible(false);
      this.active.delete(oldK);
      this.pool.push(s);
    }
  }

  destroy() {
    if (this.job) { this.pool.push(this.job.slot); this.job = null; }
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
    if (f.type === 'label' || f.type === 'contour' || f.type === 'deco') continue;
    if (f.type === 'forest') { drawShape(ctx, f, MC.forestHi); continue; }
    if (f.type === 'tree') { ctx.fillStyle = MC.tree0; ctx.fillRect(f.x - 2, f.y - 2, 4, 4); continue; }
    if (f.type === 'building' || f.type === 'bldg') { drawShape(ctx, f, '#8a8678'); continue; }
    if (f.type === 'road' || f.type === 'bridge') { drawShape(ctx, { ...f, width: Math.max(f.width, 1.2 / scale) }, MC.curb); continue; }
    drawFeatureVis(ctx, f);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const img = ctx.getImageData(0, 0, cv.width, cv.height);
  quant(img);
  ctx.putImageData(img, 0, 0);
  return cv;
}
