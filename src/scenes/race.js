// Escena de carrera: mundo pixelado, cámaras giratorias (1 o 2 jugadores), sprites y efectos.
import Phaser from 'phaser';
import { W, H, PXM, FIXED_DT, DIFFICULTIES } from '../config.js';
import { game } from '../state.js';
import { inputs } from '../input.js';
import { CHARACTERS, CORE_CAST } from '../data/characters.js';
import { defaultBuild } from '../data/vehicles.js';
import { circuitById } from '../data/circuits.js';
import { Track } from '../world/track.js';
import { prewarmStep } from '../world/render.js';
import { worldFor, makeRenderer } from '../world/worlds.js';
import { Ambient } from '../world/life.js';
import { RaceSim, NO_INPUT } from '../race/sim.js';
import { RaceFx } from '../race/fx.js';
import { vehicleTex } from './boot.js';
import { sfx, Engine, playMusic, stopMusic, unlockAudio, songForCircuit } from '../audio.js';
import { CIRCUITS } from '../data/circuits.js';
import { SURF } from '../world/surface.js';
import { angDiff, clamp, lerp, cssToNum } from '../util.js';

const S = 1 / PXM; // escala de sprites: textura a 6 px/m
const PCOL = { spark1: 0x5ef0ff, spark2: 0xff6ec7, flame: 0xffb84a, flame2: 0xff6a52, smoke: 0x8a9178, dirt: 0x8a6a3a, water: 0x6f9cff, white: 0xf7ffd8, ink: 0x1a1d15, lime: 0xe1ff00, rain: 0x9fb4c8 };

export function getTrack(scene, id) {
  const tracks = scene.registry.get('tracks');
  if (!tracks[id]) tracks[id] = new Track(circuitById(id), worldFor(circuitById(id)));
  return tracks[id];
}

export class RaceScene extends Phaser.Scene {
  constructor() { super('race'); }

