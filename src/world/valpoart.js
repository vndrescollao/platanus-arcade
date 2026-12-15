// Arte de Valparaíso: paleta luminosa de puerto (mar turquesa, casas de zinc pintado de todos los colores,
// muros de contención de piedra, adoquines en los cerros), edificios con fachada hacia el mar
// (como se ve la ciudad desde la bahía), grúas, barco portacontenedores y Plaza Sotomayor.
import { PXM, CHUNK } from '../config.js';
import { drawShape } from './track.js';
import { WorldRenderer, U, NOISE, BAYER, hash2 } from './worldrender.js';
import { treeSprite, carSprite, flowerbed } from '../gfx/mapsprites.js';
<<<<<<< HEAD
import { rgb, shade, tint, VC, lamp2Sprite, bollardSprite, benchSprite, awningSprite, cartSprite, kioskSprite, telescopeSprite, boomSprite, reeferSprite, rowboatSprite, muralSprite, stallSprite } from '../gfx/worldsprites.js';
=======
import { rgb, shade, tint, VC, lamp2Sprite, bollardSprite, benchSprite, awningSprite, cartSprite, kioskSprite, telescopeSprite, boomSprite, reeferSprite, rowboatSprite, muralSprite } from '../gfx/worldsprites.js';
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15

const PAL = {
  ground: '#9ccc5e', hill: '#a8cf6a', hill1: '#97c25c', park: '#7fd062', parkHi: '#a6e27a', parkLo: '#5fb24c',
  sea: '#1f7fd0', sea1: '#2b9fe0', sea2: '#3fc6e0', seaD: '#1a68b8', foam: '#e9fdff',
  sand: '#f4da8e', sand1: '#e8c676', sandW: '#d9b868',
  road: '#5a6276', road1: '#646c80', road2: '#525a6c', line: '#f6f4ea', yline: '#ffd23f',
  cobble: '#b0a090', cobble1: '#9c8c7c', cobble2: '#c4b4a2',
  walk: '#e6d9c2', walk1: '#d4c6ae', curb: '#fbf3e2',
  plaza: '#ece2cf', plaza1: '#d8ccb6', plazaD: '#a89a86',
  port: '#c9cdd3', port1: '#b8bcc4', portY: '#ffd23f', portB: '#4d8fe0',
  ballast: '#a6998c', ballast1: '#8c8076',
  stairs: '#e8d2b4', stairs1: '#c8ae8e',
  paseo: '#f0c8a0', paseo1: '#e0a882',
  wood: '#c98a52', label: '#fffdf4',
};

// Colores de fachada y de techo de zinc pintado (las casas de los cerros).
const WALLS = ['#ff6b6b', '#ffd23f', '#3ec6b8', '#4d9de0', '#ff8fb8', '#ff9f43', '#9be15d', '#b892ff', '#f7f1e3', '#2ec27e', '#f25f5c', '#70d6ff', '#ffb4a2', '#e9c46a', '#06d6a0', '#ff70a6'];
const ROOFS = ['#f0553f', '#35c08e', '#4a86e8', '#ff9a3c', '#b4c0cc', '#e8483e', '#7cc456', '#ec6aa8', '#f2c230', '#4cc8e0', '#a77ce8', '#ff7a5c'];
const PLAN = ['#ffe0a8', '#ffb38a', '#9fe0b0', '#ffe066', '#9cc8ff', '#ff9a9a', '#d8b4ff', '#fff0c8', '#7fdcd0', '#ffc970', '#f4f4f4', '#ffb8d0'];
const CONT = ['#e8483e', '#2a7fd4', '#ff9a2e', '#2fae6e', '#f2c230', '#e85a9a', '#1fb3b8', '#7a5ad0', '#c8ccd4'];

const isLow = (f) => ['ground', 'hill', 'park', 'water', 'sand', 'road', 'pave', 'sidewalk', 'plaza', 'railway', 'funicular'].includes(f.type);
const isHigh = (f) => f.type === 'building' || f.type === 'tower' || f.type === 'rail' || f.type === 'pier' || f.type === 'railway' || f.type === 'funicular' || (f.type === 'pave' && (f.pier || f.stairs));

function ground(ctx, f) {
  const t = f.type;
  switch (t) {
    case 'ground': drawShape(ctx, f, PAL.ground); break;
    case 'hill': drawShape(ctx, f, PAL.hill); break;
    case 'park': drawShape(ctx, f, PAL.park); break;
    case 'water': drawShape(ctx, f, PAL.sea); break;
    case 'sand': drawShape(ctx, f, PAL.sand); break;
    case 'sidewalk':
      if (f.kind === 'rect') {
        drawShape(ctx, f, PAL.walk);
        ctx.fillStyle = PAL.walk1;
        for (let x = Math.ceil(f.x0 / 1.5) * 1.5; x < f.x1; x += 1.5) ctx.fillRect(x, f.y0, U, f.y1 - f.y0);
        for (let y = Math.ceil(f.y0 / 1.5) * 1.5; y < f.y1; y += 1.5) ctx.fillRect(f.x0, y, f.x1 - f.x0, U);
        ctx.strokeStyle = PAL.curb; ctx.lineWidth = 2 * U;
        ctx.strokeRect(f.x0 + U, f.y0 + U, f.x1 - f.x0 - 2 * U, f.y1 - f.y0 - 2 * U);
      } else { drawShape(ctx, f, PAL.curb); drawShape(ctx, { ...f, width: f.width - 2 * U }, PAL.walk); }
      break;
    case 'plaza':
      drawShape(ctx, f, PAL.plaza);
      if (f.kind === 'rect') {
        if (f.sotomayor) {
          // Damero de baldosas grises y crema, con el círculo del monumento.
          ctx.save(); ctx.beginPath(); ctx.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0); ctx.clip();
          ctx.fillStyle = PAL.plaza1;
          for (let x = Math.floor(f.x0 / 3) * 3; x < f.x1; x += 3) for (let y = Math.floor(f.y0 / 3) * 3; y < f.y1; y += 3) if (((x + y) / 3) % 2 === 0) ctx.fillRect(x, y, 3, 3);
          ctx.strokeStyle = PAL.plazaD; ctx.lineWidth = 3 * U;
          ctx.beginPath(); ctx.arc(705, 470, 11, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = PAL.plaza1;
          for (let x = Math.ceil(f.x0 / 2) * 2; x < f.x1; x += 2) ctx.fillRect(x, f.y0, U, f.y1 - f.y0);
        }
        ctx.strokeStyle = PAL.curb; ctx.lineWidth = 2 * U;
        ctx.strokeRect(f.x0 + U, f.y0 + U, f.x1 - f.x0 - 2 * U, f.y1 - f.y0 - 2 * U);
      }
      break;
    case 'pave':
      if (f.port && f.kind === 'rect') {
        drawShape(ctx, f, PAL.port);
        ctx.fillStyle = PAL.port1;
        for (let x = Math.ceil(f.x0 / 8) * 8; x < f.x1; x += 8) ctx.fillRect(x, f.y0, U, f.y1 - f.y0);
        for (let y = Math.ceil(f.y0 / 8) * 8; y < f.y1; y += 8) ctx.fillRect(f.x0, y, f.x1 - f.x0, U);
      } else if (f.pier) {
        drawShape(ctx, f, PAL.wood);
      } else if (f.stairs) {
        drawShape(ctx, f, PAL.stairs);
      } else if (f.paseo) {
        drawShape(ctx, f, PAL.paseo);
        drawShape(ctx, { ...f, width: f.width - 3 }, PAL.paseo1);
        drawShape(ctx, { ...f, width: f.width - 4 }, PAL.paseo);
<<<<<<< HEAD
      } else if (f.feria) {
        drawShape(ctx, f, PAL.paseo);
        drawShape(ctx, { ...f, width: f.width - 2 }, PAL.paseo1);
=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
      } else if (f.alley) {
        drawShape(ctx, f, PAL.port1);
      } else drawShape(ctx, f, PAL.walk);
      break;
    case 'road': {
      const w = f.width;
      if (f.hill) {
        drawShape(ctx, f, PAL.cobble);
        break; // los adoquines se pintan en texturize
      }
      drawShape(ctx, f, PAL.road);
      if (f.kind !== 'line') break;
      if (f.port) { // pistas del terminal: líneas amarillas de borde
        strokeOffset(ctx, f.pts, w / 2 - 0.8, PAL.portY, 2 * U);
        strokeOffset(ctx, f.pts, -(w / 2 - 0.8), PAL.portY, 2 * U);
        break;
      }
      strokeOffset(ctx, f.pts, w / 2 - 0.6, PAL.line, U);
      strokeOffset(ctx, f.pts, -(w / 2 - 0.6), PAL.line, U);
      ctx.save();
      if (f.avenue) {
        strokeOffset(ctx, f.pts, 2 * U, PAL.yline, U);
        strokeOffset(ctx, f.pts, -2 * U, PAL.yline, U);
      } else {
        ctx.setLineDash([2.5, 3.5]);
        strokeOffset(ctx, f.pts, 0, PAL.line, U);
      }
      ctx.restore();
      break;
    }
    case 'railway': drawShape(ctx, f, PAL.ballast); break;
    case 'funicular': drawShape(ctx, f, PAL.ballast1); break;
    default: break;
  }
}

