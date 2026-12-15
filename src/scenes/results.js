// Resultados de la carrera, tabla de la copa tras cada carrera y podio final.
import Phaser from 'phaser';
import { W, H, POINTS } from '../config.js';
import { C, CSS, PLAYER, themeBg, lacePanel, ribbon } from '../theme.js';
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
const CONFETTI = [C.rose, C.pink, C.paper, C.violet, C.gold];

export class ResultsScene extends Phaser.Scene {
  constructor() { super('results'); }

  init(data) { this.data0 = data; }

  create() {
    playMusic('results');
    themeBg(this, W, H);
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
    this.titleBand = ribbon(this, W / 2, 6, 300, 22);
    this.title = txt(this, W / 2, 17, '', C.white, 2, 0.5, 0.5);
    this.heads = [];
    this.lines = [];
    for (let i = 0; i < 8; i++) {
      const y = ROW_Y + i * ROW_H;
      this.lines.push({
        y,
        pos: txt(this, 64, y + 13, '', C.berry, 2, 1, 0.5),
        arrow: txt(this, 44, y + 13, '', C.leaf, 1, 0.5, 0.5),
        por: this.add.image(80, y, 'por-andres').setOrigin(0, 0),
        name: txt(this, 120, y + 13, '', C.ink, 2, 0, 0.5),
        time: txt(this, 440, y + 13, '', C.ink, 2, 1, 0.5),
        pts: txt(this, 596, y + 13, '', C.berry, 2, 1, 0.5),
        tag: txt(this, 450, y + 13, '', C.rose, 1, 1, 0.5),
        cols: [],
      });
    }
    this.podium = this.add.container(0, 0).setVisible(false);
    this.optBand = ribbon(this, W / 2, H - 30, 130, 20);
    this.optTxt = [0, 1, 2].map(() => txt(this, W / 2, H - 20, '', C.ink, 2, 0.5, 0.5));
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
    const pl = r.human ? PLAYER[r.pIdx] || PLAYER[0] : null;
    panel(this.g, 30, l.y - 1, 580, 29, r.human ? 0xffeef5 : C.paper, pl ? pl.c : C.pink);
    if (pl) panel(this.g, 31, l.y, 578, 27, 0xffeef5, pl.c);
    this.g.fillStyle(cssToNum(ch.color), 1).fillRect(76, l.y + 2, 2, 23);
    setTxt(l.pos, (i + 1) + 'º').setTint(i === 0 ? C.rose : C.berry).setVisible(true);
    l.por.setTexture('por-' + r.charId).setCrop(10, 8, 28, 28).setPosition(70, l.y - 9).setVisible(true);
    setTxt(l.name, r.name || ch.name).setTint(pl ? pl.d : C.ink).setVisible(true);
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
      setTxt(l.time, fmtTime(r.time)).setTint(r.estimated ? C.mute : C.ink).setX(cup ? 470 : 596).setVisible(true);
      setTxt(l.pts, cup ? '+' + (POINTS[i] || 0) : '').setVisible(!!cup);
      setTxt(l.tag, this.newRec.has(r.charId) ? 'RÉCORD' : '').setVisible(true);
      l.tag.setX(l.time.x - l.time.width - 8);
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
      this.heads.push(txt(this, x0 + j * step, 36, short, j === done - 1 ? C.rose : C.berry, 1, 0.5, 0.5));
    });
    this.count = [];
    now.forEach((s, i) => {
      const l = this.lines[i];
      const r = this.who[s.charId] || { charId: s.charId };
      this.row(l, i, r);
      if (before) {
        const d = before.indexOf(s.charId) - i;
        setTxt(l.arrow, d > 0 ? '▲' : d < 0 ? '▼' : '').setTint(d > 0 ? C.leafD : C.berry).setVisible(true);
      }
      cup.order.forEach((id, j) => {
        const res = cup.results[j] && cup.results[j].find((x) => x.charId === s.charId);
        const v = res ? String(res.pts) : '·';
        l.cols.push(txt(this, x0 + j * step, l.y + 13, v, j === done - 1 ? C.ink : C.mute, 1, 0.5, 0.5));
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
    const base = 236;
    const spots = [{ i: 1, x: W / 2 - 120, h: 54 }, { i: 0, x: W / 2, h: 74 }, { i: 2, x: W / 2 + 120, h: 42 }];
    for (const sp of spots) {
      const s = st[sp.i];
      if (!s) continue;
      const r = this.who[s.charId] || { charId: s.charId };
      const ch = charById(s.charId);
      const pl = r.human ? PLAYER[r.pIdx] || PLAYER[0] : null;
      const top = base - sp.h;
      for (const o of lacePanel(this, sp.x - 52, top, 104, sp.h)) p.add(o);
      g.fillStyle(cssToNum(ch.color), 1).fillRect(sp.x - 52, top, 104, 3);
      p.add(txt(this, sp.x, top + 16, (sp.i + 1) + 'º', sp.i === 0 ? C.rose : C.berry, 3, 0.5, 0.5));
      p.add(txt(this, sp.x, top + 34, s.pts + ' PTS', C.ink, 1, 0.5, 0.5));
      const por = this.add.image(sp.x, top - 6, 'por-' + s.charId).setOrigin(0.5, 1).setScale(sp.i === 0 ? 2 : 1.5);
      p.add(por);
      p.add(txt(this, sp.x, top - por.displayHeight - 14, r.name || ch.name, pl ? pl.d : C.ink, 2, 0.5, 0.5));
      if (sp.i === 0) {
        const cp = this.add.image(sp.x + 46, top - 80, 'th-copihue').setScale(2).setOrigin(0.5, 0);
        p.add(cp);
        this.tweens.add({ targets: cp, angle: { from: -6, to: 6 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: por, y: top - 10, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
    p.add(g);
    st.slice(3).forEach((s, k) => {
      const r = this.who[s.charId] || { charId: s.charId };
      const x = k < 3 ? 120 : 380, y = 262 + (k % 3) * 18;
      const pl = r.human ? PLAYER[r.pIdx] || PLAYER[0] : null;
      p.add(txt(this, x, y, (k + 4) + 'º  ' + (r.name || charById(s.charId).name), pl ? pl.d : C.ink, 1, 0, 0.5));
      p.add(txt(this, x + 150, y, s.pts + ' PTS', C.berry, 1, 1, 0.5));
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
    this.optTxt.forEach((t, i) => { if (i < n) setTxt(t, this.opts[i]).setTint(i === this.sel ? C.white : C.ink); });
    if (this.optTxt[this.sel]) this.optBand.setX(this.optTxt[this.sel].x).setVisible(this.optTxt[this.sel].visible);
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
    this.optBand.setVisible(false);
    setTxt(this.title, 'PREPARANDO PISTA');
    this.time.delayedCall(30, () => { getTrack(this, id); this.scene.start('race'); });
  }
}