  create() {
    unlockAudio();
    const circuitId = game.cup ? game.cup.order[game.cup.index] : game.circuit;
    this.circuit = circuitById(circuitId);
    const world = worldFor(this.circuit);
    this.world = world;
    this.track = getTrack(this, circuitId);
    const nH = game.players;

    // 8 corredores: humanos al fondo de la grilla, el resto IA.
    const human = game.sel.slice(0, nH).map((s, i) => ({ charId: s.charId, build: s.build, human: true, playerIndex: i }));
    const used = new Set(human.map((h) => h.charId));
    // Rivales: Andrés, Konstanza y Poker siempre corren; el resto se sortea del elenco.
    // En una copa el grupo se fija en la primera carrera para que la tabla tenga sentido.
    let ids = game.cup && game.cup.rivals ? game.cup.rivals.filter((id) => !used.has(id)) : null;
    if (!ids) {
      const pool = CHARACTERS.map((c) => c.id).filter((id) => !used.has(id));
      const core = pool.filter((id) => CORE_CAST.includes(id));
      const rest = pool.filter((id) => !CORE_CAST.includes(id));
      if (!game.test) for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      ids = [...core, ...rest].slice(0, 8 - nH);
      if (game.cup) game.cup.rivals = ids;
    }
    let ai = ids.map((id) => ({ charId: id, build: defaultBuild(id), human: false }));
    if (game.cup && game.cup.index > 0) {
      const pts = game.cup.points;
      ai.sort((a, b) => (pts[b.charId] || 0) - (pts[a.charId] || 0));
    }
    ai = ai.slice(0, 8 - nH);
    const racers = [...ai, ...human];
    const seed = game.test && game.test.seed ? game.test.seed : (Date.now() & 0xffff) + 1;
    this.sim = new RaceSim({ track: this.track, racers, laps: game.laps, difficulty: DIFFICULTIES[game.difficulty], wear: game.wear, seed });
    this.humans = this.sim.karts.filter((k) => k.human).sort((a, b) => a.pIdx - b.pIdx);

    this.chunks = makeRenderer(this, world, this.track, 0);
    this.ambient = world.ambient ? new Ambient(this, world) : null;
    this.acc = 0;
    this.paused = false;
    this.ending = false;
    this.fx = [];
    this.fxG = this.add.graphics().setDepth(6);
    this.time0 = performance.now();
    this.frameMs = [];

    // Cámaras
    const cams = [];
    const main = this.cameras.main;
    main.setBackgroundColor(0x0b0f03);
    if (nH === 1) { main.setViewport(0, 0, W, H); cams.push(main); }
    else {
      main.setViewport(0, 0, W / 2 - 1, H);
      cams.push(main, this.cameras.add(W / 2 + 1, 0, W / 2 - 1, H).setBackgroundColor(0x0b0f03));
    }
    this.views = cams.map((cam, i) => {
      const k = this.humans[i];
      return { cam, k, ang: k.h, zoom: 5, cx: k.x, cy: k.y };
    });

    // Sprites de corredores
    this.kartSpr = this.sim.karts.map((k) => {
      const shadow = this.add.image(k.x, k.y, 'shadow').setDepth(3).setAlpha(0.4);
      const body = this.add.image(k.x, k.y, vehicleTex(this, k.char.id, k.build)).setDepth(5).setScale(S);
      const glider = this.add.image(k.x, k.y, 'glider-' + k.build.color).setDepth(7).setScale(S).setVisible(false);
      const ring = this.add.image(k.x, k.y, 'ring').setDepth(6).setScale(S * 1.2).setVisible(false);
      const cloud = this.add.image(k.x, k.y, 'cloud').setDepth(8).setScale(S * 1.6).setVisible(false);
      return { shadow, body, glider, ring, cloud };
    });
    // Marcadores de jugador (1/2) sobre su vehículo, girados para cada cámara.
    this.tags = [];
    this.humans.forEach((k, i) => {
      this.views.forEach((v, j) => {
        const t = this.add.image(0, 0, 'dot').setDepth(9).setScale(1.1, 1.1).setTint(i === 0 ? 0xe1ff00 : 0xff6ec7);
        this.views.forEach((v2, j2) => { if (j2 !== j) v2.cam.ignore(t); });
        this.tags.push({ k, v, t });
      });
    });

    // Insignias con la cara de cada rival sobre su vehículo, para saber quién es quién.
    this.badges = [];
    this.views.forEach((v, j) => {
      this.sim.karts.forEach((k) => {
        if (k === v.k) return;
        const b = this.add.image(0, 0, 'badge-' + k.char.id).setDepth(9).setScale(S);
        this.views.forEach((v2, j2) => { if (j2 !== j) v2.cam.ignore(b); });
        this.badges.push({ k, v, b });
      });
    });

    // Cajas, proyectiles y trampas
    this.boxSpr = this.sim.boxes.map((b) => this.add.image(b.x, b.y, 'box0').setDepth(2).setScale(S * 1.25));
    this.objSpr = new Map();
    this.rfx = new RaceFx(this);

    // Motor por jugador
    this.engines = this.humans.map((k, i) => new Engine(nH === 1 ? 0 : i === 0 ? -0.6 : 0.6, k.build.body, k.build.engine));
    this.pans = nH === 1 ? [0] : [-0.6, 0.6];

    // Carga: el mapa alrededor de la salida se hornea en pasos de ~12 ms por cuadro (sin congelar la
    // pantalla); la carrera y la cuenta regresiva parten cuando está listo, con un fundido.
    // (No usar alpha/fade de cámara: deja más cuadros lentos el resto de la carrera.)
    this.loading = true;
    for (const v of this.views) v.cam.setVisible(false);

    this.scene.launch('hud', { race: this });
    this.scene.bringToTop('hud');
    stopMusic(0.8); // la canción del circuito parte con la largada
    this.song = songForCircuit(this.circuit.id, CIRCUITS.findIndex((c) => c.id === this.circuit.id), this.circuit.world);
    this.events.once('shutdown', () => this.cleanup());
    window.__turbo.race = this;
  }

