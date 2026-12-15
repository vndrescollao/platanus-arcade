// Simulación de la carrera (sin Phaser): física de vehículos, IA, comodines, vueltas y posiciones.
// Paso fijo, determinista dada la semilla y las entradas (base para el modo online futuro).
import { S, SURF } from '../world/surface.js';
import { charById } from '../data/characters.js';
import { computeStats, physicsFromStats } from '../data/vehicles.js';
import { rollItem, ITEMS } from '../data/items.js';
import { rng, clamp, angDiff } from '../util.js';
import { Props } from './props.js';

const G = 24;
const TIMED = ['paraguas', 'vientosur', 'jibia', 'nube', 'iman'];
const TAU = Math.PI * 2;

// Contacto entre dos cajas orientadas (SAT). Devuelve normal de a hacia b, penetración y punto de contacto.
function boxOf(k) {
  const c = Math.cos(k.h), s = Math.sin(k.h);
  const L = k.P.len / 2, W = k.P.wid / 2;
  return { c, s, L, W, pts: [[L, W], [L, -W], [-L, -W], [-L, W]].map(([u, v]) => [k.x + c * u - s * v, k.y + s * u + c * v]) };
}
export function obbContact(a, b) {
  const A = boxOf(a), B = boxOf(b);
  let best = Infinity, bnx = 0, bny = 0;
  for (const [ax, ay] of [[A.c, A.s], [-A.s, A.c], [B.c, B.s], [-B.s, B.c]]) {
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, y] of A.pts) { const d = x * ax + y * ay; if (d < a0) a0 = d; if (d > a1) a1 = d; }
    for (const [x, y] of B.pts) { const d = x * ax + y * ay; if (d < b0) b0 = d; if (d > b1) b1 = d; }
    const o = Math.min(a1, b1) - Math.max(a0, b0);
    if (o <= 0) return null;
    if (o < best) { best = o; const dir = (b.x - a.x) * ax + (b.y - a.y) * ay >= 0 ? 1 : -1; bnx = ax * dir; bny = ay * dir; }
  }
  // Punto de contacto: el vértice más metido de una caja en la otra.
  let px = 0, py = 0, dmax = -Infinity;
  for (const [x, y] of B.pts) { const d = -((x - a.x) * bnx + (y - a.y) * bny); if (d > dmax) { dmax = d; px = x; py = y; } }
  for (const [x, y] of A.pts) { const d = (x - b.x) * bnx + (y - b.y) * bny; if (d > dmax) { dmax = d; px = x; py = y; } }
  return { nx: bnx, ny: bny, pen: best, px, py };
}

export class RaceSim {
  constructor({ track, racers, laps, difficulty, wear, seed = 1 }) {
    this.track = track;
    this.laps = laps;
    this.diff = difficulty;
    this.wear = wear;
    this.rand = rng(seed);
    this.time = 0;
    this.phase = 'countdown';
    this.countdown = 3.6;
    this.raceTime = 0;
    this.events = [];
    this.projectiles = [];
    this.traps = [];
    this.finishOrder = [];
    this.stats = { rescues: [] };
    this.boxes = track.itemRows.flatMap((r) => r.boxes.map((b) => ({ ...b, t: 0 })));
    this.karts = racers.map((r, i) => this.makeKart(r, i));
    this.placeGrid();
    this.props = new Props(this);
    this.updateRanks();
  }

  makeKart(r, i) {
    const char = charById(r.charId);
    const stats = computeStats(char, r.build);
    const P = physicsFromStats(stats, r.build);
    const n = Math.max(1, Math.ceil(P.len / 2.4));
    const circles = [];
    for (let k = 0; k < n; k++) circles.push(n === 1 ? 0 : -P.len / 2 + P.wid / 2 + ((P.len - P.wid) * k) / (n - 1));
    const R = this.rand;
    return {
      id: i, char, build: r.build, stats, P, human: !!r.human, pIdx: r.human ? r.playerIndex : -1,
      circles, cr: Math.max(P.wid / 2 + 0.15, n === 1 ? Math.min(P.len / 2, 1.3) : P.wid / 2 + 0.15),
      x: 0, y: 0, h: 0, vx: 0, vy: 0, vF: 0, z: 0, vz: 0, air: false, glide: false, airT: 0,
      hp: 100, steerVis: 0, slip: 0, yawV: 0,
      drift: { on: false, dir: 0, charge: 0 }, boostT: 0, superT: 0, shieldT: 0, spinT: 0, invulnT: 0,
      cloudT: 0, inkT: 0, fallT: 0, stallT: 0, magnetT: 0,
      item: null, uses: 0, rouletteT: 0,
      prog: 0, maxProg: 0, s: 0, idx: 0, lap: 1, finished: false, finishTime: 0, lapTimes: [], lapStart: 0, bestLap: Infinity,
      rank: i + 1, wrongT: 0, lastSafeS: 0, offT: 0, launchCd: 0, hitFlash: 0, lastBump: 0,
      ai: {
        lane: (R() - 0.5) * 0.6, laneT: R() * 3, stuckT: 0, reverseT: 0, itemDelay: 1 + R() * 3,
        sc: null, scRoll: {}, skill: 0.85 + R() * 0.15, noise: R() * 100,
      },
    };
  }

  placeGrid() {
    const t = this.track;
    const w = t.c.width;
    this.karts.forEach((k, i) => {
      const row = Math.floor(i / 2), col = i % 2;
      const back = 9 + row * 9 + col * 3;
      const p = t.pointAt(t.length - back);
      const off = (col ? 1 : -1) * w * 0.22;
      k.x = p.x + Math.cos(p.a + Math.PI / 2) * off;
      k.y = p.y + Math.sin(p.a + Math.PI / 2) * off;
      k.h = p.a;
      k.idx = p.i;
      k.s = t.length - back;
      k.prog = -back; k.maxProg = -back;
      k.lastSafeS = k.s;
    });
  }

  emit(e) { this.events.push(e); }

