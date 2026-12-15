// Ajustes de sonido: volumen general, música y efectos, y un tocadiscos para escuchar los temas.
import Phaser from 'phaser';
import { W, H, PAL } from '../config.js';
import { game, saveGame } from '../state.js';
import { inputs } from '../input.js';
import { txt, setTxt, panel } from '../ui.js';
import { sfx, playMusic, settings, setVolume, setMuted, unlockAudio, SONGS, nowPlaying, audioCtx } from '../audio.js';
import { buses } from '../audio/core.js';

const ROWS = ['on', 'master', 'music', 'sfx', 'song', 'back'];
const NAMES = { on: 'SONIDO', master: 'GENERAL', music: 'MÚSICA', sfx: 'EFECTOS', song: 'TEMA', back: 'VOLVER' };
const SONG_IDS = ['plaza', 'diagonal', 'puentes', 'cerro', 'costanera', 'podio'];
const Y0 = 92, DY = 36, BX = 300;

export class SoundScene extends Phaser.Scene {
  constructor() { super('sound'); }

  create() {
    this.cameras.main.setBackgroundColor(PAL.bg);
    const g = this.add.graphics();
    for (let y = 0; y < H; y += 2) g.fillStyle(0x0f1405, 1).fillRect(0, y, W, 1);
    panel(g, 40, 70, W - 80, 236, PAL.panel, PAL.frame);
    txt(this, W / 2 + 2, 36 + 2, 'SONIDO', PAL.pink, 4, 0.5, 0.5);
    txt(this, W / 2, 36, 'SONIDO', PAL.lime, 4, 0.5, 0.5);
    this.rows = ROWS.map((r, i) => ({
      label: txt(this, 64, Y0 + i * DY, NAMES[r], PAL.slate, 2, 0, 0.5),
      val: txt(this, W - 64, Y0 + i * DY, '', PAL.white, 2, 1, 0.5),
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
    ROWS.forEach((r, i) => {
      const sel = i === this.row;
      const row = this.rows[i];
      row.label.setTint(sel ? PAL.lime : PAL.slate);
      setTxt(row.label, (sel ? '▶ ' : '') + NAMES[r]);
      let v = '';
      if (r === 'on') v = game.muted ? 'NO' : 'SÍ';
      else if (r === 'song') v = '◀ ' + SONGS[SONG_IDS[this.songIdx]].name + ' ▶';
      else if (r !== 'back') {
        const n = settings[r], y = Y0 + i * DY - 6;
        for (let s = 0; s < 10; s++) {
          const on = s < n && !game.muted;
          b.fillStyle(on ? (sel ? PAL.lime : PAL.limeSoft) : 0x2a300c, 1).fillRect(BX + s * 22, y + (9 - s) * 0.6, 18, 5 + s * 0.6);
        }
        v = String(n);
      }
      setTxt(row.val, v).setTint(sel ? PAL.white : PAL.slate);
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
    const n = 32, w = 12, x0 = W / 2 - (n * w) / 2, y0 = H - 18;
    for (let i = 0; i < n; i++) {
      const v = this.freq[Math.min(this.freq.length - 1, Math.floor(Math.pow(i / n, 1.6) * 52) + 1)] / 255;
      const h = Math.round(v * 9);
      for (let j = 0; j < h; j++) g.fillStyle(j > 6 ? PAL.pink : j > 3 ? PAL.lime : PAL.limeSoft, 1).fillRect(x0 + i * w, y0 - j * 4, w - 3, 3);
    }
  }
}
