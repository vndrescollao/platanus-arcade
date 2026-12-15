// Bloques de síntesis que sirven igual para AudioContext (juego) y OfflineAudioContext (muestras).
// Cada función recibe el contexto, el nodo destino y el tiempo de inicio.

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const cache = new WeakMap();
function store(c) {
  let s = cache.get(c);
  if (!s) { s = {}; cache.set(c, s); }
  return s;
}

// Ruido blanco (2 s) compartido.
export function noiseBuf(c) {
  const s = store(c);
  if (!s.noise) {
    const n = Math.floor(c.sampleRate * 2);
    s.noise = c.createBuffer(1, n, c.sampleRate);
    const d = s.noise.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < n; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; d[i] = (seed / 0x3fffffff) - 1; }
  }
  return s.noise;
}

// Ondas de pulso (chiptune) y ondas para motores.
export function wave(c, name) {
  const s = store(c);
  s.waves = s.waves || {};
  if (s.waves[name]) return s.waves[name];
  const N = 48;
  const real = new Float32Array(N), imag = new Float32Array(N);
  if (name.startsWith('pulse')) {
    const d = Number(name.slice(5)) / 100;
    for (let n = 1; n < N; n++) imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * d);
  } else if (name === 'engine') {
    // Combustión: fundamental débil, armónicos 2-4 fuertes, cola áspera.
    const amp = [0, 0.55, 1, 0.7, 0.85, 0.35, 0.45, 0.2, 0.28, 0.12, 0.16, 0.08, 0.1];
    for (let n = 1; n < N; n++) imag[n] = (amp[n] ?? 0.5 / n) * (n % 2 ? 1 : -1);
  } else if (name === 'diesel') {
    const amp = [0, 1, 0.9, 0.8, 0.5, 0.6, 0.3, 0.35, 0.2, 0.25, 0.1];
    for (let n = 1; n < N; n++) real[n] = amp[n] ?? 0.6 / n;
  } else if (name === 'buzz') {
    for (let n = 1; n < N; n++) imag[n] = (n % 3 === 0 ? 0.3 : 1) / Math.pow(n, 0.85);
  } else if (name === 'reed') {
    // Acordeón: lengüeta con muchos armónicos.
    [0, 1, 0.75, 0.6, 0.5, 0.42, 0.35, 0.28, 0.22, 0.18, 0.14, 0.11, 0.09].forEach((a, n) => { imag[n] = a; });
  } else if (name === 'flute') {
    [0, 1, 0.22, 0.07, 0.03].forEach((a, n) => { imag[n] = a; });
  } else if (name === 'steel') {
    [0, 1, 0.5, 0.22, 0.28, 0.05, 0.1].forEach((a, n) => { real[n] = a; });
  } else if (name === 'marimba') {
    [0, 1, 0, 0, 0.35, 0, 0, 0, 0, 0.08].forEach((a, n) => { imag[n] = a; });
  } else if (name === 'organ') {
    [0, 1, 0.6, 0.15, 0.4, 0, 0.2, 0, 0.12].forEach((a, n) => { imag[n] = a; });
  }
  s.waves[name] = c.createPeriodicWave(real, imag);
  return s.waves[name];
}

export function osc(c, type, f, t) {
  const o = c.createOscillator();
  if (['sine', 'square', 'sawtooth', 'triangle'].includes(type)) o.type = type;
  else o.setPeriodicWave(wave(c, type));
  o.frequency.setValueAtTime(f, t);
  return o;
}

export function panner(c, pan, dest) {
  if (!pan || !c.createStereoPanner) return dest;
  const p = c.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(dest);
  return p;
}

// Impulso de reverb sintético (sala pequeña y brillante).
function impulse(c, secs = 1.6, decay = 3.2) {
  const n = Math.floor(c.sampleRate * secs);
  const b = c.createBuffer(2, n, c.sampleRate);
  let seed = 777;
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const r = (seed / 0x3fffffff) - 1;
      const x = i / n;
      d[i] = r * Math.pow(1 - x, decay) * (i < 40 ? i / 40 : 1);
    }
  }
  return b;
}

