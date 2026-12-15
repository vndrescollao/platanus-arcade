// Retratos 48x48 de personajes clásicos (folclor chileno y literatura de dominio público).
// Diseños propios hechos solo desde las descripciones de los textos y relatos orales:
// nada sale de películas, series ni ilustraciones modernas. Misma construcción chibi que
// el resto del elenco (ojos grandes con brillo, rubor, luz desde arriba a la izquierda).
import { PX } from './pixel.js';
import { POR, OUT, SKIN_A, SKIN_K, eye, humanBase, blush, smile, capHair, shadeHair } from './portraits.js';

const SKIN_C = { o: '#7d4a3a', d: '#d69a7e', b: '#f6c9ac', l: '#ffe3cf' }; // piel clara
const SKIN_P = { o: '#7a5a6a', d: '#d4b4c4', b: '#f4dde4', l: '#fff2f6' }; // piel pálida (vampiro)

function pts(px, list, c) { for (const [x, y] of list) px.set(x, y, c); }
function flower(px, x, y, petal, center) {
  px.set(x, y - 1, petal); px.set(x - 1, y, petal); px.set(x + 1, y, petal); px.set(x, y + 1, petal);
  px.set(x, y, center);
}

// ---------- Folclor chileno ----------

// Pincoya: espíritu del mar de Chiloé, joven de pelo largo y dorado vestida con algas.
function pincoya() {
  const px = new PX(POR, POR);
  const H = ['#9a5a18', '#e0a032', '#f7cc5c', '#fff0a8'];
  // Pelo largo y ondulado detrás
  px.ellipse(24, 22, 17, 15, H[1]);
  for (let y = 20; y < 48; y++) {
    const w = Math.round(Math.sin(y * 0.5) * 2);
    px.rect(5 + w, y, 11, 1, H[1]); px.rect(32 - w, y, 11, 1, H[1]);
  }
  humanBase(px, SKIN_C, ['#1f7a6a', '#35b59a', '#7de6c6']);
  // Algas (cochayuyo) sobre el vestido
  for (let x = 12; x < 37; x += 4) for (let y = 41; y < 48; y++) px.set(x + Math.round(Math.sin(y * 0.9 + x) * 1), y, '#1f6a4a');
  // Mechones delante de los hombros
  for (let y = 30; y < 48; y++) {
    const w = Math.round(Math.sin(y * 0.6) * 1.5);
    px.rect(7 + w, y, 6, 1, H[1]); px.rect(35 - w, y, 6, 1, H[1]);
    if (y % 4 === 0) { px.set(9 + w, y, H[2]); px.set(37 - w, y, H[2]); }
  }
  // Parte superior con raya al lado y onda
  capHair(px, H[1], 24, 15, 14.5, 10.5, (x) => (x < 13 || x > 35 ? 30 : x < 22 ? 14 + Math.round((22 - x) * 0.5) : 11 + Math.round((x - 22) * 0.55)));
  px.rect(11, 16, 3, 13, H[1]); px.rect(34, 16, 3, 13, H[1]);
  pts(px, [[15, 10], [16, 9], [17, 9], [18, 8], [19, 8], [26, 8], [27, 8], [28, 9], [30, 10], [31, 11], [13, 14], [14, 13], [12, 18], [12, 21]], H[2]);
  pts(px, [[17, 8], [18, 7], [27, 7], [13, 13]], H[3]);
  shadeHair(px, H[1], H[0], 32);
  // Cejas
  px.rect(15, 19, 4, 1, H[0]); px.rect(29, 19, 4, 1, H[0]);
  eye(px, 14, 22, ['#0f4a52', '#3ab0b0'], true);
  eye(px, 29, 22, ['#0f4a52', '#3ab0b0'], true, true);
  blush(px, 30);
  smile(px, SKIN_C, 31);
  // Estrella de mar y concha en el pelo
  px.tpl(31, 7, ['..s..', 'sssss', '.sSs.', 's...s'], { s: '#ff8a6a', S: '#ffd0b0' });
  px.tpl(12, 9, ['.cc', 'cCc', 'cc.'], { c: '#ffd0e0', C: '#ff9ac0' });
  // Collar de perlas
  for (const x of [19, 21, 23, 25, 27, 29]) px.set(x, 41 + (x === 19 || x === 29 ? -1 : 0), '#ffffff');
  px.outline(OUT);
  return px;
}

