// Sprites de pixel art para el mapa (vista cenital, luz desde arriba a la izquierda).
// Se generan una vez por tipo y tamaño, y se estampan en píxeles enteros sobre los trozos del mapa.
import { rng } from '../util.js';

// Paleta del paisaje de Concepción: verdes húmedos del sur, maicillo, hormigón y teja.
export const SP = {
  out: '#14200f',
  // árboles
  pl0: '#2a5a20', pl1: '#3e7e2c', pl2: '#5ea43a', pl3: '#94cc52', // plátano oriental
  pi0: '#16382a', pi1: '#235438', pi2: '#357046', pi3: '#4f9256', // pino
  eu0: '#2c4a36', eu1: '#466e52', eu2: '#6c9674', eu3: '#a2c69c', // eucalipto
  pa0: '#32561a', pa1: '#5a8c24', pa2: '#8cc036', pa3: '#c4e66c', trunk: '#7a5634', // palmera
  ja0: '#3e2a66', ja1: '#6a4aa8', ja2: '#9a78d8', ja3: '#c8aaf4', // jacarandá
  ro0: '#3a1c2c', ro1: '#a33c5c', ro2: '#e0688a', ro3: '#ffa8c0', // ciruelo en flor
  sk0: '#b8507a', sk1: '#f08cb0', sk2: '#ffb8cf', sk3: '#ffe2ec', // cerezo en flor
  // flores
  fPink: '#ff8ac8', fYel: '#ffd84a', fWhite: '#f6f1e0', fRed: '#e8524a', fLila: '#b48cf0', soil: '#4a3424',
  // autos
  glass: '#9cc8de', glassD: '#4c7a92', tire: '#121410',
  // otros
  lampPost: '#2c302a', lampLight: '#ffe8a0', reed: '#6a7a2c', reed2: '#9aa840', reedD: '#3c4a1a',
  hull: '#e8e2d0', hullD: '#a49c86', oar: '#8a6a40',
};

const cache = new Map();
const rgbCache = new Map();
const rgb = (c) => { let v = rgbCache.get(c); if (!v) { v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; rgbCache.set(c, v); } return v; };
// Lienzo de píxeles: se escribe directo en un ImageData (mucho más rápido que fillRect por píxel).
function make(w, h, fn) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h), d = img.data;
  const set = (x, y, c) => {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const [r, g, b] = rgb(c), i = (y * w + x) * 4;
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
  };
  fn(set, ctx);
  ctx.putImageData(img, 0, 0);
  return cv;
}
const memo = (key, f) => { let v = cache.get(key); if (!v) { v = f(); cache.set(key, v); } return v; };

const LX = -0.62, LY = -0.78; // dirección de la luz

// Copa redondeada hecha de varios bultos, con luz, sombra propia, borde y moteado.
function canopy(R, tones, seed, opt = {}) {
  const r = rng(seed);
  const n = opt.lumps || 5 + Math.floor(R / 3);
  const lumps = [{ x: 0, y: 0, r: R * 0.72 }];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = R * (0.25 + r() * 0.38);
    lumps.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: R * (0.36 + r() * 0.24) * (opt.spread || 1) });
  }
  const S = Math.ceil(R * 2 + 4);
  const c = S / 2;
  return make(S, S, (set) => {
    const T = new Int8Array(S * S).fill(-1);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const px = x + 0.5 - c, py = y + 0.5 - c;
      let best = null, bv = -Infinity;
      for (const l of lumps) {
        const dx = px - l.x, dy = py - l.y;
        const v = 1 - Math.sqrt(dx * dx + dy * dy) / l.r;
        if (v > bv) { bv = v; best = l; }
      }
      if (bv < 0) continue;
      const dx = (px - best.x) / best.r, dy = (py - best.y) / best.r;
      let lit = -(dx * LX + dy * LY) * 0.9 + bv * 0.35 + (r() - 0.5) * (opt.noise || 0.35);
      lit -= ((px + py) / (R * 2.8)) * 0.6; // sombra general hacia abajo a la derecha
      T[y * S + x] = lit > 0.55 ? 3 : lit > 0.12 ? 2 : lit > -0.35 ? 1 : 0;
    }
    const at = (x, y) => (x < 0 || y < 0 || x >= S || y >= S ? -1 : T[y * S + x]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const t = T[y * S + x];
      if (t < 0) continue;
      const edge = at(x + 1, y) < 0 || at(x - 1, y) < 0 || at(x, y + 1) < 0 || at(x, y - 1) < 0;
      set(x, y, edge ? (x + y > S ? tones[0] : tones[Math.max(0, t - 1)]) : tones[t]);
      if (opt.blossom && t >= 2 && r() < 0.18) set(x, y, opt.blossom[r() < 0.6 ? 0 : 1]);
    }
  });
}

