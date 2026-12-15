// Retratos 48x48 en estilo "chibi": cabeza grande, ojos grandes con brillo, rubor y sonrisa.
// Todos comparten la misma construcción (cara, ojos, luz desde arriba a la izquierda, contorno
// cálido) para que el elenco se vea coherente.
import { PX } from './pixel.js';
import { CLASICOS } from './portraits-clasicos.js';

export const POR = 48;
export const OUT = '#26150f'; // contorno cálido (no negro puro)

export const SKIN_A = { o: '#7a4334', d: '#b9765a', b: '#e2a784', l: '#f5cba8' };
export const SKIN_K = { o: '#80493b', d: '#c98a6c', b: '#eeb898', l: '#fbdcc3' };
export const BLUSH = '#f08c8c';

// Ojo grande (5x6) con brillo. iris: [oscuro, claro]
export function eye(px, x, y, iris, lash = false, flip = false) {
  const rows = [
    '.kkk.',
    'kWWik',
    'kWiik',
    'kiiik',
    'kiIIk',
    '.kkk.',
  ];
  px.tpl(x, y, flip ? rows.map((r) => [...r].reverse().join('')) : rows, { k: '#1b0f0c', W: '#ffffff', i: iris[0], I: iris[1] });
  if (lash) { px.set(flip ? x - 1 : x + 5, y, '#1b0f0c'); px.set(flip ? x - 1 : x + 5, y - 1, '#1b0f0c'); }
}

// Cara humana base: cabeza, orejas, cuello y hombros con polera.
export function humanBase(px, skin, shirt) {
  // Hombros y polera
  px.ellipse(24, 52, 18, 13, shirt[1]);
  px.ellipse(21, 50, 12, 9, shirt[2]);
  px.ellipse(24, 52, 18, 13, null);
  px.ellipse(24, 52, 17.5, 12.5, shirt[1]);
  px.ellipse(19, 49, 9, 7, shirt[2]);
  for (let x = 6; x < 42; x++) for (let y = 44; y < 48; y++) if (px.get(x, y) && x > 33) px.set(x, y, shirt[0]);
  // Cuello
  px.rect(20, 33, 8, 8, skin.d);
  px.ellipse(24, 41, 5, 2.5, skin.d);
  // Cuello de la polera
  px.ellipse(24, 40.5, 6, 2.6, shirt[0]);
  px.ellipse(24, 40, 4.5, 1.8, skin.d);
  // Orejas
  px.ellipse(11, 25, 2.6, 3.6, skin.b); px.set(11, 25, skin.d); px.set(11, 26, skin.d);
  px.ellipse(37, 25, 2.6, 3.6, skin.d); px.set(37, 25, skin.o);
  // Cabeza
  px.ellipse(24, 23, 13, 12.5, skin.b);
  px.ellipse(24, 27, 11.5, 9.5, skin.b);
  // Sombra lado derecho y bajo la barbilla
  for (let y = 10; y < 37; y++) for (let x = 28; x < 38; x++) {
    if (px.get(x, y) === skin.b && !(px.get(x + 2, y) === skin.b && px.get(x + 1, y) === skin.b)) px.set(x, y, skin.d);
  }
  // Brillo de mejilla izquierda
  px.set(14, 26, skin.l); px.set(15, 26, skin.l); px.set(14, 27, skin.l);
}

export function blush(px, y = 29) {
  for (const x of [13, 14, 15]) px.set(x, y, BLUSH);
  for (const x of [32, 33, 34]) px.set(x, y, BLUSH);
}

export function smile(px, skin, y = 30, open = true, braces = false) {
  if (open) {
    px.tpl(21, y, [
      'k....k',
      'kWWWWk',
      '.kRRk.',
    ], { k: '#5a2220', W: '#ffffff', R: '#e2626a' });
    if (braces) { px.set(22, y + 1, '#9aa6c8'); px.set(24, y + 1, '#9aa6c8'); px.set(26, y + 1, '#9aa6c8'); }
  } else {
    px.tpl(21, y, ['k....k', '.kkkk.'], { k: '#5a2220' });
  }
  px.set(24, y - 3, skin.d); // nariz
}