  cleanup() {
    for (const e of this.engines) e.stop();
    this.chunks.destroy();
    this.rfx.destroy();
    if (this.ambient) this.ambient.destroy();
    stopMusic();
    if (window.__turbo.race === this) window.__turbo.race = null;
  }

  controlsFor(i, first) {
    const inp = inputs[i];
    if (game.test && game.test.autopilot) return null;
    return {
      steer: inp.steer,
      throttle: inp.throttle,
      drift: inp.held('drift'),
      driftPressed: first && inp.pressed('drift'),
      item: first && inp.pressed('item'),
    };
  }

  update(time, deltaMs) {
    const t0 = performance.now();
    if (this.loading) {
      if (!prewarmStep(10)) return;
      this.render(0); // render() hornea el mapa (8 ms por cuadro mientras falte algo visible)
      if (!this.chunks.urgent && !this.chunks.job) {
        this.loading = false;
        for (const v of this.views) v.cam.setVisible(true); // el fundido lo hace el HUD
      }
      return;
    }
    const dt = Math.min(deltaMs / 1000, 0.1);
    if (!this.paused) {
      const speed = game.test && game.test.speed ? game.test.speed : 1;
      this.acc += dt * speed;
      let steps = 0;
      const maxSteps = 10 * speed;
      while (this.acc >= FIXED_DT && steps < maxSteps) {
        const ctrls = this.humans.map((k, i) => {
          const c = this.controlsFor(i, steps === 0);
          if (c) return c;
          return k.finished ? NO_INPUT : this.sim.aiControl(k, FIXED_DT, k.prog);
        });
        const arr = [];
        this.humans.forEach((k, i) => { arr[k.pIdx] = ctrls[i]; });
        this.sim.step(FIXED_DT, arr);
        this.acc -= FIXED_DT;
        steps++;
        if (this.sim.phase === 'done') break;
      }
      if (steps >= maxSteps) this.acc = 0;
      this.handleEvents();
      if (this.sim.phase === 'done' && !this.ending) this.finish();
    }
    this.render(dt);
    this.frameMs.push(performance.now() - t0);
    if (this.frameMs.length > 600) this.frameMs.shift();
  }

  finish() {
    this.ending = true;
    stopMusic(1.6);
    this.time.delayedCall(game.test ? 300 : 2200, () => {
      this.scene.stop('hud');
      this.scene.start('results', { order: this.sim.finishOrder.map((k) => ({
        charId: k.char.id, name: k.char.name, human: k.human, pIdx: k.pIdx, time: k.finishTime, best: k.bestLap, estimated: !!k.estimated,
      })), circuit: this.circuit.id });
    });
  }

  panFor(k) {
    if (!k) return 0;
    if (k.human) return this.pans[k.pIdx] || 0;
    return null;
  }

  near(k, x, y) {
    if (k && k.human) return true;
    const px = k ? k.x : x, py = k ? k.y : y;
    return this.humans.some((h) => Math.hypot(h.x - px, h.y - py) < 70);
  }

