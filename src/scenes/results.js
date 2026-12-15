// Resultados de la carrera, tabla de la copa tras cada carrera y podio final.
import Phaser from 'phaser';
import { W, H, PAL, POINTS } from '../config.js';
import { game, saveGame } from '../state.js';
import { inputs } from '../input.js';
import { charById } from '../data/characters.js';
import { circuitById } from '../data/circuits.js';
import { standings, newCup } from '../data/cups.js';
import { getTrack } from './race.js';
import { txt, setTxt, panel } from '../ui.js';
import { sfx, playMusic } from '../audio.js';
import { fmtTime, cssToNum } from '../util.js';

const ROW_Y = 44, ROW_H = 33;
const CONFETTI = [PAL.lime, PAL.pink, PAL.white, PAL.cyan, 0xffb3e6];

export class ResultsScene extends Phaser.Scene {
  constructor() { super('results'); }

  init(data) { this.data0 = data; }

  create() {
    playMusic('results');
    this.cameras.main.setBackgroundColor(PAL.bg);
    const { order, circuit } = this.data0;
    const cup = game.cup;
    this.order = order;
    this.starting = false;
    this.confettiOn = false;
    this.who = {};
    for (const r of order) this.who[r.charId] = r;

    // Récords
    const rec = game.records[circuit] || { lap: Infinity, race: Infinity, lapBy: '', raceBy: '' };
    this.newRec = new Set();
    for (const r of order) {
      if (!r.human || r.estimated) continue;
      if (r.best < rec.lap) { rec.lap = r.best; rec.lapBy = r.name; this.newRec.add(r.charId + 'lap'); }
      if (r.time < rec.race) { rec.race = r.time; rec.raceBy = r.name; this.newRec.add(r.charId); }
    }
    game.records[circuit] = rec;
    saveGame();

    // Puntos de copa (una sola vez por carrera).
    if (cup) {
      if (cup.results.length === cup.index) {
        const res = order.map((r, i) => ({ charId: r.charId, pts: POINTS[i] || 0 }));
        cup.results.push(res);
        for (const r of res) cup.points[r.charId] = (cup.points[r.charId] || 0) + r.pts;
      }
      this.last = cup.index >= cup.order.length - 1;
    }

    this.g = this.add.graphics();
    this.fx = this.add.graphics().setDepth(5);
    this.title = txt(this, W / 2, 12, '', PAL.lime, 2, 0.5, 0);
    this.heads = [];
    this.lines = [];
    for (let i = 0; i < 8; i++) {
      const y = ROW_Y + i * ROW_H;
      this.lines.push({
        y,
        pos: txt(this, 66, y + 8, '', PAL.white, 2, 1, 0),
        arrow: txt(this, 70, y + 11, '', PAL.lime, 1),
        por: this.add.image(80, y, 'por-andres').setOrigin(0, 0),
        name: txt(this, 120, y + 8, '', PAL.white, 2),
        time: txt(this, 440, y + 8, '', PAL.white, 2, 1, 0),
        pts: txt(this, 600, y + 8, '', PAL.lime, 2, 1, 0),
        tag: txt(this, 450, y + 12, '', PAL.pink, 1),
        cols: [],
      });
    }
    this.podium = this.add.container(0, 0).setVisible(false);
    this.optTxt = [0, 1, 2].map(() => txt(this, W / 2, H - 26, '', PAL.slate, 2, 0.5, 0));
    this.confetti = [];
    this.showRace();
    window.__turbo.scene = 'results';
    window.__turbo.results = order;
    window.__turbo.cup = cup;
  }

  setOpts(list) {
    this.opts = list;
    this.sel = 0;
    this.optTxt.forEach((t, i) => t.setVisible(i < list.length).setX(W / 2 + (i - (list.length - 1) / 2) * 170));
  }

  clearRows() {
    this.g.clear();
    for (const h of this.heads) h.destroy();
    this.heads = [];
    for (const l of this.lines) {
      for (const c of l.cols) c.destroy();
      l.cols = [];
      for (const k of ['pos', 'arrow', 'por', 'name', 'time', 'pts', 'tag']) l[k].setVisible(false);
    }
  }

