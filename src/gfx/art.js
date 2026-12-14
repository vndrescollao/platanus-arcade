// Pixel art del juego. Una sola paleta, luz desde arriba-izquierda, contorno de 1 px.
// Escala del mundo: 6 px por metro. Retratos de 32x32, íconos de 16x16.
import { PX } from './pixel.js';
import { bodyById } from '../data/vehicles.js';

export const P = {
  k: '#0b0f03', // contorno
  K: '#1a1d15',
  g: '#2a2d22',
  G: '#3a3f2e',
  m: '#5c6350',
  l: '#8a9178',
  L: '#b8c48d',
  W: '#f7ffd8',
  lime0: '#4d5c0a', lime1: '#a8c700', lime2: '#e1ff00',
  pink0: '#6b1f4a', pink1: '#d9479e', pink2: '#ff8fd2',
  blue0: '#16264d', blue1: '#2f5fd6', blue2: '#6f9cff',
  cyan0: '#0f3a55', cyan1: '#2aa0b8', cyan2: '#5ef0ff',
  red0: '#5a1414', red1: '#c4322b', red2: '#ff6a52',
  or0: '#6b3a12', or1: '#d9821f', or2: '#ffb84a', gold: '#ffe08a',
  vio0: '#3b2a6b', vio1: '#7d63d9', vio2: '#c9a2ff',
  grn0: '#12401a', grn1: '#2f9a45', grn2: '#6fe07a',
  skin0: '#8a5236', skin1: '#c98d68', skin2: '#e8bf9c', skin3: '#f5dcc4',
  hair0: '#140e0c', hair1: '#2e1f1a', hair2: '#4a3328',
  fur0: '#8a5a24', fur1: '#d9a24a', fur2: '#f0c878', fur3: '#fae6b4',
};

// Rampas de color de carrocería: [oscuro, base, claro]
export const COLOR_RAMPS = {
  '#e1ff00': [P.lime0, P.lime1, P.lime2],
  '#ff6ec7': [P.pink0, P.pink1, P.pink2],
  '#3a7bff': [P.blue0, P.blue1, P.blue2],
  '#5ef0ff': [P.cyan0, P.cyan1, P.cyan2],
  '#ff5a4e': [P.red0, P.red1, P.red2],
  '#ffb02e': [P.or0, P.or1, P.or2],
  '#c9a2ff': [P.vio0, P.vio1, P.vio2],
  '#f7ffd8': [P.m, P.L, P.W],
  '#2bd67b': [P.grn0, P.grn1, P.grn2],
  '#1d1d1d': [P.k, P.g, P.m],
};
const ramp = (c) => COLOR_RAMPS[c] || COLOR_RAMPS['#e1ff00'];

// Sombreado biselado: en los píxeles de color `c`, borde superior/izquierdo claro, inferior/derecho oscuro.
function bevel(px, c, light, dark, x0 = 0, y0 = 0, x1 = px.w, y1 = px.h) {
  const set = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (px.get(x, y) !== c) continue;
    const up = px.get(x, y - 1) === c, left = px.get(x - 1, y) === c;
    const down = px.get(x, y + 1) === c, right = px.get(x + 1, y) === c;
    if (dark && (!down || !right)) set.push([x, y, dark]);
    else if (light && (!up || !left)) set.push([x, y, light]);
  }
  for (const [x, y, col] of set) px.set(x, y, col);
}

