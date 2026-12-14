// Audio procedural con Web Audio: motores (uno por jugador, paneados), efectos y música chiptune.
let ctx = null;
let master, sfxBus, musicBus;
let muted = false;

export function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.7; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.22; musicBus.connect(master);
  }
  return ctx;
}

export function unlockAudio() {
  const c = audioCtx();
  if (c && c.state === 'suspended') c.resume();
}
window.addEventListener('keydown', unlockAudio);
window.addEventListener('pointerdown', unlockAudio);

export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.8; }
export function isMuted() { return muted; }

let noiseBuf = null;
function noise() {
  const c = audioCtx();
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function tone({ f = 440, f2 = null, type = 'square', dur = 0.1, vol = 0.2, pan = 0, delay = 0, bus = null }) {
  const c = audioCtx(); if (!c || c.state !== 'running') return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  const p = c.createStereoPanner ? c.createStereoPanner() : null;
  o.connect(g);
  if (p) { p.pan.value = pan; g.connect(p); p.connect(bus || sfxBus); } else g.connect(bus || sfxBus);
  o.start(t); o.stop(t + dur + 0.02);
}

function burst({ dur = 0.2, vol = 0.3, freq = 1200, q = 1, pan = 0, type = 'lowpass', f2 = null }) {
  const c = audioCtx(); if (!c || c.state !== 'running') return;
  const t = c.currentTime;
  const s = c.createBufferSource(); s.buffer = noise();
  const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  const p = c.createStereoPanner ? c.createStereoPanner() : null;
  s.connect(f); f.connect(g);
  if (p) { p.pan.value = pan; g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

export const sfx = {
  nav: () => tone({ f: 660, dur: 0.05, vol: 0.08, type: 'square' }),
  ok: () => { tone({ f: 660, dur: 0.07, vol: 0.1 }); tone({ f: 990, dur: 0.1, vol: 0.1, delay: 0.06 }); },
  back: () => tone({ f: 440, f2: 260, dur: 0.1, vol: 0.1 }),
  count: () => tone({ f: 440, dur: 0.25, vol: 0.18, type: 'square' }),
  go: () => { tone({ f: 880, dur: 0.5, vol: 0.2, type: 'square' }); tone({ f: 1320, dur: 0.5, vol: 0.1, type: 'triangle' }); },
  box: (pan) => { tone({ f: 1200, f2: 2400, dur: 0.12, vol: 0.12, pan, type: 'triangle' }); },
  roulette: (pan) => tone({ f: 1600 + Math.random() * 600, dur: 0.03, vol: 0.05, pan }),
  itemReady: (pan) => { tone({ f: 1046, dur: 0.08, vol: 0.12, pan }); tone({ f: 1568, dur: 0.14, vol: 0.12, pan, delay: 0.07 }); },
  boost: (pan) => burst({ dur: 0.6, vol: 0.35, freq: 400, f2: 3000, type: 'bandpass', q: 2, pan }),
  miniturbo: (pan, lvl) => { burst({ dur: 0.35, vol: 0.25, freq: 800, f2: 2500, type: 'bandpass', q: 3, pan }); tone({ f: lvl > 1 ? 900 : 700, f2: 1400, dur: 0.2, vol: 0.08, pan }); },
  bump: (pan, imp) => { burst({ dur: 0.18, vol: Math.min(0.5, 0.1 + imp * 0.03), freq: 500, pan }); tone({ f: 90, f2: 50, dur: 0.15, vol: 0.2, type: 'sine', pan }); },
  hit: (pan) => { burst({ dur: 0.4, vol: 0.35, freq: 1800, f2: 200, pan }); tone({ f: 600, f2: 120, dur: 0.4, vol: 0.12, type: 'sawtooth', pan }); },
  splash: (pan) => burst({ dur: 0.8, vol: 0.4, freq: 2500, f2: 300, pan }),
  jump: (pan) => tone({ f: 300, f2: 700, dur: 0.25, vol: 0.12, pan, type: 'triangle' }),
  glide: (pan) => burst({ dur: 0.5, vol: 0.12, freq: 600, f2: 1500, type: 'bandpass', pan }),
  land: (pan) => { tone({ f: 120, f2: 60, dur: 0.12, vol: 0.18, type: 'sine', pan }); },
  shoot: (pan) => tone({ f: 900, f2: 300, dur: 0.18, vol: 0.12, pan, type: 'square' }),
  drop: (pan) => tone({ f: 300, f2: 150, dur: 0.15, vol: 0.12, pan, type: 'triangle' }),
  shield: (pan) => { tone({ f: 500, f2: 1500, dur: 0.3, vol: 0.12, pan, type: 'sine' }); },
  repair: (pan) => { [523, 659, 784, 1046].forEach((f, i) => tone({ f, dur: 0.12, vol: 0.1, pan, delay: i * 0.07, type: 'triangle' })); },
  ink: (pan) => burst({ dur: 0.5, vol: 0.25, freq: 300, pan }),
  rain: (pan) => burst({ dur: 1.2, vol: 0.15, freq: 4000, type: 'highpass', pan }),
  steal: (pan) => { tone({ f: 1500, f2: 400, dur: 0.3, vol: 0.12, pan }); },
  gull: (pan) => { tone({ f: 1800, f2: 1300, dur: 0.15, vol: 0.08, pan, type: 'sawtooth' }); tone({ f: 1700, f2: 1200, dur: 0.15, vol: 0.08, pan, delay: 0.17, type: 'sawtooth' }); },
  lap: (pan) => { [784, 988, 1175].forEach((f, i) => tone({ f, dur: 0.12, vol: 0.12, pan, delay: i * 0.09 })); },
  finalLap: (pan) => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone({ f, dur: 0.12, vol: 0.14, pan, delay: i * 0.1 })); },
  finish: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ f, dur: 0.2, vol: 0.15, delay: i * 0.12, type: 'square' })); },
  wrecked: (pan) => { burst({ dur: 0.9, vol: 0.4, freq: 300, pan }); tone({ f: 200, f2: 40, dur: 0.8, vol: 0.18, type: 'sawtooth', pan }); },
  pause: () => tone({ f: 520, dur: 0.08, vol: 0.1, type: 'triangle' }),
};