// Camahueto: ternero de un solo cuerno que nace en los esteros y corre hacia el mar.
function camahueto() {
  const px = new PX(POR, POR);
  const F = { d: '#b87a46', b: '#e6aa70', l: '#f6cc98', c: '#fff0dc' };
  // Pecho
  px.ellipse(24, 52, 16, 12, F.b);
  px.ellipse(24, 52, 8, 9, F.c);
  // Orejas laterales
  px.ellipse(8, 21, 6, 3, F.d); px.ellipse(40, 21, 6, 3, F.d);
  px.ellipse(8, 21, 4, 1.6, '#ffa8b8'); px.ellipse(40, 21, 4, 1.6, '#f08aa0');
  // Cabeza
  px.ellipse(24, 23, 13, 12.5, F.b);
  px.ellipse(24, 28, 11, 9, F.b);
  for (let y = 10; y < 38; y++) for (let x = 28; x < 38; x++) if (px.get(x, y) === F.b && px.get(x + 2, y) !== F.b) px.set(x, y, F.d);
  // Mancha blanca en la frente
  px.ellipse(21, 14, 4, 3, F.c); px.set(18, 16, F.c);
  // Copete
  pts(px, [[20, 10], [21, 9], [22, 10], [23, 9], [24, 10], [25, 9], [26, 10]], '#8a4a24');
  // Cuerno único, dorado y en espiral
  px.tpl(22, 0, ['..y.', '..Y.', '.yY.', '.YyY', '.yYy', 'YyYy', 'yYyY', 'Yyyy'], { y: '#ffd86b', Y: '#e8a62a' });
  // Hocico rosado
  px.ellipse(24, 31, 8, 5, '#ffc0c8');
  px.ellipse(24, 32, 7, 3.5, '#ffb0bc');
  px.set(20, 31, '#c8607a'); px.set(21, 31, '#c8607a'); px.set(27, 31, '#c8607a'); px.set(28, 31, '#c8607a');
  px.tpl(22, 34, ['k...k', '.kkk.'], { k: '#8a3a4a' });
  eye(px, 14, 20, ['#2a160c', '#7a4a24'], true);
  eye(px, 29, 20, ['#2a160c', '#7a4a24'], true, true);
  blush(px, 27);
  // Gotitas de agua (sale del estero)
  pts(px, [[6, 9], [6, 10], [41, 5], [41, 6], [43, 12]], '#7ad8ff');
  // Pañuelo celeste
  px.rect(15, 39, 18, 2, '#5ac8f0'); px.tpl(22, 41, ['wwww', '.ww.'], { w: '#5ac8f0' });
  px.outline(OUT);
  return px;
}

// Trentren: la serpiente buena de la tierra que levantó los cerros para salvar a la gente.
function trentren() {
  const px = new PX(POR, POR);
  const B = { d: '#2e8a4a', b: '#52c46a', l: '#96e88a', c: '#fff2bc' };
  // Anillos del cuerpo
  px.ellipse(12, 44, 11, 5, B.b); px.ellipse(36, 44, 11, 5, B.d);
  px.ellipse(12, 43, 8, 2, B.l);
  px.ellipse(36, 46, 9, 3, B.b);
  // Cuello
  px.rect(19, 30, 11, 14, B.b);
  px.rect(21, 30, 6, 14, B.c);
  for (let y = 32; y < 44; y += 3) px.rect(21, y, 6, 1, '#e8d08a');
  // Cabeza redonda
  px.ellipse(24, 20, 15, 12, B.b);
  px.ellipse(24, 26, 12, 7, B.b);
  for (let y = 6; y < 34; y++) for (let x = 28; x < 40; x++) if (px.get(x, y) === B.b && px.get(x + 2, y) !== B.b) px.set(x, y, B.d);
  // Escamas
  pts(px, [[16, 12], [19, 10], [22, 9], [27, 9], [30, 10], [14, 15], [32, 13]], B.l);
  // Cresta de cerritos con hojas (levanta los cerros)
  px.tpl(14, 2, ['....g.......', '...gGg...g..', '..gGGGg.gGg.', '.gGGGGGgGGGg'], { g: '#2e8a4a', G: '#74d65a' });
  pts(px, [[18, 3], [26, 4]], '#ff8fd2');
  // Mejillas grandes y boca sonriente
  eye(px, 14, 17, ['#1a3a12', '#6a9a2a']);
  eye(px, 29, 17, ['#1a3a12', '#6a9a2a'], false, true);
  blush(px, 24);
  px.tpl(18, 25, ['k..........k', '.kkkkkkkkkk.'].map((r) => r.slice(0, 12)), { k: '#1f5a2a' });
  px.set(21, 23, B.d); px.set(26, 23, B.d); // narinas
  // Lengüita
  px.tpl(23, 27, ['rr', 'r.r'], { r: '#ff6a8a' });
  px.outline(OUT);
  return px;
}

