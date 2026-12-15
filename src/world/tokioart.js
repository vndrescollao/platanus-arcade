// Arte de Tokio: calles limpias con cebras, veredas de baldosa clara, torres de colores con letreros
// luminosos y avisos en la azotea, casas de madera con techos de teja azul o cobre verde, faroles de
// papel rojo, templo con su pagoda, el río con cerezos en flor y la bahía con un puente colgante blanco.
// Vista cenital con la fachada sur a la vista y luz del noroeste. Los letreros usan signos inventados.
import { PXM, CHUNK } from '../config.js';
import { drawShape } from './track.js';
import { WorldRenderer, U, NOISE, BAYER, hash2 } from './worldrender.js';
import { treeSprite, flowerbed } from '../gfx/mapsprites.js';
import { rgb, shade, tint, make, memo, umbrellaSprite, benchSprite } from '../gfx/worldsprites.js';
import { rng } from '../util.js';

const PAL = {
  ground: '#f2e6cc', ground1: '#e8d8b8', grass: '#86d860', grass1: '#72c850', grassHi: '#a8e878',
  sea: '#2a9ee0', sea0: '#9ff0f0', sea1: '#62d4ec', sea2: '#3cb8e8', seaD: '#2484d0', seaDD: '#1f6cbc', foam: '#ffffff',
  river: '#4cc4e8',
  sand: '#fbe7b0', sand1: '#f0d898',
  road: '#6c7490', road1: '#767e9a', road2: '#626a84', line: '#fbf8ee', yline: '#ffd23f',
  walk: '#f7ead2', walk1: '#ead8ba', curb: '#fffcf2',
  gravel: '#f8eacc', gravel1: '#f0dcb4', stone: '#e8cfb0', stone1: '#d8b894',
  alley: '#e2b48a', alley1: '#cc9c72', pink: '#ffd2dc', pink1: '#f8b8c8',
  quay: '#f2dcb8', wood: '#d39a5e', wood1: '#b47c46', red: '#ef4a3a',
  label: '#fffdf4',
};
// fachadas de las torres: colores alegres con vidrios celestes
const FACADE = ['#ffd6e6', '#c8f2e4', '#c8e4ff', '#fff1b8', '#ffe0c2', '#e6d6ff', '#fffaf0', '#b8f0f0', '#ffc8d8', '#d8f5b8', '#f0e0ff', '#ffe8a0'];
const NEON = ['#ff3e8a', '#3ae0ff', '#ffd23f', '#7cff6a', '#ff8a3d', '#b892ff', '#ff5a5a', '#46f0c8'];
const TILE = ['#4a6ab8', '#2fa89a', '#c8503a', '#6a5ab0', '#3a8acb'];
const WALLS = ['#fff6e4', '#fbe8d0', '#f8f0e0', '#ffe8e0', '#f0f4e4', '#fff0d0', '#ffeef4', '#f4ead8', '#e8f4f0', '#fff8e8'];

const isLow = (f) => ['ground', 'water', 'sand', 'road', 'pave', 'sidewalk', 'plaza', 'park', 'bridge'].includes(f.type);
const isHigh = (f) => f.type === 'building' || f.type === 'tower' || f.type === 'bridge' || (f.type === 'pave' && f.pier);

function path(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); }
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
function checker(ctx, f, s, col) {
  ctx.fillStyle = col;
  for (let x = Math.floor(f.x0 / s) * s; x < f.x1; x += s) for (let y = Math.floor(f.y0 / s) * s; y < f.y1; y += s) if (Math.round((x + y) / s) % 2 === 0) ctx.fillRect(Math.max(x, f.x0), Math.max(y, f.y0), Math.min(s, f.x1 - x), Math.min(s, f.y1 - y));
}
function border(ctx, f, col, w = 2 * U) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.strokeRect(f.x0 + w / 2, f.y0 + w / 2, f.x1 - f.x0 - w, f.y1 - f.y0 - w); }

// Cruce peatonal en diagonal (todas las direcciones a la vez): cebras en los cuatro lados y en las dos diagonales.
function scramble(ctx, f) {
  drawShape(ctx, f, PAL.road);
  const { x0, y0, x1, y1 } = f, m = 4, sw = 0.6;
  ctx.fillStyle = PAL.line;
  for (let x = x0 + m; x < x1 - m; x += 1.2) { ctx.fillRect(x, y0, sw, m - 0.6); ctx.fillRect(x, y1 - m + 0.6, sw, m - 0.6); }
  for (let y = y0 + m; y < y1 - m; y += 1.2) { ctx.fillRect(x0, y, m - 0.6, sw); ctx.fillRect(x1 - m + 0.6, y, m - 0.6, sw); }
  for (const [ax, ay, bx, by] of [[x0 + m, y0 + m, x1 - m, y1 - m], [x1 - m, y0 + m, x0 + m, y1 - m]]) {
    const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux;
    for (let t = 1; t < L - 1; t += 1.2) {
      const cx = ax + ux * t, cy = ay + uy * t;
      ctx.beginPath();
      ctx.moveTo(cx - nx * 2, cy - ny * 2); ctx.lineTo(cx + nx * 2, cy + ny * 2); ctx.lineTo(cx + nx * 2 + ux * sw, cy + ny * 2 + uy * sw); ctx.lineTo(cx - nx * 2 + ux * sw, cy - ny * 2 + uy * sw);
      ctx.closePath(); ctx.fill();
    }
  }
}

