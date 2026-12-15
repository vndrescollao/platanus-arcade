// Isla (mundo ficticio tropical), 1 unidad = 1 metro. Una isla redonda en mar turquesa:
// al norte la playa con el malecón, el pueblo de casitas de colores, el mercado y los hoteles;
// al poniente el faro; al sur la selva con el volcán dormido, la cascada, el río y la laguna.
import { rng } from '../util.js';
import { makeBuilder, ellipse, pointInPoly } from './feat.js';
import { IslaRenderer, islaOverview } from './islaart.js';

export const ISLA = { w: 2000, h: 1600, cx: 1000, cy: 800, rx: 800, ry: 620 };
const { cx: CX, cy: CY, rx: RX, ry: RY } = ISLA;

// Borde irregular de la isla (en función del ángulo).
const wob = (t) => 0.045 * Math.sin(3 * t + 0.5) + 0.03 * Math.sin(5 * t + 2) + 0.02 * Math.sin(9 * t);
const rad = (d) => (d * Math.PI) / 180;
export function coastPt(deg, k) {
  const t = rad(deg), m = k * (1 + wob(t));
  return [CX + RX * Math.cos(t) * m, CY + RY * Math.sin(t) * m];
}
// r < 1 en tierra (0 en el centro); r > 1 en el mar.
export function islandR(x, y) {
  const nx = (x - CX) / RX, ny = (y - CY) / RY;
  return Math.hypot(nx, ny) / (1 + wob(Math.atan2(ny, nx)));
}

// Bahía de los botes (la cruza el atajo MUELLE del circuito PLAYA)
const BAY = (() => { const [x, y] = coastPt(-47, 0.95); return { x, y, rx: 62, ry: 46 }; })();
// Volcán dormido y laguna
export const VOLCAN = { x: 1200, y: 1060, r: 150 };
const LAGUNA = { x: 640, y: 1090, rx: 110, ry: 72 };

// Profundidad del mar (m, positiva en el agua): para los tonos turquesa → azul.
export function seaDepth(x, y) {
  let d = (islandR(x, y) - 1) * 520;
  const bx = (x - BAY.x) / BAY.rx, by = (y - BAY.y) / BAY.ry, b = Math.hypot(bx, by);
  if (b < 1) d = Math.max(d, (1 - b) * 22 + 3);
  return d;
}
// Altura del terreno (sólo arte): el cono del volcán con su cráter.
export function elev(x, y) {
  const d = Math.hypot(x - VOLCAN.x, (y - VOLCAN.y) * 1.1);
  if (d > VOLCAN.r) return 0;
  const e = (1 - d / VOLCAN.r) * 60;
  return d < 26 ? e - (26 - d) * 1.6 : e;
}

// ---------- Trazados ----------
// Malecón: costanera a 0,89 del radio, con un desvío hacia adentro que rodea la bahía.
const bump = (deg) => { const u = (deg + 47) / 15; return Math.abs(u) >= 1 ? 0 : (Math.cos(u * Math.PI) + 1) / 2; };
const malecon = [];
for (let d = -150; d <= -30; d += 3) malecon.push(coastPt(d, 0.915 - 0.09 * bump(d)).map((v) => Math.round(v * 10) / 10));
// y del malecón para una x dada (sobre la polilínea)
function malY(x) {
  for (let i = 0; i < malecon.length - 1; i++) {
    const [ax, ay] = malecon[i], [bx, by] = malecon[i + 1];
    if ((x - ax) * (x - bx) <= 0) return Math.round((ay + (by - ay) * ((x - ax) / (bx - ax || 1))) * 10) / 10;
  }
  return 260;
}
const AV = 600; // Avenida de las Palmas
const W0 = malecon[0], E0 = malecon[malecon.length - 1];
const malBetween = (xa, xb) => malecon.filter(([x]) => x > Math.min(xa, xb) && x < Math.max(xa, xb));

// Camino del volcán: puntos de control con curvas, suavizados (Chaikin) en un lazo cerrado.
function chaikin(pts, it) {
  let p = pts;
  for (let k = 0; k < it; k++) {
    const q = [];
    for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
      q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    p = q;
  }
  return p.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}