// ======================= RETRATOS 32x32 =======================
// Retratos de Andrés y Konstanza: mitad izquierda reflejada + detalles asimétricos.
const HP = { k: P.k, h: P.hair0, j: P.hair1, H: P.hair2, s: P.skin2, S: P.skin1, L: P.skin3, w: P.W, r: P.red0, b: P.blue1, B: P.blue0, u: P.blue2, v: P.vio1, V: P.vio0, x: P.vio2, g: P.gold, p: P.pink2, l: P.l };
function mirrored(half, map, extra) {
  const rows = half.map((r) => r + [...r].reverse().map((c) => map[c] || c).join(''));
  const grid = rows.map((r) => [...r]);
  for (const [x, y, c] of extra) grid[y][x] = c;
  const px = new PX(32, 32);
  px.tpl(0, 0, grid.map((r) => r.join('')), HP);
  return px;
}
const ANDRES_HALF = ["................",
"..........kkkkkk",
"........kkhhhhhh",
".......khhhHhhhh",
"......khhHhhhhhh",
"......khhhhhhHhh",
".....khhhhhhhhhh",
".....khhhhhhhhhh",
".....khhhhhhhhhh",
".....khhhhhhhhhh",
".....khhhsssssss",
".....khhssssssss",
".....khshhhsssss",
".....khskwssssss",
".....kSskkssssss",
"......ksssssssss",
"......ksSsSssssS",
"......ksssssssss",
"......kssssjjjjj",
"......ksssjssssr",
".......kssssssss",
".......kSsssssjj",
"........kSsssjjj",
".........kSSsjjj",
"..........kkkkjj",
"............kSSS",
"........kkkkbSSS",
"......kkbbbbbbbb",
"....kkubbbbbbbbb",
"...kuubbbbbbbbbb",
"...kubbbbbbbbbbb",
"..kubbbbbbbbbbbb"];
const KONSTANZA_HALF = ["................",
"..........kkkkkk",
"........kkhhhhhh",
".......khhhhhhhh",
"......khhhhhhhhH",
".....khhhhhhhhhH",
".....khhhhhhhhss",
"....khhhhhhhssss",
"....khhhhhhsssss",
"....khhhhhssssss",
"...khhhhhsssssss",
"...khhhhssjjjsss",
"...khhhhskkkssss",
"...khhhhkwksksgg",
"...khhhhksksksss",
"...khhhhskkkssss",
"...khhhhsSsSsssS",
"...khhhhpsssssss",
"...khhhhhsssssss",
"...khhhhhsssrwww",
"...khhhhhhksssrr",
"...khhhhhhhkssss",
"...khhhhhhhhhkSS",
"...khhhhhhhhhkSS",
"...khhhhhhhhvvSS",
"..khhhhhhhvvvvgg",
"..khhhhhhvvvvvvv",
"..khhhhhvvvvvvvv",
"..khhhhxvvvvvvvv",
".khhhhhxvvvvvvvv",
".khhhhxvvvvvvvvv",
".khhhkxvvvvvvvvv"];
function portraitAndres() {
  const px = mirrored(ANDRES_HALF, { u: 'B' }, [[12, 10, 'h'], [13, 10, 'h'], [13, 11, 'h'], [12, 11, 'h'], [14, 10, 'h'], [19, 10, 'h'], [20, 10, 'h'], [9, 3, 'H'], [22, 4, 'H'], [20, 7, 'H'], [11, 7, 'H'], [16, 2, 'H'], [17, 2, 'H'], [15, 25, 'k'], [16, 25, 'k'], [22, 13, 'k'], [23, 13, 'w']]);
  // antebrazo con tatuaje de pluma
  px.rect(25, 27, 5, 5, P.skin2); px.rect(30, 27, 1, 5, P.skin1);
  for (const [x, y] of [[27, 28], [28, 29], [27, 30], [28, 31], [26, 29], [29, 30]]) px.set(x, y, P.blue0);
  px.rect(24, 26, 1, 6, P.k); px.rect(25, 26, 6, 1, P.k); px.rect(31, 27, 1, 5, P.k);
  return px;
}
function portraitKonstanza() {
  return mirrored(KONSTANZA_HALF, { x: 'V' }, [[22, 3, 'p'], [21, 4, 'p'], [22, 4, 'g'], [23, 4, 'p'], [22, 5, 'p'], [6, 12, 'H'], [5, 16, 'H'], [6, 21, 'H'], [26, 14, 'H'], [27, 19, 'H'], [25, 23, 'H'], [8, 8, 'H'], [23, 8, 'H'], [15, 19, 'l'], [16, 19, 'l']]);
}

