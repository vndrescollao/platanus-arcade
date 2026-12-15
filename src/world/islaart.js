// Arte de la Isla: mar turquesa con arrecife, arena blanca, selva muy verde, volcán, casitas de madera
// pintadas de colores pastel con techos de zinc o de paja, mercado techado, hoteles con piscina y faro.
// Todo se ve desde arriba con luz del noroeste (techos a cuatro aguas con una cara clara y otra oscura).
import { PXM, CHUNK } from '../config.js';
import { drawShape } from './track.js';
import { WorldRenderer, U, NOISE, BAYER, hash2 } from './worldrender.js';
import { treeSprite, flowerbed } from '../gfx/mapsprites.js';
import { rgb, shade, tint, rot90, lamp2Sprite, benchSprite, stallSprite, rowboatSprite, umbrellaSprite, chairSprite, surfSprite, rockSprite, bananaSprite, fernSprite, columnSprite, fireSprite } from '../gfx/worldsprites.js';

const PAL = {
  ground: '#7fd35a', grass1: '#6cc24c', grassHi: '#9be36e', jungle: '#44b04c',
  sea: '#1f9fd8', sea0: '#7ff0e6', sea1: '#4fdce6', sea2: '#2fc0e2', seaD: '#1a7fc8', seaDD: '#1868b0', foam: '#ffffff', reef: '#3fb8c8',
  sand: '#fbe7b0', sand1: '#f2d896', sandW: '#e8c886',
  road: '#6e7688', road1: '#787f92', road2: '#646b7c', line: '#fbf6e8', yline: '#ffd23f',
  red: '#d9804e', red1: '#c46e40', red2: '#e8955e',
  dirt: '#d6a064', dirt1: '#c08850',
  walk: '#f6e8cc', walk1: '#e8d6b4', curb: '#fffaf0',
  plaza: '#f7d9bf', plaza1: '#ecc4a2', tile: '#e9a27a',
  wood: '#c98a52', wood1: '#b07440',
  hill: '#5cbf52', hill1: '#4aae48', rock: '#a08a78', rock1: '#8a7466', crater: '#7a6a64',
  label: '#fffdf4',
};
const WALLS = ['#ffd6e6', '#fff1b8', '#c8f2e4', '#c8e4ff', '#ffe0c2', '#e6d6ff', '#ffc8c8', '#d8f5b8', '#fffaf0', '#b8f0f0', '#ffe8a0', '#f8c8f0'];
const ROOFS = ['#ef5a4a', '#2fb8a8', '#3a86ff', '#ff9a3c', '#e85a9a', '#7cc456'];

const isLow = (f) => ['ground', 'hill', 'water', 'sand', 'road', 'pave', 'sidewalk', 'plaza', 'dirt', 'bridge'].includes(f.type);
const isHigh = (f) => f.type === 'building' || f.type === 'tower' || f.type === 'bridge' || (f.type === 'pave' && (f.pier || f.rope));

