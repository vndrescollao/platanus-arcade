// Circuitos sobre el mapa de Concepción. Coordenadas en metros.
// route: puntos del trazado principal (circuito cerrado, el primer punto es la meta).
// shortcuts: rutas alternativas; se recorren igual que la principal y se reincorporan a ella.
import { ROTONDA } from '../world/map.js';
import { IS } from '../world/isla.js';
import { VP } from '../world/valpo.js';
import { TK } from '../world/tokio.js';

function ring(cx, cy, r, a0, a1, step) {
  const pts = [];
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  for (let i = 1; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

const deg = Math.PI / 180;
const rotEntry = [ROTONDA.x - 16.1, ROTONDA.y + 20.4];

export const CIRCUITS = [
  {
    id: 'centro',
    name: 'CENTRO',
    place: 'Plaza de la Independencia · Diagonal · Arco UdeC',
    color: '#e1ff00',
    laps: 3,
    width: 16,
    corridor: 34,
    route: [
      [1180, 1250], [1180, 1080], [1300, 1080], rotEntry,
      ...ring(ROTONDA.x, ROTONDA.y, ROTONDA.r, 128 * deg, 450 * deg, 30 * deg),
      [1660, 1000], [1660, 1440], [1060, 1440], [1060, 1320], [1180, 1320],
    ],
    open: [[[1622, 664], [1648, 644], [1656, 646], [1656, 700]]],
    shortcuts: [
      { name: 'GALERÍA', pts: [[1180, 1150], [1362, 1004]], width: 12 },
      { name: 'PLAZA', pts: [[1072, 1438], [1104, 1406], [1134, 1390], [1160, 1350], [1178, 1322]], width: 30 },
    ],
    boosts: [[1180, 1180, -90], [1660, 1120, 90], [1660, 1280, 90], [1500, 827, -51.6]],
    ramps: [{ x: 1460, y: 878, a: -51.6, w: 14, l: 5 }, { x: 1094, y: 1416, a: -45, w: 10, l: 4 }],
    items: [[1180, 1110], [1400, 957], [1580, 730], [1660, 860], [1660, 1340], [1320, 1440]],
    // Obstáculos (la simulación los rompe o los salta): cajas en la Galería, tambores en las esquinas, conos y fardos.
    obstacles: [
      { kind: 'crate', x: 1258, y: 1088, a: 39 }, { kind: 'crate', x: 1270, y: 1076, a: 12 }, { kind: 'crate', x: 1310, y: 1050, a: 60 },
      { kind: 'cones', x: 1186, y: 1146, a: 0 }, { kind: 'cones', x: 1176, y: 1156, a: 0 },
      { kind: 'barrels', x: 1672, y: 1452, a: 0 }, { kind: 'barrels', x: 1048, y: 1452, a: 0 }, { kind: 'barrels', x: 1672, y: 990, a: 0 },
      { kind: 'hay', x: 1122, y: 1386, a: 0 }, { kind: 'hay', x: 1146, y: 1366, a: 0 },
      { kind: 'cones', x: 1188, y: 1086, a: 0 }, { kind: 'cones', x: 1192, y: 1072, a: 0 },
    ],
  },
  {
    id: 'puentes',
    name: 'BIOBÍO',
    place: 'Costanera · Puente Llacolén · San Pedro · Bicentenario',
    color: '#5ef0ff',
    laps: 3,
    width: 16,
    corridor: 32,
    route: [[1000, 2260], [650, 2260], [650, 2990], [850, 2990], [850, 2160], [1060, 2160], [1060, 2260]],
    shortcuts: [
      { name: 'ISLA', pts: [[650, 2750], [668, 2777], [720, 2800], [790, 2820], [850, 2830]], width: 12, risky: true },
      { name: 'ANDÉN', pts: [[940, 2160], [1000, 2205], [1048, 2262]], width: 14 },
    ],
    boosts: [[650, 2400, 90], [650, 2620, 90], [850, 2700, -90], [850, 2480, -90]],
    ramps: [
      { x: 671, y: 2777, a: 18, w: 10, l: 5 },
      { x: 800, y: 2822, a: 8, w: 10, l: 5 },
      { x: 850, y: 2380, a: -90, w: 14, l: 5 },
      { x: 972, y: 2184, a: 37, w: 10, l: 4 },
    ],
    items: [[780, 2260], [650, 2520], [760, 2990], [850, 2560], [960, 2160], [650, 2860]],
    obstacles: [
      { kind: 'hay', x: 738, y: 2806, a: 0 }, { kind: 'hay', x: 760, y: 2816, a: 0 }, { kind: 'crate', x: 748, y: 2794, a: 20 },
      { kind: 'crate', x: 1012, y: 2218, a: 50 }, { kind: 'crate', x: 1024, y: 2230, a: 10 },
      { kind: 'barrels', x: 640, y: 3002, a: 0 }, { kind: 'barrels', x: 862, y: 2150, a: 0 }, { kind: 'barrels', x: 1070, y: 2150, a: 0 },
      { kind: 'cones', x: 652, y: 2760, a: 0 }, { kind: 'cones', x: 655, y: 2768, a: 0 }, { kind: 'cones', x: 845, y: 2852, a: 0 },
    ],
  },
  {
    id: 'cerro',
    name: 'CERRO CARACOL',
    place: 'Parque Ecuador · Camino al Mirador · Mirador Alemán',
    color: '#ff6ec7',
    laps: 3,
    width: 14,
    corridor: 30,
    route: [[1660, 1560], [1660, 1200], [1780, 1200], [1860, 1150], [1760, 1080], [1800, 1010], [1960, 1000], [2060, 1060], [2120, 1110], [2280, 1180], [2330, 1330], [2220, 1420], [2300, 1540], [2180, 1660], [1980, 1700], [1780, 1720], [1660, 1720]],
    shortcuts: [
      { name: 'SENDERO', pts: [[1860, 1150], [1872, 1080], [1880, 1005]], width: 12 },
      { name: 'VUELO DEL MIRADOR', pts: [[2120, 1110], [2128, 1140], [2180, 1300], [2240, 1450]], width: 70, risky: true, glide: true },
    ],
    boosts: [[1660, 1400, -90], [1960, 1000, 15], [2000, 1700, 180]],
    ramps: [{ x: 2128, y: 1138, a: 75, w: 12, l: 6, mega: true, lift: 26 }, { x: 1874, y: 1062, a: -84, w: 9, l: 4 }],
    items: [[1660, 1300], [1830, 1170], [2100, 1090], [2310, 1260], [2250, 1600], [1880, 1710]],
    obstacles: [
      { kind: 'hay', x: 1866, y: 1118, a: 0 }, { kind: 'hay', x: 1878, y: 1030, a: 0 },
      { kind: 'cones', x: 1868, y: 1158, a: 0 }, { kind: 'cones', x: 1856, y: 1160, a: 0 },
      { kind: 'barrels', x: 2296, y: 1176, a: 0 }, { kind: 'barrels', x: 2342, y: 1334, a: 0 }, { kind: 'barrels', x: 1764, y: 1070, a: 0 },
      { kind: 'crate', x: 2208, y: 1424, a: 30 }, { kind: 'crate', x: 2310, y: 1548, a: 0 },
    ],
  },
  {
    id: 'pascualas',
    name: 'TRES PASCUALAS',
    place: 'Laguna Las Tres Pascualas · Paicaví · Los Carrera',
    color: '#ffd84a',
    laps: 3,
    width: 16,
    corridor: 32,
    route: [[450, 220], [760, 220], [782, 320], [760, 420], [760, 600], [330, 600], [330, 220]],
    shortcuts: [
      { name: 'MUELLE', pts: [[760, 520], [615, 520], [425, 520], [330, 520]], width: 10, risky: true },
      { name: 'CALLEJÓN', pts: [[330, 380], [450, 300], [560, 220]], width: 12 },
    ],
    boosts: [[600, 220, 0], [760, 500, 90], [500, 600, 180], [330, 450, -90]],
    ramps: [{ x: 606, y: 520, a: 180, w: 8, l: 4 }, { x: 398, y: 335, a: -34, w: 10, l: 4 }],
    items: [[560, 220], [771, 360], [640, 600], [400, 600], [330, 300], [700, 220]],
    obstacles: [
      { kind: 'hay', x: 380, y: 346, a: 0 }, { kind: 'hay', x: 505, y: 262, a: 0 }, { kind: 'crate', x: 470, y: 292, a: 30 },
      { kind: 'cones', x: 748, y: 514, a: 0 }, { kind: 'cones', x: 748, y: 526, a: 0 }, { kind: 'crate', x: 690, y: 520, a: 0 },
      { kind: 'barrels', x: 772, y: 612, a: 0 }, { kind: 'barrels', x: 318, y: 612, a: 0 }, { kind: 'barrels', x: 318, y: 208, a: 0 }, { kind: 'barrels', x: 794, y: 208, a: 0 },
    ],
  },
  {
    id: 'collao',
    name: 'COLLAO',
    place: 'Av. Collao · Estadio Ester Roa · Laguna Lo Galindo · UdeC',
    color: '#ff9a3c',
    laps: 3,
    width: 16,
    corridor: 34,
    route: [[2250, 140], [2620, 140], [2620, 640], [2095, 640], [2095, 140]],
    shortcuts: [
      { name: 'ESTACIONAMIENTO', pts: [[2500, 140], [2560, 190], [2620, 250]], width: 14 },
      { name: 'MUELLE LO GALINDO', pts: [[2620, 330], [2560, 400], [2470, 410], [2470, 528], [2440, 600], [2400, 640]], width: 10, risky: true },
    ],
    boosts: [[2400, 140, 0], [2620, 450, 90], [2250, 640, 180], [2095, 400, -90]],
    ramps: [{ x: 2556, y: 187, a: 40, w: 12, l: 4 }],
    items: [[2350, 140], [2620, 560], [2520, 640], [2200, 640], [2095, 500], [2095, 220]],
    obstacles: [
      { kind: 'cones', x: 2528, y: 162, a: 0 }, { kind: 'cones', x: 2590, y: 220, a: 0 }, { kind: 'cones', x: 2600, y: 234, a: 0 }, { kind: 'crate', x: 2538, y: 176, a: 15 },
      { kind: 'hay', x: 2590, y: 366, a: 0 }, { kind: 'hay', x: 2470, y: 600, a: 0 },
      { kind: 'barrels', x: 2632, y: 128, a: 0 }, { kind: 'barrels', x: 2632, y: 652, a: 0 }, { kind: 'barrels', x: 2083, y: 652, a: 0 }, { kind: 'barrels', x: 2083, y: 128, a: 0 },
    ],
  },
  {
    id: 'sanpedro',
    name: 'SAN PEDRO',
    place: 'San Pedro de la Paz · Laguna Grande · Bosque de pinos',
    color: '#7cf07a',
    laps: 3,
    width: 16,
    corridor: 32,
    route: [[700, 3330], [1250, 3330], [1250, 3700], [300, 3700], [300, 3330]],
    shortcuts: [
      { name: 'SENDERO DEL BOSQUE', pts: [[300, 3480], [400, 3400], [520, 3330]], width: 12 },
      { name: 'DUNAS', pts: [[1250, 3560], [1160, 3630], [1080, 3700]], width: 12 },
    ],
    boosts: [[900, 3330, 0], [1250, 3450, 90], [700, 3700, 180], [300, 3600, -90]],
    ramps: [{ x: 1162, y: 3628, a: 142, w: 10, l: 5 }, { x: 410, y: 3392, a: -39, w: 10, l: 4 }],
    items: [[500, 3330], [1100, 3330], [1250, 3640], [900, 3700], [450, 3700], [300, 3420]],
    obstacles: [
      { kind: 'hay', x: 350, y: 3440, a: 0 }, { kind: 'hay', x: 468, y: 3364, a: 0 },
      { kind: 'crate', x: 1206, y: 3596, a: 20 }, { kind: 'crate', x: 1118, y: 3668, a: 50 },
      { kind: 'barrels', x: 1262, y: 3318, a: 0 }, { kind: 'barrels', x: 1262, y: 3712, a: 0 }, { kind: 'barrels', x: 288, y: 3712, a: 0 }, { kind: 'barrels', x: 288, y: 3318, a: 0 },
      { kind: 'cones', x: 1244, y: 3552, a: 0 }, { kind: 'cones', x: 1256, y: 3552, a: 0 },
    ],
  },
  {
    id: 'puerto',
    world: 'valpo',
    name: 'PUERTO',
    place: 'Valparaíso · Muelle Prat · Plaza Sotomayor · Terminal',
    color: '#5ef0ff',
    laps: 3,
    width: 16,
    route: VP.puerto,
    shortcuts: [
      { name: 'CONTENEDORES', pts: VP.contenedores, width: 10, risky: true },
    ],
    boosts: [[760, 420, 180], [560, 300, -90], [300, 340, 0], [760, 510, 0]],
    ramps: [{ x: 250, y: 238, a: 90, w: 10, l: 5, lift: 3 }],
    items: [[700, 420], [560, 260], [200, 212], [140, 300], [420, 340], [480, 470], [880, 510]],
  },
  {
    id: 'cerros',
    world: 'valpo',
    name: 'CERROS',
    place: 'Valparaíso · Cerro Concepción · Paseo Gervasoni · Cerro Alegre',
    color: '#ff6ec7',
    laps: 3,
    width: 12,
    route: VP.cerros,
    shortcuts: [
      { name: 'ESCALERA', pts: VP.escalera, width: 9, risky: true },
      { name: 'PASEO', pts: VP.paseo, width: 9 },
    ],
    boosts: [[740, 510, 0], [600, 862, 180], [300, 540, -90]],
    ramps: [{ x: 446, y: 846, a: 238, w: 9, l: 4, lift: 1 }],
    items: [[700, 510], [890, 600], [850, 760], [540, 880], [320, 840], [320, 680], [300, 520]],
  },
  {
    id: 'almendral',
    world: 'valpo',
    name: 'ALMENDRAL',
    place: 'Valparaíso · Av. Errázuriz · Congreso · Feria Cardonal',
    color: '#ffd23f',
    laps: 3,
    width: 16,
    route: VP.almendral,
    shortcuts: [
      { name: 'FERIA', pts: VP.mercado, width: 10, risky: true },
    ],
    boosts: [[1400, 420, 0], [1800, 420, 0], [1960, 520, 90], [1600, 620, 180]],
    ramps: [{ x: 1960, y: 470, a: 90, w: 14, l: 5 }],
    items: [[1320, 420], [1720, 420], [1960, 560], [1700, 620], [1300, 620], [1220, 520]],
  },
  {
    id: 'playa',
    world: 'isla',
    name: 'PLAYA',
    place: 'Isla · Malecón · Bahía de los botes · Avenida de las Palmas',
    color: '#4fdce6',
    laps: 3,
    width: 16,
    route: IS.playa,
    shortcuts: [
      { name: 'MUELLE', pts: IS.muelle, width: 9, risky: true },
    ],
    boosts: [[700, 600, 180], [1200, 600, 180]],
    ramps: [],
    items: [[598, 337], [998, 215], [1491, 481], [1300, 600], [800, 600], [395, 575]],
  },
  {
    id: 'pueblo',
    world: 'isla',
    name: 'PUEBLO',
    place: 'Isla · Mercado · Plaza · Malecón',
    color: '#ff9a3c',
    laps: 3,
    width: 14,
    route: IS.pueblo,
    shortcuts: [
      { name: 'MERCADO', pts: IS.mercado, width: 9, risky: true },
    ],
    boosts: [[780, 530, -90], [1020, 600, 180]],
    ramps: [],
    items: [[780, 500], [900, 300], [1018, 214], [1140, 440], [1260, 540], [960, 600]],
  },
  {
    id: 'selva',
    world: 'isla',
    name: 'SELVA',
    place: 'Isla · Camino del Volcán · Cascada · Puente colgante',
    color: '#7cc456',
    laps: 3,
    width: 15,
    route: IS.selva,
    shortcuts: [
      { name: 'PUENTE', pts: IS.puente, width: 8, risky: true },
    ],
    boosts: [[781, 825, 8], [1445, 872, 31], [1162, 1292, 205]],
    ramps: [{ x: 902, y: 1226, a: 207, w: 14, l: 5 }],
    items: [[696, 813], [1140, 803], [1562, 1067], [1418, 1220], [955, 1254], [846, 1086]],
  },
  {
    id: 'shibuya',
    world: 'tokio',
    name: 'SHIBUYA',
    place: 'Tokio · Cruce de Shibuya · Dogenzaka · Callejón',
    color: '#ff3e8a',
    laps: 3,
    width: 14,
    route: TK.shibuya,
    shortcuts: [
      { name: 'YOKOCHO', pts: TK.yokocho, width: 8, risky: true },
    ],
    boosts: [[300, 520, 0], [780, 640, 90], [500, 940, 180]],
    ramps: [],
    items: [[640, 520], [780, 700], [700, 760], [640, 860], [440, 940], [360, 860], [220, 640]],
  },
  {
    id: 'asakusa',
    world: 'tokio',
    name: 'ASAKUSA',
    place: 'Tokio · Templo · Nakamise · Río Sumida',
    color: '#ff8ab4',
    laps: 3,
    width: 14,
    route: TK.asakusa,
    shortcuts: [
      { name: 'NAKAMISE', pts: TK.nakamise, width: 9, risky: true },
    ],
    boosts: [[1960, 650, 0], [2060, 420, -90], [1700, 200, 180]],
    ramps: [],
    items: [[1540, 650], [1800, 650], [2060, 560], [2060, 300], [1960, 200], [1540, 200], [1450, 420]],
  },
  {
    id: 'odaiba',
    world: 'tokio',
    name: 'ODAIBA',
    place: 'Tokio · Bahía · Puente colgante · Rueda gigante',
    color: '#3ae0ff',
    laps: 3,
    width: 16,
    route: TK.odaiba,
    shortcuts: [
      { name: 'PARQUE', pts: TK.parque, width: 9, risky: true },
    ],
    boosts: [[1300, 1060, 0], [1700, 1200, 90], [1108, 1223, -143]],
    ramps: [],
    items: [[1200, 1060], [1600, 1060], [1700, 1450], [1480, 1560], [1260, 1450], [1005, 1144], [930, 990]],
  },
];
export const circuitById = (id) => CIRCUITS.find((c) => c.id === id) || CIRCUITS[0];