function portraitPoker() {
  const px = new PX(32, 32);
  // orejas caídas
  px.ellipse(7, 17, 4, 8, P.fur0); px.ellipse(25, 17, 4, 8, P.fur0);
  // cabeza
  px.ellipse(16, 15, 10, 10, P.fur1);
  bevel(px, P.fur1, P.fur2, null);
  // hocico
  px.ellipse(16, 21, 6, 4.5, P.fur3);
  // collar
  px.rect(7, 27, 18, 2, P.pink1); px.set(16, 29, P.gold); px.set(15, 29, P.gold); px.set(16, 30, P.gold);
  px.ellipse(16, 31, 9, 2, P.fur1);
  // ojos
  px.rect(11, 14, 2, 2, P.k); px.set(11, 14, P.W); px.rect(19, 14, 2, 2, P.k); px.set(19, 14, P.W);
  px.set(10, 12, P.fur0); px.set(11, 12, P.fur0); px.set(20, 12, P.fur0); px.set(21, 12, P.fur0);
  // nariz
  px.rect(15, 18, 3, 2, P.k); px.set(15, 18, P.m);
  // boca y lengua
  px.set(16, 20, P.k); px.set(15, 21, P.k); px.set(17, 21, P.k); px.set(14, 21, P.fur1); px.set(18, 21, P.fur1);
  px.rect(16, 22, 2, 3, P.pink2); px.set(17, 24, P.pink1);
  px.outline(P.k);
  for (const [x, y] of [[13, 7], [14, 6], [15, 6], [18, 7]]) px.set(x, y, P.fur3);
  return px;
}

function portraitCaracol() {
  const px = new PX(32, 32);
  px.ellipse(19, 15, 10, 10, P.or1);
  bevel(px, P.or1, P.or2, P.or0);
  // espiral
  let a = 0;
  for (let i = 0; i < 60; i++) { a += 0.28; const r = 8.5 * (1 - i / 64); px.set(Math.round(19 + Math.cos(a) * r), Math.round(15 + Math.sin(a) * r), P.lime2); }
  px.ellipse(11, 24, 10, 5, P.grn2);
  bevel(px, P.grn2, null, P.grn1);
  px.rect(7, 12, 1, 9, P.grn2); px.rect(12, 11, 1, 10, P.grn2);
  px.ellipse(7.5, 11, 2.5, 2.5, P.W); px.ellipse(12.5, 10, 2.5, 2.5, P.W);
  px.set(8, 11, P.k); px.set(13, 10, P.k);
  px.rect(4, 25, 4, 1, P.k); px.set(8, 26, P.k);
  px.outline(P.k);
  return px;
}

function portraitLobo() {
  const px = new PX(32, 32);
  px.ellipse(16, 31, 13, 7, P.l);
  px.ellipse(16, 15, 10, 11, P.l);
  bevel(px, P.l, P.L, P.m);
  px.ellipse(16, 20, 6, 4, P.L);
  px.rect(10, 13, 3, 3, P.k); px.set(10, 13, P.W); px.rect(19, 13, 3, 3, P.k); px.set(19, 13, P.W);
  px.rect(15, 17, 3, 2, P.k);
  for (const [x0, y0, x1, y1] of [[13, 20, 8, 19], [13, 21, 8, 22], [19, 20, 24, 19], [19, 21, 24, 22]]) px.line(x0, y0, x1, y1, P.W);
  px.rect(9, 4, 14, 2, P.cyan1); px.rect(11, 3, 10, 1, P.cyan2); // gorro
  px.outline(P.k);
  return px;
}

function portraitGaviota() {
  const px = new PX(32, 32);
  px.ellipse(16, 30, 14, 6, P.l);
  bevel(px, P.l, P.L, P.m);
  px.ellipse(15, 15, 9, 10, P.W);
  bevel(px, P.W, null, P.L);
  px.tpl(19, 16, ['yyyyyy..', '.yyyyyyy', '..yyyr..'], { y: P.or2, r: P.red1 });
  px.rect(11, 12, 2, 2, P.k); px.rect(18, 12, 2, 2, P.k);
  px.rect(8, 5, 14, 2, P.or1); // visera
  px.outline(P.k);
  return px;
}

function portraitRobot() {
  const px = new PX(32, 32);
  px.tpl(11, 1, ['....oo....', '...oooo...', '..oooooo..'], { o: P.or1 });
  px.rect(7, 4, 18, 22, P.L);
  bevel(px, P.L, P.W, P.l);
  px.rect(9, 27, 14, 5, P.m);
  px.ellipse(16, 13, 6, 6, P.W);
  for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; px.set(Math.round(16 + Math.cos(t) * 6 - 0.5), Math.round(13 + Math.sin(t) * 6 - 0.5), P.pink1); }
  px.line(16, 13, 16, 9, P.k); px.line(16, 13, 19, 14, P.k);
  px.rect(10, 21, 12, 2, P.k); px.set(11, 21, P.lime2); px.set(14, 21, P.lime2); px.set(17, 21, P.lime2); px.set(20, 21, P.lime2);
  px.outline(P.k);
  return px;
}

