// Valparaíso (Chile), 1 unidad = 1 metro. El mar al norte, El Plan angosto y los cerros de colores al sur.
// Inspirado en la trama real: Av. Errázuriz por la costa con el tren, Plaza Sotomayor con el Monumento
// a los Héroes de Iquique y el Edificio de la Armada, el Muelle Prat, el terminal de contenedores con sus
// grúas, y los cerros Alegre y Concepción con escaleras, ascensor, miradores y casas de zinc pintado.
// Las distancias están comprimidas para que los circuitos sean jugables.
import { rng } from '../util.js';
import { makeBuilder, ellipse, pointInPoly } from './feat.js';
import { ValpoRenderer, valpoOverview } from './valpoart.js';

export const VALPO = { w: 2200, h: 1400, coast: 400, errazuriz: 420, blanco: 510, montt: 620 };

// Borde de los cerros: El Plan es angosto al poniente (Sotomayor) y se ensancha hacia el Almendral.
export function hillBase(x) {
  if (x < 900) return 560;
  if (x > 1100) return 700;
  return 560 + ((x - 900) / 200) * 140;
}
// Altura del terreno (m): sube hacia el sur, con quebradas entre los cerros.
export function elev(x, y) {
  const d = y - hillBase(x);
  if (d <= 0) return 0;
  const k = Math.min(1, d / 90);
  let e = d * 0.24 + 4 * Math.sin(x * 0.011) * k + 3 * Math.sin(x * 0.027 + y * 0.013) * k;
  e -= 14 * Math.exp(-(((x - 1000) / 42) ** 2)) * k; // quebrada entre Concepción y Bellavista
  e -= 10 * Math.exp(-(((x - 140) / 40) ** 2)) * k;
  return Math.max(0.5, e);
}

// Trazados (los usa circuits.js)
export const VP = {
  puerto: [
    [880, 420], [560, 420], [560, 212], [140, 212], [140, 340], [480, 340], [480, 420], [480, 510], [1040, 510], [1040, 420],
  ],
  contenedores: [[250, 212], [250, 340]],
  cerros: [
    [600, 510], [880, 510], [880, 560], [900, 640], [820, 700], [880, 780], [760, 840], [600, 862], [480, 900], [360, 880],
    [300, 800], [360, 720], [280, 640], [300, 560], [300, 510],
  ],
  escalera: [[480, 900], [430, 820], [360, 722]],
  paseo: [[820, 700], [790, 760], [760, 840]],
<<<<<<< HEAD
  almendral: [[1220, 420], [1960, 420], [1960, 620], [1400, 620], [1220, 620]],
  mercado: [[1640, 420], [1700, 470], [1760, 520], [1820, 570], [1870, 620]],
  congreso: [1592, 632, 1748, 690],
=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
};

