// Mapa de Concepción (Chile), 1 unidad = 1 metro.
// Basado en la trama real del centro (cuadras de ~120 m, calles con sus nombres reales y en su orden),
// el río Biobío con sus puentes, el Parque Ecuador, el Cerro Caracol y la Universidad de Concepción.
// El ancho del río está comprimido (~600 m en vez de ~2 km) para que el circuito de los puentes sea jugable.
import { rng, distToSeg } from '../util.js';

export const WORLD = { w: 2700, h: 3300 };

// Calles perpendiculares al río (x constante), de noroeste a sureste.
export const XST = [
  ['ROZAS', 700, 12], ['MAIPÚ', 820, 12], ['FREIRE', 940, 12], ['BARROS ARANA', 1060, 18],
  ["O'HIGGINS", 1180, 22], ['SAN MARTÍN', 1300, 12], ['COCHRANE', 1420, 12], ['CHACABUCO', 1540, 16],
  ['VÍCTOR LAMAS', 1660, 22],
];
// Calles paralelas al río (y constante), desde lejos del río hacia el río.
export const YST = [
  ['PAICAVÍ', 600, 16], ['ONGOLMO', 720, 12], ['OROMPELLO', 840, 12], ['TUCAPEL', 960, 12],
  ['CASTELLÓN', 1080, 18], ['COLO COLO', 1200, 12], ['ANÍBAL PINTO', 1320, 18], ['CAUPOLICÁN', 1440, 18],
  ['RENGO', 1560, 12], ['LINCOYÁN', 1680, 12], ['ANGOL', 1800, 12], ['SALAS', 1920, 12],
  ['SERRANO', 2040, 12], ['PRAT', 2160, 20],
];

export const ROTONDA = { x: 1660, y: 625, r: 26 };
export const RIVER = { y0: 2320, y1: 2940 };