function portraitJibia() {
  const px = new PX(32, 32);
  for (let k = 0; k < 6; k++) { const x = 7 + k * 3.6; px.rect(Math.round(x), 22, 2, 9 - (k % 2) * 2, P.pink1); }
  px.ellipse(16, 13, 9, 11, P.pink2);
  bevel(px, P.pink2, P.W, P.pink1);
  px.tpl(9, 0, ['....pppp....', '..pppppppp..', 'pppppppppppp'], { p: P.pink1 });
  px.ellipse(12, 15, 2.5, 2.5, P.W); px.ellipse(20, 15, 2.5, 2.5, P.W);
  px.rect(12, 15, 2, 2, P.k); px.rect(20, 15, 2, 2, P.k);
  px.outline(P.k);
  return px;
}

const PORTRAITS = { andres: portraitAndres, konstanza: portraitKonstanza, poker: portraitPoker, caracol: portraitCaracol, lobo: portraitLobo, gabi: portraitGaviota, campanil: portraitRobot, jibia: portraitJibia };
export function portraitPX(id) { return (PORTRAITS[id] || portraitAndres)(); }

// ======================= CABEZAS VISTAS DESDE ARRIBA (mirando a +x) =======================
const HEADS = {
  andres: { rows: ['.hhh.', 'hHhhs', 'hhhhs', 'hHhhs', '.hhh.'], pal: { h: P.hair0, H: P.hair2, s: P.skin2 } },
  konstanza: { rows: ['..hhh.', 'hhhhgs', 'hhHhhs', 'hhhhgs', '.phhh.'], pal: { h: P.hair0, H: P.hair2, s: P.skin2, g: P.gold, p: P.pink2 } },
  poker: { rows: ['.e....', 'effff.', '.fFffn', 'effff.', '.e....'], pal: { f: P.fur1, F: P.fur3, e: P.fur0, n: P.k } },
  caracol: { rows: ['.ooo..', 'oyooGG', 'oooo.G', 'oooGG.', '.ooo..'], pal: { o: P.or1, y: P.lime2, G: P.grn2 } },
  lobo: { rows: ['.lll.', 'lLlll', 'lllLk', 'lLlll', '.lll.'], pal: { l: P.l, L: P.L, k: P.k } },
  gabi: { rows: ['.www..', 'wwwwyy', 'wWwwy.', '.www..'], pal: { w: P.W, W: P.L, y: P.or2 } },
  campanil: { rows: ['LLLLL', 'LWWWL', 'LWpWL', 'LWWWL', 'LLLLL'], pal: { L: P.L, W: P.W, p: P.pink1 } },
  jibia: { rows: ['p.pp..', '.pppp.', 'ppPppp', '.pppp.', 'p.pp..'], pal: { p: P.pink1, P: P.pink2 } },
};
export function headPX(id) {
  const h = HEADS[id] || HEADS.andres;
  const px = new PX(h.rows[0].length, h.rows.length);
  px.tpl(0, 0, h.rows, h.pal);
  return px;
}

// ======================= VEHÍCULOS (vista superior, mirando a +x) =======================
// Tamaños en píxeles a 6 px/m.
export const VEH_SIZE = { kart: [15, 10], tata: [22, 11], sedan: [26, 11], hatch: [22, 11], micro: [42, 15], moto: [13, 6], pickup: [27, 12] };

function roundRect(px, x, y, w, h, r, c) {
  px.rect(x, y, w, h, c);
  for (let i = 0; i < r; i++) for (let j = 0; j < r - i; j++) {
    px.set(x + i, y + j, null); px.set(x + w - 1 - i, y + j, null);
    px.set(x + i, y + h - 1 - j, null); px.set(x + w - 1 - i, y + h - 1 - j, null);
  }
}

