// Carga: genera todas las texturas pixeladas y el mundo.
import Phaser from 'phaser';
import { registerFont, txt } from '../ui.js';
import { W, H, PXM } from '../config.js';
import { C, buildThemeTextures } from '../theme.js';
import { CHARACTERS } from '../data/characters.js';
import { ITEM_IDS } from '../data/items.js';
import { PARTS } from '../data/vehicles.js';
import { iconPX, boxPX, gliderPX, conePX, oilPX, cloudPX, dronePX, vehiclePX } from '../gfx/art.js';
import { portrait48, badge18 } from '../gfx/portraits.js';
import { getWorld } from '../world/worlds.js';

export function addPX(scene, key, px) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, px.canvas(1));
  return key;
}

// Textura de vehículo según personaje + armado (se cachea por combinación).
export function vehicleTex(scene, charId, build) {
  const key = 'veh-' + charId + '-' + Object.values(build).join('-');
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, vehiclePX(charId, build).canvas(1));
  return key;
}

function ringCanvas(r, color, thick = 1) {
  const s = r * 2 + 2;
  const cv = document.createElement('canvas'); cv.width = s; cv.height = s;
  const ctx = cv.getContext('2d'); ctx.fillStyle = color;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const d = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2);
    if (d <= r && d > r - thick) ctx.fillRect(x, y, 1, 1);
  }
  return cv;
}

function shadowCanvas() {
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 8;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#000';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) if (((x + 0.5 - 8) / 8) ** 2 + ((y + 0.5 - 4) / 4) ** 2 <= 1) ctx.fillRect(x, y, 1, 1);
  return cv;
}

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  create() {
    registerFont(this);
    this.cameras.main.setBackgroundColor(C.blush);
    txt(this, W / 2, H / 2, 'CARGANDO', C.berry, 2, 0.5, 0.5);
    // Deja dibujar un cuadro antes del trabajo pesado.
    this.time.delayedCall(30, () => this.build());
  }

  build() {
    const t0 = performance.now();
    buildThemeTextures(this);
    for (const c of CHARACTERS) addPX(this, 'por-' + c.id, portrait48(c.id));
    for (const c of CHARACTERS) addPX(this, 'badge-' + c.id, badge18(c.id, c.color));
    for (const id of ITEM_IDS) addPX(this, 'ico-' + id, iconPX(id));
    for (let f = 0; f < 2; f++) addPX(this, 'box' + f, boxPX(f));
    for (const col of PARTS.color) addPX(this, 'glider-' + col, gliderPX(col));
    addPX(this, 'cone', conePX());
    addPX(this, 'oil', oilPX());
    addPX(this, 'cloud', cloudPX());
    addPX(this, 'drone', dronePX());
    this.textures.addCanvas('ring', ringCanvas(14, '#c9a2ff', 2));
    this.textures.addCanvas('shadow', shadowCanvas());
    const dot = document.createElement('canvas'); dot.width = dot.height = 1;
    const dctx = dot.getContext('2d'); dctx.fillStyle = '#fff'; dctx.fillRect(0, 0, 1, 1);
    this.textures.addCanvas('dot', dot);
    this.registry.set('world', getWorld('conce'));
    this.registry.set('tracks', {});
    window.__turbo.bootMs = performance.now() - t0;
    void PXM;
    this.scene.start(new URLSearchParams(location.search).has('quick') ? 'select' : 'title');
  }
}