function ground(ctx, f) {
  switch (f.type) {
    case 'ground': drawShape(ctx, f, f.island ? PAL.grass : PAL.ground); break;
    case 'park': drawShape(ctx, f, f.sumidaPark || f.pocketPark || f.templeGarden ? PAL.grassHi : PAL.grass); if (f.kind === 'rect' && f.templeGarden) border(ctx, f, PAL.gravel1, 1.2); if (f.kind === 'rect' && f.pocketPark) border(ctx, f, PAL.stone, U * 3); break;
    case 'water': drawShape(ctx, f, f.river ? PAL.river : PAL.sea); break;
    case 'sand': drawShape(ctx, f, PAL.sand); break;
    case 'sidewalk':
      drawShape(ctx, f, PAL.walk);
      if (f.kind === 'rect') {
        ctx.fillStyle = PAL.walk1;
        for (let x = Math.ceil(f.x0 / 1.5) * 1.5; x < f.x1; x += 1.5) ctx.fillRect(x, f.y0, U, f.y1 - f.y0);
        for (let y = Math.ceil(f.y0 / 1.5) * 1.5; y < f.y1; y += 1.5) ctx.fillRect(f.x0, y, f.x1 - f.x0, U);
        border(ctx, f, PAL.curb);
      }
      break;
    case 'plaza':
      if (f.garden) { drawShape(ctx, f, PAL.grassHi); border(ctx, f, PAL.stone1, U); break; }
      if (f.temple) {
        drawShape(ctx, f, PAL.gravel);
        if (f.kind === 'rect') { ctx.fillStyle = PAL.gravel1; for (let y = Math.ceil(f.y0 / 1.5) * 1.5; y < f.y1; y += 1.5) ctx.fillRect(f.x0, y, f.x1 - f.x0, U); border(ctx, f, PAL.stone1, 3 * U); }
        break;
      }
      if (f.stonePath) { drawShape(ctx, f, PAL.stone); if (f.kind === 'rect') { checker(ctx, f, 1.5, PAL.stone1); border(ctx, f, PAL.curb, U); } break; }
      drawShape(ctx, f, f.station ? PAL.pink : PAL.stone);
      if (f.kind === 'rect') { checker(ctx, f, 2, f.station ? PAL.pink1 : PAL.stone1); border(ctx, f, PAL.curb); }
      break;
    case 'pave':
      if (f.scramble) { scramble(ctx, f); break; }
      if (f.pier) { drawShape(ctx, f, PAL.wood); break; }
      if (f.quay) { drawShape(ctx, f, PAL.quay); if (f.kind === 'rect') { ctx.fillStyle = PAL.stone1; for (let x = Math.ceil(f.x0 / 3) * 3; x < f.x1; x += 3) ctx.fillRect(x, f.y0, U, f.y1 - f.y0); ctx.fillRect(f.x0, f.y1 - 2 * U, f.x1 - f.x0, 2 * U); } break; }
      if (f.alley) { drawShape(ctx, f, PAL.alley); drawShape(ctx, { ...f, width: f.width - 2 }, PAL.alley1); drawShape(ctx, { ...f, width: f.width - 2.6 }, PAL.alley); break; }
      if (f.nakamise) { drawShape(ctx, f, PAL.stone1); drawShape(ctx, { ...f, width: f.width - 1.2 }, PAL.stone); break; }
      if (f.park) { drawShape(ctx, f, PAL.sand1); drawShape(ctx, { ...f, width: f.width - 1 }, PAL.sand); break; }
      drawShape(ctx, f, PAL.walk);
      break;
    case 'bridge': {
      ctx.save(); ctx.lineCap = 'butt';
      path(ctx, f.pts);
      ctx.strokeStyle = f.red ? PAL.red : '#fffcf2'; ctx.lineWidth = f.width + 1.6; ctx.stroke();
      ctx.strokeStyle = PAL.road; ctx.lineWidth = f.width - 0.4; ctx.stroke();
      ctx.restore();
      strokeOffset(ctx, f.pts, f.width / 2 - 1, PAL.line, U);
      strokeOffset(ctx, f.pts, -(f.width / 2 - 1), PAL.line, U);
      ctx.save(); ctx.setLineDash([2.5, 3.5]); strokeOffset(ctx, f.pts, 0, PAL.line, U); ctx.restore();
      break;
    }
    case 'road': {
      const w = f.width;
      drawShape(ctx, f, PAL.road);
      if (f.kind !== 'line') break;
      strokeOffset(ctx, f.pts, w / 2 - 0.6, PAL.line, U);
      strokeOffset(ctx, f.pts, -(w / 2 - 0.6), PAL.line, U);
      ctx.save();
      if (f.avenue) { strokeOffset(ctx, f.pts, 2 * U, PAL.yline, U); strokeOffset(ctx, f.pts, -2 * U, PAL.yline, U); }
      else { ctx.setLineDash([2.5, 3.5]); strokeOffset(ctx, f.pts, 0, PAL.line, U); }
      ctx.restore();
      break;
    }
    default: break;
  }
}

// ---------- Sombras (sol del noroeste) ----------
function shadow(c, f) {
  if (f.type === 'building') {
    const h = f.h || 4, ox = Math.min(7, h * 0.3), oy = Math.min(6, h * 0.24);
    c.beginPath();
    c.moveTo(f.x1, f.y0); c.lineTo(f.x1 + ox, f.y0 + oy); c.lineTo(f.x1 + ox, f.y1 + oy); c.lineTo(f.x0 + ox, f.y1 + oy); c.lineTo(f.x0, f.y1); c.lineTo(f.x0, f.y0); c.closePath(); c.fill();
  } else if (f.type === 'tower') {
    c.beginPath(); c.arc(f.x + 1.2, f.y + 1, f.r, 0, Math.PI * 2); c.fill();
  } else if (f.type === 'deco') {
    if (f.d === 'tree') { const r = f.canopy || 3; c.beginPath(); c.ellipse(f.x + r * 0.5, f.y + r * 0.42, r * 0.9, r * 0.85, 0, 0, Math.PI * 2); c.fill(); }
    else if (f.d === 'umbrella') { c.beginPath(); c.ellipse(f.x + 1.2, f.y + 1, 2.1, 2, 0, 0, Math.PI * 2); c.fill(); }
    else if (f.d === 'viaduct') { const [[ax, ay], [bx, by]] = f.pts; c.fillRect(Math.min(ax, bx) - f.w / 2 + 2.5, ay + 2, f.w, by - ay); }
    else if (f.d === 'gate') c.fillRect(f.x - f.w / 2 + 2, f.y - 1, f.w, 4);
    else if (f.d === 'vending') c.fillRect(f.x - 0.4, f.y - 0.4, 1.8, 1.4);
    else if (f.d === 'lantern' || f.d === 'izakaya') { c.beginPath(); c.ellipse(f.x + 0.8, f.y + 0.7, 1, 0.9, 0, 0, Math.PI * 2); c.fill(); }
  } else if (f.type === 'pave' && f.pier && f.kind === 'rect') c.fillRect(f.x1, f.y0 + 1, 1.2, f.y1 - f.y0);

}