function wheels(px, xs, y0, y1, type, wl = 4) {
  const len = type === 'mini' ? wl - 1 : type === 'tierra' ? wl + 1 : wl;
  const thick = type === 'slick' || type === 'tierra' ? 2 : 1;
  for (const x of xs) {
    for (const y of [y0, y1]) {
      const yy = y === y0 ? y0 - (thick - 1) : y1;
      px.rect(x - Math.floor(len / 2), yy, len, thick, P.k);
      if (type === 'slick') px.set(x, yy + (y === y0 ? 0 : thick - 1), P.lime1);
      if (type === 'tierra') { px.set(x - 1, yy, P.G); px.set(x + 1, yy + 1, P.G); }
    }
  }
}

function applyDecal(px, decal, x0, x1, y0, y1, rc) {
  const cy = Math.floor((y0 + y1) / 2);
  if (decal === 'stripes') {
    for (let x = x0; x <= x1; x++) { if (px.get(x, cy - 1)) px.set(x, cy - 1, P.W); if (px.get(x, cy + 1)) px.set(x, cy + 1, P.W); }
  } else if (decal === 'flames') {
    const pts = [[0, -2], [1, -1], [2, -2], [3, -1], [4, -2], [0, 2], [1, 1], [2, 2], [3, 1], [4, 2], [0, -1], [0, 1], [1, 0], [0, 0]];
    for (const [dx, dy] of pts) px.set(x1 - dx, cy + dy, dx < 2 ? P.or2 : P.red1);
  } else if (decal === 'flowers') {
    for (const [fx, fy] of [[x0 + 1, cy - 2], [Math.floor((x0 + x1) / 2), cy + 2], [x1 - 1, cy - 1]]) {
      px.set(fx, fy, P.gold); px.set(fx - 1, fy, P.W); px.set(fx + 1, fy, P.W); px.set(fx, fy - 1, P.W); px.set(fx, fy + 1, P.W);
    }
  } else if (decal === 'stars') {
    for (const [fx, fy] of [[x0 + 1, cy - 2], [x1 - 1, cy + 2]]) { px.set(fx, fy, P.W); px.set(fx - 1, fy, P.gold); px.set(fx + 1, fy, P.gold); px.set(fx, fy - 1, P.gold); px.set(fx, fy + 1, P.gold); }
  } else if (decal === 'checker') {
    for (let x = x1 - 3; x <= x1; x++) for (let y = y0; y <= y1; y++) if (px.get(x, y) && (x + y) % 2) px.set(x, y, P.k);
  }
  void rc;
}

