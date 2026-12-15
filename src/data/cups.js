// Copas: se arman solas con los circuitos que existan (mínimo 3 por copa).
import { CIRCUITS } from './circuits.js';

export function buildCups(circuits = CIRCUITS) {
  const ids = circuits.map((c) => c.id);
  if (ids.length <= 4) return [{ id: 'conce', name: 'COPA CONCE', order: ids }];
  // Grupos de 3 (o 4 si sobra uno) y una copa con todos.
  const groups = [];
  for (let i = 0; i < ids.length; i += 3) groups.push(ids.slice(i, i + 3));
  const last = groups[groups.length - 1];
  if (last.length < 3) {
    groups.pop();
    if (last.length === 1) groups[groups.length - 1].push(...last);
    else groups.push([...groups[groups.length - 1].slice(-(3 - last.length)), ...last]);
  }
  const cups = groups.map((order, i) => ({ id: 'copa' + (i + 1), name: 'COPA ' + (i + 1), order }));
  cups.push({ id: 'total', name: 'COPA TOTAL', order: ids });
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
