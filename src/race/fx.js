// Efectos visuales de la carrera: obstáculos, tránsito y peatones dibujados, partículas con altura,
// anillos, destellos, sacudida de cámara y efectos propios de cada comodín.
// La escena de carrera solo llama a onEvent(e) por cada evento de la simulación y a render(dt).
import { PXM } from '../config.js';
import { game } from '../state.js';
import { P } from '../gfx/art.js';
import { walkerSprite, WALKER_VARIANTS, splatPX, starPX, featherPX, plusPX, petalPX } from '../gfx/propsprites.js';
// Autos, micro y obstáculos con el arte del mapa (miran hacia -x: se giran media vuelta al dibujar).
import { obstacleSprite, carSprite, busSprite } from '../gfx/mapsprites.js';
import * as LS from '../gfx/lifesprites.js';
import { worldIdOf } from '../world/worlds.js';

const S = 1 / PXM;
const TAU = Math.PI * 2;
const C = {
  gold: 0xffe08a, flame: 0xffb84a, flame2: 0xff6a52, cyan: 0x5ef0ff, white: 0xf7ffd8, pink: 0xff6ec7, pink2: 0xff8fd2,
  vio: 0xc9a2ff, vio1: 0x7d63d9, lime: 0xe1ff00, green: 0x6fe07a, ink: 0x1a1d15, inkP: 0x6b1f4a, smoke: 0x8a9178,
  wood: 0xd9821f, wood2: 0x6b3a12, straw: 0xffe08a, red: 0xc4322b, red2: 0xff6a52, blue: 0x2f5fd6, grey: 0xb8c48d,
  glass: 0x9ff8ff, orange: 0xff8a4e, rain: 0x9fb4c8,
};
const rnd = Math.random;

function tex(scene, key, make) {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make());
  return key;
}

export class RaceFx {
  constructor(scene) {
    this.scene = scene;
    this.sim = scene.sim;
    const sc = scene;
    // Texturas
    for (const k of ['crate', 'barrels', 'cones', 'hay']) {
      tex(sc, 'obs-' + k, () => obstacleSprite(k, false));
      tex(sc, 'obs-' + k + '-b', () => obstacleSprite(k, true));
    }
    // Concepción usa los autos del mapa (miran a -x); los otros mundos, los sprites de vida del mundo (miran a +x).
    this.lifeArt = worldIdOf(this.sim.track.c) !== 'conce';
    if (this.lifeArt) {
      for (let i = 0; i < LS.VARIANTS.cars; i++) tex(sc, 'lcar-' + i, () => LS.carSprite(i));
      for (let i = 0; i < LS.VARIANTS.buses; i++) tex(sc, 'lbus-' + i, () => LS.busSprite(i));
      for (let v = 0; v < LS.VARIANTS.walkers; v++) {
        for (let f = 0; f < 2; f++) tex(sc, `lped-${v}-${f}`, () => LS.walkerSprite(v, f, false));
        tex(sc, `lped-${v}-d`, () => LS.walkerSprite(v, 0, true));
      }
    } else {
      for (let i = 0; i < 6; i++) tex(sc, 'car-' + i, () => carSprite(i, false));
      tex(sc, 'bus', () => busSprite(false));
      for (let v = 0; v < WALKER_VARIANTS; v++) {
        for (let f = 0; f < 2; f++) tex(sc, `ped-${v}-${f}`, () => walkerSprite(v, f, false));
        tex(sc, `ped-${v}-d`, () => walkerSprite(v, 0, true));
      }
    }
    for (let i = 0; i < 4; i++) tex(sc, 'splat-' + i, () => splatPX(i + 1).canvas(1));
    tex(sc, 'fx-star', () => starPX().canvas(1));
    tex(sc, 'fx-star-c', () => starPX(P.cyan2).canvas(1));
    tex(sc, 'fx-feather', () => featherPX().canvas(1));
    tex(sc, 'fx-plus', () => plusPX().canvas(1));
    tex(sc, 'fx-petal', () => petalPX().canvas(1));
    tex(sc, 'fx-ring', () => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 48;
      const x = cv.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(24, 24, 22, 0, Math.PI * 2); x.stroke();
      return cv;
    });
    tex(sc, 'fx-petal-v', () => petalPX(P.vio2).canvas(1));

    // Capas
    this.decalG = sc.add.graphics().setDepth(1.6);
    this.g = sc.add.graphics().setDepth(6.5);
    this.decals = [];
    this.parts = [];
    this.partPool = [];
    this.imgPool = [];
    this.imgParts = [];
    this.rings = [];
    this.ringPool = [];

