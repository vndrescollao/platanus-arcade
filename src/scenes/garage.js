// Garaje: cada jugador elige personaje, vehículo y piezas, con estadísticas en vivo.
import Phaser from 'phaser';
import { W, H } from '../config.js';
import { game, saveGame } from '../state.js';
import { inputs, claimPads, padOf } from '../input.js';
import { CHARACTERS, charById } from '../data/characters.js';
import { BODIES, PARTS, STAT_KEYS, STAT_NAMES, bodyById, partById, defaultBuild, computeStats } from '../data/vehicles.js';
import { txt, setTxt, panel } from '../ui.js';
import { C, PLAYER, themeBg, lacePanel, ribbon, iconRow } from '../theme.js';
import { vehicleTex } from './boot.js';
import { sfx, playMusic } from '../audio.js';
import { cssToNum } from '../util.js';

const ROWS = ['char', 'body', 'engine', 'wheels', 'spoiler', 'glider', 'color', 'decal', 'ready'];
const ROW_NAMES = { char: 'PERSONAJE', body: 'VEHÍCULO', engine: 'MOTOR', wheels: 'RUEDAS', spoiler: 'ALERÓN', glider: 'PARAPENTE', color: 'COLOR', decal: 'DISEÑO', ready: 'LISTO' };

export class GarageScene extends Phaser.Scene {
  constructor() { super('garage'); }

  create() {
    playMusic('menu');
    themeBg(this, W, H);
    const n = game.players;
    this.panels = [];
    for (let i = 0; i < n; i++) {
      const px = n === 1 ? 0 : i * (W / 2);
      const pw = n === 1 ? W : W / 2;
      this.panels.push(this.makePanel(i, px, pw, n === 1));
    }
    window.__turbo.scene = 'garage';
  }

  makePanel(i, px, pw, wide) {
    const p = { i, px, pw, wide, row: 0, ready: false };
    const pl = PLAYER[i];
    p.accent = pl.c;
    let L;
    if (wide) {
      L = { porX: 30, porY: 28, nameX: 140, nameY: 36, padX: 30, padY: 140, padW: 218, padH: 62, vehS: 4,
        statX: 30, statY: 222, statDY: 20, barX: 148, barStep: 10, rowX: 306, rowY: 32, rowDY: 32, valX: 598, rowS: 2, ribW: 300, ribH: 22, ribCx: 453 };
      lacePanel(this, 18, 16, 242, 328);
      lacePanel(this, 284, 16, 338, 328);
    } else {
      L = { porX: px + 18, porY: 18, nameX: px + 122, nameY: 22, padX: px + 122, padY: 40, padW: pw - 140, padH: 74, vehS: 3,
        statX: px + 18, statY: 292, statDY: 10, barX: px + pw - 18 - 90, barStep: 9, rowX: px + 26, rowY: 130, rowDY: 17, valX: px + pw - 26, rowS: 2, ribW: pw - 52, ribH: 14, ribCx: px + pw / 2 };
      lacePanel(this, px + 8, 8, pw - 16, 344);
    }
    p.L = L;
    lacePanel(this, L.porX, L.porY, 96, 96, { fill: '#ffd9e8', line: '#ff9cc2', lace: null, shadow: false });
    p.por = this.add.image(L.porX, L.porY, 'por-andres').setOrigin(0, 0).setScale(2);
    p.name = txt(this, L.nameX, L.nameY, '', pl.d, 2);
    const g = this.add.graphics();
    panel(g, L.padX, L.padY, L.padW, L.padH, C.blush, C.blush);
    for (let x = L.padX + 6; x < L.padX + L.padW - 6; x += 12) g.fillStyle(C.white, 1).fillRect(x, L.padY + L.padH - 8, 6, 2);
    p.veh = this.add.image(L.padX + L.padW / 2, L.padY + L.padH / 2 - 2, 'dot').setScale(L.vehS);
    p.statLabels = STAT_KEYS.map((k, j) => txt(this, L.statX, L.statY + j * L.statDY, STAT_NAMES[k], C.ink, wide ? 2 : 1));
    p.flowers = STAT_KEYS.map(() => null);
    p.band = ribbon(this, L.ribCx, 0, L.ribW, L.ribH, { fill: pl.css, dark: i === 0 ? '#c22a6b' : '#5f3fd1' });
    if (wide) this.add.image(214, 52, 'th-copihue').setOrigin(0, 0).setScale(2);
    p.rows = ROWS.map((r, j) => ({
      label: r === 'ready' ? txt(this, L.ribCx, L.rowY + j * L.rowDY, ROW_NAMES[r], C.ink, L.rowS, 0.5, 0.5) : txt(this, L.rowX, L.rowY + j * L.rowDY, ROW_NAMES[r], C.ink, L.rowS, 0, 0.5),
      val: txt(this, L.valX, L.rowY + j * L.rowDY, '', C.berry, L.rowS, 1, 0.5),
    }));
    p.colorSw = this.add.graphics();
    p.padTag = this.add.image(wide ? 600 : px + pw - 22, wide ? 30 : 22, 'th-pad').setScale(2).setVisible(false);
    this.refresh(p);
    return p;
  }

  refresh(p) {
    const s = game.sel[p.i];
    const ch = charById(s.charId);
    const b = s.build;
    const L = p.L;
    const pl = PLAYER[p.i];
    p.por.setTexture('por-' + ch.id);
    p.padTag.setVisible(!!padOf(p.i));
    if (p.wide) p.padTag.setPosition(250 - 14, 30);
    setTxt(p.name, ch.name);
    p.veh.setTexture(vehicleTex(this, ch.id, b)).setRotation(0);
    const body = bodyById(b.body);
    const st = computeStats(ch, b);
    STAT_KEYS.forEach((k, j) => { p.flowers[j] = iconRow(this, L.barX, L.statY + j * L.statDY - 1, st[k], 10, p.i === 0 ? 'th-heart' : 'th-heart-p2', 'th-heart-off', L.barStep, p.flowers[j]); });
    const vals = {
      char: ch.name, body: body.name, engine: partById('engine', b.engine).name, wheels: partById('wheels', b.wheels).name,
      spoiler: partById('spoiler', b.spoiler).name, glider: partById('glider', b.glider).name, color: '', decal: PARTS.decal.find((d) => d.id === b.decal).name,
      ready: '',
    };
    const selRow = p.ready ? ROWS.indexOf('ready') : p.row;
    p.band.setY(L.rowY + selRow * L.rowDY - L.ribH / 2 - 2);
    p.rows.forEach((r, j) => {
      const key = ROWS[j];
      const on = j === selRow;
      r.label.setTint(on ? C.white : C.ink);
      const v = vals[key];
      const sw = key === 'color' ? '     ' : '';
      setTxt(r.val, key === 'ready' ? '' : on && !p.ready ? '◀ ' + v + sw + ' ▶' : v + sw);
      r.val.setTint(on ? C.white : key === 'ready' ? C.white : pl.d);
    });
    setTxt(p.rows[ROWS.indexOf('ready')].label, p.ready ? '♥ LISTO ♥' : 'LISTO');
    // Muestra de color
    const ci = ROWS.indexOf('color');
    p.colorSw.clear();
    const on = ci === p.row && !p.ready;
    const sw = p.wide ? 26 : 22, sh = 12;
    const sx = L.valX - (on ? 18 : 0) - sw - 2, sy = L.rowY + ci * L.rowDY - sh / 2;
    panel(p.colorSw, sx - 1, sy - 1, sw + 2, sh + 2, cssToNum(b.color), C.ink);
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