function strokeOffset(ctx, pts, off, style, lw) {
  ctx.strokeStyle = style; ctx.lineWidth = lw;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const x = pts[i][0] - (dy / l) * off, y = pts[i][1] + (dx / l) * off;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
}

// ---------- Sombras (sol del noroeste: caen al sureste) ----------
function shadow(c, f) {
  if (f.type === 'building') {
    const h = f.h || 4, ox = Math.min(7, h * 0.3), oy = Math.min(6, h * 0.24);
    if (f.style === 'church') { c.beginPath(); c.moveTo(f.x0 + 13, f.y0); c.lineTo(f.x0 + 13 + 12, f.y0 + 10); c.lineTo(f.x0 + 13 + 14, f.y0 + 14); c.lineTo(f.x0 + 15, f.y0 + 4); c.closePath(); c.fill(); }
    c.beginPath();
    c.moveTo(f.x1, f.y0); c.lineTo(f.x1 + ox, f.y0 + oy); c.lineTo(f.x1 + ox, f.y1 + oy); c.lineTo(f.x0 + ox, f.y1 + oy); c.lineTo(f.x0, f.y1); c.lineTo(f.x0, f.y0); c.closePath(); c.fill();
  } else if (f.type === 'deco') {
    if (f.d === 'tree' || f.d === 'palm') { const r = f.canopy || 3; c.beginPath(); c.ellipse(f.x + r * 0.5, f.y + r * 0.42, r * 0.9, r * 0.85, 0, 0, Math.PI * 2); c.fill(); }
    else if (f.d === 'crane') {
      c.fillRect(f.x - 7 + 6, 160 + 5, 3, 95); c.fillRect(f.x + 7 + 6, 160 + 5, 3, 95);
      c.fillRect(f.x - 9 + 8, f.y - 6 + 6, 18, 10);
    } else if (f.d === 'ship') { c.fillRect(f.x - f.len / 2 + 6, f.y - f.wid / 2 + 6, f.len, f.wid); }
    else if (f.d === 'kiosk' || f.d === 'cart') { c.fillRect(f.x - 0.5, f.y - 0.5, 2.8, 2.4); }
    else if (f.d === 'lamp2') { c.fillRect(f.x, f.y, 0.6, 2.2); }
  } else if (f.type === 'tower' && f.heroes) {
    c.beginPath(); c.moveTo(f.x - 2, f.y - 2); c.lineTo(f.x + 12, f.y + 9); c.lineTo(f.x + 14, f.y + 11); c.lineTo(f.x + 2, f.y + 2); c.closePath(); c.fill();
    c.beginPath(); c.arc(f.x + 1.5, f.y + 1.5, 4.5, 0, Math.PI * 2); c.fill();
  } else if (f.type === 'rail') {
    c.fillRect(Math.min(f.pts[0][0], f.pts[1][0]), f.pts[0][1] + 0.4, Math.abs(f.pts[1][0] - f.pts[0][0]), 0.5);
  } else if (f.type === 'pave' && f.pier && f.kind === 'rect') {
    c.fillRect(f.x1, f.y0 + 1, 1.2, f.y1 - f.y0);
  }
}

// ---------- Texturas (por franjas de píxeles) ----------
const key = (h) => { const [r, g, b] = rgb(h); return (r << 16) | (g << 8) | b; };
const TEX = new Map();
const addT = (base, list) => TEX.set(key(base), list.map(([c, p]) => [rgb(c), p]));
addT(PAL.ground, [[PAL.parkHi, 0.04], [PAL.hill1, 0.06], ['#ffe066', 0.002], ['#ffffff', 0.002]]);
addT(PAL.park, [[PAL.parkHi, 0.08], [PAL.parkLo, 0.05], ['#ff7eb6', 0.004], ['#ffe066', 0.004], ['#ffffff', 0.003]]);
addT(PAL.sand, [[PAL.sand1, 0.1], ['#fff0b8', 0.05]]);
addT(PAL.road, [[PAL.road1, 0.05], [PAL.road2, 0.05]]);
addT(PAL.port, [[PAL.port1, 0.06], ['#d8dce2', 0.04]]);
addT(PAL.ballast, [[PAL.ballast1, 0.3], ['#bcb0a2', 0.18]]);
addT(PAL.wood, [['#b67a46', 0.12]]);
addT(PAL.walk, [['#efe4d0', 0.05]]);
const K = { hill: key(PAL.hill), sea: key(PAL.sea), cobble: key(PAL.cobble), stairs: key(PAL.stairs), ground: key(PAL.ground) };
const C = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, rgb(v)]));
const WALL = rgb('#efe0c2'), WALLD = rgb('#a89276'), WALLL = rgb('#fff4dc');

