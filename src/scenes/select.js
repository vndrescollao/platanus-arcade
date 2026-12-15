// Selección de circuito y reglas: modo, dificultad, desgaste y vueltas.
import Phaser from 'phaser';
import { W, H, DIFFICULTIES, LAPS_OPTIONS } from '../config.js';
import { game, saveGame } from '../state.js';
import { inputs } from '../input.js';
import { CIRCUITS, circuitById } from '../data/circuits.js';
import { CUPS, cupById, newCup } from '../data/cups.js';
import { worldFor, overviewOf } from '../world/worlds.js';
import { getTrack } from './race.js';
import { txt, setTxt } from '../ui.js';
import { C, CSS, themeBg, lacePanel, ribbon } from '../theme.js';
import { sfx, playMusic } from '../audio.js';
import { fmtTime } from '../util.js';

const ROWS = ['circuit', 'mode', 'diff', 'wear', 'blood', 'laps', 'go'];
const NAMES = { circuit: 'CIRCUITO', mode: 'MODO', diff: 'DIFICULTAD', wear: 'DESGASTE', blood: 'SANGRE', laps: 'VUELTAS', go: 'CORRER' };
const MAP = 196;
const Y0 = 48, DY = 38;

export class SelectScene extends Phaser.Scene {
  constructor() { super('select'); }

  create() {
    playMusic('menu');
    themeBg(this, W, H);
    this.row = ROWS.length - 1;
    this.starting = false;
    lacePanel(this, 22, 20, MAP + 8, MAP + 8);
    this.map = this.add.image(26, 24, 'dot').setOrigin(0, 0);
    this.cname = txt(this, 26 + MAP / 2, 250, '', C.berry, 2, 0.5, 0.5);
    this.cinfo = txt(this, 26 + MAP / 2, 270, '', C.ink, 1, 0.5, 0.5);
    this.crec = txt(this, 26 + MAP / 2, 284, '', C.berry, 1, 0.5, 0.5);
    this.add.image(204, 236, 'th-copihue').setOrigin(0, 0).setScale(2);
    lacePanel(this, 252, 20, 368, ROWS.length * DY + 18);
    this.band = ribbon(this, 436, 0, 336, 22);
    this.rows = ROWS.map((r, i) => ({
      label: r === 'go' ? txt(this, 436, Y0 + i * DY, NAMES[r], C.ink, 2, 0.5, 0.5) : txt(this, 272, Y0 + i * DY, NAMES[r], C.ink, 2, 0, 0.5),
      val: txt(this, 600, Y0 + i * DY, '', C.berry, 2, 1, 0.5),
    }));
    this.loading = txt(this, W / 2, H - 10, '', C.berry, 1, 0.5, 0.5);
    this.refresh();
    // En modo copa, la vista previa recorre los circuitos de la copa.
    this.prevI = 0;
    this.time.addEvent({ delay: 1600, loop: true, callback: () => {
      if (game.mode !== 'cup') return;
      this.prevI++;
      this.refresh();
    } });
    window.__turbo.scene = 'select';
  }

