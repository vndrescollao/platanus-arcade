// Circuitos sobre el mapa de Concepción. Coordenadas en metros.
// route: puntos del trazado principal (circuito cerrado, el primer punto es la meta).
// shortcuts: rutas alternativas; se recorren igual que la principal y se reincorporan a ella.
import { ROTONDA } from '../world/map.js';
import { VP } from '../world/valpo.js';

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
    route: [
      [1180, 1250], [1180, 1080], [1300, 1080], rotEntry,
      ...ring(ROTONDA.x, ROTONDA.y, ROTONDA.r, 128 * deg, 450 * deg, 30 * deg),
      [1660, 1000], [1660, 1440], [1060, 1440], [1060, 1320], [1180, 1320],
    ],
    open: [[[1622, 664], [1648, 644], [1656, 646], [1656, 700]]],
    shortcuts: [
      { name: 'GALERÍA', pts: [[1180, 1150], [1362, 1004]], width: 9 },
      { name: 'PLAZA', pts: [[1072, 1438], [1104, 1406], [1134, 1390], [1160, 1350], [1178, 1322]], width: 30 },
    ],
    boosts: [[1180, 1180, -90], [1660, 1120, 90], [1660, 1280, 90], [1500, 827, -51.6]],
    ramps: [{ x: 1460, y: 878, a: -51.6, w: 14, l: 5 }],
    items: [[1180, 1110], [1400, 957], [1580, 730], [1660, 860], [1660, 1340], [1320, 1440]],
  },
  {
    id: 'puentes',
    name: 'BIOBÍO',
    place: 'Costanera · Puente Llacolén · San Pedro · Bicentenario',
    color: '#5ef0ff',
    laps: 3,
    width: 16,
    route: [[1000, 2260], [650, 2260], [650, 2990], [850, 2990], [850, 2160], [1060, 2160], [1060, 2260]],
    shortcuts: [
      { name: 'ISLA', pts: [[650, 2750], [668, 2777], [720, 2800], [790, 2820], [850, 2830]], width: 12, risky: true },
      { name: 'ANDÉN', pts: [[940, 2160], [1000, 2205], [1048, 2262]], width: 12 },
    ],
    boosts: [[650, 2400, 90], [650, 2620, 90], [850, 2700, -90], [850, 2480, -90]],
    ramps: [
      { x: 671, y: 2777, a: 18, w: 10, l: 5 },
      { x: 800, y: 2822, a: 8, w: 10, l: 5 },
      { x: 850, y: 2380, a: -90, w: 14, l: 5 },
    ],
    items: [[780, 2260], [650, 2520], [760, 2990], [850, 2560], [960, 2160], [650, 2860]],
  },
  {
    id: 'cerro',
    name: 'CERRO CARACOL',
    place: 'Parque Ecuador · Camino al Mirador · Mirador Alemán',
    color: '#ff6ec7',
    laps: 3,
    width: 12,
    route: [[1660, 1560], [1660, 1200], [1780, 1200], [1860, 1150], [1760, 1080], [1800, 1010], [1960, 1000], [2060, 1060], [2120, 1110], [2280, 1180], [2330, 1330], [2220, 1420], [2300, 1540], [2180, 1660], [1980, 1700], [1780, 1720], [1660, 1720]],
    shortcuts: [
      { name: 'SENDERO', pts: [[1860, 1150], [1872, 1080], [1880, 1005]], width: 9 },
      { name: 'VUELO DEL MIRADOR', pts: [[2120, 1110], [2128, 1140], [2180, 1300], [2240, 1450]], width: 70, risky: true, glide: true },
    ],
    boosts: [[1660, 1400, -90], [1960, 1000, 15], [2000, 1700, 180]],
    ramps: [{ x: 2128, y: 1138, a: 75, w: 12, l: 6, mega: true, lift: 26 }],
    items: [[1660, 1300], [1830, 1170], [2100, 1090], [2310, 1260], [2250, 1600], [1880, 1710]],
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
];

export const circuitById = (id) => CIRCUITS.find((c) => c.id === id) || CIRCUITS[0];
