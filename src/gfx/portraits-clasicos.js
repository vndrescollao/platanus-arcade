// Retratos de los personajes clásicos: volumen con rampas de color, sombra proyectada, contorno selectivo,
// ojos grandes con iris degradado y doble brillo. Diseños propios desde los textos originales.
import { PX } from './pixel.js';
import { ramp, shadeVolumes, selout, mix } from './shade.js';

const S = 48;
const INK = '#2a1420';
const pts = (px, list, c) => { for (const [x, y] of list) px.set(x, y, c); };
// Pinta solo donde ya hay color `on` (para detalles dentro de una zona).
const paintOn = (px, x, y, c, on) => { if (on.includes(px.get(x, y))) px.set(x, y, c); };

function ellipseFill(px, cx, cy, rx, ry, c, test) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1 && (!test || test(x, y))) px.set(x, y, c);
  }
}
function poly(px, P, c) {
  let y0 = Infinity, y1 = -Infinity;
  for (const [, y] of P) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
      if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) px.set(x, y, c);
  }
}

// Ojo 6x7 con párpado grueso, iris en degradado y dos brillos.
function eye(px, x, y, iris, flip = false, lash = false, lid = '#3a1a22') {
  const [i0, i1, i2] = iris;
  const rows = [
    '.kkkk.',
    'kkkkkk',
    'kWWaak',
    'kWa11k',
    'ka1122',
    'k1w22k',
    '.LLLL.',
  ];
  const r = flip ? rows.map((s) => [...s].reverse().join('')) : rows;
  const pal = { k: lid, W: '#ffffff', a: i0, 1: i1, 2: i2, w: '#ffffff', L: null };
  r.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && ch !== 'L' && pal[ch]) px.set(x + i, y + j, pal[ch]); }));
  // la esquina exterior inferior "2" es iris, no borde
  if (lash) {
    const ox = flip ? x - 1 : x + 6;
    px.set(ox, y + 1, lid); px.set(ox, y + 2, lid);
  }
}

function brows(px, y, c, lx = 14, rx = 29, w = 4) {
  px.rect(lx, y, w, 1, c); px.rect(rx + 6 - w, y, w, 1, c);
}

function blush(px, y, c = '#ff8a9a') {
  for (const x of [12, 13, 14]) px.set(x, y, c);
  for (const x of [33, 34, 35]) px.set(x, y, c);
  px.set(13, y - 1, mix(c, '#ffffff', 0.4)); px.set(34, y - 1, mix(c, '#ffffff', 0.4));
}

// Sonrisa pequeña y tierna (boca abierta de 3 px con lengua)
function mouth(px, x, y) {
  px.tpl(x, y, ['m...m', '.mrm.'], { m: '#7a2a32', r: '#e8606a' });
}

// Cuerpo humano: hombros redondeados, cuello y cabeza (todo en colores base).
function body(px, skin, cloth) {
  ellipseFill(px, 24, 55, 20, 15, cloth);
  const neck = mix(skin, '#c06a6a', 0.22);
  px.rect(20, 33, 8, 9, neck);
  ellipseFill(px, 24, 40, 4, 2.2, neck);
  return neck;
}
function head(px, skin, cx = 24) {
  ellipseFill(px, cx - 12.5, 26, 2.6, 3.6, skin); ellipseFill(px, cx + 12.5, 26, 2.6, 3.6, skin);
  ellipseFill(px, cx, 23, 12.5, 12, skin);
  ellipseFill(px, cx, 27.5, 11, 8.5, skin);
}

// Anillo de brillo del pelo (arco) solo sobre el pelo.
function hairRing(px, cx, cy, rx, ry, a0, a1, c, on) {
  for (let t = a0; t <= a1; t += 0.02) {
    const x = Math.round(cx + Math.cos(t) * rx), y = Math.round(cy + Math.sin(t) * ry);
    paintOn(px, x, y, c, on);
  }
}
// Mechón: curva de Bézier cuadrática pintada en `c` solo sobre `on`.
function strand(px, x0, y0, x1, y1, x2, y2, c, on) {
  for (let t = 0; t <= 1; t += 0.03) {
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
    paintOn(px, Math.round(x), Math.round(y), c, on);
  }
}