function texturize(R, d, cx, cy, ya, yb) {
  const n = R.size, ox = cx * n, oy = cy * n;
  const world = R.world;
  // altura en una rejilla de 1 m (con 1 m de borde) e interpolación bilineal por píxel
  let G = R._elevGrid;
  const gk = cx + ',' + cy;
  if (world.elev && (!G || G.k !== gk)) {
    const S = CHUNK + 3, a = new Float32Array(S * S), bx = cx * CHUNK - 1, by = cy * CHUNK - 1;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) a[j * S + i] = world.elev(bx + i, by + j);
    G = R._elevGrid = { k: gk, a, S, bx, by };
  }
  const elev = world.elev ? (X, Y) => {
    const fx = X - G.bx, fy = Y - G.by, i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, S = G.S, a = G.a;
    const k = j * S + i;
    return (a[k] * (1 - tx) + a[k + 1] * tx) * (1 - ty) + (a[k + S] * (1 - tx) + a[k + S + 1] * tx) * ty;
  } : null;
  // altura por píxel (cacheada por fila para el borde de terraza)
  let prevE = null;
  for (let y = ya; y < yb; y++) {
    const Y = (oy + y) / PXM;
    const rowE = new Float32Array(n);
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      const X = (ox + x) / PXM;
      const nz = NOISE[(((oy + y) & 255) << 8) | ((ox + x) & 255)];
      if (k === K.sea) {
        // Profundidad: celeste junto a la costa, azul profundo mar adentro; trama ordenada sin bloques.
        const depth = 400 - Y + 12 * Math.sin(X * 0.013) + 6 * Math.sin(X * 0.041 + Y * 0.02);
        const b = BAYER[((oy + y) & 3) * 4 + ((ox + x) & 3)] - 7.5;
        const v = depth + b * 0.7;
        const c = v < 10 ? C.sea2 : v < 40 ? C.sea1 : v < 150 ? C.sea : C.seaD;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
        // destellos y ondas fijas (los vivos los pone life.js)
        const wy = (oy + y) % 18, wx = (ox + x + Math.floor((oy + y) / 18) * 13) % 40;
        if (wy === 0 && wx < 7) { const w = c === C.sea2 ? C.foam : C.sea2; d[i] = w[0]; d[i + 1] = w[1]; d[i + 2] = w[2]; }
        else if (wy === 1 && wx > 1 && wx < 5) { const w = c === C.seaD ? C.sea : C.sea1 === c ? C.sea2 : C.sea1; d[i] = w[0]; d[i + 1] = w[1]; d[i + 2] = w[2]; }
        if (v < 2.5) { d[i] = C.foam[0]; d[i + 1] = C.foam[1]; d[i + 2] = C.foam[2]; }
        continue;
      }
      if (k === K.hill && elev) {
        // Terrazas: franjas de 3,5 m de altura con muro de piedra en el borde de abajo (hacia el mar).
        const e = elev(X, Y);
        rowE[x] = e;
        const band = Math.floor(e / 3.5);
        const eUp = elev(X, Y - 2.2 / PXM * 2);
        const bandUp = Math.floor(eUp / 3.5);
        let c = band % 2 ? C.hill : C.hill1;
        if (bandUp < band) c = WALLD; // sombra al pie del muro
        else if (Math.floor(elev(X, Y - 4 / PXM) / 3.5) < band) c = ((ox + x) >> 1) % 3 === 0 ? WALLD : WALL; // muro de piedra
        else if (Math.floor(elev(X, Y - 5 / PXM) / 3.5) < band) c = WALLL;
        else if (nz < 0.05) c = C.parkHi;
        else if (nz > 0.985) c = rgb(nz > 0.995 ? '#ff7eb6' : '#ffe066');
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
        continue;
      }
      if (k === K.cobble) {
        // Adoquines: piedras de ~0,5 m en hileras desfasadas.
        const px = ox + x, py = oy + y, row = Math.floor(py / 3), sx = (px + (row % 2) * 2) % 4, sy = py % 3;
        const c = sx === 0 || sy === 0 ? C.cobble1 : (sx === 1 && sy === 1) ? C.cobble2 : C.cobble;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
        continue;
      }
      if (k === K.stairs) {
        const py = oy + y, c = py % 4 === 0 ? C.stairs1 : py % 4 === 1 ? C.curb : C.stairs;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
        continue;
      }
      const list = TEX.get(k);
      if (!list) continue;
      let acc = 0;
      for (const [c, p] of list) { acc += p; if (nz < acc) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; break; } }
    }
    prevE = rowE;
  }
}

// ---------- Edificios ----------
function frame(P, X0, Y0, w, h, edge) { P.rect(X0, Y0, w, 1, edge); P.rect(X0, Y0 + h - 1, w, 1, edge); P.rect(X0, Y0, 1, h, edge); P.rect(X0 + w - 1, Y0, 1, h, edge); }

// Fachada (lado norte, mirando al mar): ventanas por piso, puerta, balcones y letreros.
function facade(P, X0, Y0, w, fh, wall, rnd, opt = {}) {
  const lo = shade(wall), hi = tint(wall, 0.35);
  P.rect(X0, Y0, w, fh, wall);
  P.rect(X0, Y0, w, 1, hi);
  P.rect(X0, Y0 + fh - 1, w, 1, lo);
  const floors = Math.max(1, Math.floor((fh - 2) / 5));
  for (let f = 0; f < floors; f++) {
    const wy = Y0 + 2 + f * 5;
    for (let x = X0 + 2; x + 3 < X0 + w - 1; x += 5) {
      if (opt.shop && f === floors - 1) continue;
      P.rect(x, wy, 3, 3, '#ffffff');
      P.rect(x + 1, wy + 1, 1, 2, rnd() < 0.15 ? '#ffe9a8' : '#7cc8f0');
      P.rect(x, wy + 1, 1, 2, '#bfe6ff');
      if (rnd() < 0.18) P.rect(x - 1, wy + 3, 5, 1, ['#ff5a7a', '#3ec6b8', '#ffd23f', '#2a2238'][Math.floor(rnd() * 4)]); // balcón o macetero
    }
  }
  if (opt.shop) { // vitrina y letrero de colores en la planta baja
    const sy = Y0 + fh - 4;
    P.rect(X0 + 1, sy, w - 2, 3, '#8fd8ff');
    for (let x = X0 + 1; x < X0 + w - 1; x += 6) P.rect(x, sy, 1, 3, lo);
    P.rect(X0 + 2, sy - 2, Math.min(w - 4, 14), 2, ['#ef3e4a', '#2a2238', '#3a86ff', '#ff8a3d', '#2ec27e'][Math.floor(rnd() * 5)]);
  } else if (w > 10) {
    const dx = X0 + 2 + Math.floor(rnd() * (w - 7));
    P.rect(dx, Y0 + fh - 4, 3, 3, '#7a4a2a'); P.rect(dx + 1, Y0 + fh - 4, 1, 1, '#ffd23f');
  }
}

function drawBuilding(P, f, rnd) {
  const X0 = P.X(f.x0), Y0 = P.Y(f.y0), X1 = P.X(f.x1), Y1 = P.Y(f.y1);
  const w = X1 - X0, h = Y1 - Y0;
  if (w < 3 || h < 3) return;
  switch (f.style) {
    case 'house': return house(P, f, X0, Y0, w, h, rnd);
    case 'container': return container(P, f, X0, Y0, w, h);
    case 'warehouse': return warehouse(P, f, X0, Y0, w, h, rnd);
    case 'armada': return armada(P, f, X0, Y0, w, h, rnd);
    case 'church': return church(P, f, X0, Y0, w, h);
    case 'palace': return palace(P, f, X0, Y0, w, h, rnd);
    case 'liftStation': return liftStation(P, f, X0, Y0, w, h);
    case 'station': return trainStation(P, X0, Y0, w, h);
    case 'office': return aduana(P, X0, Y0, w, h);
<<<<<<< HEAD
    case 'congreso': return congreso(P, X0, Y0, w, h);
=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
    default: return planBuilding(P, f, X0, Y0, w, h, rnd);
  }
}