// Pelo superior: elipse limitada por un borde inferior por columna (flequillo).
export function capHair(px, c, cx, cy, rx, ry, bottom) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1 && y <= bottom(x)) px.set(x, y, c);
  }
}

export function shadeHair(px, base, dark, x0 = 30) {
  for (let y = 0; y < POR; y++) for (let x = x0; x < POR; x++) if (px.get(x, y) === base && !px.get(x + 2, y)) px.set(x, y, dark);
}

// ---------- Personajes ----------
function andres() {
  const px = new PX(POR, POR);
  const H = ['#140c0a', '#2a1a15', '#463029', '#6d4a3c'];
  humanBase(px, SKIN_A, ['#1b3a8f', '#2f5fd6', '#5b8bff']);
  // Pelo ondulado corto con volumen (sin tapar los ojos)
  const fr = [22, 20, 18, 17, 16, 17, 16, 15, 15, 16, 15, 14, 14, 15, 14, 14, 15, 16, 15, 16, 17, 18, 19, 21, 23];
  capHair(px, H[1], 24, 15, 14.5, 10, (x) => (x < 12 ? 24 : x > 36 ? 24 : fr[x - 12]));
  for (const [x, y] of [[11, 9], [12, 8], [36, 8], [37, 9], [14, 6], [33, 6], [20, 4], [27, 4]]) px.set(x, y, H[1]);
  // Patillas
  px.rect(11, 18, 2, 7, H[1]); px.rect(36, 18, 2, 7, H[1]);
  // Ondas (brillos)
  for (const [x, y] of [[15, 10], [16, 9], [17, 9], [18, 10], [21, 7], [22, 6], [23, 6], [24, 7], [28, 8], [29, 7], [30, 7], [31, 8], [14, 13], [15, 12], [19, 12], [20, 11], [21, 11], [25, 10], [26, 9], [27, 9]]) px.set(x, y, H[2]);
  for (const [x, y] of [[16, 8], [22, 5], [29, 6], [20, 10], [26, 8]]) px.set(x, y, H[3]);
  shadeHair(px, H[1], H[0]);
  // Cejas
  px.rect(15, 20, 4, 1, H[1]); px.rect(29, 20, 4, 1, H[1]); px.set(14, 21, H[1]); px.set(33, 21, H[1]);
  eye(px, 14, 22, ['#3a2418', '#7a5232']);
  eye(px, 29, 22, ['#3a2418', '#7a5232'], false, true);
  blush(px);
  // Pecas
  for (const [x, y] of [[16, 28], [18, 28], [17, 29], [30, 28], [32, 28], [31, 29]]) px.set(x, y, SKIN_A.d);
  smile(px, SKIN_A, 31);
  px.set(24, 28, SKIN_A.d);
  // Bigote y candado
  px.rect(21, 29, 3, 1, H[2]); px.rect(25, 29, 3, 1, H[2]);
  px.rect(22, 35, 4, 1, H[2]); px.rect(23, 36, 2, 1, H[2]);

  // Estampado: pluma (como su tatuaje) en la polera
  for (const [x, y] of [[30, 44], [31, 43], [32, 42], [33, 41], [31, 44], [32, 43], [30, 45]]) px.set(x, y, '#e1ff00');
  px.outline(OUT);
  return px;
}