  // Fila base: puesto, retrato, nombre y franja del color del personaje.
  row(l, i, r) {
    const ch = charById(r.charId);
    const col = r.human ? (r.pIdx === 0 ? PAL.lime : PAL.pink) : PAL.slate;
    if (r.human) panel(this.g, 34, l.y - 2, 572, 32, PAL.panel, col);
    this.g.fillStyle(cssToNum(ch.color), 1).fillRect(76, l.y, 2, 28);
    setTxt(l.pos, (i + 1) + 'º').setTint(i === 0 ? PAL.lime : PAL.white).setVisible(true);
    l.por.setTexture('por-' + r.charId).setCrop(10, 8, 28, 28).setPosition(70, l.y - 8).setVisible(true);
    setTxt(l.name, r.name || ch.name).setTint(r.human ? col : PAL.white).setVisible(true);
  }

  showRace() {
    this.page = 'race';
    this.clearRows();
    const cup = game.cup;
    const c = circuitById(this.data0.circuit);
    setTxt(this.title, c.name + (cup ? '  ' + (cup.index + 1) + '/' + cup.order.length : ''));
    this.order.forEach((r, i) => {
      const l = this.lines[i];
      this.row(l, i, r);
      setTxt(l.time, fmtTime(r.time)).setTint(r.estimated ? PAL.slate : PAL.white).setX(cup ? 470 : 600).setVisible(true);
      setTxt(l.pts, cup ? '+' + (POINTS[i] || 0) : '').setVisible(!!cup);
      setTxt(l.tag, this.newRec.has(r.charId) ? 'RÉCORD' : '').setVisible(true);
      l.tag.setX(l.time.x - l.time.width * 1 - 6).setY(l.y - 1).setOrigin(1, 0);
    });
    this.setOpts(cup ? ['TABLA'] : ['REPETIR', 'CIRCUITOS', 'MENÚ']);
  }

  // Tabla de la copa: total, cambio de puesto y puntos de cada carrera.
  showTable() {
    this.page = 'table';
    this.clearRows();
    const cup = game.cup;
    const done = cup.results.length;
    setTxt(this.title, cup.name + '  ' + done + '/' + cup.order.length);
    const now = standings(cup);
    const before = done > 1 ? standings(cup, done - 1).map((s) => s.charId) : null;
    const n = cup.order.length;
    const step = Math.min(60, Math.floor(200 / n));
    const x0 = 520 - step * (n - 1);
    cup.order.forEach((id, j) => {
      const short = circuitById(id).name.split(' ')[0].slice(0, Math.floor((step - 4) / 6));
      this.heads.push(txt(this, x0 + j * step, 32, short, j === done - 1 ? PAL.lime : 0x6b7350, 1, 0.5, 0));
    });
    this.count = [];
    now.forEach((s, i) => {
      const l = this.lines[i];
      const r = this.who[s.charId] || { charId: s.charId };
      this.row(l, i, r);
      if (before) {
        const d = before.indexOf(s.charId) - i;
        setTxt(l.arrow, d > 0 ? '▲' : d < 0 ? '▼' : '').setTint(d > 0 ? PAL.lime : PAL.pink).setVisible(true);
      }
      cup.order.forEach((id, j) => {
        const res = cup.results[j] && cup.results[j].find((x) => x.charId === s.charId);
        const v = res ? String(res.pts) : '·';
        l.cols.push(txt(this, x0 + j * step, l.y + 11, v, j === done - 1 ? PAL.white : PAL.slate, 1, 0.5, 0));
      });
      const gained = cup.results[done - 1].find((x) => x.charId === s.charId)?.pts || 0;
      this.count.push({ t: l.pts, from: s.pts - gained, to: s.pts });
      setTxt(l.pts, String(s.pts - gained)).setVisible(true);
    });
    this.countT = 0;
    this.setOpts(this.last ? ['PODIO'] : ['SIGUIENTE', 'SALIR']);
  }