const SELVA = chaikin([
  [620, 860], [700, 800], [800, 836], [880, 780], [970, 776], [1050, 836], [1150, 792], [1250, 840], [1330, 796], [1440, 872],
  [1540, 920], [1600, 1000], [1556, 1066], [1560, 1130], [1500, 1170], [1440, 1200], [1370, 1262], [1290, 1250], [1200, 1310],
  [1110, 1268], [1030, 1300], [950, 1250], [870, 1210], [880, 1120], [800, 1040], [700, 980], [650, 920],
], 2);
const nearestOn = (pts, x, y) => pts.reduce((b, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? p : b));

export const IS = {
  playa: [...malecon, [E0[0] - 40, AV], [W0[0] + 50, AV]],
  muelle: [coastPt(-62, 0.915), coastPt(-58, 0.94), coastPt(-36, 0.94), coastPt(-32, 0.915)].map((p) => p.map((v) => Math.round(v))),
  pueblo: [[780, AV], [780, 470], [900, 470], [900, malY(900)], ...malBetween(900, 1140), [1140, malY(1140)], [1140, 470], [1260, 470], [1260, AV]],
  mercado: [[900, 405], [1140, 405]],
  selva: SELVA,
  puente: [nearestOn(SELVA, 1440, 872), [1440, 1080], nearestOn(SELVA, 1440, 1200)],
  bay: BAY,
};
// Río: de la cascada (falda oriente del volcán) al mar.
const RIO = [[1318, 1066], [1380, 1076], [1440, 1080], [1500, 1066], [1556, 1064], [1640, 1092], [1760, 1130], [1880, 1170]];

const inBay = (x, y) => Math.hypot((x - BAY.x) / (BAY.rx + 8), (y - BAY.y) / (BAY.ry + 8)) < 1;