// Pelo con mechones: líneas oscuras que bajan desde la coronilla y un brillo marcado.
function hairDetail(px, base, { cx = 24, top = 4, ring = [24, 15, 11, 7], clumps = [], ends = [] } = {}) {
  const H = ramp(base), on = [...H];
  for (const [x1, y1, x2, y2] of clumps) strand(px, cx + (x2 - cx) * 0.15, top + 2, x1, y1, x2, y2, H[0], on);
  const [rx0, ry0, rrx, rry] = ring;
  for (const off of [0, 1]) {
    hairRing(px, rx0, ry0 + off, rrx, rry, Math.PI * 1.12, Math.PI * 1.36, off ? H[5] : '#fffdf0', on);
    hairRing(px, rx0, ry0 + off, rrx, rry, Math.PI * 1.56, Math.PI * 1.74, off ? H[5] : '#fffdf0', on);
  }
  for (const [x0, y0, x1, y1, x2, y2] of ends) strand(px, x0, y0, x1, y1, x2, y2, H[2], on);
  return H;
}

// ===================== ALICIA =====================
function alicia() {
  const px = new PX(S, S);
  const HAIR = '#f2c35e', SKIN = '#fcd6b8', DRESS = '#e64a62', APRON = '#fbf6ee', BAND = '#2e2a52';
  // pelo trasero largo y liso
  poly(px, [[8, 18], [11, 8], [18, 3], [30, 3], [37, 8], [40, 18], [42, 40], [40, 47], [8, 47], [6, 40]], HAIR);
  const NECK = body(px, SKIN, DRESS);
  // mangas abullonadas
  ellipseFill(px, 8, 46, 6, 5, DRESS); ellipseFill(px, 40, 46, 6, 5, DRESS);
  // delantal con tirantes
  poly(px, [[17, 42], [31, 42], [33, 48], [15, 48]], APRON);
  px.rect(14, 40, 3, 8, APRON); px.rect(31, 40, 3, 8, APRON);
  head(px, SKIN);
  // pelo frontal: frente despejada, con dos mechones que enmarcan la cara
  ellipseFill(px, 24, 15, 14, 10.5, HAIR, (x, y) => y <= 12 + Math.abs(x + 0.5 - 24) * 0.45);
  poly(px, [[10, 13], [15, 13], [14, 24], [13, 33], [10, 38], [9, 28]], HAIR);
  poly(px, [[38, 13], [33, 13], [34, 24], [35, 33], [38, 38], [39, 28]], HAIR);
  // cintillo
  for (let x = 10; x <= 38; x++) {
    const dx = (x + 0.5 - 24) / 14.2; const y = Math.round(15 - Math.sqrt(Math.max(0, 1 - dx * dx)) * 8.8);
    px.set(x, y, BAND); px.set(x, y + 1, BAND);
  }
  shadeVolumes(px, { bases: [HAIR, SKIN, NECK, DRESS, APRON, BAND], casters: [HAIR, BAND, SKIN], receivers: [SKIN, NECK], soft: [SKIN, NECK] });
  hairDetail(px, HAIR, {
    top: 3, ring: [24, 16, 12, 8.5],
    clumps: [[13, 12, 11, 30], [18, 7, 15, 12], [30, 7, 33, 12], [35, 12, 37, 30], [24, 5, 24, 8]],
    ends: [[8, 30, 7, 40, 9, 46], [11, 36, 11, 42, 13, 46], [40, 30, 41, 40, 39, 46], [37, 36, 37, 42, 35, 46]],
  });
  const B = ramp(BAND); for (let x = 14; x < 20; x++) paintOn(px, x, Math.round(15 - Math.sqrt(Math.max(0, 1 - ((x + 0.5 - 24) / 14.2) ** 2)) * 8.8), B[5], [BAND, ...B]);
  // volantes del delantal y moño
  const A = ramp(APRON);
  for (let x = 17; x < 32; x += 2) px.set(x, 43, A[2]);
  px.tpl(21, 40, ['rr.rr', 'rRrRr', 'rr.rr'], { r: '#c8324a', R: '#ff7a8a' });
  // cara
  brows(px, 18, ramp(HAIR)[1], 14, 29, 3);
  eye(px, 13, 21, ['#1e2c66', '#3a68c8', '#86c0fa'], false, true);
  eye(px, 29, 21, ['#1e2c66', '#3a68c8', '#86c0fa'], true, true);
  blush(px, 29);
  px.set(24, 28, ramp(SKIN)[2]);
  mouth(px, 22, 30);
  selout(px, INK);
  return px;
}

