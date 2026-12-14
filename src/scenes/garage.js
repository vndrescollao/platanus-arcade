// Garaje: cada jugador elige personaje, vehículo y piezas, con estadísticas en vivo.
import Phaser from 'phaser';
import { W, H, PAL } from '../config.js';
import { game, saveGame } from '../state.js';
import { inputs, claimPads, padOf } from '../input.js';
import { CHARACTERS, charById } from '../data/characters.js';
import { BODIES, PARTS, STAT_KEYS, STAT_NAMES, bodyById, partById, defaultBuild, computeStats } from '../data/vehicles.js';
import { txt, setTxt, panel, statBar } from '../ui.js';
import { vehicleTex } from './boot.js';
import { sfx, playMusic } from '../audio.js';
import { cssToNum } from '../util.js';

const ROWS = ['char', 'body', 'engine', 'wheels', 'spoiler', 'glider', 'color', 'decal', 'ready'];
const ROW_NAMES = { char: 'PERSONAJE', body: 'VEHÍCULO', engine: 'MOTOR', wheels: 'RUEDAS', spoiler: 'ALERÓN', glider: 'PARAPENTE', color: 'COLOR', decal: 'DISEÑO', ready: 'LISTO' };

export class GarageScene extends Phaser.Scene {
  constructor() { super('garage'); }

  create() {
    playMusic('menu');
    this.cameras.main.setBackgroundColor(PAL.bg);
    const n = game.players;
    this.panels = [];
    for (let i = 0; i < n; i++) {
      const px = n === 1 ? 0 : i * (W / 2 + 1);
      const pw = n === 1 ? W : W / 2 - 1;
      this.panels.push(this.makePanel(i, px, pw, n === 1));
    }
    if (n === 2) this.add.graphics().fillStyle(PAL.frame, 1).fillRect(W / 2 - 1, 0, 2, H);
    window.__turbo.scene = 'garage';
  }

  makePanel(i, px, pw, wide) {
    const p = { i, px, pw, wide, row: 0, ready: false };
    p.g = this.add.graphics();
    const accent = i === 0 ? PAL.lime : PAL.pink;
    p.accent = accent;
    if (wide) {
      p.L = { porX: px + 24, porY: 22, porS: 2, nameX: px + 24, nameY: 128, nameS: 2, traitY: 148, vehX: px + 72, vehY: 196, vehS: 4,
        statX: px + 24, statY: 252, statDY: 15, barX: px + 116, rowX: px + 300, rowY: 26, rowDY: 26, valX: px + 616, rowS: 1 };
    } else {
      p.L = { porX: px + 10, porY: 10, porS: 2, nameX: px + 116, nameY: 14, nameS: 2, traitY: 34, vehX: px + 190, vehY: 76, vehS: 3,
        statX: px + 10, statY: 270, statDY: 12, barX: px + 102, rowX: px + 10, rowY: 116, rowDY: 16, valX: px + pw - 10, rowS: 1 };
    }
    const L = p.L;
    p.g2 = this.add.graphics();
    panel(p.g2, L.porX - 2, L.porY - 2, 48 * L.porS + 4, 48 * L.porS + 4, PAL.panel, accent);
    p.por = this.add.image(L.porX, L.porY, 'por-andres').setOrigin(0, 0).setScale(L.porS);
    p.name = txt(this, L.nameX, L.nameY, '', accent, L.nameS);
    p.trait = txt(this, L.nameX, L.traitY, '', PAL.slate, 1);
    p.veh = this.add.image(L.vehX, L.vehY, 'dot').setScale(L.vehS);
    p.cert = txt(this, L.vehX, L.vehY + (wide ? 26 : 22), '', PAL.slate, 1, 0.5, 0);
    p.statLabels = STAT_KEYS.map((k, j) => txt(this, L.statX, L.statY + j * L.statDY, STAT_NAMES[k], PAL.slate, 1));
    p.rows = ROWS.map((r, j) => ({
      label: txt(this, L.rowX, L.rowY + j * L.rowDY, ROW_NAMES[r], PAL.slate, L.rowS),
      val: txt(this, L.valX, L.rowY + j * L.rowDY, '', PAL.white, L.rowS, 1, 0),
    }));
    p.colorSw = this.add.graphics();
    p.padTag = txt(this, px + pw - 10, wide ? 8 : 4, '', accent, 1, 1, 0);
    this.refresh(p);
    return p;
  }

