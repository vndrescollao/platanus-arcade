// Efectos de sonido. Cada receta recibe { c, d, t, rev } y sirve en vivo y para renderizar muestras.
import { blip, noise, voice, mtof, drums } from './synth.js';

const R = (a, b) => a + Math.random() * (b - a);

// Campanita brillante para interfaz y premios.
const BELL = { wave: 'pulse25', voices: [0], a: 0.002, d: 0.09, s: 0.25, r: 0.12, vol: 0.12, cut: 6000, rev: 0.2 };
const BRASS = { wave: 'sawtooth', voices: [-8, 0, 8], cut: 1800, cutEnv: 2600, cutDecay: 0.09, q: 1.5, a: 0.012, d: 0.2, s: 0.75, r: 0.12, vol: 0.12, vib: { rate: 5.5, depth: 10, delay: 0.18 }, rev: 0.35 };
const GLASS = { wave: 'sine', voices: [0, 6], a: 0.002, d: 0.25, s: 0.1, r: 0.25, vol: 0.13, rev: 0.4 };

function seq(o, notes, gap, P, dur, pan) {
  notes.forEach((m, i) => { if (m) voice(o.c, o.d, o.t + i * gap, m, dur, P, { rev: o.rev }, pan); });
}

export const RECIPES = {
  // ---------- Interfaz ----------
  nav(o) {
    blip(o.c, o.d, o.t, { f: 1760, type: 'pulse25', dur: 0.03, vol: 0.05 });
    blip(o.c, o.d, o.t, { f: 880, type: 'triangle', dur: 0.04, vol: 0.06 });
  },
  ok(o) {
    seq(o, [88, 95], 0.055, BELL, 0.09);
    blip(o.c, o.d, o.t, { f: 440, f2: 880, type: 'triangle', dur: 0.08, vol: 0.06 });
  },
  back(o) { seq(o, [83, 76], 0.06, { ...BELL, vol: 0.09 }, 0.08); },
  pause(o) {
    seq(o, [81, 76, 88], 0.05, { ...BELL, vol: 0.09 }, 0.07);
  },
  tick(o, v = 5) { blip(o.c, o.d, o.t, { f: 500 + v * 90, type: 'pulse25', dur: 0.045, vol: 0.08 }); },

  // ---------- Salida ----------
  count(o) {
    voice(o.c, o.d, o.t, 69, 0.22, { wave: 'pulse25', voices: [0, 5], a: 0.003, d: 0.05, s: 0.85, r: 0.06, vol: 0.16, rev: 0.25 }, { rev: o.rev });
    voice(o.c, o.d, o.t, 57, 0.22, { wave: 'triangle', a: 0.003, s: 0.9, r: 0.05, vol: 0.18 }, null);
  },
  go(o) {
    voice(o.c, o.d, o.t, 81, 0.7, { wave: 'pulse25', voices: [0, 6], a: 0.003, d: 0.2, s: 0.7, r: 0.25, vol: 0.16, vib: { rate: 7, depth: 10, delay: 0.2 }, rev: 0.4 }, { rev: o.rev });
    voice(o.c, o.d, o.t, 69, 0.7, { wave: 'triangle', a: 0.003, s: 0.8, r: 0.2, vol: 0.18 }, null);
    noise(o.c, o.d, o.t, { dur: 0.7, vol: 0.12, type: 'bandpass', f: 600, f2: 5000, q: 1.2, a: 0.05 });
    drums.crash(o.c, o.d, o.t, 0.5, { rev: o.rev });
  },

  // ---------- Cajas y comodines ----------
  box(o) {
    noise(o.c, o.d, o.t, { dur: 0.09, vol: 0.2, type: 'highpass', f: 3000 });
    blip(o.c, o.d, o.t, { f: 300, f2: 120, type: 'triangle', dur: 0.08, vol: 0.15 });
    seq(o, [84, 88, 91, 96], 0.03, GLASS, 0.16);
  },
  roulette(o) { blip(o.c, o.d, o.t, { f: R(1500, 2100), type: 'pulse25', dur: 0.025, vol: 0.035 }); },
  itemReady(o) { seq(o, [88, 93, 100], 0.06, { ...BELL, vol: 0.11 }, 0.14); },

  boost(o) {
    noise(o.c, o.d, o.t, { dur: 0.75, vol: 0.32, type: 'bandpass', f: 280, f2: 2600, q: 1.6, a: 0.02 });
    noise(o.c, o.d, o.t + 0.02, { dur: 0.5, vol: 0.12, type: 'highpass', f: 2500 });
    blip(o.c, o.d, o.t, { f: 70, f2: 40, type: 'sine', dur: 0.25, vol: 0.35 });
    blip(o.c, o.d, o.t, { f: 180, f2: 720, type: 'sawtooth', dur: 0.45, vol: 0.045 });
  },
  superBoost(o) {
    RECIPES.boost(o);
    seq(o, [76, 83, 88, 95, 100], 0.045, { ...BELL, vol: 0.08 }, 0.12);
    noise(o.c, o.d, o.t, { dur: 1.4, vol: 0.12, type: 'bandpass', f: 1200, f2: 4000, q: 3, a: 0.2, curve: 'lin' });
  },
  miniturbo(o, lvl = 1) {
    noise(o.c, o.d, o.t, { dur: lvl > 1 ? 0.5 : 0.32, vol: lvl > 1 ? 0.28 : 0.2, type: 'bandpass', f: 900, f2: 4200, q: 2.4 });
    blip(o.c, o.d, o.t, { f: 90, f2: 45, type: 'sine', dur: 0.16, vol: 0.3 });
    blip(o.c, o.d, o.t, { f: lvl > 1 ? 1040 : 780, f2: lvl > 1 ? 2080 : 1560, type: 'pulse25', dur: 0.14, vol: 0.05 });
  },

  bump(o, imp = 4) {
    const v = Math.min(1, 0.35 + imp * 0.07);
    blip(o.c, o.d, o.t, { f: 120, f2: 42, type: 'sine', dur: 0.2, vol: 0.5 * v });
    noise(o.c, o.d, o.t, { dur: 0.14, vol: 0.3 * v, type: 'lowpass', f: 1400, f2: 300 });
    // Chapa: dos parciales inarmónicos.
    blip(o.c, o.d, o.t, { f: R(310, 350), type: 'square', dur: 0.09, vol: 0.05 * v, send: o.rev, sendAmt: 0.6 });
    blip(o.c, o.d, o.t, { f: R(470, 520), type: 'triangle', dur: 0.12, vol: 0.07 * v, send: o.rev, sendAmt: 0.6 });
  },
  kartBump(o, imp = 3) {
    const v = Math.min(1, 0.3 + imp * 0.06);
    blip(o.c, o.d, o.t, { f: 160, f2: 70, type: 'sine', dur: 0.14, vol: 0.4 * v });
    noise(o.c, o.d, o.t, { dur: 0.1, vol: 0.22 * v, type: 'bandpass', f: 900, q: 1.2 });
    blip(o.c, o.d, o.t, { f: R(600, 680), type: 'triangle', dur: 0.07, vol: 0.06 * v, send: o.rev, sendAmt: 0.4 });
  },
  hit(o) {
    noise(o.c, o.d, o.t, { dur: 0.45, vol: 0.38, type: 'lowpass', f: 3500, f2: 220, send: o.rev, sendAmt: 0.4 });
    blip(o.c, o.d, o.t, { f: 140, f2: 45, type: 'sine', dur: 0.3, vol: 0.5 });
    blip(o.c, o.d, o.t + 0.03, { f: 900, f2: 160, type: 'sawtooth', dur: 0.4, vol: 0.06 });
    // Remolino del trompo.
    for (let i = 0; i < 4; i++) blip(o.c, o.d, o.t + 0.12 + i * 0.11, { f: 620 - i * 60, f2: 420 - i * 50, type: 'triangle', dur: 0.09, vol: 0.06 });
  },
  wrecked(o) {
    noise(o.c, o.d, o.t, { dur: 1.3, vol: 0.5, type: 'lowpass', f: 2500, f2: 80, a: 0.004, send: o.rev, sendAmt: 0.6 });
    blip(o.c, o.d, o.t, { f: 90, f2: 28, type: 'sine', dur: 0.9, vol: 0.6 });
    for (let i = 0; i < 6; i++) noise(o.c, o.d, o.t + 0.15 + i * R(0.05, 0.12), { dur: 0.04, vol: 0.14, type: 'highpass', f: 3000 });
  },
  splash(o) {
    noise(o.c, o.d, o.t, { dur: 0.8, vol: 0.38, type: 'bandpass', f: 1800, f2: 260, q: 0.8, send: o.rev, sendAmt: 0.4 });
    noise(o.c, o.d, o.t, { dur: 0.25, vol: 0.2, type: 'highpass', f: 4000 });
    for (let i = 0; i < 5; i++) blip(o.c, o.d, o.t + 0.15 + i * R(0.05, 0.11), { f: R(500, 900), f2: R(1100, 1600), type: 'sine', dur: 0.05, vol: 0.06 });
  },
  respawn(o) { seq(o, [72, 79, 84, 91], 0.05, { ...GLASS, vol: 0.09 }, 0.2); },

  jump(o, mega = false) {
    blip(o.c, o.d, o.t, { f: mega ? 160 : 220, f2: mega ? 800 : 640, type: 'triangle', dur: mega ? 0.38 : 0.24, vol: 0.14 });
    noise(o.c, o.d, o.t, { dur: 0.3, vol: 0.12, type: 'bandpass', f: 600, f2: 1800, q: 1.5, a: 0.04 });
  },
  glide(o) {
    noise(o.c, o.d, o.t, { dur: 0.7, vol: 0.13, type: 'bandpass', f: 500, f2: 1400, q: 2.5, a: 0.15, curve: 'lin' });
    blip(o.c, o.d, o.t, { f: 120, f2: 90, type: 'triangle', dur: 0.12, vol: 0.1 }); // aleteo de la tela
    blip(o.c, o.d, o.t + 0.08, { f: 110, f2: 80, type: 'triangle', dur: 0.1, vol: 0.08 });
  },
  land(o, hard = false) {
    blip(o.c, o.d, o.t, { f: 110, f2: 45, type: 'sine', dur: 0.16, vol: hard ? 0.5 : 0.32 });
    noise(o.c, o.d, o.t, { dur: hard ? 0.28 : 0.16, vol: hard ? 0.3 : 0.18, type: 'lowpass', f: 1800, f2: 400 });
  },

  // Comodines
  shoot(o) {
    blip(o.c, o.d, o.t, { f: 1300, f2: 260, type: 'pulse25', dur: 0.16, vol: 0.1 });
    noise(o.c, o.d, o.t, { dur: 0.12, vol: 0.14, type: 'bandpass', f: 2200, f2: 700, q: 1.2 });
    blip(o.c, o.d, o.t, { f: 160, f2: 70, type: 'sine', dur: 0.1, vol: 0.25 });
  },
  gull(o) {
    // Dos graznidos con vibrato rápido.
    for (let i = 0; i < 2; i++) {
      const t = o.t + i * 0.2;
      voice(o.c, o.d, t, 91 - i * 2, 0.13, { wave: 'sawtooth', voices: [0], cut: 2600, filter: 'bandpass', q: 3, a: 0.01, d: 0.06, s: 0.7, r: 0.05, vol: 0.12, drop: 0.68, vib: { rate: 28, depth: 70, delay: 0 } }, null);
    }
    noise(o.c, o.d, o.t, { dur: 0.25, vol: 0.06, type: 'bandpass', f: 900, q: 2 }); // alas
  },
  drop(o) {
    blip(o.c, o.d, o.t, { f: 420, f2: 120, type: 'sine', dur: 0.16, vol: 0.28 });
    noise(o.c, o.d, o.t + 0.02, { dur: 0.12, vol: 0.12, type: 'lowpass', f: 900 });
  },
  oil(o) {
    RECIPES.drop(o);
    for (let i = 0; i < 3; i++) blip(o.c, o.d, o.t + 0.1 + i * 0.07, { f: R(200, 320), f2: R(500, 700), type: 'sine', dur: 0.05, vol: 0.07 });
  },
  cones(o) {
    for (let i = 0; i < 3; i++) {
      blip(o.c, o.d, o.t + i * 0.09, { f: 820 + i * 40, type: 'triangle', dur: 0.06, vol: 0.09 });
      blip(o.c, o.d, o.t + i * 0.09, { f: 200, f2: 90, type: 'sine', dur: 0.08, vol: 0.18 });
    }
  },
  shield(o) {
    const P = { wave: 'sine', voices: [-6, 6], a: 0.04, d: 0.3, s: 0.5, r: 0.3, vol: 0.09, vib: { rate: 9, depth: 18, delay: 0.05 }, rev: 0.5 };
    seq(o, [76, 83, 88], 0.05, P, 0.4);
    noise(o.c, o.d, o.t, { dur: 0.4, vol: 0.06, type: 'bandpass', f: 3000, f2: 6000, q: 4, a: 0.05 });
  },
  block(o) {
    blip(o.c, o.d, o.t, { f: 1760, f2: 1500, type: 'triangle', dur: 0.35, vol: 0.12, send: o.rev, sendAmt: 0.8 });
    blip(o.c, o.d, o.t, { f: 2637, f2: 2300, type: 'sine', dur: 0.3, vol: 0.08 });
    noise(o.c, o.d, o.t, { dur: 0.08, vol: 0.18, type: 'highpass', f: 2500 });
  },
  repair(o) {
    for (let i = 0; i < 3; i++) blip(o.c, o.d, o.t + i * 0.08, { f: R(2300, 2700), type: 'square', dur: 0.03, vol: 0.05, send: o.rev, sendAmt: 0.5 });
    seq(o, [84, 88, 91, 96], 0.07, { ...GLASS, vol: 0.12, wave: 'triangle' }, 0.18, 0);
    noise(o.c, o.d, o.t + 0.25, { dur: 0.4, vol: 0.07, type: 'bandpass', f: 4000, f2: 8000, q: 4 });
  },
  ink(o) {
    noise(o.c, o.d, o.t, { dur: 0.5, vol: 0.3, type: 'lowpass', f: 700, f2: 180, q: 3 });
    for (let i = 0; i < 4; i++) blip(o.c, o.d, o.t + i * 0.07, { f: R(180, 260), f2: 70, type: 'sine', dur: 0.09, vol: 0.18 });
  },
  rain(o) {
    blip(o.c, o.d, o.t, { f: 70, f2: 35, type: 'sine', dur: 1.0, vol: 0.3, a: 0.05 });
    noise(o.c, o.d, o.t, { dur: 1.2, vol: 0.35, type: 'lowpass', f: 260, f2: 90, a: 0.03, send: o.rev, sendAmt: 0.5 });
    noise(o.c, o.d, o.t + 0.1, { dur: 1.6, vol: 0.12, type: 'highpass', f: 5000, a: 0.3, curve: 'lin' });
  },
  steal(o) {
    voice(o.c, o.d, o.t, 55, 0.35, { wave: 'sawtooth', voices: [-15, 15], cut: 900, cutEnv: 3000, cutDecay: 0.15, q: 6, a: 0.01, s: 0.8, r: 0.08, vol: 0.09, vib: { rate: 18, depth: 60, delay: 0 } }, null);
    blip(o.c, o.d, o.t + 0.3, { f: 600, f2: 1800, type: 'pulse25', dur: 0.12, vol: 0.07 });
  },

  // ---------- Vueltas y meta ----------
  lap(o) {
    seq(o, [79, 83, 86], 0.08, { ...BELL, vol: 0.12, rev: 0.3 }, 0.12);
    voice(o.c, o.d, o.t + 0.24, 91, 0.3, { ...BELL, vol: 0.1, rev: 0.4 }, { rev: o.rev });
  },
  finalLap(o) {
    // "¡Última vuelta!": tresillo y nota larga, con metales y platillo.
    const q = 0.085;
    [[72, 0], [72, 1], [72, 2], [79, 3], [84, 5]].forEach(([m, i], k) => {
      const dur = k === 4 ? 0.65 : q * 0.9;
      voice(o.c, o.d, o.t + i * q, m, dur, BRASS, { rev: o.rev });
      voice(o.c, o.d, o.t + i * q, m - 5, dur, { ...BRASS, vol: 0.08 }, null, 0.3);
      voice(o.c, o.d, o.t + i * q, m + 4, dur, { ...BRASS, vol: 0.07 }, null, -0.3);
    });
    drums.crash(o.c, o.d, o.t + 5 * q, 0.6, { rev: o.rev });
  },
  finish(o) {
    const q = 0.11;
    const mel = [[72, 0, 1], [76, 1, 1], [79, 2, 1], [84, 3, 2], [79, 5, 1], [84, 6, 5]];
    for (const [m, i, l] of mel) {
      voice(o.c, o.d, o.t + i * q, m, l * q * 0.95, BRASS, { rev: o.rev });
      voice(o.c, o.d, o.t + i * q, m + 12, l * q * 0.9, { ...BELL, vol: 0.06 }, { rev: o.rev });
    }
    [60, 64, 67].forEach((m) => voice(o.c, o.d, o.t + 6 * q, m, 0.8, { ...BRASS, vol: 0.07, a: 0.05 }, { rev: o.rev }));
    drums.kick(o.c, o.d, o.t + 6 * q, 0.8);
    drums.crash(o.c, o.d, o.t + 6 * q, 0.8, { rev: o.rev });
  },
  // Posición final: fanfarria corta si es podio, motivo suave si no.
  place(o, n = 1) {
    if (n <= 3) seq(o, [84, 88, 91, 96], 0.09, { ...BELL, vol: 0.1, rev: 0.4 }, 0.2);
    else seq(o, [72, 76, 79], 0.12, { ...BELL, vol: 0.08 }, 0.25);
  },
};