// ===================== CHESHIRE =====================
function cheshire() {
  const px = new PX(S, S);
  const FUR = '#f2a24a', CREAM = '#fff0dc', EAR = '#ffb0c0';
  ellipseFill(px, 24, 54, 17, 13, FUR);
  ellipseFill(px, 24, 54, 8, 10, CREAM);
  // orejas
  poly(px, [[7, 2], [19, 11], [9, 18]], FUR); poly(px, [[41, 2], [29, 11], [39, 18]], FUR);
  poly(px, [[9, 6], [16, 11], [10, 15]], EAR); poly(px, [[39, 6], [32, 11], [38, 15]], EAR);
  // cabeza ancha con mejillas peludas
  ellipseFill(px, 24, 22, 15.5, 12.5, FUR);
  ellipseFill(px, 24, 27, 14, 9.5, FUR);
  poly(px, [[8, 24], [4, 30], [9, 30], [6, 34], [12, 33]], FUR);
  poly(px, [[40, 24], [44, 30], [39, 30], [42, 34], [36, 33]], FUR);
  ellipseFill(px, 24, 30, 12, 6.5, CREAM);
  shadeVolumes(px, { bases: [FUR, CREAM, EAR] });
  const F = ramp(FUR);
  // rayas atigradas
  for (const [x0, y0, x1, y1] of [[24, 9, 24, 14], [21, 10, 22, 14], [27, 10, 26, 14], [9, 19, 13, 20], [8, 22, 12, 23], [39, 19, 35, 20], [40, 22, 36, 23]]) {
    strand(px, x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1, F[1], [...F]);
  }
  for (const [x, y] of [[12, 44], [11, 46], [36, 44], [37, 46]]) px.set(x, y, F[1]);
  // ojos verdes pícaros (párpado medio cerrado)
  eye(px, 13, 18, ['#1e4a14', '#5aa82a', '#b8f05a']);
  eye(px, 29, 18, ['#1e4a14', '#5aa82a', '#b8f05a'], true);
  px.rect(13, 19, 6, 1, '#3a1a22'); px.rect(29, 19, 6, 1, '#3a1a22');
  // nariz
  px.tpl(22, 25, ['nnnn', '.nn.'], { n: '#e0607e' }); px.set(22, 25, '#ff9ab0');
  // gran sonrisa de oreja a oreja
  px.tpl(11, 27, [
    'm.......................m'.slice(0, 26),
    'mm....................mm',
    '.mWWmWWmWWmWWmWWmWWmWWm.',
    '..mWWWWWWWWWWWWWWWWWWm..',
    '...mmWWWWWWWWWWWWWWmm...',
    '.....mmmmmmmmmmmmmm.....',
  ], { m: '#5a1a2a', W: '#ffffff' });
  // bigotes
  pts(px, [[3, 27], [4, 27], [5, 28], [3, 31], [4, 31], [44, 27], [43, 27], [42, 28], [44, 31], [43, 31]], '#fffaf0');
  // pañuelo
  selout(px, INK);
  return px;
}