function house(P, f, X0, Y0, w, h, rnd) {
  const wall = WALLS[f.tone % WALLS.length];
  const fh = Math.max(7, Math.min(Math.floor(h * 0.55), Math.round((f.h || 6) * PXM * 0.5)));
  facade(P, X0, Y0, w, fh, wall, rnd);
  const ry = Y0 + fh, rh = h - fh;
  if (rh < 3) return;
  const roof = ROOFS[(f.tone * 3 + f.roof) % ROOFS.length];
  const hi = tint(roof, 0.28), lo = shade(roof);
  const kind = f.roof;
  if (kind === 1 && w > 14 && rh > 10) {
    // azotea con baldosas, maceteros, ropa tendida y a veces un gato
    P.rect(X0, ry, w, rh, '#e8d8c0');
    for (let y = ry + 1; y < ry + rh - 1; y += 3) P.rect(X0 + 1, y, w - 2, 1, '#d6c2a6');
    frame(P, X0, ry, w, rh, '#b49c80');
    for (let k = 0; k < 3; k++) { const px = X0 + 2 + Math.floor(rnd() * (w - 5)), py = ry + 2 + Math.floor(rnd() * (rh - 5)); P.rect(px, py, 3, 3, '#b8562e'); P.rect(px, py, 2, 2, '#3fae4a'); P.px(px + 1, py, ['#ff7eb6', '#ffd23f', '#ef3e4a'][k % 3]); }
    if (rh > 12) { const ly = ry + Math.floor(rh / 2); P.rect(X0 + 2, ly, w - 4, 1, '#ffffff'); for (let x = X0 + 3; x < X0 + w - 4; x += 3) P.rect(x, ly + 1, 2, 2 + Math.floor(rnd() * 2), ['#ef3e4a', '#3a86ff', '#ffd23f', '#ffffff', '#2ec27e', '#ff7eb6'][Math.floor(rnd() * 6)]); }
    if (rnd() < 0.25) { const cx = X0 + 3 + Math.floor(rnd() * (w - 7)), cy = ry + rh - 4; P.rect(cx, cy, 3, 2, rnd() < 0.5 ? '#ff9f43' : '#2a2238'); P.px(cx + 3, cy, '#ff9f43'); }
    return;
  }
  if (kind === 2) {
    // techo a dos aguas con cumbrera este-oeste
    const mid = ry + Math.floor(rh / 2);
    P.rect(X0, ry, w, mid - ry, hi); P.rect(X0, mid, w, ry + rh - mid, lo);
    for (let x = X0 + 1; x < X0 + w - 1; x += 2) { P.rect(x, ry, 1, mid - ry, roof); P.rect(x, mid, 1, ry + rh - mid, shade(lo)); }
    P.rect(X0, mid - 1, w, 1, tint(roof, 0.5));
  } else {
    // calamina pintada: canaletas perpendiculares a la fachada; a veces con parches de óxido
    P.rect(X0, ry, w, rh, roof);
    for (let x = X0 + 1; x < X0 + w; x += 2) P.rect(x, ry, 1, rh, lo);
    P.rect(X0, ry, w, 1, hi);
    if (kind === 3) for (let k = 0; k < 3; k++) { const px = X0 + Math.floor(rnd() * (w - 4)), py = ry + Math.floor(rnd() * (rh - 3)); P.rect(px, py, 4, 3, k % 2 ? '#b8662e' : '#9aa6b4'); }
  }
  frame(P, X0, ry, w, rh, shade(lo));
  if (w > 9 && rnd() < 0.55) { const cx = X0 + 2 + Math.floor(rnd() * (w - 5)), cy = ry + 1 + Math.floor(rnd() * Math.max(1, rh - 4)); P.rect(cx + 1, cy + 1, 3, 3, '#3a2a2a'); P.rect(cx, cy, 3, 3, '#e8e0d0'); P.px(cx + 1, cy + 1, '#4a3a3a'); } // chimenea
  if (rnd() < 0.3) { const tx = X0 + 1 + Math.floor(rnd() * (w - 5)), ty = ry + 1 + Math.floor(rnd() * Math.max(1, rh - 5)); P.rect(tx, ty, 4, 4, '#2a6ab8'); P.rect(tx, ty, 4, 1, '#6aa8f0'); } // estanque azul
}

function planBuilding(P, f, X0, Y0, w, h, rnd) {
  const wall = PLAN[f.tone % PLAN.length];
  const tower = f.style === 'tower';
  const fh = Math.max(10, Math.min(Math.floor(h * (tower ? 0.6 : 0.5)), Math.round((f.h || 10) * PXM * 0.4)));
  // la fachada mira a la calle: al norte en la franja 'n'... (Errázuriz) y también al norte en 's' (Blanco)
  if (tower) {
    P.rect(X0, Y0, w, fh, '#7ab8e8');
    for (let y = Y0; y < Y0 + fh; y += 3) P.rect(X0, y, w, 1, '#a8d8ff');
    for (let x = X0; x < X0 + w; x += 4) P.rect(x, Y0, 1, fh, '#4a7aa8');
    P.rect(X0, Y0, w, 1, '#e8f6ff');
  } else facade(P, X0, Y0, w, fh, wall, rnd, { shop: f.shop });
  const ry = Y0 + fh, rh = h - fh;
  if (rh < 3) return;
  if (f.style === 'mansard') {
    // techo mansarda de pizarra con lucarnas
    P.rect(X0, ry, w, rh, '#4a5a78');
    P.rect(X0 + 2, ry + 2, w - 4, rh - 4, '#6a7c9c');
    for (let y = ry + 3; y < ry + rh - 2; y += 2) P.rect(X0 + 2, y, w - 4, 1, '#5e7090');
    for (let x = X0 + 3; x + 3 < X0 + w - 2; x += 6) { P.rect(x, ry, 3, 3, '#ffffff'); P.px(x + 1, ry + 1, '#7cc8f0'); }
    P.rect(X0 + 2, ry + 2, w - 4, 1, '#9cb0d0');
    frame(P, X0, ry, w, rh, '#2a3448');
    return;
  }
  const base = tower ? '#d8e2ea' : tint(wall, 0.45), lo = shade(base), hi = tint(base, 0.4);
  P.rect(X0, ry, w, rh, lo);
  P.rect(X0 + 1, ry + 1, w - 2, rh - 2, base);
  P.rect(X0 + 1, ry + 1, w - 2, 1, hi);
  P.rect(X0 + 2, ry + 2, w - 4, 1, lo); P.rect(X0 + 2, ry + 2, 1, rh - 4, lo);
  if (w > 12 && rh > 10) {
    const nItems = 2 + Math.floor(rnd() * 3) + Math.floor((w * rh) / 2500);
    for (let k = 0; k < nItems; k++) {
      const bx = X0 + 4 + Math.floor(rnd() * Math.max(1, w - 14)), by = ry + 4 + Math.floor(rnd() * Math.max(1, rh - 12));
      const v = rnd();
      if (v < 0.3) { P.rect(bx + 1, by + 1, 6, 6, '#3a3a48'); P.ellipseM(0, 0, 0, 0, () => null); P.rect(bx, by, 6, 6, '#eef2f6'); P.rect(bx + 1, by + 1, 4, 1, '#ffffff'); } // estanque
      else if (v < 0.55) { for (let j = 0; j < 3; j++) { P.rect(bx + j * 5, by, 4, 4, '#e8e8f0'); P.rect(bx + j * 5 + 1, by + 1, 2, 2, '#7a7a88'); } } // aires
      else if (v < 0.8) { for (let j = 0; j < 3; j++) { P.rect(bx + j * 5, by, 4, 7, '#2a4a8a'); P.rect(bx + j * 5, by, 4, 1, '#8ab8ff'); for (let yy = by + 2; yy < by + 7; yy += 2) P.rect(bx + j * 5, yy, 4, 1, '#3a64b0'); } } // paneles
      else { P.rect(bx, by, 10, 7, '#c98a52'); for (let yy = by; yy < by + 7; yy += 2) P.rect(bx, yy, 10, 1, '#b67a46'); P.rect(bx + 2, by + 1, 4, 4, ['#ef3e4a', '#3ec6b8', '#ffd23f'][Math.floor(rnd() * 3)]); } // terraza con quitasol
    }
  }
}

