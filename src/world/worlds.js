// Registro de mundos (mapas). Cada circuito indica en qué mundo corre con `world` (por defecto Concepción).
// Un mundo es { id, name, w, h, features, roads, life?, ambient?, Renderer?, overview? }:
// - features: entidades del mapa (mismos tipos de colisión que Concepción, ver surface.js).
// - Renderer: clase de horneado de trozos (por defecto ChunkRenderer de Concepción).
// - overview(scale, x0, y0, w, h): mapa a baja resolución para menús y minimapa.
// - life: datos de tránsito y peatones (los mueve la simulación). ambient: vida decorativa (life.js).
// Los mundos se construyen al pedirlos por primera vez y quedan en caché.
import { buildWorld, WORLD } from './map.js';
import { buildValpo } from './valpo.js';
import { buildIsla } from './isla.js';
import { buildTokio } from './tokio.js';
import { ChunkRenderer, drawOverview } from './render.js';

const BUILDERS = {
  conce: { name: 'CONCEPCIÓN', build: buildWorld },
  valpo: { name: 'VALPARAÍSO', build: buildValpo },
  isla: { name: 'ISLA', build: buildIsla },
  tokio: { name: 'TOKIO', build: buildTokio },
};
const cache = {};

export function getWorld(id = 'conce') {
  if (!BUILDERS[id]) id = 'conce';
  if (!cache[id]) {
    const w = BUILDERS[id].build();
    w.id = id;
    w.name = w.name || BUILDERS[id].name;
    w.w = w.w || WORLD.w;
    w.h = w.h || WORLD.h;
    cache[id] = w;
  }
  return cache[id];
}

// WORLDS[id].name sin construir el mundo; .life y .world lo construyen si hace falta.
export const WORLDS = Object.fromEntries(Object.entries(BUILDERS).map(([id, b]) => [id, {
  id,
  name: b.name,
  get world() { return getWorld(id); },
  get life() { return getWorld(id).life || null; },
}]));

export const worldIdOf = (circuit) => (circuit && BUILDERS[circuit.world] ? circuit.world : 'conce');
export const worldFor = (circuit) => getWorld(worldIdOf(circuit));

export function makeRenderer(scene, world, track, depth = 0) {
  const R = world.Renderer || ChunkRenderer;
  return new R(scene, world, track, depth);
}

export function overviewOf(world, scale, x0 = 0, y0 = 0, w = world.w, h = world.h) {
  return world.overview ? world.overview(scale, x0, y0, w, h) : drawOverview(world, scale, x0, y0, w, h);
}