// ---------- Comodines: un sonido propio para usar y otro para el impacto ----------
const WET = { wave: 'sine', voices: [0], a: 0.004, d: 0.08, s: 0.3, r: 0.05, vol: 0.2 };
Object.assign(RECIPES, {
  // TURBO X3: cada uso sube un tono (n = usos restantes).
  turbo3(o, n = 3) {
    RECIPES.boost(o);
    const m = [79, 83, 86][Math.max(0, 3 - n)] || 86;
    voice(o.c, o.d, o.t, m, 0.12, { ...BELL, vol: 0.08 }, { rev: o.rev });
  },
  // SÚPER TURBO: ráfaga de viento sur que dura lo que dura el efecto.
  wind(o) {
    RECIPES.superBoost(o);
    noise(o.c, o.d, o.t, { dur: 3.4, vol: 0.1, type: 'bandpass', f: 500, f2: 1600, q: 5, a: 0.4, curve: 'lin' });
    noise(o.c, o.d, o.t + 0.3, { dur: 3, vol: 0.07, type: 'bandpass', f: 1900, f2: 700, q: 7, a: 0.5, curve: 'lin' });
  },
  windEnd(o) { noise(o.c, o.d, o.t, { dur: 0.6, vol: 0.12, type: 'bandpass', f: 1400, f2: 300, q: 3 }); },
  // ESCUDO: paraguas que se abre (fwump) y brillo.
  umbrella(o) {
    noise(o.c, o.d, o.t, { dur: 0.16, vol: 0.3, type: 'bandpass', f: 400, f2: 1400, q: 1.3, a: 0.03 });
    blip(o.c, o.d, o.t + 0.02, { f: 95, f2: 60, type: 'sine', dur: 0.14, vol: 0.3 });
    RECIPES.shield({ ...o, t: o.t + 0.08 });
  },
  // PROYECTIL: lanzamiento con golpe de masa, rebote elástico, impacto crujiente.
  throw(o) {
    blip(o.c, o.d, o.t, { f: 200, f2: 70, type: 'sine', dur: 0.14, vol: 0.4 });
    noise(o.c, o.d, o.t, { dur: 0.2, vol: 0.18, type: 'bandpass', f: 1500, f2: 500, q: 1.5 });
    blip(o.c, o.d, o.t + 0.02, { f: 700, f2: 1500, type: 'pulse25', dur: 0.12, vol: 0.06 });
  },
  ricochet(o) {
    blip(o.c, o.d, o.t, { f: 330, f2: 880, type: 'triangle', dur: 0.13, vol: 0.14 });
    blip(o.c, o.d, o.t, { f: 1200, f2: 900, type: 'sine', dur: 0.06, vol: 0.06 });
  },
  splatHit(o) {
    RECIPES.hit(o);
    noise(o.c, o.d, o.t, { dur: 0.18, vol: 0.25, type: 'lowpass', f: 900, f2: 200, q: 4 });
  },
  // BUSCADOR: graznido al salir; en picada silba y golpea.
  gullHit(o) {
    blip(o.c, o.d, o.t, { f: 2400, f2: 700, type: 'sine', dur: 0.25, vol: 0.09 });
    RECIPES.gull({ ...o, t: o.t + 0.18 });
    RECIPES.hit({ ...o, t: o.t + 0.22 });
  },
  // ACEITE: glu-glu al derramar; patinazo y trompo al pisarlo.
  oilPour(o) {
    for (let i = 0; i < 4; i++) voice(o.c, o.d, o.t + i * 0.075, 50 + (i % 2) * 3, 0.06, { ...WET, glideFrom: -7, drop: 1.6 }, null);
    noise(o.c, o.d, o.t + 0.25, { dur: 0.2, vol: 0.12, type: 'lowpass', f: 600, f2: 200, q: 2 });
  },
  oilHit(o) {
    noise(o.c, o.d, o.t, { dur: 0.7, vol: 0.2, type: 'bandpass', f: 2400, f2: 1400, q: 6, curve: 'lin' });
    for (let i = 0; i < 5; i++) blip(o.c, o.d, o.t + 0.1 + i * 0.12, { f: 700 - i * 70, f2: 450 - i * 50, type: 'triangle', dur: 0.1, vol: 0.07 });
    blip(o.c, o.d, o.t, { f: 120, f2: 60, type: 'sine', dur: 0.18, vol: 0.25 });
  },
  // CONOS: plástico hueco.
  coneHit(o) {
    blip(o.c, o.d, o.t, { f: 520, f2: 380, type: 'triangle', dur: 0.12, vol: 0.14, send: o.rev, sendAmt: 0.4 });
    blip(o.c, o.d, o.t, { f: 140, f2: 70, type: 'sine', dur: 0.15, vol: 0.35 });
    noise(o.c, o.d, o.t, { dur: 0.08, vol: 0.15, type: 'bandpass', f: 1800, q: 2 });
  },
  // TINTA: chorro de jibia al usar; manchón al recibir.
  inkSquirt(o) {
    noise(o.c, o.d, o.t, { dur: 0.35, vol: 0.25, type: 'bandpass', f: 300, f2: 2200, q: 3 });
    voice(o.c, o.d, o.t, 48, 0.2, { ...WET, glideFrom: -12, drop: 2, vol: 0.18 }, null);
  },
  // LLUVIA: trueno lejano al usar; aguacero con trueno cercano al recibir.
  thunder(o) {
    noise(o.c, o.d, o.t, { dur: 1.4, vol: 0.3, type: 'lowpass', f: 180, f2: 60, a: 0.08, send: o.rev, sendAmt: 0.6 });
    noise(o.c, o.d, o.t + 0.05, { dur: 0.3, vol: 0.12, type: 'lowpass', f: 1200, f2: 200 });
  },
  storm(o) {
    noise(o.c, o.d, o.t, { dur: 0.12, vol: 0.35, type: 'highpass', f: 1500 }); // rayo
    RECIPES.rain(o);
  },
  // IMÁN: zumbido magnético al usar; tirón al perder el comodín.
  magnet(o) {
    voice(o.c, o.d, o.t, 43, 0.5, { wave: 'sawtooth', voices: [-20, 20], cut: 600, cutEnv: 1200, cutDecay: 0.3, q: 8, a: 0.04, s: 0.8, r: 0.1, vol: 0.1, vib: { rate: 22, depth: 40, delay: 0 } }, null);
    blip(o.c, o.d, o.t + 0.1, { f: 300, f2: 1400, type: 'pulse25', dur: 0.35, vol: 0.05 });
  },
  yank(o) {
    blip(o.c, o.d, o.t, { f: 1600, f2: 250, type: 'pulse25', dur: 0.28, vol: 0.09 });
    noise(o.c, o.d, o.t, { dur: 0.25, vol: 0.14, type: 'bandpass', f: 3000, f2: 500, q: 2 });
  },
  // REPARAR: trinquete y campanas.
  wrench(o) {
    for (let i = 0; i < 4; i++) {
      noise(o.c, o.d, o.t + i * 0.055, { dur: 0.02, vol: 0.16, type: 'bandpass', f: 3200, q: 4 });
      blip(o.c, o.d, o.t + i * 0.055, { f: 1900, type: 'square', dur: 0.015, vol: 0.03 });
    }
    RECIPES.repair({ ...o, t: o.t + 0.22 });
  },
});