// ---------- Literatura clásica ----------

// Alicia (Lewis Carroll, 1865): pelo largo echado hacia atrás con cintillo, delantal blanco.
function alicia() {
  const px = new PX(POR, POR);
  const H = ['#a8742a', '#e6c068', '#f6dc96', '#fff4cc'];
  px.ellipse(24, 22, 16.5, 15, H[1]);
  for (let y = 22; y < 46; y++) { px.rect(7, y, 9, 1, H[1]); px.rect(32, y, 9, 1, H[1]); }
  humanBase(px, SKIN_C, ['#a8243a', '#e2405a', '#ff7a8a']);
  // Delantal blanco con tirantes
  px.rect(14, 42, 4, 6, '#fffaf0'); px.rect(30, 42, 4, 6, '#fffaf0');
  px.rect(18, 45, 12, 3, '#fffaf0');
  px.set(14, 42, '#e8e0d0'); px.set(33, 47, '#e8e0d0');
  // Pelo liso hacia atrás: frente despejada
  capHair(px, H[1], 24, 15, 14.5, 10.5, (x) => (x < 13 || x > 35 ? 30 : 12 + Math.round(Math.abs(x + 0.5 - 24) * 0.35)));
  px.rect(11, 15, 3, 14, H[1]); px.rect(34, 15, 3, 14, H[1]);
  // Cintillo negro
  for (let x = 11; x < 38; x++) {
    const dx = (x + 0.5 - 24) / 13.5; const y = Math.round(11 - Math.sqrt(Math.max(0, 1 - dx * dx)) * 4 + 3);
    px.set(x, y, '#2a2030'); px.set(x, y + 1, '#2a2030');
  }
  pts(px, [[16, 8], [17, 7], [18, 7], [28, 7], [29, 7], [30, 8], [13, 14], [12, 17], [12, 20]], H[2]);
  pts(px, [[17, 6], [29, 6]], H[3]);
  shadeHair(px, H[1], H[0], 32);
  px.rect(15, 19, 4, 1, H[0]); px.rect(29, 19, 4, 1, H[0]);
  eye(px, 14, 22, ['#24386a', '#5a8ad8'], true);
  eye(px, 29, 22, ['#24386a', '#5a8ad8'], true, true);
  blush(px, 30);
  smile(px, SKIN_C, 31);
  // Mechones que caen sobre los hombros
  for (let y = 32; y < 46; y++) { px.rect(8, y, 5, 1, H[1]); px.rect(35, y, 5, 1, H[1]); if (y % 3 === 0) { px.set(10, y, H[2]); px.set(37, y, H[0]); } }
  px.outline(OUT);
  return px;
}