export function buildWorld() {
  const F = [];
  const roads = []; // segmentos para evitar árboles sobre calles
  const R = rng(20260214); // geometría con colisión: no agregar llamadas (cambiaría la rejilla de los circuitos)
  const D = rng(77031); // sólo decoración

  const bbox = (pts, pad = 0) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  };
  const rect = (type, x0, y0, x1, y1, layer, extra = {}) => {
    F.push({ kind: 'rect', type, x0, y0, x1, y1, layer, bb: [x0, y0, x1, y1], ...extra });
  };
  const poly = (type, pts, layer, extra = {}) => F.push({ kind: 'poly', type, pts, layer, bb: bbox(pts), ...extra });
  const line = (type, pts, width, layer, extra = {}) => {
    F.push({ kind: 'line', type, pts, width, layer, bb: bbox(pts, width / 2 + 1), ...extra });
    if (type === 'road' || type === 'bridge' || type === 'dirt' || type === 'pave' || type === 'sidewalk') {
      for (let i = 0; i < pts.length - 1; i++) roads.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], width / 2]);
    }
  };
  const circle = (type, x, y, r, layer, extra = {}) => F.push({ kind: 'circle', type, x, y, r, layer, bb: [x - r, y - r, x + r, y + r], ...extra });
  const deco = (d, x, y, extra = {}) => { const r = extra.r || 6; F.push({ kind: 'deco', type: 'deco', d, x, y, layer: 8, bb: [x - r, y - r, x + r, y + r], ...extra }); };
  const label = (text, x, y, angle, size = 5) => F.push({ kind: 'label', type: 'label', text, x, y, angle, size, layer: 6, bb: [x - 40, y - 40, x + 40, y + 40] });

  const nearRoad = (x, y, m) => {
    for (const [ax, ay, bx, by, hw] of roads) {
      if (x < Math.min(ax, bx) - hw - m || x > Math.max(ax, bx) + hw + m) continue;
      if (y < Math.min(ay, by) - hw - m || y > Math.max(ay, by) + hw + m) continue;
      if (distToSeg(x, y, ax, ay, bx, by).d < hw + m) return true;
    }
    return false;
  };

  // ---------- Terreno base ----------
  rect('ground', 0, 0, WORLD.w, WORLD.h, 0);
  // Río Biobío y riberas
  rect('sand', 0, RIVER.y0 - 22, WORLD.w, RIVER.y0 + 4, 1);
  rect('sand', 0, RIVER.y1 - 4, WORLD.w, RIVER.y1 + 18, 1);
  rect('water', 0, RIVER.y0, WORLD.w, RIVER.y1, 1, { name: 'RÍO BIOBÍO' });
  // Isla de arena entre los puentes (atajo del circuito 2)
  poly('sand', [[700, 2778], [745, 2765], [800, 2772], [806, 2830], [790, 2868], [730, 2872], [700, 2850]], 1, { island: true });
  // Lagunas
  poly('water', ellipse(520, 520, 95, 62, 28), 1, { name: 'LAGUNA TRES PASCUALAS' });
  poly('lagoon', ellipse(520, 520, 95, 62, 28), 2);
  poly('water', ellipse(2470, 470, 70, 48, 24), 1, { name: 'LAGUNA LO GALINDO' });
  poly('lagoon', ellipse(2470, 470, 70, 48, 24), 2);
  poly('water', ellipse(520, 3150, 120, 70, 28), 1, { name: 'LAGUNA CHICA' });
  poly('lagoon', ellipse(520, 3150, 120, 70, 28), 2);

  // Parque Ecuador (entre Víctor Lamas y el cerro)
  rect('park', 1668, 660, 1790, 2250, 1, { name: 'PARQUE ECUADOR' });
  // Cerro Caracol (bosque)
  const cerro = [[1790, 820], [1950, 760], [2160, 740], [2380, 800], [2560, 980], [2620, 1300], [2580, 1650], [2480, 1950], [2300, 2180], [2000, 2240], [1790, 2240]];
  poly('forest', cerro, 1, { name: 'CERRO CARACOL' });
  for (let k = 1; k <= 6; k++) {
    const s = 1 - k * 0.14;
    const cx = 2150, cy = 1320;
    poly('contour', cerro.map(([x, y]) => [cx + (x - cx) * s, cy + (y - cy) * s]), 1);
  }
  // Universidad de Concepción
  poly('campus', [[1700, 250], [2280, 250], [2280, 740], [1792, 740], [1700, 660]], 1, { name: 'UNIVERSIDAD DE CONCEPCIÓN' });
  // Parque costanera poniente
  rect('park', 250, 1720, 692, 2238, 1);
  // Barrio norte (pasto entre lagunas y centro)
  rect('park', 300, 380, 692, 690, 1);

  // ---------- Manzanas del centro ----------
  for (let i = 0; i < XST.length - 1; i++) {
    for (let j = 0; j < YST.length - 1; j++) {
      const [, xa, wa] = XST[i]; const [, xb, wb] = XST[i + 1];
      const [, ya, ha] = YST[j]; const [, yb, hb] = YST[j + 1];
      const x0 = xa + wa / 2, x1 = xb - wb / 2, y0 = ya + ha / 2, y1 = yb - hb / 2;
      const key = `${XST[i][0]}|${YST[j][0]}`;
      if (key === 'BARROS ARANA|ANÍBAL PINTO') {
        // Plaza de la Independencia: senderos en X, cuatro prados con palmeras y la Fuente de Ceres al centro.
        rect('plaza', x0, y0, x1, y1, 2, { name: 'PLAZA DE LA INDEPENDENCIA', mainPlaza: true });
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, V = (x1 - x0) / 2 - 9, m = 22;
        const rots = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]];
        // Prados, palmeras de los prados y flores son sólo decorativos: el atajo se maneja igual que antes.
        for (const [a, b, c, d] of rots) {
          const tri = [[-(V - m), -V], [V - m, -V], [0, -m]].map(([u, v]) => [cx + a * u + b * v, cy + c * u + d * v]);
          poly('lawn', tri, 2);
          for (const s2 of [-1, 1]) {
            const px = cx + a * s2 * (V - m - 6) + b * -(V - 4), py = cy + c * s2 * (V - m - 6) + d * -(V - 4);
            deco('stree', px, py, { canopy: 3.6, sp: 'palm', r: 6 });
          }
          deco('flowers', cx + b * -(m + 7), cy + d * -(m + 7), { w: 6, h: 6, seed: 3 + a + c * 2 });
        }
        // Anillo de palmeras (con colisión, igual que el anillo de árboles original)
        for (let a = 0; a < 16; a++) {
          const t = (a / 16) * Math.PI * 2;
          const tx = cx + Math.cos(t) * 40, ty = cy + Math.sin(t) * 40;
          if (Math.abs(Math.cos(t) + Math.sin(t)) < 0.35) continue; // deja libre la diagonal NE-SO del atajo
          circle('tree', tx, ty, 0.9, 7, { canopy: 3.2, sp: 'palm' });
        }
        circle('fountain', cx, cy, 7, 7, { ceres: true });
        for (let k = 0; k < 8; k++) {
          const t = (k / 8) * Math.PI * 2 + Math.PI / 8;
          deco('lamp', cx + Math.cos(t) * 13, cy + Math.sin(t) * 13);
        }
        continue;
      }
      rect('sidewalk', x0, y0, x1, y1, 2);
      if (key === 'FREIRE|ANÍBAL PINTO') {
        rect('building', x0 + 4, y0 + 4, x1 - 4, y1 - 4, 3, { h: 14, name: 'CATEDRAL', cathedral: true });
        streetTrees(x0, y0, x1, y1);
        continue;
      }
      lots(x0 + 3, y0 + 3, x1 - 3, y1 - 3);
      streetTrees(x0, y0, x1, y1);
    }
  }
  function lots(x0, y0, x1, y1) {
    // Misma secuencia de R() que la versión original: la geometría (y la colisión) no cambia.
    const nx = 3 + Math.floor(R() * 2), ny = 3 + Math.floor(R() * 2);
    const gx = (x1 - x0) / nx, gy = (y1 - y0) / ny;
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const bx0 = x0 + a * gx + 1, by0 = y0 + b * gy + 1, bx1 = x0 + (a + 1) * gx - 1, by1 = y0 + (b + 1) * gy - 1;
      if (R() < 0.08) { // patio / estacionamiento (decorativo)
        const x = (bx0 + bx1) / 2, y = (by0 + by1) / 2;
        if (D() < 0.5) deco('stree', x, y, { canopy: 3 + D() * 1.5, sp: D() < 0.15 ? 'rose' : 'platano', r: 6 });
        else for (let k = -2; k <= 2; k++) if (D() < 0.7) deco('car', x + k * 2.6, y, { c: Math.floor(D() * 8), vert: true, r: 4 });
        continue;
      }
      R(); R(); R(); // altura, tono y ventanas de la versión original
      const v = D();
      // Centro: hormigón de 3 a 12 pisos, algunas casonas de teja y techos de zinc.
      const style = v < 0.62 ? 'flat' : v < 0.8 ? 'tile' : v < 0.96 ? 'zinc' : 'garden';
      const h = style === 'flat' ? 6 + Math.floor(D() * D() * 34) : 4 + Math.floor(D() * 4);
      rect('building', bx0, by0, bx1, by1, 3, { h, style, tone: Math.floor(D() * 4) });
    }
  }
  // Árboles de vereda (plátanos orientales), sólo decorativos.
  function streetTrees(x0, y0, x1, y1, step = 13) {
    const tr = (x, y) => deco('stree', x, y, { canopy: 2.6 + D() * 0.9, sp: D() < 0.06 ? 'rose' : 'platano', v: Math.floor(D() * 4), r: 5 });
    for (let x = x0 + 8; x < x1 - 6; x += step) { if (D() < 0.8) tr(x, y0 + 1.4); if (D() < 0.8) tr(x, y1 - 1.4); }
    for (let y = y0 + 8; y < y1 - 6; y += step) { if (D() < 0.8) tr(x0 + 1.4, y); if (D() < 0.8) tr(x1 - 1.4, y); }
  }
  // Franja Prat–Costanera (Barrio Estación)
  rect('plaza', 946, 2168, 1054, 2252, 2, { name: 'PLAZA ESTACIÓN' });
  rect('sidewalk', 1066, 2168, 1172, 2252, 2);
  rect('building', 1070, 2172, 1168, 2236, 3, { h: 12, name: 'ESTACIÓN', station: true });
  for (let x = 956; x < 1050; x += 16) { deco('stree', x, 2172, { canopy: 3, sp: 'palm', r: 5 }); deco('stree', x, 2248, { canopy: 3, sp: 'palm', r: 5 }); }
  deco('flowers', 1000, 2210, { w: 14, h: 8, seed: 7 });
  for (const [xa, xb] of [[706, 814], [826, 934], [1186, 1294], [1306, 1414], [1426, 1534], [1546, 1652]]) {
    rect('sidewalk', xa, 2168, xb, 2252, 2);
    lots(xa + 3, 2171, xb - 3, 2240);
  }

  // ---------- Calles ----------
  for (const [name, x, w] of XST) {
    const yEnd = name === 'VÍCTOR LAMAS' ? 2260 : name === 'BARROS ARANA' ? 2260 : 2160;
    const yStart = name === 'VÍCTOR LAMAS' ? ROTONDA.y + ROTONDA.r : 600;
    line('road', [[x, yStart], [x, yEnd]], w, 5, { name, avenue: w > 12 });
    for (let y = yStart + 60; y < yEnd - 40; y += 240) label(name, x, y, Math.PI / 2);
  }
  for (const [name, y, w] of YST) {
    const xs = name === 'PRAT' ? 300 : 700;
    line('road', [[xs, y], [1660, y]], w, 5, { name, avenue: w > 12 });
    for (let x = xs + 60; x < 1640; x += 240) label(name, x, y, 0);
  }
  // Diagonal Pedro Aguirre Cerda hasta la rotonda del Arco
  const diagEnd = [ROTONDA.x - 16.1, ROTONDA.y + 20.4];
  line('sidewalk', [[1300, 1080], diagEnd], 30, 4);
  line('road', [[1300, 1080], diagEnd], 22, 5, { name: 'DIAGONAL', avenue: true });
  label('DIAGONAL P. AGUIRRE CERDA', 1420, 932, Math.atan2(diagEnd[1] - 1080, diagEnd[0] - 1300));
  // Explanada en la esquina entre la Diagonal y Víctor Lamas (sin edificio en la punta)
  poly('plaza', [[1622, 664], [1648, 644], [1656, 646], [1656, 700]], 4);
  // Rotonda del Arco UdeC
  line('road', ellipse(ROTONDA.x, ROTONDA.y, ROTONDA.r, ROTONDA.r, 36, true), 12, 5, { name: 'ROTONDA' });
  circle('park', ROTONDA.x, ROTONDA.y, ROTONDA.r - 6, 6);
  circle('tower', ROTONDA.x, ROTONDA.y, 7, 7, { arch: true, name: 'ARCO UDEC' });
  // Costanera
  line('road', [[250, 2260], [2300, 2260]], 22, 5, { name: 'COSTANERA', avenue: true });
  for (let x = 300; x < 2200; x += 260) label('COSTANERA', x, 2260, 0);
  // Puentes
  line('bridge', [[650, 2252], [650, 2990]], 20, 5, { name: 'PUENTE LLACOLÉN' });
  line('bridge', [[850, 2160], [850, 2990]], 20, 5, { name: 'PUENTE BICENTENARIO' });
  line('bridge', [[350, 2260], [350, 2990]], 14, 5, { name: 'PUENTE JUAN PABLO II' });
  line('raildeck', [[1150, 2252], [1150, 2990]], 7, 5, { name: 'PUENTE FERROVIARIO' });
  label('PUENTE LLACOLÉN', 650, 2450, Math.PI / 2, 5);
  label('PUENTE BICENTENARIO', 850, 2450, Math.PI / 2, 5);
  label('PUENTE JUAN PABLO II', 350, 2600, Math.PI / 2, 5);
  for (let y = 2400; y < 2900; y += 90) circle('tower', 1350, y, 2.2, 7, { pillar: true }); // ruinas del Puente Viejo
  // Barandas de los puentes (con huecos para el atajo de la isla)
  const rails = (x, hw, gaps) => {
    for (const side of [-1, 1]) {
      let y = RIVER.y0 - 18;
      const segs = [];
      const gs = gaps.filter((g) => g.side === side).sort((a, b) => a.y0 - b.y0);
      for (const g of gs) { segs.push([y, g.y0]); y = g.y1; }
      segs.push([y, RIVER.y1 + 14]);
      for (const [a, b] of segs) line('rail', [[x + side * (hw + 0.4), a], [x + side * (hw + 0.4), b]], 1.2, 7);
    }
  };
  rails(650, 10, [{ side: 1, y0: 2760, y1: 2795 }]);
  rails(850, 10, [{ side: -1, y0: 2795, y1: 2860 }]);
  rails(350, 7, []);
  // Plataforma de servicio del Llacolén hacia la isla
  rect('bridge', 659, 2760, 678, 2795, 5);
  // San Pedro de la Paz
  line('road', [[300, 2990], [1250, 2990]], 14, 5, { name: 'SAN PEDRO DE LA PAZ' });
  for (let x = 330; x < 1240; x += 280) label('SAN PEDRO', x, 2990, 0);
  for (let x = 300; x < 1250; x += 95) {
    line('road', [[x, 2990], [x, 3240]], 9, 5);
    for (let y = 3008; y < 3230; y += 30) {
      for (const dx of [12, 52]) {
        if (Math.hypot(x + dx + 15 - 520, y + 10 - 3150) < 140) continue;
        const v = R();
        rect('building', x + dx - 4, y, x + dx + 26, y + 20, 3, { h: 4, style: v < 0.5 ? 'tile' : D() < 0.6 ? 'zinc' : 'tile', tone: Math.floor(D() * 4), house: true });
      }
    }
  }
  // Camino al Mirador (Cerro Caracol)
  const cerroRoad = [[1660, 1200], [1780, 1200], [1860, 1150], [1760, 1080], [1800, 1010], [1960, 1000], [2060, 1060], [2120, 1110], [2280, 1180], [2330, 1330], [2220, 1420], [2300, 1540], [2180, 1660], [1980, 1700], [1780, 1720], [1660, 1720]];
  line('road', cerroRoad, 15, 5, { name: 'CAMINO AL MIRADOR' });
  label('CAMINO AL MIRADOR', 1800, 1200, 0);
  label('CAMINO AL MIRADOR', 2010, 1030, 0.54);
  label('CAMINO AL MIRADOR', 2080, 1680, 3.0);
  // Mirador Alemán
  circle('plaza', 2125, 1125, 22, 4, { name: 'MIRADOR ALEMÁN' });
  circle('tower', 2122, 1104 - 8, 4.5, 7, { mirador: true });
  // Sendero del bosque (atajo)
  line('dirt', [[1860, 1150], [1872, 1080], [1880, 1005]], 10, 5, { name: 'SENDERO' });
  // Galería (atajo del centro)
  line('pave', [[1180, 1150], [1362, 1004]], 11, 5, { name: 'GALERÍA', gallery: true });
  // Atajo andén de la estación
  line('pave', [[950, 2160], [1000, 2205], [1045, 2260]], 13, 5, { name: 'ANDÉN' });
  // Caminos interiores UdeC
  line('pave', [[ROTONDA.x + ROTONDA.r, ROTONDA.y], [2200, 625]], 8, 5);
  line('pave', [[1900, 300], [1900, 740]], 8, 5);
  line('pave', [[1760, 420], [2200, 420]], 7, 5);
  circle('plaza', 1900, 470, 30, 4, { name: 'CAMPANIL' });
  circle('tower', 1900, 470, 5, 7, { campanil: true });
  // Estadio Ester Roa
  poly('building', ellipse(2420, 260, 90, 60, 30), 3, { h: 16, stadium: true, name: 'ESTADIO ESTER ROA' });
  // Sendas del Parque Ecuador
  line('pave', [[1705, 700], [1720, 1100], [1700, 1500], [1725, 1900], [1705, 2240]], 5, 4);

  // ---------- Universidad de Concepción: Arco de Medicina, Campanil y Foro ----------
  const UDEC_B = [[1930, 368, 2070, 404], [1930, 582, 2070, 606], [1760, 300, 1860, 382], [2120, 300, 2260, 400], [2120, 460, 2260, 560], [1762, 480, 1850, 578], [1720, 588, 1746, 617], [1720, 633, 1746, 662]];
  const inUdec = (x, y) => UDEC_B.some(([a, b, c, d]) => x > a - 5 && x < c + 5 && y > b - 5 && y < d + 5);
  UDEC_B.forEach(([a, b, c, d], i) => rect('bldg', a, b, c, d, 3, { h: i >= 6 ? 14 : 10 + (i % 3) * 3, style: 'udec', arcoMed: i >= 6 }));
  deco('arch', 1733, 625, { r: 20 });
  rect('park', 1915, 445, 2085, 565, 2, { foro: true, name: 'FORO' });
  line('walk', [[1915, 440], [2085, 440], [2085, 570], [1915, 570], [1915, 440]], 4, 4);
  for (let x = 1925; x < 2080; x += 22) { deco('stree', x, 432, { canopy: 3.4, sp: 'jaca', r: 5 }); deco('stree', x, 578, { canopy: 3.4, sp: 'jaca', r: 5 }); }
  deco('flowers', 2000, 505, { w: 30, h: 10, seed: 2, round: true });
  // Rotonda del Arco: jardín con flores
  deco('flowers', ROTONDA.x, ROTONDA.y, { w: 34, h: 34, seed: 4, round: true, r: 20 });

  // ---------- Línea del Biotren por la ribera norte ----------
  line('railway', [[250, 2286], [2300, 2286]], 4, 4);
  // ---------- Río: bancos de arena con matorrales, botes de remo ----------
  const bars = [
    ellipse(1650, 2640, 150, 32, 18), ellipse(2150, 2480, 110, 22, 16), ellipse(1980, 2800, 160, 26, 18), ellipse(160, 2700, 90, 24, 14), ellipse(1450, 2880, 70, 16, 12),
  ];
  for (const b of bars) {
    poly('sandbar', b, 1);
    const [x0, y0, x1, y1] = [Math.min(...b.map((p) => p[0])), Math.min(...b.map((p) => p[1])), Math.max(...b.map((p) => p[0])), Math.max(...b.map((p) => p[1]))];
    for (let k = 0; k < (x1 - x0) / 9; k++) {
      const x = x0 + D() * (x1 - x0), y = y0 + D() * (y1 - y0);
      if (pointInPoly(x, y, b) && Math.hypot((x - (x0 + x1) / 2) / (x1 - x0), (y - (y0 + y1) / 2) / (y1 - y0)) < 0.32) deco('stree', x, y, { canopy: 1.6 + D() * 1.4, sp: 'bush', v: k, r: 4 });
      else if (pointInPoly(x, y, b)) deco('reed', x, y, { v: k });
    }
  }
  [[1260, 2420, 0], [1295, 2440, 0], [1500, 2520, 0], [2000, 2660, 1], [1900, 2400, 0]].forEach(([x, y, v]) => deco('boat', x, y, { v, r: 4 }));
  // ---------- Lagunas: totoras y muelle ----------
  for (const [cx, cy, rx, ry] of [[520, 520, 95, 62], [2470, 470, 70, 48], [520, 3150, 120, 70]]) {
    const n = Math.floor((rx + ry) / 3.2);
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2 + D() * 0.05, j = 0.9 + D() * 0.12;
      if (cx === 520 && cy === 520 && Math.abs(t - Math.PI / 2) < 0.12) continue;
      deco('reed', cx + Math.cos(t) * rx * j, cy + Math.sin(t) * ry * j, { v: k });
      if (k % 3 === 0) { const j2 = 0.62 + D() * 0.18; deco('lily', cx + Math.cos(t + 0.1) * rx * j2, cy + Math.sin(t + 0.1) * ry * j2, { v: k }); }
    }
  }
  rect('pier', 516, 540, 524, 586, 4);
  // ---------- Parque Ecuador ----------
  circle('basin', 1745, 1380, 6, 7);
  for (let y = 760; y < 2200; y += 85) deco('flowers', 1748 + ((y / 85) % 2) * 14, y, { w: 10, h: 7, seed: Math.floor(y / 85), round: true });
  for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; deco('flowers', 1745 + Math.cos(t) * 13, 1380 + Math.sin(t) * 13, { w: 4, h: 4, seed: k, round: true }); }
  // Costanera: palmeras, faroles y flores
  for (let x = 270; x < 2290; x += 24) { deco('lamp', x, 2250); deco('lamp', x + 12, 2270.5); }
  for (let x = 280; x < 690; x += 30) deco('flowers', x, 2230, { w: 8, h: 5, seed: Math.floor(x / 30), round: true });
  // Faroles de los puentes (por fuera de la baranda)
  for (let y = 2300; y < 2990; y += 30) { for (const bx of [650, 850]) { deco('lamp', bx - 11.6, y); deco('lamp', bx + 11.6, y + 15); } deco('lamp', 350 - 8.6, y); deco('lamp', 350 + 8.6, y + 15); }

  // ---------- Pasos de cebra y autos estacionados en el centro ----------
  for (const [xn, x, wx] of XST) {
    for (const [yn, y, wy] of YST) {
      if (x === 1660 && y < ROTONDA.y + 30) continue;
      if (y === 2160 && xn !== 'VÍCTOR LAMAS' && xn !== 'BARROS ARANA') { deco('zebra', x, y - wy / 2 - 2.2, { len: wx, dir: 'v' }); continue; }
      deco('zebra', x, y - wy / 2 - 2.2, { len: wx, dir: 'v' });
      deco('zebra', x, y + wy / 2 + 2.2, { len: wx, dir: 'v' });
      if (x > 700) deco('zebra', x - wx / 2 - 2.2, y, { len: wy, dir: 'h' });
      if (x < 1660) deco('zebra', x + wx / 2 + 2.2, y, { len: wy, dir: 'h' });
    }
  }
  for (const [, x, w] of XST) {
    if (w >= 18) continue; // calles del circuito: sin autos estacionados, más abiertas
    for (let j = 0; j < YST.length - 1; j++) {
      const ya = YST[j][1] + YST[j][2] / 2 + 8, yb = YST[j + 1][1] - YST[j + 1][2] / 2 - 8;
      for (const side of [-1, 1]) for (let y = ya; y < yb; y += 5.4) if (D() < 0.42 && Math.hypot(x - ROTONDA.x, y - ROTONDA.y) > ROTONDA.r + 14) deco('car', x + side * (w / 2 - 1.3), y + 2.1, { c: Math.floor(D() * 8), vert: true, r: 4 });
    }
  }
  for (const [, y, w] of YST) {
    if (w >= 18) continue;
    for (let i = 0; i < XST.length - 1; i++) {
      const xa = XST[i][1] + XST[i][2] / 2 + 8, xb = XST[i + 1][1] - XST[i + 1][2] / 2 - 8;
      for (const side of [-1, 1]) for (let x = xa; x < xb; x += 5.4) if (D() < 0.42) deco('car', x + 2.1, y + side * (w / 2 - 1.3), { c: Math.floor(D() * 8), vert: false, r: 4 });
    }
  }

  // ---------- Árboles ----------
  const addTrees = (x0, y0, x1, y1, n, inside, minR = 2.6, maxR = 4.6, mix = { platano: 1 }, omit = null) => {
    const keys = Object.keys(mix), tot = keys.reduce((a, k) => a + mix[k], 0);
    const pick = () => { let v = D() * tot; for (const k of keys) { v -= mix[k]; if (v <= 0) return k; } return keys[0]; };
    for (let k = 0; k < n; k++) {
      const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
      if (inside && !inside(x, y)) continue;
      if (nearRoad(x, y, 3)) continue;
      const canopy = minR + R() * (maxR - minR);
      // Bajo un edificio nuevo de la UdeC (fuera de la pista): se mantiene la colisión, pero no se dibuja.
      circle('tree', x, y, 0.9, 7, { canopy, sp: pick(), hidden: !!(omit && omit(x, y)) });
    }
  };
  const inPoly = (pts) => (x, y) => pointInPoly(x, y, pts);
  addTrees(1795, 760, 2620, 2240, 5200, (x, y) => inPoly(cerro)(x, y) && Math.hypot(x - 2125, y - 1125) > 30, 2.6, 4.8, { pine: 5, euca: 5, platano: 1.5 });
  // Bosque denso del cerro (pinos y eucaliptos), sólo decorativo: la copa tapa el suelo.
  for (let k = 0; k < 3500; k++) {
    const x = 1795 + D() * 825, y = 740 + D() * 1500;
    if (!inPoly(cerro)(x, y) || Math.hypot(x - 2125, y - 1125) < 34 || nearRoad(x, y, 2)) continue;
    const v = D();
    deco('stree', x, y, { canopy: 3 + D() * 2.4, sp: v < 0.45 ? 'pine' : v < 0.9 ? 'euca' : 'platano', r: 8 });
  }
  // Borde del bosque sobre el Parque Ecuador: copas que se asoman, sin línea recta.
  for (let y = 830; y < 2235; y += 3.2) {
    const x = 1784 + D() * 16 + Math.sin(y / 37) * 5;
    if (nearRoad(x, y, 2)) continue;
    deco('stree', x, y, { canopy: 3 + D() * 2.2, sp: D() < 0.5 ? 'euca' : D() < 0.7 ? 'pine' : 'platano', r: 8 });
  }
  addTrees(1676, 670, 1786, 2245, 260, (x) => x > 1676, 2.8, 4.8, { platano: 6, jaca: 1, rose: 1, palm: 0.6 });
  addTrees(1700, 250, 2280, 740, 260, (x, y) => inPoly([[1700, 250], [2280, 250], [2280, 740], [1792, 740], [1700, 660]])(x, y) && Math.hypot(x - 1900, y - 470) > 34, 2.6, 4.6, { platano: 5, jaca: 2, pine: 1 }, (x, y) => (x > 1909 && x < 2091 && y > 439 && y < 571) || inUdec(x, y));
  addTrees(250, 1720, 692, 2238, 140, null, 2.6, 4.6, { platano: 4, palm: 1, rose: 1 });
  addTrees(300, 380, 692, 690, 90, (x, y) => Math.hypot((x - 520) / 100, (y - 520) / 68) > 1, 2.6, 4.6, { platano: 3, euca: 1 });
  addTrees(250, 2955, 1250, 2975, 40, null, 2.4, 3.6, { platano: 3, palm: 1 });

  F.sort((a, b) => a.layer - b.layer);
  return { features: F, roads };
}

export function ellipse(cx, cy, rx, ry, n, closed = false) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
  }
  if (closed) pts.push(pts[0]);
  return pts;
}

export function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
