// Tokio (Japón), 1 unidad = 1 metro. Tres barrios comprimidos en un mapa jugable:
// al poniente Shibuya (el cruce gigante, torres con letreros, la vía elevada y callejones con faroles);
// al nororiente Asakusa (templo con su puerta del farol rojo, la calle de tiendas, la pagoda y el río
// Sumida con cerezos en flor); al sur la bahía con Odaiba (isla artificial, playa, rueda gigante)
// unida por un puente colgante blanco. Las distancias están comprimidas para que los circuitos sean jugables.
import { rng } from '../util.js';
import { makeBuilder, ellipse, pointInPoly } from './feat.js';
import { TokioRenderer, tokioOverview } from './tokioart.js';

export const TOKIO = { w: 2400, h: 1700, coast: 1090 };
const COAST = TOKIO.coast;
// Río Sumida: de norte a sur hasta la bahía (eje y ancho).
const SUMIDA = [[1930, 0], [1940, 200], [1952, 420], [1948, 650], [1938, 860], [1946, 1100]];
const RIO_W = 70;
// Odaiba: isla artificial en la bahía.
const ODAIBA = [[1170, 1296], [1500, 1286], [1960, 1290], [2010, 1380], [1990, 1600], [1600, 1630], [1210, 1622], [1150, 1470]];

// ---------- Trazados ----------
export const TK = {
  shibuya: [[220, 520], [500, 520], [780, 520], [780, 760], [640, 760], [640, 940], [360, 940], [360, 760], [220, 760]],
  yokocho: [[640, 800], [590, 800], [550, 826], [450, 826], [410, 800], [360, 800]],
  asakusa: [[1450, 650], [1880, 650], [2060, 650], [2060, 200], [1880, 200], [1450, 200]],
  nakamise: [[1620, 200], [1620, 650]],
  odaiba: [
    [1040, 1060], [1700, 1060], [1700, 1340], [1700, 1560], [1260, 1560], [1260, 1340], [960, 1110], [900, 1080], [880, 1030],
    [910, 990], [960, 990], [1000, 1020],
  ],
  parque: [[1700, 1400], [1500, 1450], [1260, 1500]],
  river: SUMIDA,
  odaibaPoly: ODAIBA,
};

// Agua: bahía al sur de la costa (salvo Odaiba) y el río.
function distSeg(x, y, ax, ay, bx, by) {
  const L2 = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}
function riverDist(x, y) { let d = 1e9; for (let i = 0; i < SUMIDA.length - 1; i++) d = Math.min(d, distSeg(x, y, ...SUMIDA[i], ...SUMIDA[i + 1])); return d; }
function islandDist(x, y) { let d = 1e9; for (let i = 0; i < ODAIBA.length; i++) d = Math.min(d, distSeg(x, y, ...ODAIBA[i], ...ODAIBA[(i + 1) % ODAIBA.length])); return d; }
export function seaDepth(x, y) {
  if (y > COAST + 2 && x > 600 && !pointInPoly(x, y, ODAIBA)) return Math.min(y - COAST, islandDist(x, y), x - 600) * 0.9 + 1;
  const r = riverDist(x, y);
  if (r < RIO_W / 2 && y <= COAST + 4) return (RIO_W / 2 - r) * 0.4 + 1;
  return -1;
}