// ---------- Texturas ----------
const key = (h) => { const [r, g, b] = rgb(h); return (r << 16) | (g << 8) | b; };
const TEX = new Map();
const addT = (base, list) => TEX.set(key(base), list.map(([c, p]) => [rgb(c), p]));
addT(PAL.ground, [[PAL.ground1, 0.06], ['#fff6e0', 0.04]]);
addT(PAL.grass, [[PAL.grassHi, 0.05], [PAL.grass1, 0.07], ['#ff9ac0', 0.004], ['#ffffff', 0.003], ['#ffe066', 0.002]]);
addT(PAL.grassHi, [[PAL.grass, 0.07], ['#ffb8cc', 0.012], ['#ffffff', 0.004]]);
addT(PAL.road, [[PAL.road1, 0.05], [PAL.road2, 0.05]]);
addT(PAL.walk, [['#fcf2de', 0.05]]);
addT(PAL.gravel, [[PAL.gravel1, 0.12], ['#ffffff', 0.05]]);
addT(PAL.gravel1, [[PAL.gravel, 0.1]]);
addT(PAL.alley, [[PAL.alley1, 0.1]]);
addT(PAL.sand, [[PAL.sand1, 0.08], ['#ffffff', 0.006], ['#ff9ab8', 0.002]]);
addT(PAL.wood, [[PAL.wood1, 0.12]]);
const K = { sea: key(PAL.sea), river: key(PAL.river), wood: key(PAL.wood) };
const C = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, rgb(v)]));
const SEA = [C.sea0, C.sea1, C.sea2, C.sea, C.seaD, C.seaDD];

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
  let depth = null;
  for (let y = ya; y < yb; y++) {
    const Y = (oy + y) / PXM;
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      const px = ox + x, py = oy + y;
      const nz = NOISE[((py & 255) << 8) | (px & 255)];
      let c = null;
      if (k === K.sea) {
        if (!depth) depth = grid(R, 'dep', cx, cy, W.seaDepth);
        const X = px / PXM, raw = depth(X, Y);
        const v = raw + (BAYER[(py & 3) * 4 + (px & 3)] - 7.5) * 0.5 + 3 * Math.sin(X * 0.05 + Y * 0.03);
        c = v < 4 ? SEA[0] : v < 12 ? SEA[1] : v < 30 ? SEA[2] : v < 70 ? SEA[3] : v < 140 ? SEA[4] : SEA[5];
        const wy = py % 16, wx = (px + Math.floor(py / 16) * 11) % 36;
        if (wy === 0 && wx < 6) c = c === SEA[0] ? C.foam : SEA[Math.max(0, SEA.indexOf(c) - 1)];
        if (raw < 1.5 + Math.sin(X * 0.4 + Y * 0.3) * 0.6) c = C.foam;
      } else if (k === K.river) {
        const wy = py % 12, wx = (px + Math.floor(py / 12) * 7) % 24;
        c = wy === 0 && wx < 5 ? C.sea0 : nz > 0.97 ? C.sea2 : nz < 0.006 ? rgb('#ffc8d8') : null; // pétalos flotando
      } else if (k === K.wood) {
        c = py % 4 === 0 || nz < 0.1 ? C.wood1 : null;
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

// Techo de tejas a cuatro aguas (cara norte clara, sur y este en sombra) con hileras de tejas y cumbrera.
function tileRoof(P, X0, Y0, w, h, col, ridgeCol) {
  const lit = tint(col, 0.3), dark = shade(col), ridge = ridgeCol || tint(col, 0.55);
  const hw = w / 2, hh = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ex = hw - Math.abs(x + 0.5 - hw), ey = hh - Math.abs(y + 0.5 - hh);
    const ns = ey < ex, dx = x + 0.5 - hw, dy = y + 0.5 - hh;
    let c = ns ? (dy < 0 ? lit : dark) : (dx < 0 ? col : dark);
    // hileras de tejas paralelas al alero
    if ((ns ? ey : ex) % 2 < 1 && c !== ridge) c = shade(c);
    if (Math.abs(ey - ex) < 0.7 || (hh < hw ? Math.abs(dy) < 0.8 && ex > hh : Math.abs(dx) < 0.8 && ey > hw)) c = ridge;
    P.px(X0 + x, Y0 + y, c);
  }
  frame(P, X0, Y0, w, h, shade(dark));
}

// Signos inventados para letreros (bloques de 5x5 que parecen escritura, sin significado).
function glyph(P, x, y, s, col) {
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
    const v = hash2(s * 7 + i, s * 13 + j);
    if ((i === 2 && v < 0.75) || (j === 1 && v < 0.6) || (j === 3 && v < 0.45) || v < 0.18) P.px(x + i, y + j, col);
  }
}

// Torre de Shibuya: fachada sur de vidrio y color con letreros luminosos, azotea de color con un cuerpo
// superior retranqueado (se lee la altura), aviso grande, equipos, estanques y jardines.
const ROOFTOP = ['#8fd0f4', '#f4a8c8', '#9ee0bc', '#f8d27a', '#c4aef4', '#f6b48e', '#7ad8d8', '#f0c0e0', '#b8e68a', '#ffd0a0', '#a8c4ff', '#ffb8b8'];
function tower(P, f, X0, Y0, w, h, rnd) {
  const wall = FACADE[f.tone % FACADE.length], neon = NEON[(f.sign || 0) % NEON.length], neon2 = NEON[((f.sign || 0) + 3) % NEON.length];
  const roof = ROOFTOP[f.tone % ROOFTOP.length];
  const fh = Math.max(9, Math.min(Math.floor(h * 0.45), Math.round((f.h || 20) * PXM * 0.2)));
  const rh = h - fh, fy = Y0 + rh;
  // fachada: franjas de ventanas, columnas de color, planta baja con vitrinas iluminadas y toldos
  P.rect(X0, fy, w, fh, wall);
  for (let y = fy + 2; y < fy + fh - 5; y += 4) {
    P.rect(X0 + 1, y, w - 2, 2, '#7cc8f4');
    P.rect(X0 + 1, y, w - 2, 1, '#bfeaff');
    for (let x = X0 + 1; x < X0 + w - 1; x += 5) P.rect(x, y, 1, 2, tint(wall, 0.5));
  }
  P.rect(X0, fy, w, 1, '#ffffff');
  P.rect(X0, fy + fh - 5, w, 4, '#ffe8a0');
  for (let x = X0 + 1; x < X0 + w - 1; x += 7) P.rect(x, fy + fh - 5, 4, 1, NEON[(x + (f.sign || 0)) % NEON.length]);
  P.rect(X0, fy + fh - 1, w, 1, shade(wall));
  // letreros verticales luminosos (uno o dos)
  const signs = w > 26 ? 2 : w > 12 ? 1 : 0;
  for (let k = 0; k < signs; k++) {
    const sx = k ? X0 + 2 : X0 + w - 9, sh = Math.min(fh - 6, 30), col = k ? neon2 : neon;
    if (sh < 8) break;
    P.rect(sx - 1, fy, 9, sh + 2, '#2a2238');
    P.rect(sx, fy + 1, 7, sh, col);
    P.rect(sx, fy + 1, 1, sh, tint(col, 0.5));
    for (let j = 0; j * 6 + 5 < sh; j++) glyph(P, sx + 1, fy + 2 + j * 6, (f.seed || 1) + j + k * 7, '#ffffff');
  }
  // azotea: parapeto, cubierta de color y cuerpo superior retranqueado hacia el noroeste
  const lo = shade(roof), hi = tint(roof, 0.35);
  P.rect(X0, Y0, w, rh, lo);
  P.rect(X0 + 1, Y0 + 1, w - 2, rh - 2, roof);
  P.rect(X0 + 1, Y0 + 1, w - 2, 1, hi); P.rect(X0 + 1, Y0 + 1, 1, rh - 2, hi);
  for (let y = Y0 + 4; y < Y0 + rh - 2; y += 4) for (let x = X0 + 3; x < X0 + w - 2; x += 4) P.px(x, y, lo);
  const tall = (f.h || 20) > 34;
  if (tall && w > 16 && rh > 18) {
    const sw = Math.floor(w * (0.5 + rnd() * 0.3)), sh2 = Math.floor(rh * (0.45 + rnd() * 0.3)), sx = X0 + 3, sy = Y0 + 3;
    const top = ROOFTOP[(f.tone + 5) % ROOFTOP.length];
    // la cara sur del cuerpo superior (vidrio) y su tapa
    const fh2 = Math.max(4, Math.floor(sh2 * 0.28));
    P.rect(sx, sy + sh2 - fh2, sw, fh2, '#9ad8ff');
    for (let y = sy + sh2 - fh2 + 1; y < sy + sh2; y += 2) P.rect(sx, y, sw, 1, '#5aa6dc');
    P.rect(sx, sy, sw, sh2 - fh2, shade(top));
    P.rect(sx + 1, sy + 1, sw - 2, sh2 - fh2 - 2, top);
    P.rect(sx + 1, sy + 1, sw - 2, 1, tint(top, 0.5));
    P.rect(sx + sw, sy + 2, 2, sh2, '#6a6a88'); // sombra del cuerpo alto sobre la azotea
    if (sw > 16 && sh2 - fh2 > 14) {
      const cx = sx + Math.floor(sw / 2), cy = sy + Math.floor((sh2 - fh2) / 2), R = Math.min(6, Math.floor((sh2 - fh2) / 2) - 2);
      if (rnd() < 0.3) {
        for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const dd = Math.hypot(x, y); if (dd <= R) P.px(cx + x, cy + y, dd > R - 1 ? '#ffd23f' : '#4a5468'); }
        P.rect(cx - 2, cy - 3, 1, 7, '#ffffff'); P.rect(cx + 2, cy - 3, 1, 7, '#ffffff'); P.rect(cx - 2, cy, 5, 1, '#ffffff');
      } else for (let j = 0; j < 3; j++) { P.rect(cx - 7 + j * 5, cy - 2, 4, 4, '#ffffff'); P.px(cx - 6 + j * 5, cy - 1, '#7a8494'); P.px(cx - 5 + j * 5, cy, '#7a8494'); }
    }
  }
  // aviso grande de azotea (marco oscuro, fondo neón, signos blancos) a lo largo del borde sur
  if (f.sign % 3 !== 2 && w > 16 && rh > 12) {
    const bw = Math.min(w - 4, 44), bx = X0 + Math.floor((w - bw) / 2), by = Y0 + rh - 9;
    P.rect(bx, by, bw, 7, '#2a2238'); P.rect(bx + 1, by + 1, bw - 2, 5, neon);
    for (let x = bx + 2; x + 5 < bx + bw - 1; x += 6) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (hash2(x * 3 + i, (f.seed || 1) + j) < 0.45) P.px(x + i, by + 2 + j, '#ffffff');
  }
  // equipos: aires, estanques, jardines con flores
  if (w > 10 && rh > 12) {
    const items = 2 + Math.floor(rnd() * 3) + Math.floor((w * rh) / 1800);
    for (let k = 0; k < items; k++) {
      const bx = X0 + 3 + Math.floor(rnd() * Math.max(1, w - 13)), by = Y0 + 3 + Math.floor(rnd() * Math.max(1, rh - 15));
      if (tall && bx < X0 + 3 + w * 0.8 && by < Y0 + 3 + rh * 0.75) continue;
      const v = rnd();
      if (v < 0.35) { for (let j = 0; j < 3; j++) { P.rect(bx + j * 4 + 1, by + 1, 3, 3, lo); P.rect(bx + j * 4, by, 3, 3, '#f4f6fa'); P.px(bx + j * 4 + 1, by + 1, '#7a8494'); } }
      else if (v < 0.55) { P.rect(bx + 1, by + 1, 6, 6, lo); P.rect(bx, by, 6, 6, '#ffffff'); P.rect(bx + 1, by + 1, 4, 4, '#3a86ff'); P.rect(bx + 1, by + 1, 4, 1, '#8fd3ff'); }
      else if (v < 0.8) { P.rect(bx, by, 9, 6, '#6cc84a'); P.rect(bx, by, 9, 1, '#9ae66a'); for (let x = bx + 1; x < bx + 8; x += 2) P.px(x, by + 2 + (x % 3), ['#ff9ac0', '#ffd23f', '#ffffff'][x % 3]); }
      else { P.rect(bx, by, 4, 8, '#ef3e4a'); P.rect(bx, by, 4, 1, '#ff8a7a'); P.rect(bx + 4, by + 1, 1, 7, lo); } // depósito rojo
    }
  }
  frame(P, X0, Y0, w, rh, shade(lo));
}