export function buildValpo() {
  const B = makeBuilder();
  const { rect, poly, line, circle, deco, label } = B;
  const G = rng(31337); // geometría con colisión (no agregar llamadas sin actualizar GRID_HASH)
  const D = rng(4471); // sólo decoración
  const { w: WW, h: HH, coast, errazuriz: YE, blanco: YB, montt: YM } = VALPO;

  // ---------- Terreno ----------
  rect('ground', 0, 0, WW, HH, 0);
  rect('water', 0, 0, WW, coast, 1, { name: 'BAHÍA DE VALPARAÍSO', sea: true });
  // Cerros: terreno con terrazas (el arte usa elev())
  const hillPts = [[0, 560], [900, 560], [1100, 700], [WW, 700], [WW, HH], [0, HH]];
  poly('hill', hillPts, 1);
  // Playita y caleta al oriente
  poly('sand', [[1700, coast + 2], [1760, 372], [2000, 364], [2200, 370], [2200, coast + 2]], 1, { beach: true });

  // ---------- Puerto: terminal de contenedores ----------
  rect('pave', 100, 190, 640, 412, 2, { port: true });
  rect('pier', 100, 186, 640, 192, 3); // borde del malecón
  // Muelle Prat
  rect('pave', 696, 300, 716, coast + 4, 2, { pier: true, name: 'MUELLE PRAT' });
  for (let y = 306; y < coast; y += 12) { deco('bollard', 695, y, { r: 2 }); deco('bollard', 717, y, { r: 2 }); }
  // Muelle de la caleta
  rect('pave', 1930, 330, 1942, 368, 2, { pier: true });

  // ---------- Calles de El Plan ----------
  line('road', [[0, YE], [WW, YE]], 16, 5, { name: 'ERRÁZURIZ', avenue: true });
  line('road', [[0, YB], [WW, YB]], 14, 5, { name: 'BLANCO', avenue: false });
  line('road', [[1040, YM], [WW, YM]], 16, 5, { name: 'PEDRO MONTT', avenue: true });
  const NS = [[300, 'CLAVE'], [480, 'SERRANO'], [880, 'URRIOLA'], [1040, 'BELLAVISTA'], [1220, 'LAS HERAS'], [1400, 'EDWARDS'], [1580, 'COLÓN'], [1760, 'ARGENTINA'], [1960, 'FRANCIA']];
  for (const [x, name] of NS) {
    line('road', [[x, YE], [x, hillBase(x)]], x === 1760 ? 16 : 12, 5, { name });
  }
  // Puerto: pistas internas (son parte del circuito PUERTO)
  line('road', [[560, YE - 8], [560, 212]], 14, 5, { name: 'ACCESO PUERTO', port: true });
  line('road', [[600, 212], [120, 212]], 14, 5, { name: 'MALECÓN', port: true });
  line('road', [[140, 212], [140, 350]], 14, 5, { port: true });
  line('road', [[130, 340], [480, 340]], 14, 5, { port: true });
  line('road', [[480, 340], [480, YE]], 14, 5, { port: true });
  line('pave', VP.contenedores, 10, 5, { port: true, alley: true });
<<<<<<< HEAD
  line('pave', VP.mercado, 10, 5, { feria: true, name: 'FERIA' });
=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15

  // Cerros: calles serpenteantes con veredas angostas
  const hillRoad = (pts, w, name) => { line('sidewalk', pts, w + 5, 4, { hillwalk: true }); line('road', pts, w, 5, { name, hill: true }); };
  hillRoad(VP.cerros.slice(2, 14), 12, 'URRIOLA');
  hillRoad([[880, 530], [880, 560]], 12);
  hillRoad([[300, 560], [300, 530]], 12);
  line('pave', VP.escalera, 9, 5, { stairs: true, name: 'ESCALERA' });
  line('pave', VP.paseo, 9, 5, { paseo: true, name: 'PASEO GERVASONI' });
  // Pasajes residenciales (fuera del circuito, con vida)
  hillRoad([[480, 900], [560, 1000], [700, 1040], [880, 1000], [940, 900], [880, 780]], 8, 'TEMPLEMAN');
  hillRoad([[300, 800], [200, 860], [150, 980]], 8, 'ALMIRANTE MONTT');
  hillRoad([[1100, 700], [1180, 780], [1300, 800], [1420, 760], [1500, 700]], 9, 'CERRO BELLAVISTA');
  hillRoad([[1580, 700], [1640, 800], [1780, 830], [1900, 790], [1960, 700]], 9);

  // ---------- Plaza Sotomayor, Monumento y Edificio de la Armada ----------
  rect('plaza', 640, YE + 9, 770, YB - 7, 3, { name: 'PLAZA SOTOMAYOR', sotomayor: true });
  circle('tower', 705, 470, 4.5, 7, { heroes: true, name: 'HÉROES DE IQUIQUE' });
  rect('building', 646, YB + 9, 764, 556, 3, { h: 18, style: 'armada', name: 'EDIFICIO ARMADA' });
  for (const x of [652, 758]) for (const y of [440, 496]) deco('palm', x, y, { r: 6, canopy: 3.6 });
  for (let x = 650; x < 762; x += 14) { deco('lamp2', x, YE + 11); deco('lamp2', x + 7, YB - 9); }
  deco('flowers', 705, 450, { w: 16, h: 6, seed: 3 });
  deco('flowers', 672, 486, { w: 8, h: 8, seed: 1 });
  deco('flowers', 738, 486, { w: 8, h: 8, seed: 2 });
  deco('arch', 706, coast + 2, { r: 12, muelle: true });

  // ---------- Manzanas de El Plan ----------
  const xsPlan = [0, ...NS.map((n) => n[0]), WW];
  const wOf = (x) => (x === 1760 ? 16 : x === 0 || x === WW ? 0 : 12);
  const blocks = [];
  for (let i = 0; i < xsPlan.length - 1; i++) {
    const xa = xsPlan[i] + wOf(xsPlan[i]) / 2, xb = xsPlan[i + 1] - wOf(xsPlan[i + 1]) / 2;
    // franja Errázuriz–Blanco
    blocks.push([xa, YE + 8, xb, YB - 7, 'n']);
    // franja Blanco–cerro (o Blanco–Pedro Montt–cerro en el Almendral)
    const yh = Math.min(hillBase(xa), hillBase(xb));
    if (xa >= 1040) { blocks.push([xa, YB + 7, xb, YM - 8, 's']); blocks.push([xa, YM + 8, xb, yh - 2, 's2']); }
    else blocks.push([xa, YB + 7, xb, yh - 2, 's']);
  }
  // La Plaza Sotomayor y el Edificio de la Armada parten sus manzanas en dos.
  for (let i = blocks.length - 1; i >= 0; i--) {
    const [x0, y0, x1, y1, band] = blocks[i];
    if (x1 > 640 && x0 < 770 && y0 < 560) blocks.splice(i, 1, [x0, y0, 634, y1, band], [776, y0, x1, y1, band]);
  }
  for (const [x0, y0, x1, y1, band] of blocks) {
    if (x1 - x0 < 12 || y1 - y0 < 10) continue;
    rect('sidewalk', x0, y0, x1, y1, 2);
    planLots(x0 + 3, y0 + 3, x1 - 3, y1 - 3, band);
  }
<<<<<<< HEAD
  function nearMercado(x0, y0, x1, y1) {
    const pts = VP.mercado;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay);
      for (let t = 0; t <= L; t += 1.5) {
        const px = ax + ((bx - ax) * t) / L, py = ay + ((by - ay) * t) / L;
        const dx = Math.max(x0 - px, 0, px - x1), dy = Math.max(y0 - py, 0, py - y1);
        if (Math.hypot(dx, dy) < 9.5) return true;
      }
    }
    return false;
  }