  mapTex(id) {
    const key = 'sel-' + id;
    if (this.textures.exists(key)) return key;
    const c = circuitById(id);
    const pts = [...c.route, ...c.shortcuts.flatMap((s) => s.pts)];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const size = Math.max(x1 - x0, y1 - y0) + 120;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const sc = MAP / size;
    const ox = cx - size / 2, oy = cy - size / 2;
    const cv = overviewOf(worldFor(c), sc, ox, oy, size, size);
    const ctx = cv.getContext('2d');
    const plot = (list, color, closed) => {
      ctx.fillStyle = color;
      for (let i = 0; i < list.length - (closed ? 0 : 1); i++) {
        const a = list[i], b = list[(i + 1) % list.length];
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * sc * 2) + 1;
        for (let j = 0; j <= n; j++) {
          const x = (a[0] + (b[0] - a[0]) * j / n - ox) * sc, y = (a[1] + (b[1] - a[1]) * j / n - oy) * sc;
          ctx.fillRect(Math.floor(x) - 1, Math.floor(y) - 1, 3, 3);
        }
      }
    };
    for (const s of c.shortcuts) plot(s.pts, CSS.violet, false);
    plot(c.route, CSS.rose, true);
    const [sx, sy] = c.route[0];
    ctx.fillStyle = CSS.white; ctx.fillRect(Math.floor((sx - ox) * sc) - 3, Math.floor((sy - oy) * sc) - 3, 7, 7);
    ctx.fillStyle = CSS.ink; ctx.fillRect(Math.floor((sx - ox) * sc) - 1, Math.floor((sy - oy) * sc) - 1, 3, 3);
    this.textures.addCanvas(key, cv);
    return key;
  }

  refresh() {
    const cup = game.mode === 'cup';
    const cupDef = cupById(game.cupId);
    const c = circuitById(cup ? cupDef.order[this.prevI % cupDef.order.length] : game.circuit);
    this.map.setTexture(this.mapTex(c.id));
    setTxt(this.cname, cup ? cupDef.name : c.name);
    let len = 0;
    for (let i = 0; i < c.route.length; i++) { const a = c.route[i], b = c.route[(i + 1) % c.route.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    setTxt(this.cinfo, cup ? cupDef.order.map((id) => (id === c.id ? '▶' : '') + circuitById(id).name).join(' · ') : (len / 1000).toFixed(1).replace('.', ',') + ' KM · ' + c.shortcuts.length + ' ATAJOS');
    const rec = game.records[c.id];
    setTxt(this.crec, !cup && rec && isFinite(rec.lap) ? 'RÉCORD VUELTA ' + fmtTime(rec.lap) + ' ' + rec.lapBy : '');
    const vals = {
      circuit: cup ? cupDef.name : c.name, mode: cup ? 'COPA' : 'CARRERA', diff: DIFFICULTIES[game.difficulty].name,
      wear: game.wear ? 'SÍ' : 'NO', blood: game.blood ? 'SÍ' : 'NO', laps: String(game.laps), go: '',
    };
    this.band.setY(Y0 + this.row * DY - 13);
    this.rows.forEach((r, i) => {
      const on = i === this.row;
      const key = ROWS[i];
      r.label.setTint(on ? C.white : C.ink);
      if (key === 'go') { setTxt(r.val, ''); return; }
      const dis = key === 'circuit' && cup;
      setTxt(r.val, on && !dis ? '◀ ' + vals[key] + ' ▶' : vals[key]);
      r.val.setTint(on ? C.white : C.berry);
    });
  }

  change(dir) {
    const key = ROWS[this.row];
    const cyc = (arr, cur) => arr[(arr.indexOf(cur) + dir + arr.length) % arr.length];
    if (key === 'circuit' && game.mode !== 'cup') game.circuit = cyc(CIRCUITS.map((c) => c.id), game.circuit);
    else if (key === 'circuit' && CUPS.length > 1) { game.cupId = cyc(CUPS.map((c) => c.id), cupById(game.cupId).id); this.prevI = 0; }
    else if (key === 'circuit') return false;
    else if (key === 'mode') { game.mode = game.mode === 'cup' ? 'race' : 'cup'; this.prevI = 0; }
    else if (key === 'diff') game.difficulty = (game.difficulty + dir + 3) % 3;
    else if (key === 'wear') game.wear = !game.wear;
    else if (key === 'blood') game.blood = !game.blood;
    else if (key === 'laps') game.laps = cyc(LAPS_OPTIONS, game.laps);
    else return false;
    return true;
  }

  update(time) {
    if (this.starting) return;
    const now = time;
    let dirty = false;
    const any = (f) => inputs.some(f);
    if (any((p) => p.nav('down', now))) { this.row = (this.row + 1) % ROWS.length; sfx.nav(); dirty = true; }
    if (any((p) => p.nav('up', now))) { this.row = (this.row - 1 + ROWS.length) % ROWS.length; sfx.nav(); dirty = true; }
    if (any((p) => p.nav('right', now)) && this.change(1)) { sfx.nav(); dirty = true; }
    if (any((p) => p.nav('left', now)) && this.change(-1)) { sfx.nav(); dirty = true; }
    if (any((p) => p.pressed('back'))) { sfx.back(); this.scene.start('garage'); return; }
    if (any((p) => p.pressed('confirm') || p.pressed('start'))) {
      if (ROWS[this.row] === 'go' || any((p) => p.pressed('start'))) { this.go(); return; }
      this.row = ROWS.length - 1; sfx.nav(); dirty = true;
    }
    if (dirty) this.refresh();
  }

  go() {
    sfx.ok();
    saveGame();
    this.starting = true;
    game.cup = game.mode === 'cup' ? newCup(cupById(game.cupId)) : null;
    const id = game.cup ? game.cup.order[0] : game.circuit;
    setTxt(this.loading, 'PREPARANDO PISTA');
    // Construye la superficie de la pista (puede tardar unos ms) antes de cambiar de escena.
    this.time.delayedCall(30, () => { getTrack(this, id); this.scene.start('race'); });
  }
}

