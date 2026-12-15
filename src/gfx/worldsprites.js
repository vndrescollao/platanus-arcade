// Sprites de pixel art para los mundos nuevos (Valparaíso, isla...): vista cenital, luz del noroeste,
// 6 px por metro. Cada sprite se genera una vez y queda en caché.
import { rng } from '../util.js';

const cache = new Map();
const rgbCache = new Map();
export const rgb = (c) => { let v = rgbCache.get(c); if (!v) { v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; rgbCache.set(c, v); } return v; };
export const memo = (key, f) => { let v = cache.get(key); if (!v) { v = f(); cache.set(key, v); } return v; };

// Lienzo de píxeles escrito directo en ImageData. set(x, y, '#rrggbb' | null)
export function make(w, h, fn) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, w | 0); cv.height = Math.max(1, h | 0);
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(cv.width, cv.height), d = img.data;
  const set = (x, y, c, a = 255) => {
    x = Math.floor(x); y = Math.floor(y);
    if (!c || x < 0 || y < 0 || x >= cv.width || y >= cv.height) return;
    const [r, g, b] = rgb(c), i = (y * cv.width + x) * 4;
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
  };
  const get = (x, y) => { const i = (y * cv.width + x) * 4; return d[i + 3] ? [d[i], d[i + 1], d[i + 2]] : null; };
  fn(set, get);
  ctx.putImageData(img, 0, 0);
  return cv;
}

// Rota un lienzo en múltiplos de 90° (0..3).
export function rot90(cv, q) {
  q = ((q % 4) + 4) % 4;
  if (!q) return cv;
  const o = document.createElement('canvas');
  o.width = q % 2 ? cv.height : cv.width; o.height = q % 2 ? cv.width : cv.height;
  const c = o.getContext('2d');
  c.translate(o.width / 2, o.height / 2); c.rotate((q * Math.PI) / 2); c.drawImage(cv, -cv.width / 2, -cv.height / 2);
  return o;
}

export const VC = {
  ink: '#2a2238', inkSoft: '#4a3f5c', white: '#fffdf4', cream: '#fff1d6',
  red: '#ef3e4a', redD: '#b02434', orange: '#ff8a3d', yellow: '#ffd23f', yellowD: '#e0a422', green: '#2ec27e', greenD: '#1a8a5a',
  teal: '#2ec4b6', blue: '#3a86ff', blueD: '#2552b8', sky: '#8fd3ff', pink: '#ff7eb6', pinkD: '#d44a8a', lilac: '#b892ff', brown: '#9a5b34', brownD: '#6a3a1e',
  wood: '#c98a52', woodD: '#8f5a30', woodL: '#e6b07a', steel: '#9aa9b8', steelD: '#5e6c7c', glass: '#bfeaff', glassD: '#5aa6cc', tire: '#20202a',
  skin: ['#f6d2b4', '#e2b08a', '#c68a5e', '#8e5a3a'], hair: ['#2a1c14', '#5a3a22', '#a8743c', '#e8c070', '#1c1c24', '#c85a3a'],
};

// ---------- Mobiliario urbano ----------
export function lamp2Sprite() {
  // Farol de fierro fundido con dos faroles (vista cenital): base, brazo y luces cálidas.
  return memo('lamp2', () => make(7, 7, (set) => {
    set(3, 3, VC.ink); set(2, 3, '#3a3a4a'); set(4, 3, '#3a3a4a'); set(3, 2, '#3a3a4a');
    set(1, 3, '#fff2b0'); set(5, 3, '#fff2b0'); set(0, 3, '#ffd86a'); set(6, 3, '#ffd86a');
    set(1, 2, '#ffe890'); set(5, 2, '#ffe890');
  }));
}

export function bollardSprite() {
  return memo('bollard', () => make(5, 5, (set) => {
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const d = (x - 2) ** 2 + (y - 2) ** 2; if (d <= 4) set(x, y, d <= 1 ? '#5a5a6a' : x + y < 4 ? '#3a3a48' : '#24242e'); }
    set(1, 1, '#8a8a9a');
  }));
}

export function benchSprite() {
  return memo('bench', () => make(12, 5, (set) => {
    for (let x = 0; x < 12; x++) { set(x, 0, VC.woodL); set(x, 1, VC.wood); set(x, 2, VC.woodL); set(x, 3, VC.wood); set(x, 4, VC.woodD); }
    for (const x of [1, 10]) for (let y = 0; y < 5; y++) set(x, y, '#3a3a48');
  }));
}

