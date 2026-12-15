// Vida decorativa del mapa (sin choque): destellos en el agua, gaviotas, botes que se mecen, lobos marinos,
// banderas, el tren de la costa y los carros del ascensor. Lee world.ambient:
//   water:  [[x0, y0, x1, y1]]           zonas de agua con destellos
//   gulls:  [{ x0, y0, x1, y1, n }]      bandadas que planean en esa zona
//   boats:  [{ x, y, a, v, kind }]       kind: 'lancha' | 'fishing' | 'sail'
//   lions:  [[x, y]]                     lobos marinos sobre una boya
//   flags:  [{ x, y, c }]                c: 'cl'
//   trains: [{ pts: [[x, y], [x, y]], period, cars, len }]
//   lifts:  [{ a: [x, y], b: [x, y], period }]   dos carros que suben y bajan contrapesados
//   turtles: [[x, y]]                    tortugas marinas que nadan en círculos
//   falls:  [{ x, y, w, h }]             cascada con chorros que caen
//   petals: [{ x0, y0, x1, y1, n }]      pétalos de cerezo que caen girando en esa zona
//   wheel:  { x, y, R, period }          rueda gigante con cabinas de colores que gira
//   trains[].color: 'yamanote' para el tren verde de Tokio (por defecto el azul y rojo de la costa)
// Si el mundo trae world.isWater(x, y), los destellos lo usan en vez de las zonas rectangulares.
// Todo se dibuja con sprites de Phaser a 6 px por metro y se oculta lejos de las cámaras.
import { PXM } from '../config.js';
import { make, shade, tint, VC } from '../gfx/worldsprites.js';
import { rng } from '../util.js';

const S = 1 / PXM;

function tex(scene, key, draw) {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, draw());
  return key;
}