export function vehiclePX(charId, build) {
  const body = bodyById(build.body);
  const [w, h] = VEH_SIZE[body.id];
  const pad = 2;
  const px = new PX(w + pad * 2, h + pad * 2);
  const [c0, c1, c2] = ramp(build.color);
  const ox = pad, oy = pad;
  const wt = build.wheels;
  const head = headPX(charId);
  const sp = build.spoiler;
  const spoiler = () => {
    if (sp === 'none') return;
    if (sp === 'alto') { px.rect(ox - 1, oy - 1, 2, h + 2, P.k); px.rect(ox, oy, 1, h, P.lime2); }
    else { px.rect(ox, oy + 1, 1, h - 2, c0); }
  };
  const stamp = (x, y) => px.stamp(head, Math.round(x - head.w / 2), Math.round(y - head.h / 2));

  if (body.id === 'kart') {
    wheels(px, [ox + 3, ox + w - 4], oy + 1, oy + h - 2, wt, 4);
    px.rect(ox + 1, oy + 2, w - 3, h - 4, P.g); // chasis
    roundRect(px, ox + 2, oy + 3, w - 5, h - 6, 1, c1); // pontones
    px.rect(ox + w - 5, oy + 3, 4, h - 6, c1);
    px.set(ox + w - 1, oy + Math.floor(h / 2) - 1, c1); px.set(ox + w - 1, oy + Math.floor(h / 2), c1); // nariz
    bevel(px, c1, c2, c0);
    applyDecal(px, build.decal, ox + w - 6, ox + w - 2, oy + 3, oy + h - 4, c1);
    px.rect(ox + 3, oy + 3, 5, h - 6, P.K); // asiento
    spoiler();
    stamp(ox + 5.5, oy + h / 2);
    px.set(ox + 9, oy + Math.floor(h / 2) - 1, P.L); px.set(ox + 9, oy + Math.floor(h / 2), P.L); // volante
  } else if (body.id === 'moto') {
    px.rect(ox, oy + 2, 3, 2, P.k); px.rect(ox + w - 3, oy + 2, 3, 2, P.k);
    roundRect(px, ox + 2, oy + 1, w - 4, h - 2, 1, c1);
    bevel(px, c1, c2, c0);
    px.rect(ox + w - 4, oy - 1, 1, h + 2, P.L); // manubrio
    if (sp !== 'none') px.rect(ox + 1, oy, 1, h, sp === 'alto' ? P.lime2 : c0);
    stamp(ox + 6, oy + h / 2);
  } else if (body.id === 'micro') {
    wheels(px, [ox + 7, ox + w - 9], oy, oy + h - 1, wt, 5);
    roundRect(px, ox, oy + 1, w, h - 2, 2, P.L);
    // franjas de color propias (no copian ninguna empresa)
    px.rect(ox + 2, oy + 1, w - 4, 2, c1); px.rect(ox + 2, oy + h - 3, w - 4, 2, c1);
    px.rect(ox + 2, oy + 3, w - 4, 1, c2); px.rect(ox + 2, oy + h - 4, w - 4, 1, c0);
    bevel(px, P.L, P.W, P.l, ox, oy + 4, ox + w, oy + h - 4);
    for (let k = 0; k < 3; k++) px.rect(ox + 7 + k * 9, oy + 5, 5, h - 10, P.l); // equipos del techo
    px.rect(ox + w - 4, oy + 3, 2, h - 6, P.cyan0); px.set(ox + w - 4, oy + 4, P.cyan2); // parabrisas
    px.rect(ox + w - 1, oy + 4, 1, h - 8, P.lime2); // letrero de recorrido
    applyDecal(px, build.decal, ox + 2, ox + 6, oy + 4, oy + h - 5, c1);
    spoiler();
    stamp(ox + w - 7, oy + 5);
  } else {
    // autos
    const id = body.id;
    const r = id === 'tata' ? 3 : id === 'hatch' ? 2 : id === 'pickup' ? 1 : 2;
    const wf = Math.round(w * 0.22), wb = Math.round(w * 0.78);
    wheels(px, [ox + wf, ox + wb], oy, oy + h - 1, wt, 4);
    roundRect(px, ox, oy + 1, w, h - 2, r, c1);
    bevel(px, c1, c2, c0);
    let g0, g1, rw;
    if (id === 'pickup') { g0 = 0.48; g1 = 0.74; rw = 1; } else if (id === 'sedan') { g0 = 0.3; g1 = 0.68; rw = 2; } else if (id === 'hatch') { g0 = 0.14; g1 = 0.66; rw = 1; } else { g0 = 0.16; g1 = 0.68; rw = 2; }
    const gx0 = ox + Math.round(w * g0), gx1 = ox + Math.round(w * g1);
    // parabrisas (adelante) y luneta (atrás)
    for (let y = oy + 2; y <= oy + h - 3; y++) {
      const edge = y === oy + 2 || y === oy + h - 3;
      px.set(gx1 - 1, y, P.cyan0); px.set(gx1 - 2, y, edge ? c1 : P.cyan0); if (!edge) px.set(gx1 - 3, y, P.cyan0);
      for (let k = 0; k < rw; k++) px.set(gx0 + k, y, edge && k === rw - 1 ? c1 : P.cyan0);
    }
    px.set(gx1 - 2, oy + 3, P.cyan2); px.set(gx1 - 1, oy + 3, P.cyan1);
    // ventanas laterales
    for (let x = gx0 + rw; x < gx1 - 3; x++) { px.set(x, oy + 2, P.cyan0); px.set(x, oy + h - 3, P.cyan0); }
    // techo
    px.rect(gx0 + rw, oy + 3, gx1 - gx0 - rw - 3, h - 6, c1);
    px.rect(gx0 + rw, oy + 3, gx1 - gx0 - rw - 3, 1, c2);
    px.rect(gx0 + rw, oy + h - 4, gx1 - gx0 - rw - 3, 1, c0);
    // espejos
    px.set(gx1 - 2, oy, c1); px.set(gx1 - 2, oy + h - 1, c1);
    // capó: línea de brillo
    for (let x = gx1 + 1; x < ox + w - 2; x++) px.set(x, oy + 2, c2);
    if (id === 'pickup') {
      px.rect(ox + 2, oy + 3, gx0 - ox - 3, h - 6, P.K); // pick-up abierta
      px.rect(ox + 3, oy + 4, 4, h - 8, P.or1); px.set(ox + 3, oy + 4, P.or2); // fardo
    }
    applyDecal(px, build.decal, gx1 + 1, ox + w - 2, oy + 2, oy + h - 3, c1);
    // luces
    px.set(ox + w - 1, oy + 2, P.gold); px.set(ox + w - 1, oy + h - 3, P.gold);
    px.set(ox, oy + 2, P.red1); px.set(ox, oy + h - 3, P.red1);
    if (id === 'tata') { px.set(ox + w - 3, oy + Math.floor(h / 2), P.lime2); } // sello de certificación
    spoiler();
  }
  px.outline(P.k);
  return px;
}

