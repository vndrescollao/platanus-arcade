// Retratos clásicos v2: volumen con rampas de color, sombra proyectada, contorno selectivo,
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

export const CLASICOS_V2 = { alicia, cheshire, pincoya };