export function buildIsla() {
  const B = makeBuilder();
  const { rect, poly, line, circle, deco, label } = B;
  const G = rng(7207); // geometría con colisión (no agregar llamadas sin actualizar GRID_HASH)
  const D = rng(5113); // sólo decoración
  const { w: WW, h: HH } = ISLA;
  const coast = (k, n = 120) => { const p = []; for (let i = 0; i < n; i++) p.push(coastPt((i / n) * 360 - 180, k)); return p; };

  // ---------- Mar, playa y tierra ----------
  rect('water', 0, 0, WW, HH, 0, { sea: true });
  const SAND = coast(1), LAND = coast(0.935);
  poly('sand', SAND, 1, { beach: true });
  poly('ground', LAND, 1, { island: true });
  // Bahía de los botes (agua que entra en la playa)
  poly('water', ellipse(BAY.x, BAY.y, BAY.rx, BAY.ry, 36), 2, { bayRim: true, shallow: true });
  // Volcán (arte: elev) y laguna con su orilla de arena
  poly('hill', ellipse(VOLCAN.x, VOLCAN.y, VOLCAN.r, VOLCAN.r / 1.1, 40), 2, { volcano: true });
  poly('sand', ellipse(LAGUNA.x, LAGUNA.y, LAGUNA.rx + 12, LAGUNA.ry + 10, 32), 2, { lagoonRim: true });
  poly('water', ellipse(LAGUNA.x, LAGUNA.y, LAGUNA.rx, LAGUNA.ry, 32), 2, { lagoon: true, name: 'LAGUNA' });
  line('water', RIO, 14, 3, { river: true, name: 'RÍO' });
  // Cabo del faro (poniente)
  const FARO = coastPt(-160, 0.995);
  poly('ground', ellipse(FARO[0] + 6, FARO[1], 26, 20, 28).map(([x, y], i) => { const k = 1 + 0.12 * Math.sin(i * 1.7) + 0.08 * Math.sin(i * 0.6); return [FARO[0] + 6 + (x - FARO[0] - 6) * k, FARO[1] + (y - FARO[1]) * k]; }), 2, { cape: true });

  // ---------- Calles ----------
  line('road', malecon, 16, 5, { name: 'MALECÓN', coast: true });
  line('road', [E0, [E0[0] - 40, AV], [W0[0] + 50, AV], W0], 16, 5, { name: 'AVENIDA DE LAS PALMAS', avenue: true });
  line('pave', IS.muelle, 9, 5, { pier: true, name: 'MUELLE' });
  const NS = [780, 900, 1020, 1140, 1260];
  for (const x of NS) line('road', [[x, malY(x)], [x, AV]], 12, 5, { village: true });
  for (const y of [340, 470]) line('road', [[700, y], [1330, y]], 12, 5, { village: true });
  line('pave', IS.mercado, 9, 5, { market: true, name: 'MERCADO' });
  // Selva: camino de tierra roja asfaltado, atajo de tierra y puente colgante
  line('road', [...IS.selva, IS.selva[0]], 15, 5, { jungle: true, name: 'CAMINO DEL VOLCÁN' });
  line('road', [[W0[0] + 50, AV], [620, 860]], 12, 5, { jungle: true });
  line('road', [[1020, AV], [960, 780]], 12, 5, { jungle: true });
  line('dirt', IS.puente, 8, 5, { trail: true, name: 'SENDERO' });
  // puentes sobre el río (el del camino y el colgante del sendero)
  const cross = (pts, rx) => { // punto de la polilínea donde cruza el río (aprox.)
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      for (let t = 0; t <= 1; t += 0.01) { const x = ax + (bx - ax) * t, y = ay + (by - ay) * t; if (Math.abs(x - rx[0]) < 20 && Math.abs(y - rx[1]) < 14) return [x, y, Math.atan2(by - ay, bx - ax)]; }
    }
    return null;
  };
  const bridgeOn = (pts, at, w, extra) => {
    const c = cross(pts, at);
    if (!c) return;
    const [x, y, a] = c, L = 16;
    line(extra.rope ? 'pave' : 'bridge', [[x - Math.cos(a) * L, y - Math.sin(a) * L], [x + Math.cos(a) * L, y + Math.sin(a) * L]], w, 6, extra);
  };
  bridgeOn([...IS.selva, IS.selva[0]], [1556, 1066], 17, { name: 'PUENTE', jungleBridge: true });
  bridgeOn(IS.puente, [1440, 1080], 9, { rope: true, name: 'PUENTE COLGANTE' });

  // ---------- Pueblo ----------
  const blocks = [];
  for (let i = 0; i < NS.length - 1; i++) {
    const xa = NS[i] + 6, xb = NS[i + 1] - 6;
    blocks.push([xa, 346, xb, 400, 'n'], [xa, 410, xb, 464, 's'], [xa, 476, xb, AV - 8, 'av']);
  }
  // franjas fuera de la grilla (oriente y poniente) hasta el borde del pueblo
  blocks.push([706, 346, 774, 464, 'w'], [1266, 346, 1326, 464, 'e'], [706, 476, 774, AV - 8, 'av'], [1266, 476, 1330, AV - 8, 'av']);
  const PLAZA = [1026, 476, 1134, AV - 8];
  const MARKET = [906, 346, 1134, 464];
  for (const [x0, y0, x1, y1, band] of blocks) {
    rect('sidewalk', x0, y0, x1, y1, 3, { village: true });
    if (x0 >= PLAZA[0] - 1 && x1 <= PLAZA[2] + 1 && y0 >= PLAZA[1] - 1) continue;
    if (x0 >= MARKET[0] - 1 && x1 <= MARKET[2] + 1 && y1 <= MARKET[3] + 1) continue;
    lots(x0 + 2.5, y0 + 2.5, x1 - 2.5, y1 - 2.5, band);
  }
  // casitas en la franja norte entre el malecón y la calle 340 (frente a la playa)
  for (let i = 0; i < NS.length - 1; i++) {
    const xa = NS[i] + 6, xb = NS[i + 1] - 6, yt = Math.max(malY(xa), malY(xb)) + 12;
    if (334 - yt < 12) continue;
    rect('sidewalk', xa, yt, xb, 334, 3, { village: true });
    lots(xa + 2.5, yt + 2.5, xb - 2.5, 331.5, 'mal');
  }
  function lots(x0, y0, x1, y1, band) {
    const n = Math.max(1, Math.round((x1 - x0) / (10 + G() * 4)));
    const gx = (x1 - x0) / n;
    const rows = y1 - y0 > 34 ? 2 : 1;
    for (let a = 0; a < n; a++) for (let r = 0; r < rows; r++) {
      const bx0 = x0 + a * gx + 1, bx1 = x0 + (a + 1) * gx - 1;
      const by0 = y0 + ((y1 - y0) * r) / rows + 1, by1 = y0 + ((y1 - y0) * (r + 1)) / rows - 1;
      const v = G();
      if (v < 0.14) { // jardín con palmera, árbol en flor o huerto
        const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
        rect('plaza', bx0, by0, bx1, by1, 4, { garden: true });
        const k = D();
        if (k < 0.4) deco('palm', cx, cy, { canopy: 4.2 + D(), r: 7 });
        else if (k < 0.75) deco('tree', cx, cy, { canopy: 2.8 + D() * 1.4, sp: D() < 0.5 ? 'rose' : 'jaca', r: 6 });
        else deco('flowers', cx, cy, { w: Math.min(7, bx1 - bx0 - 2), h: Math.min(6, by1 - by0 - 2), seed: Math.floor(D() * 60), round: true });
        continue;
      }
      // casa al frente del lote y patio atrás (a veces con árbol o palmera)
      const deep = by1 - by0, hd = deep > 16 ? Math.max(10, deep * (0.58 + G() * 0.22)) : deep;
      const front = r === 0 && rows === 2 ? 'top' : 'bottom';
      const hy0 = front === 'top' ? by0 : by1 - hd, hy1 = front === 'top' ? by0 + hd : by1;
      const big = bx1 - bx0 > 9 && hd > 9;
      rect('building', bx0, hy0, bx1, hy1, 3, { h: 4 + Math.floor(D() * 4), style: big && D() < 0.18 ? 'hut' : 'casita', tone: Math.floor(D() * 12), roof: Math.floor(D() * 6), porch: band });
      if (deep - hd > 4) {
        const yy0 = front === 'top' ? hy1 + 0.6 : by0, yy1 = front === 'top' ? by1 : hy0 - 0.6;
        rect('plaza', bx0, yy0, bx1, yy1, 4, { garden: true });
        const k = D(), cx = (bx0 + bx1) / 2, cy = (yy0 + yy1) / 2;
        if (k < 0.35) deco('palm', cx, cy, { canopy: 4.2 + D(), r: 7 });
        else if (k < 0.6) deco('tree', cx, cy, { canopy: 2.4 + D(), sp: ['rose', 'jaca', 'bush'][Math.floor(D() * 3)], r: 5 });
        else if (k < 0.8) deco('flowers', cx, cy, { w: Math.min(6, Math.max(2, bx1 - bx0 - 3)), h: Math.min(4, Math.max(2, yy1 - yy0 - 2)), seed: Math.floor(D() * 60), round: true });
      }
    }
  }
  // Plaza con iglesia, glorieta y flores
  rect('plaza', PLAZA[0], PLAZA[1], PLAZA[2], PLAZA[3], 4, { square: true, name: 'PLAZA' });
  rect('building', 1062, 548, 1098, AV - 12, 4, { h: 14, style: 'church', name: 'IGLESIA' });
  circle('tower', 1080, 506, 5, 5, { kiosko: true, name: 'GLORIETA' });
  for (const [x, y] of [[1036, 486], [1124, 486], [1036, 540], [1124, 540]]) deco('palm', x, y, { canopy: 4.6, r: 7 });
  deco('flowers', 1056, 520, { w: 10, h: 6, seed: 4 }); deco('flowers', 1104, 520, { w: 10, h: 6, seed: 9 });
  for (let x = 1040; x < 1124; x += 12) { deco('lamp2', x, 478); deco('bench', x + 6, 530, { r: 3 }); }
  // Mercado: plaza techada a ambos lados del pasaje del atajo
  rect('plaza', MARKET[0], MARKET[1], MARKET[2], MARKET[3], 4, { marketFloor: true });
  for (const [y0, y1] of [[350, 396], [414, 460]]) for (let x = 910; x < 1128; x += 36) rect('building', x, y0, x + 30, y1, 4, { h: 6, style: 'market', tone: Math.floor((x - 910) / 36) });
  for (let x = 912; x < 1132; x += 7) for (const y of [399.2, 410.8]) if (D() < 0.85) deco('stall', x, y, { c: Math.floor(D() * 6), r: 3 });
  // Hoteles con piscina (oriente del pueblo) y bares de playa
  const hotels = [[1350, 300, 1420, 352], [1440, 330, 1510, 390], [1360, 380, 1440, 440], [1460, 420, 1540, 486], [1340, 480, 1420, 560]];
  for (const [x0, y0, x1, y1] of hotels) {
    if (B.rectNearRoad(x0, y0, x1, y1, 4)) continue;
    rect('building', x0, y0, x1, y1, 3, { h: 16, style: 'hotel', tone: Math.floor(D() * 5) });
  }
  // jardines de los hoteles: palmeras, flores y quitasoles
  for (let k = 0; k < 140; k++) {
    const x = 1340 + D() * 210, y = 290 + D() * 280;
    if (islandR(x, y) > 0.925 || inBay(x, y) || B.nearRoad(x, y, 3) || B.F.some((f) => f.type === 'building' && x > f.x0 - 3 && x < f.x1 + 3 && y > f.y0 - 3 && y < f.y1 + 6)) continue;
    const v = D();
    if (v < 0.55) deco('palm', x, y, { canopy: 4 + D(), r: 7 });
    else if (v < 0.8) deco('flowers', x, y, { w: 5, h: 4, seed: k, round: true });
    else deco('tree', x, y, { canopy: 2.6 + D(), sp: D() < 0.5 ? 'rose' : 'jaca', r: 6 });
  }

  // ---------- Playa: quitasoles, reposeras, tablas, botes, muelles ----------
  // grupos: quitasol con dos reposeras y una toalla, tablas de surf, botes varados y bares de playa
  for (let d = -168; d < -16; d += 0.55) {
    const [x, y] = coastPt(d, 0.952 + D() * 0.03);
    if (B.nearRoad(x, y, 3) || islandR(x, y) > 0.985) continue;
    if (Math.hypot((x - BAY.x) / (BAY.rx + 14), (y - BAY.y) / (BAY.ry + 14)) < 1) continue;
    const k = D();
    if (k < 0.42) {
      deco('umbrella', x, y, { c: Math.floor(D() * 6), r: 3 });
      if (D() < 0.7) { deco('chair', x + 2.6, y + 0.6, { c: Math.floor(D() * 6), r: 2 }); deco('chair', x - 2.6, y + 0.8, { c: Math.floor(D() * 6), r: 2 }); }
    } else if (k < 0.52) deco('chair', x, y, { c: Math.floor(D() * 6), r: 2 });
    else if (k < 0.6) { for (let j = 0; j < 3; j++) deco('surf', x + j * 1.4, y, { c: Math.floor(D() * 6), r: 2 }); }
    else if (k < 0.68) { const [bx, by] = coastPt(d, 0.99); deco('rowboat', bx, by, { c: Math.floor(D() * 6), r: 5 }); }
    else if (k < 0.74) deco('palm', x, y, { canopy: 4 + D(), r: 6 });
  }
  for (const d of [-140, -112, -78, -26]) {
    const [x, y] = coastPt(d, 0.95);
    if (!B.rectNearRoad(x - 5, y - 4, x + 5, y + 4, 2)) rect('building', x - 5, y - 4, x + 5, y + 4, 6, { h: 4, style: 'hut', name: 'BAR' });
  }
  // palmeras a lo largo del malecón y la avenida
  for (let i = 0; i < malecon.length - 1; i++) {
    const [ax, ay] = malecon[i], [bx, by] = malecon[i + 1], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (const s of [-1, 1]) { const x = (ax + bx) / 2 + nx * s * 11, y = (ay + by) / 2 + ny * s * 11; if (!B.nearRoad(x, y, 2)) deco('palm', x, y, { canopy: 4 + D() * 0.8, r: 7 }); }
  }
  for (let x = W0[0] + 60; x < E0[0] - 40; x += 18) for (const y of [AV - 11, AV + 11]) if (!B.nearRoad(x, y, 2)) deco('palm', x, y, { canopy: 4.2 + D() * 0.6, r: 7 });
  // muelle de pescadores frente al pueblo
  const [mx, my] = [1020, malY(1020)];
  rect('pave', mx - 4, my - 70, mx + 4, my - 12, 4, { pier: true, dock: true, name: 'MUELLE DE PESCADORES' });
  for (let y = my - 66; y < my - 16; y += 14) { deco('rowboat', mx - 9, y, { c: Math.floor(D() * 6), a: Math.PI / 2, r: 5 }); deco('rowboat', mx + 9, y + 6, { c: Math.floor(D() * 6), a: Math.PI / 2, r: 5 }); }

  // ---------- Faro ----------
  circle('tower', FARO[0] + 2, FARO[1], 7, 6, { lighthouse: true, name: 'FARO' });
  rect('building', FARO[0] + 12, FARO[1] - 5, FARO[0] + 24, FARO[1] + 6, 6, { h: 4, style: 'casita', tone: 8, roof: 0 });
  for (let k = 0; k < 26; k++) { const a = D() * Math.PI * 2, rr = 22 + D() * 8; deco('rock', FARO[0] + 6 + Math.cos(a) * rr * 1.2, FARO[1] + Math.sin(a) * rr * 0.9, { s: Math.floor(D() * 4), r: 3 }); }
  for (let k = 0; k < 5; k++) deco('flowers', FARO[0] - 6 + k * 5, FARO[1] + 11, { w: 3, h: 2, seed: k + 20, round: true });

  // ---------- Selva ----------
  // Claros en la selva: ruinas de un templo antiguo (inventado) y un caserío con huerta
  const CLAROS = [
    { x: 1150, y: 1222, rx: 44, ry: 28, kind: 'ruinas' },
    { x: 760, y: 930, rx: 40, ry: 30, kind: 'caserio' },
    { x: 1460, y: 990, rx: 22, ry: 18, kind: 'flores' },
  ];
  for (const c of CLAROS) poly('ground', ellipse(c.x, c.y, c.rx, c.ry, 30).map(([x, y], i) => { const k = 1 + 0.1 * Math.sin(i * 2.1); return [c.x + (x - c.x) * k, c.y + (y - c.y) * k]; }), 2, { clearing: true });
  const inClaro = (x, y) => CLAROS.some((c) => Math.hypot((x - c.x) / (c.rx + 4), (y - c.y) / (c.ry + 4)) < 1);
  { // templo escalonado, columnas caídas y piedras con musgo
    const c = CLAROS[0];
    if (!B.rectNearRoad(c.x - 13, c.y - 13, c.x + 13, c.y + 13, 2)) rect('building', c.x - 13, c.y - 13, c.x + 13, c.y + 13, 4, { h: 12, style: 'temple', name: 'RUINAS' });
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2, r = 20 + D() * 8; const x = c.x + Math.cos(a) * r * 1.3, y = c.y + Math.sin(a) * r * 0.9; if (!B.nearRoad(x, y, 2)) deco(D() < 0.5 ? 'column' : 'rock', x, y, { s: Math.floor(D() * 4), a: Math.floor(D() * 4), r: 3 }); }
  }
  { // caserío: chozas de paja alrededor de un patio, huerta y fogata
    const c = CLAROS[1];
    for (const [dx, dy] of [[-22, -10], [-6, -18], [12, -12], [20, 8], [-18, 12]]) { const x = c.x + dx, y = c.y + dy; if (!B.rectNearRoad(x - 5, y - 4, x + 5, y + 4, 2)) rect('building', x - 5, y - 4, x + 5, y + 4, 4, { h: 4, style: 'hut' }); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) deco('tree', c.x - 6 + i * 3, c.y + 12 + j * 2.6, { canopy: 1.6, sp: 'bush', v: 1, r: 2 });
    deco('fire', c.x, c.y, { r: 3 });
  }
  { const c = CLAROS[2]; for (let k = 0; k < 9; k++) deco('flowers', c.x - 14 + (k % 3) * 12 + D() * 3, c.y - 10 + Math.floor(k / 3) * 9, { w: 6, h: 4, seed: 40 + k, round: true }); }

  // Cascada en la falda oriente del volcán
  deco('falls', 1306, 1058, { r: 30 });
  const clear = (x, y, m) => B.nearRoad(x, y, m) || islandR(x, y) > 0.93 || inBay(x, y) || inClaro(x, y) || Math.hypot((x - LAGUNA.x) / (LAGUNA.rx + 16), (y - LAGUNA.y) / (LAGUNA.ry + 14)) < 1
    || (x > 700 && x < 1340 && y > 225 && y < AV + 6) || (x > 1336 && x < 1550 && y > 290 && y < 570) || Math.hypot(x - FARO[0] - 14, y - FARO[1]) < 40;
  const nearRio = (x, y, m) => { for (let i = 0; i < RIO.length - 1; i++) { const [ax, ay] = RIO[i], [bx, by] = RIO[i + 1]; const L2 = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2)); if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < m) return true; } return false; };
  for (let y = 200; y < HH - 160; y += 7) for (let x = 200; x < WW - 180; x += 7) {
    const jx = x + (D() - 0.5) * 6, jy = y + (D() - 0.5) * 6;
    const v = D();
    if (islandR(jx, jy) > 0.92) continue;
    const inSelva = jy > AV + 20;
    if (!inSelva && v > 0.35) continue; // al norte, menos denso
    if (clear(jx, jy, 3.5) || nearRio(jx, jy, 9)) continue;
    const dv = Math.hypot(jx - VOLCAN.x, jy - VOLCAN.y);
    if (dv < 48 || Math.hypot(jx - 1306, jy - 1062) < 22) continue; // cráter, cumbre pelada y cascada
    if (dv < VOLCAN.r && D() < 0.3 + 0.6 * (1 - dv / VOLCAN.r)) continue;
    const s = D();
    if (s < 0.18) deco('palm', jx, jy, { canopy: 3.8 + D() * 1.4, r: 7 });
    else if (s < 0.28) deco('banana', jx, jy, { v: Math.floor(D() * 4), r: 4 });
    else if (s < 0.34) deco('fern', jx, jy, { v: Math.floor(D() * 4), r: 3 });
    else deco('tree', jx, jy, { canopy: 3 + D() * 2.4, sp: s < 0.55 ? 'euca' : s < 0.72 ? 'platano' : s < 0.95 ? 'bush' : s < 0.98 ? 'jaca' : 'rose', r: 7, v: Math.floor(D() * 4) });
  }
  // rocas y flores silvestres junto al camino
  for (let k = 0; k < 420; k++) {
    const i = Math.floor(D() * IS.selva.length), [ax, ay] = IS.selva[i], [bx, by] = IS.selva[(i + 1) % IS.selva.length], t = D();
    const L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L, s = D() < 0.5 ? -1 : 1, off = 10 + D() * 4;
    const x = ax + (bx - ax) * t + nx * s * off, y = ay + (by - ay) * t + ny * s * off;
    if (B.nearRoad(x, y, 1.5) || nearRio(x, y, 8)) continue;
    const q = D();
    if (q < 0.3) deco('rock', x, y, { s: Math.floor(D() * 4), r: 3 }); else if (q < 0.55) deco('fern', x, y, { v: Math.floor(D() * 4), r: 3 }); else if (q < 0.75) deco('banana', x, y, { v: Math.floor(D() * 4), r: 4 }); else deco('flowers', x, y, { w: 4, h: 3, seed: k, round: true });
  }
  // Bananeras (hileras) al oriente del camino norte de la selva
  for (let y = 660; y < 760; y += 6) for (let x = 1120; x < 1300; x += 6) if (!B.nearRoad(x, y, 3)) deco('tree', x + (y % 12 ? 3 : 0), y, { canopy: 2.4, sp: 'bush', v: 2, r: 4 });

  // ---------- Letreros ----------
  label('MALECÓN', 1000, malY(1000), 0);
  label('AV. DE LAS PALMAS', 700, AV, 0);
  label('AV. DE LAS PALMAS', 1400, AV, 0);
  for (const x of NS) label(['CORAL', 'CONCHA', 'SOL', 'MANGO', 'BRISA'][NS.indexOf(x)], x, 540, Math.PI / 2);

  B.F.sort((a, b) => a.layer - b.layer);

  // ---------- Vida: tránsito y peatones (los mueve la simulación) ----------
  const off = (pts, o) => pts.map(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [Math.round((x - ((b[1] - a[1]) / L) * o) * 10) / 10, Math.round((y + ((b[0] - a[0]) / L) * o) * 10) / 10];
  });
  const life = {
    traffic: [
      { pts: off(malecon, 4), n: 6, speed: 9, width: 3.4, name: 'MALECÓN', bus: 0.2 },
      { pts: off([...malecon].reverse(), 4), n: 5, speed: 9, width: 3.4, bus: 0.2 },
      { pts: [[E0[0] - 40, AV + 4], [W0[0] + 50, AV + 4]], n: 5, speed: 11, width: 3.4, bus: 0.3, busVariant: 1 },
      { pts: [[W0[0] + 50, AV - 4], [E0[0] - 40, AV - 4]], n: 5, speed: 11, width: 3.4, bus: 0.3, busVariant: 1 },
      { pts: off([...IS.selva, IS.selva[0]], 4), n: 4, speed: 8, width: 3.4, name: 'JEEPS', bus: 0.25, busVariant: 1 },
    ],
    walkers: [
      { pts: off(malecon, -11), n: 22, name: 'PASEO' },
      { pts: off(malecon, 12), n: 12 },
      { pts: IS.mercado, n: 10, side: 3.5, name: 'MERCADO' },
      { pts: [[1030, 482], [1130, 482], [1130, 586], [1030, 586]], n: 8, name: 'PLAZA' },
      { pts: [[mx, my - 12], [mx, my - 68]], n: 4, name: 'MUELLE' },
      { pts: [[W0[0] + 60, AV - 9], [E0[0] - 50, AV - 9]], n: 14 },
      { pts: [[1440, 900], [1440, 1180]], n: 3, name: 'SENDERO' },
    ],
  };

  // ---------- Vida decorativa (sin choque) ----------
  const ambient = {
    water: [],
    gulls: [{ x0: 300, y0: 120, x1: 1700, y1: 420, n: 22 }, { x0: 500, y0: 1000, x1: 800, y1: 1200, n: 5 }],
    boats: [
      ...[[700, 170, 0], [880, 120, 1], [1200, 140, 2], [1300, 190, 3], [520, 260, 4], [1640, 300, 5], [1480, 220, 0]].map(([x, y, v]) => ({ x, y, a: -0.4 + v * 0.5, v, kind: v % 2 ? 'fishing' : 'lancha' })),
      { x: BAY.x - 18, y: BAY.y - 8, a: 0.4, v: 2, kind: 'lancha' }, { x: BAY.x + 20, y: BAY.y + 6, a: -0.3, v: 3, kind: 'fishing' },
      { x: 1100, y: 80, a: 0.1, v: 0, kind: 'sail' }, { x: 400, y: 200, a: -0.6, v: 1, kind: 'sail' }, { x: 1750, y: 420, a: 0.8, v: 2, kind: 'sail' },
      { x: 600, y: 1080, a: 0.2, v: 4, kind: 'lancha' },
    ],
    turtles: [[640, 120], [1500, 160], [260, 420], [1820, 600], [900, 1480], [600, 1110], [1300, 120]],
    falls: [{ x: 1306, y: 1053.5, w: 13, h: 17 }],
  };

  const world = { w: WW, h: HH, features: B.F, roads: B.roads, life, ambient, elev, seaDepth, islandR, Renderer: IslaRenderer };
  world.isWater = (x, y) => seaDepth(x, y) > 1 || Math.hypot((x - LAGUNA.x) / LAGUNA.rx, (y - LAGUNA.y) / LAGUNA.ry) < 0.95;
  world.overview = (scale, x0, y0, w, h) => islaOverview(world, scale, x0, y0, w, h);
  return world;
}