function ground(ctx, f) {
  switch (f.type) {
    case 'ground': drawShape(ctx, f, f.cape ? PAL.grass1 : f.clearing ? PAL.grassHi : PAL.ground); break;
    case 'hill': drawShape(ctx, f, PAL.hill); break;
    case 'water': drawShape(ctx, f, f.river || f.lagoon ? PAL.sea1 : PAL.sea); break;
    case 'sand': drawShape(ctx, f, PAL.sand); break;
    case 'dirt': drawShape(ctx, f, PAL.dirt); drawShape(ctx, { ...f, width: f.width - 3 }, PAL.dirt1); drawShape(ctx, { ...f, width: f.width - 4 }, PAL.dirt); break;
    case 'sidewalk':
      drawShape(ctx, f, PAL.walk);
      if (f.kind === 'rect') {
        ctx.fillStyle = PAL.walk1;
        for (let x = Math.ceil(f.x0 / 1.5) * 1.5; x < f.x1; x += 1.5) ctx.fillRect(x, f.y0, U, f.y1 - f.y0);
        ctx.strokeStyle = PAL.curb; ctx.lineWidth = 2 * U;
        ctx.strokeRect(f.x0 + U, f.y0 + U, f.x1 - f.x0 - 2 * U, f.y1 - f.y0 - 2 * U);
      }
      break;
    case 'plaza':
      if (f.garden) { drawShape(ctx, f, PAL.grassHi); break; }
      drawShape(ctx, f, PAL.plaza);
      if (f.kind === 'rect') {
        ctx.fillStyle = PAL.plaza1;
        const s = f.marketFloor ? 2 : 3;
        for (let x = Math.floor(f.x0 / s) * s; x < f.x1; x += s) for (let y = Math.floor(f.y0 / s) * s; y < f.y1; y += s) if (((x + y) / s) % 2 === 0) ctx.fillRect(Math.max(x, f.x0), Math.max(y, f.y0), s, s);
        if (f.square) { ctx.strokeStyle = PAL.tile; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(1080, 506, 11, 0, Math.PI * 2); ctx.stroke(); }
        ctx.strokeStyle = PAL.curb; ctx.lineWidth = 2 * U;
        ctx.strokeRect(f.x0 + U, f.y0 + U, f.x1 - f.x0 - 2 * U, f.y1 - f.y0 - 2 * U);
      }
      break;
    case 'pave':
      if (f.rope) {
        ctx.save(); ctx.lineCap = 'butt'; ctx.strokeStyle = PAL.wood; ctx.lineWidth = f.width - 1; ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
        const [[ax, ay], [bx, by]] = f.pts, L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L, hw = f.width / 2 - 0.5;
        ctx.strokeStyle = PAL.wood1; ctx.lineWidth = U;
        for (let t = 0.5; t < L; t += 1) { const x = ax + ((bx - ax) * t) / L, y = ay + ((by - ay) * t) / L; ctx.beginPath(); ctx.moveTo(x - nx * hw, y - ny * hw); ctx.lineTo(x + nx * hw, y + ny * hw); ctx.stroke(); }
      } else if (f.pier) drawShape(ctx, f, PAL.wood);
      else if (f.market) { drawShape(ctx, f, PAL.tile); drawShape(ctx, { ...f, width: f.width - 2 }, PAL.plaza); }
      else drawShape(ctx, f, PAL.walk);
      break;
    case 'bridge': {
      ctx.save(); ctx.lineCap = 'butt';
      ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = f.width + 1.4; ctx.beginPath(); f.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.strokeStyle = PAL.road; ctx.lineWidth = f.width - 0.6; ctx.stroke();
      ctx.restore();
      strokeOffset(ctx, f.pts, f.width / 2 - 1, PAL.line, U);
      strokeOffset(ctx, f.pts, -(f.width / 2 - 1), PAL.line, U);
      break;
    }
    case 'road': {
      const w = f.width;
      if (f.jungle) {
        drawShape(ctx, f, PAL.red);
        if (f.kind === 'line') { strokeOffset(ctx, f.pts, w / 2 - 0.7, PAL.red2, 2 * U); strokeOffset(ctx, f.pts, -(w / 2 - 0.7), PAL.red1, 2 * U); }
        break;
      }
      drawShape(ctx, f, PAL.road);
      if (f.kind !== 'line') break;
      strokeOffset(ctx, f.pts, w / 2 - 0.6, PAL.line, U);
      strokeOffset(ctx, f.pts, -(w / 2 - 0.6), PAL.line, U);
      ctx.save();
      if (f.avenue || f.coast) { strokeOffset(ctx, f.pts, 2 * U, PAL.yline, U); strokeOffset(ctx, f.pts, -2 * U, PAL.yline, U); }
      else { ctx.setLineDash([2.5, 3.5]); strokeOffset(ctx, f.pts, 0, PAL.line, U); }
      ctx.restore();
      break;
    }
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

// ---------- Sombras (sol del noroeste) ----------
function shadow(c, f) {
  if (f.type === 'building') {
    const h = f.h || 4, ox = Math.min(7, h * 0.3), oy = Math.min(6, h * 0.24);
    c.beginPath();
    c.moveTo(f.x1, f.y0); c.lineTo(f.x1 + ox, f.y0 + oy); c.lineTo(f.x1 + ox, f.y1 + oy); c.lineTo(f.x0 + ox, f.y1 + oy); c.lineTo(f.x0, f.y1); c.lineTo(f.x0, f.y0); c.closePath(); c.fill();
  } else if (f.type === 'tower') {
    const L = f.lighthouse ? 16 : 3;
    c.beginPath(); c.moveTo(f.x - f.r * 0.7, f.y - f.r * 0.7); c.lineTo(f.x + L, f.y + L * 0.8); c.lineTo(f.x + L + f.r * 0.7, f.y + L * 0.8 + f.r * 0.7); c.lineTo(f.x + f.r * 0.7, f.y + f.r * 0.7); c.closePath(); c.fill();
    c.beginPath(); c.arc(f.x + L, f.y + L * 0.8, f.r * 0.8, 0, Math.PI * 2); c.fill();
  } else if (f.type === 'deco') {
    if (f.d === 'tree' || f.d === 'palm') { const r = f.canopy || 3; c.beginPath(); c.ellipse(f.x + r * 0.5, f.y + r * 0.42, r * 0.9, r * 0.85, 0, 0, Math.PI * 2); c.fill(); }
    else if (f.d === 'umbrella') { c.beginPath(); c.ellipse(f.x + 1.2, f.y + 1, 2.1, 2, 0, 0, Math.PI * 2); c.fill(); }
    else if (f.d === 'banana') { c.beginPath(); c.ellipse(f.x + 1.2, f.y + 1, 2.2, 2, 0, 0, Math.PI * 2); c.fill(); }
    else if (f.d === 'rock') { c.beginPath(); c.ellipse(f.x + 0.6, f.y + 0.5, 1, 0.9, 0, 0, Math.PI * 2); c.fill(); }
  } else if (f.type === 'pave' && (f.pier || f.rope)) {
    if (f.kind === 'rect') c.fillRect(f.x1, f.y0 + 1, 1.2, f.y1 - f.y0);
  }
}

// ---------- Texturas ----------
const key = (h) => { const [r, g, b] = rgb(h); return (r << 16) | (g << 8) | b; };
const TEX = new Map();
const addT = (base, list) => TEX.set(key(base), list.map(([c, p]) => [rgb(c), p]));
addT(PAL.ground, [[PAL.grassHi, 0.05], [PAL.grass1, 0.07], ['#ff7eb6', 0.003], ['#ffe066', 0.004], ['#ffffff', 0.002]]);
addT(PAL.grass1, [[PAL.ground, 0.08], ['#ffffff', 0.004]]);
addT(PAL.grassHi, [[PAL.ground, 0.06], ['#ff7eb6', 0.01], ['#ffe066', 0.01]]);
addT(PAL.road, [[PAL.road1, 0.05], [PAL.road2, 0.05]]);
addT(PAL.red, [[PAL.red1, 0.1], [PAL.red2, 0.08]]);
addT(PAL.dirt, [[PAL.dirt1, 0.14], ['#e4b47a', 0.08]]);
addT(PAL.walk, [['#fbf0dc', 0.05]]);
addT(PAL.wood, [[PAL.wood1, 0.12]]);
const K = { sea: key(PAL.sea), sea1: key(PAL.sea1), sand: key(PAL.sand), hill: key(PAL.hill), wood: key(PAL.wood) };
const C = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, rgb(v)]));
const SEA = [C.sea0, C.sea1, C.sea2, C.sea, C.seaD, C.seaDD];
const HILL = [rgb('#5cbf52'), rgb('#74d060'), rgb('#94d86c'), rgb('#b8d07a'), rgb('#c4aa82'), rgb('#ae9684')];