function container(P, f, X0, Y0, w, h) {
  const base = CONT[f.tone % CONT.length];
  const lvl = Math.round((f.h || 2.6) / 2.6);
  const top = lvl >= 3 ? tint(base, 0.22) : lvl === 2 ? tint(base, 0.1) : base;
  P.rect(X0, Y0, w, h, shade(base));
  P.rect(X0 + 1, Y0 + 1, w - 2, h - 2, top);
  const along = w >= h;
  if (along) for (let x = X0 + 2; x < X0 + w - 1; x += 2) P.rect(x, Y0 + 1, 1, h - 2, shade(top));
  else for (let y = Y0 + 2; y < Y0 + h - 1; y += 2) P.rect(X0 + 1, y, w - 2, 1, shade(top));
  P.rect(X0 + 1, Y0 + 1, w - 2, 1, tint(top, 0.4));
  P.px(X0 + 1, Y0 + 1, '#ffffff'); P.px(X0 + w - 2, Y0 + 1, '#ffffff');
  if (f.jump) { for (let x = X0; x < X0 + w; x++) if (Math.floor(x / 3) % 2) { P.px(x, Y0, '#ffd23f'); P.px(x, Y0 + h - 1, '#ffd23f'); } }
}

function warehouse(P, f, X0, Y0, w, h, rnd) {
  const roofs = [['#e8eef4', '#c4ccd6'], ['#ff8a5c', '#d8643a'], ['#6ab0e8', '#4a88c4']];
  const [a, b] = roofs[f.tone % roofs.length];
  const fh = 8;
  P.rect(X0, Y0, w, fh, '#f0ece0');
  for (let x = X0 + 4; x + 12 < X0 + w; x += 20) { P.rect(x, Y0 + 2, 12, fh - 2, '#5a6476'); for (let y = Y0 + 3; y < Y0 + fh; y += 2) P.rect(x, y, 12, 1, '#6e788a'); }
  P.rect(X0 + 2, Y0 + 1, Math.min(w - 4, 40), 1, '#3a86ff');
  P.rect(X0, Y0 + fh, w, h - fh, a);
  for (let x = X0; x < X0 + w; x += 2) P.rect(x, Y0 + fh, 1, h - fh, b);
  for (let y = Y0 + fh + 6; y < Y0 + h - 4; y += 14) P.rect(X0 + 3, y, w - 6, 2, '#bfeaff'); // tragaluces
  frame(P, X0, Y0 + fh, w, h - fh, shade(b));
  P.rect(X0, Y0 + fh, w, 1, '#ffffff');
}

function armada(P, f, X0, Y0, w, h, rnd) {
  // Edificio de la Armada (ex Intendencia): fachada gris perla con columnas, mansarda de pizarra y torre del reloj.
  const fh = Math.floor(h * 0.45);
  P.rect(X0, Y0, w, fh, '#e4e2dc');
  P.rect(X0, Y0, w, 2, '#ffffff');
  for (let x = X0 + 3; x < X0 + w - 3; x += 6) { P.rect(x, Y0 + 3, 2, fh - 5, '#c8c4bc'); P.rect(x + 2, Y0 + 4, 3, 4, '#7cc8f0'); P.rect(x + 2, Y0 + 10, 3, 4, '#7cc8f0'); if (fh > 20) P.rect(x + 2, Y0 + 16, 3, 4, '#7cc8f0'); }
  const cx = X0 + Math.floor(w / 2);
  P.rect(cx - 6, Y0 + fh - 7, 12, 7, '#6a5a4a'); P.rect(cx - 5, Y0 + fh - 6, 10, 6, '#8a6a4a');
  P.rect(X0, Y0 + fh - 1, w, 1, '#9a968e');
  const ry = Y0 + fh, rh = h - fh;
  P.rect(X0, ry, w, rh, '#4e6286');
  P.rect(X0 + 3, ry + 2, w - 6, rh - 4, '#7088b0');
  for (let y = ry + 3; y < ry + rh - 2; y += 2) P.rect(X0 + 3, y, w - 6, 1, '#6278a0');
  for (let x = X0 + 5; x < X0 + w - 6; x += 9) { P.rect(x, ry + 1, 4, 4, '#f4f2ec'); P.rect(x + 1, ry + 2, 2, 2, '#7cc8f0'); }
  // torre del reloj al centro, con cúpula verde cobre
  const ty = ry + Math.floor(rh / 2);
  P.rect(cx - 9, ty - 9, 18, 18, '#d8d4cc');
  P.ellipseM(0, 0, 0, 0, () => null);
  for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const dd = x * x + y * y; if (dd <= 64) P.px(cx + x, ty + y, dd > 49 ? '#2e7a6a' : x + y < -4 ? '#8ee0c8' : x + y < 4 ? '#5cc0a4' : '#3e9a82'); }
  P.rect(cx - 1, ty - 1, 2, 2, '#ffd23f');
  frame(P, X0, ry, w, rh, '#26304a');
}

function church(P, f, X0, Y0, w, h) {
  // Iglesia Luterana de Cerro Concepción: muros crema, techo de zinc gris y aguja alta al norte.
  P.rect(X0, Y0, w, h, '#fff1c8');
  P.rect(X0 + 2, Y0 + 12, w - 4, h - 14, '#a8b4c4');
  const mid = X0 + Math.floor(w / 2);
  P.rect(X0 + 2, Y0 + 12, mid - X0 - 2, h - 14, '#c8d2de');
  for (let y = Y0 + 13; y < Y0 + h - 2; y += 2) P.rect(X0 + 2, y, w - 4, 1, '#98a4b6');
  P.rect(mid - 1, Y0 + 12, 2, h - 14, '#e8eef6');
  // torre con aguja
  P.rect(mid - 7, Y0, 14, 12, '#ffe9b0');
  for (let y = 0; y < 12; y++) for (let x = -6; x <= 6; x++) { const k = Math.abs(x) + Math.abs(y - 6); if (k <= 6) P.px(mid + x, Y0 + y, x < 0 ? '#5a6a84' : '#3a4862'); }
  P.px(mid, Y0 + 6, '#ffd23f'); P.px(mid, Y0 + 5, '#ffd23f');
  frame(P, X0, Y0, w, h, '#b89a6a');
}

function palace(P, f, X0, Y0, w, h, rnd) {
  // Palacio Baburizza: art nouveau verde agua y crema, torreón redondo y mansarda.
  const fh = Math.floor(h * 0.4);
  facade(P, X0, Y0, w, fh, '#bfe8d8', rnd);
  P.rect(X0, Y0 + fh, w, h - fh, '#5a6c8a');
  for (let y = Y0 + fh + 2; y < Y0 + h - 1; y += 2) P.rect(X0 + 1, y, w - 2, 1, '#6a7e9e');
  frame(P, X0, Y0 + fh, w, h - fh, '#2a3448');
  const tx = X0 + 10, ty = Y0 + fh + 8;
  for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const dd = x * x + y * y; if (dd <= 64) P.px(tx + x, ty + y, dd > 49 ? '#2e5a4a' : x + y < 0 ? '#7ad0b0' : '#4aa888'); }
  P.px(tx, ty, '#ffd23f');
}