// Motor continuo por jugador humano.
export class Engine {
  constructor(pan) {
    const c = audioCtx();
    this.ok = !!c;
    if (!c) return;
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth';
    this.o2 = c.createOscillator(); this.o2.type = 'square';
    this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 600;
    this.g = c.createGain(); this.g.gain.value = 0;
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    this.o1.connect(this.f); this.o2.connect(this.f); this.f.connect(this.g);
    if (p) { p.pan.value = pan; this.g.connect(p); p.connect(sfxBus); } else this.g.connect(sfxBus);
    this.o1.start(); this.o2.start();
  }
  set(speed01, throttle, on = true) {
    if (!this.ok) return;
    const c = audioCtx();
    const t = c.currentTime;
    const f = 55 + speed01 * 160 + throttle * 20;
    this.o1.frequency.setTargetAtTime(f, t, 0.05);
    this.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
    this.f.frequency.setTargetAtTime(400 + speed01 * 1400 + throttle * 300, t, 0.05);
    this.g.gain.setTargetAtTime(on ? 0.05 + throttle * 0.03 + speed01 * 0.03 : 0, t, 0.08);
  }
  stop() {
    if (!this.ok) return;
    try { this.g.gain.value = 0; this.o1.stop(); this.o2.stop(); } catch (e) { /* ya detenido */ }
    this.ok = false;
  }
}

// Música: secuenciador simple con planificación anticipada.
const SONGS = {
  menu: { bpm: 112, bass: [36, 36, 43, 43, 41, 41, 38, 38], lead: [72, 0, 76, 79, 77, 0, 74, 72, 74, 0, 72, 69, 67, 0, 69, 72] },
  race: { bpm: 148, bass: [33, 33, 45, 33, 36, 36, 48, 36, 31, 31, 43, 31, 35, 35, 47, 35], lead: [69, 72, 76, 72, 79, 76, 72, 76, 67, 71, 74, 71, 79, 74, 71, 74, 64, 67, 72, 67, 76, 72, 67, 72, 66, 69, 74, 69, 78, 74, 71, 74] },
  results: { bpm: 100, bass: [36, 43, 40, 43, 41, 45, 43, 47], lead: [72, 76, 79, 84, 81, 77, 79, 0] },
};
let musicTimer = null, musicSong = null, nextNote = 0, step = 0;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function playMusic(name) {
  const c = audioCtx();
  if (!c) return;
  if (musicSong === name && musicTimer) return;
  stopMusic();
  musicSong = name;
  step = 0;
  nextNote = c.currentTime + 0.1;
  const song = SONGS[name];
  musicTimer = setInterval(() => {
    if (c.state !== 'running') { nextNote = c.currentTime + 0.1; return; }
    const sp = 60 / song.bpm / 2;
    while (nextNote < c.currentTime + 0.25) {
      const b = song.bass[Math.floor(step / 2) % song.bass.length];
      if (step % 2 === 0) tone({ f: mtof(b), dur: sp * 1.8, vol: 0.3, type: 'triangle', bus: musicBus, delay: nextNote - c.currentTime });
      const l = song.lead[step % song.lead.length];
      if (l) tone({ f: mtof(l), dur: sp * 0.9, vol: 0.12, type: 'square', bus: musicBus, delay: nextNote - c.currentTime });
      if (step % 4 === 2) burstAt(nextNote - c.currentTime);
      nextNote += sp; step++;
    }
  }, 60);
}
function burstAt(delay) {
  const c = audioCtx(); if (!c) return;
  const t = c.currentTime + Math.max(0, delay);
  const s = c.createBufferSource(); s.buffer = noise();
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
  const g = c.createGain(); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  s.connect(f); f.connect(g); g.connect(musicBus); s.start(t); s.stop(t + 0.06);
}
export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null; musicSong = null;
}