// Mezcla: master → compresor → salida; buses de música (con ducking), efectos e interfaz;
// envíos de reverb y eco para la música.
export function buildBuses(c, dest) {
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
  const master = c.createGain(); master.gain.value = 0.8;
  const analyser = c.createAnalyser(); analyser.fftSize = 128; analyser.smoothingTimeConstant = 0.75;
  master.connect(comp); comp.connect(analyser); analyser.connect(dest);
  const duck = c.createGain(); duck.connect(master);
  const music = c.createGain(); music.connect(duck);
  const sfx = c.createGain(); sfx.connect(master);
  const ui = c.createGain(); ui.connect(master);
  // Reverb compartida.
  const rev = c.createGain(); rev.gain.value = 1;
  const conv = c.createConvolver(); conv.buffer = impulse(c);
  const revOut = c.createGain(); revOut.gain.value = 0.32;
  rev.connect(conv); conv.connect(revOut); revOut.connect(music);
  // Eco de la música (tiempo según el tempo de la canción).
  const del = c.createGain();
  const dl = c.createDelay(1.5); dl.delayTime.value = 0.3;
  const fb = c.createGain(); fb.gain.value = 0.32;
  const dlf = c.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2600;
  const delOut = c.createGain(); delOut.gain.value = 0.42;
  del.connect(dl); dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(delOut); delOut.connect(music);
  // Reverb aparte, más corta, para efectos (choques, campanas).
  const sfxRev = c.createGain();
  const conv2 = c.createConvolver(); conv2.buffer = impulse(c, 0.9, 4);
  const sfxRevOut = c.createGain(); sfxRevOut.gain.value = 0.35;
  sfxRev.connect(conv2); conv2.connect(sfxRevOut); sfxRevOut.connect(sfx);
  return { c, master, comp, analyser, duck, music, sfx, ui, rev, del, delayNode: dl, sfxRev };
}

// ---------- Voces melódicas ----------
// Preset: { wave, voices: [detune cents...], cut, cutEnv, q, a, d, s, r, vol, vib, sub, rev, del, glideFrom }
export function voice(c, dest, t, midi, dur, P, sends = null, pan = 0) {
  const f = mtof(midi);
  const out = c.createGain();
  const a = P.a ?? 0.005, d = P.d ?? 0.1, s = P.s ?? 0.6, r = P.r ?? 0.08, vol = P.vol ?? 0.2;
  const end = t + dur;
  const g = out.gain;
  g.setValueAtTime(0, t);
  g.linearRampToValueAtTime(vol, t + a);
  g.setTargetAtTime(vol * s, t + a, d / 3);
  g.setValueAtTime(vol * s, Math.max(t + a, end - 0.001));
  // Release (cancelAndHold no está en todos los motores: aproximamos con setTarget).
  g.setTargetAtTime(0, end, r / 3);
  const stopAt = end + r * 2 + 0.05;
  let node = out;
  if (P.cut) {
    const fl = c.createBiquadFilter(); fl.type = P.filter || 'lowpass';
    fl.Q.value = P.q ?? 1;
    const base = P.cut * (P.keyTrack ? Math.pow(f / 440, 0.5) : 1);
    if (P.cutEnv) {
      fl.frequency.setValueAtTime(base + P.cutEnv, t);
      fl.frequency.setTargetAtTime(base, t, P.cutDecay ?? 0.08);
    } else fl.frequency.setValueAtTime(base, t);
    fl.connect(out);
    node = fl;
  }
  const oscs = [];
  const det = P.voices || [0];
  for (const dc of det) {
    const o = osc(c, P.wave || 'square', f, t);
    o.detune.setValueAtTime(dc, t);
    if (P.glideFrom) { o.frequency.setValueAtTime(mtof(midi + P.glideFrom), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); }
    if (P.drop) o.frequency.exponentialRampToValueAtTime(f * P.drop, end + r);
    const og = c.createGain(); og.gain.value = 1 / Math.sqrt(det.length);
    o.connect(og); og.connect(node);
    oscs.push(o);
  }
  if (P.sub) {
    const o = osc(c, 'sine', f / 2, t);
    const og = c.createGain(); og.gain.value = P.sub;
    o.connect(og); og.connect(out);
    oscs.push(o);
  }
  if (P.vib && dur > (P.vib.delay ?? 0.15)) {
    const l = c.createOscillator(); l.frequency.value = P.vib.rate ?? 5.5;
    const lg = c.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.setValueAtTime(0, t + (P.vib.delay ?? 0.15));
    lg.gain.linearRampToValueAtTime(P.vib.depth ?? 12, t + (P.vib.delay ?? 0.15) + 0.2);
    l.connect(lg);
    for (const o of oscs) lg.connect(o.detune);
    l.start(t); l.stop(stopAt);
  }
  const p = panner(c, pan, dest);
  out.connect(p);
  if (sends) {
    if (P.rev && sends.rev) { const sg = c.createGain(); sg.gain.value = P.rev; out.connect(sg); sg.connect(sends.rev); }
    if (P.del && sends.del) { const sg = c.createGain(); sg.gain.value = P.del; out.connect(sg); sg.connect(sends.del); }
  }
  for (const o of oscs) { o.start(t); o.stop(stopAt); }
}