// ===================== PINCOYA =====================
// Espíritu del mar de Chiloé: joven de pelo largo y dorado, vestida con algas.
function pincoya() {
  const px = new PX(S, S);
  const HAIR = '#f6b440', SKIN = '#fcd6b8', KELP = '#2ea88e', SHELL = '#ffc6da';
  // pelo trasero en ondas grandes (borde festoneado)
  for (let y = 6; y < 48; y++) {
    const wave = Math.sin(y * 0.42) * 2.4;
    const half = y < 18 ? 12 + (y - 6) * 0.5 : 18;
    px.rect(Math.round(24 - half - wave), y, Math.round(half * 2 + wave * 2), 1, HAIR);
  }
  ellipseFill(px, 24, 16, 15.5, 12.5, HAIR);
  const NECK = body(px, SKIN, KELP);
  head(px, SKIN);
  // flequillo de lado con onda
  ellipseFill(px, 24, 15, 14.5, 10.5, HAIR, (x, y) => y <= (x < 22 ? 13 + (22 - x) * 0.6 : 9.5 + (x - 22) * 0.5));
  poly(px, [[10, 13], [14, 13], [13, 22], [14, 30], [12, 36], [9, 30]], HAIR);
  poly(px, [[38, 13], [34, 13], [35, 22], [34, 30], [36, 36], [39, 30]], HAIR);
  // mechones ondulados delante de los hombros
  for (let y = 30; y < 48; y++) { const w = Math.round(Math.sin(y * 0.5) * 1.8); px.rect(5 + w, y, 7, 1, HAIR); px.rect(36 - w, y, 7, 1, HAIR); }
  shadeVolumes(px, { bases: [HAIR, SKIN, NECK, KELP], casters: [HAIR, SKIN], receivers: [SKIN, NECK], soft: [SKIN, NECK] });
  const H = hairDetail(px, HAIR, {
    top: 4, ring: [24, 16, 12, 8.5],
    clumps: [[17, 8, 13, 16], [30, 7, 34, 13], [24, 5, 21, 9]],
    ends: [],
  });
  // ondas: curvas en S en tono oscuro y brillo en cada onda
  const on = [...H, '#fffdf0'];
  for (const x0 of [8, 39]) for (let y = 30; y < 47; y++) { const w = Math.round(Math.sin(y * 0.5) * 1.8); const xx = x0 + (x0 < 24 ? w : -w); paintOn(px, xx, y, H[1], on); if (y % 6 === 2) paintOn(px, xx + (x0 < 24 ? 2 : -2), y, H[5], on); }
  for (const x0 of [11, 36]) for (let y = 16; y < 34; y++) { const w = Math.round(Math.sin(y * 0.42) * 1.2); paintOn(px, x0 + w, y, H[1], on); }
  // estrella de mar y concha en el pelo
  px.tpl(30, 5, ['..s..', '.sSs.', 'sSSSs', '.sss.', 's...s'], { s: '#ff7a5a', S: '#ffc8a8' });
  px.tpl(11, 9, ['.cc', 'cCc', 'cc.'], { c: SHELL, C: '#ff8eb4' });
  // vestido de algas: hojas onduladas claras
  const K = ramp(KELP), kon = [...K];
  for (const x of [14, 19, 24, 29, 34]) { strand(px, x, 48, x - 2, 45, x, 42, K[5], kon); strand(px, x + 1, 48, x - 1, 45, x + 1, 42, K[4], kon); }
  // collar de perlas
  for (const [x, y] of [[18, 40], [20, 41], [22, 41], [24, 42], [26, 41], [28, 41], [30, 40]]) px.set(x, y, '#ffffff');
  brows(px, 18, H[1], 14, 29, 3);
  eye(px, 13, 21, ['#0c3a48', '#1f8a9a', '#72e6dc'], false, true);
  eye(px, 29, 21, ['#0c3a48', '#1f8a9a', '#72e6dc'], true, true);
  blush(px, 29);
  px.set(24, 28, ramp(SKIN)[2]);
  mouth(px, 22, 30);
  selout(px, INK);
  return px;
}


// ===================== CAPERUCITA =====================
// Perrault y Grimm: niña con caperuza roja.
function caperucita() {
  const px = new PX(S, S);
  const RED = '#e2384c', LINING = '#a8243c', SKIN = '#fbd0b0', HAIR = '#7a4026', BLOUSE = '#fbf4ea';
  // caperuza: capucha y capa
  ellipseFill(px, 24, 21, 18, 17, RED);
  poly(px, [[7, 22], [41, 22], [46, 48], [2, 48]], RED);
  ellipseFill(px, 24, 24, 14.5, 14, LINING);
  const NECK = body(px, SKIN, BLOUSE);
  // capa sobre los hombros
  poly(px, [[4, 48], [9, 38], [17, 41], [15, 48]], RED); poly(px, [[44, 48], [39, 38], [31, 41], [33, 48]], RED);
  head(px, SKIN);
  // pelo castaño con flequillo y dos trenzas
  ellipseFill(px, 24, 16, 13.5, 9.5, HAIR, (x, y) => y <= 15 + ((x % 4) === 0 ? 1 : 0) + (x < 14 || x > 34 ? 8 : 0));
  poly(px, [[10, 16], [14, 15], [14, 27], [11, 31]], HAIR); poly(px, [[38, 16], [34, 15], [34, 27], [37, 31]], HAIR);
  // borde de la capucha sobre la frente
  for (let x = 7; x <= 41; x++) {
    const dx = (x + 0.5 - 24) / 17; const y = Math.round(21 - Math.sqrt(Math.max(0, 1 - dx * dx)) * 15.5);
    px.rect(x, y, 1, 4, RED);
  }
  shadeVolumes(px, { bases: [RED, LINING, SKIN, NECK, HAIR, BLOUSE], casters: [RED, HAIR, SKIN], receivers: [SKIN, NECK, HAIR], soft: [SKIN, NECK] });
  const R = ramp(RED), H = ramp(HAIR);
  // pliegues de la capucha y brillo
  for (const [a, b, c2, d] of [[12, 8, 9, 20], [36, 8, 39, 20], [24, 4, 24, 7]]) strand(px, a, b, (a + c2) / 2 - 1, (b + d) / 2, c2, d, R[1], [...R]);
  hairRing(px, 24, 22, 15.5, 16, Math.PI * 1.15, Math.PI * 1.4, R[5], [...R]);
  // mechones del flequillo
  for (const x of [17, 21, 26, 30]) strand(px, x, 10, x - 1, 13, x - 1, 16, H[0], [...H]);
  hairRing(px, 24, 16, 9, 5, Math.PI * 1.15, Math.PI * 1.4, H[4], [...H]);
  // lazo y botones
  px.tpl(19, 39, ['rr....rr', 'rrrRRrrr', 'rr.RR.rr', '..r..r..', '.r....r.'], { r: '#e2384c', R: '#a8243c' });
  px.set(24, 45, '#e2384c'); px.set(24, 47, '#e2384c');
  // margarita en la capa
  px.tpl(37, 42, ['.w.', 'wyw', '.w.'], { w: '#ffffff', y: '#ffd040' });
  brows(px, 18, H[1], 14, 29, 3);
  eye(px, 13, 21, ['#3a1e12', '#86522e', '#d49a5a'], false, true);
  eye(px, 29, 21, ['#3a1e12', '#86522e', '#d49a5a'], true, true);
  blush(px, 29);
  px.set(24, 28, ramp(SKIN)[2]);
  mouth(px, 22, 30);
  selout(px, INK);
  return px;
}