// Toldo de tienda a rayas que sale sobre la vereda (up = la tienda está al norte).
const AWN = [[VC.red, VC.white], [VC.green, VC.white], [VC.blue, VC.white], [VC.yellow, VC.orange], [VC.pink, VC.white], [VC.teal, VC.cream], [VC.orange, VC.cream], [VC.lilac, VC.white]];
export function awningSprite(c, up) {
  return memo(`awn:${c}:${up}`, () => {
    const [a, b] = AWN[c % AWN.length];
    const W = 24, H = 9;
    return make(W, H, (set) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const yy = up ? y : H - 1 - y; // borde con flecos del lado de la calle
        let col = Math.floor(x / 3) % 2 ? a : b;
        if (yy === H - 1) col = x % 2 ? a : null;
        else if (yy === H - 2) col = Math.floor(x / 3) % 2 ? shade(a) : shade(b);
        if (yy === 0) col = shade(a);
        set(x, y, col);
      }
    });
  });
}
function shade(h) { const [r, g, b] = rgb(h); const k = 0.78; return '#' + [r, g, b].map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join(''); }
function tint(h, k) { const [r, g, b] = rgb(h); return '#' + [r, g, b].map((v) => Math.min(255, Math.round(v + (255 - v) * k)).toString(16).padStart(2, '0')).join(''); }
export { shade, tint };

// Carrito de comida (sopaipillas, maní, mote con huesillo) con quitasol.
export function cartSprite(c) {
  return memo('cart' + c, () => {
    const um = [[VC.red, VC.white], [VC.yellow, VC.red], [VC.blue, VC.yellow], [VC.green, VC.yellow], [VC.pink, VC.white]][c % 5];
    return make(15, 15, (set) => {
      for (let y = 4; y < 12; y++) for (let x = 2; x < 13; x++) set(x, y, y === 4 || x === 2 ? '#d8d8e0' : y === 11 || x === 12 ? '#7a7a88' : '#b8b8c8');
      for (let x = 3; x < 12; x += 2) set(x, 6, VC.orange);
      // quitasol (círculo con gajos)
      for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
        const dx = x - 6.5, dy = y - 6.5, d = Math.hypot(dx, dy);
        if (d > 6.6) continue;
        const seg = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 8) % 2;
        set(x, y, d > 5.8 ? shade(um[seg]) : (dx + dy < -3 ? tint(um[seg], 0.25) : um[seg]));
      }
      set(6, 6, '#fff'); set(7, 7, shade(um[0]));
    });
  });
}

export function kioskSprite(c) {
  return memo('kiosk' + c, () => {
    const col = [VC.green, VC.blue, VC.red, VC.orange][c % 4];
    return make(14, 12, (set) => {
      for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) {
        let k = col;
        if (y === 0 || x === 0) k = tint(col, 0.35);
        else if (y === 11 || x === 13) k = shade(col);
        else if ((x + y) % 4 === 0) k = shade(col);
        set(x, y, k);
      }
      // revistas y diarios a la vista
      const mags = [VC.yellow, VC.pink, VC.white, VC.sky, VC.orange];
      for (let x = 2; x < 12; x += 2) { set(x, 9, mags[x % 5]); set(x + 1, 9, mags[(x + 1) % 5]); set(x, 10, mags[(x + 2) % 5]); }
    });
  });
}

export function telescopeSprite() {
  return memo('tele', () => make(5, 5, (set) => { set(2, 2, '#3a3a48'); set(1, 1, '#c8c8d0'); set(0, 0, '#e8e8f0'); set(3, 3, '#5a5a6a'); set(2, 3, '#5a5a6a'); }));
}

// Barrera del acceso al puerto (rojo y blanco).
export function boomSprite() {
  return memo('boom', () => make(60, 7, (set) => {
    for (let x = 0; x < 6; x++) for (let y = 0; y < 7; y++) set(x, y, y === 0 || x === 0 ? '#e0e0e8' : '#9a9aa8');
    for (let x = 6; x < 60; x++) { set(x, 3, Math.floor(x / 5) % 2 ? VC.red : VC.white); set(x, 4, '#2a2a34'); }
  }));
}

// Contenedor refrigerado suelto (con equipo de frío).
export function reeferSprite() {
  return memo('reefer', () => make(15, 36, (set) => {
    for (let y = 0; y < 36; y++) for (let x = 0; x < 15; x++) set(x, y, x === 0 ? '#ffffff' : x === 14 ? '#b8c0c8' : y % 3 === 0 ? '#d0d8e0' : '#eef2f6');
    for (let x = 2; x < 13; x++) for (let y = 31; y < 35; y++) set(x, y, (x + y) % 2 ? '#5a6470' : '#3a4450');
  }));
}