// ======================= ÍCONOS 16x16 =======================
const ICONS = {
  sopaipilla: () => {
    const px = new PX(16, 16);
    px.ellipse(9, 8, 6, 6, P.or1); bevel(px, P.or1, P.or2, P.or0);
    px.set(8, 6, P.or0); px.set(11, 9, P.or0); px.set(7, 10, P.or0);
    px.rect(0, 6, 3, 1, P.cyan2); px.rect(1, 9, 2, 1, P.cyan2);
    px.outline(P.k); return px;
  },
  sopaipilla3: () => {
    const px = new PX(16, 16);
    for (const [x, y] of [[5, 5], [11, 6], [8, 11]]) px.ellipse(x, y, 3.5, 3.5, P.or1);
    bevel(px, P.or1, P.or2, P.or0);
    px.outline(P.k); return px;
  },
  vientosur: () => {
    const px = new PX(16, 16);
    for (const y of [4, 8, 12]) { px.rect(1, y, 9, 1, P.cyan2); px.set(10, y - 1, P.cyan2); px.set(11, y - 2, P.cyan2); px.set(10, y - 3, P.cyan1); }
    px.tpl(10, 9, ['..y..', '.yyy.', 'yyyyy', '.y.y.'], { y: P.lime2 });
    px.outline(P.k); return px;
  },
  paraguas: () => {
    const px = new PX(16, 16);
    px.ellipse(8, 7, 7, 5, P.vio2);
    for (let y = 7; y < 13; y++) for (let x = 0; x < 16; x++) if (px.get(x, y) === P.vio2) px.set(x, y, null);
    for (const x of [4, 8, 12]) for (let y = 2; y < 7; y++) if (px.get(x, y)) px.set(x, y, P.pink2);
    px.rect(8, 7, 1, 7, P.W); px.set(7, 13, P.W); px.set(6, 12, P.W);
    px.outline(P.k); return px;
  },
  empanada: () => {
    const px = new PX(16, 16);
    px.ellipse(8, 11, 7, 7, P.or2);
    for (let y = 11; y < 16; y++) for (let x = 0; x < 16; x++) px.set(x, y, null);
    bevel(px, P.or2, P.gold, P.or1);
    for (let x = 2; x < 15; x += 2) px.set(x, 10, P.or0);
    px.rect(0, 3, 2, 1, P.W); px.rect(0, 6, 3, 1, P.W);
    px.outline(P.k); return px;
  },
  gaviota: () => {
    const px = new PX(16, 16);
    px.tpl(0, 4, ['ww............ww', '.www........www.', '..wwww....wwww..', '....wwwyywww....', '......wyyw......', '.......yy.......'], { w: P.W, y: P.or2 });
    px.outline(P.k); return px;
  },
  aceite: () => {
    const px = new PX(16, 16);
    px.ellipse(8, 9, 7, 5, P.vio0); px.ellipse(11, 6, 3, 3, P.vio0);
    px.set(6, 8, P.vio2); px.set(7, 8, P.vio1); px.set(10, 10, P.cyan1);
    px.outline(P.k); return px;
  },
  conos: () => {
    const px = new PX(16, 16);
    for (const ox of [1, 6, 11]) px.tpl(ox, ox === 6 ? 3 : 6, ['..o..', '..o..', '.WWW.', '.ooo.', 'ooooo', 'kkkkk'], { o: P.or1, W: P.W, k: P.G });
    px.outline(P.k); return px;
  },
  jibia: () => {
    const px = new PX(16, 16);
    px.ellipse(8, 6, 4.5, 5, P.pink2); bevel(px, P.pink2, P.W, P.pink1);
    for (const x of [5, 7, 9, 11]) px.rect(x, 10, 1, 4, P.pink1);
    px.set(6, 6, P.k); px.set(10, 6, P.k);
    px.ellipse(13, 13, 2, 2, P.K); px.ellipse(2, 12, 1.5, 1.5, P.K);
    px.outline(P.k); return px;
  },
  nube: () => {
    const px = new PX(16, 16);
    px.ellipse(5, 7, 4, 3.5, P.L); px.ellipse(10, 5, 4.5, 4, P.L); px.ellipse(12, 8, 3.5, 3, P.L); px.rect(4, 7, 9, 3, P.L);
    bevel(px, P.L, P.W, P.l);
    for (const x of [4, 7, 10, 13]) { px.set(x, 12, P.cyan2); px.set(x - 1, 14, P.cyan1); }
    px.outline(P.k); return px;
  },
  llave: () => {
    const px = new PX(16, 16);
    px.line(3, 13, 10, 6, P.lime2); px.line(4, 13, 11, 6, P.lime2); px.line(3, 12, 10, 5, P.lime1);
    px.ellipse(11.5, 4.5, 3.5, 3.5, P.lime2); px.set(12, 3, null); px.set(13, 4, null); px.set(12, 4, null);
    px.rect(12, 11, 3, 1, P.pink2); px.rect(13, 10, 1, 3, P.pink2);
    px.outline(P.k); return px;
  },
  iman: () => {
    const px = new PX(16, 16);
    px.ellipse(8, 7, 6, 6, P.red1); px.ellipse(8, 7, 3, 3, null);
    for (let y = 7; y < 14; y++) { px.rect(2, y, 3, 1, P.red1); px.rect(11, y, 3, 1, P.red1); }
    for (let y = 7; y < 16; y++) for (let x = 5; x < 11; x++) px.set(x, y, null);
    px.rect(2, 12, 3, 2, P.W); px.rect(11, 12, 3, 2, P.W);
    px.outline(P.k); return px;
  },
};
export function iconPX(id) { return (ICONS[id] || ICONS.sopaipilla)(); }