export function treeSprite(kind, Rm, pxm, variant = 0) {
  const R = Math.max(4, Math.round(Rm * pxm));
  return memo(`t:${kind}:${R}:${variant}`, () => {
    const seed = R * 977 + variant * 131 + kind.length * 17;
    switch (kind) {
      case 'pine': return pine(R, seed);
      case 'palm': return palm(R, seed);
      case 'euca': return canopy(R, [SP.eu0, SP.eu1, SP.eu2, SP.eu3], seed, { lumps: 9, spread: 0.8, noise: 0.6 });
      case 'jaca': return canopy(R, [SP.ja0, SP.ja1, SP.ja2, SP.ja3], seed, { noise: 0.5 });
      case 'rose': return canopy(R, [SP.ro0, SP.ro1, SP.ro2, SP.ro3], seed, { noise: 0.5 });
      case 'sakura': return canopy(R, [SP.sk0, SP.sk1, SP.sk2, SP.sk3], seed, { lumps: 6 + (variant % 2) * 2, noise: 0.55, blossom: ['#ffffff', '#ff8ab4'] });
      case 'bush': return canopy(R, [SP.pl0, SP.pl1, SP.pl2, SP.pl3], seed, { lumps: 3, noise: 0.5, blossom: variant % 2 ? [SP.fPink, SP.fWhite] : null });
      default: return canopy(R, [SP.pl0, SP.pl1, SP.pl2, SP.pl3], seed);
    }
  });
}

// Pino: estrella de ramas en capas, oscuro, con puntas claras.
function pine(R, seed) {
  const r = rng(seed);
  const S = R * 2 + 3, c = S / 2;
  const arms = 9 + Math.floor(r() * 4);
  const ph = r() * 6;
  return make(S, S, (set) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const px = x + 0.5 - c, py = y + 0.5 - c;
      const d = Math.hypot(px, py), a = Math.atan2(py, px);
      const spike = 0.72 + 0.28 * Math.abs(Math.cos((a * arms) / 2 + ph));
      if (d > R * spike) continue;
      const k = d / R;
      let lit = -(px * LX + py * LY) / R * 0.8 + (1 - k) * 0.3 + (r() - 0.5) * 0.4;
      const ring = Math.abs(Math.sin(k * 7.5)) < 0.22;
      const t = ring ? 0 : lit > 0.5 ? 3 : lit > 0.05 ? 2 : lit > -0.4 ? 1 : 0;
      set(x, y, [SP.pi0, SP.pi1, SP.pi2, SP.pi3][t]);
    }
    set(c - 0.5, c - 0.5, SP.pi3);
  });
}

// Palmera canaria: hojas largas en abanico desde el centro.
function palm(R, seed) {
  const r = rng(seed);
  const S = R * 2 + 3, c = S / 2;
  const n = 9 + Math.floor(r() * 3);
  return make(S, S, (set) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.3;
      const len = R * (0.85 + r() * 0.15);
      const curl = (r() - 0.5) * 0.5;
      for (let s = 0; s < len; s += 0.5) {
        const t = s / len;
        const aa = a + curl * t * t;
        const x = c + Math.cos(aa) * s, y = c + Math.sin(aa) * s;
        const lit = -(Math.cos(aa) * LX + Math.sin(aa) * LY);
        const col = t > 0.85 ? SP.pa1 : lit > 0.3 ? SP.pa3 : lit > -0.3 ? SP.pa2 : SP.pa1;
        set(x, y, col);
        // foliolos
        const w = Math.sin(t * Math.PI) * 2.2;
        if (w > 0.8) {
          const nx = -Math.sin(aa), ny = Math.cos(aa);
          set(x + nx * w, y + ny * w, lit > 0 ? SP.pa2 : SP.pa0);
          set(x - nx * w, y - ny * w, lit > 0 ? SP.pa2 : SP.pa0);
        }
      }
    }
    set(c - 1, c - 1, SP.pa0); set(c, c - 1, SP.trunk); set(c - 1, c, SP.trunk); set(c, c, SP.pa0);
  });
}