// ===================== HOLMES =====================
// Conan Doyle: gorra de dos viseras con orejeras atadas arriba y capa corta.
function holmes() {
  const px = new PX(S, S);
  const TWEED = '#9c8462', CAPE = '#7c6a54', SKIN = '#f8d2b2', HAIR = '#3a2a24', SHIRT = '#fbf4ea';
  const NECK = body(px, SKIN, CAPE);
  poly(px, [[19, 39], [29, 39], [27, 44], [21, 44]], SHIRT);
  head(px, SKIN);
  ellipseFill(px, 24, 17, 13.5, 8, HAIR, (x, y) => y <= 19 + (x < 14 || x > 34 ? 4 : 0));
  // gorra: copa, visera delantera y trasera
  ellipseFill(px, 24, 12, 14, 9, TWEED, (x, y) => y <= 15);
  poly(px, [[8, 15], [40, 15], [42, 17], [6, 17]], TWEED);
  shadeVolumes(px, { bases: [TWEED, CAPE, SKIN, NECK, HAIR, SHIRT], casters: [TWEED, HAIR, SKIN], receivers: [SKIN, NECK, HAIR], soft: [SKIN, NECK] });
  // cuadrillé de la gorra y la capa
  const T = ramp(TWEED), C = ramp(CAPE);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    if ((x % 4 === 1) || (y % 4 === 1)) paintOn(px, x, y, T[1], T.slice(2));
    if ((x % 5 === 2) || (y % 5 === 2)) paintOn(px, x, y, C[1], C.slice(2));
  }
  hairRing(px, 24, 13, 11, 6.5, Math.PI * 1.15, Math.PI * 1.4, T[5], T);
  // lacito de orejeras arriba
  px.tpl(21, 2, ['k...k', '.kkk.', 'k...k'], { k: '#4a3226' });
  // corbata
  px.tpl(23, 40, ['kk', 'kk', '.k'], { k: '#5a2a3a' });
  brows(px, 19, '#2a1a16', 14, 29, 4);
  eye(px, 13, 21, ['#1e2a3a', '#4a6a8a', '#9ac0e0']);
  eye(px, 29, 21, ['#1e2a3a', '#4a6a8a', '#9ac0e0'], true);
  blush(px, 29);
  px.set(24, 28, ramp(SKIN)[2]); px.set(25, 27, ramp(SKIN)[2]);
  // media sonrisa de quien ya resolvió el caso
  px.tpl(22, 30, ['....m', 'mmmm.'], { m: '#7a2a32' });
  // lupa
  ellipseFill(px, 40, 38, 5, 5, '#d8a83a'); ellipseFill(px, 40, 38, 3.6, 3.6, '#bfe8ff');
  px.set(39, 36, '#ffffff'); px.set(38, 37, '#ffffff'); px.set(42, 40, '#8ac0e0');
  for (let i = 0; i < 6; i++) { px.set(36 - i, 42 + i, '#7a4a22'); px.set(37 - i, 42 + i, '#a8703a'); }
  selout(px, INK);
  return px;
}