// Casa de madera y tienda: muro claro con vigas oscuras, cortina (noren) de color, farol rojo, techo de teja.
function shop(P, f, X0, Y0, w, h, rnd) {
  const tall = f.style === 'shopTall';
  const wall = WALLS[f.tone % WALLS.length], roof = TILE[(f.roof || 0) % TILE.length];
  const fh = Math.max(6, Math.min(Math.floor(h * 0.45), tall ? 14 : 9));
  const fy = Y0 + h - fh;
  P.rect(X0, fy, w, fh, wall);
  P.rect(X0, fy, w, 1, '#6a4428');
  for (let x = X0; x < X0 + w; x += 6) P.rect(x, fy, 1, fh, '#8a5a34');
  if (tall) { P.rect(X0, fy + Math.floor(fh / 2), w, 1, '#8a5a34'); for (let x = X0 + 2; x < X0 + w - 3; x += 6) P.rect(x, fy + 2, 3, 3, '#bfeaff'); }
  // cortina de tela a la entrada y farolito
  const nc = ['#2552b8', '#ef3e4a', '#2ec4b6', '#7a4ab8', '#ff8a3d'][Math.floor(rnd() * 5)];
  const dx = X0 + Math.floor(w / 2) - 3;
  P.rect(dx, fy + fh - 5, 6, 3, nc); P.px(dx + 2, fy + fh - 3, nc); P.px(dx + 4, fy + fh - 3, nc);
  P.px(dx + 1, fy + fh - 4, '#ffffff'); P.px(dx + 4, fy + fh - 4, '#ffffff');
  if (w > 14 && rnd() < 0.7) { const lx = X0 + 2; P.rect(lx, fy + fh - 5, 3, 4, '#ef3e4a'); P.px(lx + 1, fy + fh - 4, '#ffe8a0'); P.px(lx + 1, fy + fh - 5, '#2a2238'); }
  // macetas en la entrada
  if (rnd() < 0.6) for (let x = X0 + w - 6; x < X0 + w - 1; x += 2) { P.px(x, fy + fh - 1, '#b8562e'); P.px(x, fy + fh - 2, ['#ff6fa8', '#ffd23f', '#3fae4a'][Math.floor(rnd() * 3)]); }
  tileRoof(P, X0, Y0, w, h - fh, roof);
  if (tall && w > 12) { // letrero vertical en la esquina
    const sx = X0 + w - 6; P.rect(sx, fy - 10, 5, 10, '#fffaf0'); frame(P, sx, fy - 10, 5, 10, '#2a2238'); glyph(P, sx, fy - 8, f.seed || 3, '#ef3e4a');
  }
}

