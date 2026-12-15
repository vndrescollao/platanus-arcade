// Sprites del tránsito y los peatones (los mueve y choca la simulación; aquí sólo el dibujo).
// Vista cenital, 6 px por metro, mirando hacia +x (el frente a la derecha).
import { make, memo, shade, tint, VC } from './worldsprites.js';
import { rng } from '../util.js';

export const VARIANTS = { cars: 10, buses: 3, walkers: 16 };

// Autos: [carrocería, techo especial] — colores alegres, un taxi y un colectivo negro con techo amarillo.
const CARS = [
  ['#ef3e4a'], ['#3a86ff'], ['#ffd23f'], ['#2ec27e'], ['#f4f4f4'], ['#ff8a3d'], ['#b892ff'], ['#2ec4b6'],
  ['#1e1e28', '#ffd23f'], // colectivo
  ['#ff7eb6'],
];

// Auto de ~4,2 x 1,8 m (25 x 11 px).
export function carSprite(variant = 0) {
  return memo('lcar' + (variant % CARS.length), () => {
    const [body, top] = CARS[variant % CARS.length];
    const W = 25, H = 11, hi = tint(body, 0.35), lo = shade(body);
    return make(W, H, (set) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const cut = (x < 2 || x > W - 3) && (y < 1 || y > H - 2);
        if (cut) continue;
        let c = body;
        if (y === 0 || x === 0) c = hi;
        if (y === H - 1 || x === W - 1) c = lo;
        if (x >= 15 && x <= 17 && y >= 2 && y <= H - 3) c = x === 17 ? VC.glassD : VC.glass; // parabrisas
        if (x >= 5 && x <= 6 && y >= 2 && y <= H - 3) c = VC.glassD; // luneta
        if (x >= 7 && x <= 14 && y >= 2 && y <= H - 3) c = top || (y === 2 ? hi : body); // techo
        if (top && x >= 9 && x <= 12 && y >= 4 && y <= 6) c = '#ffffff';
        if (x === W - 1 && (y === 2 || y === H - 3)) c = '#fff6c0'; // focos
        if (x === 0 && (y === 2 || y === H - 3)) c = '#ff3a4a';
        set(x, y, c);
      }
      for (const x of [4, 5, W - 6, W - 5]) { set(x, 0, VC.tire); set(x, H - 1, VC.tire); }
    });
  });
}

// Buses de ~11 x 2,5 m (66 x 15 px): 0 trolebús verde y crema, 1 micro de colores, 2 camión con contenedor.
export function busSprite(variant = 0) {
  return memo('lbus' + (variant % 3), () => {
    const W = 66, H = 15;
    return make(W, H, (set) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let c;
        if (variant === 2) {
          if (x > W - 12) { c = '#ef3e4a'; if (x > W - 4 && y > 2 && y < H - 3) c = VC.glass; if (y === 0 || x === W - 1) c = tint('#ef3e4a', 0.3); }
          else if (x > W - 14) c = '#2a2238';
          else { c = Math.floor(x / 2) % 2 ? '#2a7fd4' : '#3a8fe4'; if (y === 0 || y === H - 1 || x === 0) c = '#1a5aa4'; }
        } else {
          const base = variant === 0 ? '#2e9e6e' : '#f4f4f4';
          c = base;
          if (y === 0 || y === H - 1) c = shade(base);
          if (y >= 3 && y <= H - 4) c = variant === 0 ? '#fff1c8' : '#ffffff';
          if (variant === 1 && (y === 2 || y === H - 3)) c = ['#ef3e4a', '#ffd23f', '#3a86ff'][Math.floor(x / 22) % 3];
          if (x > W - 5 && y > 1 && y < H - 2) c = VC.glass;
          if (x % 12 === 6 && y > 3 && y < H - 4) c = '#bfeaff'; // claraboyas
          if (x === W - 1 && (y === 2 || y === H - 3)) c = '#fff6c0';
        }
        set(x, y, c);
      }
      if (variant === 0) for (let x = 8; x < 44; x++) { set(x, 5, '#2a2238'); set(x, 9, '#2a2238'); } // pértigas del trole
    });
  });
}

// Peatón visto desde arriba (~1,2 m): cabeza, hombros con la ropa, brazos y piernas que se alternan.
// frame 0/1 = paso de caminata; down = caído (tendido, más largo).
export function walkerSprite(variant = 0, frame = 0, down = false) {
  return memo(`walk:${variant % VARIANTS.walkers}:${frame & 1}:${down ? 1 : 0}`, () => {
    const r = rng(variant * 131 + 7);
    const shirts = ['#ef3e4a', '#3a86ff', '#ffd23f', '#2ec27e', '#ff7eb6', '#ff8a3d', '#b892ff', '#2ec4b6', '#f4f4f4', '#2a2238'];
    const shirt = shirts[Math.floor(r() * shirts.length)], pants = ['#2a3a6a', '#4a3a2a', '#2a2238', '#6a6a7a'][Math.floor(r() * 4)];
    const skin = VC.skin[Math.floor(r() * VC.skin.length)], hair = VC.hair[Math.floor(r() * VC.hair.length)];
    const hat = r() < 0.2 ? ['#ffd23f', '#ef3e4a', '#ffffff'][Math.floor(r() * 3)] : null;
    if (down) {
      return make(11, 7, (set) => {
        for (let x = 0; x < 3; x++) for (let y = 2; y < 5; y++) set(x, y, pants);
        for (let x = 3; x < 7; x++) for (let y = 1; y < 6; y++) set(x, y, y === 1 ? tint(shirt, 0.3) : shirt);
        set(4, 0, skin); set(5, 6, skin); // brazos abiertos
        for (let x = 7; x < 10; x++) for (let y = 2; y < 5; y++) set(x, y, hair);
        set(9, 3, skin);
        for (const [x, y] of [[0, 0], [10, 6], [2, 6]]) set(x, y, '#ffe066'); // estrellitas de mareo
      });
    }
    return make(7, 7, (set) => {
      const s = frame & 1 ? 1 : -1;
      // piernas adelante/atrás
      set(3 + s * 2, 2, pants); set(3 - s * 2, 4, pants);
      set(3 + s * 2 + (s > 0 ? 1 : -1), 2, '#2a2238'); set(3 - s * 2 + (s > 0 ? -1 : 1), 4, '#2a2238');
      // hombros
      for (let y = 1; y < 6; y++) { set(2, y, shirt); set(4, y, shade(shirt)); }
      set(3, 1, tint(shirt, 0.3)); set(3, 5, shade(shirt));
      // brazos balanceándose
      set(3 - s, 0, skin); set(3 + s, 6, skin);
      // cabeza
      set(3, 2, hat || hair); set(3, 3, hat || hair); set(3, 4, hat || hair); set(4, 3, hat ? hat : skin);
    });
  });
}
