// Estado de la sesión de juego y persistencia (localStorage o puente del arcade si existe).
import { CHARACTERS } from './data/characters.js';
import { defaultBuild, BODIES, PARTS } from './data/vehicles.js';
import { CIRCUITS } from './data/circuits.js';

const KEY = 'turbo-conce-v1';

function store() {
  if (window.platanusArcadeStorage) return window.platanusArcadeStorage;
  return {
    async get(k) {
      try { const r = localStorage.getItem(k); return r === null ? { found: false, value: null } : { found: true, value: JSON.parse(r) }; } catch { return { found: false, value: null }; }
    },
    async set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
  };
}

export const game = {
  players: 1,
  sel: [
    { charId: 'andres', build: defaultBuild('andres') },
    { charId: 'konstanza', build: defaultBuild('konstanza') },
  ],
  circuit: 'centro',
  mode: 'race', // 'race' | 'cup'
  cupId: 'conce',
  difficulty: 1, // 0 baja, 1 media, 2 alta
  wear: true,
  blood: false, // salpicadura caricaturesca al atropellar (apagada por defecto)
  laps: 2,
  cup: null, // { id, name, order, index, points: {charId: pts}, results: [[{charId, pts}]] }
  records: {}, // circuitId -> { lap, race, lapBy, raceBy }
  muted: false,
  test: null, // usado por las pruebas automáticas
};

function validBuild(b, charId) {
  const d = defaultBuild(charId);
  if (!b || typeof b !== 'object') return d;
  const ok = (cat, id) => PARTS[cat].some((p) => p.id === id);
  return {
    body: BODIES.some((x) => x.id === b.body) ? b.body : d.body,
    engine: ok('engine', b.engine) ? b.engine : d.engine,
    wheels: ok('wheels', b.wheels) ? b.wheels : d.wheels,
    spoiler: ok('spoiler', b.spoiler) ? b.spoiler : d.spoiler,
    glider: ok('glider', b.glider) ? b.glider : d.glider,
    color: PARTS.color.includes(b.color) ? b.color : d.color,
    decal: PARTS.decal.some((x) => x.id === b.decal) ? b.decal : d.decal,
  };
}

export async function loadGame() {
  try {
    const r = await store().get(KEY);
    if (!r.found || !r.value || typeof r.value !== 'object') return;
    const v = r.value;
    if (Array.isArray(v.sel)) {
      v.sel.slice(0, 2).forEach((s, i) => {
        if (s && CHARACTERS.some((c) => c.id === s.charId)) game.sel[i] = { charId: s.charId, build: validBuild(s.build, s.charId) };
      });
    }
    if (CIRCUITS.some((c) => c.id === v.circuit)) game.circuit = v.circuit;
    if (v.mode === 'race' || v.mode === 'cup') game.mode = v.mode;
    if (typeof v.cupId === 'string') game.cupId = v.cupId;
    if ([0, 1, 2].includes(v.difficulty)) game.difficulty = v.difficulty;
    if (typeof v.wear === 'boolean') game.wear = v.wear;
    if (typeof v.blood === 'boolean') game.blood = v.blood;
    if (Number.isInteger(v.laps) && v.laps >= 1 && v.laps <= 5) game.laps = v.laps;
    if (typeof v.muted === 'boolean') game.muted = v.muted;
    if (v.records && typeof v.records === 'object') {
      for (const c of CIRCUITS) {
        const rec = v.records[c.id];
        if (rec && typeof rec === 'object') game.records[c.id] = {
          lap: Number.isFinite(rec.lap) ? rec.lap : Infinity, race: Number.isFinite(rec.race) ? rec.race : Infinity,
          lapBy: String(rec.lapBy || ''), raceBy: String(rec.raceBy || ''),
        };
      }
    }
  } catch { /* datos corruptos: se ignoran */ }
}

export function saveGame() {
  const records = {};
  for (const k in game.records) {
    const r = game.records[k];
    records[k] = { lap: isFinite(r.lap) ? r.lap : null, race: isFinite(r.race) ? r.race : null, lapBy: r.lapBy, raceBy: r.raceBy };
  }
  return store().set(KEY, {
    sel: game.sel, circuit: game.circuit, mode: game.mode, cupId: game.cupId, difficulty: game.difficulty, wear: game.wear, blood: game.blood, laps: game.laps, muted: game.muted, records,
  });
}