// Gran salón del templo: techo enorme de teja oscura azulada con cumbrera dorada y columnas bermellón.
function hall(P, f, X0, Y0, w, h) {
  const fh = Math.floor(h * 0.24), fy = Y0 + h - fh;
  P.rect(X0, fy, w, fh, '#fff6e4');
  for (let x = X0 + 2; x < X0 + w - 2; x += 8) P.rect(x, fy, 3, fh, '#e8452e');
  P.rect(X0, fy, w, 2, '#c02a1e'); P.rect(X0, fy + fh - 2, w, 2, '#8a3a22');
  // gran farol en la entrada y escalinata
  const cx = X0 + Math.floor(w / 2);
  P.rect(cx - 10, fy + 3, 20, fh - 5, '#3a2a2a');
  for (let y = fy + 4; y < fy + fh - 2; y++) for (let x = cx - 6; x <= cx + 6; x++) if (Math.hypot((x - cx) / 6, (y - fy - fh / 2) / (fh / 2 - 2)) < 1) P.px(x, y, (y - fy) % 4 === 0 ? '#7a1a14' : '#ef3e2a');
  tileRoof(P, X0, Y0, w, h - fh, '#5a74b8', '#ffd23f');
  // ornamentos dorados en los extremos de la cumbrera
  const rh = h - fh;
  for (const xx of [X0 + Math.floor(rh / 2), X0 + w - Math.floor(rh / 2) - 3]) P.rect(xx, Y0 + Math.floor(rh / 2) - 1, 3, 3, '#ffd23f');
}
// Pagoda de cinco pisos: aleros concéntricos de teja con borde bermellón y remate dorado.
function pagoda(P, f, X0, Y0, w, h) {
  const n = 5, cx = X0 + w / 2, cy = Y0 + h / 2;
  for (let k = 0; k < n; k++) {
    const s = Math.floor((Math.min(w, h) * (1 - k * 0.16)) / 2);
    const x = Math.round(cx - s), y = Math.round(cy - s);
    tileRoof(P, x, y, 2 * s, 2 * s, k % 2 ? '#3e5a96' : '#4a6ab0', '#6a88c8');
    frame(P, x, y, 2 * s, 2 * s, '#d8341e');
  }
  P.rect(Math.round(cx) - 2, Math.round(cy) - 2, 4, 4, '#ffd23f'); P.px(Math.round(cx) - 1, Math.round(cy) - 1, '#fff6c0');
}
// Santuario pequeño: techo de cobre verde con cumbrera dorada y frente bermellón.
function shrine(P, f, X0, Y0, w, h) {
  const fh = Math.max(4, Math.floor(h * 0.3)), fy = Y0 + h - fh;
  P.rect(X0, fy, w, fh, '#fff6e4');
  for (let x = X0 + 1; x < X0 + w; x += 5) P.rect(x, fy, 2, fh, '#e8452e');
  P.rect(X0 + Math.floor(w / 2) - 3, fy + 1, 6, fh - 1, '#ffd23f');
  tileRoof(P, X0, Y0, w, h - fh, '#3aa88a', '#ffd23f');
}
// Muro del templo: enlucido blanco con zócalo rojo y techito de tejas azules encima.
function wall(P, f, X0, Y0, w, h) {
  P.rect(X0, Y0, w, h, '#4a6ab0');
  if (w > h) { P.rect(X0, Y0, w, Math.ceil(h / 2), '#7a94d0'); for (let x = X0; x < X0 + w; x += 2) P.px(x, Y0 + h - 1, '#2a3e78'); }
  else { P.rect(X0, Y0, Math.ceil(w / 2), h, '#7a94d0'); for (let y = Y0; y < Y0 + h; y += 2) P.px(X0 + w - 1, y, '#2a3e78'); }
  frame(P, X0, Y0, w, h, '#2a3e78');
}
// Campanario: techo de cobre verde a cuatro aguas y la campana de bronce asomando al centro.
function bell(P, f, X0, Y0, w, h) {
  tileRoof(P, X0, Y0, w, h, '#3aa88a', '#ffd23f');
  const cx = X0 + Math.floor(w / 2), cy = Y0 + Math.floor(h / 2);
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y); if (d <= 4) P.px(cx + x, cy + y, d > 3.2 ? '#5a3a1e' : x + y < -1 ? '#e8b85a' : '#b8862e'); }
  for (const [dx, dy] of [[0, 0], [w - 3, 0], [0, h - 3], [w - 3, h - 3]]) P.rect(X0 + dx, Y0 + dy, 3, 3, '#d8341e');
}
function gatePost(P, f, X0, Y0, w, h) { P.rect(X0, Y0, w, h, '#d8341e'); P.rect(X0, Y0, w, 2, '#ff6a4a'); frame(P, X0, Y0, w, h, '#7a1a14'); }
// Puesto de la calle de tiendas: techito de teja de color y mercadería alegre a la vista.
function stall(P, f, X0, Y0, w, h, rnd) {
  const col = ['#ef3e4a', '#ff8a3d', '#ffd23f', '#2ec4b6', '#ff7eb6', '#b892ff'][f.tone % 6];
  const rh = Math.max(3, h - 4);
  P.rect(X0, Y0, w, rh, col);
  for (let y = Y0 + 1; y < Y0 + rh; y += 2) P.rect(X0, y, w, 1, shade(col));
  P.rect(X0, Y0, w, 1, tint(col, 0.4));
  P.rect(X0, Y0 + rh, w, h - rh, '#fff1d6');
  for (let x = X0 + 1; x < X0 + w - 1; x += 2) P.px(x, Y0 + rh + 1, ['#ff6fa8', '#ffd23f', '#ffffff', '#ef3e4a', '#3a86ff', '#7ad04a'][Math.floor(rnd() * 6)]);
  frame(P, X0, Y0, w, h, '#6a3a1e');
}
// Edificio moderno del puerto y Odaiba: vidrio y blanco con acentos de color, azotea con jardín.
function modern(P, f, X0, Y0, w, h, rnd) {
  const acc = ['#3a86ff', '#ff7eb6', '#2ec4b6', '#ffd23f', '#ff8a3d', '#b892ff'][f.tone % 6];
  const fh = Math.max(8, Math.min(Math.floor(h * 0.45), Math.round((f.h || 20) * PXM * 0.2)));
  const fy = Y0 + h - fh;
  P.rect(X0, fy, w, fh, '#bfe6ff');
  for (let y = fy + 1; y < fy + fh; y += 3) P.rect(X0, y, w, 1, '#8fc8f0');
  for (let x = X0; x < X0 + w; x += 6) P.rect(x, fy, 1, fh, '#ffffff');
  P.rect(X0, fy, w, 2, acc);
  const rh = h - fh, rc = tint(ROOFTOP[f.tone % ROOFTOP.length], 0.25);
  P.rect(X0, Y0, w, rh, rc);
  P.rect(X0 + 1, Y0 + 1, w - 2, 1, '#ffffff');
  for (let y = Y0 + 4; y < Y0 + rh - 2; y += 4) for (let x = X0 + 3; x < X0 + w - 2; x += 4) P.px(x, y, shade(rc));
  frame(P, X0, Y0, w, rh, '#a8b4c8');
  // azotea: franja de color, claraboyas, un jardín grande con senderos y algunos equipos
  P.rect(X0 + 3, Y0 + 3, w - 6, 2, acc);
  const gw = Math.floor(w * 0.4), gh = Math.max(6, rh - 16), gx = X0 + (f.tone % 2 ? 6 : w - gw - 6), gy = Y0 + 9;
  if (gw > 10 && gh > 8) {
    P.rect(gx - 1, gy - 1, gw + 2, gh + 2, '#c8d0dc');
    P.rect(gx, gy, gw, gh, '#6cc84a');
    for (let y = gy; y < gy + gh; y++) for (let x = gx; x < gx + gw; x++) { const n = hash2(x, y); if (n < 0.06) P.px(x, y, '#9ae66a'); else if (n > 0.985) P.px(x, y, ['#ff9ac0', '#ffd23f', '#ffffff'][Math.floor(n * 1000) % 3]); }
    P.rect(gx, gy + Math.floor(gh / 2), gw, 2, '#f2dcb8'); P.rect(gx + Math.floor(gw / 2), gy, 2, gh, '#f2dcb8');
    for (let k = 0; k < 4; k++) { const tx = gx + 3 + Math.floor(rnd() * (gw - 8)), ty = gy + 3 + Math.floor(rnd() * (gh - 8)); P.rect(tx, ty, 5, 5, '#3e9a3a'); P.rect(tx, ty, 3, 3, '#7cd05a'); }
  }
  const ox = f.tone % 2 ? gx + gw + 6 : X0 + 6, ow = w - gw - 18;
  for (let x = ox; x + 8 < ox + ow; x += 12) for (let y = Y0 + 10; y + 6 < Y0 + rh - 4; y += 14) {
    const v = rnd();
    if (v < 0.4) { P.rect(x, y, 8, 5, '#bfeaff'); P.rect(x, y, 8, 1, '#ffffff'); P.rect(x + 8, y + 1, 1, 5, '#a8b4c8'); }
    else if (v < 0.7) { for (let j = 0; j < 2; j++) { P.rect(x + j * 4, y, 3, 3, '#e0e6ee'); P.px(x + j * 4 + 1, y + 1, '#7a8494'); } }
  }
}
// Edificio de exposiciones (inventado): marco reticulado blanco con una esfera plateada encima.
function expo(P, f, X0, Y0, w, h) {
  P.rect(X0, Y0, w, h, '#e8f0fa');
  for (let x = X0; x < X0 + w; x += 6) P.rect(x, Y0, 2, h, (x - X0) % 36 === 0 ? '#ff7eb6' : '#ffffff');
  for (let y = Y0; y < Y0 + h; y += 6) P.rect(X0, y, w, 2, (y - Y0) % 36 === 0 ? '#ff7eb6' : '#ffffff');
  for (let y = Y0 + 2; y < Y0 + h; y += 6) for (let x = X0 + 2; x < X0 + w; x += 6) P.rect(x, y, 4, 4, '#8fd3ff');
  frame(P, X0, Y0, w, h, '#8a9ab0');
  const cx = X0 + Math.floor(w / 2), cy = Y0 + Math.floor(h / 2), R = Math.floor(Math.min(w, h) * 0.32);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y) / R; if (d > 1) continue;
    P.px(cx + x, cy + y, d > 0.9 ? '#7a8494' : x + y < -R * 0.6 ? '#ffffff' : x + y < 0 ? '#e0e8f2' : d > 0.6 ? '#a8b4c4' : '#c8d2de');
  }
}