function konstanza() {
  const px = new PX(POR, POR);
  const H = ['#120a09', '#2a1714', '#4a2c25', '#76473a'];
  // Pelo largo detrás (hasta los hombros)
  px.ellipse(24, 22, 17, 15, H[1]);
  px.rect(7, 22, 10, 22, H[1]); px.rect(31, 22, 10, 22, H[1]);
  for (let y = 22; y < 46; y++) {
    const w = Math.round(Math.sin(y * 0.55) * 1.5);
    px.set(6 + w, y, H[1]); px.set(41 + w, y, H[1]);
  }
  humanBase(px, SKIN_K, ['#b8467e', '#ff8fd2', '#ffc0e6']);
  // Mechones sobre los hombros (delante)
  px.rect(8, 32, 6, 14, H[1]); px.rect(34, 32, 6, 14, H[1]);
  for (let y = 32; y < 47; y++) {
    const w = Math.round(Math.sin(y * 0.6) * 1.2);
    px.set(8 + w, y, H[1]); px.set(13 + w, y, H[1]); px.set(34 - w, y, H[1]); px.set(39 - w, y, H[1]);
  }
  for (let y = 33; y < 46; y += 3) { px.set(10, y, H[2]); px.set(11, y + 1, H[2]); px.set(36, y, H[2]); px.set(37, y + 1, H[2]); }
  // Parte superior con raya al medio y flequillo cortina
  capHair(px, H[1], 24, 15, 14.5, 10.5, (x) => (x < 13 || x > 35 ? 30 : 12 + Math.round(Math.abs(x + 0.5 - 24) * 0.62)));
  px.rect(11, 16, 3, 12, H[1]); px.rect(34, 16, 3, 12, H[1]);
  px.set(24, 6, SKIN_K.d); px.set(24, 7, SKIN_K.d); px.set(23, 8, SKIN_K.d); px.set(24, 8, SKIN_K.d);
  // Brillos del pelo
  for (const [x, y] of [[18, 9], [19, 8], [20, 8], [17, 10], [15, 13], [14, 14], [13, 16], [28, 8], [29, 8], [30, 9], [32, 12], [33, 13]]) px.set(x, y, H[2]);
  for (const [x, y] of [[19, 7], [29, 7], [16, 11]]) px.set(x, y, H[3]);
  shadeHair(px, H[1], H[0], 32);
  // Cejas suaves
  px.rect(15, 19, 4, 1, H[2]); px.rect(29, 19, 4, 1, H[2]);
  eye(px, 14, 22, ['#3b2016', '#8a5a36'], true);
  eye(px, 29, 22, ['#3b2016', '#8a5a36'], true, true);
  // Lentes redondos finos (negro con dorado)
  const ring = (cx, cy) => {
    for (let a = 0; a < 64; a++) {
      const t = (a / 64) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(t) * 4.8), y = Math.round(cy + Math.sin(t) * 4.8);
      if (px.get(x, y) !== '#1b0f0c' && px.get(x, y) !== '#ffffff') px.set(x, y, '#3a2016');
    }
  };
  ring(16.5, 25); ring(31.5, 25);
  px.rect(21, 24, 6, 1, '#3a2016'); px.set(12, 24, '#ffd86b'); px.set(36, 24, '#ffd86b');
  blush(px, 31);
  for (const [x, y] of [[17, 31], [31, 31]]) px.set(x, y, SKIN_K.d);
  for (const [x, y] of [[19, 30], [29, 30]]) px.set(x, y, SKIN_K.d);
  smile(px, SKIN_K, 32, true, true);
  // Flores en el pelo
  const flower = (x, y, petal, center) => {
    px.set(x, y - 1, petal); px.set(x - 1, y, petal); px.set(x + 1, y, petal); px.set(x, y + 1, petal);
    px.set(x - 1, y - 1, petal); px.set(x + 1, y + 1, petal);
    px.set(x, y, center);
  };
  flower(34, 11, '#ff8fd2', '#ffe08a');
  flower(37, 14, '#ffffff', '#ffb84a');
  flower(31, 9, '#c9a2ff', '#ffe08a');
  px.set(36, 11, '#6fe07a'); px.set(33, 13, '#6fe07a');
  // Collar infinito dorado
  px.tpl(21, 42, ['.g.g.', 'g.g.g', '.g.g.'], { g: '#ffd86b' });
  px.outline(OUT);
  return px;
}