<<<<<<< HEAD
function congreso(P, X0, Y0, w, h) {
  // Congreso Nacional: dos torres de hormigón claro con franjas de vidrio azul, unidas por un gran
  // pórtico vidriado en arco; al frente (norte) una explanada con mástiles y jardineras con flores.
  const ex = Math.floor(h * 0.24);                       // explanada hacia Pedro Montt
  P.rect(X0, Y0, w, ex, '#f3ead8');
  for (let x = X0; x < X0 + w; x += 24) P.rect(x, Y0, 2, ex, '#e2d6bc');
  for (let y = Y0 + 10; y < Y0 + ex; y += 24) P.rect(X0, y, w, 2, '#e2d6bc');
  const FL = ['#ff6fa8', '#ffd23f', '#ffffff', '#c86bff', '#ff8a3d'];
  for (let x = X0 + 18, i = 0; x < X0 + w - 60; x += 96, i++) {   // jardineras con flores
    const y = Y0 + ex - 22;
    P.rect(x, y, 56, 16, '#9a7650'); P.rect(x + 2, y + 2, 52, 12, '#4fae4a');
    for (let k = 0; k < 18; k++) { const fx = x + 4 + ((k * 13 + i * 7) % 48), fy = y + 4 + ((k * 5) % 8); P.rect(fx, fy, 2, 2, FL[(i + k) % 5]); }
  }
  for (let x = X0 + 60; x < X0 + w - 40; x += 96) {        // mástiles con bandera chilena
    P.rect(x, Y0 + 6, 2, 34, '#7a7a8a'); P.rect(x - 1, Y0 + 38, 4, 3, '#4a4a5a');
    P.rect(x + 2, Y0 + 6, 8, 6, '#2a5ad8'); P.rect(x + 5, Y0 + 8, 2, 2, '#ffffff');
    P.rect(x + 10, Y0 + 6, 16, 6, '#ffffff'); P.rect(x + 2, Y0 + 12, 24, 6, '#e8323c');
  }
  const by = Y0 + ex, bh = h - ex, wing = Math.floor(w * 0.34);
  for (const x of [X0, X0 + w - wing]) {
    P.rect(x, by, wing, bh, '#b4b9c2');
    P.rect(x + 4, by + 4, wing - 8, bh - 8, '#eef0f4');
    for (let y = by + 18; y < by + bh - 16; y += 30) {    // losas y franjas de vidrio
      P.rect(x + 10, y, wing - 20, 14, '#3f80d0'); P.rect(x + 10, y, wing - 20, 3, '#a6d8ff');
      for (let xx = x + 10; xx < x + wing - 10; xx += 22) P.rect(xx, y, 2, 14, '#dfe8f2');
    }
    const cx = x + Math.floor(wing / 2);                  // equipos en la azotea
    P.rect(cx - 40, by + bh - 34, 80, 22, '#c4c9d1'); P.rect(cx - 34, by + bh - 30, 18, 14, '#8a92a0'); P.rect(cx + 16, by + bh - 30, 18, 14, '#8a92a0');
    P.rect(x + 4, by + 4, wing - 8, 2, '#ffffff');
    frame(P, x, by, wing, bh, '#5a6474');
  }
  const mx = X0 + wing, mw = w - 2 * wing, py = by + 20, ph = bh - 40;
  P.rect(mx, by + 8, mw, bh - 16, '#d8dce4');              // pórtico vidriado
  P.rect(mx + 10, py, mw - 20, ph, '#7cc4f2');
  for (let x = mx + 10; x < mx + mw - 10; x += 26) P.rect(x, py, 2, ph, '#e8f6ff');
  for (let y = py; y < py + ph; y += 26) P.rect(mx + 10, y, mw - 20, 2, '#e8f6ff');
  const ax = mx + Math.floor(mw / 2), ar = Math.floor(mw / 2) - 14;   // arco
  for (let t = 0; t < 180; t++) { const r = t * Math.PI / 180; P.rect(Math.round(ax - Math.cos(r) * ar), Math.round(py + ph - Math.sin(r) * Math.min(ar, ph - 6)), 3, 3, '#ffffff'); }
  frame(P, mx + 10, py, mw - 20, ph, '#2e5a8a');
  for (let i = 0; i < 4; i++) P.rect(mx + 6, by + 2 + i * 4, mw - 12, 2, i & 1 ? '#e6e2da' : '#ffffff');   // escalinata
}

=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
function liftStation(P, f, X0, Y0, w, h) {
  P.rect(X0, Y0, w, h, '#c0392b');
  for (let y = Y0 + 1; y < Y0 + h - 1; y += 2) P.rect(X0 + 1, y, w - 2, 1, '#e0564a');
  P.rect(X0 + 2, Y0 + 2, w - 4, 3, '#fff1c8');
  frame(P, X0, Y0, w, h, '#6a1a14');
}

function trainStation(P, X0, Y0, w, h) {
  P.rect(X0, Y0, w, h, '#fff1d6');
  P.rect(X0, Y0 + 2, w, h - 2, '#2e9e6e');
  for (let x = X0; x < X0 + w; x += 2) P.rect(x, Y0 + 2, 1, h - 2, '#248a5e');
  P.rect(X0 + Math.floor(w / 2) - 3, Y0, 6, 4, '#ffffff'); P.px(X0 + Math.floor(w / 2), Y0 + 1, '#2a2238');
  frame(P, X0, Y0, w, h, '#1a5a3e');
}

function aduana(P, X0, Y0, w, h) {
  // Edificio de la Aduana: rosado colonial con techo de tejas.
  const fh = Math.floor(h * 0.3);
  P.rect(X0, Y0, w, fh, '#f7b2c0');
  for (let x = X0 + 3; x < X0 + w - 3; x += 7) { P.rect(x, Y0 + 3, 3, fh - 6, '#ffffff'); P.rect(x + 1, Y0 + 4, 1, fh - 8, '#7cc8f0'); }
  P.rect(X0, Y0, w, 1, '#ffd6e0');
  const ry = Y0 + fh, rh = h - fh, mid = X0 + Math.floor(w / 2);
  P.rect(X0, ry, mid - X0, rh, '#e0744a'); P.rect(mid, ry, X0 + w - mid, rh, '#b8502e');
  for (let y = ry + 1; y < ry + rh; y += 3) { P.rect(X0, y, mid - X0, 1, '#c85e38'); P.rect(mid, y, X0 + w - mid, 1, '#9a4024'); }
  P.rect(mid - 1, ry, 2, rh, '#ff9a6a');
  frame(P, X0, ry, w, rh, '#7a2a14');
}

// ---------- Grúas, barco, muelles y vías ----------
function crane(P, f) {
  // Grúa pórtico (STS): patas, dos vigas que salen sobre el barco, cabina y sala de máquinas.
  const x = f.x, legY0 = 200, legY1 = 224;
  const col = f.seed % 220 < 110 ? ['#ff8a3d', '#d8642a'] : ['#3a86ff', '#2552b8'];
  for (const dx of [-7, 7]) {
    P.lineM(x + dx - 0.6, 158, x + dx - 0.6, 246, 1.1, col[1]);
    P.lineM(x + dx + 0.4, 158, x + dx + 0.4, 246, 0.5, col[0]);
  }
  for (const yy of [160, 176, 190, 238, 246]) P.lineM(x - 7.5, yy, x + 7.5, yy, 0.7, col[0]);
  for (let yy = 160; yy < 246; yy += 8) { P.lineM(x - 7, yy, x + 7, yy + 8, 0.3, '#ffffff'); }
  // patas en los rieles
  for (const dx of [-7, 7]) for (const yy of [legY0, legY1]) { P.rectM(x + dx - 1.4, yy - 1.4, x + dx + 1.4, yy + 1.4, '#2a2238'); P.rectM(x + dx - 1, yy - 1, x + dx + 1, yy + 1, col[0]); }
  // sala de máquinas y cabina
  P.rectM(x - 6, 204, x + 6, 216, '#2a2238'); P.rectM(x - 5.5, 204.5, x + 5.5, 215.5, '#f4f2ec');
  P.rectM(x - 5.5, 204.5, x + 5.5, 205.2, '#ffffff');
  P.rectM(x - 3, 207, x + 3, 213, col[0]);
  P.rectM(x + 1, 180, x + 4, 184, '#2a2238'); P.rectM(x + 1.4, 180.4, x + 3.6, 183.6, '#bfeaff');
  P.rectM(x - 1, 156, x + 1, 158, '#ffd23f');
}