// Gato de Cheshire: gato atigrado que sonríe de oreja a oreja.
function cheshire() {
  const px = new PX(POR, POR);
  const F = { d: '#a8601e', b: '#e89a3e', l: '#f8c070', c: '#fff0d8', s: '#b8682a' };
  px.ellipse(24, 52, 16, 12, F.b);
  px.ellipse(24, 52, 8, 9, F.c);
  // Orejas puntudas
  px.tpl(7, 3, ['k.........', 'kk........', 'kpk.......', 'kppk......', 'kpppk.....', 'kppppk....', 'kkkkkkk...'].map((r) => r.replace(/k/g, 'b')), { b: F.b, p: '#ffa8b8' });
  px.tpl(31, 3, ['.........b', '........bb', '.......bpb', '......bppb', '.....bpppb', '....bppppb', '...bbbbbbb'], { b: F.d, p: '#f08aa0' });
  px.ellipse(24, 22, 15, 12.5, F.b);
  px.ellipse(24, 27, 13, 9, F.b);
  for (let y = 4; y < 38; y++) for (let x = 28; x < 40; x++) if (px.get(x, y) === F.b && px.get(x + 2, y) !== F.b) px.set(x, y, F.d);
  // Rayas atigradas
  pts(px, [[22, 10], [22, 11], [22, 12], [24, 9], [24, 10], [24, 11], [24, 12], [26, 10], [26, 11], [26, 12]], F.s);
  pts(px, [[10, 20], [11, 20], [10, 23], [11, 23], [37, 20], [38, 20], [37, 23], [38, 23]], F.s);
  // Hocico claro
  px.ellipse(24, 29, 11, 6, F.c);
  eye(px, 14, 18, ['#3a6a14', '#9ad83a']);
  eye(px, 29, 18, ['#3a6a14', '#9ad83a'], false, true);
  // Párpados pícaros
  px.rect(14, 18, 5, 1, '#1b0f0c'); px.rect(29, 18, 5, 1, '#1b0f0c');
  px.tpl(22, 25, ['kkkk', '.kk.'], { k: '#d0507a' });
  // Gran sonrisa
  px.tpl(13, 27, [
    'k....................'.slice(0, 22),
    'kk..................k',
    '.kWkWkWkWkWkWkWkWkWk.',
    '..kWWWWWWWWWWWWWWWk..',
    '...kkWWWWWWWWWWWkk...',
    '.....kkkkkkkkkkk.....',
  ], { k: '#4a1a1a', W: '#ffffff' });
  px.set(34, 27, '#4a1a1a');
  // Bigotes
  pts(px, [[6, 27], [7, 27], [8, 28], [6, 30], [7, 30], [40, 27], [41, 27], [39, 28], [40, 30], [41, 30]], '#fff8e8');
  px.outline(OUT);
  return px;
}

// Sherlock Holmes (Conan Doyle): gorra de cazador de dos viseras y capa de tweed.
function holmes() {
  const px = new PX(POR, POR);
  const T = { d: '#5a4a38', b: '#8a7458', l: '#b49c78', c: '#c8b48c' };
  humanBase(px, SKIN_C, [T.d, T.b, T.l]);
  // Capa corta sobre los hombros (cuadrillé)
  for (let y = 41; y < 48; y++) for (let x = 6; x < 42; x++) if (px.get(x, y) && (x % 4 === 0 || y % 4 === 0)) px.set(x, y, T.d);
  px.tpl(20, 40, ['ww....ww', '.wwkkww.', '..wkkw..'], { w: '#fffaf0', k: '#3a2a30' }); // cuello y corbata
  // Pelo oscuro peinado bajo la gorra
  const H = ['#1a1210', '#3a2a22', '#5a4234'];
  capHair(px, H[1], 24, 17, 14, 9, (x) => (x < 13 || x > 35 ? 22 : 17));
  px.rect(11, 17, 2, 6, H[1]); px.rect(35, 17, 2, 6, H[1]);
  // Gorra de cazador (dos viseras, orejeras atadas arriba)
  px.ellipse(24, 11, 14, 8, T.b);
  px.rect(10, 11, 28, 5, T.b);
  for (let y = 3; y < 17; y++) for (let x = 9; x < 39; x++) if (px.get(x, y) === T.b && ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0)) px.set(x, y, T.d);
  px.rect(8, 15, 32, 2, T.d); // visera
  px.rect(10, 15, 28, 1, T.c);
  pts(px, [[14, 6], [15, 5], [16, 5], [17, 4]], T.c);
  // Lacito de las orejeras
  px.tpl(22, 1, ['k.k', '.k.', 'k.k'], { k: '#3a2a30' });
  shadeHair(px, H[1], H[0], 33);
  px.rect(15, 20, 4, 1, H[1]); px.rect(29, 20, 4, 1, H[1]); px.set(14, 21, H[1]);
  eye(px, 14, 22, ['#2a3a4a', '#6a8aa8']);
  eye(px, 29, 22, ['#2a3a4a', '#6a8aa8'], false, true);
  blush(px, 30);
  // Sonrisa de lado (pensativo)
  px.tpl(21, 31, ['.....k', 'kkkkk.'], { k: '#5a2220' });
  px.set(24, 28, SKIN_C.d); px.set(25, 29, SKIN_C.d);
  // Lupa
  px.ellipse(39, 39, 4, 4, '#c8a040');
  px.ellipse(39, 39, 2.6, 2.6, '#bfe8ff'); px.set(38, 38, '#ffffff');
  px.line(36, 42, 33, 46, '#6a3a1a'); px.line(37, 42, 34, 46, '#8a5a2a');
  px.outline(OUT);
  return px;
}