// Caja de comodín (12x12): cubo neón con brillo
export function boxPX(frame = 0) {
  const px = new PX(12, 12);
  px.rect(1, 1, 10, 10, frame % 2 ? P.pink1 : P.vio1);
  bevel(px, frame % 2 ? P.pink1 : P.vio1, P.pink2, P.vio0);
  px.tpl(3, 2, ['...yy', '..yy.', '.yyyy', '...y.', '..y..', '.y...', 'y....'], { y: P.lime2 });
  px.outline(P.k);
  return px;
}

export function gliderPX(color) {
  const [c0, c1, c2] = ramp(color);
  const px = new PX(9, 24);
  px.ellipse(5, 12, 4, 12, c1);
  bevel(px, c1, c2, c0);
  for (let y = 2; y < 22; y += 5) px.rect(1, y, 8, 1, c0);
  px.outline(P.k);
  return px;
}

export function conePX() { const px = new PX(5, 5); px.tpl(0, 0, ['.ooo.', 'oWWWo', 'ooooo', 'oWWWo', '.ooo.'], { o: P.or1, W: P.W }); px.outline(P.k); return px; }
export function oilPX() { const px = new PX(14, 12); px.ellipse(7, 6, 6, 5, P.vio0); px.ellipse(4, 4, 2, 1.5, P.vio1); px.set(9, 7, P.cyan1); return px; }
export function cloudPX() { const px = new PX(16, 9); px.ellipse(5, 5, 4, 3.5, P.l); px.ellipse(10, 4, 4.5, 4, P.l); px.rect(4, 5, 9, 3, P.l); bevel(px, P.l, P.L, P.m); px.outline(P.k); return px; }
export function dronePX() {
  const px = new PX(14, 14);
  px.line(2, 2, 11, 11, P.m); px.line(11, 2, 2, 11, P.m);
  for (const [x, y] of [[2, 2], [11, 2], [2, 11], [11, 11]]) px.ellipse(x + 0.5, y + 0.5, 2.5, 2.5, P.L);
  px.rect(5, 5, 4, 4, P.lime2);
  px.outline(P.k);
  return px;
}