// ---------- Ciudad: objetos rotos, tránsito, peatones, atajos ----------
Object.assign(RECIPES, {
  smash(o, kind = 'caja') {
    if (kind === 'barrels' || kind === 'barrel' || kind === 'tambor') {
      blip(o.c, o.d, o.t, { f: 180, f2: 90, type: 'sine', dur: 0.3, vol: 0.35 });
      [233, 377, 541].forEach((f) => blip(o.c, o.d, o.t, { f, f2: f * 0.97, type: 'triangle', dur: 0.5, vol: 0.06, send: o.rev, sendAmt: 0.7 }));
    } else if (kind === 'cones' || kind === 'conos') RECIPES.coneHit(o);
    else if (kind === 'hay' || kind === 'fardo') {
      noise(o.c, o.d, o.t, { dur: 0.35, vol: 0.3, type: 'bandpass', f: 2500, f2: 900, q: 0.8 });
      blip(o.c, o.d, o.t, { f: 110, f2: 60, type: 'sine', dur: 0.15, vol: 0.25 });
    } else {
      // Caja de madera: golpe y astillas.
      blip(o.c, o.d, o.t, { f: 160, f2: 80, type: 'sine', dur: 0.14, vol: 0.35 });
      noise(o.c, o.d, o.t, { dur: 0.12, vol: 0.3, type: 'bandpass', f: 1100, q: 1.5 });
      for (let i = 0; i < 4; i++) noise(o.c, o.d, o.t + 0.04 + i * R(0.03, 0.06), { dur: 0.03, vol: 0.12, type: 'bandpass', f: R(1800, 3200), q: 3 });
    }
  },
  honk(o) {
    [[415, 0], [523, 0]].forEach(([f]) => voice(o.c, o.d, o.t, 12 * Math.log2(f / 440) + 69, 0.32, { wave: 'square', voices: [0, 8], cut: 1600, q: 1, a: 0.01, s: 0.9, r: 0.05, vol: 0.05 }, null));
  },
  carHit(o, imp = 5, kind = 'car') {
    RECIPES.bump(o, imp + (kind === 'bus' ? 5 : 2));
    if (kind === 'bus') blip(o.c, o.d, o.t, { f: 70, f2: 35, type: 'sine', dur: 0.4, vol: 0.4 });
    RECIPES.honk({ ...o, t: o.t + 0.12 });
  },
  // Peatones: caricaturesco, sin violencia sonora.
  pedHit(o) {
    blip(o.c, o.d, o.t, { f: 140, f2: 70, type: 'sine', dur: 0.12, vol: 0.3 });
    blip(o.c, o.d, o.t + 0.05, { f: 1400, f2: 500, type: 'sine', dur: 0.4, vol: 0.08 });
  },
  pedDodge(o) { blip(o.c, o.d, o.t, { f: 900, f2: 1800, type: 'sine', dur: 0.14, vol: 0.06 }); },
  shortcut(o) {
    noise(o.c, o.d, o.t, { dur: 0.4, vol: 0.12, type: 'bandpass', f: 800, f2: 3000, q: 2 });
    seq(o, [84, 91], 0.06, { ...BELL, vol: 0.07 }, 0.12);
  },
});