// ===================== DRÁCULA =====================
// Bram Stoker: anciano de bigote blanco largo, orejas en punta, vestido de negro.
function dracula() {
  const px = new PX(S, S);
  const SKIN = '#f6e2e6', HAIR = '#d6d4e6', COAT = '#34304a', CRAVAT = '#fbf6ff';
  const NECK = body(px, SKIN, COAT);
  poly(px, [[18, 39], [30, 39], [27, 46], [21, 46]], CRAVAT);
  // orejas en punta
  poly(px, [[13, 23], [6, 16], [11, 30]], SKIN); poly(px, [[35, 23], [42, 16], [37, 30]], SKIN);
  head(px, SKIN);
  // pelo plateado peinado hacia atrás, con volumen a los lados
  ellipseFill(px, 24, 15, 14, 10, HAIR, (x, y) => y <= 12 + Math.abs(x + 0.5 - 24) * 0.25 + (x < 14 || x > 34 ? 10 : 0));
  shadeVolumes(px, { bases: [SKIN, NECK, HAIR, COAT, CRAVAT], casters: [HAIR, SKIN], receivers: [SKIN, NECK], soft: [SKIN, NECK] });
  hairDetail(px, HAIR, { top: 4, ring: [24, 14, 10.5, 7], clumps: [[17, 8, 12, 18], [30, 8, 36, 18], [24, 5, 24, 10]] });
  // solapas del abrigo y broche granate
  const C = ramp(COAT);
  strand(px, 17, 40, 19, 44, 21, 48, C[5], C); strand(px, 31, 40, 29, 44, 27, 48, C[5], C);
  px.tpl(23, 41, ['rr', 'rR'], { r: '#b0203c', R: '#ff6a80' });
  // cejas pobladas
  px.rect(13, 18, 6, 2, '#b4b0c8'); px.rect(29, 18, 6, 2, '#b4b0c8');
  eye(px, 13, 21, ['#5a0e1e', '#b8303e', '#ff7a82']);
  eye(px, 29, 21, ['#5a0e1e', '#b8303e', '#ff7a82'], true);
  blush(px, 29, '#ffa0b4');
  px.set(24, 27, ramp(SKIN)[1]);
  // bigote blanco largo con puntas hacia abajo
  px.tpl(14, 28, [
    '......wwwwwwww......'.slice(0, 20),
    '...wwwwWWwwWWwwww...',
    '.wwwww........wwwww.',
    'ww................ww',
  ], { w: '#ffffff', W: '#e4e2f0' });
  // sonrisa con colmillitos
  px.tpl(22, 31, ['mmmmm', '.W.W.'], { m: '#7a2a32', W: '#ffffff' });
  selout(px, INK);
  return px;
}

// ===================== PINOCHO =====================
// Collodi: niño de madera, traje de papel floreado y gorro de miga de pan.
function pinocho() {
  const px = new PX(S, S);
  const WOOD = '#f0b67a', PAPER = '#fff4de', BREAD = '#f2cf8e', HAIR = '#8a5a30';
  const NECK = body(px, WOOD, PAPER);
  head(px, WOOD);
  ellipseFill(px, 24, 16, 13.5, 8.5, HAIR, (x, y) => y <= 17 + (x % 3 === 0 ? 1 : 0) + (x < 14 || x > 34 ? 4 : 0));
  // gorro de miga de pan, blando y caído hacia un lado
  ellipseFill(px, 23, 10, 14, 6.5, BREAD);
  ellipseFill(px, 36, 7, 4, 3.5, BREAD);
  shadeVolumes(px, { bases: [WOOD, NECK, PAPER, BREAD, HAIR], casters: [BREAD, HAIR, WOOD], receivers: [WOOD, NECK, HAIR], soft: [WOOD, NECK] });
  const W = ramp(WOOD), B = ramp(BREAD);
  // veta de la madera
  for (const [a, b, c2, d] of [[14, 30, 13, 33, 15, 36], [33, 31, 34, 34, 33, 36]].map((v) => v)) strand(px, a, b, c2, d, c2 + 1, d + 2, W[2], [WOOD]);
  // migas y tostado del gorro
  pts(px, [[16, 8], [20, 6], [25, 7], [29, 9], [18, 12], [27, 12], [36, 6]], B[1]);
  pts(px, [[14, 7], [15, 6], [19, 5], [21, 5]], B[5]);
  // flores del papel
  for (const [x, y, c] of [[12, 44, '#ff6a8a'], [19, 46, '#5ab8ff'], [28, 45, '#ffb02e'], [35, 44, '#ff6a8a'], [16, 41, '#7ad86a'], [31, 41, '#5ab8ff'], [8, 47, '#ffb02e'], [40, 47, '#7ad86a']]) {
    px.set(x, y - 1, c); px.set(x - 1, y, c); px.set(x + 1, y, c); px.set(x, y + 1, c); px.set(x, y, '#ffe08a');
  }
  brows(px, 18, '#6a3a1a', 14, 29, 4);
  eye(px, 13, 20, ['#14245a', '#3a6ad0', '#8ab8ff']);
  eye(px, 29, 20, ['#14245a', '#3a6ad0', '#8ab8ff'], true);
  // mejillas pintadas redondas
  ellipseFill(px, 14, 29, 2, 1.6, '#ff8a8a'); ellipseFill(px, 34, 29, 2, 1.6, '#ff8a8a');
  px.set(13, 28, '#ffc0b8'); px.set(33, 28, '#ffc0b8');
  // nariz larga de madera
  const NO = '#8a4a2a';
  px.rect(25, 25, 8, 1, NO); px.rect(24, 26, 9, 1, W[5]); px.rect(24, 27, 9, 1, W[3]); px.rect(25, 28, 8, 1, NO);
  px.set(33, 26, NO); px.set(33, 27, NO); px.set(32, 27, W[2]);
  mouth(px, 21, 31);
  selout(px, INK);
  return px;
}