  handleEvents() {
    const hud = this.scene.get('hud');
    for (const e of this.sim.events) {
      const k = e.k;
      const pan = this.panFor(k) ?? 0;
      const audible = this.near(k, e.x, e.y);
      switch (e.type) {
        case 'count': sfx.count(); break;
        case 'go': sfx.go(); playMusic(this.song); break;
        case 'boost': case 'boostPad': if (audible) sfx.boost(pan); if (k) this.burst(k, PCOL.flame, 10, -1); break;
        case 'miniturbo': if (audible) sfx.miniturbo(pan, e.lvl); this.burst(k, e.lvl > 2 ? 0xc9a2ff : e.lvl > 1 ? PCOL.spark2 : PCOL.spark1, 12 + e.lvl * 4, -1); break;
        case 'box': if (audible) sfx.box(pan); this.burstAt(e.x, e.y, PCOL.spark2, 10); break;
        case 'itemReady': if (k.human) sfx.itemReady(pan); break;
        case 'bump': if (audible) sfx.bump(pan, e.impact); this.burst(k, PCOL.white, 6, 1); break;
        case 'kartBump': if (this.near(k) || this.near(e.k2)) sfx.kartBump(pan, e.impact); break;
        case 'hit': this.itemHit(k, e.by && e.by.superT > 0 ? 'vientosur' : 'empanada', pan, audible); break;
        case 'gullHit': this.itemHit(k, 'gaviota', pan, audible); break;
        case 'oil': this.itemHit(k, 'aceite', pan, audible); break;
        case 'cone': this.itemHit(k, 'conos', pan, audible); break;
        case 'itemHit': this.itemHit(k, e.id, pan, audible); break;
        case 'itemEnd': if (audible) sfx.item(e.id, 'end', pan); break;
        case 'splash': case 'offtrack': if (audible) sfx.splash(pan); this.burst(k, PCOL.water, 18, 0); break;
        case 'splashSmall': this.burstAt(e.x, e.y, PCOL.water, 8); break;
        case 'jump': if (audible) sfx.jump(pan, e.mega); break;
        case 'glide': if (audible) sfx.glide(pan); break;
        case 'land': if (audible) sfx.land(pan, e.hard); this.burst(k, PCOL.smoke, 6, 0); break;
        case 'use': this.onUse(e, pan, audible); break;
        case 'shield': this.itemHit(k, 'paraguas', pan, audible); break;
        case 'respawn': if (k && k.human) sfx.respawn(pan); break;
        case 'repair': if (audible) sfx.repair(pan); this.burst(k, PCOL.lime, 14, 0); break;
        case 'inked': if (k.human) this.itemHit(k, 'jibia', pan, true); break;
        case 'clouded': if (k.human) this.itemHit(k, 'nube', pan, true); break;
        case 'stolen': if (k.human) this.itemHit(k, 'iman', pan, true); else if (e.by && e.by.human) sfx.itemReady(this.panFor(e.by)); break;
        case 'coneHit': this.burstAt(e.x, e.y, PCOL.flame, 6); break;
        case 'ricochet': if (this.near(null, e.x, e.y)) sfx.item('empanada', 'bounce', 0); this.burstAt(e.x, e.y, PCOL.flame, 6); break;
        case 'smash': if (this.near(null, e.x, e.y)) sfx.smash(0, e.kind); break;
        case 'carHit': if (audible) sfx.carHit(pan, e.impact, e.kind); break;
        case 'honk': if (this.near(null, e.x, e.y)) sfx.honk(0); break;
        case 'pedHit': if (audible) sfx.pedHit(pan); break;
        case 'pedDodge': if (this.near(null, e.x, e.y)) sfx.pedDodge(0); break;
        case 'shortcut': if (k && k.human) sfx.shortcut(pan); break;
        case 'draft': if (k && k.human) sfx.draft(pan); break;
        case 'gullLeader': if (e.target && e.target.human) sfx.gullAlert(this.panFor(e.target) ?? 0, true); else if (k && k.human) sfx.gullAlert(pan, false); break;
        case 'wrecked': if (audible) sfx.wrecked(pan); this.burst(k, PCOL.smoke, 20, 0); break;
        case 'lap': if (k.human) (e.final ? sfx.finalLap : sfx.lap)(pan); break;
        case 'finish': if (k.human) sfx.finish(); break;
        case 'spin': case 'spun': if (audible) sfx.hit(pan); break;
        default: break;
      }
      this.rfx.onEvent(e);
      if (hud && hud.onEvent) hud.onEvent(e);
    }
    this.sim.events.length = 0;
  }