  showPodium() {
    this.page = 'podium';
    this.clearRows();
    const cup = game.cup;
    setTxt(this.title, cup.name);
    const st = standings(cup);
    const p = this.podium.removeAll(true).setVisible(true);
    const g = this.add.graphics();
    p.add(g);
    const base = 236;
    const spots = [{ i: 1, x: W / 2 - 120, h: 54 }, { i: 0, x: W / 2, h: 74 }, { i: 2, x: W / 2 + 120, h: 42 }];
    for (const sp of spots) {
      const s = st[sp.i];
      if (!s) continue;
      const r = this.who[s.charId] || { charId: s.charId };
      const ch = charById(s.charId);
      const col = r.human ? (r.pIdx === 0 ? PAL.lime : PAL.pink) : (sp.i === 0 ? PAL.lime : PAL.slate);
      const top = base - sp.h;
      panel(g, sp.x - 54, top, 108, sp.h, PAL.panel, col);
      g.fillStyle(cssToNum(ch.color), 1).fillRect(sp.x - 53, top + 1, 106, 3);
      p.add(txt(this, sp.x, top + 12, (sp.i + 1) + 'º', sp.i === 0 ? PAL.lime : PAL.white, 2, 0.5, 0));
      p.add(txt(this, sp.x, top + 30, s.pts + ' PTS', PAL.slate, 1, 0.5, 0));
      const por = this.add.image(sp.x, top - 2, 'por-' + s.charId).setOrigin(0.5, 1).setScale(sp.i === 0 ? 2 : 1.5);
      p.add(por);
      p.add(txt(this, sp.x, top - por.displayHeight - 14, r.name || ch.name, r.human ? col : PAL.white, 1, 0.5, 0));
      if (sp.i === 0) this.tweens.add({ targets: por, y: top - 6, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    st.slice(3).forEach((s, k) => {
      const r = this.who[s.charId] || { charId: s.charId };
      const x = k < 3 ? 110 : 370, y = 252 + (k % 3) * 16;
      const col = r.human ? (r.pIdx === 0 ? PAL.lime : PAL.pink) : PAL.slate;
      p.add(txt(this, x, y, (k + 4) + 'º  ' + (r.name || charById(s.charId).name), col, 1));
      p.add(txt(this, x + 160, y, s.pts + ' PTS', PAL.slate, 1, 1, 0));
    });
    this.confettiOn = true;
    this.setOpts(['OTRA VEZ', 'MENÚ']);
    window.__turbo.podium = st;
  }

  tickConfetti(dt) {
    const f = this.fx;
    f.clear();
    if (!this.confettiOn) return;
    if (this.confetti.length < 70 && Math.random() < 0.6) {
      this.confetti.push({ x: Math.random() * W, y: -4, vy: 30 + Math.random() * 40, ph: Math.random() * 6, c: CONFETTI[(Math.random() * CONFETTI.length) | 0] });
    }
    for (const c of this.confetti) {
      c.y += c.vy * dt;
      c.ph += dt * 4;
      const x = Math.round(c.x + Math.sin(c.ph) * 6), y = Math.round(c.y);
      // Pétalo: cruz de 3 px que alterna con un punto al girar.
      f.fillStyle(c.c, 1);
      if (Math.sin(c.ph * 1.7) > 0) f.fillRect(x - 1, y, 3, 1).fillRect(x, y - 1, 1, 3);
      else f.fillRect(x, y, 2, 1);
    }
    this.confetti = this.confetti.filter((c) => c.y < H + 4);
  }

  update(time, deltaMs) {
    const dt = deltaMs / 1000;
    this.tickConfetti(dt);
    if (this.page === 'table' && this.countT < 1) {
      this.countT = Math.min(1, this.countT + dt / 0.9);
      const e = 1 - Math.pow(1 - this.countT, 3);
      for (const c of this.count) setTxt(c.t, String(Math.round(c.from + (c.to - c.from) * e)));
    }
    const now = time;
    const n = this.opts.length;
    if (inputs.some((p) => p.nav('right', now))) { this.sel = (this.sel + 1) % n; sfx.nav(); }
    if (inputs.some((p) => p.nav('left', now))) { this.sel = (this.sel - 1 + n) % n; sfx.nav(); }
    this.optTxt.forEach((t, i) => { if (i < n) setTxt(t, (i === this.sel ? '▶ ' : '') + this.opts[i]).setTint(i === this.sel ? PAL.lime : PAL.slate); });
    if (inputs.some((p) => p.pressed('confirm') || p.pressed('start'))) {
      sfx.ok();
      this.choose(this.opts[this.sel]);
    }
  }

  choose(o) {
    const cup = game.cup;
    if (o === 'REPETIR') this.scene.start('race');
    else if (o === 'CIRCUITOS') this.scene.start('select');
    else if (o === 'MENÚ' || o === 'SALIR') { game.cup = null; this.scene.start('title'); }
    else if (o === 'TABLA') this.showTable();
    else if (o === 'PODIO') this.showPodium();
    else if (o === 'SIGUIENTE') { cup.index++; this.startRace(cup.order[cup.index]); }
    else if (o === 'OTRA VEZ') { game.cup = newCup(cup); this.startRace(game.cup.order[0]); }
  }

  startRace(id) {
    if (this.starting) return;
    this.starting = true;
    this.clearRows();
    this.podium.setVisible(false);
    this.confettiOn = false;
    this.optTxt.forEach((t) => t.setVisible(false));
    setTxt(this.title, 'PREPARANDO PISTA');
    this.time.delayedCall(30, () => { getTrack(this, id); this.scene.start('race'); });
  }
}
