// Elementos vivos de la pista dentro de la simulación (paso fijo, deterministas con la semilla):
// obstáculos rompibles, tránsito y peatones. El dibujo está en race/fx.js.
import { LIFE } from '../data/life.js';
import { clamp } from '../util.js';

// r: radio (m). slow: factor de velocidad al chocar. dmg: daño. solid: no se rompe (rebota).
export const OBSTACLES = {
  crate: { r: 0.95, slow: 0.82, dmg: 3 },
  barrels: { r: 1.15, slow: 0.72, dmg: 5 },
  cones: { r: 0.4, slow: 0.97, dmg: 0 },
  hay: { r: 1.25, slow: 0.6, dmg: 1 },
};
const RESPAWN = 14; // s

function polyLen(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}
function along(pts, cum, s) {
  const L = cum[cum.length - 1];
  s = clamp(s, 0, L);
  let i = 0;
  while (i < cum.length - 2 && cum[i + 1] < s) i++;
  const seg = cum[i + 1] - cum[i] || 1;
  const t = (s - cum[i]) / seg;
  const a = pts[i], b = pts[i + 1];
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

// Obstáculos por defecto en atajos (si el circuito no trae los suyos): cajas al medio y conos en la entrada.
function defaultObstacles(track) {
  const out = [];
  for (const sc of track.shortcuts) {
    if (sc.glide || sc.p.length < 4) continue;
    const at = (f) => {
      const i = clamp(Math.round((sc.p.length - 1) * f), 1, sc.p.length - 2);
      const a = sc.p[i - 1], b = sc.p[i + 1];
      return { x: sc.p[i][0], y: sc.p[i][1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    };
    const w = Math.min(sc.width, 14);
    const side = (p, off) => ({ x: p.x - Math.sin(p.a) * off, y: p.y + Math.cos(p.a) * off });
    const e = at(0.12);
    for (const s of [-1, 1]) out.push({ kind: 'cones', ...side(e, s * w * 0.42), a: 0 });
    const m = at(0.5);
    const kind = sc.risky ? 'barrels' : 'crate';
    for (const s of [-1, 1]) out.push({ kind, ...side(m, s * w * 0.3), a: (m.a * 180) / Math.PI });
    const q = at(0.78);
    out.push({ kind: 'hay', ...side(q, (sc.risky ? -1 : 1) * w * 0.34), a: (q.a * 180) / Math.PI + 90 });
  }
  return out;
}

// Peatones automáticos en los pasos de cebra del mapa que cruzan la pista.
function zebraWalkers(track) {
  const out = [];
  const half = track.c.width / 2;
  for (const f of track.world.features || []) {
    if (f.type !== 'deco' || f.d !== 'zebra') continue;
    const n = track.nearest(f.x, f.y);
    if (n.d > half) continue;
    const L = (f.len || 12) / 2 + 1.6;
    const pts = f.dir === 'v' ? [[f.x - L, f.y], [f.x + L, f.y]] : [[f.x, f.y - L], [f.x, f.y + L]];
    // Solo si el paso cruza la pista (no si va a lo largo).
    const ca = Math.abs(Math.cos(Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]) - track.dirs[n.i]));
    if (ca > 0.5) continue;
    out.push({ pts, n: 2, s: n.s });
  }
  // Repartidos a lo largo de la vuelta: como mucho 8, separados al menos 60 m.
  out.sort((a, b) => a.s - b.s);
  const pick = [];
  for (const w of out) if (!pick.length || w.s - pick[pick.length - 1].s > 60) pick.push(w);
  const step = Math.max(1, pick.length / 8);
  const res = [];
  for (let i = 0; i < pick.length && res.length < 8; i += step) res.push(pick[Math.floor(i)]);
  return res;
}

export class Props {
  constructor(sim) {
    this.sim = sim;
    const t = sim.track;
    const c = t.c;
    const R = sim.rand;
    const list = c.obstacles || defaultObstacles(t);
    this.obstacles = list.filter((o) => OBSTACLES[o.kind]).map((o) => ({
      kind: o.kind, x: o.x, y: o.y, a: ((o.a || 0) * Math.PI) / 180, r: OBSTACLES[o.kind].r, broken: false, t: 0,
    }));
    // Datos del circuito, de los propios de Concepción o del mundo (WORLDS[id].life en los mapas nuevos).
    const life = c.life || LIFE[c.id] || (t.world && t.world.life) || {};
    this.lanes = (life.traffic || []).map((L) => {
      const closed = L.pts.length > 2 && L.pts[0][0] === L.pts[L.pts.length - 1][0] && L.pts[0][1] === L.pts[L.pts.length - 1][1];
      return { pts: L.pts, cum: polyLen(L.pts), closed, speed: L.speed || 10, bus: L.bus === true ? 1 : +L.bus || 0, busVariant: L.busVariant, cars: [] };
    });
    this.cars = [];
    (life.traffic || []).forEach((L, li) => {
      const lane = this.lanes[li];
      const len = lane.cum[lane.cum.length - 1];
      const n = Math.max(1, L.n || 1);
      for (let i = 0; i < n; i++) {
        const big = lane.bus ? R() < lane.bus : i === 0 && n >= 3 && R() < 0.5;
        this.cars.push({
          kind: big ? 'bus' : 'car', lane, s: (len * (i + R() * 0.4)) / n, v: lane.speed * (0.85 + R() * 0.3),
          vmax: lane.speed * (0.85 + R() * 0.3), variant: Math.floor(R() * 6), x: 0, y: 0, a: 0, vx: 0, vy: 0,
          len: big ? 11 : 4.2, wid: big ? 2.5 : 1.8, stunT: 0, spin: 0, ox: 0, oy: 0, fade: 1, honkT: 0,
        });
      }
    });
    this.walkers = [];
    const walkers = life.walkers || zebraWalkers(t);
    walkers.forEach((L) => {
      const cum = polyLen(L.pts);
      const len = cum[cum.length - 1];
      for (let i = 0; i < Math.max(1, L.n || 1); i++) {
        this.walkers.push({
          pts: L.pts, cum, len, s: R() * len, dir: R() < 0.5 ? 1 : -1, v: 1.1 + R() * 0.5, waitT: R() * 3,
          side: L.side ? (R() < 0.5 ? -1 : 1) * L.side + (R() - 0.5) * 1.2 : (R() - 0.5) * 1.6, variant: Math.floor(R() * 8), x: 0, y: 0, a: 0, step: 0,
          downT: 0, dodgeT: 0, dvx: 0, dvy: 0, ox: 0, oy: 0, r: 0.45,
        });
      }
    });
    for (const car of this.cars) { car.lane.cars.push(car); this.placeCar(car); }
    for (const w of this.walkers) this.placeWalker(w);
  }

  placeCar(car) {
    const p = along(car.lane.pts, car.lane.cum, car.s);
    car.x = p.x + car.ox; car.y = p.y + car.oy; car.a = p.a + car.spin;
    car.vx = Math.cos(p.a) * car.v; car.vy = Math.sin(p.a) * car.v;
  }

  placeWalker(w) {
    const p = along(w.pts, w.cum, w.s);
    const nx = -Math.sin(p.a), ny = Math.cos(p.a);
    w.x = p.x + nx * w.side + w.ox; w.y = p.y + ny * w.side + w.oy;
    if (w.downT <= 0 && w.dodgeT <= 0) w.a = p.a + (w.dir < 0 ? Math.PI : 0);
  }

  step(dt0) {
    const dt = dt0;
    const sim = this.sim;
    const karts = sim.karts;
    this.hz = null;
    // Lo que está lejos de todos los corredores se mueve 1 de cada 4 pasos (con dt x4) y no choca:
    // nadie lo ve de cerca y ahorra CPU en mapas con mucha vida.
    this.tick = (this.tick || 0) + 1;
    const LOD = 4, FAR = 70;
    const near = (x, y, r) => { for (const k of karts) if (Math.abs(k.x - x) < r && Math.abs(k.y - y) < r) return true; return false; };
    // ---- Obstáculos ----
    for (const o of this.obstacles) {
      if (o.broken) {
        o.t -= dt;
        if (o.t <= 0 && !karts.some((k) => Math.abs(k.x - o.x) < 20 && Math.abs(k.y - o.y) < 20)) o.broken = false;
        continue;
      }
      for (const k of karts) {
        if (k.z > 1.2 || k.fallT > 0) continue;
        if (Math.abs(k.x - o.x) > 4 || Math.abs(k.y - o.y) > 4) continue;
        if (Math.hypot(k.x - o.x, k.y - o.y) > o.r + k.cr * 0.85) continue;
        const def = OBSTACLES[o.kind];
        const sp = Math.hypot(k.vx, k.vy);
        o.broken = true; o.t = RESPAWN;
        if (k.superT <= 0) {
          k.vx *= def.slow; k.vy *= def.slow;
          if (def.dmg) sim.damage(k, def.dmg + sp * 0.08);
        }
        sim.emit({ type: 'smash', k, kind: o.kind, x: o.x, y: o.y, vx: k.vx, vy: k.vy, speed: sp });
        break;
      }
    }

    // ---- Tránsito ----
    for (let ci = 0; ci < this.cars.length; ci++) {
      const car = this.cars[ci];
      car.near = near(car.x, car.y, FAR);
      if (!car.near && (this.tick + ci) % LOD) continue;
      const dt = car.near ? dt0 : dt0 * LOD;
      const lane = car.lane;
      const len = lane.cum[lane.cum.length - 1];
      car.honkT = Math.max(0, car.honkT - dt);
      if (car.stunT > 0) {
        car.stunT -= dt;
        car.v = Math.max(0, car.v - 20 * dt);
        car.spin *= Math.max(0, 1 - dt * 0.5);
        if (car.stunT <= 0) { car.spin = 0; }
      } else {
        // Frena si un vehículo de carrera está justo delante.
        let block = false;
        const fx = Math.cos(car.a), fy = Math.sin(car.a);
        for (const k of karts) {
          const dx = k.x - car.x, dy = k.y - car.y;
          const fwd = dx * fx + dy * fy, lat = Math.abs(-dx * fy + dy * fx);
          if (fwd > 0 && fwd < car.len / 2 + 6 && lat < 1.8) { block = true; break; }
        }
        for (const o of lane.cars) {
          if (o === car) continue;
          let d = o.s - car.s; if (lane.closed && d < 0) d += len;
          if (d > 0 && d < (car.len + o.len) / 2 + 3) { block = true; break; }
        }
        const target = block ? 0 : car.vmax;
        car.v += clamp(target - car.v, -14 * dt, 4 * dt);
        car.ox *= Math.max(0, 1 - dt * 0.8); car.oy *= Math.max(0, 1 - dt * 0.8);
        if (block && car.honkT <= 0 && sim.rand() < dt * 0.8) { car.honkT = 2.5; sim.emit({ type: 'honk', x: car.x, y: car.y }); }
      }
      car.s += car.v * dt;
      if (car.s >= len) {
        if (lane.closed) car.s -= len;
        else if (!karts.some((k) => Math.hypot(k.x - lane.pts[0][0], k.y - lane.pts[0][1]) < 14)) { car.s = 0; car.ox = car.oy = 0; car.spin = 0; car.stunT = 0; car.v = car.vmax; }
        else car.s = len;
      }
      car.fade = lane.closed ? 1 : clamp(Math.min(car.s, len - car.s) / 6, 0, 1);
      this.placeCar(car);
      if (car.fade < 0.5 || !car.near) continue;
      // Choque con los vehículos de carrera (caja contra círculos).
      const c = Math.cos(car.a), s = Math.sin(car.a);
      for (const k of karts) {
        if (k.z > 1.5 || k.fallT > 0) continue;
        const dx = k.x - car.x, dy = k.y - car.y;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) continue;
        const lx = dx * c + dy * s, ly = -dx * s + dy * c;
        const hx = car.len / 2, hy = car.wid / 2;
        const qx = clamp(lx, -hx, hx), qy = clamp(ly, -hy, hy);
        const ddx = lx - qx, ddy = ly - qy;
        const d = Math.hypot(ddx, ddy);
        const rr = k.cr;
        if (d >= rr) continue;
        // normal en el mundo (del auto al vehículo)
        let nlx = ddx, nly = ddy;
        if (d < 1e-4) { if (hx - Math.abs(lx) < hy - Math.abs(ly)) { nlx = Math.sign(lx) || 1; nly = 0; } else { nlx = 0; nly = Math.sign(ly) || 1; } }
        const nl = Math.hypot(nlx, nly) || 1;
        const nx = (nlx * c - nly * s) / nl, ny = (nlx * s + nly * c) / nl;
        const pen = rr - d;
        k.x += nx * pen; k.y += ny * pen; k.pushed = true;
        const rvx = k.vx - car.vx, rvy = k.vy - car.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn >= 0) continue;
        const impact = -vn;
        if (k.superT > 0) {
          // El súper turbo los despacha sin frenar.
          car.stunT = 2.5; car.spin += (sim.rand() - 0.5) * 1.2; car.ox -= nx * 2.5; car.oy -= ny * 2.5; car.v *= 0.3;
          sim.emit({ type: 'carHit', k, x: car.x, y: car.y, impact, kind: car.kind, by: 'super' });
          continue;
        }
        const e = 0.35;
        k.vx -= (1 + e) * vn * nx; k.vy -= (1 + e) * vn * ny;
        const keep = impact > 12 ? 0.45 : impact > 6 ? 0.62 : 0.85;
        k.vx *= keep; k.vy *= keep;
        if (impact > 4 && sim.time - (k.carHitT || -9) > 0.6) {
          k.carHitT = sim.time;
          sim.damage(k, 3 + impact * 0.9 * (car.kind === 'bus' ? 1.4 : 1));
          if (impact > 13 && k.invulnT <= 0) { k.spinT = Math.max(k.spinT, 0.55); k.drift.on = false; k.boostT = 0; }
          car.stunT = 1.6 + impact * 0.05; car.spin += clamp(impact * 0.03, 0, 0.6) * (sim.rand() < 0.5 ? -1 : 1);
          car.ox -= nx * Math.min(2, impact * 0.08); car.oy -= ny * Math.min(2, impact * 0.08);
          sim.emit({ type: 'carHit', k, x: k.x - nx * rr, y: k.y - ny * rr, impact, kind: car.kind });
        }
      }
    }

    // ---- Peatones ----
    for (let wi = 0; wi < this.walkers.length; wi++) {
      const w = this.walkers[wi];
      w.near = near(w.x, w.y, FAR);
      if (!w.near && (this.tick + wi) % LOD) continue;
      const dt = w.near ? dt0 : dt0 * LOD;
      if (w.downT > 0) {
        w.downT -= dt;
        w.ox += w.dvx * dt; w.oy += w.dvy * dt;
        w.dvx *= Math.max(0, 1 - dt * 4); w.dvy *= Math.max(0, 1 - dt * 4);
        if (w.downT <= 0) {
          // Se levanta y vuelve a la vereda más cercana.
          w.s = w.s < w.len / 2 ? 0 : w.len; w.ox = w.oy = 0; w.dir = w.s === 0 ? 1 : -1; w.waitT = 2 + this.sim.rand() * 2;
        }
        this.placeWalker(w);
        continue;
      }
      if (w.dodgeT > 0) {
        w.dodgeT -= dt;
        w.ox += w.dvx * dt; w.oy += w.dvy * dt;
        w.dvx *= Math.max(0, 1 - dt * 3); w.dvy *= Math.max(0, 1 - dt * 3);
      } else if (w.waitT > 0) {
        w.waitT -= dt;
        w.ox *= Math.max(0, 1 - dt); w.oy *= Math.max(0, 1 - dt);
      } else {
        w.s += w.dir * w.v * dt; w.step += w.v * dt;
        if (w.s <= 0 || w.s >= w.len) { w.s = clamp(w.s, 0, w.len); w.dir = -w.dir; w.waitT = 1.5 + sim.rand() * 4; }
      }
      this.placeWalker(w);
      if (!w.near) continue;
      for (const k of karts) {
        if (k.z > 1.2 || k.fallT > 0) continue;
        const dx = w.x - k.x, dy = w.y - k.y;
        if (Math.abs(dx) > 14 || Math.abs(dy) > 14) continue;
        const sp = Math.hypot(k.vx, k.vy);
        const d = Math.hypot(dx, dy);
        if (d < w.r + k.cr * 0.9) {
          if (sp < 3) { w.ox += (dx / (d || 1)) * 0.3; w.oy += (dy / (d || 1)) * 0.3; continue; }
          w.downT = 4.5; w.dodgeT = 0;
          w.dvx = k.vx * 0.6; w.dvy = k.vy * 0.6; w.a = Math.atan2(k.vy, k.vx);
          if (k.superT <= 0) {
            k.vx *= 0.6; k.vy *= 0.6;
            sim.damage(k, 4 + sp * 0.1);
            k.penalty = (k.penalty || 0) + 2;
          }
          sim.emit({ type: 'pedHit', k, x: w.x, y: w.y, vx: k.vx, vy: k.vy, speed: sp, penalty: k.superT <= 0 ? 2 : 0 });
          break;
        }
        // Esquiva: si viene de frente y rápido, salta hacia el lado.
        if (w.dodgeT <= 0 && sp > 6 && d < 4 + sp * 0.35) {
          const fx = k.vx / sp, fy = k.vy / sp;
          const fwd = dx * fx + dy * fy, lat = -dx * fy + dy * fx;
          if (fwd > 0 && Math.abs(lat) < 2.4) {
            if (sim.rand() < 0.65) {
              const sgn = lat === 0 ? (sim.rand() < 0.5 ? -1 : 1) : Math.sign(lat);
              w.dodgeT = 0.6; w.dvx = -fy * sgn * 7; w.dvy = fx * sgn * 7;
              sim.emit({ type: 'pedDodge', x: w.x, y: w.y });
            } else w.dodgeT = 0.6; // se queda congelado del susto
          }
        }
      }
    }
  }

  // Peligros para la IA: lo que conviene esquivar (sin conos ni peatones caídos). Se recalcula una vez por paso.
  hazards() { return this.hz || (this.hz = this.buildHazards()); }

  buildHazards() {
    const out = this.hzBuf || (this.hzBuf = []);
    let n = 0;
    const put = (x, y, r, vx, vy) => {
      const h = out[n] || (out[n] = { x: 0, y: 0, r: 0, vx: undefined, vy: undefined });
      h.x = x; h.y = y; h.r = r; h.vx = vx; h.vy = vy; n++;
    };
    for (const o of this.obstacles) if (!o.broken && o.kind !== 'cones') put(o.x, o.y, o.r);
    for (const c of this.cars) if (c.near && c.fade > 0.5) put(c.x, c.y, c.len / 2, c.vx, c.vy);
    for (const w of this.walkers) if (w.near && w.downT <= 0) put(w.x, w.y, 0.6);
    out.length = n;
    return out;
  }

}