// Bote de pesca artesanal varado en la arena (casco de color, borda blanca).
export function rowboatSprite(c) {
  return memo('rowb' + c, () => {
    const col = [VC.blue, VC.red, VC.yellow, VC.green, VC.orange, VC.teal][c % 6];
    const W = 42, H = 14;
    return make(W, H, (set) => {
      for (let x = 0; x < W; x++) {
        const t = x / (W - 1);
        const half = Math.round(6.2 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5 + (t > 0.8 ? 0 : 0)) * (t > 0.85 ? (1 - t) / 0.15 : 1));
        for (let y = 7 - half; y <= 6 + half; y++) {
          const edge = y === 7 - half || y === 6 + half;
          set(x, y, edge ? (y < 7 ? tint(col, 0.3) : shade(col)) : (Math.abs(y - 6.5) > half - 2 ? VC.white : (x % 9 === 0 ? VC.woodD : VC.wood)));
        }
      }
      for (const x of [12, 22, 31]) for (let y = 3; y < 11; y++) set(x, y, VC.woodD);
    });
  });
}

// Mural callejero sobre un muro de contención (franjas y figuras de colores).
export function muralSprite(seed) {
  return memo('mural' + (seed % 24), () => {
    const r = rng(seed * 97 + 5);
    const pal = [VC.pink, VC.yellow, VC.teal, VC.blue, VC.orange, VC.lilac, VC.green, VC.red];
    const W = 30 + Math.floor(r() * 18), H = 6;
    return make(W, H, (set) => {
      const bg = pal[Math.floor(r() * pal.length)];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) set(x, y, bg);
      for (let k = 0; k < 7; k++) {
        const cx = r() * W, cy = r() * H, rr = 1 + r() * 2.5, col = pal[Math.floor(r() * pal.length)];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - cx) ** 2 + ((y - cy) * 1.6) ** 2 < rr * rr) set(x, y, col);
      }
      for (let x = 0; x < W; x += 1 + Math.floor(r() * 3)) if (r() < 0.3) set(x, 1 + Math.floor(r() * 4), VC.white);
      for (let x = 0; x < W; x++) set(x, H - 1, shade(bg));
    });
  });
}

// Puesto de feria: toldo de color con frutas y verduras a la vista (Mercado Cardonal).
export function stallSprite(c) {
  return memo('stall' + c, () => {
    const col = [VC.red, VC.blue, VC.yellow, VC.green, VC.orange, VC.pink][c % 6];
    const goods = ['#ef3e4a', '#ffd23f', '#2ec27e', '#ff8a3d', '#b892ff', '#7ad04a'];
    const r = rng(c * 31 + 3);
    return make(26, 22, (set) => {
      for (let y = 0; y < 12; y++) for (let x = 0; x < 26; x++) set(x, y, y === 0 ? tint(col, 0.35) : y === 11 ? shade(col) : Math.floor(x / 3) % 2 ? col : '#ffffff');
      for (let y = 12; y < 22; y++) for (let x = 1; x < 25; x++) set(x, y, y === 21 || x === 1 || x === 24 ? VC.woodD : VC.wood);
      for (let y = 13; y < 20; y += 2) for (let x = 3; x < 23; x += 2) { const g = goods[Math.floor(r() * goods.length)]; set(x, y, g); set(x + 1, y, shade(g)); }
    });
  });
}

// ---------- Playa (isla) ----------
// Quitasol redondo a gajos de colores, visto desde arriba, con su sombra corta.
export function umbrellaSprite(c) {
  return memo('umb' + c, () => {
    const pairs = [[VC.red, VC.white], [VC.yellow, VC.orange], [VC.teal, VC.white], [VC.pink, VC.white], [VC.blue, VC.yellow], [VC.green, VC.yellow]];
    const [a, b] = pairs[c % pairs.length];
    const R = 13, S = 2 * R + 3;
    return make(S, S, (set) => {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const dx = x - R - 1, dy = y - R - 1, d = Math.hypot(dx, dy);
        if (d > R + 0.4) continue;
        const seg = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 8) % 2;
        let col = seg ? a : b;
        if (d > R - 1) col = shade(col);
        else if (dx + dy < -R * 0.6) col = tint(col, 0.35);
        set(x, y, col);
      }
      set(R + 1, R + 1, VC.ink); set(R, R, VC.white);
    });
  });
}
// Reposera con toalla de color.
export function chairSprite(c) {
  return memo('chair' + c, () => {
    const col = [VC.pink, VC.teal, VC.yellow, VC.orange, VC.lilac, VC.blue][c % 6];
    return make(9, 16, (set) => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) {
        const edge = x === 0 || x === 8 || y === 0 || y === 15;
        set(x, y, edge ? VC.woodD : y < 5 ? tint(col, 0.25) : (y % 3 === 0 ? shade(col) : col));
      }
      for (let x = 2; x < 7; x++) set(x, 2, VC.white);
    });
  });
}
// Tabla de surf clavada en la arena.
export function surfSprite(c) {
  return memo('surf' + c, () => {
    const col = [VC.yellow, VC.pink, VC.teal, VC.orange, VC.blue, VC.green][c % 6];
    return make(7, 20, (set) => {
      for (let y = 0; y < 20; y++) {
        const hw = Math.round(3 * Math.sin(((y + 0.5) / 20) * Math.PI));
        for (let x = 3 - hw; x <= 3 + hw; x++) set(x, y, x === 3 ? VC.white : x === 3 - hw ? tint(col, 0.4) : x === 3 + hw ? shade(col) : col);
      }
    });
  });
}
// Roca redondeada (costa y selva).
export function rockSprite(s) {
  return memo('rock' + s, () => {
    const r = rng(s * 13 + 7), R = 4 + (s % 4) * 1.5, S = Math.ceil(R * 2 + 3);
    return make(S, S, (set) => {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const dx = x - S / 2, dy = (y - S / 2) * 1.15, d = Math.hypot(dx, dy) / R + (r() - 0.5) * 0.08;
        if (d > 1) continue;
        set(x, y, d > 0.85 ? '#6a6070' : dx + dy < -R * 0.4 ? '#c8bcc0' : '#9a8e98');
      }
    });
  });
}