// Auto estacionado visto desde arriba (horizontal; vert = girado 90°).
const CAR_COLORS = [
  ['#c8c4b8', '#8e8a80', '#e8e4d8'], ['#a83a34', '#6e2420', '#d05a4c'], ['#2c4a7a', '#1a2e50', '#4a6ea8'],
  ['#3a3c3e', '#1e2022', '#5a5e60'], ['#e2dcc8', '#a8a290', '#fff8e4'], ['#4a6a3a', '#2e4424', '#6a8e54'],
  ['#d8a838', '#9a7420', '#f0cc60'], ['#7a2a5a', '#4e183a', '#a84a82'],
];
export function carSprite(ci, vert) {
  return memo(`car:${ci}:${vert}`, () => {
    const [b, d, h] = CAR_COLORS[ci % CAR_COLORS.length];
    const W = 25, H = 11;
    const rows = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let c = null;
      const inBody = !((x < 1 || x > W - 2) && (y < 2 || y > H - 3)) && !((x < 2 || x > W - 3) && (y < 1 || y > H - 2));
      if (!inBody) {
        if ((x === 4 || x === 5 || x === W - 6 || x === W - 5) && (y === 0 || y === H - 1)) c = SP.tire;
      } else {
        c = b;
        if (y === 0 || y === H - 1 || x === 0 || x === W - 1) c = d;
        else if (y === 1 || x === 1) c = h;
        if (x >= 6 && x <= 8 && y >= 2 && y <= H - 3) c = x === 6 ? SP.glassD : SP.glass; // parabrisas
        if (x >= W - 7 && x <= W - 6 && y >= 2 && y <= H - 3) c = SP.glassD; // luneta
        if (x >= 9 && x <= W - 8 && (y === 2 || y === H - 3)) c = d; // techo
        if (x === W - 1 && (y === 2 || y === H - 3)) c = '#e8524a';
        if (x === 0 && (y === 2 || y === H - 3)) c = '#fff4c0';
      }
      if (c) rows.push([x, y, c]);
    }
    return make(vert ? H : W, vert ? W : H, (set) => { for (const [x, y, c] of rows) vert ? set(y, x, c) : set(x, y, c); });
  });
}

// Bus (micro) estacionado en un paradero.
export function busSprite(vert) {
  return memo(`bus:${vert}`, () => {
    const W = 66, H = 15, rows = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let c = '#e8e0c8';
      if (y === 0 || y === H - 1 || x === 0 || x === W - 1) c = '#5a5444';
      else if (y === 1) c = '#fffaf0';
      else if (y >= 4 && y <= H - 5 && x > 6 && x < W - 4 && x % 10 < 6) c = '#c8c0a8';
      if (x > 0 && x < W - 1 && (y === 2 || y === H - 3)) c = '#2a8a6a';
      if (x >= 2 && x <= 4 && y > 1 && y < H - 2) c = SP.glass;
      rows.push([x, y, c]);
    }
    return make(vert ? H : W, vert ? W : H, (set) => { for (const [x, y, c] of rows) vert ? set(y, x, c) : set(x, y, c); });
  });
}

export function lampSprite() {
  return memo('lamp', () => make(4, 4, (set) => {
    set(1, 1, SP.lampPost); set(2, 1, SP.lampPost); set(1, 2, SP.lampPost); set(2, 2, SP.lampLight);
    set(1, 0, SP.lampLight); set(0, 1, SP.lampLight);
  }));
}

export function reedSprite(v) {
  return memo('reed' + v, () => {
    const r = rng(77 + v * 13);
    return make(25, 25, (set) => {
      for (let i = 0; i < 90; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 10.5;
        const x = 12.5 + Math.cos(a) * d, y = 12.5 + Math.sin(a) * d;
        set(x + 1, y + 1, SP.reedD);
        set(x, y, r() < 0.35 ? SP.reed2 : SP.reed);
        if (r() < 0.4) set(x, y - 1, SP.reed2);
      }
      for (let i = 0; i < 6; i++) { const x = 5 + r() * 15, y = 5 + r() * 15; set(x, y, '#6a3e22'); set(x, y + 1, '#8a5430'); }
    });
  });
}

