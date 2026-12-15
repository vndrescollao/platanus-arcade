// Sprites provisorios (pixel art, 6 px por metro, vistos desde arriba, mirando a +x) para obstáculos,
// tránsito, peatones y efectos. Mapa (obstacleSprite) y Mundo (carSprite, busSprite, walkerSprite)
// pueden reemplazarlos con las mismas firmas.
import { PX } from './pixel.js';
import { P } from './art.js';

function bev(px, c, light, dark) {
  const set = [];
  for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) {
    if (px.get(x, y) !== c) continue;
    if (px.get(x, y + 1) !== c || px.get(x + 1, y) !== c) set.push([x, y, dark]);
    else if (px.get(x, y - 1) !== c || px.get(x - 1, y) !== c) set.push([x, y, light]);
  }
  for (const [x, y, col] of set) px.set(x, y, col);
}

// ---------- Obstáculos ----------
export function obstaclePX(kind, broken = false) {
  if (kind === 'crate') {
    const px = new PX(13, 13);
    if (broken) {
      for (const [x, y, w, h] of [[1, 2, 5, 2], [7, 1, 2, 5], [2, 8, 2, 4], [7, 9, 5, 2], [5, 5, 3, 2]]) px.rect(x, y, w, h, P.or1);
      px.outline(P.k);
      return px;
    }
    px.rect(1, 1, 11, 11, P.or1);
    bev(px, P.or1, P.or2, P.or0);
    px.line(2, 2, 10, 10, P.or0); px.line(10, 2, 2, 10, P.or0);
    px.rect(1, 6, 11, 1, P.or0);
    for (const [x, y] of [[2, 2], [10, 2], [2, 10], [10, 10]]) px.set(x, y, P.gold);
    px.outline(P.k);
    return px;
  }
  if (kind === 'barrels') {
    const px = new PX(16, 15);
    const barrel = (cx, cy, c0, c1, c2) => {
      px.ellipse(cx, cy, 3.6, 3.6, c1);
      px.ellipse(cx - 0.8, cy - 0.8, 2, 2, c2);
      px.ellipse(cx, cy, 1.2, 1.2, c0);
      px.set(cx + 1, cy - 2, P.W);
    };
    if (broken) {
      px.ellipse(5, 10, 3.6, 2.2, P.red0); px.ellipse(11, 5, 2.5, 3.6, P.red1);
      px.outline(P.k);
      return px;
    }
    barrel(4.5, 4.5, P.red0, P.red1, P.red2);
    barrel(11.5, 5.5, P.blue0, P.blue1, P.blue2);
    barrel(7.5, 10.5, P.or0, P.or1, P.or2);
    px.outline(P.k);
    return px;
  }
  if (kind === 'cones') {
    const px = new PX(7, 7);
    if (broken) { px.tpl(0, 2, ['.ooooo.', 'oWWWWWo', '.ooooo.'], { o: P.or1, W: P.W }); px.outline(P.k); return px; }
    px.tpl(0, 0, ['..ooo..', '.oWWWo.', 'ooo2ooo', 'oWW2WWo', 'ooo2ooo', '.oWWWo.', '..ooo..'], { o: P.or1, W: P.W, 2: P.or2 });
    px.outline(P.k);
    return px;
  }
  // hay: fardo de paja
  const px = new PX(16, 11);
  if (broken) {
    for (let i = 0; i < 18; i++) px.set(1 + ((i * 7) % 14), 1 + ((i * 5) % 9), i % 3 ? P.gold : P.or2);
    return px;
  }
  px.rect(1, 1, 14, 9, P.or2);
  bev(px, P.or2, P.gold, P.or1);
  for (let x = 3; x < 14; x += 3) for (let y = 2; y < 9; y += 2) px.set(x + (y % 4 ? 1 : 0), y, P.or1);
  px.rect(5, 1, 1, 9, P.red1); px.rect(10, 1, 1, 9, P.red1);
  px.outline(P.k);
  return px;
}
export const obstacleSprite = (kind, broken) => obstaclePX(kind, broken).canvas(1);

// ---------- Tránsito ----------
const CAR_COLORS = [
  [P.red0, P.red1, P.red2], [P.blue0, P.blue1, P.blue2], [P.m, P.L, P.W], [P.grn0, P.grn1, P.grn2],
  [P.or0, P.or1, P.or2], [P.k, P.g, P.m],
];
export function carPX(variant = 0) {
  const [d, b, l] = CAR_COLORS[variant % CAR_COLORS.length];
  const px = new PX(26, 12);
  px.rect(1, 1, 24, 10, b);
  px.set(1, 1, null); px.set(24, 1, null); px.set(1, 10, null); px.set(24, 10, null);
  bev(px, b, l, d);
  // techo y vidrios
  px.rect(8, 2, 10, 8, d);
  px.rect(17, 2, 3, 8, P.cyan1); px.rect(18, 3, 1, 3, P.cyan2);
  px.rect(6, 2, 2, 8, P.cyan0);
  px.rect(9, 3, 7, 6, b); px.rect(10, 4, 3, 1, l);
  // focos y luces traseras
  px.set(24, 2, P.gold); px.set(24, 9, P.gold);
  px.set(1, 2, P.red2); px.set(1, 9, P.red2);
  // espejos
  px.set(18, 0, d); px.set(18, 11, d);
  px.outline(P.k);
  return px;
}
export const carSprite = (variant) => carPX(variant).canvas(1);

