// HUD por jugador (posición, vuelta, tiempo, comodín, vida), minimapa, cuenta regresiva y pausa.
import Phaser from 'phaser';
import { W, H, PAL } from '../config.js';
import { game } from '../state.js';
import { inputs } from '../input.js';
import { ITEMS, ITEM_IDS } from '../data/items.js';
import { worldFor, overviewOf } from '../world/worlds.js';
import { txt, setTxt, panel } from '../ui.js';
import { sfx } from '../audio.js';
import { fmtTime, cssToNum, clamp } from '../util.js';

export class HudScene extends Phaser.Scene {
  constructor() { super('hud'); }

  init(data) { this.race = data.race; }

  create() {
    const race = this.race;
    const nH = race.humans.length;
    this.msgs = [];
    // Telón de carga: negro mientras se hornea el mapa de la salida; luego se desvanece.
    this.cover = this.add.rectangle(0, 0, W, H, 0x0b0f03).setOrigin(0, 0).setDepth(1000);
    this.views = race.humans.map((k, i) => {
      const vx = nH === 1 ? 0 : i * (W / 2 + 1);
      const vw = nH === 1 ? W : W / 2 - 1;
      const g = this.add.graphics();
      const v = { k, vx, vw, g };
      v.pos = txt(this, vx + 10, 8, '8', PAL.lime, 4);
      v.of = txt(this, vx + 10, 8, '/8', PAL.slate, 1);
      v.lap = txt(this, vx + 10, 44, '', PAL.white, 1);
      v.time = txt(this, vx + 10, 55, '', PAL.slate, 1);
      v.itemBox = { x: vx + vw - 46, y: 8 };
      v.icon = this.add.image(v.itemBox.x + 19, v.itemBox.y + 19, 'ico-sopaipilla').setScale(2).setVisible(false);
      v.uses = txt(this, v.itemBox.x + 36, v.itemBox.y + 30, '', PAL.white, 1, 1, 0);
      v.speed = nH === 1 ? txt(this, vx + vw - 10, H - 12, '', PAL.white, 1, 1, 0) : txt(this, i === 0 ? vx + 10 : vx + vw - 10, H - 12, '', PAL.white, 1, i === 0 ? 0 : 1, 0);
      v.msg = txt(this, vx + vw / 2, 112, '', PAL.lime, 2, 0.5, 0.5);
      v.big = txt(this, vx + vw / 2, H / 2 - 40, '', PAL.lime, 7, 0.5, 0.5);
      v.msgT = 0;
      v.blots = [];
      for (let b = 0; b < 9; b++) v.blots.push({ x: vx + 30 + Math.random() * (vw - 60), y: 40 + Math.random() * (H - 80), r: 18 + Math.random() * 34 });
      v.rain = [];
      for (let b = 0; b < 60; b++) v.rain.push({ x: vx + Math.random() * vw, y: Math.random() * H, s: 200 + Math.random() * 160 });
      return v;
    });
    if (nH === 2) {
      const d = this.add.graphics();
      d.fillStyle(PAL.bg, 1).fillRect(W / 2 - 1, 0, 2, H);
    }

    // Minimapa
    const t = race.track;
    const mw = nH === 1 ? 116 : 96;
    const sc = Math.min(mw / t.rw, mw / t.rh);
    this.mini = { sc, x0: t.rx, y0: t.ry, w: Math.ceil(t.rw * sc), h: Math.ceil(t.rh * sc) };
    const key = 'mini-' + race.circuit.id;
    if (!this.textures.exists(key)) {
      const cv = overviewOf(worldFor(race.circuit), sc, t.rx, t.ry, t.rw, t.rh);
      const ctx = cv.getContext('2d');
      ctx.setTransform(sc, 0, 0, sc, -t.rx * sc, -t.ry * sc);
      const line = (pts, color, closed) => {
        ctx.fillStyle = color;
        for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * sc) + 1;
          for (let j = 0; j <= n; j++) {
            const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n;
            ctx.fillRect(Math.floor(x * sc) / sc, Math.floor(y * sc) / sc, 2 / sc, 2 / sc);
          }
        }
      };
      for (const s of t.shortcuts) line(s.p, '#ff6ec7', false);
      line(t.pts, '#e1ff00', true);
      this.textures.addCanvas(key, cv);
    }
    const mx = nH === 1 ? 8 : Math.round(W / 2 - this.mini.w / 2);
    const my = H - this.mini.h - 8;
    this.mini.x = mx; this.mini.y = my;
    const mg = this.add.graphics();
    panel(mg, mx - 2, my - 2, this.mini.w + 4, this.mini.h + 4, PAL.bg, PAL.frame);
    this.add.image(mx, my, key).setOrigin(0, 0).setAlpha(0.92);
    this.dots = this.add.graphics();

    // Pausa
    this.pauseLayer = this.add.container(0, 0).setDepth(50).setVisible(false);
    const pg = this.add.graphics();
    pg.fillStyle(0x0b0f03, 0.78).fillRect(0, 0, W, H);
    panel(pg, W / 2 - 90, H / 2 - 62, 180, 124, PAL.panel, PAL.lime);
    this.pauseLayer.add(pg);
    this.pauseLayer.add(txt(this, W / 2, H / 2 - 44, 'PAUSA', PAL.lime, 2, 0.5, 0.5));
    this.pauseOpts = ['CONTINUAR', 'REINICIAR', 'SALIR'].map((s, i) => {
      const o = txt(this, W / 2, H / 2 - 8 + i * 20, s, PAL.white, 1, 0.5, 0.5);
      this.pauseLayer.add(o);
      return o;
    });
    this.pauseSel = 0;
    this.roulT = 0;
  }

  onEvent(e) {
    const v = this.views.find((x) => x.k === e.k);
    if (e.type === 'go') for (const w of this.views) this.flashBig(w, '¡YA!', PAL.lime, 0.9);
    else if (e.type === 'count') for (const w of this.views) this.flashBig(w, String(e.n), PAL.white, 0.9);
    if (!v) return;
    if (e.type === 'lap' && e.final) this.say(v, 'VUELTA FINAL', PAL.pink);
    else if (e.type === 'lap') this.say(v, 'VUELTA ' + e.lap, PAL.white);
    else if (e.type === 'miniturbo' && e.lvl === 3) this.say(v, 'ULTRA TURBO', 0xc9a2ff, 0.9);
    else if (e.type === 'trick') this.say(v, 'PIRUETA', PAL.cyan, 0.9);
    else if (e.type === 'finish') this.flashBig(v, e.place + 'º', PAL.lime, 99);
    else if (e.type === 'stall') this.say(v, 'MOTOR AHOGADO', PAL.red);
    else if (e.type === 'boost' && this.race.sim.raceTime < 1.5) this.say(v, 'SALIDA TURBO', PAL.cyan);
    else if (e.type === 'wrecked') this.say(v, 'VEHÍCULO DAÑADO', PAL.red);
    else if (e.type === 'stolen') this.say(v, 'TE ROBARON', PAL.pink);
    else if (e.type === 'repair') this.say(v, 'REPARADO', PAL.lime);
    else if (e.type === 'pedHit' && e.penalty) this.say(v, '+' + e.penalty + ' S', PAL.pink);
  }

  say(v, s, color, dur = 1.6) { setTxt(v.msg, s).setTint(color); v.msgT = dur; }
  flashBig(v, s, color, dur) { setTxt(v.big, s).setTint(color); v.bigT = dur; }

  update(time, deltaMs) {
    const dt = deltaMs / 1000;
    const race = this.race;
    if (!race || !race.sim) return;
    if (this.cover && !race.loading && !this.coverFading) {
      this.coverFading = true;
      const cup = game.cup;
      const intro = race.circuit.name + (cup ? '  ' + (cup.index + 1) + '/' + cup.order.length : '');
      for (const w of this.views) this.say(w, intro, PAL.white, 2.6);
      this.tweens.add({ targets: this.cover, alpha: 0, duration: 250, onComplete: () => { this.cover.destroy(); this.cover = null; } });
    }
    const sim = race.sim;

    // Pausa
    const startP = inputs.findIndex((p) => p.pressed('start'));
    if (race.paused) {
      const p = inputs;
      const now = time;
      let mv = 0;
      if (p[0].nav('down', now) || p[1].nav('down', now)) mv = 1;
      if (p[0].nav('up', now) || p[1].nav('up', now)) mv = -1;
      if (mv) { this.pauseSel = (this.pauseSel + mv + 3) % 3; sfx.nav(); }
      if (p[0].pressed('back') || p[1].pressed('back') || startP >= 0) { this.setPause(false); return; }
      if (p[0].pressed('confirm') || p[1].pressed('confirm')) {
        sfx.ok();
        if (this.pauseSel === 0) this.setPause(false);
        else if (this.pauseSel === 1) { race.scene.restart(); this.scene.stop(); return; }
        else { game.cup = null; this.scene.stop(); race.scene.start('title'); return; }
      }
      this.pauseOpts.forEach((o, i) => o.setTint(i === this.pauseSel ? PAL.lime : PAL.slate).setText((i === this.pauseSel ? '▶ ' : '') + ['CONTINUAR', 'REINICIAR', 'SALIR'][i]));
      return;
    } else if (startP >= 0 && sim.phase !== 'done') { this.setPause(true); return; }

    this.roulT += dt;
    for (const v of this.views) this.drawView(v, dt, sim);
    this.drawMini(sim);
  }

  setPause(p) {
    this.race.setPaused(p);
    this.pauseLayer.setVisible(p);
    this.pauseSel = 0;
    sfx.pause();
  }

  drawView(v, dt, sim) {
    const k = v.k;
    const g = v.g;
    g.clear();
    const n = sim.karts.length;
    // Cambio de puesto: el número rebota y aparece una flecha.
    if (v.lastRank !== undefined && v.lastRank !== k.rank && sim.phase !== 'countdown') {
      v.rankPop = 0.35; v.rankUp = k.rank < v.lastRank;
    }
    v.lastRank = k.rank;
    v.rankPop = Math.max(0, (v.rankPop || 0) - dt);
    const pop = v.rankPop > 0 ? 1 + Math.sin((v.rankPop / 0.35) * Math.PI) * 0.35 : 1;
    setTxt(v.pos, String(k.rank)).setTint(v.rankPop > 0 ? (v.rankUp ? PAL.lime : PAL.pink) : k.rank === 1 ? PAL.lime : k.rank <= 3 ? PAL.white : PAL.slate).setScale(4 * pop);
    v.of.setPosition(v.pos.x + v.pos.width + 3, 8 + 20);
    setTxt(v.of, '/' + n);
    const lap = Math.min(sim.laps, Math.max(1, k.lap));
    setTxt(v.lap, 'VUELTA ' + lap + '/' + sim.laps);
    setTxt(v.time, fmtTime(k.finished ? k.finishTime : sim.raceTime));

    // Vida
    if (sim.wear) {
      const x = v.vx + 10, y = 68, w = 62;
      const hp = clamp(k.hp / 100, 0, 1);
      g.fillStyle(PAL.frame, 1).fillRect(x - 1, y - 1, w + 2, 7);
      g.fillStyle(0x2a300c, 1).fillRect(x, y, w, 5);
      const col = hp > 0.6 ? PAL.lime : hp > 0.3 ? 0xffb02e : PAL.red;
      g.fillStyle(col, 1).fillRect(x, y, Math.round(w * hp), 5);
      for (let i = 1; i < 5; i++) g.fillStyle(PAL.bg, 1).fillRect(x + Math.round(w * i / 5), y, 1, 5);
    }

    // Comodín
    const b = v.itemBox;
    panel(g, b.x, b.y, 38, 38, PAL.bg, k.item || k.rouletteT > 0 ? PAL.lime : PAL.frame);
    if (k.rouletteT > 0) {
      const id = ITEM_IDS[Math.floor(this.roulT * 14) % ITEM_IDS.length];
      v.icon.setTexture('ico-' + id).setVisible(true).setAlpha(0.8);
      setTxt(v.uses, '');
    } else if (k.item) {
      v.icon.setTexture('ico-' + k.item).setVisible(true).setAlpha(1);
      setTxt(v.uses, (ITEMS[k.item].uses || 1) > 1 && k.uses > 1 ? 'X' + k.uses : '');
    } else { v.icon.setVisible(false); setTxt(v.uses, ''); }

    setTxt(v.speed, Math.round(Math.hypot(k.vx, k.vy) * 3.6) + ' KM/H');

    // Mensajes
    if (k.wrongT > 1.2 && !k.finished) { setTxt(v.msg, 'SENTIDO CONTRARIO').setTint(PAL.red); v.msg.setVisible(Math.floor(this.roulT * 4) % 2 === 0); }
    else if (v.msgT > 0) { v.msgT -= dt; v.msg.setVisible(true); }
    else v.msg.setVisible(false);
    if (v.bigT > 0) { v.bigT -= dt; v.big.setVisible(true); } else v.big.setVisible(false);

    // Tinta: manchas que tapan la vista
    if (k.inkT > 0) {
      const a = Math.min(1, k.inkT / 1.2);
      for (const bl of v.blots) {
        g.fillStyle(0x0b0f03, 0.92 * a).fillCircle(bl.x, bl.y, bl.r);
        g.fillStyle(0x3b2a6b, 0.9 * a).fillCircle(bl.x - bl.r * 0.3, bl.y - bl.r * 0.3, bl.r * 0.25);
      }
    }
    // Lluvia: oscurece y gotas
    if (k.cloudT > 0) {
      const a = Math.min(1, k.cloudT / 1);
      g.fillStyle(0x16264d, 0.35 * a).fillRect(v.vx, 0, v.vw, H);
      g.fillStyle(0x9fb4c8, 0.8 * a);
      for (const r of v.rain) {
        r.y += r.s * dt; if (r.y > H) { r.y = -6; r.x = v.vx + Math.random() * v.vw; }
        g.fillRect(r.x, r.y, 1, 5);
      }
    }
  }

  drawMini(sim) {
    const m = this.mini;
    const g = this.dots;
    g.clear();
    const order = [...sim.karts].sort((a, b) => (a.human ? 1 : 0) - (b.human ? 1 : 0));
    for (const k of order) {
      const x = Math.round(m.x + (k.x - m.x0) * m.sc), y = Math.round(m.y + (k.y - m.y0) * m.sc);
      const c = cssToNum(k.char.color);
      if (k.human) {
        const pc = k.pIdx === 0 ? PAL.lime : PAL.pink;
        g.fillStyle(PAL.bg, 1).fillRect(x - 3, y - 3, 7, 7);
        g.fillStyle(pc, 1).fillRect(x - 2, y - 2, 5, 5);
        g.fillStyle(c, 1).fillRect(x - 1, y - 1, 3, 3);
      } else {
        g.fillStyle(PAL.bg, 1).fillRect(x - 2, y - 2, 5, 5);
        g.fillStyle(c, 1).fillRect(x - 1, y - 1, 3, 3);
      }
    }
    for (const p of sim.projectiles) {
      const x = Math.round(m.x + (p.x - m.x0) * m.sc), y = Math.round(m.y + (p.y - m.y0) * m.sc);
      g.fillStyle(PAL.white, 1).fillRect(x, y, 1, 1);
    }
  }
}