function gullCanvas(f) {
  return make(11, 9, (set) => {
    const up = f === 0;
    for (let x = 0; x < 11; x++) {
      const t = Math.abs(x - 5);
      const y = up ? 4 - Math.min(t, 3) + (t > 3 ? 1 : 0) : 4 + (t > 1 ? 1 : 0) - (t > 4 ? 1 : 0);
      set(x, y, t > 3 ? '#4a4a5a' : '#ffffff');
      if (t < 3) set(x, y + 1, '#dfe6ee');
    }
    set(5, 2, '#ffffff'); set(5, 3, '#ffffff'); set(5, 5, '#ffffff'); set(5, 6, '#c8d0d8'); set(5, 1, '#ffb030');
  });
}
function sparkleCanvas(f) {
  return make(5, 5, (set) => {
    set(2, 2, '#ffffff');
    if (f > 0) { set(1, 2, '#e9fdff'); set(3, 2, '#e9fdff'); set(2, 1, '#e9fdff'); set(2, 3, '#e9fdff'); }
    if (f > 1) { set(0, 2, '#bff4ff'); set(4, 2, '#bff4ff'); set(2, 0, '#bff4ff'); set(2, 4, '#bff4ff'); }
  });
}
function boatCanvas(kind, v) {
  const cols = [VC.red, VC.blue, VC.yellow, VC.green, VC.orange, VC.teal];
  const c = cols[v % cols.length];
  if (kind === 'sail') {
    return make(40, 26, (set) => {
      for (let x = 2; x < 38; x++) { const hw = Math.round(5 * Math.sin(Math.min(1, (x - 2) / 30) * Math.PI * 0.5) * (x > 32 ? (38 - x) / 6 : 1)); for (let y = 13 - hw; y <= 13 + hw; y++) set(x, y, Math.abs(y - 13) === hw ? '#c8d0d8' : '#ffffff'); }
      for (let x = 10; x < 30; x++) for (let y = 13; y < 13 + Math.round((30 - x) * 0.55); y++) set(x, y - (y > 13 ? 0 : 0) - 10 + (y - 13) * 0 + 10, y === 13 ? '#5a6476' : (x + y) % 5 ? '#fff6e0' : '#ffe6b0');
      for (let x = 10; x < 31; x++) set(x, 13, '#5a6476');
    });
  }
  if (kind === 'fishing') {
    return make(36, 14, (set) => {
      for (let x = 0; x < 36; x++) { const hw = Math.round(6 * Math.sin(Math.min(1, x / 26) * Math.PI * 0.5) * (x > 30 ? (36 - x) / 6 : 1)); for (let y = 7 - hw; y <= 7 + hw; y++) set(x, y, Math.abs(y - 7) >= hw - 1 ? (y < 7 ? tint(c, 0.35) : shade(c)) : '#ffffff'); }
      for (let x = 12; x < 20; x++) for (let y = 4; y < 10; y++) set(x, y, y === 4 ? '#ffffff' : '#e0e6ee');
      set(16, 6, VC.glassD); set(17, 6, VC.glassD);
      for (let x = 4; x < 10; x++) set(x, 7, '#8a6a40');
      set(24, 7, '#ff3a4a');
    });
  }
  // lancha de paseo del Muelle Prat: casco de color y toldo a rayas
  return make(34, 13, (set) => {
    for (let x = 0; x < 34; x++) { const hw = Math.round(5.5 * Math.sin(Math.min(1, x / 24) * Math.PI * 0.5) * (x > 28 ? (34 - x) / 6 : 1)); for (let y = 6 - hw; y <= 6 + hw; y++) set(x, y, Math.abs(y - 6) >= hw ? (y < 6 ? tint(c, 0.3) : shade(c)) : c); }
    for (let x = 6; x < 24; x++) for (let y = 3; y < 10; y++) set(x, y, Math.floor(x / 2) % 2 ? '#ffffff' : c);
    for (let x = 6; x < 24; x++) { set(x, 3, '#ffffff'); }
  });
}
function lionCanvas(f) {
  return make(16, 16, (set) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 7.5) set(x, y, d > 6.5 ? '#c84a3a' : (x + y) % 6 === 0 ? '#ffffff' : '#ef3e4a'); }
    const lx = f ? 9 : 7;
    for (let y = 3; y < 12; y++) for (let x = lx - 2; x < lx + 3; x++) if (Math.hypot((x - lx) * 1.4, y - 7) < 4.5) set(x, y, y < 6 ? '#8a5a3a' : '#6a4228');
    set(lx, 2, '#5a3a22'); set(lx - 1, 3, '#2a1a10'); set(lx + 1, 3, '#2a1a10');
  });
}
function flagCanvas(f) {
  return make(12, 8, (set) => {
    for (let x = 0; x < 12; x++) {
      const dy = Math.round(Math.sin(x * 0.7 + f * Math.PI) * 0.8);
      for (let y = 0; y < 8; y++) {
        const yy = y + dy;
        let c = y < 4 ? (x < 4 ? '#2552b8' : '#ffffff') : '#ef3e4a';
        if (x < 4 && y < 4 && x === 1 && y === 1) c = '#ffffff';
        set(x, yy, c);
      }
    }
    for (let y = 0; y < 8; y++) set(0, y, '#5a5a6a');
  });
}
function trainCanvas(len, color) {
  const W = Math.round(len * PXM), H = 18;
  const [s1, s2] = color === 'yamanote' ? ['#2fa84a', '#9ae64a'] : ['#2552b8', '#ef3e4a'];
  return make(W, H, (set) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let c = '#f4f6fa';
      if (y === 0 || y === H - 1 || x === 0 || x === W - 1) c = '#8a94a4';
      else if (y === 3 || y === H - 4) c = s1;
      else if (y === 4 || y === H - 5) c = s2;
      if (x % 24 === 10 && y > 5 && y < H - 6) c = '#bfeaff';
      if ((x < 4 || x > W - 5) && y > 3 && y < H - 4) c = VC.glassD;
      set(x, y, c);
    }
    for (let x = 30; x < W - 30; x += 48) for (let k = 0; k < 6; k++) set(x + k, H / 2, '#2a2238'); // pantógrafos
  });
}
function turtleCanvas(f) {
  return make(13, 15, (set) => {
    const fl = f ? 1 : 0;
    for (const [x, y] of [[1 - fl, 3 + fl], [11 + fl, 3 + fl], [2 + fl, 11 - fl], [10 - fl, 11 - fl]]) { set(x, y, '#5aa06a'); set(x + (x < 6 ? 1 : -1), y, '#5aa06a'); }
    for (let y = 0; y < 3; y++) for (let x = 5; x < 8; x++) set(x, y, '#6ab87a');
    set(5, 0, '#2a2238'); set(7, 0, '#2a2238');
    for (let y = 3; y < 13; y++) for (let x = 2; x < 11; x++) {
      const d = Math.hypot((x - 6) / 4.5, (y - 7.8) / 5);
      if (d > 1) continue;
      set(x, y, d > 0.82 ? '#3a6a3a' : (x + y) % 4 === 0 ? '#c8a04a' : x + y < 11 ? '#9ac85a' : '#6aa04a');
    }
  });
}
function fallsCanvas(w, h, f) {
  const W = Math.round(w * PXM), H = Math.round(h * PXM);
  return make(W, H, (set) => {
    for (let x = 0; x < W; x += 2) for (let y = 0; y < H; y++) {
      const k = (y + f * 4 + (x * 7) % 11) % 12;
      if (k < 5) set(x, y, k < 2 ? '#ffffff' : '#bff8ff', 200);
    }
  });
}
function petalCanvas(f) {
  return make(3, 3, (set) => {
    if (f === 0) { set(0, 1, '#ffc8da'); set(1, 1, '#ffffff'); set(2, 1, '#ff9ec0'); }
    else if (f === 1) { set(1, 0, '#ffc8da'); set(1, 1, '#ffe4ee'); set(1, 2, '#ff9ec0'); }
    else { set(0, 0, '#ffc8da'); set(1, 1, '#ffffff'); set(2, 2, '#ff9ec0'); }
  });
}
// Rueda gigante vista de frente: aro blanco con rayos y cabinas de colores (las cabinas giran aparte).
function wheelCanvas(R) {
  const P = Math.round(R * PXM), S = 2 * P + 6, c = S / 2;
  return make(S, S, (set) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
      if (Math.abs(d - P) < 1.6) set(x, y, d > P ? '#c8d2e0' : '#ffffff');
      else if (Math.abs(d - P * 0.92) < 0.8) set(x, y, '#ff7eb6');
    }
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; for (let r = 4; r < P * 0.92; r += 0.5) set(c + Math.cos(a) * r, c + Math.sin(a) * r, k % 2 ? '#e8eef6' : '#ffffff'); }
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < 4.5) set(c + x, c + y, Math.hypot(x, y) < 2 ? '#ffd23f' : '#9aa6b8');
  });
}
function cabinCanvas(i) {
  const col = ['#ff7eb6', '#3ae0ff', '#ffd23f', '#7cff6a', '#ff8a3d', '#b892ff'][i % 6];
  return make(7, 8, (set) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 7; x++) { const d = Math.hypot((x - 3) / 3.5, (y - 4) / 4); if (d <= 1) set(x, y, d > 0.8 ? shade(col) : y > 2 && y < 5 && x > 0 && x < 6 ? '#bfeaff' : col); }
  });
}
function liftCanvas() {
  return make(18, 24, (set) => {
    for (let y = 0; y < 24; y++) for (let x = 0; x < 18; x++) {
      let c = '#ffd23f';
      if (y < 3 || y > 20) c = '#ef3e4a';
      if (x === 0 || x === 17 || y === 0 || y === 23) c = '#8a3a2a';
      if (y > 4 && y < 19 && x > 2 && x < 15 && (y - 5) % 5 < 3 && (x - 3) % 6 < 4) c = '#bfeaff';
      set(x, y, c);
    }
  });
}