function poker() {
  const px = new PX(POR, POR);
  const F = { o: '#7a4a1c', d: '#c8873a', b: '#e9ad58', l: '#f8d38c', c: '#fcebc4' };
  // Pecho
  px.ellipse(24, 51, 16, 12, F.b);
  px.ellipse(24, 52, 9, 10, F.c);
  // Collar rosado con placa
  px.ellipse(24, 39.5, 10, 2.6, '#e0559c');
  px.rect(15, 39, 18, 1, '#ff8fd2');
  px.ellipse(24, 43, 2.2, 2.2, '#ffd86b'); px.set(23, 42, '#fff4c0');
  // Orejas caídas (detrás)
  px.ellipse(11, 24, 5.5, 10, F.d); px.ellipse(37, 24, 5.5, 10, F.d);
  px.ellipse(10, 28, 4, 6, F.o); px.ellipse(38, 28, 4, 6, F.o);
  // Cabeza
  px.ellipse(24, 22, 13, 12.5, F.b);
  px.ellipse(24, 27, 11, 9, F.b);
  for (let y = 8; y < 38; y++) for (let x = 28; x < 38; x++) {
    if (px.get(x, y) === F.b && !(px.get(x + 2, y) === F.b)) px.set(x, y, F.d);
  }
  // Mechón de pelo en la frente
  for (const [x, y] of [[22, 10], [23, 9], [24, 10], [25, 9], [26, 10], [21, 11], [18, 12], [19, 11]]) px.set(x, y, F.l);
  px.ellipse(18, 15, 3, 2, F.l);
  // Hocico claro
  px.ellipse(24, 30, 8, 5.5, F.c);
  px.ellipse(24, 26, 3, 3, F.c);
  // Ojos grandes y brillantes
  eye(px, 14, 20, ['#2a160c', '#6b4220']);
  eye(px, 29, 20, ['#2a160c', '#6b4220'], false, true);
  // Cejitas
  px.rect(15, 17, 3, 1, F.l); px.rect(30, 17, 3, 1, F.l);
  blush(px, 27);
  // Nariz
  px.tpl(21, 26, ['.kkkkk.', 'kkWkkkk', '.kkkkk.', '..kkk..'], { k: '#2b1712', W: '#8a6a60' });
  // Boca y lengua
  px.tpl(19, 30, ['k...k...k', '.kkk.kkk.'], { k: '#6b3420' });
  px.ellipse(25, 34, 2.5, 3, '#ff7aa2'); px.set(25, 33, '#e0557f'); px.set(25, 34, '#e0557f');
  px.set(25, 31, '#6b3420');
  px.outline(OUT);
  return px;
}

function caracol() {
  const px = new PX(POR, POR);
  const B = { d: '#4c9a3a', b: '#8fd65a', l: '#c4f08a' };
  // Concha en espiral (detrás, a la derecha)
  px.ellipse(31, 26, 14, 14, '#c07a32');
  px.ellipse(29, 24, 11, 11, '#e09a46');
  px.ellipse(33, 29, 7, 7, '#c07a32');
  px.ellipse(32, 28, 4.5, 4.5, '#f0b866');
  px.ellipse(33, 28, 2, 2, '#c07a32');
  for (const [x, y] of [[23, 15], [24, 14], [25, 14], [26, 13], [27, 13]]) px.set(x, y, '#ffd48a');
  // Cuerpo
  px.ellipse(18, 46, 16, 8, B.b);
  px.ellipse(14, 46, 8, 4, B.l);
  // Cabeza
  px.ellipse(18, 28, 11, 11, B.b);
  px.ellipse(18, 34, 9, 8, B.b);
  for (let y = 16; y < 44; y++) for (let x = 20; x < 30; x++) if (px.get(x, y) === B.b && px.get(x + 1, y) !== B.b) px.set(x, y, B.d);
  // Antenas
  px.line(13, 18, 10, 8, B.d); px.line(22, 18, 24, 8, B.d);
  px.ellipse(10, 7, 2, 2, B.b); px.ellipse(24, 7, 2, 2, B.b); px.set(9, 6, B.l); px.set(23, 6, B.l);
  eye(px, 10, 25, ['#1f3a14', '#4c7a2a']);
  eye(px, 20, 25, ['#1f3a14', '#4c7a2a'], false, true);
  for (const x of [8, 9, 10]) px.set(x, 32, BLUSH);
  for (const x of [24, 25, 26]) px.set(x, 32, BLUSH);
  px.tpl(15, 33, ['k...k', '.kkk.'], { k: '#2a4a1a' });
  px.outline(OUT);
  return px;
}