  refresh(p) {
    const s = game.sel[p.i];
    const ch = charById(s.charId);
    const b = s.build;
    const L = p.L;
    p.por.setTexture('por-' + ch.id);
    setTxt(p.padTag, padOf(p.i) ? 'MANDO' : '');
    setTxt(p.name, ch.name);
    setTxt(p.trait, ch.traits.join(' · '));
    p.veh.setTexture(vehicleTex(this, ch.id, b)).setRotation(0);
    const body = bodyById(b.body);
    setTxt(p.cert, body.cert || '');
    const st = computeStats(ch, b);
    p.g.clear();
    STAT_KEYS.forEach((k, j) => statBar(p.g, L.barX, L.statY + j * L.statDY + 1, st[k], 10, p.accent, p.wide ? 8 : 6));
    const vals = {
      char: ch.name, body: body.name, engine: partById('engine', b.engine).name, wheels: partById('wheels', b.wheels).name,
      spoiler: partById('spoiler', b.spoiler).name, glider: partById('glider', b.glider).name, color: '', decal: PARTS.decal.find((d) => d.id === b.decal).name,
      ready: p.ready ? 'SÍ' : '',
    };
    p.rows.forEach((r, j) => {
      const key = ROWS[j];
      const on = j === p.row && !p.ready;
      r.label.setTint(on ? p.accent : key === 'ready' && p.ready ? p.accent : PAL.slate);
      const v = vals[key];
      setTxt(r.val, key === 'ready' ? (p.ready ? '✓' : '') : on ? '◀ ' + v + (key === 'color' ? '    ' : '') + ' ▶' : v + (key === 'color' ? '    ' : ''));
      r.val.setTint(on ? PAL.white : PAL.slate);
    });
    // Muestra de color
    const ci = ROWS.indexOf('color');
    const r = p.rows[ci];
    p.colorSw.clear();
    const on = ci === p.row && !p.ready;
    const sx = L.valX - (on ? 12 + 6 * 2 : 0) - 22, sy = L.rowY + ci * L.rowDY - 1;
    p.colorSw.fillStyle(PAL.bg, 1).fillRect(sx - 1, sy - 1, 22, 10);
    p.colorSw.fillStyle(cssToNum(b.color), 1).fillRect(sx, sy, 20, 8);
    void r;
    if (p.ready) {
      p.g.fillStyle(p.accent, 1).fillRect(L.rowX - 6, L.rowY + ROWS.indexOf('ready') * L.rowDY, 3, 7);
    }
  }

  change(p, dir) {
    const s = game.sel[p.i];
    const key = ROWS[p.row];
    const cyc = (arr, cur) => arr[(arr.indexOf(cur) + dir + arr.length) % arr.length];
    if (key === 'char') {
      const ids = CHARACTERS.map((c) => c.id);
      s.charId = cyc(ids, s.charId);
      s.build = defaultBuild(s.charId);
    } else if (key === 'body') s.build.body = cyc(BODIES.map((x) => x.id), s.build.body);
    else if (key === 'color') s.build.color = cyc(PARTS.color, s.build.color);
    else if (key === 'decal') s.build.decal = cyc(PARTS.decal.map((x) => x.id), s.build.decal);
    else if (key !== 'ready') s.build[key] = cyc(PARTS[key].map((x) => x.id), s.build[key]);
    else return false;
    s.build = { ...s.build };
    return true;
  }

  update(time) {
    const now = time;
    // Un mando que presiona Cruz toma el lugar libre (p. ej. J1 con teclado y J2 con mando).
    const got = claimPads(game.players);
    if (got >= 0) {
      sfx.ok();
      for (const p of this.panels) this.refresh(p);
      return; // esa Cruz no cuenta como "aceptar" en este cuadro
    }
    for (const p of this.panels) {
      const inp = inputs[p.i];
      let dirty = false;
      if (!p.ready) {
        if (inp.nav('down', now)) { p.row = (p.row + 1) % ROWS.length; sfx.nav(); dirty = true; }
        if (inp.nav('up', now)) { p.row = (p.row - 1 + ROWS.length) % ROWS.length; sfx.nav(); dirty = true; }
        if (inp.nav('right', now) && this.change(p, 1)) { sfx.nav(); dirty = true; }
        if (inp.nav('left', now) && this.change(p, -1)) { sfx.nav(); dirty = true; }
        if (inp.pressed('back')) {
          sfx.back();
          if (p.i === 0) { this.scene.start('title'); return; }
        } else if (inp.pressed('confirm') || inp.pressed('start')) {
          if (ROWS[p.row] === 'ready' || inp.pressed('start')) { p.ready = true; sfx.ok(); dirty = true; }
          else { p.row = ROWS.length - 1; sfx.nav(); dirty = true; }
        }
      } else if (inp.pressed('back')) { p.ready = false; sfx.back(); dirty = true; }
      if (dirty) this.refresh(p);
    }
    if (this.panels.every((p) => p.ready)) {
      saveGame();
      this.scene.start('select');
    }
  }
}