// Rejilla de 1 m por trozo con interpolación bilineal (profundidad del mar, altura del volcán, radio).
function grid(R, name, cx, cy, fn) {
  const k = name + cx + ',' + cy;
  R._g = R._g || {};
  let g = R._g[name];
  if (!g || g.k !== k) {
    const S = CHUNK + 3, a = new Float32Array(S * S), bx = cx * CHUNK - 1, by = cy * CHUNK - 1;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) a[j * S + i] = fn(bx + i, by + j);
    g = R._g[name] = { k, a, S, bx, by };
  }
  return (X, Y) => {
    const fx = X - g.bx, fy = Y - g.by, i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, S = g.S, a = g.a, q = j * S + i;
    return (a[q] * (1 - tx) + a[q + 1] * tx) * (1 - ty) + (a[q + S] * (1 - tx) + a[q + S + 1] * tx) * ty;
  };
}

function texturize(R, d, cx, cy, ya, yb) {
  const n = R.size, ox = cx * n, oy = cy * n, W = R.world;
  const depth = grid(R, 'dep', cx, cy, W.seaDepth);
  const radius = grid(R, 'rad', cx, cy, W.islandR);
  const elev = grid(R, 'elv', cx, cy, W.elev);
  for (let y = ya; y < yb; y++) {
    const Y = (oy + y) / PXM;
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      const X = (ox + x) / PXM, px = ox + x, py = oy + y;
      const nz = NOISE[((py & 255) << 8) | (px & 255)];
      let c = null;
      if (k === K.sea) {
        // Bandas de profundidad con trama ordenada: turquesa clarito en la orilla, azul profundo afuera.
        const v = depth(X, Y) + (BAYER[(py & 3) * 4 + (px & 3)] - 7.5) * 0.5 + 3 * Math.sin(X * 0.05 + Y * 0.03);
        c = v < 4 ? SEA[0] : v < 12 ? SEA[1] : v < 30 ? SEA[2] : v < 70 ? SEA[3] : v < 140 ? SEA[4] : SEA[5];
        // arrecife: manchas de coral en la franja turquesa
        if (v > 12 && v < 30 && nz > 0.93) c = C.reef;
        // ondas fijas y espuma en la orilla
        const wy = py % 16, wx = (px + Math.floor(py / 16) * 11) % 36;
        if (wy === 0 && wx < 6) c = c === SEA[0] ? C.foam : SEA[Math.max(0, SEA.indexOf(c) - 1)];
        const raw = depth(X, Y);
        if (raw < 1.6 + Math.sin(X * 0.4 + Y * 0.3) * 0.8) c = C.foam;
      } else if (k === K.sea1) {
        // laguna y río: turquesa con ondas suaves
        const wy = py % 12, wx = (px + Math.floor(py / 12) * 7) % 24;
        c = wy === 0 && wx < 5 ? C.sea0 : nz > 0.96 ? C.sea2 : C.sea1;
      } else if (k === K.sand) {
        const r = radius(X, Y);
        c = r > 0.993 && r < 1.02 ? C.sandW : nz < 0.08 ? C.sand1 : nz > 0.985 ? rgb(nz > 0.995 ? '#ff9ab8' : '#ffffff') : null; // conchitas
      } else if (k === K.hill) {
        const e = elev(X, Y);
        const band = Math.min(5, Math.floor(e / 11));
        c = HILL[band];
        if (band < 3 && nz < 0.08) c = C.grassHi;
        if (band >= 4 && nz < 0.1) c = C.rock1;
        if (e < 0 || (e > 0 && Math.hypot(X - 1200, (Y - 1060) * 1.1) < 22)) c = nz < 0.15 ? C.rock1 : C.crater;
        // borde de las curvas de nivel: línea más oscura cada 11 m
        if (band > 0 && Math.floor(elev(X, Y - 1.5 / PXM) / 11) !== band && band < 5) c = HILL[Math.max(0, band - 1)].map((v) => v * 0.85 | 0);
      } else if (k === K.wood) {
        // tablones
        c = py % 4 === 0 ? C.wood1 : nz < 0.1 ? C.wood1 : null;
      } else {
        const list = TEX.get(k);
        if (!list) continue;
        let acc = 0;
        for (const [cc, p] of list) { acc += p; if (nz < acc) { c = cc; break; } }
      }
      if (c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
    }
  }
}