// Drácula (Bram Stoker, 1897): anciano de bigote blanco largo, orejas en punta y ropa negra.
function dracula() {
  const px = new PX(POR, POR);
  humanBase(px, SKIN_P, ['#14121c', '#2a2638', '#4a4460']);
  // Corbata blanca de lazo y broche granate
  px.tpl(20, 40, ['ww....ww', '.wwwwww.', '..wrrw..'], { w: '#f4f0ff', r: '#c02848' });
  // Orejas en punta (sobre las orejas redondas)
  px.tpl(6, 18, ['k....', '.kk..', '.kkk.', '..kkk', '..kkk', '...kk'], { k: SKIN_P.b });
  px.tpl(37, 18, ['....k', '..kk.', '.kkk.', 'kkk..', 'kkk..', 'kk...'], { k: SKIN_P.d });
  // Pelo blanco con entradas
  const H = ['#6a6684', '#a8a4c0', '#dcdaea'];
  capHair(px, H[1], 24, 15, 15, 11, (x) => (x < 13 || x > 35 ? 24 : x > 21 && x < 27 ? 13 : 15 - Math.round(Math.abs(x + 0.5 - 24) * 0.15)));
  px.rect(10, 14, 4, 10, H[1]); px.rect(34, 14, 4, 10, H[1]);
  pts(px, [[16, 8], [17, 7], [18, 7], [19, 7], [28, 7], [29, 7], [14, 11], [13, 13], [22, 6], [25, 6]], H[2]);
  shadeHair(px, H[1], H[0], 33);
  // Cejas pobladas
  px.rect(14, 19, 5, 2, H[0]); px.rect(29, 19, 5, 2, H[0]);
  eye(px, 14, 22, ['#6a1020', '#d0405a']);
  eye(px, 29, 22, ['#6a1020', '#d0405a'], false, true);
  blush(px, 29);
  // Bigote blanco largo con puntas
  px.tpl(14, 29, ['..wwwww..wwwww....'.slice(0, 20), '.wwwwwwwwwwwwwwwww.', 'ww...............ww'], { w: '#ffffff' });
  for (const [x, y] of [[16, 30], [17, 30], [30, 30], [31, 30], [14, 31], [33, 31]]) px.set(x, y, H[2]);
  px.rect(16, 28, 7, 1, H[0]); px.rect(25, 28, 7, 1, H[0]);
  // Sonrisa con colmillitos
  px.tpl(21, 32, ['kkkkkk', '.WkkW.', '..kk..'], { k: '#5a2230', W: '#ffffff' });
  px.set(24, 27, SKIN_P.o);
  px.outline(OUT);
  return px;
}