// ===================== ROBIN =====================
// Baladas de Robin Hood: arquero del bosque con gorro verde y pluma.
function robin() {
  const px = new PX(S, S);
  const GREEN = '#4aa83e', CAP = '#3c8c34', SKIN = '#eeb690', HAIR = '#a85a2a', LEATHER = '#8a5a30';
  // flechas detrás del hombro
  for (const [x, c] of [[40, '#ff6a6a'], [43, '#fff4c0']]) { px.line(x, 28, x - 1, 44, '#8a5a2a'); px.tpl(x - 1, 25, ['.c.', 'ccc', 'c.c'], { c }); }
  const NECK = body(px, SKIN, GREEN);
  poly(px, [[17, 39], [31, 39], [29, 42], [19, 42]], LEATHER);
  head(px, SKIN);
  ellipseFill(px, 24, 16, 14, 9, HAIR, (x, y) => y <= 17 + (x % 4 === 1 ? 1 : 0) + (x < 14 || x > 34 ? 6 : 0));
  // gorro en punta hacia atrás
  poly(px, [[9, 13], [14, 6], [22, 3], [32, 4], [44, 12], [38, 13], [37, 15], [10, 15]], CAP);
  shadeVolumes(px, { bases: [GREEN, CAP, SKIN, NECK, HAIR, LEATHER], casters: [CAP, HAIR, SKIN], receivers: [SKIN, NECK, HAIR], soft: [SKIN, NECK] });
  const G = ramp(CAP), H = ramp(HAIR);
  px.rect(9, 14, 29, 1, G[1]);
  hairRing(px, 24, 12, 10, 6, Math.PI * 1.15, Math.PI * 1.45, G[5], G);
  for (const x of [16, 20, 27, 31]) strand(px, x, 15, x - 1, 17, x, 19, H[0], H);
  // pluma roja
  px.tpl(27, 0, ['......rr', '....rrRr', '..rrRRr.', 'rrRRr...', 'rr......'], { r: '#d8323e', R: '#ff8a7a' });
  // correa del carcaj
  for (let i = 0; i < 10; i++) { px.set(12 + i * 2, 48 - i, LEATHER); px.set(13 + i * 2, 48 - i, '#b47a40'); }
  brows(px, 19, H[0], 14, 29, 4);
  eye(px, 13, 21, ['#1e3a14', '#4a8a2a', '#9ad85a']);
  eye(px, 29, 21, ['#1e3a14', '#4a8a2a', '#9ad85a'], true);
  blush(px, 29);
  pts(px, [[15, 28], [17, 28], [31, 28], [33, 28]], ramp(SKIN)[2]);
  px.set(24, 28, ramp(SKIN)[2]);
  px.tpl(21, 30, ['m....m', '.mWWm.'], { m: '#7a2a32', W: '#ffffff' });
  selout(px, INK);
  return px;
}