function drawBuilding(P, f, rnd) {
  const X0 = P.X(f.x0), Y0 = P.Y(f.y0), X1 = P.X(f.x1), Y1 = P.Y(f.y1);
  const w = X1 - X0, h = Y1 - Y0;
  if (w < 3 || h < 3) return;
  switch (f.style) {
    case 'tower': return tower(P, f, X0, Y0, w, h, rnd);
    case 'hall': return hall(P, f, X0, Y0, w, h);
    case 'pagoda': return pagoda(P, f, X0, Y0, w, h);
    case 'gatePost': return gatePost(P, f, X0, Y0, w, h);
    case 'shrine': return shrine(P, f, X0, Y0, w, h);
    case 'wall': return wall(P, f, X0, Y0, w, h);
    case 'bell': return bell(P, f, X0, Y0, w, h);
    case 'stall': return stall(P, f, X0, Y0, w, h, rnd);
    case 'modern': return modern(P, f, X0, Y0, w, h, rnd);
    case 'expo': return expo(P, f, X0, Y0, w, h);
    default: return shop(P, f, X0, Y0, w, h, rnd);
  }
}

// Vía elevada: tablero de hormigón claro con dos pares de rieles, durmientes y baranda verde.
function viaduct(P, f) {
  const [[ax, ay], [, by]] = f.pts, hw = f.w / 2;
  const X0 = P.X(ax - hw), X1 = P.X(ax + hw), Ya = Math.max(0, P.Y(ay)), Yb = Math.min(P.n, P.Y(by));
  if (Yb <= Ya) return;
  const w = X1 - X0;
  P.rect(X0, Ya, w, Yb - Ya, '#efe8da');
  P.rect(X0, Ya, 2, Yb - Ya, '#4aa86a'); P.rect(X1 - 2, Ya, 2, Yb - Ya, '#2f7a4a');
  for (const off of [-2.6, 2.6]) {
    const c = P.X(ax + off);
    for (let y = Ya; y < Yb; y++) if ((y + P.Y(0)) % 4 === 0) P.rect(c - 6, y, 12, 1, '#b89a78');
    P.rect(c - 4, Ya, 1, Yb - Ya, '#7a8494'); P.rect(c + 3, Ya, 1, Yb - Ya, '#7a8494');
  }
  for (let y = Ya; y < Yb; y++) if ((y + P.Y(0)) % 60 === 0) P.rect(X0, y, w, 2, '#d8d0bf');
}
// Puerta del templo: dos vigas rojas con tejado oscuro y el gran farol rojo al centro.
function gate(P, f) {
  const X0 = P.X(f.x - f.w / 2), X1 = P.X(f.x + f.w / 2), Y0 = P.Y(f.y - 4), Y1 = P.Y(f.y + 4);
  const w = X1 - X0, h = Y1 - Y0;
  tileRoof(P, X0, Y0, w, h, '#3e4e7e', '#6a7aa8');
  P.rect(X0, Y1, w, 3, '#d8341e'); P.rect(X0, Y1 + 3, w, 1, '#7a1a14');
  // farol gigante (visto desde arriba y un poco de frente)
  const cx = P.X(f.x), cy = Y1 + 12, rx = f.two ? 10 : 16, ry = 15;
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const d = Math.hypot(x / rx, y / ry); if (d > 1) continue;
    let c = '#ef3e2a';
    if (Math.abs(y) > ry - 3) c = '#2a2238';
    else if ((y + ry) % 4 === 0) c = '#b82a1e';
    else if (x < -rx * 0.4) c = '#ff6a4a';
    if (Math.abs(y) < 4 && Math.abs(x) < rx * 0.5 && !f.two) c = hash2(x + 9, y + 3) < 0.5 ? '#2a2238' : c; // signos inventados
    P.px(cx + x, cy + y, c);
  }
  if (f.two) for (const s of [-1, 1]) { const lx = cx + s * Math.floor(w * 0.32); for (let y = -5; y <= 5; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x / 4, y / 5) <= 1) P.px(lx + x, cy - 2 + y, Math.abs(y) > 3 ? '#2a2238' : '#ef3e2a'); }
}
// Base de la rueda gigante: patas en A y plataforma de embarque (la rueda gira como vida decorativa).
function wheelBase(P, f) {
  const cx = f.x, cy = f.y;
  P.rectM(cx - 12, cy + f.R - 2, cx + 12, cy + f.R + 4, '#fff1d6');
  P.rectM(cx - 12, cy + f.R + 4, cx + 12, cy + f.R + 4.6, '#c8a882');
  for (const s of [-1, 1]) { P.lineM(cx, cy, cx + s * 10, cy + f.R + 2, 1.2, '#e8eef6'); P.lineM(cx + 0.3, cy + 0.3, cx + s * 10 + 0.3, cy + f.R + 2.3, 0.4, '#9aa6b8'); }
}
// Puentecito rojo arqueado sobre la laguna del jardín.
function redBridge(P, f) {
  const L = f.w, W = 2.4, v = f.vert;
  const x0 = v ? f.x - W / 2 : f.x - L / 2, x1 = v ? f.x + W / 2 : f.x + L / 2, y0 = v ? f.y - L / 2 : f.y - W / 2, y1 = v ? f.y + L / 2 : f.y + W / 2;
  P.rectM(x0 + 0.4, y0 + 0.5, x1 + 0.4, y1 + 0.5, '#2a7a9a');
  P.rectM(x0, y0, x1, y1, '#d39a5e');
  const X0 = P.X(x0), Y0 = P.Y(y0), X1 = P.X(x1), Y1 = P.Y(y1);
  if (v) { for (let y = Y0; y < Y1; y += 3) P.rect(X0, y, X1 - X0, 1, '#b47c46'); P.rect(X0, Y0, 2, Y1 - Y0, '#ef3e2a'); P.rect(X1 - 2, Y0, 2, Y1 - Y0, '#c02a1e'); }
  else { for (let x = X0; x < X1; x += 3) P.rect(x, Y0, 1, Y1 - Y0, '#b47c46'); P.rect(X0, Y0, X1 - X0, 2, '#ff5a3a'); P.rect(X0, Y1 - 2, X1 - X0, 2, '#c02a1e'); }
}
function pillar(P, f) {
  P.ellipseM(f.x, f.y, f.r, f.r, (nx, ny, d) => (d > 0.8 ? '#8a8478' : nx + ny < -0.3 ? '#fff6e4' : '#e0d6c4'));
}
// Barandas de los puentes: roja en el Azuma, blanca con cables y torres en el colgante.
function bridgePaint(P, f) {
  const pts = f.pts, hw = f.width / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
    const rail = f.red ? '#ef3e2a' : f.rainbow ? '#ffffff' : '#3a86ff';
    for (const s of [-1, 1]) P.lineM(ax + nx * s * hw, ay + ny * s * hw, bx + nx * s * hw, by + ny * s * hw, 0.6, rail);
    for (let t = 0; t <= L; t += f.rainbow ? 4 : 2.5) for (const s of [-1, 1]) {
      const x = ax + ((bx - ax) * t) / L + nx * s * hw, y = ay + ((by - ay) * t) / L + ny * s * hw;
      P.rectM(x - 0.3, y - 0.3, x + 0.3, y + 0.3, f.red ? '#8a1a14' : f.rainbow ? '#9aa6b8' : '#2552b8');
    }
    if (f.rainbow && i === 0) {
      // dos torres blancas y los cables principales entre ellas
      const T = [0.25, 0.75].map((k) => [ax + (bx - ax) * k, ay + (by - ay) * k]);
      for (const s of [-1, 1]) {
        P.lineM(ax + nx * s * (hw + 0.6), ay + ny * s * (hw + 0.6), T[0][0] + nx * s * (hw + 0.6), T[0][1] + ny * s * (hw + 0.6), 0.5, '#e8eef6');
        P.lineM(T[0][0] + nx * s * (hw + 0.6), T[0][1] + ny * s * (hw + 0.6), T[1][0] + nx * s * (hw + 0.6), T[1][1] + ny * s * (hw + 0.6), 0.5, '#e8eef6');
        P.lineM(T[1][0] + nx * s * (hw + 0.6), T[1][1] + ny * s * (hw + 0.6), bx + nx * s * (hw + 0.6), by + ny * s * (hw + 0.6), 0.5, '#e8eef6');
      }
      for (const [tx, ty] of T) {
        for (const s of [-1, 1]) P.rectM(tx + nx * s * (hw + 0.6) - 1.4, ty + ny * s * (hw + 0.6) - 1.4, tx + nx * s * (hw + 0.6) + 1.4, ty + ny * s * (hw + 0.6) + 1.4, '#ffffff');
        P.lineM(tx + nx * (hw + 0.6), ty + ny * (hw + 0.6), tx - nx * (hw + 0.6), ty - ny * (hw + 0.6), 1, '#f4f6fa');
        P.lineM(tx + nx * (hw + 0.6) + 0.5, ty + ny * (hw + 0.6) + 0.6, tx - nx * (hw + 0.6) + 0.5, ty - ny * (hw + 0.6) + 0.6, 0.3, '#b8c4d4');
      }
    }
  }
}
function pierPaint(P, f) {
  if (f.kind !== 'rect') return;
  for (let y = f.y0; y < f.y1; y += 3) { P.rectM(f.x0 - 0.3, y, f.x0, y + 0.3, '#6a4220'); P.rectM(f.x1, y, f.x1 + 0.3, y + 0.3, '#6a4220'); }
}