export function lilySprite(v) {
  return memo('lily' + v, () => {
    const r = rng(311 + v * 7);
    return make(20, 20, (set) => {
      for (let k = 0; k < 6; k++) {
        const cx = 3 + r() * 14, cy = 3 + r() * 14, rad = 1.6 + r() * 1.6;
        for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= rad * rad && !(x > 0 && y === 0)) set(cx + x, cy + y, x + y < 0 ? '#5a9a3a' : '#3e7a2a');
      }
      if (v % 2 === 0) { set(9, 9, SP.fPink); set(10, 9, SP.fWhite); set(9, 10, SP.fPink); set(10, 10, SP.fPink); }
    });
  });
}

export function boatSprite(vert) {
  return memo('boat' + vert, () => {
    const W = 22, H = 7, rows = [];
    for (let x = 0; x < W; x++) {
      const half = Math.min(2, Math.floor(Math.min(x, W - 1 - x) / 3));
      for (let y = 3 - half; y <= 3 + half; y++) rows.push([x, y, y === 3 + half ? SP.hullD : SP.hull]);
    }
    for (const ox of [6, 11, 16]) { rows.push([ox, 0, SP.oar], [ox, 1, SP.oar], [ox, 5, SP.oar], [ox, 6, SP.oar], [ox, 3, '#e8524a']); }
    return make(vert ? H : W, vert ? W : H, (set) => { for (const [x, y, c] of rows) vert ? set(y, x, c) : set(x, y, c); });
  });
}

// Macizo de flores (un regalo para Konstanza: hay flores en todos los parques).
export function flowerbed(wpx, hpx, seed, round = true) {
  return memo(`fb:${wpx}:${hpx}:${seed}:${round}`, () => {
    const r = rng(seed);
    const pal = [[SP.fPink, SP.fWhite], [SP.fYel, SP.fRed], [SP.fLila, SP.fPink], [SP.fRed, SP.fYel], [SP.fWhite, SP.fLila]][seed % 5];
    return make(wpx, hpx, (set) => {
      for (let y = 0; y < hpx; y++) for (let x = 0; x < wpx; x++) {
        const dx = (x + 0.5) / wpx * 2 - 1, dy = (y + 0.5) / hpx * 2 - 1;
        const d = round ? dx * dx + dy * dy : Math.max(Math.abs(dx), Math.abs(dy)) ** 2;
        if (d > 1) continue;
        const edge = d > 0.72;
        let c = edge ? '#2e5a22' : SP.soil;
        if (!edge) {
          const v = r();
          if (v < 0.38) c = '#3a6a28';
          if (v < 0.5 && (x + y * 2) % 3 === 0) c = pal[0];
          else if (v > 0.82) c = pal[1];
        }
        set(x, y, c);
      }
    });
  });
}

export const SPRITE_COLORS = Object.values(SP).concat(CAR_COLORS.flat());