export function buildTokio() {
  const B = makeBuilder();
  const { rect, poly, line, circle, deco, label } = B;
  const G = rng(8803); // geometría con colisión (no agregar llamadas sin actualizar GRID_HASH)
  const D = rng(2621); // sólo decoración
  const { w: WW, h: HH } = TOKIO;

  // ---------- Suelo, bahía, Odaiba y río ----------
  rect('ground', 0, 0, WW, HH, 0, { city: true });
  poly('water', [[600, COAST], [WW, COAST], [WW, HH], [600, HH]], 1, { sea: true, name: 'BAHÍA DE TOKIO' });
  poly('ground', ODAIBA, 2, { island: true });
  poly('sand', [[1190, 1302], [1440, 1292], [1440, 1316], [1196, 1326]], 3, { beach: true, name: 'PLAYA' });
  line('water', SUMIDA, RIO_W, 2, { river: true, name: 'RÍO SUMIDA' });
  // muelles de la costa (malecón de piedra) y parques junto al río
  rect('pave', 600, COAST - 8, WW, COAST, 3, { quay: true });
  for (let x = 712; x < WW; x += 11) if (!B.nearRoad(x, COAST - 4, 1) || x > 2290) deco('tree', x, COAST - 4 + (D() - 0.5), { canopy: 2.6 + D() * 0.6, sp: D() < 0.6 ? 'sakura' : 'platano', r: 4, promenade: true });
  for (const [a, b] of [[60, 640], [700, 1060]]) { rect('park', 1872 - 64, a, 1906, b, 3, { sumidaPark: true }); rect('park', 1976, a, 2050, b, 3, { sumidaPark: true }); }

  // ---------- Calles ----------
  // Shibuya
  const SNS = [[220, 12], [360, 12], [500, 18], [640, 12], [780, 16], [920, 12]];
  const SEW = [[320, 12], [520, 18], [760, 14], [940, 12]];
  for (const [x, w] of SNS) line('road', [[x, 160], [x, 1000]], w, 5, { name: x === 500 ? 'MEIJI-DORI' : null, avenue: w >= 16 });
  for (const [y, w] of SEW) line('road', [[120, y], [1000, y]], w, 5, { name: y === 520 ? 'DOGENZAKA' : null, avenue: w >= 16 });
  rect('pave', 470, 490, 530, 550, 6, { scramble: true, name: 'CRUCE DE SHIBUYA' });
  line('pave', TK.yokocho, 8, 5, { alley: true, name: 'YOKOCHO' });
  // Asakusa
  const ANS = [[1450, 14], [1620, 0], [1760, 12], [1880, 16]];
  const AEW = [[200, 14], [420, 12], [650, 18], [860, 12]];
  for (const [x, w] of ANS) if (w) line('road', [[x, 120], [x, 960]], w, 5, { avenue: w >= 16, name: x === 1880 ? 'SUMIDA' : null });
  for (const [y, w] of AEW) {
    if (y === 420) { line('road', [[1260, y], [1450, y]], w, 5, {}); line('road', [[1760, y], [1880, y]], w, 5, {}); continue; } // no cruza el templo
    line('road', [[1260, y], [1880, y]], w, 5, { avenue: w >= 16, name: y === 650 ? 'KAMINARIMON-DORI' : null });
  }
  line('pave', TK.nakamise, 9, 5, { nakamise: true, name: 'NAKAMISE' });
  line('bridge', [[1880, 650], [2060, 650]], 16, 6, { red: true, name: 'PUENTE AZUMA' });
  line('bridge', [[1880, 200], [2060, 200]], 14, 6, { name: 'PUENTE' });
  line('road', [[2060, 120], [2060, 960]], 14, 5, { name: 'ORILLA ORIENTE' });
  // Conexiones entre barrios
  line('road', [[1000, 520], [1260, 420], [1450, 420]], 14, 5, {});
  line('road', [[780, 1000], [780, 1060], [1040, 1060]], 14, 5, {});
  line('road', [[1450, 860], [1450, 1060]], 14, 5, {});
  // Costanera de la bahía y Odaiba
  line('road', [[700, 1060], [1040, 1060], [1700, 1060], [2300, 1060]], 18, 5, { avenue: true, name: 'KAIGAN-DORI' });
  line('road', [[880, 1030], [910, 990], [960, 990], [1000, 1020], [1040, 1060]], 16, 5, { loop: true });
  line('bridge', [[1700, 1070], [1700, 1300]], 16, 6, { name: 'PUENTE HARUMI' });
  line('bridge', [[1260, 1330], [960, 1110], [900, 1080], [880, 1030]], 16, 6, { rainbow: true, name: 'PUENTE COLGANTE' });
  line('road', [[1700, 1300], [1700, 1560], [1260, 1560], [1260, 1330]], 16, 5, { name: 'ODAIBA' });
  line('road', [[1260, 1340], [1960, 1340]], 12, 5, {});
  line('pave', TK.parque, 9, 5, { park: true, name: 'PARQUE' });

  // ---------- Shibuya: torres con letreros ----------
  const inLane = (x0, y0, x1, y1) => B.rectNearRoad(x0, y0, x1, y1, 1.2);
  const xs = SNS.map((s) => s[0]), ys = [160, ...SEW.map((s) => s[0]), 1000];
  const shibuyaBlocks = [];
  for (let i = -1; i < xs.length; i++) for (let j = 0; j < ys.length - 1; j++) {
    const xa = i < 0 ? 120 : xs[i] + SNS[i][1] / 2 + 3, xb = i + 1 >= xs.length ? 1000 : xs[i + 1] - SNS[i + 1][1] / 2 - 3;
    const ya = ys[j] + (j === 0 ? 0 : SEW[j - 1][1] / 2) + 3, yb = ys[j + 1] - (j + 1 < ys.length - 1 ? SEW[j][1] / 2 : 0) - 3;
    if (xb - xa < 14 || yb - ya < 14) continue;
    shibuyaBlocks.push([xa, ya, xb, yb]);
  }
  const VIA = 572; // vía elevada (Yamanote), entre Meiji-dori y la calle 640
  for (const [xa, ya, xb, yb] of shibuyaBlocks) {
    rect('sidewalk', xa - 3, ya - 3, xb + 3, yb + 3, 3, { city: true });
    // lotes: torres altas hacia las avenidas, más bajas adentro
    const n = Math.max(1, Math.round((xb - xa) / (16 + G() * 10)));
    const gx = (xb - xa) / n;
    const rows = Math.max(1, Math.round((yb - ya) / 30));
    for (let a = 0; a < n; a++) for (let r = 0; r < rows; r++) {
      const x0 = xa + a * gx + 0.8, x1 = xa + (a + 1) * gx - 0.8, y0 = ya + ((yb - ya) * r) / rows + 0.8, y1 = ya + ((yb - ya) * (r + 1)) / rows - 0.8;
      if (x0 < VIA + 7 && x1 > VIA - 7) continue; // bajo la vía
      if (inLane(x0, y0, x1, y1)) continue;
      if (x1 > 504 && x0 < 568 && y1 > 456 && y0 < 490) continue; // plaza de la estación
      const v = G();
      if (v < 0.07) { rect('plaza', x0, y0, x1, y1, 4, { pocket: true }); deco('tree', (x0 + x1) / 2, (y0 + y1) / 2, { canopy: 3.4, sp: 'sakura', r: 6 }); continue; }
      const tall = Math.abs((x0 + x1) / 2 - 500) < 140 && Math.abs((y0 + y1) / 2 - 520) < 140;
      if (!tall && v > 0.72) { rect('building', x0, y0, x1, y1, 3, { h: 8 + Math.floor(D() * 6), style: 'shopTall', tone: Math.floor(D() * 10), roof: Math.floor(D() * 5), seed: Math.floor(D() * 1e6) }); continue; }
      rect('building', x0, y0, x1, y1, 3, { h: (tall ? 40 : 14) + Math.floor(D() * (tall ? 40 : 20)), style: 'tower', tone: Math.floor(D() * 12), sign: Math.floor(D() * 8), seed: Math.floor(D() * 1e6) });
    }
  }
  // Vía elevada con pilares (los pilares chocan; el tablero es arte encima de las calles)
  deco('viaduct', VIA, 520, { pts: [[VIA, 0], [VIA, 1040]], w: 10, bb: [VIA - 8, 0, VIA + 8, 1040] });
  for (let y = 10; y < 1040; y += 22) if (!B.nearRoad(VIA - 3, y, 1.5) && !B.nearRoad(VIA + 3, y, 1.5)) { circle('tower', VIA - 3.5, y, 0.9, 6, { pillar: true }); circle('tower', VIA + 3.5, y, 0.9, 6, { pillar: true }); }
  // Callejón (yokocho): barcitos de madera pegados uno al otro a ambos lados, faroles rojos y puestos.
  const blds = B.F.filter((f) => f.type === 'building' || f.type === 'plaza');
  const hits = (x0, y0, x1, y1) => blds.some((f) => f.x1 > x0 && f.x0 < x1 && f.y1 > y0 && f.y0 < y1);
  for (let i = 0; i < TK.yokocho.length - 1; i++) {
    const [ax, ay] = TK.yokocho[i], [bx, by] = TK.yokocho[i + 1], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux;
    const straight = Math.abs(ux) < 0.01 || Math.abs(uy) < 0.01;
    for (let t = 3; t < L - 3; t += 6.5) for (const sd of [-1, 1]) {
      const cx = ax + ux * t + nx * sd * 9.4, cy = ay + uy * t + ny * sd * 9.4;
      const hx = Math.abs(ux) * 3 + Math.abs(nx) * 3.4, hy = Math.abs(uy) * 3 + Math.abs(ny) * 3.4;
      if (straight && !hits(cx - hx, cy - hy, cx + hx, cy + hy) && !B.rectNearRoad(cx - hx, cy - hy, cx + hx, cy + hy, 0.6)) {
        const f = rect('building', cx - hx, cy - hy, cx + hx, cy + hy, 4, { h: 5 + Math.floor(D() * 3), style: G() < 0.5 ? 'shopTall' : 'shop', tone: Math.floor(D() * 10), roof: Math.floor(D() * 5), seed: Math.floor(D() * 1e6) });
        blds.push(f);
      } else if (!B.nearRoad(cx, cy, 0.3) && !hits(cx - 2, cy - 2, cx + 2, cy + 2)) deco('izakaya', cx, cy, { c: Math.floor(D() * 4), r: 3 });
      // faroles colgados sobre el callejón (adorno en altura, se ven encima de la pista)
      const lx = ax + ux * (t + 3.2) + nx * sd * 3.3, ly = ay + uy * (t + 3.2) + ny * sd * 3.3;
      if (SNS.every(([rx, rw]) => Math.abs(lx - rx) > rw / 2 + 1.5)) deco('lantern', lx, ly, { c: Math.floor(D() * 4), r: 3 });
    }
  }
  // Mobiliario: máquinas expendedoras, bicicletas, árboles en las veredas de las avenidas
  for (const [xa, ya, xb, yb] of shibuyaBlocks) {
    for (let x = xa + 4; x < xb - 4; x += 7 + D() * 8) {
      const k = D();
      const y = D() < 0.5 ? ya - 1.6 : yb + 1.6;
      if (B.nearRoad(x, y, 0.3)) continue;
      if (k < 0.3) deco('vending', x, y, { c: Math.floor(D() * 4), r: 2 });
      else if (k < 0.5) deco('bikes', x, y, { r: 3 });
      else if (k < 0.75) deco('tree', x, y, { canopy: 2.4 + D() * 0.6, sp: D() < 0.4 ? 'sakura' : 'platano', r: 4 });
    }
  }
  // Plaza de la estación junto al cruce
  rect('plaza', 506, 458, 566, 488, 4, { station: true, name: 'ESTACIÓN' });
  deco('tree', 520, 472, { canopy: 4.2, sp: 'sakura', r: 6 });

  // ---------- Asakusa ----------
  // Templo: puerta del farol (Kaminarimon), calle de tiendas, segunda puerta, salón y pagoda.
  rect('plaza', 1470, 220, 1745, 630, 3, { temple: true });
  rect('building', 1600, 612, 1612, 630, 4, { h: 8, style: 'gatePost' }); rect('building', 1628, 612, 1640, 630, 4, { h: 8, style: 'gatePost' });
  deco('gate', 1620, 621, { w: 40, h: 18, r: 22, name: 'KAMINARIMON' });
  rect('building', 1600, 396, 1612, 412, 4, { h: 8, style: 'gatePost' }); rect('building', 1628, 396, 1640, 412, 4, { h: 8, style: 'gatePost' });
  deco('gate', 1620, 404, { w: 44, h: 16, r: 24, name: 'HOZOMON', two: true });
  rect('building', 1490, 250, 1600, 340, 4, { h: 18, style: 'hall', name: 'TEMPLO' });
  rect('building', 1664, 276, 1704, 316, 4, { h: 30, style: 'pagoda', name: 'PAGODA' });
  for (let y = 420; y < 600; y += 6) for (const x of [1609.5, 1630.5]) if (G() < 0.94) rect('building', x - 4, y, x + 4, y + 5, 4, { h: 3, style: 'stall', tone: Math.floor(D() * 6) });
  deco('incense', 1560, 368, { r: 4 });
  // Jardines del templo a ambos lados: laguna con puente rojo, cerezos, pinos, linternas de piedra,
  // santuarios pequeños, bancas y senderos de grava.
  rect('park', 1476, 352, 1596, 606, 4, { templeGarden: true });
  rect('park', 1646, 352, 1740, 606, 4, { templeGarden: true });
  // Muro del recinto con techito de tejas (aberturas en las dos entradas de la calle de tiendas)
  for (const [x0, y0, x1, y1] of [[1470, 220, 1612, 224], [1628, 220, 1745, 224], [1470, 224, 1474, 630], [1741, 224, 1745, 630], [1474, 626, 1598, 630], [1642, 626, 1741, 630]]) rect('building', x0, y0, x1, y1, 4, { h: 3, style: 'wall' });
  for (let x = 1484; x < 1738; x += 9) if (x < 1592 || x > 1648) deco('tree', x, 621, { canopy: 3 + D() * 0.8, sp: D() < 0.8 ? 'sakura' : 'pine', r: 5, v: Math.floor(D() * 4) });
  // vereda de Kaminarimon-dori: árboles, máquinas y bicicletas
  for (let x = 1262; x < 1876; x += 8) {
    if (Math.abs(x - 1450) < 10 || Math.abs(x - 1620) < 26 || Math.abs(x - 1760) < 9) continue;
    const k = D();
    if (k < 0.55) deco('tree', x, 636, { canopy: 2.2 + D() * 0.4, sp: D() < 0.7 ? 'sakura' : 'platano', r: 3 });
    else if (k < 0.75) deco('vending', x, 637, { c: Math.floor(D() * 4), r: 2 });
    else if (k < 0.9) deco('bikes', x, 637, { r: 3 });
  }
  // Patio de grava: sendero de piedra al salón, campanario, santuarios, cerezos y linternas a lo largo del muro
  rect('plaza', 1530, 340, 1600, 352, 4, { stonePath: true });
  rect('plaza', 1600, 345, 1640, 395, 4, { stonePath: true });
  rect('building', 1490, 232, 1506, 246, 5, { h: 5, style: 'shrine' });
  rect('building', 1652, 236, 1672, 256, 5, { h: 7, style: 'bell' });
  rect('building', 1712, 236, 1734, 256, 5, { h: 5, style: 'shrine' });
  rect('building', 1712, 300, 1734, 322, 5, { h: 5, style: 'shrine' });
  for (let x = 1482; x < 1736; x += 9) {
    if (x > 1596 && x < 1646) continue;
    deco('tree', x, 613 + (D() - 0.5) * 2, { canopy: 3 + D(), sp: 'sakura', r: 5, v: Math.floor(D() * 4) });
  }
  for (let y = 232; y < 600; y += 10) { if (y > 250 && y < 345) continue; deco('tree', 1479, y, { canopy: 2.6 + D() * 0.6, sp: D() < 0.7 ? 'sakura' : 'pine', r: 4 }); deco('tree', 1737, y, { canopy: 2.6 + D() * 0.6, sp: D() < 0.7 ? 'sakura' : 'pine', r: 4 }); }
  for (let x = 1518; x < 1600; x += 10) deco('tree', x, 232, { canopy: 2.8 + D() * 0.6, sp: 'sakura', r: 4 });
  for (let k = 0; k < 40; k++) {
    const x = 1648 + D() * 88, y = 262 + D() * 86;
    if ((x > 1658 && x < 1710 && y > 270 && y < 322) || (x > 1706 && y > 294 && y < 328) || (x > 1646 && x < 1678 && y < 262)) continue;
    deco('tree', x, y, { canopy: 2.4 + D() * 1.2, sp: D() < 0.6 ? 'sakura' : 'pine', r: 4 });
  }
  for (let y = 270; y < 340; y += 12) { deco('stoneLantern', 1604, y, { r: 2 }); deco('stoneLantern', 1636, y, { r: 2 }); }
  for (const [x, y] of [[1690, 280], [1660, 330], [1700, 345], [1625, 240], [1560, 345]]) deco('stoneLantern', x, y, { r: 2 });
  poly('water', ellipse(1530, 470, 30, 22, 20), 5, { river: true, pond: true });
  poly('water', ellipse(1700, 500, 22, 30, 20), 5, { river: true, pond: true });
  rect('building', 1490, 560, 1520, 586, 5, { h: 6, style: 'shrine' });
  rect('building', 1708, 360, 1732, 384, 5, { h: 6, style: 'shrine' });
  rect('building', 1652, 560, 1676, 590, 5, { h: 5, style: 'shrine' });
  for (let k = 0; k < 170; k++) {
    const left = k < 100, x = left ? 1482 + D() * 110 : 1650 + D() * 84, y = 356 + D() * 240;
    if (Math.hypot((x - 1530) / 36, (y - 470) / 28) < 1 || Math.hypot((x - 1700) / 28, (y - 500) / 36) < 1) continue;
    if ((x > 1486 && x < 1524 && y > 556 && y < 590) || (x > 1704 && x < 1736 && y > 356 && y < 388) || (x > 1648 && x < 1680 && y > 556 && y < 594)) continue;
    deco('tree', x, y, { canopy: 2.6 + D() * 1.8, sp: D() < 0.55 ? 'sakura' : 'pine', r: 6, v: Math.floor(D() * 4) });
  }
  for (const [x, y] of [[1500, 250], [1500, 330], [1720, 240], [1730, 330], [1640, 260], [1650, 340]]) deco('tree', x, y, { canopy: 3.8 + D() * 0.8, sp: D() < 0.6 ? 'sakura' : 'pine', r: 6 });
  for (let k = 0; k < 12; k++) { deco('stoneLantern', 1600, 420 + k * 15, { r: 2 }); deco('stoneLantern', 1640, 420 + k * 15, { r: 2 }); }
  for (let k = 0; k < 6; k++) deco('stoneLantern', 1520 + k * 14, 350, { r: 2 });
  for (const [x, y] of [[1560, 520], [1520, 440], [1680, 450], [1720, 560], [1560, 600], [1690, 610]]) deco('bench', x, y, { r: 2 });
  for (const [x, y, w, h] of [[1490, 380, 16, 6], [1570, 420, 12, 8], [1560, 540, 18, 6], [1660, 420, 10, 10], [1712, 440, 12, 6], [1700, 580, 14, 6]]) deco('flowers', x, y, { w, h, seed: Math.floor(D() * 1000), r: Math.max(w, h) / 2 + 1 });
  deco('redBridge', 1530, 470, { w: 14, r: 10 });
  deco('redBridge', 1700, 500, { w: 12, r: 10, vert: true });
  // Casas bajas de madera con techo de tejas y tiendas
  const axs = [1260, 1450, 1620, 1760, 1880], ays = [120, 200, 420, 650, 860, 960];
  const hwX = (x) => (x === 1620 ? 4.5 : x === 1260 ? 0 : (ANS.find((a) => a[0] === x) || [0, 14])[1] / 2);
  const hwY = (y) => (y === 120 || y === 960 ? 0 : (AEW.find((a) => a[0] === y) || [0, 14])[1] / 2);
  for (let i = 0; i < axs.length - 1; i++) for (let j = 0; j < ays.length - 1; j++) {
    const xa = axs[i] + hwX(axs[i]) + 3, xb = axs[i + 1] - hwX(axs[i + 1]) - 3, ya = ays[j] + hwY(ays[j]) + 3, yb = ays[j + 1] - hwY(ays[j + 1]) - 3;
    if (xb - xa < 14 || yb - ya < 14) continue;
    if (xb > 1470 && xa < 1745 && yb > 220 && ya < 630) continue; // templo
    if (xa > 1765) { // parque junto al río: cerezos, pinos, macizos de flores y bancas
      rect('park', xa - 2, ya - 2, xb + 2, yb + 2, 3, { sumidaPark: true });
      const nT = Math.floor(((xb - xa) * (yb - ya)) / 70);
      for (let k = 0; k < nT; k++) { const x = xa + 2 + D() * (xb - xa - 4), y = ya + 2 + D() * (yb - ya - 4); if (x > 1812 && x < 1868) continue; deco('tree', x, y, { canopy: 2.4 + D() * 1.6, sp: D() < 0.6 ? 'sakura' : D() < 0.5 ? 'pine' : 'platano', r: 5, v: Math.floor(D() * 4) }); }
      for (let k = 0; k < 3; k++) deco('flowers', xa + 8 + D() * (xb - xa - 16), ya + 8 + D() * (yb - ya - 16), { w: 8 + D() * 8, h: 5 + D() * 4, seed: Math.floor(D() * 1000), r: 9 });
      continue;
    }
    rect('sidewalk', xa - 2, ya - 2, xb + 2, yb + 2, 3, { city: true });
    const n = Math.max(1, Math.round((xb - xa) / (11 + G() * 4)));
    const gx = (xb - xa) / n, rows = Math.max(1, Math.round((yb - ya) / 16));
    for (let a = 0; a < n; a++) for (let r = 0; r < rows; r++) {
      const x0 = xa + a * gx + 0.6, x1 = xa + (a + 1) * gx - 0.6, y0 = ya + ((yb - ya) * r) / rows + 0.6, y1 = ya + ((yb - ya) * (r + 1)) / rows - 0.6;
      if (inLane(x0, y0, x1, y1)) continue;
      const v = G();
      if (v < 0.08) { rect('plaza', x0, y0, x1, y1, 4, { garden: true }); deco('tree', (x0 + x1) / 2, (y0 + y1) / 2, { canopy: 3, sp: D() < 0.5 ? 'sakura' : 'pine', r: 5 }); continue; }
      rect('building', x0, y0, x1, y1, 3, { h: 6 + Math.floor(D() * 6), style: v < 0.25 ? 'shopTall' : 'shop', tone: Math.floor(D() * 10), roof: Math.floor(D() * 5), seed: Math.floor(D() * 1e6) });
    }
  }
  // Cerezos en flor a lo largo del Sumida (ambas orillas) y faroles
  for (let y = 70; y < 1050; y += 9) for (const x of [1818, 1840, 1862, 1988, 2010, 2034]) {
    if (B.nearRoad(x, y, 2)) continue;
    if (D() < 0.82) deco('tree', x + (D() - 0.5) * 4, y + (D() - 0.5) * 3, { canopy: 3.4 + D() * 1.4, sp: 'sakura', r: 6, v: Math.floor(D() * 4) });
  }
  // Orilla oriente: casas y una torre de observación
  for (let y = 120; y < 1040; y += 26) for (let x = 2070; x < 2360; x += 28) if (!B.rectNearRoad(x, y, x + 22, y + 20, 1.5)) rect('building', x, y, x + 22, y + 20, 3, { h: 8 + Math.floor(D() * 30), style: D() < 0.5 ? 'shop' : 'tower', tone: Math.floor(D() * 12), roof: Math.floor(D() * 5), sign: Math.floor(D() * 8), seed: Math.floor(D() * 1e6) });

  // ---------- Costanera y Odaiba ----------
  // bodegas y edificios del puerto al norte de la costanera
  rect('building', 1462, 962, 1556, 1044, 3, { h: 30, style: 'expo', name: 'EXPO' });
  for (let x = 1060; x < 2300; x += 46) if (!B.rectNearRoad(x, 960, x + 38, 1044, 1.5) && (x + 38 < 1456 || x > 1562)) {
    const tw = D() < 0.45;
    rect('building', x, 960, x + 38, 1044, 3, { h: (tw ? 30 : 14) + Math.floor(D() * 30), style: tw ? 'tower' : 'modern', tone: Math.floor(D() * 12), sign: Math.floor(D() * 8), seed: Math.floor(D() * 1e6) });
    if (!B.rectNearRoad(x + 38, 960, x + 46, 1044, 1.5)) for (let y = 966; y < 1040; y += 9) deco('tree', x + 42, y + D() * 2, { canopy: 2.4 + D() * 0.6, sp: D() < 0.5 ? 'sakura' : 'platano', r: 4 });
  }
  // Odaiba: rueda gigante, centro comercial, edificio de exposiciones, parque y playa
  deco('wheel', 1772, 1462, { R: 30, r: 34 });
  rect('building', 1740, 1370, 1940, 1420, 3, { h: 24, style: 'tower', tone: 1, sign: 3, seed: 77, name: 'CENTRO COMERCIAL' });
  rect('building', 1300, 1580, 1480, 1612, 3, { h: 18, style: 'modern', tone: 4 });
  rect('building', 1520, 1580, 1680, 1612, 3, { h: 22, style: 'modern', tone: 1 });
  rect('park', 1280, 1360, 1680, 1540, 4, { seaside: true });
  for (let k = 0; k < 120; k++) { const x = 1290 + D() * 380, y = 1368 + D() * 165; if (!B.nearRoad(x, y, 2.5)) deco('tree', x, y, { canopy: 2.8 + D() * 1.6, sp: D() < 0.45 ? 'sakura' : D() < 0.6 ? 'pine' : 'platano', r: 6 }); }
  for (let x = 1200; x < 1430; x += 9) { const y = 1306 + D() * 10; deco('umbrella', x, y, { c: Math.floor(D() * 6), r: 3 }); }
  // plaza y árboles alrededor de la rueda, el centro comercial y la expo
  rect('plaza', 1732, 1428, 1812, 1500, 4, { pocket: true });
  for (let k = 0; k < 320; k++) {
    const x = 1715 + D() * 280, y = 1300 + D() * 320;
    if (!pointInPoly(x, y, ODAIBA) || B.nearRoad(x, y, 3)) continue;
    if ((x > 1735 && x < 1945 && y > 1365 && y < 1425) || (x > 1728 && x < 1816 && y > 1424 && y < 1504)) continue;
    if (y > 1576 && x < 1690) continue;
    deco('tree', x, y, { canopy: 2.6 + D() * 1.6, sp: D() < 0.4 ? 'sakura' : D() < 0.6 ? 'palm' : 'platano', r: 6 });
  }
  for (const [x, y, w, h] of [[1820, 1500, 16, 6], [1860, 1440, 10, 8], [1960, 1460, 12, 10], [1900, 1560, 18, 8], [1760, 1600, 14, 6]]) deco('flowers', x, y, { w, h, seed: Math.floor(D() * 1000), r: Math.max(w, h) / 2 + 1 });
  // parque costero alrededor del rulo de la costanera
  rect('park', 790, 1010, 1040, 1052, 3, { pocketPark: true });
  for (let k = 0; k < 140; k++) {
    const x = 794 + D() * 242, y = 1012 + D() * 38;
    if (B.nearRoad(x, y, 2.5) || (x > 908 && x < 994 && y > 1002)) continue;
    deco('tree', x, y, { canopy: 2.4 + D() * 1.4, sp: D() < 0.6 ? 'sakura' : D() < 0.5 ? 'pine' : 'platano', r: 5, v: Math.floor(D() * 4) });
  }
  // dentro del rulo de la costanera: plaza con jardín
  rect('plaza', 912, 1006, 990, 1048, 4, { pocket: true });
  rect('park', 924, 1016, 966, 1042, 5, { pocketPark: true });
  for (let k = 0; k < 9; k++) deco('tree', 930 + (k % 3) * 14 + D() * 3, 1021 + Math.floor(k / 3) * 9 + D() * 2, { canopy: 2.6 + D(), sp: 'sakura', r: 5 });
  // barcos de turismo atracados y muelle
  rect('pave', 1440, 1268, 1452, 1296, 4, { pier: true });

  // ---------- Relleno: barrios de casas bajas, parques y huertos en todo terreno libre ----------
  // Rejilla de ocupación de 10 m con lo ya construido; donde quede un cuadro libre, lejos de las calles,
  // va un grupo de casas de madera o un parquecito con cerezos.
  const OC = 10, ocW = Math.ceil(WW / OC), ocH = Math.ceil(HH / OC), occ = new Uint8Array(ocW * ocH);
  for (const f of B.F) {
    if (f.type === 'ground' || f.type === 'label' || f.kind === 'line' || (f.type === 'deco' && f.d === 'tree')) continue;
    if (f.type === 'water' && f.sea) continue;
    const [a, b, c, d] = f.bb;
    for (let j = Math.max(0, Math.floor(b / OC)); j <= Math.min(ocH - 1, Math.floor(d / OC)); j++) for (let i = Math.max(0, Math.floor(a / OC)); i <= Math.min(ocW - 1, Math.floor(c / OC)); i++) occ[j * ocW + i] = 1;
  }
  const freeCell = (x0, y0, x1, y1) => {
    for (let j = Math.floor(y0 / OC); j <= Math.floor((y1 - 0.01) / OC); j++) for (let i = Math.floor(x0 / OC); i <= Math.floor((x1 - 0.01) / OC); i++) if (occ[j * ocW + i]) return false;
    return true;
  };
  const dry = (x, y) => seaDepth(x, y) < 0 && (y < COAST - 10 || x < 590);
  // gran parque al suroeste con laguna
  rect('park', 20, 1120, 580, 1680, 3, { name: 'PARQUE' });
  poly('water', ellipse(300, 1400, 120, 80, 24), 4, { river: true, pond: true });
  for (let k = 0; k < 260; k++) {
    const x = 30 + D() * 540, y = 1130 + D() * 540;
    if (Math.hypot((x - 300) / 132, (y - 1400) / 92) < 1) continue;
    deco('tree', x, y, { canopy: 2.8 + D() * 1.8, sp: D() < 0.5 ? 'sakura' : D() < 0.6 ? 'pine' : 'platano', r: 6 });
  }
  for (let y = 10; y < HH - 30; y += 30) for (let x = 10; x < WW - 30; x += 30) {
    if (x < 600 && y > 1100) continue;
    if (!dry(x, y) || !dry(x + 30, y + 30) || !dry(x + 30, y) || !dry(x, y + 30)) continue;
    if (!freeCell(x, y, x + 30, y + 30) || B.rectNearRoad(x, y, x + 30, y + 30, 2)) continue;
    const v = G();
    if (v < 0.22) {
      rect('park', x + 1, y + 1, x + 29, y + 29, 3, { pocketPark: true });
      for (let k = 0; k < 4; k++) deco('tree', x + 6 + D() * 18, y + 6 + D() * 18, { canopy: 2.6 + D() * 1.6, sp: D() < 0.6 ? 'sakura' : 'platano', r: 5 });
      continue;
    }
    rect('sidewalk', x, y, x + 30, y + 30, 3, { city: true });
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const x0 = x + 1.2 + a * 14.4, y0 = y + 1.2 + b * 14.4;
      if (G() < 0.1) { rect('plaza', x0, y0, x0 + 13, y0 + 13, 4, { garden: true }); deco('tree', x0 + 6.5, y0 + 6.5, { canopy: 3, sp: D() < 0.5 ? 'sakura' : 'pine', r: 5 }); continue; }
      rect('building', x0, y0, x0 + 13, y0 + 13, 4, { h: 6 + Math.floor(D() * 6), style: D() < 0.3 ? 'shopTall' : 'shop', tone: Math.floor(D() * 10), roof: Math.floor(D() * 5), seed: Math.floor(D() * 1e6) });
    }
  }

  // ---------- Letreros ----------
  label('SHIBUYA', 330, 420, 0); label('ASAKUSA', 1700, 150, 0); label('ODAIBA', 1500, 1600, 0);
  label('DOGENZAKA', 300, 520, 0); label('MEIJI-DORI', 500, 700, Math.PI / 2); label('KAMINARIMON-DORI', 1700, 650, 0);
  label('KAIGAN-DORI', 1300, 1060, 0); label('SUMIDA', 1945, 760, Math.PI / 2);

  B.F.sort((a, b) => a.layer - b.layer);

  // ---------- Vida: tránsito y peatones ----------
  const life = {
    traffic: [
      { pts: [[1000, 516], [120, 516]], n: 7, speed: 10, width: 3.4, name: 'DOGENZAKA', bus: 0.2 },
      { pts: [[120, 524], [1000, 524]], n: 7, speed: 10, width: 3.4, bus: 0.2 },
      { pts: [[496, 1000], [496, 160]], n: 6, speed: 10, width: 3.4, name: 'MEIJI-DORI', bus: 0.25 },
      { pts: [[504, 160], [504, 1000]], n: 6, speed: 10, width: 3.4, bus: 0.25 },
      { pts: [[1260, 646], [1880, 646]], n: 5, speed: 9, width: 3.4, bus: 0.3, busVariant: 1 },
      { pts: [[1884, 960], [1884, 120]], n: 4, speed: 9, width: 3.4, bus: 0.2 },
      { pts: [[2300, 1056], [700, 1056]], n: 8, speed: 12, width: 3.6, name: 'KAIGAN-DORI', bus: 0.3, busVariant: 2 },
      { pts: [[700, 1064], [2300, 1064]], n: 8, speed: 12, width: 3.6, bus: 0.3, busVariant: 2 },
    ],
    walkers: [
      { pts: [[470, 490], [530, 550]], n: 14, name: 'CRUCE' }, { pts: [[530, 490], [470, 550]], n: 14 },
      { pts: [[470, 490], [530, 490]], n: 8 }, { pts: [[470, 550], [530, 550]], n: 8 }, { pts: [[470, 490], [470, 550]], n: 8 }, { pts: [[530, 490], [530, 550]], n: 8 },
      { pts: TK.yokocho, n: 10, name: 'YOKOCHO' },
      { pts: [[1620, 630], [1620, 400]], n: 26, side: 2.6, name: 'NAKAMISE' },
      { pts: [[1620, 400], [1620, 345]], n: 8 },
      { pts: [[1830, 80], [1830, 1040]], n: 18, name: 'ORILLA' },
      { pts: [[2000, 80], [2000, 1040]], n: 12 },
      { pts: [[120, 510], [1000, 510]], n: 20 }, { pts: [[120, 531], [1000, 531]], n: 20 },
      { pts: [[1200, 1310], [1430, 1306]], n: 12, name: 'PLAYA' },
      { pts: [[700, 1046], [2300, 1046]], n: 16 },
    ],
  };

  // ---------- Vida decorativa ----------
  const ambient = {
    water: [],
    gulls: [{ x0: 700, y0: 1100, x1: 2300, y1: 1650, n: 18 }, { x0: 1890, y0: 0, x1: 2010, y1: 1090, n: 6 }],
    boats: [
      ...[[1945, 300, 0], [1950, 560, 1], [1940, 820, 2], [1948, 1000, 3]].map(([x, y, v]) => ({ x, y, a: Math.PI / 2 + (v % 2 ? Math.PI : 0), v, kind: 'lancha' })),
      ...[[900, 1250, 0], [1100, 1200, 1], [2100, 1250, 2], [2200, 1450, 3], [1050, 1500, 4], [2150, 1150, 5]].map(([x, y, v]) => ({ x, y, a: 0.4 * v, v, kind: v % 2 ? 'fishing' : 'sail' })),
      { x: 1446, y: 1250, a: Math.PI / 2, v: 2, kind: 'lancha' },
    ],
    trains: [{ pts: [[VIA, -120], [VIA, 1160]], period: 40, cars: 3, len: 20, color: 'yamanote' }],
    petals: [{ x0: 1800, y0: 60, x1: 2060, y1: 1060, n: 50 }, { x0: 1470, y0: 220, x1: 1750, y1: 640, n: 26 }, { x0: 1280, y0: 1360, x1: 1680, y1: 1540, n: 20 }],
    wheel: { x: 1772, y: 1462, R: 30, period: 60 },
  };

  const world = { w: WW, h: HH, features: B.F, roads: B.roads, life, ambient, seaDepth, Renderer: TokioRenderer };
  world.isWater = (x, y) => seaDepth(x, y) > 1.5;
  world.overview = (scale, x0, y0, w, h) => tokioOverview(world, scale, x0, y0, w, h);
  return world;
}
