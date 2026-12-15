// Núcleo de audio: contexto Web Audio, mezcla (general, música, efectos), reverb y ajustes guardados.
// Todo el sonido del juego es sintetizado en tiempo real: no hay archivos de audio.
import { buildBuses } from './synth.js';

const KEY = 'turbo-conce-audio-v1';
export const settings = { master: 8, music: 6, sfx: 8 }; // 0..10
let muted = false;
let ctx = null;
let bus = null; // { c, master, music, sfx, ui, rev, del, duck }

function loadSettings() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && typeof v === 'object') for (const k of ['master', 'music', 'sfx']) {
      if (Number.isInteger(v[k]) && v[k] >= 0 && v[k] <= 10) settings[k] = v[k];
    }
  } catch { /* sin almacenamiento */ }
}
loadSettings();

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* sin almacenamiento */ }
}

// Curva perceptual: 0..10 → ganancia (0 es silencio).
export const curve = (v) => (v <= 0 ? 0 : Math.pow(v / 10, 2));

export function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return null; }
    bus = buildBuses(ctx, ctx.destination);
    applyVolumes(true);
  }
  return ctx;
}

export function buses() { audioCtx(); return bus; }

export function applyVolumes(instant = false) {
  if (!bus) return;
  const t = ctx.currentTime;
  const set = (p, v) => { if (instant) p.setValueAtTime(v, t); else p.setTargetAtTime(v, t, 0.05); };
  set(bus.master.gain, muted ? 0 : curve(settings.master) * 0.9);
  set(bus.music.gain, curve(settings.music) * 0.8);
  set(bus.sfx.gain, curve(settings.sfx));
  set(bus.ui.gain, curve(settings.sfx) * 0.9);
}

export function setVolume(kind, v) {
  settings[kind] = Math.max(0, Math.min(10, Math.round(v)));
  applyVolumes();
  saveSettings();
}

export function unlockAudio() {
  const c = audioCtx();
  if (c && c.state === 'suspended') c.resume();
}
window.addEventListener('keydown', unlockAudio);
window.addEventListener('pointerdown', unlockAudio);
// Los mandos no generan eventos del DOM: el bucle de entrada llama unlockAudio al detectar un botón.

export function setMuted(m) { muted = !!m; applyVolumes(); }
export function isMuted() { return muted; }

export function running() { return ctx && ctx.state === 'running'; }

// Baja la música un momento para que se escuche un efecto importante (vuelta final, meta).
export function duck(amount = 0.35, hold = 0.8) {
  if (!bus) return;
  const t = ctx.currentTime, g = bus.duck.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(amount, t, 0.03);
  g.setTargetAtTime(1, t + hold, 0.35);
}
