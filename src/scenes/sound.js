// Ajustes de sonido: volumen general, música y efectos, y un tocadiscos para escuchar los temas.
import Phaser from 'phaser';
import { W, H } from '../config.js';
import { C, themeBg, lacePanel, ribbon } from '../theme.js';
import { game, saveGame } from '../state.js';
import { inputs } from '../input.js';
import { txt, setTxt, pill } from '../ui.js';
import { sfx, playMusic, settings, setVolume, setMuted, unlockAudio, SONGS, nowPlaying, audioCtx } from '../audio.js';
import { buses } from '../audio/core.js';

const ROWS = ['on', 'master', 'music', 'sfx', 'song', 'back'];
const NAMES = { on: 'SONIDO', master: 'GENERAL', music: 'MÚSICA', sfx: 'EFECTOS', song: 'TEMA', back: 'VOLVER' };
const SONG_IDS = ['plaza', 'diagonal', 'puentes', 'cerro', 'costanera', 'podio'];
const Y0 = 84, DY = 34, BX = 250;

export class SoundScene extends Phaser.Scene {
  constructor() { super('sound'); }

  create() {
    themeBg(this, W, H);
    lacePanel(this, 40, 62, W - 80, 216);
    txt(this, W / 2 + 2, 32 + 2, 'SONIDO', C.pink, 3, 0.5, 0.5);
    txt(this, W / 2, 32, 'SONIDO', C.berry, 3, 0.5, 0.5);
    this.band = ribbon(this, W / 2, 0, W - 112, 22);
    this.rows = ROWS.map((r, i) => ({
      label: txt(this, 64, Y0 + i * DY, NAMES[r], C.ink, 2, 0, 0.5),
      val: txt(this, W - 64, Y0 + i * DY, '', C.berry, 2, 1, 0.5),
    }));
    this.bars = this.add.graphics();
    this.eq = this.add.graphics();
    this.row = 1;
    this.songIdx = Math.max(0, SONG_IDS.indexOf(nowPlaying() || 'plaza'));
    this.freq = null;
    this.refresh();
    window.__turbo.scene = 'sound';
  }

  change(r, d) {
    if (r === 'on') {
      game.muted = !game.muted; setMuted(game.muted); saveGame();
      if (!game.muted) sfx.ok();
      return true;
    }
    if (r === 'master' || r === 'music' || r === 'sfx') {
      const v = settings[r] + d;
      if (v < 0 || v > 10) return false;
      setVolume(r, v);
      if (game.muted && v > 0) { game.muted = false; setMuted(false); saveGame(); }
      sfx.tick(0, v);
      return true;
    }
    if (r === 'song') {
      this.songIdx = (this.songIdx + d + SONG_IDS.length) % SONG_IDS.length;
      playMusic(SONG_IDS[this.songIdx]);
      sfx.nav();
      return true;
    }
    return false;
  }

  update(time) {
    const now = time;
    const any = (f) => inputs.some(f);
    let dirty = false;
    if (any((p) => p.nav('down', now))) { this.row = (this.row + 1) % ROWS.length; sfx.nav(); dirty = true; }
    if (any((p) => p.nav('up', now))) { this.row = (this.row - 1 + ROWS.length) % ROWS.length; sfx.nav(); dirty = true; }
    const r = ROWS[this.row];
    if (any((p) => p.nav('right', now)) && this.change(r, 1)) dirty = true;
    if (any((p) => p.nav('left', now)) && this.change(r, -1)) dirty = true;
    if (any((p) => p.pressed('confirm') || p.pressed('start'))) {
      unlockAudio();
      if (r === 'back') { this.leave(); return; }
      if (this.change(r, 1)) dirty = true;
    }
    if (any((p) => p.pressed('back'))) { this.leave(); return; }
    if (dirty) this.refresh();
    this.drawEq();
  }

  leave() {
    sfx.back();
    playMusic('menu');
    this.scene.start('title', { sel: 2 });
  }

  refresh() {
    const b = this.bars;
    b.clear();
    this.band.setY(Y0 + this.row * DY - 13);
    ROWS.forEach((r, i) => {
      const sel = i === this.row;
      const row = this.rows[i];
      row.label.setTint(sel ? C.white : C.ink);
      let v = '';
      if (r === 'on') v = game.muted ? 'NO' : 'SÍ';
      else if (r === 'song') v = (sel ? '◀ ' : '') + SONGS[SONG_IDS[this.songIdx]].name + (sel ? ' ▶' : '');
      else if (r !== 'back') {
        const n = settings[r], y = Y0 + i * DY - 4;
        pill(b, BX, y, 260, 8, game.muted ? 0 : n / 10, sel ? C.white : C.rose, sel ? C.berry : C.blush);
        v = String(n);
      }
      setTxt(row.val, v).setTint(sel ? C.white : C.berry);
    });
  }

  // Ecualizador pixelado con lo que está sonando.
  drawEq() {
    const c = audioCtx();
    const g = this.eq;
    g.clear();
    if (!c) return;
    const an = buses().analyser;
    if (!this.freq) this.freq = new Uint8Array(an.frequencyBinCount);
    an.getByteFrequencyData(this.freq);
    const n = 32, w = 12, x0 = W / 2 - (n * w) / 2, y0 = H - 12;
    for (let i = 0; i < n; i++) {
      const v = this.freq[Math.min(this.freq.length - 1, Math.floor(Math.pow(i / n, 1.6) * 52) + 1)] / 255;
      const h = Math.round(v * 9);
      for (let j = 0; j < h; j++) g.fillStyle(j > 6 ? C.berry : j > 3 ? C.rose : C.pink, 1).fillRect(x0 + i * w, y0 - j * 4, w - 3, 3);
    }
  }
}