    const props = this.sim.props;
    this.obsSpr = props.obstacles.map((o) => sc.add.image(o.x, o.y, 'obs-' + o.kind).setDepth(2.2).setScale(S).setRotation(o.a));
    const L = this.lifeArt;
    this.carRot = L ? 0 : Math.PI;
    this.carSpr = props.cars.map((c, i) => {
      const key = L
        ? (c.kind === 'bus' ? 'lbus-' + ((c.lane.busVariant ?? i) % LS.VARIANTS.buses) : 'lcar-' + ((c.variant + i * 7) % LS.VARIANTS.cars))
        : (c.kind === 'bus' ? 'bus' : 'car-' + c.variant);
      return sc.add.image(c.x, c.y, key).setDepth(4.6).setScale(S);
    });
    this.pedKey = props.walkers.map((w, i) => (L ? `lped-${(w.variant + (i % 2) * 8) % LS.VARIANTS.walkers}-` : `ped-${w.variant}-`));
    this.carShadow = props.cars.map((c) => sc.add.rectangle(c.x, c.y, c.len, c.wid, 0x000000, 0.3).setDepth(3));
    this.pedSpr = props.walkers.map((w, i) => sc.add.image(w.x, w.y, this.pedKey[i] + '0').setDepth(4.4).setScale(L ? S * 1.35 : S * 1.5));
    this.scState = new Map();
  }

  // ---------- Utilidades ----------
  viewOf(k) { return this.scene.views.find((v) => v.k === k); }
  shake(k, ms, amt) { const v = k && this.viewOf(k); if (v) v.cam.shake(ms, amt); }
  flash(k, ms, r, g, b) { const v = k && this.viewOf(k); if (v) v.cam.flash(ms, r, g, b, true); }
  near(x, y) { return this.scene.views.some((v) => Math.abs(v.cx - x) < 90 && Math.abs(v.cy - y) < 90); }

  part(x, y, vx, vy, c, life, o = {}) {
    if (this.parts.length > 500) return;
    const p = this.partPool.pop() || {};
    p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.c = c; p.life = life; p.max = life; p.z = o.z || 0; p.vz = o.vz || 0; p.g = o.g ?? 0;
    p.size = o.size || 0.5; p.shape = o.shape || 'sq'; p.drag = o.drag ?? 0.92; p.r = o.r || 0; p.vr = o.vr || 0; p.w = o.w || 0.3;
    this.parts.push(p);
  }
  // Anillo expansivo como imagen (un círculo trazado en Graphics por cada cámara cuesta caro).
  ring(x, y, c, r0, r1, life) {
    if (this.rings.length > 40) return;
    const img = this.ringPool.pop() || this.scene.add.image(0, 0, 'fx-ring').setDepth(6.6);
    img.setVisible(true).setTint(c).setPosition(x, y);
    this.rings.push({ img, r: r0, vr: (r1 - r0) / life, life, max: life });
  }
  burst(x, y, c, n, sp = 8, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, s = sp * (0.3 + rnd() * 0.7);
      this.part(x, y, Math.cos(a) * s + (o.vx || 0), Math.sin(a) * s + (o.vy || 0), Array.isArray(c) ? c[i % c.length] : c, (o.life || 0.5) * (0.6 + rnd() * 0.6), o);
    }
  }
  cone(x, y, ang, spread, c, n, sp, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = ang + (rnd() - 0.5) * spread, s = sp * (0.5 + rnd() * 0.5);
      this.part(x, y, Math.cos(a) * s + (o.vx || 0), Math.sin(a) * s + (o.vy || 0), Array.isArray(c) ? c[i % c.length] : c, (o.life || 0.5) * (0.6 + rnd() * 0.6), o);
    }
  }
  // Partícula con textura (estrellas, plumas, cruces, pétalos, trozos).
  imgPart(key, x, y, vx, vy, life, o = {}) {
    if (this.imgParts.length > 120) return;
    const img = this.imgPool.pop() || this.scene.add.image(0, 0, key);
    img.setTexture(key).setVisible(true).setDepth(o.depth || 7.5).setAlpha(1).setTint(o.tint ?? 0xffffff);
    if (o.tint === undefined) img.clearTint();
    this.imgParts.push({ img, x, y, vx, vy, z: o.z || 0, vz: o.vz || 0, g: o.g ?? 0, life, max: life, rot: o.rot || 0, vr: o.vr || 0,
      sc: o.sc || 1, drag: o.drag ?? 0.95, orbit: o.orbit || null });
  }
  stars(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd() * 0.4;
      this.imgPart(o.key || 'fx-star', x, y, Math.cos(a) * 7, Math.sin(a) * 7, 0.7 + rnd() * 0.3, { vz: 6 + rnd() * 4, g: 18, vr: (rnd() - 0.5) * 10, sc: 0.9 });
    }
  }
  decal(key, x, y, rot, life, sc = 1) {
    const img = this.scene.add.image(x, y, key).setDepth(1.7).setScale(S * sc).setRotation(rot);
    this.decals.push({ img, life, max: life });
    if (this.decals.length > 24) { const d = this.decals.shift(); d.img.destroy(); }
  }
  back(k, d = 0.5) { const fx = Math.cos(k.h), fy = Math.sin(k.h); return { x: k.x - fx * k.P.len * d, y: k.y - fy * k.P.len * d, fx, fy }; }
  front(k, d = 0.5) { const fx = Math.cos(k.h), fy = Math.sin(k.h); return { x: k.x + fx * k.P.len * d, y: k.y + fy * k.P.len * d, fx, fy }; }

  // ---------- Eventos ----------
  onEvent(e) {
    const k = e.k;
    switch (e.type) {
      case 'use': this.onUse(e); break;
      case 'itemHit': this.onItemHit(e); break;
      case 'itemEnd': this.onItemEnd(e); break;
      case 'shield': if (k) { this.ring(k.x, k.y, C.vio, 1.5, 5, 0.35, 0.4); for (let i = 0; i < 10; i++) { const a = rnd() * TAU; this.imgPart('fx-petal-v', k.x, k.y, Math.cos(a) * 9, Math.sin(a) * 9, 0.7, { vz: 5, g: 14, vr: 8 }); } } break;
      case 'smash': this.onSmash(e); break;
      case 'carHit': {
        const sev = Math.min(1, e.impact / 20);
        this.burst(e.x, e.y, [C.white, C.gold, C.flame], 10 + sev * 14, 10 + sev * 8, { life: 0.4, size: 0.45, z: 0.5, vz: 4, g: 20 });
        this.burst(e.x, e.y, [C.glass, C.white], 6 + sev * 8, 7, { life: 0.7, size: 0.35, vz: 5, g: 22 });
        this.burst(e.x, e.y, C.smoke, 6, 3, { life: 0.9, size: 1.1, drag: 0.9 });
        this.ring(e.x, e.y, C.white, 0.6, 3 + sev * 3, 0.25, 0.3);
        if (k) { this.shake(k, 160 + sev * 200, 0.004 + sev * 0.01); if (sev > 0.6) this.flash(k, 90, 255, 255, 255); }
        break;
      }
      case 'pedHit': {
        if (game.blood) {
          this.decal('splat-' + ((rnd() * 4) | 0), e.x, e.y, rnd() * TAU, 9, 1 + rnd() * 0.3);
          this.burst(e.x, e.y, [C.red, C.red2], 18, 9, { life: 0.6, size: 0.5, vz: 4, g: 18, vx: (e.vx || 0) * 0.3, vy: (e.vy || 0) * 0.3 });
        } else {
          this.burst(e.x, e.y, C.grey, 10, 5, { life: 0.6, size: 0.7 });
        }
        this.stars(e.x, e.y, 5);
        this.ring(e.x, e.y, C.white, 0.4, 2.5, 0.25);
        if (k) this.shake(k, 160, 0.006);
        break;
      }
      case 'pedDodge': this.burst(e.x, e.y, C.grey, 6, 3, { life: 0.4, size: 0.5 }); break;
      case 'jump': if (k) { this.ring(k.x, k.y, C.white, 0.8, 4.5, 0.3, 0.3); const b = this.back(k); this.cone(b.x, b.y, k.h + Math.PI, 1.2, [C.grey, C.smoke], 12, 7, { life: 0.5, size: 0.7 }); } break;
      case 'land': if (k) {
        this.ring(k.x, k.y, C.grey, 1, e.hard ? 6 : 3.5, 0.35, 0.4);
        this.burst(k.x, k.y, [C.grey, C.smoke], e.hard ? 18 : 8, e.hard ? 8 : 5, { life: 0.5, size: 0.8 });
        if (e.hard) this.shake(k, 220, 0.009); else this.shake(k, 90, 0.003);
      } break;
      case 'bump': if (k) {
        const sev = Math.min(1, e.impact / 22);
        const x = e.x ?? k.x, y = e.y ?? k.y;
        this.cone(x, y, Math.atan2(e.ny || 0, e.nx || 0), 2.2, [C.white, C.gold, C.flame], 6 + sev * 16, 8 + sev * 10, { life: 0.35, size: 0.4, vz: 3, g: 18 });
        this.cone(x, y, Math.atan2(e.ny || 0, e.nx || 0), 2.6, [C.white, C.gold], 4 + sev * 10, 12 + sev * 12, { life: 0.25, shape: 'line', w: 0.22, drag: 0.88 });
        if (sev > 0.35) { this.burst(x, y, [C.smoke, C.grey], 4 + sev * 6, 3, { life: 0.6, size: 0.9 }); this.ring(x, y, C.white, 0.4, 1.5 + sev * 3, 0.2, 0.3); }
        k.squashT = 0.18 + sev * 0.12;
        if (e.impact > 7) this.shake(k, 110 + e.impact * 7, Math.min(0.014, e.impact * 0.0006));
      } break;
      case 'kartBump': {
        const sev = Math.min(1, e.impact / 18);
        const x = e.x ?? (k.x + e.k2.x) / 2, y = e.y ?? (k.y + e.k2.y) / 2;
        this.burst(x, y, [C.white, C.gold, C.flame], 5 + sev * 14, 6 + sev * 10, { life: 0.3, size: 0.5, vz: 3, g: 18 });
        this.burst(x, y, [C.white, C.gold], 3 + sev * 8, 12 + sev * 10, { life: 0.22, shape: 'line', w: 0.2, drag: 0.88 });
        if (sev > 0.4) this.ring(x, y, C.white, 0.3, 1 + sev * 2.5, 0.18, 0.3);
        k.squashT = e.k2.squashT = 0.15 + sev * 0.12;
        if (e.impact > 5) { this.shake(k, 90 + sev * 120, 0.002 + sev * 0.006); this.shake(e.k2, 90 + sev * 120, 0.002 + sev * 0.006); }
        break;
      }
      case 'scrape': if (k && this.near(e.x, e.y)) {
        const tx = -(e.ny || 0), ty = e.nx || 0;
        const dir = tx * k.vx + ty * k.vy > 0 ? -1 : 1;
        for (let i = 0; i < 3; i++) this.part(e.x, e.y, tx * dir * (6 + rnd() * 8) + (e.nx || 0) * 3, ty * dir * (6 + rnd() * 8) + (e.ny || 0) * 3, rnd() < 0.5 ? C.gold : C.white, 0.22, { shape: 'line', w: 0.15, drag: 0.9 });
      } break;
      case 'boostPad': if (k) this.speedLines(k, 6); break;
      case 'draft': if (k && this.near(k.x, k.y)) { this.speedLines(k, 10); const f = this.front(k, 0.6); this.ring(f.x, f.y, C.cyan, 0.6, 3, 0.25); } break;
      case 'miniturbo': if (k) { const b = this.back(k); this.ring(b.x, b.y, e.lvl > 1 ? C.pink : C.cyan, 0.4, 2.4, 0.22, 0.3); } break;
      case 'wrecked': if (k) { this.burst(k.x, k.y, [C.flame, C.flame2, C.smoke], 22, 9, { life: 0.7, size: 0.8, vz: 5, g: 10 }); this.ring(k.x, k.y, C.flame, 1, 6, 0.4, 0.5); this.shake(k, 300, 0.012); } break;
      case 'box': this.ring(e.x, e.y, C.lime, 0.6, 3.2, 0.25, 0.3); break;
      case 'trick': if (k) { k.trickT = 0.4; this.stars(k.x, k.y, 4, { key: 'fx-star-c' }); this.ring(k.x, k.y, C.cyan, 0.6, 3, 0.25, 0.3); } break;
      case 'boost': if (k && e.trick) { const b = this.back(k); this.ring(b.x, b.y, C.cyan, 0.4, 3, 0.25, 0.35); this.speedLines(k, 8); } break;
      default: break;
    }
  }

  speedLines(k, n) {
    const fx = Math.cos(k.h), fy = Math.sin(k.h);
    for (let i = 0; i < n; i++) {
      const side = (rnd() - 0.5) * 2 * (k.P.wid + 2.5);
      const along = (rnd() - 0.2) * k.P.len * 2;
      this.part(k.x - fy * side + fx * along, k.y + fx * side + fy * along, -fx * 26 + k.vx, -fy * 26 + k.vy, C.white, 0.18, { shape: 'line', w: 0.18, drag: 1 });
    }
  }

  onUse(e) {
    const k = e.k;
    if (!k) return;
    const b = this.back(k), f = this.front(k);
    switch (e.id) {
      case 'sopaipilla': case 'sopaipilla3':
        this.cone(b.x, b.y, k.h + Math.PI, 0.7, [C.flame, C.flame2, C.gold], 18, 14, { life: 0.35, size: 0.7, vx: k.vx * 0.4, vy: k.vy * 0.4 });
        this.ring(b.x, b.y, C.flame, 0.4, 3, 0.25, 0.35);
        this.speedLines(k, 8);
        this.shake(k, 120, 0.003);
        break;
      case 'vientosur':
        this.ring(k.x, k.y, C.cyan, 1, 9, 0.45, 0.5);
        this.ring(k.x, k.y, C.white, 0.5, 6, 0.3, 0.3);
        this.burst(k.x, k.y, [C.cyan, C.white, C.pink2], 30, 16, { life: 0.5, shape: 'line', w: 0.2, drag: 0.94 });
        this.speedLines(k, 14);
        this.flash(k, 160, 94, 240, 255);
        this.shake(k, 220, 0.006);
        break;
      case 'paraguas':
        this.ring(k.x, k.y, C.vio, 0.8, 4.2, 0.35, 0.4);
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; this.imgPart('fx-petal-v', k.x + Math.cos(a) * 2, k.y + Math.sin(a) * 2, Math.cos(a) * 4, Math.sin(a) * 4, 0.6, { vr: 6, vz: 3, g: 6 }); }
        break;
      case 'empanada':
        this.cone(f.x, f.y, k.h, 0.8, [C.gold, C.white, C.flame], 12, 12, { life: 0.3, size: 0.5, vx: k.vx, vy: k.vy });
        this.ring(f.x, f.y, C.gold, 0.3, 2, 0.18, 0.3);
        break;
      case 'gaviota':
        for (let i = 0; i < 6; i++) this.imgPart('fx-feather', k.x, k.y, (rnd() - 0.5) * 10 + k.vx * 0.5, (rnd() - 0.5) * 10 + k.vy * 0.5, 1, { vz: 4, g: 4, vr: (rnd() - 0.5) * 6, drag: 0.9 });
        this.ring(k.x, k.y, C.white, 0.5, 3, 0.25, 0.3);
        break;
      case 'aceite':
        this.cone(b.x, b.y, k.h + Math.PI, 1.2, [C.vio1, C.vio, C.ink], 14, 6, { life: 0.4, size: 0.6, vz: 3, g: 16 });
        break;
      case 'conos':
        this.cone(b.x, b.y, k.h + Math.PI, 1.6, [C.flame, C.grey], 12, 6, { life: 0.4, size: 0.6 });
        break;
      case 'jibia':
        this.cone(f.x, f.y, k.h, 0.5, [C.ink, C.inkP, C.pink], 34, 24, { life: 0.6, size: 0.9, drag: 0.93, vx: k.vx, vy: k.vy });
        this.ring(f.x, f.y, C.pink, 0.4, 3.5, 0.3, 0.4);
        break;
      case 'nube':
        this.cone(f.x, f.y, k.h, 0.6, [C.grey, C.rain, C.white], 22, 18, { life: 0.7, size: 1.4, drag: 0.92, vx: k.vx, vy: k.vy });
        break;
      case 'llave':
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; this.imgPart('fx-plus', k.x + Math.cos(a) * 2.2, k.y + Math.sin(a) * 2.2, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.9, { vz: 8, g: 2, orbit: { k, a, r: 2.2, w: 5 } }); }
        this.ring(k.x, k.y, C.lime, 0.8, 4, 0.4, 0.35);
        this.burst(k.x, k.y, [C.green, C.lime, C.white], 16, 5, { life: 0.6, size: 0.45, vz: 6, g: 4 });
        break;
      case 'iman':
        for (let i = 0; i < 3; i++) this.ring(f.x + Math.cos(k.h) * i * 2.5, f.y + Math.sin(k.h) * i * 2.5, i % 2 ? C.cyan : C.orange, 0.6, 2.6, 0.3 + i * 0.08, 0.3);
        break;
      default: break;
    }
  }

  onItemHit(e) {
    const k = e.k;
    if (!k) return;
    switch (e.id) {
      case 'empanada':
        this.stars(k.x, k.y, 5);
        this.ring(k.x, k.y, C.gold, 0.5, 4, 0.3, 0.45);
        this.burst(k.x, k.y, [C.gold, C.flame, C.wood], 18, 10, { life: 0.5, size: 0.5, vz: 6, g: 20 });
        this.shake(k, 220, 0.008);
        break;
      case 'gaviota':
        for (let i = 0; i < 10; i++) this.imgPart('fx-feather', k.x, k.y, (rnd() - 0.5) * 14, (rnd() - 0.5) * 14, 1.2, { vz: 6, g: 5, vr: (rnd() - 0.5) * 8, drag: 0.9 });
        this.stars(k.x, k.y, 4);
        this.shake(k, 220, 0.008);
        break;
      case 'aceite':
        this.burst(k.x, k.y, [C.vio1, C.vio, C.ink], 16, 8, { life: 0.5, size: 0.6, vz: 4, g: 18 });
        this.ring(k.x, k.y, C.vio, 1, 4, 0.4, 0.3);
        this.shake(k, 160, 0.005);
        break;
      case 'conos':
        for (let i = 0; i < 3; i++) this.imgPart('obs-cones', k.x, k.y, (rnd() - 0.5) * 14, (rnd() - 0.5) * 14, 0.9, { vz: 9, g: 26, vr: (rnd() - 0.5) * 16, sc: 0.9 });
        this.stars(k.x, k.y, 3);
        this.shake(k, 160, 0.006);
        break;
      case 'vientosur':
        this.ring(k.x, k.y, C.cyan, 0.8, 6, 0.35, 0.5);
        this.stars(k.x, k.y, 6, { key: 'fx-star-c' });
        this.shake(k, 280, 0.012);
        this.flash(k, 100, 255, 255, 255);
        break;
      case 'jibia':
        this.burst(k.x, k.y, [C.ink, C.inkP], 22, 7, { life: 0.8, size: 1, vz: 4, g: 12 });
        this.shake(k, 120, 0.004);
        break;
      case 'nube':
        this.burst(k.x, k.y, [C.grey, C.rain], 14, 4, { life: 0.8, size: 1.4, z: 4 });
        break;
      case 'iman':
        if (e.by && e.by.item) this.flyIcon(e.by.item, k, e.by);
        this.ring(k.x, k.y, C.orange, 0.6, 3, 0.3, 0.3);
        break;
      default: break;
    }
  }

  onItemEnd(e) {
    const k = e.k;
    if (!k) return;
    if (e.id === 'paraguas') for (let i = 0; i < 6; i++) { const a = rnd() * TAU; this.imgPart('fx-petal-v', k.x, k.y, Math.cos(a) * 5, Math.sin(a) * 5, 0.6, { vz: 4, g: 10, vr: 6 }); }
    else if (e.id === 'vientosur') this.burst(k.x, k.y, [C.cyan, C.white], 14, 6, { life: 0.5, size: 0.4 });
    else if (e.id === 'nube') this.burst(k.x, k.y, [C.grey, C.white], 10, 3, { life: 0.6, size: 1.2, z: 4 });
    else if (e.id === 'jibia') this.burst(k.x, k.y, C.inkP, 6, 3, { life: 0.4, size: 0.6 });
  }

  // Icono del comodín robado que vuela de la víctima al ladrón.
  flyIcon(id, from, to) {
    const key = 'ico-' + id;
    if (!this.scene.textures.exists(key)) return;
    const img = this.scene.add.image(from.x, from.y, key).setDepth(9).setScale(S * 1.6);
    const o = { t: 0 };
    this.scene.tweens.add({
      targets: o, t: 1, duration: 600, ease: 'Sine.easeInOut',
      onUpdate: () => {
        const x = from.x + (to.x - from.x) * o.t, y = from.y + (to.y - from.y) * o.t;
        img.setPosition(x, y).setScale(S * (1.6 + Math.sin(o.t * Math.PI) * 1.2));
        if (rnd() < 0.5) this.part(x, y, 0, 0, rnd() < 0.5 ? C.orange : C.cyan, 0.3, { size: 0.4 });
      },
      onComplete: () => { img.destroy(); this.ring(to.x, to.y, C.orange, 0.5, 3, 0.25, 0.3); },
    });
  }

  onSmash(e) {
    const { x, y, kind } = e;
    const vx = (e.vx || 0) * 0.5, vy = (e.vy || 0) * 0.5;
    if (kind === 'crate') {
      this.burst(x, y, [C.wood, C.wood2, C.gold], 22, 10, { life: 0.8, size: 0.6, vz: 7, g: 22, vx, vy });
      for (let i = 0; i < 4; i++) this.part(x, y, vx + (rnd() - 0.5) * 12, vy + (rnd() - 0.5) * 12, C.wood, 0.9, { shape: 'line', w: 0.3, vz: 8, g: 24, drag: 0.96 });
      this.ring(x, y, C.gold, 0.5, 3, 0.25, 0.3);
    } else if (kind === 'barrels') {
      for (let i = 0; i < 3; i++) this.imgPart('obs-barrels', x, y, vx * 1.2 + (rnd() - 0.5) * 10, vy * 1.2 + (rnd() - 0.5) * 10, 1.4, { vr: (rnd() - 0.5) * 14, sc: 0.5, drag: 0.97, depth: 4.5 });
      this.burst(x, y, [C.red, C.blue, C.flame], 14, 9, { life: 0.5, size: 0.5, vz: 5, g: 20 });
      this.ring(x, y, C.flame, 0.6, 4, 0.3, 0.4);
    } else if (kind === 'cones') {
      this.imgPart('obs-cones', x, y, vx * 1.3 + (rnd() - 0.5) * 6, vy * 1.3 + (rnd() - 0.5) * 6, 1, { vz: 10, g: 26, vr: (rnd() - 0.5) * 20, depth: 7 });
    } else {
      for (let i = 0; i < 26; i++) this.part(x, y, vx + (rnd() - 0.5) * 12, vy + (rnd() - 0.5) * 12, i % 3 ? C.straw : C.flame, 1.1, { shape: 'line', w: 0.15, vz: 3 + rnd() * 4, g: 6, drag: 0.93 });
      this.burst(x, y, C.straw, 10, 4, { life: 1, size: 0.6, z: 1 });
    }
    if (e.k && e.speed > 8) this.shake(e.k, 110, kind === 'cones' ? 0.002 : 0.005);
  }

  // ---------- Dibujo por cuadro ----------
  render(dt, t) {
    const sim = this.sim;
    const props = sim.props;
    // Sólo se actualiza y dibuja lo que está cerca de alguna cámara (el resto queda oculto).
    const vs = this.scene.views.map((v) => ({ x: v.cx, y: v.cy, r: Math.hypot(v.cam.width, v.cam.height) / 2 / v.zoom + 8 }));
    const seen = (x, y) => { for (const v of vs) if (Math.abs(v.x - x) < v.r && Math.abs(v.y - y) < v.r) return true; return false; };
    props.obstacles.forEach((o, i) => {
      const s = this.obsSpr[i], on = seen(o.x, o.y);
      if (s.visible !== on) s.setVisible(on);
      if (!on) return;
      const key = 'obs-' + o.kind + (o.broken ? '-b' : '');
      if (s.texture.key !== key) s.setTexture(key).setAlpha(o.broken ? 0.75 : 1);
    });
    props.cars.forEach((c, i) => {
      const s = this.carSpr[i], sh = this.carShadow[i], on = c.fade > 0.01 && seen(c.x, c.y);
      if (s.visible !== on) { s.setVisible(on); sh.setVisible(on); }
      if (!on) return;
      s.setPosition(c.x, c.y).setRotation(c.a + this.carRot).setAlpha(c.fade).setTint(c.stunT > 0 && Math.floor(t * 10) % 2 ? 0xffd0c0 : 0xffffff);
      sh.setPosition(c.x + 0.3, c.y + 0.3).setRotation(c.a).setAlpha(0.3 * c.fade);
      if (c.stunT > 0 && rnd() < 0.3) this.part(c.x, c.y, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2, C.smoke, 0.6, { size: 0.9, z: 1 });
    });
    props.walkers.forEach((w, i) => {
      const s = this.pedSpr[i], on = seen(w.x, w.y);
      if (s.visible !== on) s.setVisible(on);
      if (!on) return;
      const down = w.downT > 0;
      const key = this.pedKey[i] + `${down ? 'd' : (w.waitT > 0 || w.dodgeT > 0 ? 0 : Math.floor(w.step * 2.5) % 2)}`;
      s.setPosition(w.x, w.y).setRotation(w.a);
      if (s.texture.key !== key) s.setTexture(key);
      if (down && Math.floor(t * 6) !== Math.floor((t - dt) * 6)) {
        const a = t * 5;
        for (let j = 0; j < 2; j++) this.part(w.x + Math.cos(a + j * Math.PI) * 0.9, w.y + Math.sin(a + j * Math.PI) * 0.9, 0, 0, C.gold, 0.18, { size: 0.35, z: 1.2 });
      }
    });

    // Efectos continuos por corredor
    for (const k of sim.karts) {
      if (k.fallT > 0) continue;
      if (!this.near(k.x, k.y)) continue;
      if (k.spinT > 0 && rnd() < 0.7) {
        const a = t * 9 + rnd() * TAU;
        this.part(k.x + Math.cos(a) * 1.4, k.y + Math.sin(a) * 1.4, 0, 0, C.gold, 0.15, { size: 0.45, z: 2 });
      }
      if (k.shieldT > 0) {
        for (let j = 0; j < 2; j++) { const a = t * 4 + j * Math.PI; this.part(k.x + Math.cos(a) * (k.P.len * 0.6 + 0.6), k.y + Math.sin(a) * (k.P.len * 0.6 + 0.6), 0, 0, j ? C.vio : C.white, 0.12, { size: 0.35, z: 1 }); }
      }
      if (k.superT > 0) {
        const b = this.back(k);
        this.part(b.x, b.y, -b.fx * 6 + k.vx * 0.2, -b.fy * 6 + k.vy * 0.2, [C.cyan, C.pink2, C.lime, C.white][(t * 20 | 0) % 4], 0.35, { shape: 'line', w: 0.25, drag: 0.9 });
        if (rnd() < 0.5) this.speedLines(k, 1);
      } else if (k.boostT > 0 && rnd() < 0.5) this.speedLines(k, 1);
      else if ((k.draftT > 0 && rnd() < 0.5) || (k.draftC > 0.3 && rnd() < k.draftC * 0.4)) this.speedLines(k, 1);
      if (k.inkT > 0 && rnd() < 0.4) { const b = this.back(k, 0.3); this.part(b.x, b.y, -b.fx * 2, -b.fy * 2, rnd() < 0.5 ? C.ink : C.inkP, 0.6, { size: 0.5 }); }
      if (k.magnetT > 0 && rnd() < 0.5) { const f = this.front(k, 0.7); this.part(f.x, f.y, Math.cos(k.h) * 6 + k.vx, Math.sin(k.h) * 6 + k.vy, rnd() < 0.5 ? C.orange : C.cyan, 0.2, { shape: 'line', w: 0.15, drag: 1 }); }
      if (k.item === 'sopaipilla3' && k.uses > 0 && k.rouletteT <= 0) {
        for (let j = 0; j < k.uses; j++) { const a = t * 3 + (j * TAU) / 3; this.part(k.x + Math.cos(a) * (k.P.len * 0.55 + 0.8), k.y + Math.sin(a) * (k.P.len * 0.55 + 0.8), 0, 0, C.gold, 0.05, { size: 0.5, z: 1 }); }
      }
      this.shortcutFx(k, dt);
    }
    for (const p of sim.projectiles) {
      if (p.type === 'empanada' && rnd() < 0.6) this.part(p.x, p.y, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2, rnd() < 0.5 ? C.gold : C.wood, 0.35, { size: 0.35 });
      else if (p.type === 'gaviota' && rnd() < 0.08) this.imgPart('fx-feather', p.x, p.y, (rnd() - 0.5) * 3, (rnd() - 0.5) * 3, 0.9, { vr: 3, drag: 0.9 });
    }
    for (const tr of sim.traps) if (tr.type === 'aceite' && rnd() < 0.03) this.part(tr.x + (rnd() - 0.5) * 3, tr.y + (rnd() - 0.5) * 3, 0, 0, C.white, 0.3, { size: 0.35 });

    this.draw(dt);
    if (window.__turbo && window.__turbo.debugHit) this.debugHit();
  }

  // Depuración: celdas sólidas y círculos de choque alrededor de cada cámara.
  debugHit() {
    const g = this.g;
    const t = this.sim.track;
    for (const v of this.scene.views) {
      const cx = Math.floor(v.cx), cy = Math.floor(v.cy);
      for (let y = cy - 30; y < cy + 30; y++) for (let x = cx - 30; x < cx + 30; x++) {
        const s = t.surf(x + 0.5, y + 0.5);
        if (s === 8) g.lineStyle(0.08, 0xff0000, 0.9).strokeRect(x, y, 1, 1);
        else if (s === 12) g.lineStyle(0.08, 0xff00ff, 0.6).strokeRect(x, y, 1, 1);
      }
    }
    for (const k of this.sim.karts) {
      for (const o of k.circles) g.lineStyle(0.1, 0x00ffff, 1).strokeCircle(k.x + Math.cos(k.h) * o, k.y + Math.sin(k.h) * o, k.cr);
    }
  }

  // Al entrar a un atajo: confeti de pétalos y estela brillante mientras se recorre.
  shortcutFx(k, dt) {
    const t = this.sim.track;
    let st = this.scState.get(k);
    if (!st) { st = { on: 0, cd: 0 }; this.scState.set(k, st); }
    st.cd -= dt;
    if (st.on > 0) {
      st.on -= dt;
      if (rnd() < 0.6) { const b = this.back(k); this.part(b.x, b.y, (rnd() - 0.5) * 3, (rnd() - 0.5) * 3, rnd() < 0.5 ? C.pink : C.lime, 0.4, { size: 0.4 }); }
      return;
    }
    if (st.cd > 0) return;
    const sp = Math.hypot(k.vx, k.vy);
    if (sp < 6) return;
    for (const sc of t.shortcuts) {
      const [x0, y0] = sc.p[0], [x1, y1] = sc.p[Math.min(3, sc.p.length - 1)];
      if (Math.abs(k.x - x0) > 10 || Math.abs(k.y - y0) > 10) continue;
      if (Math.hypot(k.x - x0, k.y - y0) > Math.min(9, sc.width * 0.6)) continue;
      const a = Math.atan2(y1 - y0, x1 - x0);
      if (Math.cos(Math.atan2(k.vy, k.vx) - a) < 0.7) continue;
      st.on = Math.min(6, sc.len / Math.max(10, sp));
      st.cd = st.on + 3;
      for (let i = 0; i < 14; i++) { const aa = rnd() * TAU; this.imgPart(i % 2 ? 'fx-petal' : 'fx-petal-v', k.x, k.y, Math.cos(aa) * 8 + k.vx * 0.5, Math.sin(aa) * 8 + k.vy * 0.5, 1, { vz: 7, g: 10, vr: (rnd() - 0.5) * 10, drag: 0.93 }); }
      this.ring(k.x, k.y, C.pink, 1, 5, 0.35, 0.35);
      this.sim.emit({ type: 'shortcut', k, name: sc.name });
      if (k.human) this.shake(k, 80, 0.002);
      break;
    }
  }

  draw(dt) {
    const g = this.g;
    g.clear();
    const vs = this.scene.views.map((v) => ({ x: v.cx, y: v.cy, r: Math.hypot(v.cam.width, v.cam.height) / 2 / v.zoom + 4 }));
    const seen = (x, y) => { for (const v of vs) if (Math.abs(v.x - x) < v.r && Math.abs(v.y - y) < v.r) return true; return false; };
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const o = this.rings[i];
      o.life -= dt; o.r += o.vr * dt;
      if (o.life <= 0) { o.img.setVisible(false); this.ringPool.push(o.img); this.rings.splice(i, 1); continue; }
      o.img.setScale(o.r / 22).setAlpha(Math.min(1, (o.life / o.max) * 1.6));
    }
    const ps = this.parts;
    let w = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) { this.partPool.push(p); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.drag !== 1) { const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d; }
      if (p.g || p.vz) { p.vz -= p.g * dt; p.z = Math.max(0, p.z + p.vz * dt); if (p.z === 0 && p.vz < 0) { p.vz *= -0.3; p.vx *= 0.6; p.vy *= 0.6; } }
      ps[w++] = p;
      if (!seen(p.x, p.y)) continue;
      const k = p.life / p.max;
      const ox = p.z * 0.25, oy = -p.z * 0.35;
      if (p.shape === 'line') {
        g.lineStyle(p.w, p.c, Math.min(1, k * 2)).lineBetween(p.x + ox, p.y + oy, p.x + ox - p.vx * 0.05, p.y + oy - p.vy * 0.05);
      } else {
        const s = p.size * (0.5 + 0.5 * k);
        g.fillStyle(p.c, 1).fillRect(p.x + ox - s / 2, p.y + oy - s / 2, s, s);
      }
    }
    ps.length = w;

    const ip = this.imgParts;
    w = 0;
    for (let i = 0; i < ip.length; i++) {
      const p = ip[i];
      p.life -= dt;
      if (p.life <= 0) { p.img.setVisible(false); this.imgPool.push(p.img); continue; }
      if (p.orbit) {
        p.orbit.a += p.orbit.w * dt;
        p.x = p.orbit.k.x + Math.cos(p.orbit.a) * p.orbit.r; p.y = p.orbit.k.y + Math.sin(p.orbit.a) * p.orbit.r;
      } else {
        p.x += p.vx * dt; p.y += p.vy * dt;
        const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d;
      }
      p.vz -= p.g * dt; p.z = Math.max(0, p.z + p.vz * dt);
      if (p.z === 0 && p.vz < 0) { p.vz *= -0.35; p.vr *= 0.5; }
      p.rot += p.vr * dt;
      const k = p.life / p.max;
      p.img.setPosition(p.x + p.z * 0.25, p.y - p.z * 0.35).setRotation(p.rot).setScale(S * p.sc * (1 + p.z * 0.04)).setAlpha(Math.min(1, k * 3));
      ip[w++] = p;
    }
    ip.length = w;

    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.life -= dt;
      if (d.life <= 0) { d.img.destroy(); this.decals.splice(i, 1); continue; }
      d.img.setAlpha(Math.min(1, d.life / 2));
    }
  }

  destroy() {
    for (const d of this.decals) d.img.destroy();
    for (const o of this.rings) o.img.destroy();
    for (const img of this.ringPool) img.destroy();
    this.rings = []; this.ringPool = [];
    this.decals = [];
  }
}
