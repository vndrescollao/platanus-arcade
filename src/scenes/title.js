// Pantalla de título: 1 o 2 jugadores y sonido.
import Phaser from 'phaser';
import { W, H } from '../config.js';
import { game } from '../state.js';
import { inputs, connectedPads, resetPads } from '../input.js';
import { txt, setTxt } from '../ui.js';
import { C, themeBg, lacePanel, ribbon, vine } from '../theme.js';
import { sfx, playMusic, unlockAudio, audioCtx } from '../audio.js';

const OPTS = ['1 JUGADOR', '2 JUGADORES', 'SONIDO'];
const MY = 252, MDY = 30;

export class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }

  create(data) {
    game.cup = null;
    resetPads();
    themeBg(this, W, H);
    this.petals = this.add.graphics();
    vine(this, 26, 70, 0); vine(this, 70, 40, 2, true); vine(this, 600, 60, 1); vine(this, 562, 32, 3, true);
    this.logo = this.add.image(W / 2, 12, 'th-logo').setOrigin(0.5, 0).setScale(4);
    this.tweens.add({ targets: this.logo, y: 16, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    ['andres', 'konstanza', 'poker'].forEach((id, i) => {
      const x = W / 2 + (i - 1) * 114 - 48;
      lacePanel(this, x, 114, 96, 96);
      this.add.image(x, 114, 'por-' + id).setOrigin(0, 0).setScale(2);
    });

    this.sel = data && data.sel != null ? data.sel : game.players === 2 ? 1 : 0;
    this.band = ribbon(this, W / 2, 0, 176, 22);
    this.items = OPTS.map((s, i) => txt(this, W / 2, MY + i * MDY, s, C.ink, 2, 0.5, 0.5));
    this.padIcon = this.add.image(W - 30, H - 14, 'th-pad').setOrigin(1, 0.5).setScale(2).setVisible(false);
    this.pads = txt(this, W - 12, H - 14, '', C.berry, 2, 1, 0.5);
    // En el navegador, un botón del mando no cuenta como gesto: el audio espera una tecla o un clic.
    this.audioHint = txt(this, W / 2, H - 14, '', C.berry, 1, 0.5, 0.5);
    this.drops = [];
    this.t = 0;
    playMusic('menu');
    window.__turbo.scene = 'title';
  }

  // Pétalos que caen despacio.
  tickPetals(dt) {
    if (this.drops.length < 14 && Math.random() < dt * 3) this.drops.push({ x: Math.random() * W, y: -4, vy: 12 + Math.random() * 14, ph: Math.random() * 6, c: [C.rose, C.pink, C.paper][(Math.random() * 3) | 0] });
    const g = this.petals; g.clear();
    for (const d of this.drops) {
      d.y += d.vy * dt; d.ph += dt * 2;
      const x = Math.round(d.x + Math.sin(d.ph) * 8), y = Math.round(d.y);
      g.fillStyle(d.c, 1).fillRect(x, y, 2, 1).fillRect(x + (Math.sin(d.ph * 1.3) > 0 ? 1 : -1), y + 1, 2, 1);
    }
    this.drops = this.drops.filter((d) => d.y < H + 4);
  }

  update(time, deltaMs) {
    const dt = deltaMs / 1000;
    this.t += dt;
    this.tickPetals(dt);
    const now = time;
    let mv = 0;
    if (inputs.some((p) => p.nav('down', now))) mv = 1;
    if (inputs.some((p) => p.nav('up', now))) mv = -1;
    if (mv) { this.sel = (this.sel + mv + OPTS.length) % OPTS.length; sfx.nav(); unlockAudio(); }
    const ok = inputs.some((p) => p.pressed('confirm') || p.pressed('start'));
    if (ok && this.sel === 2) {
      unlockAudio();
      sfx.ok();
      this.scene.start('sound');
      return;
    } else if (ok) {
      unlockAudio();
      sfx.ok();
      game.players = this.sel + 1;
      this.scene.start('garage');
      return;
    }
    this.band.setY(MY + this.sel * MDY - 11 - 2);
    this.items.forEach((it, i) => it.setTint(i === this.sel ? C.white : C.ink));
    const pads = connectedPads().length;
    this.padIcon.setVisible(pads > 0);
    setTxt(this.pads, pads ? String(pads) : '');
    const c = audioCtx();
    setTxt(this.audioHint, c && c.state !== 'running' && !game.muted && !/Electron/.test(navigator.userAgent) ? 'PULSA UNA TECLA PARA ACTIVAR EL SONIDO' : '');
  }
}