// ===================== CAMAHUETO =====================
// Ternero de un solo cuerno que nace en los esteros de Chiloé y corre al mar.
function camahueto() {
  const px = new PX(S, S);
  const FUR = '#e2a26a', CREAM = '#fff0dc', NOSE = '#ffb8c4', HORN = '#ffd468', SCARF = '#58c4ee';
  ellipseFill(px, 24, 54, 16, 12, FUR);
  ellipseFill(px, 24, 54, 8, 9, CREAM);
  // orejas laterales
  ellipseFill(px, 8, 21, 6.5, 3.2, FUR); ellipseFill(px, 40, 21, 6.5, 3.2, FUR);
  ellipseFill(px, 24, 23, 13, 12.5, FUR);
  ellipseFill(px, 24, 28, 11, 9, FUR);
  ellipseFill(px, 24, 31, 8.5, 5.5, NOSE);
  // cuerno único en espiral
  poly(px, [[21, 11], [27, 11], [25, 0], [23, 0]], HORN);
  px.rect(14, 39, 20, 3, SCARF); poly(px, [[21, 41], [27, 41], [24, 46]], SCARF);
  shadeVolumes(px, { bases: [FUR, CREAM, NOSE, HORN, SCARF], casters: [FUR], receivers: [CREAM] });
  const Hn = ramp(HORN);
  for (const y of [2, 5, 8]) { px.set(23, y, Hn[1]); px.set(24, y + 1, Hn[1]); px.set(25, y + 1, Hn[2]); }
  px.set(23, 3, Hn[5]); px.set(22, 7, Hn[5]);
  ellipseFill(px, 8, 21, 4, 1.4, '#ffa8b8'); ellipseFill(px, 40, 21, 4, 1.4, '#f08aa0');
  // copete
  pts(px, [[19, 10], [20, 9], [21, 10], [27, 10], [28, 9], [29, 10]], ramp(FUR)[1]);
  // narinas y boca
  px.tpl(19, 30, ['nn......nn', '.n......n.'], { n: '#c8607a' });
  px.tpl(22, 34, ['m...m', '.mrm.'], { m: '#8a3a4a', r: '#ff7a8a' });
  eye(px, 13, 19, ['#2a160c', '#7a4a24', '#c8925a']);
  eye(px, 29, 19, ['#2a160c', '#7a4a24', '#c8925a'], true);
  blush(px, 27);
  // gotitas del estero
  for (const [x, y] of [[5, 9], [42, 5], [44, 12], [3, 30]]) { px.set(x, y, '#8ae0ff'); px.set(x, y + 1, '#4ab8f0'); }
  selout(px, INK);
  return px;
}

// ===================== TRENTREN =====================
// La serpiente buena que levantó los cerros para salvar a la gente del agua.
function trentren() {
  const px = new PX(S, S);
  const SCALE = '#4cc068', BELLY = '#fff0b8', CREST = '#2e9a4a';
  // anillos del cuerpo
  ellipseFill(px, 11, 44, 11, 5, SCALE); ellipseFill(px, 37, 45, 11, 5, SCALE);
  px.rect(18, 28, 12, 18, SCALE);
  poly(px, [[21, 30], [27, 30], [27, 48], [21, 48]], BELLY);
  // cresta de cerritos
  poly(px, [[13, 9], [17, 1], [21, 8], [25, 0], [29, 8], [33, 2], [36, 10]], CREST);
  // cabeza redonda
  ellipseFill(px, 24, 19, 15.5, 12, SCALE);
  ellipseFill(px, 24, 25, 12.5, 7.5, SCALE);
  shadeVolumes(px, { bases: [SCALE, BELLY, CREST], casters: [SCALE], receivers: [BELLY] });
  const G = ramp(SCALE), B = ramp(BELLY), C = ramp(CREST);
  // escamas
  for (let y = 6; y < 48; y += 3) for (let x = (y % 2) * 2; x < 48; x += 4) paintOn(px, x, y, G[2], [SCALE, G[4]]);
  for (let y = 32; y < 48; y += 3) px.rect(21, y, 6, 1, B[2]);
  // flores en la cresta
  for (const [x, y, c] of [[17, 4, '#ff8fd2'], [25, 3, '#ffe08a'], [33, 5, '#ffffff']]) { px.set(x, y, c); px.set(x - 1, y + 1, c); px.set(x + 1, y + 1, c); px.set(x, y + 1, '#ffb02e'); }
  strand(px, 15, 9, 17, 5, 18, 3, C[5], C);
  eye(px, 13, 16, ['#14300e', '#4a8a22', '#a8e05a']);
  eye(px, 29, 16, ['#14300e', '#4a8a22', '#a8e05a'], true);
  blush(px, 24);
  px.set(21, 23, G[0]); px.set(26, 23, G[0]);
  px.tpl(17, 25, ['m............m', '.mmmmmmmmmmmm.'], { m: '#1e5a2a' });
  px.tpl(23, 27, ['rr', 'r.r'], { r: '#ff6a8a' });
  selout(px, INK);
  return px;
}

export const CLASICOS = { pincoya, camahueto, trentren, alicia, cheshire, holmes, dracula, pinocho, robin, caperucita };