export class Ambient {
  constructor(scene, world) {
    this.scene = scene;
    const A = world.ambient || {};
    this.A = A;
    this.waterFn = world.isWater || null;
    const r = rng(9911);
    this.r = r;
    for (let f = 0; f < 2; f++) tex(scene, 'amb-gull' + f, () => gullCanvas(f));
    for (let f = 0; f < 3; f++) tex(scene, 'amb-spark' + f, () => sparkleCanvas(f));
    for (let f = 0; f < 2; f++) { tex(scene, 'amb-lion' + f, () => lionCanvas(f)); tex(scene, 'amb-flag' + f, () => flagCanvas(f)); }
    const add = (x, y, key, depth) => scene.add.image(x, y, key).setScale(S).setDepth(depth);

    // Destellos: un grupo fijo que se reubica alrededor de cada cámara sobre el agua.
    this.sparks = [];
    if ((A.water && A.water.length) || this.waterFn) for (let i = 0; i < 70; i++) this.sparks.push({ img: add(0, 0, 'amb-spark0', 0.5).setVisible(false), t: r() * 3, x: 0, y: 0 });
    // Gaviotas
    this.gulls = [];
    for (const g of A.gulls || []) for (let i = 0; i < g.n; i++) {
      const x = g.x0 + r() * (g.x1 - g.x0), y = g.y0 + r() * (g.y1 - g.y0);
      this.gulls.push({ g, x, y, a: r() * Math.PI * 2, w: (r() - 0.5) * 0.5, ph: r() * 6, sp: 6 + r() * 5,
        sh: add(x, y, 'amb-gull0', 2.5).setTint(0x000000).setAlpha(0.22), img: add(x, y, 'amb-gull0', 8.5) });
    }
    // Botes
    this.boats = (A.boats || []).map((b, i) => {
      const key = tex(scene, `amb-boat-${b.kind}-${b.v % 6}`, () => boatCanvas(b.kind, b.v));
      return { ...b, ph: i * 1.7, img: add(b.x, b.y, key, 0.8).setRotation(b.a) };
    });
    this.lions = (A.lions || []).map(([x, y], i) => ({ x, y, ph: i * 2.3, img: add(x, y, 'amb-lion0', 0.9) }));
    this.flags = (A.flags || []).map((f, i) => ({ ...f, ph: i, img: add(f.x, f.y, 'amb-flag0', 7.5).setOrigin(0, 0.5) }));
    this.trains = (A.trains || []).map((t, i) => {
      const key = tex(scene, 'amb-train' + t.len + (t.color || ''), () => trainCanvas(t.len, t.color));
      const cars = [];
      for (let k = 0; k < (t.cars || 2); k++) cars.push(add(0, 0, key, 2.6));
      return { ...t, ph: i * 0.37, cars };
    });
    tex(scene, 'amb-lift', liftCanvas);
    this.lifts = (A.lifts || []).map((l) => ({ ...l, c1: add(l.a[0], l.a[1], 'amb-lift', 2.6), c2: add(l.b[0], l.b[1], 'amb-lift', 2.6) }));
    for (let f = 0; f < 2; f++) tex(scene, 'amb-turtle' + f, () => turtleCanvas(f));
    this.turtles = (A.turtles || []).map(([x, y], i) => ({ x0: x, y0: y, ph: i * 1.9, r: 5 + (i % 3) * 3, img: add(x, y, 'amb-turtle0', 0.7) }));
    for (let f = 0; f < 3; f++) tex(scene, 'amb-petal' + f, () => petalCanvas(f));
    this.petals = [];
    for (const z of A.petals || []) for (let i = 0; i < z.n; i++) {
      const x = z.x0 + r() * (z.x1 - z.x0), y = z.y0 + r() * (z.y1 - z.y0);
      this.petals.push({ z, x, y, ph: r() * 6, sp: 1.5 + r() * 2, img: add(x, y, 'amb-petal0', 8.2) });
    }
    this.wheel = null;
    if (A.wheel) {
      const W = A.wheel;
      const key = tex(scene, 'amb-wheel' + W.R, () => wheelCanvas(W.R));
      const cabins = [];
      for (let k = 0; k < 16; k++) cabins.push(add(W.x, W.y, tex(scene, 'amb-cabin' + (k % 6), () => cabinCanvas(k)), 8.4));
      this.wheel = { ...W, img: add(W.x, W.y, key, 8.3), cabins };
    }
    this.falls = (A.falls || []).map((fa, i) => {
      for (let f = 0; f < 3; f++) tex(scene, `amb-falls${i}-${f}`, () => fallsCanvas(fa.w, fa.h, f));
      return { i, img: add(fa.x, fa.y, `amb-falls${i}-0`, 2.7).setAlpha(0.85) };
    });
  }