// ---------- Edificios ----------
function frame(P, X0, Y0, w, h, edge) { P.rect(X0, Y0, w, 1, edge); P.rect(X0, Y0 + h - 1, w, 1, edge); P.rect(X0, Y0, 1, h, edge); P.rect(X0 + w - 1, Y0, 1, h, edge); }

// Techo a cuatro aguas: caras norte y oeste iluminadas, sur y este en sombra; cumbrera al centro.
function hipRoof(P, X0, Y0, w, h, col, tex) {
  const lit = tint(col, 0.28), dark = shade(col), mid = col, ridge = tint(col, 0.5);
  const cx = X0 + w / 2, cy = Y0 + h / 2, hw = w / 2, hh = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - hw) / hw, dy = (y + 0.5 - hh) / hh;
    // cara según la distancia al borde más cercano (la pirámide alargada)
    const ex = hw - Math.abs(x + 0.5 - hw), ey = hh - Math.abs(y + 0.5 - hh);
    let c = ey < ex ? (dy < 0 ? lit : dark) : (dx < 0 ? mid : dark);
    if (Math.abs(ey - ex) < 0.8 || (hh < hw ? Math.abs(y + 0.5 - hh) < 0.8 && ex > hh : Math.abs(x + 0.5 - hw) < 0.8 && ey > hw)) c = ridge;
    if (tex === 'tin' && (ey < ex ? x : y) % 3 === 0 && c !== ridge) c = shade(c);
    if (tex === 'thatch' && ((ey < ex ? y : x) % 3 === 0 || hash2(X0 + x, Y0 + y) < 0.12) && c !== ridge) c = shade(c);
    P.px(X0 + x, Y0 + y, c);
  }
  frame(P, X0, Y0, w, h, shade(dark));
  void cx; void cy;
}
// Fachada norte (la que se ve de frente): tablas de madera pintada, ventanas con postigos y puerta.
function frontWall(P, X0, Y0, w, fh, wall, rnd) {
  P.rect(X0, Y0, w, fh, wall);
  for (let y = Y0 + 2; y < Y0 + fh; y += 3) P.rect(X0, y, w, 1, shade(wall));
  P.rect(X0, Y0, w, 1, tint(wall, 0.5));
  const sh = ROOFS[Math.floor(rnd() * ROOFS.length)];
  for (let x = X0 + 3; x < X0 + w - 6; x += 9) {
    P.rect(x, Y0 + 2, 5, fh - 4, '#7ad0f0'); P.rect(x + 2, Y0 + 2, 1, fh - 4, '#ffffff');
    P.rect(x - 1, Y0 + 2, 1, fh - 4, sh); P.rect(x + 5, Y0 + 2, 1, fh - 4, sh);
  }
  const dx = X0 + Math.floor(w / 2) - 2;
  P.rect(dx, Y0 + 2, 4, fh - 2, '#9a5b34'); P.px(dx + 3, Y0 + Math.floor(fh / 2), '#ffd23f');
}