function ship(P, f) {
  const x0 = f.x - f.len / 2, x1 = f.x + f.len / 2, y0 = f.y - f.wid / 2, y1 = f.y + f.wid / 2;
  // casco con proa en punta al oriente
  P.ellipseM(0, 0, 0, 0, () => null);
  const X0 = P.X(x0), X1 = P.X(x1), Y0 = P.Y(y0), Y1 = P.Y(y1);
  const midY = (Y0 + Y1) / 2, half = (Y1 - Y0) / 2, bow = 30 * PXM;
  for (let X = Math.max(0, X0); X <= Math.min(P.n - 1, X1); X++) {
    const t = X > X1 - bow ? (X1 - X) / bow : 1;
    const hw = half * Math.sqrt(Math.max(0, t));
    for (let Y = Math.max(0, Math.floor(midY - hw)); Y <= Math.min(P.n - 1, Math.ceil(midY + hw)); Y++) {
      const e = Math.min(Y - (midY - hw), midY + hw - Y);
      P.px(X, Y, e < 2 ? '#ef3e4a' : e < 5 ? '#2a3a6a' : '#3a4c84');
    }
  }
  // contenedores en cubierta
  const cy0 = y0 + 6, cy1 = y1 - 6;
  for (let xx = x0 + 70; xx < x1 - 40; xx += 13.2) {
    if (Math.abs(xx - (x0 + 120)) < 8) continue;
    if (P.X(xx + 13) < 0 || P.X(xx) > P.n) continue;
    for (let yy = cy0; yy < cy1 - 2; yy += 2.7) {
      if (P.Y(yy + 3) < 0 || P.Y(yy) > P.n) continue;
      const tone = Math.floor(hash2(xx, yy) * CONT.length);
      container(P, { tone, h: 2.6 * (1 + Math.floor(hash2(yy, xx) * 3)) }, P.X(xx), P.Y(yy), Math.round(12.6 * PXM), Math.round(2.5 * PXM));
    }
  }
  // puente de mando (popa, al poniente)
  P.rectM(x0 + 22, y0 + 5, x0 + 50, y1 - 5, '#2a2238');
  P.rectM(x0 + 22.5, y0 + 5.5, x0 + 49.5, y1 - 5.5, '#ffffff');
  for (let yy = y0 + 8; yy < y1 - 7; yy += 3) P.rectM(x0 + 46, yy, x0 + 48.5, yy + 1.6, '#5aa6cc');
  P.rectM(x0 + 28, f.y - 4, x0 + 36, f.y + 4, '#ef3e4a'); P.rectM(x0 + 28, f.y - 4, x0 + 36, f.y - 2.5, '#2a2238'); // chimenea
  P.rectM(x0 + 6, f.y - 8, x0 + 16, f.y + 8, '#c8ccd4');
  // nombre del barco
  for (let k = 0; k < 10; k++) P.rectM(x1 - 60 + k * 2.2, y0 + 1.2, x1 - 59 + k * 2.2, y0 + 2.2, '#ffffff');
}

function pierPaint(P, f) {
  if (f.kind !== 'rect') return;
  const X0 = P.X(f.x0), Y0 = P.Y(f.y0), X1 = P.X(f.x1), Y1 = P.Y(f.y1);
  if (f.type === 'pier') { // borde del malecón con defensas de neumático
    P.rect(X0, Y0, X1 - X0, Y1 - Y0, '#8a8e96');
    P.rect(X0, Y0, X1 - X0, 2, '#ffd23f');
    for (let x = X0 + 6; x < X1; x += 40) { P.rect(x, Y0 - 3, 4, 4, '#20202a'); P.rect(x + 1, Y0 - 2, 2, 2, '#3a3a48'); }
    return;
  }
  if (f.pier) { // Muelle Prat: tablones con barandas blancas
    P.rect(X0, Y0, X1 - X0, Y1 - Y0, PAL.wood);
    for (let y = Y0; y < Y1; y += 3) P.rect(X0, y, X1 - X0, 1, '#a86e3c');
    for (let y = Y0; y < Y1; y += 3) if (y % 9 === 0) P.rect(X0 + Math.floor((X1 - X0) / 2), y, 1, 3, '#8f5a30');
    P.rect(X0, Y0, 2, Y1 - Y0, '#ffffff'); P.rect(X1 - 2, Y0, 2, Y1 - Y0, '#ffffff');
    for (let y = Y0; y < Y1; y += 8) { P.rect(X0, y, 2, 1, '#2a2238'); P.rect(X1 - 2, y, 2, 1, '#2a2238'); }
    P.rect(X0, Y0, X1 - X0, 3, '#ffffff');
  } else if (f.stairs) {
    // escalera con barandas, peldaños y maceteros
    const [a, b] = [f.pts[0], f.pts[f.pts.length - 1]];
    for (let i = 0; i < f.pts.length - 1; i++) {
      const [ax, ay] = f.pts[i], [bx, by] = f.pts[i + 1];
      const L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
      for (let s = 0; s < L; s += 0.9) {
        const x = ax + ((bx - ax) * s) / L, y = ay + ((by - ay) * s) / L;
        for (const side of [-1, 1]) P.rect(P.X(x + nx * side * (f.width / 2 - 0.2)), P.Y(y + ny * side * (f.width / 2 - 0.2)), 2, 2, '#fffdf4');
        if (Math.floor(s / 0.9) % 5 === 0) for (const side of [-1, 1]) { const px = P.X(x + nx * side * (f.width / 2 + 0.8)), py = P.Y(y + ny * side * (f.width / 2 + 0.8)); P.rect(px, py, 3, 3, '#c0603a'); P.rect(px, py, 2, 2, '#3fae4a'); P.px(px, py, ['#ff7eb6', '#ffd23f', '#ef3e4a', '#ffffff'][Math.floor(s) % 4]); }
      }
    }
    void a; void b;
  }
}

function railPaint(P, f) {
  if (f.type === 'railway') {
    const [a, b] = f.pts, y = a[1], xa = Math.max(Math.min(a[0], b[0]), P.ox - 2), xb = Math.min(Math.max(a[0], b[0]), P.ox + CHUNK + 2);
    for (let x = Math.floor(xa / 0.67) * 0.67; x < xb; x += 0.67) P.rectM(x, y - 1.4, x + 2 * U, y + 1.4, '#7a5234');
    P.rectM(xa, y - 0.8, xb, y - 0.8 + U, '#eef2f8'); P.rectM(xa, y + 0.8 - U, xb, y + 0.8, '#eef2f8');
    P.rectM(xa, y - 0.8 + U, xb, y - 0.8 + 2 * U, '#8a94a4'); P.rectM(xa, y + 0.8, xb, y + 0.8 + U, '#8a94a4');
    // catenaria: postes cada 30 m
    for (let x = Math.ceil(xa / 30) * 30; x < xb; x += 30) { P.rectM(x, y - 2.4, x + 0.4, y + 2.4, '#5a6476'); P.rectM(x - 0.2, y - 2.4, x + 0.6, y - 2, '#2a2238'); }
  } else if (f.type === 'funicular') {
    const [a, b] = f.pts, x = a[0], ya = Math.min(a[1], b[1]), yb = Math.max(a[1], b[1]);
    for (let y = ya; y < yb; y += 1) P.rectM(x - 2, y, x + 2, y + 2 * U, '#8f5a30');
    for (const dx of [-1.2, 1.2]) { P.rectM(x + dx - U, ya, x + dx + U, yb, '#eef2f8'); }
    P.rectM(x - 0.3, ya, x + 0.3, yb, '#5a6476'); // cable
  } else if (f.type === 'rail') { // reja de fierro verde con postes blancos
    const [a, b] = f.pts, y = a[1], xa = Math.max(Math.min(a[0], b[0]), P.ox - 1), xb = Math.min(Math.max(a[0], b[0]), P.ox + CHUNK + 1);
    if (xb <= xa) return;
    P.rectM(xa, y - 0.4, xb, y + 0.4, '#1f8a5a');
    P.rectM(xa, y - 0.4, xb, y - 0.4 + U, '#5ee0a0');
    for (let x = Math.ceil(xa / 2.5) * 2.5; x < xb; x += 2.5) P.rectM(x, y - 0.6, x + 2 * U, y + 0.6, '#ffffff');
  }
}

