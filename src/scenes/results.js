// Resultados de la carrera (y de la copa), con récords guardados.
import Phaser from 'phaser';
import { W, H, PAL, POINTS } from '../config.js';
import { game, saveGame } from '../state.js';
import { inputs } from '../input.js';
import { charById } from '../data/characters.js';
import { CIRCUITS, circuitById } from '../data/circuits.js';
import { txt, setTxt, panel } from '../ui.js';
import { sfx, playMusic } from '../audio.js';
import { fmtTime, cssToNum } from '../util.js';

export class ResultsScene extends Phaser.Scene {
  constructor() { super('results'); }

  init(data) { this.data0 = data; }

  create() {
    playMusic('results');
    this.cameras.main.setBackgroundColor(PAL.bg);
    const { order, circuit } = this.data0;
    const cup = game.cup;
    this.order = order;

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

    // Puntos de copa
    if (cup) {
      order.forEach((r, i) => { cup.points[r.charId] = (cup.points[r.charId] || 0) + (POINTS[i] || 0); });
      this.last = cup.index >= cup.order.length - 1;
    }

    this.page = 'race';
    this.g = this.add.graphics();
    this.title = txt(this, W / 2, 14, '', PAL.lime, 2, 0.5, 0);
    this.lines = [];
    for (let i = 0; i < 8; i++) {
      const y = 44 + i * 33;
      this.lines.push({
        y,
        pos: txt(this, 70, y + 8, '', PAL.white, 2, 1, 0),
        por: this.add.image(80, y, 'por-andres').setOrigin(0, 0),
        name: txt(this, 120, y + 8, '', PAL.white, 2),
        time: txt(this, 440, y + 8, '', PAL.white, 2, 1, 0),
        pts: txt(this, 560, y + 8, '', PAL.lime, 2, 1, 0),
        tag: txt(this, 450, y + 12, '', PAL.pink, 1),
      });
    }
    this.opts = cup ? (this.last ? ['VER COPA'] : ['SIGUIENTE', 'SALIR']) : ['REPETIR', 'CIRCUITOS', 'MENÚ'];
    this.optTxt = this.opts.map((s, i) => txt(this, W / 2 + (i - (this.opts.length - 1) / 2) * 150, H - 26, s, PAL.slate, 1, 0.5, 0));
    this.sel = 0;
    this.showRace();
    window.__turbo.scene = 'results';
    window.__turbo.results = order;
  }

  showRace() {
    const cup = game.cup;
    const c = circuitById(this.data0.circuit);
    setTxt(this.title, c.name);
    this.fill(this.order.map((r, i) => ({
      charId: r.charId, name: r.name, human: r.human, pIdx: r.pIdx,
      right: (r.estimated ? '~' : '') + fmtTime(r.time),
      pts: cup ? '+' + (POINTS[i] || 0) : '',
      tag: this.newRec.has(r.charId) ? 'RÉCORD' : '',
    })));
  }

  showCup() {
    this.page = 'cup';
    const pts = game.cup.points;
    setTxt(this.title, 'COPA CONCE');
    const ids = Object.keys(pts).sort((a, b) => pts[b] - pts[a]);
    this.fill(ids.map((id) => {
      const r = this.order.find((o) => o.charId === id) || { name: charById(id).name };
      return { charId: id, name: r.name, human: !!r.human, pIdx: r.pIdx, right: '', pts: pts[id] + ' PTS', tag: '' };
    }));
    this.opts = ['MENÚ'];
    this.optTxt.forEach((t, i) => t.setVisible(i === 0).setX(W / 2));
    this.sel = 0;
  }

  fill(rows) {
    const g = this.g;
    g.clear();
    this.lines.forEach((l, i) => {
      const r = rows[i];
      const vis = !!r;
      for (const k of ['pos', 'por', 'name', 'time', 'pts', 'tag']) l[k].setVisible(vis);
      if (!r) return;
      const col = r.human ? (r.pIdx === 0 ? PAL.lime : PAL.pink) : PAL.slate;
      if (r.human) panel(g, 40, l.y - 2, 560, 32, PAL.panel, col);
      g.fillStyle(cssToNum(charById(r.charId).color), 1).fillRect(76, l.y, 2, 28);
      setTxt(l.pos, (i + 1) + 'º').setTint(i === 0 ? PAL.lime : PAL.white);
      l.por.setTexture('por-' + r.charId).setCrop(10, 8, 28, 28).setPosition(80 - 10, l.y - 8);
      setTxt(l.name, r.name).setTint(r.human ? col : PAL.white);
      setTxt(l.time, r.right).setTint(PAL.white);
      setTxt(l.pts, r.pts);
      setTxt(l.tag, r.tag);
      l.tag.setX(l.time.x - l.time.width - 0).setY(l.y - 1).setOrigin(1, 0);
    });
  }

  update(time) {
    const now = time;
    const n = this.opts.length;
    if (inputs.some((p) => p.nav('right', now))) { this.sel = (this.sel + 1) % n; sfx.nav(); }
    if (inputs.some((p) => p.nav('left', now))) { this.sel = (this.sel - 1 + n) % n; sfx.nav(); }
    this.optTxt.forEach((t, i) => { if (i < n) setTxt(t, (i === this.sel ? '▶ ' : '') + this.opts[i]).setTint(i === this.sel ? PAL.lime : PAL.slate).setScale(2); });
    if (inputs.some((p) => p.pressed('confirm') || p.pressed('start'))) {
      sfx.ok();
      const o = this.opts[this.sel];
      if (o === 'REPETIR') this.scene.start('race');
      else if (o === 'CIRCUITOS') this.scene.start('select');
      else if (o === 'MENÚ' || o === 'SALIR') { game.cup = null; this.scene.start('title'); }
      else if (o === 'SIGUIENTE') { game.cup.index++; this.scene.start('race'); }
      else if (o === 'VER COPA') this.showCup();
    }
  }
}

export { CIRCUITS };