=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
  function planLots(x0, y0, x1, y1, band) {
    const n = Math.max(1, Math.round((x1 - x0) / (11 + G() * 6)));
    const gx = (x1 - x0) / n;
    const deep = y1 - y0 > 46;
    for (let a = 0; a < n; a++) {
      const bx0 = x0 + a * gx + 0.6, bx1 = x0 + (a + 1) * gx - 0.6;
      const rows = deep ? 2 : 1;
      for (let r = 0; r < rows; r++) {
        const by0 = y0 + ((y1 - y0) * r) / rows + 0.6, by1 = y0 + ((y1 - y0) * (r + 1)) / rows - 0.6;
        const v = G();
<<<<<<< HEAD
        if (nearMercado(bx0, by0, bx1, by1)) continue; // el pasaje de la feria cruza estas manzanas
        { const [ca, cb, cc, cd] = VP.congreso; if (bx1 > ca && bx0 < cc && by1 > cb && by0 < cd) continue; }
=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
        if (v < 0.06) { // patio con árbol o estacionamiento
          const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
          rect('plaza', bx0, by0, bx1, by1, 3, { patio: true });
          if (D() < 0.6) deco('tree', cx, cy, { canopy: 3 + D() * 1.4, sp: D() < 0.3 ? 'jaca' : 'platano', r: 6 });
          else for (let k = -1; k <= 1; k++) deco('car', cx + k * 2.8, cy, { c: Math.floor(D() * 8), vert: true, r: 4 });
          continue;
        }
        const s = D();
        const style = s < 0.2 ? 'mansard' : s < 0.3 ? 'tower' : 'plan';
        const h = style === 'tower' ? 26 + Math.floor(D() * 20) : 9 + Math.floor(D() * 10);
        rect('building', bx0, by0, bx1, by1, 3, { h, style, tone: Math.floor(D() * 12), band, shop: D() < 0.8 });
      }
    }
  }
  // Toldos de tiendas, kioscos y carritos sobre las veredas de El Plan
  for (const [x0, y0, x1, y1, band] of blocks) {
    if (x1 - x0 < 12 || y1 - y0 < 10) continue;
    const yy = band === 'n' ? y1 - 1.2 : y0 + 1.2;
    for (let x = x0 + 5; x < x1 - 5; x += 7 + D() * 6) {
      const k = D();
      if (k < 0.5) deco('awning', x, yy, { c: Math.floor(D() * 8), up: band === 'n', r: 4 });
      else if (k < 0.62) deco('cart', x, yy + (band === 'n' ? -0.4 : 0.4), { c: Math.floor(D() * 5), r: 4 });
      else if (k < 0.74) deco('bench', x, yy, { r: 3 });
      else if (k < 0.82) deco('kiosk', x, yy, { c: Math.floor(D() * 4), r: 4 });
    }
    const ty = band === 'n' ? y0 + 1.4 : y1 - 1.4;
    for (let x = x0 + 6; x < x1 - 4; x += 12) if (D() < 0.7) deco('tree', x, ty, { canopy: 2.4 + D() * 0.8, sp: D() < 0.15 ? 'jaca' : 'platano', r: 5 });
  }

  // ---------- Errázuriz: tren, malecón y palmeras ----------
  line('railway', [[0, 404], [WW, 404]], 5, 4, { merval: true });
  // Reja entre la avenida y la vía (con el acceso al puerto abierto)
  for (const [a, b] of [[0, 96], [644, WW]]) line('rail', [[a, YE - 9], [b, YE - 9]], 1, 7, { fence: true });
  line('rail', [[100, YE - 9], [548, YE - 9]], 1, 7, { fence: true, port: true });
  for (let x = 650; x < WW; x += 26) if (!(x > 680 && x < 735)) deco('palm', x, YE + 10.5, { r: 6, canopy: 3.2 + D() * 0.6 });
  for (let x = 14; x < 640; x += 26) deco('palm', x, YE + 10.5, { r: 6, canopy: 3.2 + D() * 0.6 });
  // Estación Puerto del tren
  rect('building', 800, 392, 870, 401, 3, { h: 6, style: 'station', name: 'ESTACIÓN PUERTO' });

  // ---------- Terminal: grúas, contenedores, bodegas, barco ----------
  for (const x of [190, 300, 410, 520]) {
    for (const [dx, dy] of [[-7, 200], [7, 200], [-7, 224], [7, 224]]) circle('tower', x + dx, dy, 0.9, 7, { craneLeg: true });
    deco('crane', x, 212, { r: 40, seed: x });
  }
  // Patio A (entre el malecón y la pista central), con el callejón del atajo en x=250.
  const stack = (x0, y0, x1, y1, vert = false) => {
    if (!vert) {
      for (let y = y0; y + 2.5 <= y1; y += 3.2) for (let x = x0; x + 6 <= x1; x += 6.6) {
        const len = G() < 0.3 ? 12.6 : 6;
        if (x + len > x1) continue;
        if (G() < 0.07) { x += len - 6; continue; }
        rect('building', x, y, x + len, y + 2.5, 3, { h: 2.6 * (1 + Math.floor(D() * 3)), style: 'container', tone: Math.floor(D() * 9) });
        x += len - 6;
      }
    }
  };
  stack(156, 232, 240, 326);
  stack(262, 232, 466, 326);
  rect('building', 244, 250, 256, 256.5, 3, { h: 2.6, style: 'container', tone: 2, jump: true }); // fila a saltar
  // Patio B (al oriente del acceso) y bodegas al sur
  stack(494, 228, 546, 400);
  for (const [x0, x1] of [[156, 300], [314, 466]]) rect('building', x0, 354, x1, 398, 3, { h: 10, style: 'warehouse', tone: x0 > 200 ? 1 : 0 });
  rect('building', 586, 230, 630, 300, 3, { h: 12, style: 'warehouse', tone: 2 });
  rect('building', 588, 312, 630, 400, 3, { h: 8, style: 'office', tone: 0, name: 'ADUANA' });
  deco('ship', 360, 150, { r: 230, len: 400, wid: 54 });
  deco('boom', 560, 396, { r: 8 });
  for (let x = 160; x < 470; x += 20) if (D() < 0.5) deco('reefer', x, 344.5, { r: 4 });

