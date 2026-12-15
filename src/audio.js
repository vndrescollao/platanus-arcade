// Fachada de audio: todo el sonido del juego es sintetizado (Web Audio), sin archivos.
// Ver src/audio/ para el núcleo, los efectos, el motor y la música.
import { audioCtx, buses, running, duck, settings, setVolume, applyVolumes } from './audio/core.js';
import { RECIPES, ITEM_SFX } from './audio/sfx.js';
import { Engine as EngineVoice } from './audio/engine.js';
import { startSong, stopSong, songFinal, currentSong } from './audio/music.js';
import { panner } from './audio/synth.js';
import { SONGS, songForCircuit, RACE_SONGS } from './audio/songs.js';

export { audioCtx, unlockAudio, setMuted, isMuted, settings, setVolume } from './audio/core.js';
export { SONGS, songForCircuit, RACE_SONGS };
// Orden para el selector de temas de la pantalla SONIDO.
export const JUKEBOX = ['plaza', ...RACE_SONGS, 'podio'];

// Límite de voces simultáneas por efecto (evita saturar con 8 corredores chocando a la vez).
const lastPlay = {};
const MIN_GAP = { draft: 0.3, gullAlert: 0.8, bump: 0.06, kartBump: 0.06, box: 0.04, roulette: 0.03, nav: 0.025, tick: 0.03, hit: 0.05, splash: 0.1 };
const UI = new Set(['nav', 'ok', 'back', 'pause', 'tick']);

function play(name, pan = 0, ...args) {
  if (!running()) return;
  const b = buses(), c = b.c, t = c.currentTime;
  const gap = MIN_GAP[name] || 0.02;
  if (lastPlay[name] && t - lastPlay[name] < gap) return;
  lastPlay[name] = t;
  const d = panner(c, pan || 0, UI.has(name) ? b.ui : b.sfx);
  RECIPES[name]({ c, d, t: t + 0.005, rev: b.sfxRev }, ...args);
}

export const sfx = {};
for (const name of Object.keys(RECIPES)) sfx[name] = (pan, ...args) => play(name, pan, ...args);
// Firmas anteriores: sfx.miniturbo(pan, lvl), sfx.bump(pan, impact) siguen funcionando.
sfx.finalLap = (pan) => { play('finalLap', pan); duck(0.3, 0.9); songFinal(); };
// Comodines: sfx.item('aceite', 'use' | 'hit' | 'end' | 'bounce', pan, ...args)
sfx.item = (id, phase, pan, ...args) => { const r = ITEM_SFX[id] && ITEM_SFX[id][phase]; if (r) play(r, pan, ...args); };
export { ITEM_SFX };
sfx.finish = (pan) => { play('finish', pan); duck(0.25, 1.4); };

export class Engine {
  constructor(pan = 0, body = 'kart', part = 'bencina') {
    const c = audioCtx();
    this.v = c ? new EngineVoice(c, buses().sfx, pan, body, part) : null;
  }
  update(k, throttle, on, off, dt) { if (this.v) this.v.update(k, throttle, on, off, dt); }
  set(speed01, throttle, on) { if (this.v) this.v.set(speed01, throttle, on); }
  stop() { if (this.v) this.v.stop(); }
}

// Música: 'menu', 'race' (o el id de una canción), 'results'.
const ALIAS = { menu: 'plaza', results: 'podio', race: 'diagonal' };
export function playMusic(name) {
  const c = audioCtx();
  if (!c) return;
  startSong(c, buses(), ALIAS[name] || name);
}
export function stopMusic(fade = 0.4) { stopSong(fade); }
export function musicFinalLap() { songFinal(); }
export function nowPlaying() { return currentSong(); }
export { applyVolumes };
