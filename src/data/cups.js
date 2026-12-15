// Copas: se arman solas con los circuitos que existan (mínimo 3 por copa).
import { CIRCUITS } from './circuits.js';

// Nombres de cada mundo (circuit.world; sin campo = 'conce').
export const WORLD_NAMES = { conce: 'CONCE', valpo: 'VALPARAÍSO', isla: 'ISLA' };
const worldName = (id) => WORLD_NAMES[id] || String(id).toUpperCase();
// Nombre propio de cada copa (un objeto típico de su mundo); si no hay, "COPA <MUNDO>".
const CUP_NAMES = { conce: 'COPA PUENTE', conce1: 'COPA PUENTE', conce2: 'COPA LAGUNA', valpo: 'COPA ASCENSOR', isla: 'COPA CARACOLA', total: 'COPA ESTRELLA' };

// Parte una lista en grupos de 3 (o 4 si sobra uno).
function chunk3(ids) {
  if (ids.length <= 4) return [ids];
  const groups = [];
  for (let i = 0; i < ids.length; i += 3) groups.push(ids.slice(i, i + 3));
  const last = groups[groups.length - 1];
  if (last.length < 3) {
    groups.pop();
    if (last.length === 1) groups[groups.length - 1].push(...last);
    else groups.push([...groups[groups.length - 1].slice(-(3 - last.length)), ...last]);
  }
  return groups;
}

// Una copa por mundo (si tiene 3 o más circuitos), los mundos chicos juntos en una copa mixta,
// y una COPA TOTAL con todo cuando hay más de una copa.
export function buildCups(circuits = CIRCUITS) {
  const byWorld = new Map();
  for (const c of circuits) {
    const w = c.world || 'conce';
    if (!byWorld.has(w)) byWorld.set(w, []);
    byWorld.get(w).push(c.id);
  }
  const cups = [];
  const small = [];
  for (const [w, ids] of byWorld) {
    if (ids.length < 3) { small.push(...ids); continue; }
    const groups = chunk3(ids);
    groups.forEach((order, i) => {
      const id = w + (groups.length > 1 ? i + 1 : '');
      cups.push({ id, name: CUP_NAMES[id] || 'COPA ' + worldName(w) + (groups.length > 1 ? ' ' + (i + 1) : ''), order });
    });
  }
  if (small.length >= 3) chunk3(small).forEach((order, i, a) => cups.push({ id: 'mixta' + (i + 1), name: 'COPA MIXTA' + (a.length > 1 ? ' ' + (i + 1) : ''), order }));
  const all = circuits.map((c) => c.id);
  if (!cups.length) cups.push({ id: 'total', name: CUP_NAMES.total, order: all });
  else if (cups.length > 1 || small.length) cups.push({ id: 'total', name: CUP_NAMES.total, order: all });
  return cups;
}

export const CUPS = buildCups();
export const cupById = (id) => CUPS.find((c) => c.id === id) || CUPS[0];

// Clasificación: puntos, luego victorias, luego mejor puesto en la última carrera.
export function standings(cup, upto = cup.results.length) {
  const pts = {}, wins = {}, lastPos = {};
  const races = cup.results.slice(0, upto);
  races.forEach((order, ri) => order.forEach((r, i) => {
    pts[r.charId] = (pts[r.charId] || 0) + r.pts;
    if (i === 0) wins[r.charId] = (wins[r.charId] || 0) + 1;
    if (ri === races.length - 1) lastPos[r.charId] = i;
  }));
  return Object.keys(pts).sort((a, b) => pts[b] - pts[a] || (wins[b] || 0) - (wins[a] || 0) || (lastPos[a] ?? 9) - (lastPos[b] ?? 9))
    .map((id) => ({ charId: id, pts: pts[id] }));
}

// Estado de una copa en curso.
export function newCup(def) {
  return { id: def.id, name: def.name, order: [...def.order], index: 0, points: {}, results: [] };
}