// ---------- Obstáculos de pista (los usa la simulación: chocar, romper, saltar) ----------
// obstacleSprite(kind, broken) → lienzo a 6 px por metro, centrado en el objeto, con borde oscuro.
// kinds: 'crate' (caja 2×2 m), 'barrels' (tres tambores), 'cones' (cono 1 m), 'hay' (fardo redondo 2,4 m).
const OB = {
  wood: '#c8843c', woodHi: '#eaa65a', woodD: '#8a5424', nail: '#5a3a1e',
  bar: '#2f7fd8', barHi: '#6eb0ff', barD: '#1a4a8a', barTop: '#9cc8ff', barBand: '#f2f2e6',
  cone: '#ff7a1a', coneHi: '#ffb060', coneD: '#c04a08', coneW: '#fff6e6', base: '#2a2a2a',
  hay: '#e8c048', hayHi: '#ffe48a', hayD: '#b08a26', hayS: '#8a6a1a', ink: '#1c140c',
};
export function obstacleSprite(kind, broken = false) {
  return memo(`ob|${kind}|${broken ? 1 : 0}`, () => {
    if (kind === 'crate') {
      if (broken) return make(18, 16, (set) => {
        const plank = (x, y, l, vert) => { for (let k = 0; k < l; k++) { const X = vert ? x : x + k, Y = vert ? y + k : y; set(X, Y, OB.woodHi); set(vert ? X + 1 : X, vert ? Y : Y + 1, OB.wood); set(vert ? X + 2 : X, vert ? Y : Y + 2, OB.woodD); } };
        plank(1, 2, 9, false); plank(8, 9, 9, false); plank(3, 7, 8, true); plank(13, 1, 7, true); set(5, 3, OB.nail); set(12, 10, OB.nail);
      });
      return make(14, 14, (set) => {
        for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
          const e = x === 0 || y === 0 || x === 13 || y === 13;
          const frame = x <= 2 || y <= 2 || x >= 11 || y >= 11;
          const diag = Math.abs(x - y) <= 1;
          let c = e ? OB.ink : frame ? (x <= 2 || y <= 2 ? OB.woodHi : OB.woodD) : diag ? OB.woodHi : ((y >> 1) % 2 ? OB.wood : OB.woodD);
          if (!e && frame && (x === 1 || x === 12) && (y === 1 || y === 12)) c = OB.nail;
          set(x, y, c);
        }
      });
    }
    if (kind === 'barrels') {
      const drum = (set, cx, cy, r, dent) => {
        for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
          const d = Math.hypot(x + (dent && x > 0 ? 1 : 0), y);
          if (d > r + 0.6) continue;
          const lit = x * -0.62 + y * -0.78;
          let c = d > r - 0.4 ? OB.ink : d > r - 1.3 ? (lit > -1 ? OB.barHi : OB.bar) : d > r - 2 ? OB.barD : lit > 0.8 ? OB.barTop : OB.bar;
          if ((x === -1 && y === -1) || (x === 1 && y === 1)) c = OB.barBand; // tapones
          set(cx + x, cy + y, c);
        }
      };
      if (broken) return make(20, 14, (set) => { drum(set, 5, 7, 4, true); drum(set, 14, 6, 4, true); });
      return make(16, 15, (set) => { drum(set, 4, 4, 4, false); drum(set, 11, 4, 4, false); drum(set, 8, 10, 4, false); });
    }
    if (kind === 'cones') {
      if (broken) return make(10, 8, (set) => {
        for (let x = 0; x < 9; x++) for (let y = 0; y < 7; y++) {
          const w = 0.5 + x * 0.36, cy = 3.5;
          if (Math.abs(y - cy) > w) continue;
          const c = Math.abs(y - cy) > w - 0.8 ? OB.ink : x > 3 && x < 6 ? OB.coneW : y < cy ? OB.coneHi : OB.cone;
          set(x, y, c);
        }
        for (let y = 0; y < 8; y++) set(9, y, OB.base);
      });
      return make(9, 9, (set) => {
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
          const ax = Math.abs(x - 4), ay = Math.abs(y - 4);
          if (ax + ay > 6 || ax > 4 || ay > 4) continue;
          const d = Math.hypot(x - 4, y - 4);
          const c = ax === 4 || ay === 4 || ax + ay === 6 ? OB.base : d < 1.2 ? OB.coneHi : d < 2.2 ? OB.coneW : x + y < 8 ? OB.coneHi : OB.cone;
          set(x, y, c);
        }
      });
    }
    // fardo de paja redondo
    if (broken) return make(20, 18, (set) => {
      const r = rng(77);
      for (let k = 0; k < 90; k++) { const x = r() * 20, y = r() * 18, l = 1 + r() * 3; for (let j = 0; j < l; j++) set(x + j, y + j * (r() < 0.5 ? 0 : 1), r() < 0.5 ? OB.hay : r() < 0.6 ? OB.hayHi : OB.hayD); }
    });
    return make(16, 16, (set) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy);
        if (d > 7.6) continue;
        const sw = Math.sin(Math.atan2(dy, dx) * 1 + d * 1.3);
        const lit = dx * -0.62 + dy * -0.78;
        const c = d > 6.8 ? OB.ink : sw > 0.75 ? OB.hayS : lit > 2.5 ? OB.hayHi : lit < -3 ? OB.hayD : OB.hay;
        set(x, y, c);
      }
    });
  });
}