  inWater(x, y) { if (this.waterFn) return this.waterFn(x, y); for (const [a, b, c, d] of this.A.water) if (x > a && x < c && y > b && y < d) return true; return false; }

  update(time, dt, views) {
    const t = time / 1000;
    // destellos cerca de las cámaras
    if (this.sparks.length) {
      const per = Math.floor(this.sparks.length / Math.max(1, views.length));
      this.sparks.forEach((s, i) => {
        const v = views[Math.min(views.length - 1, Math.floor(i / per))];
        s.t -= dt;
        if (s.t <= 0) {
          s.t = 0.5 + this.r() * 0.9;
          const R = 60;
          s.x = v.cx + (this.r() - 0.5) * 2 * R; s.y = v.cy + (this.r() - 0.5) * 2 * R;
          s.on = this.inWater(s.x, s.y);
          s.img.setPosition(Math.round(s.x * PXM) / PXM, Math.round(s.y * PXM) / PXM).setVisible(s.on);
        }
        if (s.on) { const k = s.t * 4; s.img.setTexture('amb-spark' + (k > 2.4 ? 0 : k > 1.2 ? 2 : k > 0.5 ? 1 : 0)); }
      });
    }
    for (const g of this.gulls) {
      g.a += g.w * dt + Math.sin(t * 0.4 + g.ph) * 0.4 * dt;
      g.x += Math.cos(g.a) * g.sp * dt; g.y += Math.sin(g.a) * g.sp * dt;
      const z = g.g;
      if (g.x < z.x0 || g.x > z.x1 || g.y < z.y0 || g.y > z.y1) { g.a += Math.PI * dt * 1.5; g.x = Math.max(z.x0 - 5, Math.min(z.x1 + 5, g.x)); g.y = Math.max(z.y0 - 5, Math.min(z.y1 + 5, g.y)); }
      const fr = Math.sin(t * 7 + g.ph) > 0.2 ? 0 : 1;
      g.img.setPosition(g.x, g.y).setRotation(g.a + Math.PI / 2).setTexture('amb-gull' + fr);
      g.sh.setPosition(g.x + 5, g.y + 4).setRotation(g.a + Math.PI / 2).setTexture('amb-gull' + fr);
    }
    for (const b of this.boats) {
      const bob = Math.sin(t * 1.3 + b.ph);
      b.img.setRotation(b.a + bob * 0.06).setPosition(b.x + Math.sin(t * 0.3 + b.ph) * 0.6, b.y + bob * 0.25);
    }
    for (const l of this.lions) l.img.setTexture('amb-lion' + (Math.sin(t * 0.8 + l.ph) > 0.6 ? 1 : 0)).setRotation(Math.sin(t * 1.1 + l.ph) * 0.12);
    for (const f of this.flags) f.img.setTexture('amb-flag' + (Math.floor(t * 5 + f.ph) % 2));
    for (const tr of this.trains) {
      const [[ax, ay], [bx, by]] = tr.pts;
      const L = Math.hypot(bx - ax, by - ay), u = ((t / tr.period + tr.ph) % 1);
      // ida y vuelta: la mitad del periodo hacia el oriente, la otra mitad de regreso
      const dir = u < 0.5 ? 1 : -1, p = u < 0.5 ? u * 2 : 2 - u * 2;
      const head = p * (L + tr.len * tr.cars * 2) - tr.len * tr.cars;
      tr.cars.forEach((c, k) => {
        const s = head - dir * k * (tr.len + 0.8) * (dir > 0 ? 1 : 1);
        const x = ax + ((bx - ax) * s) / L, y = ay + ((by - ay) * s) / L;
        c.setPosition(x, y).setRotation(Math.atan2(by - ay, bx - ax) + (dir > 0 ? 0 : Math.PI)).setVisible(s > -tr.len && s < L + tr.len);
      });
    }
    for (const tu of this.turtles) {
      const a = t * 0.08 + tu.ph, x = tu.x0 + Math.cos(a) * tu.r * 3, y = tu.y0 + Math.sin(a) * tu.r * 2;
      tu.img.setPosition(x, y).setRotation(a + Math.PI).setTexture('amb-turtle' + (Math.sin(t * 3 + tu.ph) > 0 ? 1 : 0));
    }
    for (const fa of this.falls) fa.img.setTexture(`amb-falls${fa.i}-${Math.floor(t * 8) % 3}`);
    for (const p of this.petals) {
      // caen en diagonal con el viento, se mecen y reaparecen arriba de la zona
      p.x += (1.2 + Math.sin(t * 1.3 + p.ph) * 1.4) * dt; p.y += p.sp * dt;
      const z = p.z;
      if (p.y > z.y1) p.y = z.y0; if (p.x > z.x1) p.x = z.x0;
      p.img.setPosition(p.x, p.y).setTexture('amb-petal' + (Math.floor(t * 3 + p.ph) % 3));
    }
    if (this.wheel) {
      const W = this.wheel, a = (t / W.period) * Math.PI * 2;
      W.img.setRotation(a);
      W.cabins.forEach((c, k) => { const b = a + (k / W.cabins.length) * Math.PI * 2; c.setPosition(W.x + Math.cos(b) * W.R, W.y + Math.sin(b) * W.R); });
    }
    for (const l of this.lifts) {
      const u = (Math.sin((t / l.period) * Math.PI * 2) + 1) / 2;
      l.c1.setPosition(l.a[0] - 1.3 + (l.b[0] - l.a[0]) * u, l.a[1] + (l.b[1] - l.a[1]) * u);
      l.c2.setPosition(l.a[0] + 1.3 + (l.b[0] - l.a[0]) * (1 - u), l.a[1] + (l.b[1] - l.a[1]) * (1 - u));
    }
  }

  destroy() {
    const all = [...this.sparks.map((s) => s.img), ...this.gulls.flatMap((g) => [g.img, g.sh]), ...this.boats.map((b) => b.img), ...this.lions.map((l) => l.img), ...this.flags.map((f) => f.img), ...this.trains.flatMap((t) => t.cars), ...this.lifts.flatMap((l) => [l.c1, l.c2]), ...this.turtles.map((tu) => tu.img), ...this.falls.map((fa) => fa.img), ...this.petals.map((p) => p.img), ...(this.wheel ? [this.wheel.img, ...this.wheel.cabins] : [])];
    for (const o of all) o.destroy();
  }
}