  onUse(e, pan, audible) {
    if (!audible) return;
    sfx.item(e.id, 'use', pan, e.k ? e.k.uses + 1 : 1);
  }

  // Sonido de impacto de un comodín (una vez por corredor aunque lleguen dos eventos juntos).
  itemHit(k, id, pan, audible) {
    if (!audible || !k) return;
    const now = this.time.now;
    if (k.sfxHitAt && now - k.sfxHitAt < 150) return;
    k.sfxHitAt = now;
    sfx.item(id, 'hit', pan);
  }


  // ---------- Partículas simples (rectángulos de 1 px de mundo/3) ----------
  burst(k, color, n, dir) {
    if (!k) return;
    const fx = Math.cos(k.h), fy = Math.sin(k.h);
    const bx = k.x - fx * k.P.len * 0.5 * (dir < 0 ? 1 : dir > 0 ? -1 : 0);
    const by = k.y - fy * k.P.len * 0.5 * (dir < 0 ? 1 : dir > 0 ? -1 : 0);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 8;
      this.addFx(bx, by, Math.cos(a) * s + k.vx * 0.5, Math.sin(a) * s + k.vy * 0.5, color, 0.3 + Math.random() * 0.4);
    }
  }

  burstAt(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 7;
      this.addFx(x, y, Math.cos(a) * s, Math.sin(a) * s, color, 0.3 + Math.random() * 0.4);
    }
  }

  addFx(x, y, vx, vy, c, life, size = 0.5) {
    if (this.fx.length > 500) return;
    this.fx.push({ x, y, vx, vy, c, life, max: life, size });
  }

  trailFx(k, dt) {
    const fx = Math.cos(k.h), fy = Math.sin(k.h);
    const rx = -fy, ry = fx;
    const bx = k.x - fx * k.P.len * 0.5, by = k.y - fy * k.P.len * 0.5;
    const speed = Math.hypot(k.vx, k.vy);
    const r = Math.random;
    if (k.boostT > 0 || k.superT > 0) {
      for (let i = 0; i < 2; i++) this.addFx(bx + (r() - 0.5) * k.P.wid * 0.6, by + (r() - 0.5) * k.P.wid * 0.6, -fx * 12 + (r() - 0.5) * 3, -fy * 12 + (r() - 0.5) * 3,
        k.superT > 0 ? (r() < 0.5 ? PCOL.spark1 : PCOL.white) : (r() < 0.5 ? PCOL.flame : PCOL.flame2), 0.18 + r() * 0.12, 0.6);
    }
    if (k.drift.on && !k.air) {
      const lvl = k.drift.charge > 3.6 ? 3 : k.drift.charge > 2.2 ? 2 : k.drift.charge > 1.0 ? 1 : 0;
      const col = lvl === 3 ? (r() < 0.5 ? 0xc9a2ff : 0xffffff) : lvl === 2 ? PCOL.spark2 : lvl === 1 ? PCOL.spark1 : PCOL.smoke;
      for (const side of [-1, 1]) {
        if (r() < 0.6) this.addFx(bx + rx * side * k.P.wid * 0.5, by + ry * side * k.P.wid * 0.5, (r() - 0.5) * 6 - fx * 3, (r() - 0.5) * 6 - fy * 3, col, 0.2 + r() * 0.15, lvl ? 0.45 : 0.6);
      }
    }
    if (!k.air && speed > 8 && k.offT > 0 && r() < 0.5) this.addFx(bx, by, -fx * 3 + (r() - 0.5) * 4, -fy * 3 + (r() - 0.5) * 4, PCOL.dirt, 0.4, 0.7);
    if (game.wear && k.hp < 35 && r() < 0.15 + (35 - k.hp) / 100) this.addFx(k.x + fx * k.P.len * 0.3, k.y + fy * k.P.len * 0.3, (r() - 0.5) * 2, (r() - 0.5) * 2, PCOL.smoke, 0.8, 0.9);
    if (k.cloudT > 0 && r() < 0.8) this.addFx(k.x + (r() - 0.5) * 4, k.y + (r() - 0.5) * 4, 0, 0, PCOL.rain, 0.15, 0.35);
    void dt;
  }

  // ---------- Dibujo ----------
  render(dt) {
    const sim = this.sim;
    const t = this.time.now / 1000;

    // Cámaras: el vehículo apunta hacia arriba; zoom según velocidad.
    for (const v of this.views) {
      const k = v.k;
      const speed = Math.hypot(k.vx, k.vy);
      const sp01 = clamp(speed / 45, 0, 1);
      // Zoom según velocidad, más un leve "golpe" de zoom con turbo. Los chunks se cargan según el zoom base
      // (el golpe es chico y cabe en el margen), así el turbo no obliga a hornear chunks nuevos.
      const baseZoom = lerp(5.2, 4.1, sp01);
      v.zoomBase = lerp(v.zoomBase || v.zoom, baseZoom, Math.min(1, dt * 2));
      v.zoom = lerp(v.zoom, baseZoom * (k.superT > 0 ? 0.92 : k.boostT > 0 ? 0.96 : 1), Math.min(1, dt * 2));
      let target = k.h;
      if (k.fallT > 0) target = v.ang;
      if (k.spinT > 0) target = v.ang;
      v.ang += angDiff(v.ang, target) * Math.min(1, dt * (k.drift.on ? 4.5 : 7));
      const cam = v.cam;
      const look = (cam.height / v.zoom) * 0.24;
      v.cx = k.x + Math.cos(v.ang) * look;
      v.cy = k.y + Math.sin(v.ang) * look;
      cam.setZoom(v.zoom);
      cam.setRotation(-Math.PI / 2 - v.ang);
      cam.centerOn(v.cx, v.cy);
    }
    this.chunks.stream(this.views.map((v) => ({ x: v.cx, y: v.cy, r: Math.hypot(v.cam.width, v.cam.height) / 2 / v.zoomBase + 8 })), 3);
    if (this.ambient) this.ambient.update(this.time.now, dt, this.views);

    // Corredores
    sim.karts.forEach((k, i) => {
      const s = this.kartSpr[i];
      let rot = k.h;
      if (k.drift.on) rot += k.drift.dir * 0.28;
      if (k.trickT > 0) { k.trickT -= dt; rot += (1 - k.trickT / 0.4) * Math.PI * 2; }
      let scale = S * (1 + k.z * 0.035);
      if (k.squashT > 0) { k.squashT -= dt; scale *= 1 + Math.sin(k.squashT * 40) * 0.08 * Math.min(1, k.squashT * 6); }
      let alpha = 1;
      if (k.fallT > 0) { scale *= clamp(k.fallT, 0.2, 1); alpha = clamp(k.fallT * 1.5, 0, 1); }
      if (k.invulnT > 0 && k.spinT <= 0 && Math.floor(t * 16) % 2 === 0) alpha *= 0.45;
      if (k.ghostT > 0) alpha *= 0.55;
      s.body.setPosition(k.x, k.y).setRotation(rot).setScale(scale).setAlpha(alpha);
      if (k.hitFlash > 0) s.body.setTint(Math.floor(t * 30) % 2 ? 0xffb0a0 : 0xffffff); else if (k.superT > 0) s.body.setTint(Math.floor(t * 12) % 2 ? 0x9ff8ff : 0xffffff); else s.body.clearTint();
      s.shadow.setPosition(k.x + k.z * 0.25, k.y + k.z * 0.25).setRotation(k.h)
        .setScale((k.P.len * PXM / 16) * S * (1 + 0.15) / (1 + k.z * 0.05), (k.P.wid * PXM / 8) * S * 1.3 / (1 + k.z * 0.05))
        .setAlpha(k.fallT > 0 ? 0 : 0.35);
      s.body.setDepth(5 + (k.z > 0.3 ? 2 : 0));
      s.glider.setVisible(k.glide).setPosition(k.x, k.y).setRotation(k.h).setScale(S * 1.6);
      s.ring.setVisible(k.shieldT > 0 || k.superT > 0).setPosition(k.x, k.y).setScale(S * (k.P.len / 4.5 + 0.6))
        .setAlpha(0.6 + Math.sin(t * 10) * 0.3).setTint(k.superT > 0 ? 0x5ef0ff : 0xc9a2ff);
      const cam0 = this.views[0];
      s.cloud.setVisible(k.cloudT > 0).setPosition(k.x, k.y).setRotation(-cam0.cam.rotation);
      this.trailFx(k, dt);
    });
    for (const tg of this.tags) {
      const k = tg.k;
      const v = tg.v;
      const d = k.P.len * 0.5 + 1.6;
      tg.t.setPosition(k.x + Math.cos(v.ang) * d, k.y + Math.sin(v.ang) * d).setVisible(game.players > 1 && k.fallT <= 0);
    }

    for (const bg of this.badges) {
      const { k, v, b } = bg;
      const d = k.P.len * 0.5 + 2.2;
      b.setPosition(k.x + Math.cos(v.ang) * d, k.y + Math.sin(v.ang) * d).setRotation(-v.cam.rotation).setVisible(k.fallT <= 0);
    }

    // Cajas
    const frame = Math.floor(t * 4) % 2;
    sim.boxes.forEach((b, i) => {
      const spr = this.boxSpr[i];
      spr.setVisible(b.t <= 0);
      if (b.t <= 0) spr.setTexture('box' + frame).setScale(S * (1.2 + Math.sin(t * 5 + i) * 0.08));
    });

    // Proyectiles y trampas
    const seen = new Set();
    const use = (o, tex, depth, sc, rot) => {
      seen.add(o);
      let spr = this.objSpr.get(o);
      if (!spr) { spr = this.add.image(o.x, o.y, tex).setDepth(depth); this.objSpr.set(o, spr); }
      spr.setPosition(o.x, o.y).setScale(sc).setRotation(rot);
      return spr;
    };
    for (const p of sim.projectiles) {
      if (p.type === 'empanada') use(p, 'ico-empanada', 6, S * 1.1, t * 8);
      else use(p, 'ico-gaviota', 8, S * 1.3, Math.atan2(p.vy, p.vx) + Math.PI / 2);
    }
    for (const tr of sim.traps) {
      if (tr.type === 'aceite') use(tr, 'oil', 1.5, S * 1.3, 0);
      else use(tr, 'cone', 2, S * 1.5, 0);
    }
    for (const [o, spr] of this.objSpr) if (!seen.has(o)) { spr.destroy(); this.objSpr.delete(o); }

    // Partículas
    const g = this.fxG;
    g.clear();
    const fx = this.fx;
    let w = 0;
    for (let i = 0; i < fx.length; i++) {
      const p = fx[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.92; p.vy *= 0.92;
      const s = p.size * (0.5 + 0.5 * p.life / p.max);
      g.fillStyle(p.c, 1).fillRect(p.x - s / 2, p.y - s / 2, s, s);
      fx[w++] = p;
    }
    fx.length = w;
    this.rfx.render(dt, t);

    // Motores
    this.humans.forEach((k, i) => {
      const c = inputs[i];
      const sp = SURF[this.track.surf(k.x, k.y)];
      this.engines[i].update(k, Math.max(0, c.throttle), !this.paused && k.fallT <= 0 && !this.loading, !!(sp && sp.off), dt);
    });
  }

  setPaused(p) {
    this.paused = p;
    if (p) for (const e of this.engines) e.set(0, 0, false);
  }
}

export { cssToNum };