  // ---------- Paso principal ----------
  step(dt, controls) {
    this.time += dt;
    if (this.phase === 'countdown') {
      const before = this.countdown;
      this.countdown -= dt;
      for (const k of this.karts) {
        const c = k.human ? controls[k.pIdx] : null;
        if (c) {
          if (c.throttle > 0.5 && this.countdown > 1.6 && this.countdown < 2.6) k.ai.early = true;
          k.ai.revving = c.throttle > 0.5;
        }
      }
      if (Math.ceil(before) !== Math.ceil(this.countdown) && this.countdown > 0) this.emit({ type: 'count', n: Math.ceil(this.countdown) });
      if (this.countdown <= 0) {
        this.phase = 'race';
        this.emit({ type: 'go' });
        for (const k of this.karts) {
          if (k.human) {
            if (k.ai.early) { k.stallT = 0.9; this.emit({ type: 'stall', k }); }
            else if (k.ai.revving) { k.boostT = 1.1; this.emit({ type: 'boost', k }); }
          } else if (this.rand() < 0.5 * this.diff.itemSkill + 0.2) k.boostT = 0.8;
          k.lapStart = 0;
        }
      }
      return;
    }
    if (this.phase === 'race' || this.phase === 'finishing') this.raceTime += dt;

    const leaderHumanProg = Math.max(-1e9, ...this.karts.filter((k) => k.human).map((k) => k.prog));
    for (const k of this.karts) {
      let c;
      if (k.human && !k.finished) c = controls[k.pIdx] || NO_INPUT;
      else c = this.aiControl(k, dt, leaderHumanProg);
      const w0 = k.shieldT, w1 = k.superT, w2 = k.inkT, w3 = k.cloudT, w4 = k.magnetT;
      this.stepKart(k, c, dt);
      if (this.phase === 'race' || this.phase === 'finishing') this.stepDraft(k, dt);
      // Fin de efectos con duración (para sonidos y efectos de término).
      if (w0 > 0 && k.shieldT <= 0) this.emit({ type: 'itemEnd', k, id: TIMED[0] });
      if (w1 > 0 && k.superT <= 0) this.emit({ type: 'itemEnd', k, id: TIMED[1] });
      if (w2 > 0 && k.inkT <= 0) this.emit({ type: 'itemEnd', k, id: TIMED[2] });
      if (w3 > 0 && k.cloudT <= 0) this.emit({ type: 'itemEnd', k, id: TIMED[3] });
      if (w4 > 0 && k.magnetT <= 0) this.emit({ type: 'itemEnd', k, id: TIMED[4] });
    }
    this.collideKarts();
    this.props.step(dt);
    // Segunda pasada de muros sólo para quien fue empujado por otro vehículo en este paso.
    for (const k of this.karts) { if (k.pushed && k.fallT <= 0 && !k.air) this.wallCollide(k, true); k.pushed = false; }
    this.stepProjectiles(dt);
    this.stepTraps(dt);
    this.stepBoxes(dt);
    this.updateRanks();

    if (this.phase === 'race' && this.karts.filter((k) => k.human).every((k) => k.finished)) {
      this.phase = 'finishing';
      this.finishingT = 4;
    }
    if (this.phase === 'finishing') {
      this.finishingT -= dt;
      if (this.finishingT <= 0 || this.karts.every((k) => k.finished)) this.endRace();
    }
  }

  endRace() {
    // Los que no terminaron quedan ordenados por progreso, con tiempo estimado.
    const rest = this.karts.filter((k) => !k.finished).sort((a, b) => b.prog - a.prog);
    this.finishOrder.sort((a, b) => a.finishTime - b.finishTime);
    let prev = this.finishOrder.length ? this.finishOrder[this.finishOrder.length - 1].finishTime : this.raceTime;
    for (const k of rest) {
      const remaining = this.laps * this.track.length - k.prog;
      const v = Math.max(15, k.P.maxSpeed * 0.75);
      k.finished = true;
      // El estimado respeta el orden por progreso (nunca más rápido que el de adelante).
      k.finishTime = Math.max(this.raceTime + remaining / v + (k.penalty || 0), prev + 0.01);
      prev = k.finishTime;
      k.estimated = true;
      this.finishOrder.push(k);
    }
    this.phase = 'done';
    this.emit({ type: 'raceEnd' });
  }