// ---------- Ruido filtrado (golpes, aire, agua) ----------
export function noise(c, dest, t, { dur = 0.2, vol = 0.3, type = 'lowpass', f = 1200, f2 = null, q = 0.7, a = 0.002, curve = 'exp', rate = 1, send = null, sendAmt = 0 } = {}) {
  const s = c.createBufferSource(); s.buffer = noiseBuf(c); s.loop = true; s.playbackRate.value = rate;
  const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  else { g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.linearRampToValueAtTime(0, t + dur); }
  s.connect(fl); fl.connect(g); g.connect(dest);
  if (send && sendAmt) { const sg = c.createGain(); sg.gain.value = sendAmt; g.connect(sg); sg.connect(send); }
  const off = ((t * 7919) % 1.4);
  s.start(t, off); s.stop(t + dur + 0.05);
}

// Tono simple con barrido de frecuencia.
export function blip(c, dest, t, { f = 440, f2 = null, type = 'square', dur = 0.1, vol = 0.2, a = 0.002, curve = 'exp', send = null, sendAmt = 0 } = {}) {
  const o = osc(c, type, f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  else { g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur); }
  o.connect(g); g.connect(dest);
  if (send && sendAmt) { const sg = c.createGain(); sg.gain.value = sendAmt; g.connect(sg); sg.connect(send); }
  o.start(t); o.stop(t + dur + 0.03);
}

// ---------- Batería ----------
export const drums = {
  kick(c, d, t, v = 1) {
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.07); o.frequency.exponentialRampToValueAtTime(40, t + 0.3);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9 * v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    const sh = c.createWaveShaper(); sh.curve = softClip(c);
    o.connect(g); g.connect(sh); sh.connect(d);
    o.start(t); o.stop(t + 0.36);
    noise(c, d, t, { dur: 0.012, vol: 0.25 * v, type: 'highpass', f: 2500 });
  },
  snare(c, d, t, v = 1, sends) {
    noise(c, d, t, { dur: 0.19, vol: 0.42 * v, type: 'bandpass', f: 2600, q: 0.6, send: sends && sends.rev, sendAmt: 0.25 });
    noise(c, d, t, { dur: 0.1, vol: 0.2 * v, type: 'highpass', f: 6000 });
    blip(c, d, t, { f: 210, f2: 165, type: 'triangle', dur: 0.09, vol: 0.38 * v });
  },
  clap(c, d, t, v = 1, sends) {
    for (let i = 0; i < 3; i++) noise(c, d, t + i * 0.011, { dur: 0.03, vol: 0.28 * v, type: 'bandpass', f: 1300, q: 1.2 });
    noise(c, d, t + 0.033, { dur: 0.16, vol: 0.3 * v, type: 'bandpass', f: 1200, q: 1, send: sends && sends.rev, sendAmt: 0.35 });
  },
  hat(c, d, t, v = 1) { noise(c, d, t, { dur: 0.035, vol: 0.16 * v, type: 'highpass', f: 8000, q: 0.8 }); },
  ohat(c, d, t, v = 1) { noise(c, d, t, { dur: 0.22, vol: 0.13 * v, type: 'highpass', f: 7000, q: 0.8 }); },
  shaker(c, d, t, v = 1) { noise(c, d, t, { dur: 0.05, vol: 0.08 * v, type: 'bandpass', f: 6500, q: 1.5, a: 0.015 }); },
  crash(c, d, t, v = 1, sends) {
    noise(c, d, t, { dur: 1.6, vol: 0.2 * v, type: 'highpass', f: 4200, q: 0.5, send: sends && sends.rev, sendAmt: 0.3 });
    noise(c, d, t, { dur: 0.5, vol: 0.12 * v, type: 'bandpass', f: 3000, q: 0.7 });
  },
  conga(c, d, t, v = 1, sends, f = 330) {
    blip(c, d, t, { f: f * 1.15, f2: f, type: 'sine', dur: 0.16, vol: 0.4 * v, send: sends && sends.rev, sendAmt: 0.15 });
    noise(c, d, t, { dur: 0.015, vol: 0.12 * v, type: 'bandpass', f: 2500, q: 2 });
  },
  guiro(c, d, t, v = 1) {
    for (let i = 0; i < 5; i++) noise(c, d, t + i * 0.014, { dur: 0.012, vol: 0.09 * v, type: 'bandpass', f: 3800, q: 3 });
  },
  cowbell(c, d, t, v = 1) {
    blip(c, d, t, { f: 800, type: 'square', dur: 0.12, vol: 0.05 * v });
    blip(c, d, t, { f: 540, type: 'square', dur: 0.12, vol: 0.05 * v });
  },
  tom(c, d, t, v = 1, sends, f = 140) {
    blip(c, d, t, { f, f2: f * 0.62, type: 'sine', dur: 0.22, vol: 0.55 * v, send: sends && sends.rev, sendAmt: 0.2 });
    noise(c, d, t, { dur: 0.03, vol: 0.1 * v, type: 'bandpass', f: 1500 });
  },
};

function softClip(c) {
  const s = store(c);
  if (!s.clip) {
    const n = 1024; s.clip = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; s.clip[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); }
  }
  return s.clip;
}
export { softClip };
