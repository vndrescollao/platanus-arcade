// HUD por jugador (posición, vuelta, tiempo, comodín, vida), minimapa, cuenta regresiva y pausa.
import Phaser from 'phaser';
import { W, H, PAL } from '../config.js';
import { C, CSS, PLAYER, lacePanel, rosette, ribbon, bigText } from '../theme.js';
import { game } from '../state.js';
import { inputs } from '../input.js';
import { ITEMS, ITEM_IDS } from '../data/items.js';
import { worldFor, overviewOf } from '../world/worlds.js';
import { txt, setTxt, moveTxt } from '../ui.js';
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
    this.cover = this.add.container(0, 0).setDepth(1000);
    this.cover.add(this.add.rectangle(0, 0, W, H, C.blush).setOrigin(0, 0));
    this.cover.add(this.add.image(W / 2, H / 2, 'th-logo').setScale(3));
    this.views = race.humans.map((k, i) => {
      const vx = nH === 1 ? 0 : i * (W / 2 + 1);
      const vw = nH === 1 ? W : W / 2 - 1;
      const g = this.add.graphics();
      const pl = PLAYER[k.pIdx || i] || PLAYER[0];
      const v = { k, vx, vw, g, pl };
      const ringCss = (k.pIdx || i) === 1 ? CSS.violet : CSS.rose;
      rosette(this, vx + 36, 4, 24, { ring: ringCss, tailC: (k.pIdx || i) === 1 ? CSS.violetD : CSS.berry });
      v.pos = txt(this, vx + 36, 29, '8', C.berry, 3, 0.5, 0.5);
      v.of = txt(this, vx + 36, 44, '/8', C.ink, 1, 0.5, 0.5);
      lacePanel(this, vx + 76, 10, 100, 28);
      v.lap = txt(this, vx + 82, 15, '', C.ink, 2);
      v.time = txt(this, vx + 82, 30, '', C.berry, 1);
      v.hearts = [0, 1, 2, 3, 4].map((h) => this.add.image(vx + 76 + h * 12, 46, 'th-heart').setOrigin(0, 0).setVisible(false));
      v.itemBox = { x: vx + vw - 34, y: 4 };
      rosette(this, v.itemBox.x, v.itemBox.y, 24, { ring: CSS.pink, tail: false });
      v.icon = this.add.image(v.itemBox.x, v.itemBox.y + 28, 'ico-sopaipilla').setScale(2).setVisible(false);
      v.uses = txt(this, v.itemBox.x + 18, v.itemBox.y + 46, '', C.berry, 1, 1, 0);
      const spRight = nH === 1 || i === 1;
      const spx = spRight ? vx + vw - 84 : vx + 8;
      lacePanel(this, spx, H - 30, 76, 22);
      v.speed = txt(this, spx + 44, H - 19, '', C.berry, 2, 1, 0.5);
      v.kmh = txt(this, spx + 48, H - 17, 'KM/H', C.ink, 1, 0, 0.5);
      v.msgBg = this.add.image(vx + vw / 2, 100, 'dot').setVisible(false);
      v.msg = txt(this, vx + vw / 2, 112, '', C.white, 2, 0.5, 0.5);
      // Número grande (cuenta y puesto final) con las letras del logo, bajo la cinta de avisos.
      v.big = this.add.image(vx + vw / 2, 156, 'th-logo').setScale(nH === 1 ? 3 : 2).setVisible(false);
      v.bigScale = v.big.scaleX;
      v.msgT = 0;
      v.blots = [];
      for (let b = 0; b < 9; b++) v.blots.push({ x: vx + 30 + Math.random() * (vw - 60), y: 40 + Math.random() * (H - 80), r: 18 + Math.random() * 34 });
      v.rain = [];
      for (let b = 0; b < 60; b++) v.rain.push({ x: vx + Math.random() * vw, y: Math.random() * H, s: 200 + Math.random() * 160 });
      return v;
    });
    if (nH === 2) {
      const d = this.add.graphics();
      d.fillStyle(C.berry, 1).fillRect(W / 2 - 1, 0, 2, H);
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
      for (const s of t.shortcuts) line(s.p, CSS.violet, false);
      line(t.pts, CSS.rose, true);
      this.textures.addCanvas(key, cv);
    }
    const mx = nH === 1 ? 12 : Math.round(W / 2 - this.mini.w / 2);
    const my = H - this.mini.h - 12;
    this.mini.x = mx; this.mini.y = my;
    lacePanel(this, mx - 3, my - 3, this.mini.w + 6, this.mini.h + 6);
    this.add.image(mx, my, key).setOrigin(0, 0).setAlpha(0.92);
    this.dots = this.add.graphics();

    // Pausa
    this.pauseLayer = this.add.container(0, 0).setDepth(50).setVisible(false);
    this.pauseLayer.add(this.add.rectangle(0, 0, W, H, C.blush, 0.72).setOrigin(0, 0));
    for (const o of lacePanel(this, W / 2 - 96, H / 2 - 70, 192, 140)) this.pauseLayer.add(o);
    this.pauseLayer.add(txt(this, W / 2, H / 2 - 48, 'PAUSA', C.berry, 3, 0.5, 0.5));
    this.pauseBand = ribbon(this, W / 2, 0, 150, 20);
    this.pauseLayer.add(this.pauseBand);
    this.pauseOpts = ['CONTINUAR', 'REINICIAR', 'SALIR'].map((s, i) => {
      const o = txt(this, W / 2, H / 2 - 8 + i * 26, s, C.ink, 2, 0.5, 0.5);
      this.pauseLayer.add(o);
      return o;
    });
    this.pauseSel = 0;
    this.roulT = 0;
  }

  onEvent(e) {
    const v = this.views.find((x) => x.k === e.k);
    if (e.type === 'go') for (const w of this.views) this.flashBig(w, '¡YA!', C.rose, 0.9);
    else if (e.type === 'count') for (const w of this.views) this.flashBig(w, String(e.n), C.rose, 0.9);
    if (!v) return;
    if (e.type === 'lap' && e.final) this.say(v, 'VUELTA FINAL', PAL.pink);
    else if (e.type === 'lap') this.say(v, 'VUELTA ' + e.lap, PAL.white);
    else if (e.type === 'miniturbo' && e.lvl === 3) this.say(v, 'ULTRA TURBO', PAL.white, 0.9);
    else if (e.type === 'trick') this.say(v, 'PIRUETA', PAL.white, 0.9);
    else if (e.type === 'finish') this.flashBig(v, e.place + 'º', C.rose, 99);
    else if (e.type === 'stall') this.say(v, 'MOTOR AHOGADO', PAL.red);
    else if (e.type === 'boost' && this.race.sim.raceTime < 1.5) this.say(v, 'SALIDA TURBO', PAL.cyan);
    else if (e.type === 'wrecked') this.say(v, 'VEHÍCULO DAÑADO', PAL.red);
    else if (e.type === 'stolen') this.say(v, 'TE ROBARON', PAL.pink);
    else if (e.type === 'repair') this.say(v, 'REPARADO', PAL.lime);
    else if (e.type === 'pedHit' && e.penalty) this.say(v, '+' + e.penalty + ' S', PAL.pink);
  }

  // Aviso en una cinta; los avisos de problema van en cinta morada.
  say(v, s, color, dur = 1.6) {
    setTxt(v.msg, s).setTint(C.white);
    const bad = color === PAL.red;
    const w = Math.ceil((v.msg.width + 24) / 20) * 20;
    v.msgBg.destroy();
    v.msgBg = ribbon(this, v.vx + v.vw / 2, 112 - 11, w, 22, bad ? { fill: CSS.violet, dark: CSS.violetD } : {}).setDepth(-1);
    v.msg.setDepth(1);
    v.msgT = dur;
  }
  flashBig(v, s, color, dur) {
    v.big.setTexture(bigText(this, s)).setVisible(true).setScale(v.bigScale * 1.4);
    this.tweens.add({ targets: v.big, scale: v.bigScale, duration: 160, ease: 'Back.Out' });
    v.bigT = dur;
  }

  update(time, deltaMs) {
    const dt = deltaMs / 1000;
    const race = this.race;
    if (!race || !race.sim) return;
    if (this.cover && !race.loading && !this.coverFading) {
      this.coverFading = true;
      const cup = game.cup;
      const intro = race.circuit.name + (cup ? '  ' + (cup.index + 1) + '/' + cup.order.length : '');
      for (const w of this.views) this.say(w, intro, PAL.white, 2.6);
      this.tweens.add({ targets: this.cover, alpha: 0, duration: 150, onComplete: () => { this.cover.destroy(); this.cover = null; } });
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
      this.pauseBand.setY(H / 2 - 8 + this.pauseSel * 26 - 12);
      this.pauseOpts.forEach((o, i) => o.setTint(i === this.pauseSel ? C.white : C.ink));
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
    // Cambio de puesto: el número rebota (verde si subes, morado si bajas).
    if (v.lastRank !== undefined && v.lastRank !== k.rank && sim.phase !== 'countdown') {
      v.rankPop = 0.35; v.rankUp = k.rank < v.lastRank;
    }
    v.lastRank = k.rank;
    v.rankPop = Math.max(0, (v.rankPop || 0) - dt);
    const pop = v.rankPop > 0 ? 1 + Math.sin((v.rankPop / 0.35) * Math.PI) * 0.35 : 1;
    setTxt(v.pos, String(k.rank)).setTint(v.rankPop > 0 ? (v.rankUp ? C.leafD : C.violet) : k.rank === 1 ? C.rose : C.berry).setScale(3 * pop);
    moveTxt(v.pos, v.vx + 36, 29);
    setTxt(v.of, '/' + n);
    const lap = Math.min(sim.laps, Math.max(1, k.lap));
    setTxt(v.lap, 'VUELTA ' + lap + '/' + sim.laps);
    setTxt(v.time, fmtTime(k.finished ? k.finishTime : sim.raceTime));

    // Vida: cinco corazones (con medios)
    if (sim.wear) {
      const hp = clamp(k.hp / 100, 0, 1) * 5;
      v.hearts.forEach((h, j) => h.setVisible(true).setTexture(hp >= j + 0.75 ? (v.pl === PLAYER[1] ? 'th-heart-p2' : 'th-heart') : hp >= j + 0.25 ? 'th-heart-half' : 'th-heart-off'));
    }

    // Comodín
    if (k.rouletteT > 0) {
      const id = ITEM_IDS[Math.floor(this.roulT * 14) % ITEM_IDS.length];
      v.icon.setTexture('ico-' + id).setVisible(true).setAlpha(0.8);
      setTxt(v.uses, '');
    } else if (k.item) {
      v.icon.setTexture('ico-' + k.item).setVisible(true).setAlpha(1);
      setTxt(v.uses, (ITEMS[k.item].uses || 1) > 1 && k.uses > 1 ? 'X' + k.uses : '');
    } else { v.icon.setVisible(false); setTxt(v.uses, ''); }

    setTxt(v.speed, String(Math.round(Math.hypot(k.vx, k.vy) * 3.6)));

    // Mensajes
    if (k.wrongT > 1.2 && !k.finished) {
      if (v.msg.text !== 'SENTIDO CONTRARIO') this.say(v, 'SENTIDO CONTRARIO', PAL.red, 0.2);
      const on = Math.floor(this.roulT * 4) % 2 === 0;
      v.msg.setVisible(on); v.msgBg.setVisible(on); v.msgT = 0.2;
    } else if (v.msgT > 0) { v.msgT -= dt; v.msg.setVisible(true); v.msgBg.setVisible(true); }
    else { v.msg.setVisible(false); v.msgBg.setVisible(false); }
    if (v.bigT > 0) { v.bigT -= dt; if (v.bigT <= 0) v.big.setVisible(false); }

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
        const pc = (PLAYER[k.pIdx] || PLAYER[0]).c;
        g.fillStyle(C.white, 1).fillRect(x - 4, y - 4, 9, 9);
        g.fillStyle(C.ink, 1).fillRect(x - 3, y - 3, 7, 7);
        g.fillStyle(pc, 1).fillRect(x - 2, y - 2, 5, 5);
      } else {
        g.fillStyle(C.ink, 1).fillRect(x - 2, y - 2, 5, 5);
        g.fillStyle(c, 1).fillRect(x - 1, y - 1, 3, 3);
      }
    }
    for (const p of sim.projectiles) {
      const x = Math.round(m.x + (p.x - m.x0) * m.sc), y = Math.round(m.y + (p.y - m.y0) * m.sc);
      g.fillStyle(C.ink, 1).fillRect(x, y, 1, 1);
    }
  }
}