function lobo() {
  const px = new PX(POR, POR);
  const B = { d: '#5f5752', b: '#8f857c', l: '#b9afa4', c: '#d8cfc2' };
  px.ellipse(24, 52, 17, 13, B.b);
  px.ellipse(20, 50, 8, 7, B.l);
  px.ellipse(24, 24, 13, 13, B.b);
  px.ellipse(24, 30, 12, 9, B.b);
  for (let y = 10; y < 40; y++) for (let x = 28; x < 38; x++) if (px.get(x, y) === B.b && px.get(x + 2, y) !== B.b) px.set(x, y, B.d);
  px.ellipse(19, 17, 4, 3, B.l);
  // Orejitas
  px.set(12, 17, B.d); px.set(11, 18, B.d); px.set(36, 17, B.d); px.set(37, 18, B.d);
  // Gorro de marinero
  px.ellipse(24, 11, 10, 3.5, '#f7ffd8');
  px.rect(15, 11, 19, 3, '#2f5fd6');
  px.set(24, 7, '#ff6ec7'); px.set(23, 7, '#ff6ec7'); px.set(25, 7, '#ff6ec7');
  // Hocico
  px.ellipse(24, 31, 7, 4.5, B.c);
  eye(px, 14, 21, ['#140c0a', '#3a2a24']);
  eye(px, 29, 21, ['#140c0a', '#3a2a24'], false, true);
  blush(px, 28);
  px.tpl(21, 27, ['.kkkk.', 'kkWkkk', '.kkkk.'], { k: '#1b1210', W: '#6a5a55' });
  px.tpl(20, 31, ['k...k...k', '.kkk.kkk.'], { k: '#4a3a34' });
  // Bigotes
  for (const [x, y] of [[18, 31], [16, 30], [30, 31], [32, 30], [17, 33], [31, 33]]) px.set(x, y, B.d);
  px.outline(OUT);
  return px;
}

function gaviota() {
  const px = new PX(POR, POR);
  const B = { d: '#b8bcb0', b: '#f4f4ee', l: '#ffffff' };
  // Alas grises
  px.ellipse(8, 40, 7, 10, '#8f98a2'); px.ellipse(40, 40, 7, 10, '#77808a');
  px.rect(3, 44, 4, 3, '#2a2d33'); px.rect(41, 44, 4, 3, '#2a2d33');
  px.ellipse(24, 46, 14, 10, B.b);
  px.ellipse(24, 24, 13, 13, B.b);
  px.ellipse(24, 32, 11, 9, B.b);
  for (let y = 10; y < 46; y++) for (let x = 28; x < 39; x++) if (px.get(x, y) === B.b && px.get(x + 2, y) !== B.b) px.set(x, y, B.d);
  // Copete
  px.set(22, 10, B.b); px.set(23, 9, B.b); px.set(24, 8, B.b); px.set(25, 9, B.b); px.set(24, 9, B.b);
  eye(px, 14, 20, ['#1b1d22', '#4a5260']);
  eye(px, 29, 20, ['#1b1d22', '#4a5260'], false, true);
  blush(px, 27);
  // Pico naranja con punto rojo
  px.tpl(19, 26, ['.ooooooo..', 'oOOOOOOOo.', '.ooooooooo', '..ooooRo..'], { o: '#e88a1a', O: '#ffc04a', R: '#e2414a' });
  // Bufanda
  px.rect(14, 37, 20, 3, '#ffb02e');
  px.rect(28, 40, 3, 5, '#ffb02e');
  px.set(15, 38, '#ff6ec7'); px.set(19, 38, '#ff6ec7'); px.set(23, 38, '#ff6ec7'); px.set(27, 38, '#ff6ec7'); px.set(31, 38, '#ff6ec7');
  px.outline(OUT);
  return px;
}

