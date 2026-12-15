// Motor continuo por jugador humano: tono según velocidad y cambios de marcha, carácter según
// carrocería y motor elegido, chirrido al derrapar, ripio fuera de pista y rugido del turbo.
import { osc, noiseBuf, softClip, panner, noise } from './synth.js';

// idle/max: frecuencia de encendido (Hz) en ralentí y al tope; gears: marchas (0 = sin marchas).
const BODY = {
  kart: { wave: 'buzz', idle: 34, max: 175, gears: 0, cut: 1.2, vol: 0.9, sub: 0.25 },
  tata: { wave: 'engine', idle: 30, max: 150, gears: 4, cut: 0.9, vol: 0.85, sub: 0.3, nasal: true },
  sedan: { wave: 'engine', idle: 26, max: 140, gears: 5, cut: 0.85, vol: 0.85, sub: 0.4 },
  hatch: { wave: 'engine', idle: 30, max: 160, gears: 5, cut: 1.05, vol: 0.85, sub: 0.3 },
  micro: { wave: 'diesel', idle: 18, max: 82, gears: 5, cut: 0.55, vol: 1.1, sub: 0.6, turbo: true },
  moto: { wave: 'buzz', idle: 40, max: 260, gears: 6, cut: 1.4, vol: 0.75, sub: 0.15 },
  pickup: { wave: 'diesel', idle: 22, max: 110, gears: 5, cut: 0.7, vol: 1, sub: 0.5 },
};

export function engineProfile(body, part) {
  const p = { ...(BODY[body] || BODY.kart) };
  if (part === 'v8') { p.idle *= 0.78; p.max *= 0.8; p.sub += 0.35; p.cut *= 0.85; p.burble = true; p.wave = p.wave === 'buzz' ? 'engine' : p.wave; }
  if (part === 'turbo') { p.turbo = true; p.cut *= 1.1; }
  if (part === 'electrico') p.electric = true;
  return p;
}

export class Engine {
  constructor(c, dest, pan = 0, body = 'kart', part = 'bencina') {
    this.c = c;
    this.ok = !!c;
    if (!c) return;
    const P = this.P = engineProfile(body, part);
    const t = c.currentTime;
    this.pan = panner(c, pan, dest);
    this.out = c.createGain(); this.out.gain.value = 0;
    this.out.connect(this.pan);
    this.fx = c.createGain(); this.fx.connect(this.pan); // ruidos (derrape, ripio, turbo)
    this.nodes = [];
    const track = (n) => { this.nodes.push(n); return n; };

    if (P.electric) {
      // Zumbido eléctrico: dos tonos limpios y un leve siseo.
      this.o1 = track(osc(c, 'triangle', 200, t));
      this.o2 = track(osc(c, 'sine', 400, t));
      this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 3000;
      const g2 = c.createGain(); g2.gain.value = 0.4;
      this.o1.connect(this.f); this.o2.connect(g2); g2.connect(this.f);
      this.f.connect(this.out);
    } else {
      this.o1 = track(osc(c, P.wave, P.idle, t));
      this.o2 = track(osc(c, P.wave, P.idle, t)); this.o2.detune.value = 9;
      this.o3 = track(osc(c, 'sine', P.idle / 2, t));
      const mix = c.createGain(); mix.gain.value = 0.5;
      const subG = c.createGain(); subG.gain.value = P.sub;
      this.o1.connect(mix); this.o2.connect(mix); this.o3.connect(subG); subG.connect(mix);
      this.drive = c.createGain(); this.drive.gain.value = 1.2;
      const sh = c.createWaveShaper(); sh.curve = softClip(c);
      this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = 2;
      mix.connect(this.drive); this.drive.connect(sh); sh.connect(this.f);
      if (P.nasal) {
        const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 900; pk.Q.value = 2; pk.gain.value = 6;
        this.f.connect(pk); pk.connect(this.out);
      } else this.f.connect(this.out);
      // Burbujeo del V8: modulación de amplitud a media frecuencia.
      if (P.burble) {
        this.am = c.createGain(); this.am.gain.value = 0.75;
        this.lfo = track(osc(c, 'sine', P.idle / 2, t));
        const lg = c.createGain(); lg.gain.value = 0.25;
        this.lfo.connect(lg); lg.connect(this.am.gain);
        this.out.disconnect(); this.out.connect(this.am); this.am.connect(this.pan);
      }
      // Admisión: ruido filtrado que sube con el acelerador.
      this.intake = this.loopNoise('bandpass', 700, 1.2);
      this.intake.g.disconnect(); this.intake.g.connect(this.out);
    }
    if (P.turbo) {
      this.whistle = track(osc(c, 'sine', 1800, t));
      this.whG = c.createGain(); this.whG.gain.value = 0;
      this.whistle.connect(this.whG); this.whG.connect(this.fx);
    }
    this.skid = this.loopNoise('bandpass', 2100, 5, 1.6);
    this.gravel = this.loopNoise('lowpass', 420, 1.5, 0.7);
    this.roar = this.loopNoise('bandpass', 380, 1.4, 1);
    for (const n of this.nodes) n.start(t);
    this.rpm = 0; this.gear = 1; this.shiftT = 0; this.speed = 0;
  }