function casita(P, f, X0, Y0, w, h, rnd) {
  const wall = WALLS[f.tone % WALLS.length], roof = ROOFS[f.roof % ROOFS.length];
  const fh = Math.max(6, Math.min(12, Math.floor(h * 0.3)));
  frontWall(P, X0, Y0 + h - fh, w, fh, wall, rnd);
  hipRoof(P, X0, Y0, w, h - fh, roof, 'tin');
  // macetero con flores en la baranda
  if (rnd() < 0.7) for (let x = X0 + 2; x < X0 + w - 2; x += 3) P.px(x, Y0 + h - fh - 1, ['#ff6fa8', '#ffd23f', '#ffffff', '#c86bff'][Math.floor(rnd() * 4)]);
}
function hut(P, f, X0, Y0, w, h) {
  hipRoof(P, X0, Y0, w, h, '#e8b85a', 'thatch');
  P.rect(X0 + Math.floor(w / 2) - 1, Y0 + Math.floor(h / 2) - 1, 3, 3, '#b07a30');
}
function church(P, f, X0, Y0, w, h) {
  const fh = Math.floor(h * 0.18);
  P.rect(X0, Y0 + h - fh, w, fh, '#fffaf0');
  for (let x = X0 + 6; x < X0 + w - 6; x += 12) { P.rect(x, Y0 + h - fh + 3, 4, fh - 6, '#7ad0f0'); P.rect(x + 1, Y0 + h - fh + 2, 2, 1, '#7ad0f0'); }
  P.rect(X0 + Math.floor(w / 2) - 4, Y0 + h - fh + 2, 8, fh - 2, '#3a86ff');
  hipRoof(P, X0, Y0, w, h - fh, '#ef5a4a', 'tin');
  // campanario con cúpula azul
  const tw = Math.floor(w * 0.36), tx = X0 + Math.floor((w - tw) / 2), ty = Y0 - Math.floor(tw * 0.3);
  P.rect(tx, ty, tw, tw, '#fffaf0'); frame(P, tx, ty, tw, tw, '#c8c0b0');
  const c = tw / 2;
  for (let y = 0; y < tw; y++) for (let x = 0; x < tw; x++) { const dd = Math.hypot(x + 0.5 - c, y + 0.5 - c) / (c - 2); if (dd < 1) P.px(tx + x, ty + y, dd > 0.85 ? '#2552b8' : x + y < tw * 0.8 ? '#8fd3ff' : '#3a86ff'); }
  P.rect(tx + Math.floor(c) - 1, ty + Math.floor(c) - 1, 2, 2, '#ffd23f');
}
function market(P, f, X0, Y0, w, h) {
  // toldo a rayas de colores sobre el mercado
  const cols = [['#ef3e4a', '#ffffff'], ['#3a86ff', '#ffffff'], ['#ffd23f', '#ff8a3d'], ['#2ec4b6', '#ffffff'], ['#ff7eb6', '#ffffff'], ['#2ec27e', '#ffd23f'], ['#b892ff', '#ffffff']][f.tone % 7];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = Math.floor(x / 6) % 2 ? cols[0] : cols[1];
    if (y < h / 2) c = tint(c, 0.18); else c = y > h - 3 ? shade(c) : c;
    if (Math.abs(y - h / 2) < 1) c = shade(cols[0]);
    P.px(X0 + x, Y0 + y, c);
  }
  frame(P, X0, Y0, w, h, shade(shade(cols[0])));
  for (let x = X0 + 4; x < X0 + w; x += 12) P.rect(x, Y0 + h - 2, 2, 2, '#ffffff');
}
function hotel(P, f, X0, Y0, w, h, rnd) {
  const wall = ['#fff1d6', '#ffd6e6', '#c8f2e4', '#ffe8a0', '#c8e4ff'][f.tone % 5];
  const fh = Math.floor(h * 0.26);
  // fachada con balcones
  P.rect(X0, Y0 + h - fh, w, fh, wall);
  for (let y = Y0 + h - fh + 3; y < Y0 + h - 4; y += 9) for (let x = X0 + 4; x < X0 + w - 8; x += 10) {
    P.rect(x, y, 7, 5, '#7ad0f0'); P.rect(x, y + 5, 7, 1, '#ffffff'); P.rect(x + 3, y, 1, 5, '#bfeaff');
  }
  P.rect(X0, Y0 + h - fh, w, 1, tint(wall, 0.6));
  // azotea con piscina, reposeras y quitasoles
  const rh = h - fh;
  P.rect(X0, Y0, w, rh, tint(wall, 0.3));
  for (let x = X0; x < X0 + w; x += 4) P.rect(x, Y0, 1, rh, wall);
  const px0 = X0 + 8, py0 = Y0 + 8, pw = w - 16, ph = Math.max(10, rh - 30);
  P.rect(px0 - 2, py0 - 2, pw + 4, ph + 4, '#ffffff');
  P.rect(px0, py0, pw, ph, '#4fdce6');
  for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) if ((x * 3 + y * 5) % 23 === 0) P.px(x, y, '#bff8f4'); else if (y < py0 + 2) P.px(x, y, '#2fc0e2');
  for (let x = px0; x < px0 + pw - 6; x += 12) { P.rect(x, py0 + ph + 6, 5, 9, ['#ff7eb6', '#ffd23f', '#2ec4b6'][Math.floor(rnd() * 3)]); P.rect(x, py0 + ph + 6, 5, 2, '#ffffff'); }
  frame(P, X0, Y0, w, h, shade(wall));
}
function lighthouse(P, f) {
  const cx = P.X(f.x), cy = P.Y(f.y), R = f.r * PXM;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y) / R;
    if (d > 1) continue;
    let c = Math.floor(d * 5) % 2 ? '#ef3e4a' : '#ffffff';
    if (d > 0.93) c = '#8a2a30';
    if (d < 0.32) c = d < 0.2 ? '#fff2a0' : '#2a2238';
    if (x + y < -R * 0.5 && d > 0.32 && d < 0.93) c = tint(c, 0.25);
    P.px(cx + x, cy + y, c);
  }
}
function glorieta(P, f) {
  const cx = P.X(f.x), cy = P.Y(f.y), R = f.r * PXM;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y) / R, a = Math.atan2(y, x);
    if (d > 1) continue;
    let c = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8) % 2 ? '#3fb8a8' : '#ffffff';
    if (d > 0.92) c = '#2a8a7c';
    if (d < 0.14) c = '#ffd23f';
    if (x + y < 0 && d < 0.92 && d > 0.14) c = tint(c, 0.2);
    P.px(cx + x, cy + y, c);
  }
}
function pierPaint(P, f) {
  // barandas y postes en los muelles y el puente colgante
  if (f.kind === 'rect') {
    for (let y = f.y0; y < f.y1; y += 3) { P.rectM(f.x0 - 0.3, y, f.x0, y + 0.3, '#6a4220'); P.rectM(f.x1, y, f.x1 + 0.3, y + 0.3, '#6a4220'); }
    return;
  }
  const pts = f.pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L, hw = f.width / 2;
    for (const s of [-1, 1]) P.lineM(ax + nx * s * hw, ay + ny * s * hw, bx + nx * s * hw, by + ny * s * hw, f.rope ? 0.25 : 0.35, f.rope ? '#e8d4a0' : '#8a5a30');
    for (let t = 0; t <= L; t += f.rope ? 2 : 3) for (const s of [-1, 1]) { const x = ax + ((bx - ax) * t) / L + nx * s * hw, y = ay + ((by - ay) * t) / L + ny * s * hw; P.rectM(x - 0.25, y - 0.25, x + 0.25, y + 0.25, '#5a3a1e'); }
  }
}
function bridgePaint(P, f) {
  const [[ax, ay], [bx, by]] = f.pts, L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L, hw = f.width / 2;
  for (const s of [-1, 1]) P.lineM(ax + nx * s * hw, ay + ny * s * hw, bx + nx * s * hw, by + ny * s * hw, 0.7, '#fffaf0');
  for (let t = 0; t <= L; t += 2) for (const s of [-1, 1]) { const x = ax + ((bx - ax) * t) / L + nx * s * hw, y = ay + ((by - ay) * t) / L + ny * s * hw; P.rectM(x - 0.3, y - 0.3, x + 0.3, y + 0.3, '#3fb8a8'); }
}
function falls(P, f) {
  // cascada: acantilado de roca con chorros blancos que caen a una poza espumosa
  P.ellipseM(f.x - 4, f.y, 14, 16, (nx, ny, d) => (d > 0.88 ? '#4a3c3a' : nx + ny < -0.4 ? '#a8968c' : (Math.floor((nx + 2) * 9) + Math.floor((ny + 2) * 7)) % 3 ? '#8a7870' : '#74625c'));
  for (let k = -4; k <= 4; k++) P.rectM(f.x + k * 1.4 - 0.5, f.y - 13 + Math.abs(k) * 0.8, f.x + k * 1.4 + 0.5, f.y + 4, k % 2 ? '#e9fdff' : '#9ff0ff');
  P.ellipseM(f.x + 6, f.y + 6, 11, 8, (nx, ny, d) => (d > 0.85 ? '#ffffff' : d > 0.55 ? '#bff8f4' : '#4fdce6'));
  for (let k = 0; k < 14; k++) { const a = k * 0.9, r = 5 + (k % 3) * 2; P.rectM(f.x + 6 + Math.cos(a) * r, f.y + 6 + Math.sin(a) * r * 0.7, f.x + 6.6 + Math.cos(a) * r, f.y + 6.6 + Math.sin(a) * r * 0.7, '#ffffff'); }
}