// Pinocho (Collodi, 1883): niño de madera con traje de papel floreado y gorro de miga de pan.
function pinocho() {
  const px = new PX(POR, POR);
  const W = { o: '#7a4a24', d: '#c88a4a', b: '#eab478', l: '#f8d4a4' };
  humanBase(px, W, ['#d8d0b8', '#fff8e8', '#ffffff']);
  // Flores del traje de papel
  for (const [x, y, c] of [[12, 44, '#ff6a8a'], [19, 46, '#5ab8ff'], [28, 45, '#ffb02e'], [35, 44, '#ff6a8a'], [16, 41, '#8ad86a'], [31, 41, '#5ab8ff']]) flower(px, x, y, c, '#ffe08a');
  // Veta de la madera
  pts(px, [[16, 15], [17, 16], [17, 17], [31, 15], [30, 16], [33, 33], [14, 33]], W.d);
  // Pelo tallado café
  const H = ['#4a2a14', '#7a4a24', '#9a6a3a'];
  capHair(px, H[1], 24, 15, 14, 9, (x) => (x < 13 || x > 35 ? 23 : 16 + ((x % 3) === 0 ? 1 : 0)));
  px.rect(11, 15, 2, 7, H[1]); px.rect(35, 15, 2, 7, H[1]);
  // Gorro de miga de pan
  px.ellipse(24, 9, 13, 6, '#f4d29a');
  px.ellipse(22, 7, 9, 4, '#fff0c8');
  pts(px, [[16, 10], [21, 11], [27, 10], [31, 9], [19, 7], [26, 6]], '#d8a85a');
  px.ellipse(36, 6, 3, 3, '#f4d29a'); px.set(35, 5, '#fff0c8');
  shadeHair(px, H[1], H[0], 33);
  // Cejas pintadas
  px.rect(15, 19, 4, 1, H[0]); px.rect(29, 19, 4, 1, H[0]);
  eye(px, 14, 21, ['#1a2a5a', '#4a7ad8']);
  eye(px, 29, 21, ['#1a2a5a', '#4a7ad8'], false, true);
  // Mejillas pintadas redondas
  px.ellipse(15, 29, 2, 1.5, '#ff8a8a'); px.ellipse(33, 29, 2, 1.5, '#ff8a8a');
  smile(px, W, 31);
  // Nariz larga de madera
  px.rect(24, 26, 8, 1, W.l); px.rect(24, 27, 8, 1, W.b); px.rect(25, 28, 7, 1, W.d);
  px.set(32, 26, W.b); px.set(32, 27, W.d); px.set(33, 27, W.o); px.set(33, 26, W.o); px.set(32, 25, W.o); px.set(32, 28, W.o);
  px.outline(OUT);
  return px;
}

// Robin Hood (baladas medievales): gorro verde con pluma, arquero del bosque.
function robin() {
  const px = new PX(POR, POR);
  const G = { d: '#2a6a2a', b: '#4aa03a', l: '#7ad05a' };
  humanBase(px, SKIN_A, [G.d, G.b, G.l]);
  // Correa del carcaj y cuello de cuero
  for (let i = 0; i < 9; i++) { px.set(12 + i * 2, 47 - i, '#7a4a24'); px.set(13 + i * 2, 47 - i, '#9a6a3a'); }
  px.tpl(20, 40, ['bb....bb', '.bbbbbb.'], { b: '#9a6a3a' });
  // Flechas asomando
  px.line(40, 30, 40, 44, '#8a5a2a'); px.line(43, 32, 42, 44, '#8a5a2a');
  px.tpl(39, 28, ['.r.', 'rrr', 'r.r'], { r: '#ff6a6a' }); px.tpl(42, 30, ['.w.', 'www', 'w.w'], { w: '#fff4c0' });
  // Pelo castaño claro
  const H = ['#5a3418', '#8a5428', '#b47a3c'];
  capHair(px, H[1], 24, 16, 14.5, 9.5, (x) => (x < 13 || x > 35 ? 24 : 17 + ((x % 4) === 1 ? 1 : 0)));
  px.rect(11, 17, 2, 7, H[1]); px.rect(35, 17, 2, 7, H[1]);
  // Gorro verde en punta hacia atrás
  px.tpl(8, 4, [
    '.......bbbbbbbb.........',
    '.....bbbbbbbbbbbbb......',
    '....bbbbbbbbbbbbbbbbb...',
    '...bbbbbbbbbbbbbbbbbbbb.',
    '..bbbbbbbbbbbbbbbbbbbbbb',
    '.bbbbbbbbbbbbbbbbbbbbbbb',
    'dddddddddddddddddddddddd',
    'dddddddddddddddddddddddd',
    '.......................d',
  ], { b: G.b, d: G.d });
  px.tpl(31, 6, ['bbbb....', 'bbbbbb..', 'bbbbbbbb', '.bbbbbbb'], { b: G.b });
  pts(px, [[13, 7], [14, 6], [15, 6], [16, 5], [17, 5]], G.l);
  // Pluma roja
  px.tpl(28, 0, ['.....rr', '...rrRr', '.rrRRr.', 'rRRr...', 'rr.....'], { r: '#e2414a', R: '#ff8a7a' });
  shadeHair(px, H[1], H[0], 33);
  px.rect(15, 20, 4, 1, H[1]); px.rect(29, 20, 4, 1, H[1]);
  eye(px, 14, 22, ['#2a4a1a', '#6aa03a']);
  eye(px, 29, 22, ['#2a4a1a', '#6aa03a'], false, true);
  blush(px);
  pts(px, [[16, 28], [18, 28], [30, 28], [32, 28]], SKIN_A.d);
  smile(px, SKIN_A, 31);
  // Barbita corta
  px.rect(22, 35, 4, 1, H[1]);
  px.outline(OUT);
  return px;
}