  // ---------- Física del vehículo ----------
  stepKart(k, c, dt) {
    const P = k.P;
    const t = this.track;
    k.hitFlash = Math.max(0, k.hitFlash - dt);
    k.launchCd = Math.max(0, k.launchCd - dt);
    for (const f of ['boostT', 'superT', 'shieldT', 'invulnT', 'cloudT', 'inkT', 'stallT', 'magnetT', 'draftT']) if (k[f] > 0) k[f] = Math.max(0, k[f] - dt);

    // Ruleta de comodín
    if (k.rouletteT > 0) {
      k.rouletteT -= dt;
      if (k.rouletteT <= 0) {
        k.item = rollItem(this.itemFrac(k), this.rand, k.hp / 100, this.wear);
        k.uses = ITEMS[k.item].uses || 1;
        this.emit({ type: 'itemReady', k });
      }
    }

    // Caída al agua / rescate
    if (k.fallT > 0) {
      k.fallT -= dt;
      k.vx *= 0.9; k.vy *= 0.9;
      if (k.fallT <= 0) this.respawn(k);
      return;
    }

    if (c.item && k.item && k.rouletteT <= 0 && k.spinT <= 0) this.useItem(k);

    const fx = Math.cos(k.h), fy = Math.sin(k.h);
    const rx = -fy, ry = fx;
    let vF = k.vx * fx + k.vy * fy;
    let vR = k.vx * rx + k.vy * ry;

    const code = k.air ? S.ROAD : t.surf(k.x, k.y);
    const sp = SURF[code] || SURF[S.GRASS];
    let surfMul = sp.speed;
    if (sp.off) surfMul = sp.half ? 1 - (1 - sp.speed) * (1 - P.offroad) * 1.6 : sp.speed + (1 - sp.speed) * (P.offroad - 0.42) * 0.9;
    surfMul = clamp(surfMul, 0.3, 1);
    // Daño: quita velocidad punta, pero nunca deja fuera de carrera (mínimo 82 %), y se recupera
    // de a poco hasta 60 si pasa un rato sin golpes (siempre hay chance de remontar).
    if (this.wear && k.hp < 60 && this.time - (k.lastDmgT || 0) > 5) k.hp = Math.min(60, k.hp + 2.5 * dt);
    const hpMul = this.wear ? 0.82 + 0.18 * (k.hp / 100) : 1;
    const aiMul = k.human ? 1 : k.ai.speedMul || 1;
    let maxS = P.maxSpeed * surfMul * hpMul * aiMul;
    if (k.cloudT > 0) maxS *= 0.8;
    if (k.boostT > 0 || k.superT > 0) maxS = Math.max(maxS, P.maxSpeed * (k.superT > 0 ? 1.42 : 1.3) * hpMul);
    else if (k.draftT > 0) maxS = Math.max(maxS, P.maxSpeed * 1.12 * hpMul);
    if (k.magnetT > 0) maxS *= 1.12;

    let throttle = c.throttle, steer = c.steer;
    if (k.spinT > 0 || k.stallT > 0) { throttle = 0; steer = 0; }

    // Viento Sur: piloto automático por la línea central, invencible.
    if (k.superT > 0 && !k.air) {
      const tgt = t.pointAt(k.s + 14 + vF * 0.4);
      const want = Math.atan2(tgt.y - k.y, tgt.x - k.x);
      steer = clamp(angDiff(k.h, want) * 3, -1, 1);
      throttle = 1;
    }

    if (k.air) {
      // ---- En el aire ----
      k.airT += dt;
      if (!k.glide && k.vz < 0 && k.z > 1.2) { k.glide = true; this.emit({ type: 'glide', k }); }
      if (k.glide) {
        k.vz = Math.max(k.vz - G * dt, -P.glideSink);
        const gs = P.maxSpeed * P.glideSpeed;
        vF += (gs - vF) * 0.6 * dt;
        k.h += steer * P.steer * 0.75 * P.glideSteer * dt;
      } else {
        k.vz -= G * dt;
        k.h += steer * P.steer * 0.35 * dt;
      }
      vR *= Math.exp(-2 * dt);
      k.z += k.vz * dt;
      if (k.z <= 0) this.land(k);
    } else {
      // ---- En el suelo ----
      if (k.boostT > 0 || k.superT > 0) {
        vF += 38 * dt;
      } else if (throttle > 0.05) {
        if (vF < maxS) vF = Math.min(maxS, vF + P.accel * throttle * dt * (vF < 0 ? 2.5 : 1) * (1 - 0.35 * Math.max(0, vF) / maxS));
      } else if (throttle < -0.05) {
        if (vF > 0.5) vF = Math.max(0, vF - 32 * -throttle * dt);
        else vF = Math.max(-9, vF - 10 * -throttle * dt);
      } else {
        vF -= Math.sign(vF) * Math.min(Math.abs(vF), (3 + Math.abs(vF) * 0.05) * dt);
      }
      if (vF > maxS) vF -= (vF - maxS) * Math.min(1, (surfMul < 0.9 ? 3.2 : 1.6) * dt);

      // Derrape
      const d = k.drift;
      if (c.driftPressed && !d.on && Math.abs(steer) > 0.25 && vF > 12 && k.spinT <= 0) {
        d.on = true; d.dir = Math.sign(steer); d.charge = 0;
        k.vz = 3.2; k.z = 0.01; k.air = true; k.hop = true; // pequeño salto
      }
      if (d.on && (!c.drift || vF < 9 || k.spinT > 0)) {
        if (d.charge > 3.6) { k.boostT = Math.max(k.boostT, 1.8); this.emit({ type: 'miniturbo', k, lvl: 3 }); }
        else if (d.charge > 2.2) { k.boostT = Math.max(k.boostT, 1.2); this.emit({ type: 'miniturbo', k, lvl: 2 }); }
        else if (d.charge > 1.0) { k.boostT = Math.max(k.boostT, 0.65); this.emit({ type: 'miniturbo', k, lvl: 1 }); }
        d.on = false; d.charge = 0;
      }

      // Dirección: más precisa a baja velocidad, subviraje a alta velocidad (toque de simulación).
      const speedF = clamp(Math.abs(vF) / 7, 0, 1);
      const under = 1 - 0.32 * clamp(Math.abs(vF) / P.maxSpeed, 0, 1.2);
      let yaw;
      if (d.on) {
        const s2 = clamp(steer * d.dir, -1, 1);
        yaw = d.dir * P.steer * (0.62 + 0.48 * s2) * 1.08;
        d.charge += dt * (0.8 + 0.6 * Math.max(0, s2)) * (sp.off ? 0.5 : 1);
      } else {
        yaw = steer * P.steer * speedF * under * Math.sign(vF || 1);
      }
      if (P.moto) yaw *= 1.08;
      k.h += yaw * dt;
      if (k.ghostT > 0) k.ghostT -= dt;
      if (k.yawV) { k.h += k.yawV * dt; k.yawV *= Math.exp(-5 * dt); if (Math.abs(k.yawV) < 0.02) k.yawV = 0; }
      if (k.spinT > 0) { k.spinT -= dt; k.h += 11 * dt; vF *= Math.exp(-2.4 * dt); }

      // Agarre lateral (más bajo derrapando, con lluvia o en superficies sueltas)
      let grip = P.grip * sp.grip;
      if (d.on) grip = 2.2;
      if (k.cloudT > 0) grip *= 0.6;
      const vR0 = vR;
      vR *= Math.exp(-grip * dt);
      if (!d.on && vF > 0) vF += Math.abs(vR0 - vR) * 0.45; // parte del deslizamiento se recupera hacia adelante
      k.slip = Math.abs(vR);

      // Superficies especiales
      if (sp.boost) { if (k.boostT < 0.6) this.emit({ type: 'boostPad', k }); k.boostT = Math.max(k.boostT, 0.9); }
      if (sp.ramp && vF > 7 && k.launchCd <= 0) {
        const r = this.findSpecial(k.x, k.y);
        k.air = true; k.glide = false; k.airT = 0; k.hop = false; k.launchCd = 0.5;
        if (sp.ramp === 2) { k.z = (r && r.lift) || 20; k.vz = 4; }
        else { k.z = 0.05 + ((r && r.lift) || 0); k.vz = 6 + vF * 0.12; }
        if (d.on) { d.on = false; d.charge = 0; }
        this.emit({ type: 'jump', k, mega: sp.ramp === 2 });
      }
      if (sp.water) { this.fall(k); return; }
      if (sp.dust && Math.abs(vF) > 8) k.dusty = sp.dust; else k.dusty = null;
    }

    if (k.air && k.hop) k.vz -= G * 1.6 * dt; // el salto del derrape cae más rápido
    // Pirueta: apretar derrape en el aire tras una rampa da un turbo al aterrizar.
    if (k.air && !k.hop && !k.trick && k.airT > 0.08 && (k.human ? c.driftPressed : this.rand() < dt * 2.2 * this.diff.itemSkill)) {
      k.trick = true; this.emit({ type: 'trick', k });
    }

    k.vF = vF;
    k.vx = fx * vF + rx * vR;
    k.vy = fy * vF + ry * vR;

    k.x += k.vx * dt;
    k.y += k.vy * dt;
    if (!k.air || k.z < 2.5) this.wallCollide(k);
    this.updateProgress(k, dt);
    k.steerVis += (steer - k.steerVis) * Math.min(1, dt * 10);
  }