// Templo escalonado en ruinas (inventado): terrazas de piedra cada vez más claras, escalinata al norte,
// santuario arriba, bloques con musgo y enredaderas.
function temple(P, f, X0, Y0, w, h) {
  const steps = 5, sw = Math.floor(Math.min(w, h) / (steps * 2 + 2));
  const tones = ['#8a8270', '#a49c88', '#bcb49e', '#d0c8b2', '#e2dac4'];
  for (let k = 0; k < steps; k++) {
    const o = k * sw, x = X0 + o, y = Y0 + o, ww = w - 2 * o, hh = h - 2 * o;
    P.rect(x, y, ww, hh, tones[k]);
    P.rect(x, y + hh - 2, ww, 2, '#6a6454'); P.rect(x + ww - 2, y, 2, hh, '#7a7464');
    P.rect(x, y, ww, 1, '#f0e8d4');
    for (let i = x + 3; i < x + ww - 3; i += 5) P.px(i, y + 2 + (i % 3), '#9a927e');
  }
  // escalinata al norte
  const sx = X0 + Math.floor(w / 2) - Math.floor(sw * 1.2), swd = Math.floor(sw * 2.4);
  for (let y = Y0; y < Y0 + steps * sw; y++) P.rect(sx, y, swd, 1, (y - Y0) % 3 === 0 ? '#7a7464' : '#d8d0bc');
  // santuario
  const o = steps * sw, cx0 = X0 + o, cy0 = Y0 + o, cw = w - 2 * o, ch = h - 2 * o;
  P.rect(cx0, cy0, cw, ch, '#6a6454'); P.rect(cx0 + 2, cy0 + 2, cw - 4, ch - 4, '#3a3630');
  P.rect(cx0 + Math.floor(cw / 2) - 2, cy0, 4, 3, '#e2dac4');
  // musgo y enredaderas
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = hash2(X0 + x, Y0 + y);
    if (n < 0.05) P.px(X0 + x, Y0 + y, n < 0.02 ? '#4a9a3a' : '#6aba4a');
    else if (n > 0.995) P.px(X0 + x, Y0 + y, '#ff7eb6');
  }
  frame(P, X0, Y0, w, h, '#5a5446');
}