<<<<<<< HEAD
  // ---------- Almendral: Congreso Nacional y feria del Mercado Cardonal ----------
  { const [a, b, c, d] = VP.congreso; rect('building', a, b, c, d, 3, { h: 30, style: 'congreso', name: 'CONGRESO NACIONAL' }); }
  for (let i = 0; i < VP.mercado.length - 1; i++) {
    const [ax, ay] = VP.mercado[i], [bx, by] = VP.mercado[i + 1];
    const L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let t = 4; t < L - 4; t += 5) {
      const x = ax + ((bx - ax) * t) / L, y = ay + ((by - ay) * t) / L;
      for (const sd of [-1, 1]) if (!B.nearRoad(x + nx * sd * 7.4, y + ny * sd * 7.4, 1.5)) deco('stall', x + nx * sd * 7.4, y + ny * sd * 7.4, { c: Math.floor(D() * 6), r: 4, a: Math.atan2(by - ay, bx - ax) });
    }
  }
=======
>>>>>>> 6828bb8c7f4b60fa90cbb58b3d4169acc4437a15
  // ---------- Cerros: casas de colores ----------
  const parks = [
    ellipse(630, 790, 50, 34, 20), // Paseo Gervasoni / mirador
    ellipse(1000, 860, 34, 150, 20), // quebrada con vegetación
    ellipse(150, 1100, 60, 120, 18),
  ];
  for (const p of parks) poly('park', p, 2, { hillpark: true });
  const inPark = (x, y) => parks.some((p) => pointInPoly(x, y, p));
  // Iglesia Luterana (Cerro Concepción) y Palacio Baburizza (Cerro Alegre)
  rect('building', 690, 870, 716, 912, 3, { h: 20, style: 'church', name: 'IGLESIA LUTERANA' });
  rect('building', 340, 920, 384, 952, 3, { h: 10, style: 'palace', name: 'PALACIO BABURIZZA' });
  // Ascensor Concepción: carriles y estaciones
  line('funicular', [[792, 572], [792, 688]], 5, 4, { name: 'ASCENSOR CONCEPCIÓN' });
  rect('building', 784, 562, 800, 574, 3, { h: 6, style: 'liftStation' });
  rect('building', 784, 686, 800, 700, 3, { h: 6, style: 'liftStation', top: true });
  const taken = [[690, 870, 716, 912], [340, 920, 384, 952], [784, 560, 800, 700]];
  const clash = (x0, y0, x1, y1) => taken.some(([a, b, c, d]) => x1 > a - 1.5 && x0 < c + 1.5 && y1 > b - 1.5 && y0 < d + 1.5);
  for (let y = 566; y < HH - 30; y += 9 + G() * 3) {
    let x = 60 + G() * 8;
    while (x < WW - 40) {
      const w = 6.5 + G() * 7, d = 7 + G() * 4, jy = (G() - 0.5) * 2;
      const x0 = x, x1 = x + w, y0 = y + jy, y1 = y + jy + d;
      x += w + 0.6 + G() * 1.6;
      const yb = hillBase((x0 + x1) / 2);
      if (y0 < yb + 4) continue;
      if (B.rectNearRoad(x0, y0, x1, y1, 2.2)) continue;
      if (inPark((x0 + x1) / 2, (y0 + y1) / 2) || clash(x0, y0, x1, y1)) continue;
      if (G() < 0.1) { // jardincito entre casas: árbol, flores o palmera
        const v = D(), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        if (v < 0.45) deco('tree', cx, cy, { canopy: 2.6 + D() * 1.6, sp: ['jaca', 'platano', 'rose', 'bush'][Math.floor(D() * 4)], r: 6 });
        else if (v < 0.7) deco('palm', cx, cy, { canopy: 2.8 + D(), r: 5 });
        else deco('flowers', cx, cy, { w: Math.min(6, x1 - x0 - 1), h: Math.min(5, y1 - y0 - 1), seed: Math.floor(D() * 50), round: false });
        continue;
      }
      if (y > (x0 < 1150 ? 1250 : 950)) continue;
      rect('building', x0, y0, x1, y1, 3, { h: 5 + Math.floor(D() * 7), style: 'house', tone: Math.floor(D() * 16), roof: Math.floor(D() * 4), seed: Math.floor(D() * 1e6) });
    }
  }
  // Vegetación de quebradas y miradores (con colisión sólo lejos de la pista)
  for (const p of parks) {
    const [x0, y0, x1, y1] = [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
    for (let k = 0; k < (x1 - x0) * (y1 - y0) / 70; k++) {
      const x = x0 + D() * (x1 - x0), y = y0 + D() * (y1 - y0);
      if (!pointInPoly(x, y, p) || B.nearRoad(x, y, 3)) continue;
      const v = D();
      deco('tree', x, y, { canopy: 2.4 + D() * 2.2, sp: v < 0.35 ? 'euca' : v < 0.55 ? 'palm' : v < 0.7 ? 'jaca' : v < 0.85 ? 'bush' : 'platano', r: 7, v: Math.floor(D() * 4) });
    }
  }
  // Mirador Gervasoni: baranda, bancas, faroles, flores
  for (let t = 0; t < Math.PI * 2; t += 0.35) { const x = 630 + Math.cos(t) * 44, y = 790 + Math.sin(t) * 29; if (!B.nearRoad(x, y, 2)) deco('flowers', x, y, { w: 4, h: 4, seed: Math.floor(t * 10), round: true }); }
  for (let k = 0; k < 6; k++) deco('bench', 610 + k * 8, 784, { r: 3 });
  deco('telescope', 600, 776, { r: 2 });
  // Murales en muros de contención (dibujados sobre los bordes de terrazas cerca de calles)
  for (let k = 0; k < 70; k++) {
    const x = 160 + D() * 900, y = 580 + D() * 420;
    if (B.nearRoad(x, y, 1.5) || !B.nearRoad(x, y, 6)) continue;
    deco('mural', x, y, { seed: k, r: 5 });
  }
  // Ropa tendida, gatos y maceteros: se pintan en los techos (arte), sin entidades.

  // ---------- Caleta: botes en la arena ----------
  for (let k = 0; k < 9; k++) deco('rowboat', 1780 + k * 26 + D() * 8, 382 + D() * 10, { c: k % 6, a: (D() - 0.5) * 0.6, r: 5 });

  // ---------- Letreros de calles ----------
  for (const [x, name] of NS) label(name, x, (YE + YB) / 2, Math.PI / 2);
  for (let x = 100; x < WW; x += 300) label('ERRÁZURIZ', x, YE, 0);
  for (let x = 160; x < WW; x += 320) label('BLANCO', x, YB, 0);
  for (let x = 1200; x < WW; x += 320) label('PEDRO MONTT', x, YM, 0);

  B.F.sort((a, b) => a.layer - b.layer);

  // ---------- Vida: tránsito y peatones (los mueve la simulación) ----------
  const life = {
    traffic: [
      { pts: [[WW, YE - 4], [0, YE - 4]], n: 9, speed: 11, width: 3.6, name: 'ERRÁZURIZ PONIENTE', bus: 0.25 },
      { pts: [[0, YE + 4], [WW, YE + 4]], n: 4, speed: 12, width: 3.6, name: 'ERRÁZURIZ ORIENTE', bus: 0.25 },
      { pts: [[0, YB + 3.5], [WW, YB + 3.5]], n: 6, speed: 10, width: 3.4, name: 'BLANCO', bus: 0.3 },
      { pts: [[WW, YM - 4], [1060, YM - 4]], n: 6, speed: 12, width: 3.6, bus: 0.3 },
      { pts: [[1060, YM + 4], [WW, YM + 4]], n: 6, speed: 12, width: 3.6, bus: 0.3 },
      { pts: [[560, 212 + 3.5], [130, 212 + 3.5]], n: 2, speed: 7, width: 4, name: 'CAMIONES', bus: 1, busVariant: 2 },
      { pts: VP.cerros.slice(2, 8).map(([x, y]) => [x, y]), n: 2, speed: 7, width: 3.4, name: 'MICRO CERRO', bus: 0.5, busVariant: 1 },
    ],
    walkers: [
      { pts: [[705, 446], [705, 402]], n: 5, name: 'CRUCE MUELLE' },
      { pts: [[648, 505], [648, 432]], n: 3 },
      { pts: [[762, 432], [762, 505]], n: 3 },
      { pts: [[652, 500], [758, 500]], n: 4 },
      { pts: [[706, 404], [706, 310]], n: 6, name: 'MUELLE PRAT' },
      { pts: [[20, YE + 10], [630, YE + 10]], n: 8 },
      { pts: [[780, YE + 10], [2180, YE + 10]], n: 16 },
      { pts: [[0, YB - 9], [2200, YB - 9]], n: 16 },
      { pts: [[0, YB + 9], [2200, YB + 9]], n: 14 },
      { pts: [[990, YB - 8], [990, YB + 9]], n: 2, name: 'CRUCE BLANCO' },
      { pts: [[1046, YE + 9], [1046, YB - 9]], n: 2 },
      { pts: VP.escalera, n: 3, name: 'ESCALERA' },
      { pts: VP.paseo, n: 5, name: 'PASEO' },
      { pts: [[586, 770], [672, 770], [672, 812], [590, 812]], n: 6, name: 'MIRADOR' },
      { pts: [[1790, 392], [2180, 386]], n: 6, name: 'CALETA' },
      { pts: VP.cerros.slice(2, 14), n: 10, side: 7.5, name: 'VEREDAS CERRO' },
    ],
  };

  // ---------- Vida decorativa (sin choque) ----------
  const ambient = {
    water: [[0, 0, WW, 184], [640, 184, 696, coast - 2], [716, 184, WW, coast - 2], [0, 184, 98, coast - 2]],
    shore: [[0, coast - 1, 100, coast - 1], [640, coast - 1, 696, coast - 1], [716, coast - 1, 1700, coast - 1]],
    gulls: [{ x0: 0, y0: 100, x1: WW, y1: 460, n: 26 }, { x0: 500, y0: 600, x1: 1000, y1: 950, n: 6 }],
    boats: [
      ...[[680, 330, 0], [730, 345, 1], [676, 372, 2], [742, 312, 3], [660, 300, 4], [760, 380, 5]].map(([x, y, v]) => ({ x, y, a: -1.2 + v * 0.4, v, kind: 'lancha' })),
      ...[[1900, 320, 0], [1960, 300, 1], [2040, 340, 2], [1860, 350, 3], [1100, 300, 4], [1300, 220, 5]].map(([x, y, v]) => ({ x, y, a: 0.3 * v, v, kind: 'fishing' })),
      { x: 1500, y: 150, a: 0.1, v: 0, kind: 'sail' }, { x: 900, y: 120, a: -0.2, v: 1, kind: 'sail' },
    ],
    lions: [[1600, 330], [1610, 334], [2100, 300]],
    flags: [{ x: 705, y: 534, c: 'cl' }, { x: 470, y: 150, c: 'cl' }, { x: 703, y: 309, c: 'cl' }, { x: 832, y: 396, c: 'cl' }],
    trains: [{ pts: [[-120, 404], [WW + 120, 404]], period: 48, cars: 2, len: 22 }],
    lifts: [{ a: [792, 578], b: [792, 682], period: 26 }],
  };

  const world = { w: WW, h: HH, features: B.F, roads: B.roads, life, ambient, elev, hillBase, Renderer: ValpoRenderer };
  world.overview = (scale, x0, y0, w, h) => valpoOverview(world, scale, x0, y0, w, h);
  return world;
}