  findSpecial(x, y) {
    let best = null, bd = 12;
    for (const sp of this.track.specials) {
      if (sp.type === 'boost') continue;
      const d = Math.hypot(sp.x - x, sp.y - y);
      if (d < bd) { bd = d; best = sp; }
    }
    return best;
  }

  land(k) {
    const wasHop = k.hop;
    k.z = 0; k.air = false; k.glide = false; k.hop = false;
    const code = this.track.surf(k.x, k.y);
    if (code === S.WATER) { this.fall(k); return; }
    if (code === S.OUT || code === S.SOLID) {
      // aterrizaje fuera de la pista: rescate
      this.fall(k, true); return;
    }
    if (!wasHop) {
      this.emit({ type: 'land', k, hard: k.vz < -6 });
      if (k.airT > 1.2) { k.boostT = Math.max(k.boostT, 0.5); }
      if (k.trick) { k.boostT = Math.max(k.boostT, 1.0); this.emit({ type: 'boost', k, trick: true }); }
    }
    k.trick = false;
    k.vz = 0;
  }

  fall(k, offTrack = false) {
    if (k.fallT > 0) return;
    k.fallT = offTrack ? 0.8 : 1.1;
    k.air = false; k.glide = false; k.z = 0;
    k.drift.on = false;
    this.emit({ type: offTrack ? 'offtrack' : 'splash', k });
  }

  respawn(k) {
    // Si cayó poco más adelante del último punto seguro (p. ej. tras un salto), reaparece donde cayó.
    const t = this.track;
    const n = t.nearestLocal(k.x, k.y, k.idx);
    let ahead = n.s - k.lastSafeS; if (ahead < -t.length / 2) ahead += t.length; if (ahead > t.length / 2) ahead -= t.length;
    if (ahead > 0 && ahead < 90) k.lastSafeS = n.s;
    const p = this.track.pointAt(k.lastSafeS - 3);
    k.x = p.x; k.y = p.y; k.h = p.a; k.idx = p.i;
    k.vx = k.vy = 0; k.vF = 0; k.z = 0; k.vz = 0; k.air = false;
    k.spinT = 0; k.invulnT = 2; k.boostT = 0;
    k.s = ((k.lastSafeS - 3) % this.track.length + this.track.length) % this.track.length;
    this.emit({ type: 'respawn', k });
  }

  // Colisión con muros: muestras sobre el contorno del vehículo.
  wallCollide(k, quiet = false) {
    const t = this.track;
    const L = k.P.len / 2, Wd = k.P.wid / 2;
    const c = Math.cos(k.h), s = Math.sin(k.h);
    // Muestras sobre el contorno de la caja (cada ~0,6 m), igual que el sprite.
    const samples = k.wallSamples || (k.wallSamples = (() => {
      const out = [];
      const nL = Math.max(2, Math.ceil(k.P.len / 0.6)), nW = Math.max(1, Math.ceil(k.P.wid / 0.6));
      for (let i = 0; i <= nL; i++) { const u = -L + (2 * L * i) / nL; out.push([u, Wd], [u, -Wd]); }
      for (let j = 1; j < nW; j++) { const v = -Wd + (2 * Wd * j) / nW; out.push([L, v], [-L, v]); }
      return out;
    })());
    let hit = false, nx = 0, ny = 0, impact = 0, cx = 0, cy = 0;
    for (let iter = 0; iter < 16; iter++) {
      let sx = 0, sy = 0, cnt = 0;
      for (const [a, b] of samples) {
        const px = k.x + c * a - s * b, py = k.y + s * a + c * b;
        if (t.solidAt(px, py)) { sx += px - k.x; sy += py - k.y; cnt++; }
      }
      if (!cnt) break;
      if (!hit) { cx = k.x + sx / cnt; cy = k.y + sy / cnt; }
      hit = true;
      const l = Math.hypot(sx, sy) || 1;
      nx = -sx / l; ny = -sy / l;
      k.x += nx * 0.12; k.y += ny * 0.12;
    }
    if (!hit) return;
    if (t.solidAt(k.x, k.y)) { // atrapado dentro de un muro
      this.fall(k, true);
      return;
    }
    const vn = k.vx * nx + k.vy * ny;
    const sp = Math.hypot(k.vx, k.vy);
    if (vn < 0) {
      impact = -vn;
      const e = k.superT > 0 ? 0.6 : 0.25;
      k.vx -= (1 + e) * vn * nx; k.vy -= (1 + e) * vn * ny;
      const fr = impact > 8 ? 0.8 : impact > 4 ? 0.93 : 0.995;
      k.vx *= fr; k.vy *= fr;
      // Giro según dónde pega: una esquina hace rotar el vehículo hacia el muro.
      // Al pegar en ángulo, el vehículo se endereza a lo largo del muro (rebote arcade, no se queda pegado).
      let tx = -ny, ty = nx;
      if (tx * Math.cos(k.h) + ty * Math.sin(k.h) < 0) { tx = -tx; ty = -ty; }
      const off = angDiff(k.h, Math.atan2(ty, tx));
      if (Math.abs(off) < 1.3) k.yawV = clamp(k.yawV + off * 4 * Math.min(1, impact / 10), -3, 3);
      if (!quiet && impact > 3.5 && this.time - k.lastBump > 0.4) {
        k.lastBump = this.time;
        if (this.wear && k.superT <= 0) this.damage(k, (impact - 5) * 0.9);
        // Choque de frente muy fuerte: trompo corto.
        if (impact > 20 && k.superT <= 0 && k.invulnT <= 0) { k.spinT = Math.max(k.spinT, 0.4); k.drift.on = false; }
        this.emit({ type: 'bump', k, impact, x: cx, y: cy, nx, ny });
      }
    } else if (!quiet && sp > 9 && this.time - (k.scrapeT || 0) > 0.07) {
      // Roce a lo largo del muro: chispas.
      k.scrapeT = this.time;
      this.emit({ type: 'scrape', k, x: cx, y: cy, nx, ny, speed: sp });
    }
  }