function drawBuilding(P, f, rnd) {
  const X0 = P.X(f.x0), Y0 = P.Y(f.y0), X1 = P.X(f.x1), Y1 = P.Y(f.y1);
  const w = X1 - X0, h = Y1 - Y0;
  if (w < 3 || h < 3) return;
  switch (f.style) {
    case 'hut': return hut(P, f, X0, Y0, w, h);
    case 'church': return church(P, f, X0, Y0, w, h);
    case 'market': return market(P, f, X0, Y0, w, h);
    case 'hotel': return hotel(P, f, X0, Y0, w, h, rnd);
    case 'temple': return temple(P, f, X0, Y0, w, h);
    default: return casita(P, f, X0, Y0, w, h, rnd);
  }
}

function paint(P, f) {
  const rnd = seeded(f);
  if (f.type === 'building') return drawBuilding(P, f, rnd);
  if (f.type === 'tower') return f.lighthouse ? lighthouse(P, f) : glorieta(P, f);
  if (f.type === 'bridge') return bridgePaint(P, f);
  if (f.type === 'pave') return pierPaint(P, f);
  if (f.type === 'deco' && f.d === 'falls') return falls(P, f);
}
function seeded(f) { let s = hash2(f.bb[0] * 1.37, f.bb[1] * 2.11) || 0.5; return () => { s = (s * 9301 + 0.49297) % 1; return s; }; }