// ---------- Rebufo y alerta de gaviota al líder ----------
Object.assign(RECIPES, {
  // Rebufo completo: soplido corto y suave (se repite mucho, debe ser discreto).
  draft(o) {
    noise(o.c, o.d, o.t, { dur: 0.35, vol: 0.18, type: 'bandpass', f: 700, f2: 2200, q: 2.5, a: 0.04 });
    blip(o.c, o.d, o.t + 0.05, { f: 880, f2: 1320, type: 'sine', dur: 0.12, vol: 0.035 });
  },
  // La gaviota va por el líder: alarma de dos tonos y graznido. Si el líder eres tú, más fuerte.
  gullAlert(o, me = false) {
    const v = me ? 0.24 : 0.1;
    for (let i = 0; i < (me ? 3 : 2); i++) {
      blip(o.c, o.d, o.t + i * 0.24, { f: 1175, type: 'pulse25', dur: 0.11, vol: v, curve: 'lin' });
      blip(o.c, o.d, o.t + i * 0.24 + 0.12, { f: 880, type: 'pulse25', dur: 0.11, vol: v, curve: 'lin' });
    }
    RECIPES.gull({ ...o, t: o.t + (me ? 0.75 : 0.5) });
  },
});

// Tabla por comodín: use = al activarlo, hit = al golpear o afectar a alguien, end = al terminar.
export const ITEM_SFX = {
  sopaipilla: { use: 'boost' },
  sopaipilla3: { use: 'turbo3' },
  vientosur: { use: 'wind', end: 'windEnd', hit: 'hit' },
  paraguas: { use: 'umbrella', hit: 'block' },
  empanada: { use: 'throw', hit: 'splatHit', bounce: 'ricochet' },
  gaviota: { use: 'gull', hit: 'gullHit' },
  aceite: { use: 'oilPour', hit: 'oilHit' },
  conos: { use: 'cones', hit: 'coneHit' },
  jibia: { use: 'inkSquirt', hit: 'ink' },
  nube: { use: 'thunder', hit: 'storm' },
  llave: { use: 'wrench' },
  iman: { use: 'magnet', hit: 'yank' },
};

export { mtof };
