// Punto de entrada: configura Phaser y registra las escenas.
import Phaser from 'phaser';
import { W, H } from './config.js';
import { loadFonts, CSS } from './theme.js';
import * as input from './input.js';
const { pollAll } = input;
import { loadGame, game } from './state.js';
import { setMuted } from './audio.js';
import { BootScene } from './scenes/boot.js';
import { TitleScene } from './scenes/title.js';
import { GarageScene } from './scenes/garage.js';
import { SelectScene } from './scenes/select.js';
import { RaceScene } from './scenes/race.js';
import { HudScene } from './scenes/hud.js';
import { ResultsScene } from './scenes/results.js';
import { SoundScene } from './scenes/sound.js';
import { prewarmStep } from './world/render.js';

async function start() {
  await Promise.all([loadGame(), loadFonts()]);
  setMuted(game.muted);
  const params = new URLSearchParams(location.search);
  const g = new Phaser.Game({
    type: params.has('canvas') ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'game-root',
    width: W,
    height: H,
    backgroundColor: CSS.blush,
    pixelArt: true,
    roundPixels: false,
    antialias: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    fps: { target: 60, smoothStep: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    audio: { noAudio: true },
    banner: false,
    scene: [BootScene, TitleScene, GarageScene, SelectScene, RaceScene, HudScene, ResultsScene, SoundScene],
  });
  g.events.on('prestep', pollAll);
  // Sprites del mapa: se preparan de a poco mientras se navegan los menús.
  g.events.on('poststep', () => prewarmStep(3));
  window.__turbo = { game: g, state: game, input };
}

start();