  loopNoise(type, f, q, rate = 1) {
    const c = this.c;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c); s.loop = true; s.playbackRate.value = rate;
    s.loopStart = 0; s.loopEnd = s.buffer.duration;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.value = 0;
    s.connect(fl); fl.connect(g); g.connect(this.fx);
    this.nodes.push(s);
    return { s, f: fl, g };
  }

  // k: corredor del simulador; throttle 0..1; on: si debe sonar; off: fuera de pista.
  update(k, throttle, on = true, off = false, dt = 1 / 60) {
    if (!this.ok) return;
    const c = this.c, t = c.currentTime, P = this.P, tc = 0.045;
    const sp = Math.hypot(k.vx, k.vy);
    const top = (k.P && k.P.maxSpeed) || 40;
    const s01 = Math.min(1.25, sp / top);
    const boosting = k.boostT > 0 || k.superT > 0;
    const air = !!k.air;
    // Revoluciones con marchas: dentro de cada marcha suben de 0.45 a 1; en primera desde ralentí.
    let rpm;
    if (P.electric || !P.gears) rpm = Math.min(1.1, 0.12 + s01 * 0.95);
    else {
      const g = Math.min(P.gears, Math.floor(Math.min(0.999, s01) * P.gears) + 1);
      const lo = (g - 1) / P.gears, frac = (Math.min(1.2, s01) - lo) * P.gears;
      rpm = g === 1 ? 0.12 + frac * 0.88 : 0.48 + frac * 0.52;
      if (g > this.gear && on) this.shift(t);
      this.gear = g;
    }
    if (air) rpm = Math.min(1.15, rpm + throttle * 0.2);
    rpm += throttle * 0.06 + (boosting ? 0.08 : 0);
    this.rpm += (rpm - this.rpm) * Math.min(1, dt * 14);
    const r = this.rpm;
    const lift = this.shiftT > t ? 0.45 : 1;

    if (P.electric) {
      const f = 180 + r * 1100;
      this.o1.frequency.setTargetAtTime(f, t, tc);
      this.o2.frequency.setTargetAtTime(f * 2.01, t, tc);
      this.out.gain.setTargetAtTime(on ? (0.02 + r * 0.05 + throttle * 0.02) : 0, t, 0.08);
    } else {
      const f = P.idle + (P.max - P.idle) * Math.min(1.15, r);
      this.o1.frequency.setTargetAtTime(f, t, tc);
      this.o2.frequency.setTargetAtTime(f, t, tc);
      this.o3.frequency.setTargetAtTime(f / 2, t, tc);
      if (this.lfo) this.lfo.frequency.setTargetAtTime(f / 2, t, tc);
      this.drive.gain.setTargetAtTime(0.9 + throttle * 1.6 + (boosting ? 0.8 : 0), t, tc);
      this.f.frequency.setTargetAtTime((350 + r * 2200 + throttle * 900) * P.cut, t, tc);
      const vol = on ? (0.05 + throttle * 0.05 + r * 0.045) * P.vol * lift : 0;
      this.out.gain.setTargetAtTime(vol, t, 0.06);
      this.intake.f.frequency.setTargetAtTime(500 + r * 1800, t, tc);
      this.intake.g.gain.setTargetAtTime(on ? throttle * 0.25 * r : 0, t, tc);
    }
    if (this.whG) {
      this.whistle.frequency.setTargetAtTime(1400 + r * 2600, t, 0.1);
      this.whG.gain.setTargetAtTime(on ? throttle * r * r * 0.012 : 0, t, 0.15);
    }
    // Derrape: chirrido de neumáticos; sube de tono al cargar el mini turbo.
    const drifting = k.drift && k.drift.on;
    const slide = drifting ? 1 : Math.max(0, Math.min(1, ((k.slip || 0) - 3) / 5));
    const skid = on && !air && !off && sp > 6 ? slide : 0;
    this.skid.f.frequency.setTargetAtTime(1700 + (drifting ? Math.min(2.5, k.drift.charge) * 260 : 0), t, 0.05);
    this.skid.g.gain.setTargetAtTime(skid * 0.07, t, 0.04);
    // Ripio/pasto fuera de la pista.
    const grav = on && off && !air ? Math.min(1, sp / 15) : 0;
    this.gravel.g.gain.setTargetAtTime(grav * 0.1, t, 0.05);
    this.gravel.s.playbackRate.setTargetAtTime(0.5 + Math.min(1, sp / 30) * 0.7, t, 0.1);
    // Llama del turbo.
    this.roar.g.gain.setTargetAtTime(on && boosting ? 0.08 : 0, t, boosting ? 0.03 : 0.2);
  }

  shift(t) {
    this.shiftT = t + 0.07;
    // Petardeo corto al cambiar de marcha.
    noise(this.c, this.fx, t + 0.02, { dur: 0.06, vol: 0.05 * this.P.vol, type: 'lowpass', f: 900 });
  }

  // Compatibilidad con la versión anterior.
  set(speed01, throttle, on = true) {
    this.update({ vx: speed01 * 40, vy: 0, P: { maxSpeed: 40 } }, throttle, on);
  }

  stop() {
    if (!this.ok) return;
    this.ok = false;
    const t = this.c.currentTime;
    for (const g of [this.out.gain, this.fx.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.05); }
    for (const n of this.nodes) { try { n.stop(t + 0.3); } catch { /* ya detenido */ } }
  }
}