function sprite(f) {
  if (f.type !== 'deco') return null;
  switch (f.d) {
    case 'tree': return treeSprite(f.sp || 'bush', f.canopy || 3, PXM, f.v ?? Math.floor(hash2(f.x, f.y) * 3));
    case 'palm': return treeSprite('palm', f.canopy || 3.4, PXM, Math.floor(hash2(f.x, f.y) * 4));
    case 'lamp2': return lamp2Sprite();
    case 'bench': return benchSprite();
    case 'stall': return stallSprite(f.c);
    case 'rowboat': return f.a ? rot90(rowboatSprite(f.c), 1) : rowboatSprite(f.c);
    case 'umbrella': return umbrellaSprite(f.c);
    case 'chair': return chairSprite(f.c);
    case 'surf': return surfSprite(f.c);
    case 'rock': return rockSprite(f.s || 0);
    case 'banana': return bananaSprite(f.v || 0);
    case 'fern': return fernSprite(f.v || 0);
    case 'column': return columnSprite(f.a || 0);
    case 'fire': return fireSprite();
    case 'flowers': return flowerbed(Math.round(f.w * PXM), Math.round(f.h * PXM), f.seed || 0, f.round !== false);
    default: return null;
  }
}

const ORDER = (f) => {
  if (f.type === 'pave' || f.type === 'bridge') return 0;
  if (f.type === 'deco' && f.d === 'falls') return 1;
  if (f.type === 'building') return 3;
  if (f.type === 'tower') return 5;
  return 7;
};

export const ISLA_THEME = {
  pal: PAL,
  ground, texturize, shadow, paint, sprite, isLow, isHigh,
  order: ORDER,
  shadowTint: [0.66, 0.74, 0.86],
  pad: (f) => (f.type === 'deco' ? (f.d === 'falls' ? 22 : f.canopy ? f.canopy * 1.6 + 1 : 4) : f.type === 'building' ? 9 : f.type === 'tower' ? 22 : 2),
  clearR: (f) => (f.d === 'tree' || f.d === 'palm' ? f.canopy || 3 : f.d === 'banana' ? 2.4 : f.d === 'fern' ? 1.4 : f.d === 'falls' || f.d === 'flowers' || f.d === 'stall' ? -1 : f.d === 'umbrella' ? 2 : 1.2),
};

export class IslaRenderer extends WorldRenderer {
  constructor(scene, world, track, depth) { super(scene, world, track, depth, ISLA_THEME); }
}

// Mapa a baja resolución (menú y minimapa).
export function islaOverview(world, scale, x0 = 0, y0 = 0, w = world.w, h = world.h) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
  const ctx = cv.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
  for (const f of world.features) {
    if (f.bb[2] < x0 || f.bb[0] > x0 + w || f.bb[3] < y0 || f.bb[1] > y0 + h) continue;
    switch (f.type) {
      case 'ground': drawShape(ctx, f, PAL.ground); break;
      case 'hill': drawShape(ctx, f, PAL.hill1); break;
      case 'water': drawShape(ctx, f, f.sea ? PAL.sea2 : PAL.sea1); break;
      case 'sand': drawShape(ctx, f, PAL.sand); break;
      case 'sidewalk': case 'plaza': drawShape(ctx, f, PAL.walk); break;
      case 'pave': drawShape(ctx, f, f.pier || f.rope ? PAL.wood : PAL.walk); break;
      case 'road': case 'bridge': case 'dirt': drawShape(ctx, { ...f, width: Math.max(f.width, 1.4 / scale) }, f.jungle ? PAL.red2 : '#f4f0e6'); break;
      case 'building': drawShape(ctx, f, f.style === 'market' ? '#ff7eb6' : f.style === 'hotel' ? '#fff1d6' : ROOFS[(f.roof || 0) % ROOFS.length]); break;
      default: break;
    }
  }
  return cv;
}