// ---------- Selva (isla) ----------
// Platanera: hojas anchas y largas que salen del centro, verde lima con la nervadura clara.
export function bananaSprite(v) {
  return memo('banana' + v, () => {
    const r = rng(v * 41 + 9), S = 31, c = 15;
    return make(S, S, (set) => {
      const n = 6 + (v % 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.5, len = 11 + r() * 3;
        for (let s = 1; s < len; s += 0.4) {
          const t = s / len, w = Math.sin(t * Math.PI) * 3.2, nx = -Math.sin(a), ny = Math.cos(a);
          const x = c + Math.cos(a) * s, y = c + Math.sin(a) * s;
          for (let k = -w; k <= w; k += 0.5) {
            const lit = Math.cos(a + Math.PI * 0.75);
            const col = Math.abs(k) < 0.5 ? '#d8f08a' : Math.abs(k) > w - 0.6 ? '#3e8a2e' : lit > 0.2 ? '#9ad84a' : lit > -0.4 ? '#76c23c' : '#5aa632';
            set(x + nx * k, y + ny * k, col);
          }
          if (t > 0.5 && (Math.floor(s * 2) + i) % 5 === 0) set(x + nx * w, y + ny * w, null);
        }
      }
      set(c, c, '#5a7a2a'); set(c + 1, c, '#5a7a2a');
    });
  });
}
// Helecho: frondas finas y oscuras, bajo los árboles.
export function fernSprite(v) {
  return memo('fern' + v, () => {
    const r = rng(v * 59 + 3), S = 19, c = 9;
    return make(S, S, (set) => {
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r() * 0.4, len = 7 + r() * 2;
        for (let s = 0.5; s < len; s += 0.5) {
          const x = c + Math.cos(a) * s, y = c + Math.sin(a) * s, nx = -Math.sin(a), ny = Math.cos(a), w = (1 - s / len) * 2.2;
          set(x, y, '#2f7a3a');
          if (Math.floor(s * 2) % 2 === 0) { set(x + nx * w, y + ny * w, '#4aa04a'); set(x - nx * w, y - ny * w, '#3a8c42'); }
        }
      }
    });
  });
}
// Columna de piedra caída con musgo (ruinas).
export function columnSprite(q) {
  return memo('column' + q, () => {
    const cv = make(24, 9, (set) => {
      for (let x = 0; x < 24; x++) for (let y = 0; y < 9; y++) {
        const end = x < 2 || x > 21;
        let col = y === 0 || y === 8 ? '#7a7464' : y < 3 ? '#d8d0bc' : y > 6 ? '#a49c88' : '#c0b8a2';
        if (end) col = '#8a8270';
        if (x % 6 === 0 && !end) col = '#9a927e';
        if ((x * 7 + y * 3) % 11 === 0) col = '#6aa84a';
        set(x, y, col);
      }
    });
    return rot90(cv, q);
  });
}
// Fogata del caserío con piedras alrededor.
export function fireSprite() {
  return memo('fire', () => make(13, 13, (set) => {
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; set(6 + Math.cos(a) * 5, 6 + Math.sin(a) * 5, '#8a8270'); set(6 + Math.cos(a) * 4.5, 6 + Math.sin(a) * 4.5, '#a49c88'); }
    for (let y = 3; y < 10; y++) for (let x = 3; x < 10; x++) { const d = Math.hypot(x - 6, y - 6); if (d < 3.2) set(x, y, d < 1.2 ? '#fff2a0' : d < 2.2 ? '#ffb030' : '#ef5a2a'); }
    set(4, 8, '#6a4220'); set(8, 4, '#6a4220');
  }));
}