function monument(P, f) {
  // Monumento a los Héroes de Iquique: base escalonada de piedra, columna y figura de bronce.
  P.ellipseM(f.x, f.y, f.r + 2, f.r + 2, (nx, ny, d) => (d > 0.86 ? '#b8ab98' : d > 0.7 ? '#d8ccb8' : null));
  P.rectM(f.x - 4.5, f.y - 4.5, f.x + 4.5, f.y + 4.5, '#8a7e6e');
  P.rectM(f.x - 4, f.y - 4, f.x + 4, f.y + 4, '#e8dcc8');
  P.rectM(f.x - 3, f.y - 3, f.x + 3, f.y + 3, '#cfc2ac');
  P.rectM(f.x - 2, f.y - 2, f.x + 2, f.y + 2, '#f4ead8');
  P.ellipseM(f.x, f.y, 1.4, 1.4, (nx, ny, d) => (d > 0.7 ? '#7a5a2a' : nx + ny < 0 ? '#e8b850' : '#b88a30'));
  for (const [dx, dy] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) P.rectM(f.x + dx - 0.5, f.y + dy - 0.5, f.x + dx + 0.5, f.y + dy + 0.5, '#b88a30');
}

function muelleArch(P, f) {
  // Pórtico de entrada al Muelle Prat
  P.rectM(f.x - 12, f.y - 1.5, f.x + 12, f.y + 1.5, '#2a2238');
  P.rectM(f.x - 11.5, f.y - 1, f.x + 11.5, f.y + 1, '#ffffff');
  for (let k = 0; k < 9; k++) P.rectM(f.x - 10 + k * 2.4, f.y - 0.5, f.x - 9 + k * 2.4, f.y + 0.5, k % 2 ? '#3a86ff' : '#ef3e4a');
  P.rectM(f.x - 12.5, f.y - 2, f.x - 10.5, f.y + 2, '#5a6476'); P.rectM(f.x + 10.5, f.y - 2, f.x + 12.5, f.y + 2, '#5a6476');
}

function paint(P, f) {
  const rnd = seeded(f);
  if (f.type === 'building') return drawBuilding(P, f, rnd);
  if (f.type === 'tower') { if (f.heroes) monument(P, f); return; }
  if (f.type === 'rail' || f.type === 'railway' || f.type === 'funicular') return railPaint(P, f);
  if (f.type === 'pier' || f.type === 'pave') return pierPaint(P, f);
  if (f.type === 'deco') {
    if (f.d === 'crane') return crane(P, f);
    if (f.d === 'ship') return ship(P, f);
    if (f.d === 'arch') return muelleArch(P, f);
  }
}
function seeded(f) { let s = hash2(f.bb[0] * 1.37, f.bb[1] * 2.11) || 0.5; return () => { s = (s * 9301 + 0.49297) % 1; return s; }; }

function sprite(f) {
  if (f.type !== 'deco') return null;
  switch (f.d) {
    case 'tree': return treeSprite(f.sp || 'platano', f.canopy || 3, PXM, f.v ?? Math.floor(hash2(f.x, f.y) * 3));
    case 'palm': return treeSprite('palm', f.canopy || 3.4, PXM, Math.floor(hash2(f.x, f.y) * 3));
    case 'lamp2': return lamp2Sprite();
    case 'bollard': return bollardSprite();
    case 'bench': return benchSprite();
    case 'awning': return awningSprite(f.c, f.up);
    case 'cart': return cartSprite(f.c);
    case 'kiosk': return kioskSprite(f.c);
    case 'telescope': return telescopeSprite();
    case 'boom': return boomSprite();
    case 'reefer': return reeferSprite();
    case 'rowboat': return rowboatSprite(f.c);
    case 'mural': return muralSprite(f.seed);
<<<<<<< HEAD
    case 'stall': return stallSprite(f.c);
=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
    case 'car': return carSprite(f.c, f.vert);
    case 'flowers': return flowerbed(Math.round(f.w * PXM), Math.round(f.h * PXM), f.seed || 0, f.round !== false);
    default: return null;
  }
}

const ORDER = (f) => {
  if (f.type === 'railway' || f.type === 'funicular' || f.type === 'pier' || (f.type === 'pave')) return 0;
  if (f.type === 'deco' && f.d === 'ship') return 1;
  if (f.type === 'building') return 3;
  if (f.type === 'rail') return 4;
  if (f.type === 'tower') return 5;
  if (f.type === 'deco' && f.d === 'crane') return 6;
  return 7;
};

export const VALPO_THEME = {
  pal: PAL,
  ground, texturize, shadow, paint, sprite, isLow, isHigh,
  order: ORDER,
  shadowTint: [0.66, 0.7, 0.86],
  pad: (f) => (f.type === 'deco' ? (f.d === 'crane' ? 60 : f.d === 'ship' ? 10 : (f.canopy ? f.canopy * 1.6 + 1 : 4)) : f.type === 'building' ? 9 : f.type === 'tower' ? 16 : 2),
  // radio que debe quedar libre de la pista para dibujar un adorno (-1: siempre se dibuja)
<<<<<<< HEAD
  clearR: (f) => (f.d === 'tree' || f.d === 'palm' ? f.canopy || 3 : f.d === 'crane' || f.d === 'ship' || f.d === 'arch' || f.d === 'mural' || f.d === 'flowers' || f.d === 'stall' ? -1 : f.d === 'awning' ? 1 : 1.2),
=======
  clearR: (f) => (f.d === 'tree' || f.d === 'palm' ? f.canopy || 3 : f.d === 'crane' || f.d === 'ship' || f.d === 'arch' || f.d === 'mural' || f.d === 'flowers' ? -1 : f.d === 'awning' ? 1 : 1.2),
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
};

export class ValpoRenderer extends WorldRenderer {
  constructor(scene, world, track, depth) { super(scene, world, track, depth, VALPO_THEME); }
}

// Mapa a baja resolución (menú y minimapa): colores planos, casas de colores.
export function valpoOverview(world, scale, x0 = 0, y0 = 0, w = world.w, h = world.h) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
  const ctx = cv.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
  for (const f of world.features) {
    if (f.bb[2] < x0 || f.bb[0] > x0 + w || f.bb[3] < y0 || f.bb[1] > y0 + h) continue;
    switch (f.type) {
      case 'ground': drawShape(ctx, f, PAL.ground); break;
      case 'hill': drawShape(ctx, f, PAL.hill); break;
      case 'park': drawShape(ctx, f, PAL.park); break;
      case 'water': drawShape(ctx, f, PAL.sea1); break;
      case 'sand': drawShape(ctx, f, PAL.sand); break;
      case 'sidewalk': case 'plaza': drawShape(ctx, f, PAL.walk); break;
      case 'pave': drawShape(ctx, f, f.port ? PAL.port : f.pier ? PAL.wood : PAL.walk); break;
      case 'road': drawShape(ctx, { ...f, width: Math.max(f.width, 1.4 / scale) }, f.hill ? PAL.cobble2 : '#f4f0e6'); break;
      case 'building': drawShape(ctx, f, f.style === 'house' ? WALLS[f.tone % WALLS.length] : f.style === 'container' ? CONT[f.tone % CONT.length] : f.style === 'armada' ? '#58698a' : '#e8dcc8'); break;
      case 'deco': if (f.d === 'ship') { ctx.fillStyle = '#3a4c84'; ctx.fillRect(f.x - f.len / 2, f.y - f.wid / 2, f.len, f.wid); } break;
      default: break;
    }
  }
  return cv;
}