// Caperucita Roja (Perrault y Grimm): capa con caperuza roja y canasta.
function caperucita() {
  const px = new PX(POR, POR);
  const R = { d: '#a81c30', b: '#e0384a', l: '#ff6a72' };
  // Caperuza detrás de la cabeza
  px.ellipse(24, 22, 17, 16, R.b);
  px.rect(7, 22, 34, 22, R.b);
  humanBase(px, SKIN_K, ['#d8d0c0', '#fffaf0', '#ffffff']);
  // Capa sobre los hombros
  for (let y = 38; y < 48; y++) { const w = 18 + (y - 38) * 0.4; px.rect(Math.round(24 - w), y, 10, 1, R.b); px.rect(Math.round(24 + w) - 10, y, 10, 1, R.d); }
  // Lazo
  px.tpl(19, 39, ['rr....rr', 'rrrRRrrr', 'rr.RR.rr', '...rr...', '..r..r..'], { r: R.b, R: R.d });
  // Pelo castaño con flequillo y trenzas
  const H = ['#3a1a10', '#6a3420', '#9a5a34'];
  capHair(px, H[1], 24, 16, 13.5, 9, (x) => (x < 13 || x > 35 ? 26 : 16 + ((x % 3) === 0 ? 1 : 0)));
  px.rect(11, 16, 3, 11, H[1]); px.rect(34, 16, 3, 11, H[1]);
  // Borde de la caperuza sobre la frente
  for (let x = 8; x < 41; x++) {
    const dx = (x + 0.5 - 24) / 16.5; const y = Math.round(22 - Math.sqrt(Math.max(0, 1 - dx * dx)) * 15);
    for (let k = 0; k < 4; k++) px.set(x, y + k, k === 3 ? R.d : R.b);
  }
  px.rect(8, 18, 3, 22, R.b); px.rect(37, 18, 3, 22, R.d);
  pts(px, [[14, 9], [15, 8], [16, 8], [17, 7], [18, 7], [12, 12], [11, 14], [10, 17]], R.l);
  shadeHair(px, H[1], H[0], 33);
  pts(px, [[16, 15], [17, 15], [22, 14], [28, 15]], H[2]);
  px.rect(15, 19, 4, 1, H[0]); px.rect(29, 19, 4, 1, H[0]);
  eye(px, 14, 22, ['#3b2016', '#8a5a36'], true);
  eye(px, 29, 22, ['#3b2016', '#8a5a36'], true, true);
  blush(px, 30);
  smile(px, SKIN_K, 31);
  // Margarita en la capa
  flower(px, 36, 43, '#ffffff', '#ffd040');
  px.outline(OUT);
  return px;
}

export const CLASICOS = { pincoya, camahueto, trentren, alicia, cheshire, holmes, dracula, pinocho, robin, caperucita };