function paint(P, f) {
  const rnd = seeded(f);
  if (f.type === 'building') return drawBuilding(P, f, rnd);
  if (f.type === 'tower') return pillar(P, f);
  if (f.type === 'bridge') return bridgePaint(P, f);
  if (f.type === 'pave') return pierPaint(P, f);
  if (f.type === 'deco') {
    if (f.d === 'viaduct') return viaduct(P, f);
    if (f.d === 'gate') return gate(P, f);
    if (f.d === 'wheel') return wheelBase(P, f);
    if (f.d === 'redBridge') return redBridge(P, f);
  }
}
function seeded(f) { let s = hash2(f.bb[0] * 1.37, f.bb[1] * 2.11) || 0.5; return () => { s = (s * 9301 + 0.49297) % 1; return s; }; }

// ---------- Sprites ----------
// Farol de papel rojo colgado (visto desde arriba): cuerpo redondo con anillos negros y luz cálida.
function lanternSprite(c) {
  return memo('tk-lantern' + c, () => {
    const col = ['#ef3e2a', '#ef3e2a', '#fff1d6', '#ff8a3d'][c % 4];
    return make(9, 11, (set) => {
      for (let y = 0; y < 11; y++) for (let x = 0; x < 9; x++) {
        const d = Math.hypot((x - 4) / 4.3, (y - 5) / 5.3); if (d > 1) continue;
        let k = col;
        if (y < 2 || y > 8) k = '#2a2238';
        else if (y % 3 === 0) k = shade(col);
        else if (x < 3) k = tint(col, 0.35);
        set(x, y, k);
      }
      set(4, 5, '#2a2238'); set(4, 4, '#2a2238');
    });
  });
}
// Puesto de comida del callejón: barra de madera con taburetes, cortina y farol.
function izakayaSprite(c) {
  return memo('tk-izakaya' + c, () => {
    const nc = ['#2552b8', '#ef3e4a', '#2ec4b6', '#7a4ab8'][c % 4];
    return make(18, 14, (set) => {
      for (let y = 0; y < 7; y++) for (let x = 0; x < 18; x++) set(x, y, y === 0 ? '#e8b07a' : y === 6 ? '#6a3a1e' : (x % 3 ? '#b07440' : '#9a5b34'));
      for (let x = 1; x < 17; x++) for (let y = 7; y < 10; y++) set(x, y, x % 4 === 0 ? '#ffffff' : nc);
      for (let x = 2; x < 17; x += 4) { set(x, 12, '#ef3e4a'); set(x + 1, 12, '#ef3e4a'); set(x, 13, '#8a1a14'); set(x + 1, 13, '#8a1a14'); }
      set(1, 1, '#ef3e2a'); set(1, 2, '#ef3e2a'); set(2, 1, '#ff6a4a'); set(2, 2, '#ffe8a0');
      for (let x = 4; x < 15; x += 3) { set(x, 3, '#ffffff'); set(x + 1, 3, '#ffd23f'); }
    });
  });
}
// Máquina expendedora: caja de color, vitrina con botellas y botones.
function vendingSprite(c) {
  return memo('tk-vend' + c, () => {
    const col = ['#ef3e4a', '#3a86ff', '#ffffff', '#2ec27e'][c % 4];
    return make(8, 7, (set) => {
      for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) set(x, y, x === 0 || x === 7 || y === 0 ? shade(col === '#ffffff' ? '#d8dee8' : col) : y < 3 ? tint(col, 0.4) : col);
      for (let x = 1; x < 7; x++) set(x, 4, ['#ff7eb6', '#ffd23f', '#8fd3ff', '#7ad04a', '#ff8a3d', '#ffffff'][x - 1]);
      for (let x = 1; x < 7; x++) set(x, 6, '#2a2238');
    });
  });
}
// Bicicletas estacionadas en fila.
function bikesSprite() {
  return memo('tk-bikes', () => make(15, 8, (set) => {
    const cols = ['#ef3e4a', '#3a86ff', '#ffd23f', '#ff7eb6', '#2ec4b6'];
    for (let k = 0; k < 5; k++) {
      const x = 1 + k * 3, c = cols[k];
      for (let y = 0; y < 8; y++) set(x, y, y === 0 || y === 7 ? '#2a2238' : c);
      set(x - 1, 1, '#4a4a5a'); set(x + 1, 1, '#4a4a5a');
    }
  }));
}
// Pebetero de incienso: bronce verde con humo blanco.
function incenseSprite() {
  return memo('tk-incense', () => make(21, 21, (set) => {
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const d = Math.hypot(x - 10, y - 10);
      if (d < 7) set(x, y, d > 6 ? '#2a5a4a' : d > 4.5 ? '#5aa08a' : (x + y) % 3 ? '#7ac8a8' : '#3a7a6a');
      if (d < 3) set(x, y, '#ffd23f');
    }
    for (let k = 0; k < 18; k++) { const a = k * 1.3, r = 3 + (k % 5); set(10 + Math.cos(a) * r, 6 + Math.sin(a) * r * 0.6 - k * 0.2, k % 2 ? '#ffffff' : '#e8eef6'); }
  }));
}
// Linterna de piedra.
function stoneLanternSprite() {
  return memo('tk-stonelan', () => make(13, 13, (set) => {
    // techito de piedra a cuatro aguas con la luz asomando por el centro
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
      const ex = 6 - Math.abs(x - 6), ey = 6 - Math.abs(y - 6);
      let c = ey < ex ? (y < 6 ? '#f4ead8' : '#a89c88') : x < 6 ? '#d8ccb8' : '#a89c88';
      if (x === 0 || y === 0 || x === 12 || y === 12) c = '#7a7064';
      set(x, y, c);
    }
    for (let y = 5; y < 8; y++) for (let x = 5; x < 8; x++) set(x, y, y === 5 ? '#fff6c0' : '#ffd23f');
  }));
}