  // Posición para el sorteo de comodines: mezcla el puesto con la distancia al líder
  // (quien va muy lejos recibe comodines de remontada aunque esté a mitad de tabla).
  itemFrac(k) {
    const n = Math.max(1, this.karts.length - 1);
    const rankF = (k.rank - 1) / n;
    let lead = -1e9; for (const o of this.karts) if (!o.finished) lead = Math.max(lead, o.prog);
    const gapF = clamp((lead - k.prog) / 220, 0, 1);
    return clamp(Math.max(rankF, gapF * 0.9 + rankF * 0.1), 0, 1);
  }

  // Rebufo: ir pegado detrás de otro a buena velocidad carga un pequeño turbo.
  stepDraft(k, dt) {
    const sp = Math.hypot(k.vx, k.vy);
    if (k.air || k.fallT > 0 || sp < 18 || k.boostT > 0 || k.superT > 0) { k.draftC = Math.max(0, (k.draftC || 0) - dt * 2); return; }
    const fx = Math.cos(k.h), fy = Math.sin(k.h);
    let behind = false;
    for (const o of this.karts) {
      if (o === k || o.fallT > 0 || o.air) continue;
      const dx = o.x - k.x, dy = o.y - k.y;
      if (Math.abs(dx) > 16 || Math.abs(dy) > 16) continue;
      const fwd = dx * fx + dy * fy, lat = Math.abs(-dx * fy + dy * fx);
      if (fwd > 2.5 && fwd < 14 && lat < 1.8) { behind = true; break; }
    }
    if (behind) {
      k.draftC = (k.draftC || 0) + dt;
      if (k.draftC > 1.1) { k.draftC = 0; k.draftT = 1.1; this.emit({ type: 'draft', k }); }
    } else k.draftC = Math.max(0, (k.draftC || 0) - dt * 1.5);
  }

  damage(k, amt) {
    if (!this.wear || amt <= 0) return;
    const before = k.hp;
    k.lastDmgT = this.time;
    k.hp = Math.max(0, k.hp - amt * k.P.armor);
    k.hitFlash = 0.25;
    if (before > 0 && k.hp === 0) this.emit({ type: 'wrecked', k });
  }

  // Choque entre vehículos: cajas orientadas (SAT) del tamaño del sprite, empuje según masa,
  // rebote con fricción, giro según dónde pega y trompo en golpes fuertes.
  collideKarts() {
    const ks = this.karts;
    for (let pass = 0, touched = true; pass < 2 && touched; pass++) {
      touched = false; // la segunda pasada sólo hace falta si hubo algún contacto
      for (let i = 0; i < ks.length; i++) {
        const a = ks[i];
        if (a.fallT > 0) continue;
        for (let j = i + 1; j < ks.length; j++) {
          const b = ks[j];
          if (b.fallT > 0 || a.ghostT > 0 || b.ghostT > 0) continue;
          if (Math.abs(a.z - b.z) > 2) continue;
          const R = (a.P.len + b.P.len) / 2 + 0.5;
          if (Math.abs(a.x - b.x) > R || Math.abs(a.y - b.y) > R) continue;
          const c = obbContact(a, b);
          if (!c) continue;
          touched = true;
          this.resolvePair(a, b, c, pass === 0);
        }
      }
    }
  }