export function busPX() {
  const px = new PX(56, 17);
  px.rect(1, 1, 54, 15, P.L);
  bev(px, P.L, P.W, P.m);
  px.rect(2, 2, 52, 3, P.cyan0); px.rect(2, 12, 52, 3, P.cyan0); // ventanas laterales vistas desde arriba
  for (let x = 6; x < 52; x += 7) { px.rect(x, 2, 1, 3, P.L); px.rect(x, 12, 1, 3, P.L); }
  px.rect(4, 6, 48, 5, P.W);
  px.rect(10, 7, 8, 3, P.m); px.rect(30, 7, 8, 3, P.m); // escotillas
  px.rect(4, 6, 48, 1, P.lime1); px.rect(4, 10, 48, 1, P.lime1);
  px.rect(53, 3, 2, 11, P.cyan1);
  px.set(54, 2, P.gold); px.set(54, 14, P.gold);
  px.outline(P.k);
  return px;
}
export const busSprite = () => busPX().canvas(1);

// ---------- Peatones ----------
const SHIRTS = [P.pink1, P.cyan1, P.lime1, P.vio1, P.or1, P.red1, P.blue1, P.grn1];
const HAIRS = [P.hair0, P.hair2, P.or1, P.hair1, P.gold, P.hair0, P.m, P.hair2];
const SKINS = [P.skin1, P.skin2, P.skin0, P.skin3];
export const WALKER_VARIANTS = 8;
export function walkerPX(variant = 0, frame = 0, down = false) {
  const sh = SHIRTS[variant % 8], hr = HAIRS[(variant * 3) % 8], sk = SKINS[variant % 4];
  if (down) {
    // tendido de espaldas, cabeza hacia +x
    const px = new PX(14, 9);
    px.rect(1, 2, 2, 2, P.k); px.rect(1, 5, 2, 2, P.k); // zapatos
    px.rect(3, 2, 3, 2, P.blue0); px.rect(3, 5, 3, 2, P.blue0);
    px.rect(6, 2, 4, 5, sh); px.set(7, 0, sk); px.rect(7, 1, 1, 1, sh); px.set(7, 8, sk); px.rect(7, 7, 1, 1, sh);
    px.ellipse(11.5, 4.5, 2.2, 2.2, sk);
    px.set(12, 3, P.k); px.set(12, 5, P.k); // ojitos en X simplificados
    px.set(13, 4, P.pink1);
    px.rect(10, 2, 1, 5, hr);
    px.outline(P.k);
    return px;
  }
  const px = new PX(9, 11);
  const sw = frame ? 1 : -1;
  // pies / brazos alternados
  px.rect(3 + sw, 2, 2, 1, P.k); px.rect(3 - sw, 8, 2, 1, P.k);
  px.ellipse(4, 5.5, 2.6, 3.6, sh);
  px.set(5 - sw, 1, sk); px.set(5 + sw, 9, sk);
  bev(px, sh, sh, P.k);
  px.ellipse(5, 5.5, 2.1, 2.1, hr);
  px.set(6, 4, sk); px.set(6, 6, sk); px.set(7, 5, sk);
  px.set(4, 4, P.W);
  px.outline(P.k);
  return px;
}
export const walkerSprite = (variant, frame, down) => walkerPX(variant, frame, down).canvas(1);

// ---------- Efectos ----------
export function splatPX(seed = 0) {
  const px = new PX(18, 16);
  let s = seed * 9301 + 49297;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  px.ellipse(9, 8, 5.5, 4.5, P.red1);
  for (let i = 0; i < 6; i++) {
    const a = r() * Math.PI * 2, d = 5 + r() * 3;
    px.ellipse(9 + Math.cos(a) * d, 8 + Math.sin(a) * d * 0.8, 1.2 + r(), 1.2 + r(), P.red1);
  }
  px.ellipse(7.5, 6.5, 2, 1.4, P.red2);
  px.set(6, 6, P.pink2);
  px.outline(P.red0);
  return px;
}
export function starPX(c = P.gold) {
  const px = new PX(5, 5);
  px.tpl(0, 0, ['..o..', '.ooo.', 'ooWoo', '.ooo.', '..o..'], { o: c, W: P.W });
  return px;
}
export function featherPX() {
  const px = new PX(7, 3);
  px.tpl(0, 0, ['.WWWW..', 'lllllll', '.WWWW..'], { W: P.W, l: P.L });
  return px;
}
export function plusPX(c = P.lime2) {
  const px = new PX(5, 5);
  px.tpl(0, 0, ['.oo..', '.oo..', 'ooooo', '.oo..', '.oo..'].map((r) => r), { o: c });
  return px;
}
export function petalPX(c = P.pink2) {
  const px = new PX(4, 3);
  px.tpl(0, 0, ['.oo.', 'oWoo', '.oo.'], { o: c, W: P.W });
  return px;
}
