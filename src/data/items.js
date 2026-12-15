// Comodines originales. Se obtienen de las cajas en la pista.
export const ITEMS = {
  sopaipilla: { name: 'SOPAIPILLA', color: '#ffb02e', desc: 'Turbo corto' },
  sopaipilla3: { name: 'SOPAIPILLA X3', color: '#ffb02e', desc: 'Tres turbos', uses: 3 },
  vientosur: { name: 'VIENTO SUR', color: '#5ef0ff', desc: 'Turbo largo, invencible y no choca' },
  paraguas: { name: 'PARAGUAS', color: '#c9a2ff', desc: 'Bloquea un ataque' },
  empanada: { name: 'EMPANADA', color: '#ffcf6b', desc: 'Proyectil que rebota' },
  gaviota: { name: 'GAVIOTA', color: '#f7ffd8', desc: 'Persigue al de adelante; desde atrás, al líder' },
  aceite: { name: 'MANCHA', color: '#8a7cff', desc: 'Trampa que hace girar' },
  conos: { name: 'TRES CONOS', color: '#ff7a2e', desc: 'Tres conos que dañan' },
  jibia: { name: 'JIBIA', color: '#ff6ec7', desc: 'Ciega a los de adelante' },
  nube: { name: 'NUBARRÓN', color: '#9fb4c8', desc: 'Lluvia sobre los de adelante' },
  llave: { name: 'LLAVE', color: '#e1ff00', desc: 'Repara el vehículo' },
  iman: { name: 'IMÁN', color: '#ff8a4e', desc: 'Roba el comodín del de adelante' },
};
export const ITEM_IDS = Object.keys(ITEMS);

// Pesos por posición relativa (0 = primero, 1 = último).
const TABLE = [
  { at: 0.0, w: { aceite: 22, conos: 14, paraguas: 18, empanada: 18, sopaipilla: 10, llave: 10, iman: 8 } },
  { at: 0.5, w: { empanada: 16, gaviota: 14, sopaipilla: 12, sopaipilla3: 8, aceite: 8, conos: 6, paraguas: 8, jibia: 10, llave: 8, iman: 10 } },
  { at: 1.0, w: { sopaipilla3: 20, vientosur: 20, gaviota: 18, nube: 12, jibia: 10, llave: 12, iman: 10 } },
];

export function rollItem(rankFrac, rand, hpFrac = 1, wear = true) {
  let lo = TABLE[0], hi = TABLE[TABLE.length - 1];
  for (let i = 0; i < TABLE.length - 1; i++) {
    if (rankFrac >= TABLE[i].at && rankFrac <= TABLE[i + 1].at) { lo = TABLE[i]; hi = TABLE[i + 1]; break; }
  }
  const t = hi.at === lo.at ? 0 : (rankFrac - lo.at) / (hi.at - lo.at);
  const w = {};
  for (const id of ITEM_IDS) w[id] = (lo.w[id] || 0) * (1 - t) + (hi.w[id] || 0) * t;
  // Más probable recibir reparación si el vehículo está dañado.
  w.llave = wear ? (w.llave || 0) * (hpFrac < 0.5 ? 3 : hpFrac > 0.9 ? 0.2 : 1) : 0;
  let total = 0;
  for (const id in w) total += w[id];
  let r = rand() * total;
  for (const id in w) { r -= w[id]; if (r <= 0) return id; }
  return 'sopaipilla';
}