  resolvePair(a, b, c, first) {
    const { nx, ny, pen, px, py } = c; // normal de a hacia b
    const ma = a.P.mass * (a.superT > 0 ? 6 : 1), mb = b.P.mass * (b.superT > 0 ? 6 : 1);
    const ta = mb / (ma + mb), tb = ma / (ma + mb);
    const corr = pen + 0.01;
    a.x -= nx * corr * ta; a.y -= ny * corr * ta; a.pushed = b.pushed = true;
    b.x += nx * corr * tb; b.y += ny * corr * tb;
    const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rv >= 0) return;
    const e = 0.3;
    const jn = (-(1 + e) * rv) / (1 / ma + 1 / mb);
    // Fricción tangencial (raspón): frena el deslizamiento lateral entre ambos.
    const tx = -ny, ty = nx;
    const rt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
    const jt = clamp((-rt * 0.25) / (1 / ma + 1 / mb), -jn * 0.4, jn * 0.4);
    a.vx -= (jn * nx + jt * tx) / ma; a.vy -= (jn * ny + jt * ty) / ma;
    b.vx += (jn * nx + jt * tx) / mb; b.vy += (jn * ny + jt * ty) / mb;
    // Giro: el impulso aplicado lejos del centro hace girar (momento de inercia de una caja).
    const kick = (k, sgn, m) => {
      const I = (m * (k.P.len * k.P.len + k.P.wid * k.P.wid)) / 12;
      const rx = px - k.x, ry = py - k.y;
      const torque = rx * (sgn * jn * ny) - ry * (sgn * jn * nx);
      k.yawV = clamp(k.yawV + (torque / I) * 0.25, -2.5, 2.5);
    };
    if (a.superT <= 0) kick(a, -1, ma);
    if (b.superT <= 0) kick(b, 1, mb);
    const imp = -rv;
    if (first && imp > 4 && this.time - Math.max(a.lastBump, b.lastBump) > 0.2) {
      a.lastBump = b.lastBump = this.time;
      this.damage(a, (imp - 4) * 0.8 * ta * 2);
      this.damage(b, (imp - 4) * 0.8 * tb * 2);
      // Golpe fuerte: el más liviano (o la moto) hace un trompo corto.
      const spinLight = (k, share) => { if (k.superT <= 0 && k.invulnT <= 0 && imp * share > (k.P.moto ? 9 : 15)) { k.spinT = Math.max(k.spinT, 0.35 + share * 0.3); k.drift.on = false; } };
      spinLight(a, ta); spinLight(b, tb);
      this.emit({ type: 'kartBump', k: a, k2: b, impact: imp, x: px, y: py, nx, ny });
    }
    if (a.superT > 0 && b.superT <= 0) this.hit(b, a, 'hit', 'vientosur');
    if (b.superT > 0 && a.superT <= 0) this.hit(a, b, 'hit', 'vientosur');
  }

  // ---------- Progreso, vueltas y posiciones ----------
  updateProgress(k, dt) {
    const t = this.track;
    const half = t.c.width / 2 + 4;
    let n = t.nearestLocal(k.x, k.y, k.idx, 10, 30);
    let s = null;
    if (n.d <= half + 2) { s = n.s; k.idx = n.i; }
    else {
      for (const sc of t.shortcuts) {
        let bd = Infinity, bi = 0;
        for (let i = 0; i < sc.p.length - 1; i++) {
          const dx = sc.p[i][0] - k.x, dy = sc.p[i][1] - k.y;
          const d = dx * dx + dy * dy;
          if (d < bd) { bd = d; bi = i; }
        }
        if (Math.sqrt(bd) < sc.width / 2 + 10) {
          const frac = sc.cum[bi] / sc.len;
          let span = sc.s1 - sc.s0; if (span < 0) span += t.length;
          const cand = (sc.s0 + span * frac) % t.length;
          let dd = cand - k.s; if (dd > t.length / 2) dd -= t.length; if (dd < -t.length / 2) dd += t.length;
          if (Math.abs(dd) < 400) { s = cand; k.idx = t.pointAt(cand).i; break; }
        }
      }
      if (s === null && n.d < 40) { s = n.s; k.idx = n.i; }
    }
    if (s !== null) {
      let d = s - k.s;
      if (d < -t.length / 2) d += t.length;
      if (d > t.length / 2) d -= t.length;
      k.prog += d;
      k.s = s;
    }
    if (!k.air && n.d <= half && t.surf(k.x, k.y) !== S.WATER) k.lastSafeS = n.s;

    // vueltas
    if (k.prog > k.maxProg) {
      const prevLap = Math.floor(k.maxProg / t.length);
      k.maxProg = k.prog;
      const lapNow = Math.floor(k.maxProg / t.length);
      if (lapNow > prevLap && lapNow >= 1 && !k.finished) {
        const lt = this.raceTime - k.lapStart;
        k.lapTimes.push(lt);
        k.bestLap = Math.min(k.bestLap, lt);
        k.lapStart = this.raceTime;
        if (lapNow >= this.laps) {
          k.finished = true;
          k.finishTime = this.raceTime + (k.penalty || 0);
          this.finishOrder.push(k);
          k.drift.on = false;
          this.emit({ type: 'finish', k, place: this.finishOrder.length });
        } else {
          k.lap = lapNow + 1;
          this.emit({ type: 'lap', k, lap: k.lap, final: k.lap === this.laps });
        }
      }
    }
    // sentido contrario
    const dir = t.dirs[k.idx];
    const sp = Math.hypot(k.vx, k.vy);
    if (sp > 5 && Math.cos(angDiff(dir, Math.atan2(k.vy, k.vx))) < -0.4) k.wrongT += dt; else k.wrongT = Math.max(0, k.wrongT - dt * 2);
  }

  updateRanks() {
    const order = [...this.karts].sort((a, b) => {
      if (a.finished && b.finished) return this.finishOrder.indexOf(a) - this.finishOrder.indexOf(b);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.prog - a.prog;
    });
    order.forEach((k, i) => { k.rank = i + 1; });
    this.order = order;
  }

  // ---------- Cajas de comodín ----------
  stepBoxes(dt) {
    for (const b of this.boxes) {
      if (b.t > 0) { b.t -= dt; continue; }
      for (const k of this.karts) {
        if (k.fallT > 0 || k.z > 3) continue;
        if (Math.abs(k.x - b.x) < 2.4 && Math.abs(k.y - b.y) < 2.4 && Math.hypot(k.x - b.x, k.y - b.y) < 2.4) {
          b.t = 3;
          this.emit({ type: 'box', k, x: b.x, y: b.y });
          if (!k.item && k.rouletteT <= 0) k.rouletteT = 1.3;
          break;
        }
      }
    }
  }

  // ---------- Comodines ----------
  ahead(k) { return this.order.filter((o) => o.rank < k.rank && !o.finished); }

  useItem(k) {
    const id = k.item;
    const fx = Math.cos(k.h), fy = Math.sin(k.h);
    k.uses--;
    if (k.uses <= 0) k.item = null;
    this.emit({ type: 'use', k, id });
    switch (id) {
      case 'sopaipilla': case 'sopaipilla3':
        k.boostT = Math.max(k.boostT, 1.4); break;
      case 'vientosur':
        k.superT = 3.6; k.drift.on = false; break;
      case 'paraguas':
        k.shieldT = 12; break;
      case 'llave':
        k.hp = Math.min(100, k.hp + 55); this.emit({ type: 'repair', k }); break;
      case 'empanada': {
        const sp = Math.max(48, k.vF + 30);
        this.projectiles.push({ type: 'empanada', x: k.x + fx * (k.P.len / 2 + 1.5), y: k.y + fy * (k.P.len / 2 + 1.5), vx: fx * sp, vy: fy * sp, owner: k, life: 6, bounces: 5, age: 0 });
        break;
      }
      case 'gaviota': {
        // Desde los últimos puestos la gaviota va directo por el líder (remontada); si no, por el de adelante.
        const back = k.rank >= this.karts.length - 2 && k.rank > 2;
        const lead = this.order.find((o) => o !== k && !o.finished);
        const tgt = (back && lead) || this.order.find((o) => o.rank === k.rank - 1) || lead;
        if (back && lead) this.emit({ type: 'gullLeader', k, target: lead });
        this.projectiles.push({ type: 'gaviota', x: k.x, y: k.y, vx: fx * 40, vy: fy * 40, owner: k, target: tgt, life: 12, age: 0, a: k.h });
        break;
      }
      case 'aceite':
        this.traps.push({ type: 'aceite', x: k.x - fx * (k.P.len / 2 + 2), y: k.y - fy * (k.P.len / 2 + 2), r: 2.2, life: 30, owner: k, age: 0 });
        break;
      case 'conos':
        for (let i = -1; i <= 1; i++) {
          const bx = k.x - fx * (k.P.len / 2 + 3) - fy * i * 2.2, by = k.y - fy * (k.P.len / 2 + 3) + fx * i * 2.2;
          this.traps.push({ type: 'cono', x: bx, y: by, r: 0.8, life: 25, owner: k, age: 0 });
        }
        break;
      case 'jibia':
        for (const o of this.ahead(k)) { if (o.shieldT > 0) { o.shieldT = 0; this.emit({ type: 'shield', k: o }); continue; } o.inkT = 4.5; this.emit({ type: 'inked', k: o }); this.emit({ type: 'itemHit', k: o, id: 'jibia', by: k }); }
        break;
      case 'nube':
        for (const o of this.ahead(k)) { o.cloudT = 5.5; this.emit({ type: 'clouded', k: o }); this.emit({ type: 'itemHit', k: o, id: 'nube', by: k }); }
        break;
      case 'iman': {
        const victims = this.ahead(k).filter((o) => o.item).sort((a, b) => b.rank - a.rank);
        const v = victims[0];
        if (v) {
          k.item = v.item; k.uses = v.uses; v.item = null; v.uses = 0;
          this.emit({ type: 'stolen', k: v, by: k, id: k.item });
          this.emit({ type: 'itemHit', k: v, id: 'iman', by: k });
        }
        k.magnetT = 2;
        break;
      }
      default: break;
    }
  }

  hit(k, by, kind = 'hit', id = null) {
    if (k.fallT > 0 || k.superT > 0 || k.invulnT > 0) return false;
    if (k.shieldT > 0) { k.shieldT = 0; k.invulnT = 0.5; this.emit({ type: 'shield', k, id }); return true; }
    if (id) this.emit({ type: 'itemHit', k, id, by });
    k.spinT = 1.0; k.invulnT = 1.8; k.drift.on = false; k.boostT = 0;
    k.vx *= 0.35; k.vy *= 0.35;
    this.damage(k, 9);
    this.emit({ type: kind, k, by });
    return true;
  }

  stepProjectiles(dt) {
    const t = this.track;
    for (const p of this.projectiles) {
      p.life -= dt; p.age += dt;
      if (p.type === 'empanada') {
        const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
        if (t.solidAt(nx, ny) || t.surf(nx, ny) === S.WATER) {
          if (t.surf(nx, ny) === S.WATER) { p.life = 0; this.emit({ type: 'splashSmall', x: nx, y: ny }); continue; }
          // reflexión según el eje bloqueado
          const bx = t.solidAt(nx, p.y), by = t.solidAt(p.x, ny);
          if (bx || (!bx && !by)) p.vx = -p.vx;
          if (by || (!bx && !by)) p.vy = -p.vy;
          p.bounces--; if (p.bounces < 0) p.life = 0;
          this.emit({ type: 'ricochet', x: p.x, y: p.y });
        } else { p.x = nx; p.y = ny; }
      } else if (p.type === 'gaviota') {
        const tg = p.target;
        if (tg && !tg.finished && tg.fallT <= 0) {
          const want = Math.atan2(tg.y - p.y, tg.x - p.x);
          p.a += clamp(angDiff(p.a, want), -4 * dt, 4 * dt);
        }
        const sp = 46;
        p.vx = Math.cos(p.a) * sp; p.vy = Math.sin(p.a) * sp;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
      for (const k of this.karts) {
        if (k === p.owner && p.age < 0.4) continue;
        if (k.z > 3 || k.fallT > 0) continue;
        if (Math.hypot(k.x - p.x, k.y - p.y) < k.cr + 1) {
          if (p.type === 'gaviota' && p.target && k !== p.target && p.age < 0.6) continue;
          this.hit(k, p.owner, p.type === 'gaviota' ? 'gullHit' : 'hit', p.type);
          p.life = 0;
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);
  }

  stepTraps(dt) {
    for (const tr of this.traps) {
      tr.life -= dt; tr.age += dt;
      for (const k of this.karts) {
        if (k.z > 1 || k.fallT > 0) continue;
        if (k === tr.owner && tr.age < 0.6) continue;
        if (Math.hypot(k.x - tr.x, k.y - tr.y) < tr.r + k.cr * 0.8) {
          if (tr.type === 'aceite') { if (this.hit(k, tr.owner, 'oil', 'aceite')) tr.life = 0; }
          else { if (k.superT > 0 || this.hit(k, tr.owner, 'cone', 'conos')) { tr.life = 0; this.damage(k, 6); this.emit({ type: 'coneHit', k, x: tr.x, y: tr.y }); } }
        }
      }
    }
    this.traps = this.traps.filter((t) => t.life > 0);
  }

  // ---------- IA ----------
  clearLine(x0, y0, x1, y1) {
    const t = this.track;
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.ceil(d / 1.5);
    for (let i = 1; i < n; i++) if (t.solidAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
    return true;
  }

  aiControl(k, dt, leaderHumanProg) {
    const t = this.track;
    const ai = k.ai;
    const out = { steer: 0, throttle: 1, drift: false, driftPressed: false, item: false };
    // Ajuste de dificultad + "goma" (más rápido si va detrás de los humanos)
    // "Goma": la IA que va detrás de los humanos acelera y la que se escapa adelante afloja,
    // para que siempre haya rivales cerca peleando (más fuerte en dificultad baja).
    const gap = clamp((leaderHumanProg - k.prog) / 160, -1, 1);
    const base = this.diff.speed * (0.94 + ai.skill * 0.06);
    const rb = gap > 0 ? this.diff.rubber : this.diff.rubberAhead;
    ai.speedMul = k.finished ? 0.85 : base * (1 + gap * rb);

    ai.laneT -= dt;
    if (ai.laneT <= 0) { ai.laneT = 2 + this.rand() * 3; ai.lane = (this.rand() - 0.5) * 0.55; }

    const speed = Math.hypot(k.vx, k.vy);
    // ¿tomar un atajo?
    if (!ai.sc) {
      for (const sc of t.shortcuts) {
        let d = sc.s0 - k.s; if (d < 0) d += t.length;
        if (d > 0 && d < 30) {
          const key = sc.name + '|' + Math.floor(k.prog / t.length);
          if (ai.scRoll[key] === undefined) ai.scRoll[key] = this.rand() < (sc.risky ? 0.3 : 0.55) * this.diff.itemSkill + (k.finished ? 0 : 0.1);
          const dx = sc.p[3][0] - k.x, dy = sc.p[3][1] - k.y;
          const aligned = Math.abs(angDiff(k.h, Math.atan2(dy, dx))) < 0.9;
          if (ai.scRoll[key] && d < 16 && aligned && Math.hypot(sc.pts[0][0] - k.x, sc.pts[0][1] - k.y) < 16) { ai.sc = sc; ai.scI = 0; }
        }
      }
    }
    let tx, ty;
    if (ai.sc) {
      const sc = ai.sc;
      while (ai.scI < sc.p.length - 1 && Math.hypot(sc.p[ai.scI][0] - k.x, sc.p[ai.scI][1] - k.y) < 8 + speed * 0.25) ai.scI++;
      [tx, ty] = sc.p[Math.min(sc.p.length - 1, ai.scI + 2)];
      if (!this.clearLine(k.x, k.y, tx, ty)) [tx, ty] = sc.p[Math.min(sc.p.length - 1, ai.scI + 1)];
      if (ai.scI >= sc.p.length - 2 || (Math.hypot(sc.p[sc.p.length - 1][0] - k.x, sc.p[sc.p.length - 1][1] - k.y) < 14)) ai.sc = null;
      if (k.fallT > 0) ai.sc = null;
    } else {
      // Mira adelante; si hay un muro entre medio (esquinas), acorta la mirada.
      let look = 9 + speed * 0.42;
      for (let tries = 0; tries < 5; tries++) {
        const p = t.pointAt(k.s + look);
        const lw = t.c.width * 0.35 * ai.lane * (tries ? 0 : 1);
        tx = p.x + Math.cos(p.a + Math.PI / 2) * lw;
        ty = p.y + Math.sin(p.a + Math.PI / 2) * lw;
        if (this.clearLine(k.x, k.y, tx, ty)) break;
        look *= 0.6;
      }
    }
    // Esquiva autos, peatones y obstáculos que tenga en su camino.
    let brake = false;
    {
      const sp = Math.max(4, speed);
      const fx = Math.cos(k.h), fy = Math.sin(k.h);
      let push = 0;
      for (const hz of this.props.hazards()) {
        const dx = hz.x - k.x, dy = hz.y - k.y;
        if (Math.abs(dx) > 34 || Math.abs(dy) > 34) continue;
        const fwd = dx * fx + dy * fy;
        if (fwd < 0 || fwd > 8 + sp * 0.9) continue;
        const lat = -dx * fy + dy * fx;
        const need = hz.r + k.cr + 1.3;
        if (Math.abs(lat) > need) continue;
        const sgn = lat > 0.2 ? -1 : lat < -0.2 ? 1 : (ai.lane >= 0 ? 1 : -1);
        push += sgn * (need - Math.abs(lat)) * (1.4 - fwd / (10 + sp));
        if (hz.vx !== undefined && fwd < 6 + sp * 0.35 && Math.abs(lat) < need * 0.6) brake = true;
      }
      if (push) {
        push = clamp(push, -5, 5);
        tx += -fy * push * 1.6; ty += fx * push * 1.6;
      }
    }
    const want = Math.atan2(ty - k.y, tx - k.x);
    let err = angDiff(k.h, want);
    if (k.inkT > 0) err += Math.sin(this.time * 3 + ai.noise) * 0.25;
    out.steer = clamp(err * 2.4, -1, 1);

    // Velocidad segura según la curva que viene
    if (!ai.sc) {
      let maxC = 0;
      const span = Math.min(80, 15 + speed * 1.3);
      for (let d = 6; d < span; d += 6) maxC = Math.max(maxC, Math.abs(t.curv[t.pointAt(k.s + d).i]));
      const r = 24 / Math.max(0.05, maxC);
      const vmax = Math.sqrt(26 * r) * (0.95 + 0.1 * ai.skill);
      if (speed > vmax + 2) out.throttle = speed > vmax + 7 ? -0.6 : 0;
      if (maxC > 0.7 && speed > 16 && Math.abs(err) > 0.12) { out.drift = true; if (!k.drift.on) out.driftPressed = true; }
      if (k.drift.on && maxC < 0.35) out.drift = false;
      else if (k.drift.on) out.drift = true;
    }
    if (Math.abs(err) > 1.4 && speed > 10) out.throttle = 0.2;
    if (brake && speed > 8) out.throttle = Math.min(out.throttle, 0);
    if (ai.sc && Math.abs(err) > 0.45 && speed > 14) out.throttle = speed > 22 ? -0.7 : 0;

    // Vigilante de progreso: si no avanza en 4 s, se rescata (evita quedar pegado para siempre).
    if (this.phase !== 'countdown' && !k.finished && k.fallT <= 0) {
      ai.wdT = (ai.wdT || 0) + dt;
      if (ai.wdProg === undefined || k.prog > ai.wdProg + 6) { ai.wdProg = k.prog; ai.wdT = 0; }
      // Atascado contra otros: se vuelve "fantasma" un momento para soltarse antes de rescatarlo.
      if (ai.wdT > 1.6 && !(k.ghostT > 0) && this.karts.some((o) => o !== k && Math.abs(o.x - k.x) < 7 && Math.abs(o.y - k.y) < 7)) k.ghostT = 1.6;
      if (ai.wdT > 3.4) {
        ai.wdT = 0; ai.reverseT = 0; ai.stuckT = 0; ai.sc = null;
        this.stats.rescues.push([Math.round(k.x), Math.round(k.y), k.char.id, Math.round(this.raceTime)]);
        this.fall(k, true);
        return out;
      }
    }

    // Atascado
    if (ai.reverseT > 0) {
      ai.reverseT -= dt; out.throttle = -1; out.steer = -out.steer; out.drift = false; out.driftPressed = false;
    } else if (speed < 2.5 && this.phase !== 'countdown' && k.spinT <= 0 && k.fallT <= 0 && !k.air) {
      ai.stuckT += dt;
      if (ai.stuckT > 1.2) { ai.reverseT = 0.9; }
      if (ai.stuckT > 5) { ai.stuckT = 0; this.fall(k, true); }
    } else ai.stuckT = Math.max(0, ai.stuckT - dt * 0.5);

    // Comodines
    if (k.item && k.rouletteT <= 0) {
      ai.itemDelay -= dt;
      if (ai.itemDelay <= 0) {
        const id = k.item;
        const front = this.order.find((o) => o.rank === k.rank - 1);
        const back = this.order.find((o) => o.rank === k.rank + 1);
        let use = false;
        if (id === 'empanada' && front && Math.hypot(front.x - k.x, front.y - k.y) < 45 && Math.abs(angDiff(k.h, Math.atan2(front.y - k.y, front.x - k.x))) < 0.15) use = true;
        else if (id === 'empanada' && this.rand() < 0.004) use = true;
        else if ((id === 'aceite' || id === 'conos') && back && Math.hypot(back.x - k.x, back.y - k.y) < 25) use = true;
        else if ((id === 'aceite' || id === 'conos') && this.rand() < 0.003) use = true;
        else if ((id === 'sopaipilla' || id === 'sopaipilla3' || id === 'vientosur') && Math.abs(t.curv[k.idx]) < 0.2 && speed > 10) use = true;
        else if (id === 'llave' && k.hp < 65) use = true;
        else if (id === 'paraguas' || id === 'gaviota' || id === 'jibia' || id === 'nube' || id === 'iman') use = k.rank > 1;
        if (use && this.rand() < this.diff.itemSkill) out.item = true;
        if (use) ai.itemDelay = 0.8 + this.rand() * 2;
      }
    }
    return out;
  }
}

export const NO_INPUT = { steer: 0, throttle: 0, drift: false, driftPressed: false, item: false };
