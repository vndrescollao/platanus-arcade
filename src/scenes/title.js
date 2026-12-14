// Pantalla de título: 1 o 2 jugadores y sonido.
import Phaser from 'phaser';
import { W, H, PAL } from '../config.js';
import { game, saveGame } from '../state.js';
import { inputs, connectedPads, resetPads } from '../input.js';
import { drawOverview } from '../world/render.js';
import { txt, setTxt } from '../ui.js';
import { sfx, playMusic, unlockAudio, setMuted } from '../audio.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }

  create() {
    game.cup = null;
    resetPads();
    if (!this.textures.exists('overview')) this.textures.addCanvas('overview', drawOverview(this.registry.get('world'), 0.25));
    this.bg = this.add.image(0, 0, 'overview').setOrigin(0, 0).setScale(2).setAlpha(0.45);
    const shade = this.add.graphics();
    shade.fillStyle(PAL.bg, 0.55).fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) shade.fillStyle(PAL.bg, 0.25).fillRect(0, y, W, 1);

    txt(this, W / 2 + 3, 58 + 3, 'TURBO CONCE', PAL.pink, 6, 0.5, 0.5);
    txt(this, W / 2, 58, 'TURBO CONCE', PAL.lime, 6, 0.5, 0.5);

    ['andres', 'konstanza', 'poker'].forEach((id, i) => {
      const x = W / 2 + (i - 1) * 112;
      const g = this.add.graphics();
      g.fillStyle(PAL.frame, 1).fillRect(x - 50, 104, 100, 100);
      g.fillStyle(PAL.panel, 1).fillRect(x - 49, 105, 98, 98);
      this.add.image(x, 154, 'por-' + id).setScale(2);
    });

    this.opts = ['1 JUGADOR', '2 JUGADORES', 'SONIDO'];
    this.items = this.opts.map((s, i) => txt(this, W / 2, 238 + i * 22, s, PAL.white, 2, 0.5, 0.5));
    this.sel = game.players === 2 ? 1 : 0;
    this.pads = txt(this, W / 2, H - 14, '', PAL.dimCss ? 0x6b7350 : PAL.slate, 1, 0.5, 0.5);
    this.t = 0;
    playMusic('menu');
    window.__turbo.scene = 'title';
  }

  update(time, deltaMs) {
    this.t += deltaMs / 1000;
    this.bg.x = -((this.t * 6) % 300) - 100;
    this.bg.y = -((Math.sin(this.t * 0.05) + 1) * 200) - 300;
    const now = time;
    let mv = 0;
    if (inputs.some((p) => p.nav('down', now))) mv = 1;
    if (inputs.some((p) => p.nav('up', now))) mv = -1;
    if (mv) { this.sel = (this.sel + mv + this.opts.length) % this.opts.length; sfx.nav(); unlockAudio(); }
    const lr = inputs.some((p) => p.nav('left', now) || p.nav('right', now));
    const ok = inputs.some((p) => p.pressed('confirm') || p.pressed('start'));
    if ((ok || lr) && this.sel === 2) {
      unlockAudio();
      game.muted = !game.muted; setMuted(game.muted); saveGame(); sfx.ok();
    } else if (ok) {
      unlockAudio();
      sfx.ok();
      game.players = this.sel + 1;
      this.scene.start('garage');
      return;
    }
    this.items.forEach((it, i) => {
      const label = i === 2 ? 'SONIDO ' + (game.muted ? 'NO' : 'SÍ') : this.opts[i];
      setTxt(it, (i === this.sel ? '▶ ' : '') + label).setTint(i === this.sel ? PAL.lime : PAL.slate);
    });
    const pads = connectedPads().length;
    setTxt(this.pads, pads ? 'MANDOS ' + pads : '');
  }
}