function sprite(f) {
  if (f.type !== 'deco') return null;
  switch (f.d) {
    case 'tree': return treeSprite(f.sp || 'platano', f.canopy || 3, PXM, f.v ?? Math.floor(hash2(f.x, f.y) * 3));
    case 'lantern': return lanternSprite(f.c || 0);
    case 'izakaya': return izakayaSprite(f.c || 0);
    case 'vending': return vendingSprite(f.c || 0);
    case 'bikes': return bikesSprite();
    case 'incense': return incenseSprite();
    case 'stoneLantern': return stoneLanternSprite();
    case 'umbrella': return umbrellaSprite(f.c || 0);
    case 'bench': return benchSprite();
    case 'flowers': return flowerbed(Math.round(f.w * PXM), Math.round(f.h * PXM), f.seed || 0, f.round !== false);
    default: return null;
  }
}
void rng;

const ORDER = (f) => {
  if (f.type === 'pave' || f.type === 'bridge') return 0;
  if (f.type === 'building') return 3;
  if (f.type === 'tower') return 4;
  if (f.type === 'deco' && (f.d === 'viaduct' || f.d === 'wheel' || f.d === 'redBridge')) return 5;
  if (f.type === 'deco' && f.d === 'gate') return 6;
  return 7;
};

export const TOKIO_THEME = {
  pal: PAL,
  ground, texturize, shadow, paint, sprite, isLow, isHigh,
  order: ORDER,
  shadowTint: [0.68, 0.74, 0.88],
  pad: (f) => (f.type === 'deco' ? (f.d === 'viaduct' ? 6 : f.d === 'gate' ? 24 : f.d === 'wheel' ? 36 : f.canopy ? f.canopy * 1.6 + 1 : 4) : f.type === 'building' ? 9 : f.type === 'bridge' ? 6 : 2),
  clearR: (f) => (f.d === 'tree' ? f.canopy || 3 : f.d === 'viaduct' || f.d === 'gate' || f.d === 'wheel' || f.d === 'incense' || f.d === 'redBridge' ? -1 : f.d === 'umbrella' ? 2 : f.d === 'flowers' ? -1 : f.d === 'izakaya' ? 1.2 : f.d === 'lantern' ? -1 : 1.2),
};

export class TokioRenderer extends WorldRenderer {
  constructor(scene, world, track, depth) { super(scene, world, track, depth, TOKIO_THEME); }
}

// Mapa a baja resolución (menú y minimapa).
export function tokioOverview(world, scale, x0 = 0, y0 = 0, w = world.w, h = world.h) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
  const ctx = cv.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
  for (const f of world.features) {
    if (f.bb[2] < x0 || f.bb[0] > x0 + w || f.bb[3] < y0 || f.bb[1] > y0 + h) continue;
    switch (f.type) {
      case 'ground': drawShape(ctx, f, f.island ? PAL.grass : PAL.ground); break;
      case 'park': drawShape(ctx, f, PAL.grass); break;
      case 'water': drawShape(ctx, f, f.river ? PAL.river : PAL.sea2); break;
      case 'sand': drawShape(ctx, f, PAL.sand); break;
      case 'sidewalk': case 'plaza': drawShape(ctx, f, f.temple ? PAL.gravel : PAL.walk); break;
      case 'pave': drawShape(ctx, f, f.pier ? PAL.wood : PAL.walk); break;
      case 'road': case 'bridge': drawShape(ctx, { ...f, width: Math.max(f.width, 1.4 / scale) }, f.red ? PAL.red : '#fffaf0'); break;
      case 'building': drawShape(ctx, f, f.style === 'tower' ? FACADE[(f.tone || 0) % FACADE.length] : f.style === 'modern' || f.style === 'expo' ? '#e8f0fa' : f.style === 'gatePost' ? PAL.red : TILE[(f.roof || 0) % TILE.length]); break;
      default: break;
    }
  }
  return cv;
}