function robot() {
  const px = new PX(POR, POR);
  const M = { d: '#a8967a', b: '#e6dcc4', l: '#fff6dc' };
  // Cuerpo con reloj (guiño al Campanil)
  px.rect(10, 40, 28, 8, M.b);
  px.rect(10, 44, 28, 4, M.d);
  px.ellipse(24, 43, 3.5, 3.5, '#f7ffd8'); px.set(24, 42, '#1b1d22'); px.set(24, 41, '#1b1d22'); px.set(25, 43, '#1b1d22');
  px.rect(21, 36, 6, 4, '#7a7f88');
  // Antena
  px.rect(23, 4, 2, 5, '#7a7f88');
  px.ellipse(24, 4, 2.5, 2.5, '#ff6ec7'); px.set(23, 3, '#ffc0e6');
  // Cabeza redondeada
  px.rect(9, 9, 30, 27, M.b);
  for (const [x, y] of [[9, 9], [10, 9], [9, 10], [38, 9], [37, 9], [38, 10], [9, 35], [9, 34], [10, 35], [38, 35], [38, 34], [37, 35]]) px.set(x, y, null);
  px.rect(34, 10, 4, 25, M.d); px.rect(10, 31, 28, 4, M.d);
  px.rect(11, 10, 20, 2, M.l);
  // Pantalla de cara
  px.rect(12, 14, 24, 16, '#1d2a3a');
  px.rect(13, 15, 22, 14, '#24384d');
  const E = (x) => px.tpl(x, 17, ['.cc.', 'cWcc', 'cccc', '.cc.'], { c: '#5ef0ff', W: '#ffffff' });
  E(16); E(28);
  px.tpl(20, 24, ['c......c', '.cccccc.'], { c: '#5ef0ff' });
  for (const x of [14, 15]) px.set(x, 23, '#ff8fd2');
  for (const x of [32, 33]) px.set(x, 23, '#ff8fd2');
  // Orejas-tornillo
  px.rect(6, 19, 3, 6, '#7a7f88'); px.rect(39, 19, 3, 6, '#7a7f88');
  px.outline(OUT);
  return px;
}

function jibia() {
  const px = new PX(POR, POR);
  const B = { d: '#c0506e', b: '#ee8aa4', l: '#ffc2d2' };
  // Tentáculos rizados
  const tent = (x0, dir) => {
    for (let i = 0; i < 12; i++) {
      const x = x0 + Math.round(Math.sin(i * 0.6) * 2 * dir), y = 34 + i;
      px.rect(x - 1, y, 3, 1, B.b); px.set(x + 1, y, B.d);
    }
  };
  [11, 17, 24, 31, 37].forEach((x, i) => tent(x, i % 2 ? 1 : -1));
  // Manto
  px.ellipse(24, 20, 14, 16, B.b);
  px.ellipse(24, 6, 8, 6, B.b);
  px.ellipse(24, 30, 15, 8, B.b);
  // Aletas
  px.ellipse(9, 10, 4, 6, B.d); px.ellipse(39, 10, 4, 6, B.d);
  for (let y = 0; y < 40; y++) for (let x = 28; x < 40; x++) if (px.get(x, y) === B.b && px.get(x + 2, y) !== B.b) px.set(x, y, B.d);
  // Manchas
  for (const [x, y] of [[18, 8], [19, 8], [27, 12], [28, 12], [16, 15], [22, 4], [23, 4]]) px.set(x, y, B.l);
  for (const [x, y] of [[30, 6], [31, 7], [20, 13]]) px.set(x, y, B.d);
  eye(px, 14, 23, ['#2a0f1e', '#6a2a4a'], true);
  eye(px, 29, 23, ['#2a0f1e', '#6a2a4a'], true, true);
  blush(px, 30);
  px.tpl(21, 31, ['k....k', '.kkkk.'], { k: '#6a1f38' });
  px.outline(OUT);
  return px;
}

const PORTRAITS = { andres, konstanza, poker, caracol, lobo, gabi: gaviota, campanil: robot, jibia, ...CLASICOS };
export function portrait48(id) { return (PORTRAITS[id] || andres)(); }
