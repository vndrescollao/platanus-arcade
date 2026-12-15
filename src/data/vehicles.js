// Vehículos (carrocerías) y piezas personalizables.
export const STAT_KEYS = ['speed', 'accel', 'handling', 'weight', 'offroad', 'durability'];
export const STAT_NAMES = { speed: 'VELOCIDAD', accel: 'ACELERACIÓN', handling: 'MANEJO', weight: 'PESO', offroad: 'TODOTERRENO', durability: 'RESISTENCIA' };

export const BODIES = [
  { id: 'kart', name: 'KART', len: 2.5, wid: 1.6, base: { speed: 5, accel: 7, handling: 8, weight: 3, offroad: 5, durability: 4 } },
  {
    id: 'tata', name: 'TATAMÓVIL', len: 3.7, wid: 1.7, base: { speed: 6, accel: 5, handling: 6, weight: 5, offroad: 5, durability: 9 },
    cert: 'CERTIFICADO TATA-02',
  },
  { id: 'sedan', name: 'SEDÁN', len: 4.4, wid: 1.8, base: { speed: 8, accel: 4, handling: 5, weight: 6, offroad: 3, durability: 6 } },
  { id: 'hatch', name: 'HATCHBACK', len: 3.6, wid: 1.7, base: { speed: 6, accel: 7, handling: 7, weight: 4, offroad: 4, durability: 5 } },
  { id: 'micro', name: 'MICRO', len: 7.2, wid: 2.4, base: { speed: 5, accel: 3, handling: 3, weight: 10, offroad: 6, durability: 10 } },
  { id: 'moto', name: 'MOTO', len: 2.2, wid: 0.9, base: { speed: 8, accel: 9, handling: 8, weight: 1, offroad: 4, durability: 2 } },
  { id: 'pickup', name: 'PICKUP', len: 4.6, wid: 1.9, base: { speed: 6, accel: 4, handling: 4, weight: 8, offroad: 10, durability: 8 } },
];

export const PARTS = {
  engine: [
    { id: 'bencina', name: 'ESTÁNDAR', mod: {} },
    { id: 'electrico', name: 'ELÉCTRICO', mod: { accel: 2, speed: -1 } },
    { id: 'v8', name: 'V8', mod: { speed: 2, accel: -1, weight: 1 } },
    { id: 'turbo', name: 'TURBO', mod: { speed: 1, accel: 1, durability: -1 } },
  ],
  wheels: [
    { id: 'calle', name: 'CALLE', mod: {} },
    { id: 'tierra', name: 'TODOTERRENO', mod: { offroad: 3, speed: -1 } },
    { id: 'slick', name: 'SLICK', mod: { speed: 1, handling: 1, offroad: -2 } },
    { id: 'mini', name: 'PEQUEÑAS', mod: { accel: 1, handling: 1, speed: -1 } },
  ],
  spoiler: [
    { id: 'bajo', name: 'BAJO', mod: {} },
    { id: 'none', name: 'SIN ALERÓN', mod: { speed: 1, handling: -1 } },
    { id: 'alto', name: 'ALTO', mod: { handling: 2, speed: -1 } },
  ],
  glider: [
    { id: 'lona', name: 'CLÁSICO', sink: 2.4, steer: 1.0, speed: 0.9 },
    { id: 'delta', name: 'DELTA', sink: 3.0, steer: 0.9, speed: 1.02 },
    { id: 'globo', name: 'GLOBO', sink: 1.6, steer: 0.75, speed: 0.8 },
    { id: 'gaviota', name: 'ÁGIL', sink: 2.3, steer: 1.35, speed: 0.9 },
  ],
  color: ['#e1ff00', '#ff6ec7', '#3a7bff', '#5ef0ff', '#ff5a4e', '#ffb02e', '#c9a2ff', '#f7ffd8', '#2bd67b', '#1d1d1d'],
  decal: [
    { id: 'none', name: 'LISO' },
    { id: 'stripes', name: 'FRANJAS' },
    { id: 'flames', name: 'LLAMAS' },
    { id: 'flowers', name: 'FLORES' },
    { id: 'stars', name: 'ESTRELLAS' },
    { id: 'checker', name: 'CUADROS' },
  ],
};

export const bodyById = (id) => BODIES.find((b) => b.id === id) || BODIES[0];
export const partById = (cat, id) => PARTS[cat].find((p) => p.id === id) || PARTS[cat][0];

export function defaultBuild(charId) {
  const presets = {
    andres: { body: 'tata', color: '#3a7bff', decal: 'stripes' },
    konstanza: { body: 'hatch', color: '#ff6ec7', decal: 'flowers' },
    poker: { body: 'kart', color: '#ffb02e', decal: 'stars' },
    caracol: { body: 'pickup', color: '#2bd67b', decal: 'none' },
    lobo: { body: 'sedan', color: '#5ef0ff', decal: 'stripes' },
    gabi: { body: 'moto', color: '#f7ffd8', decal: 'checker' },
    campanil: { body: 'micro', color: '#ffb02e', decal: 'stripes' },
    jibia: { body: 'kart', color: '#c9a2ff', decal: 'flames' },
    pincoya: { body: 'moto', color: '#5ef0ff', decal: 'stars' },
    camahueto: { body: 'pickup', color: '#ffb02e', decal: 'none' },
    trentren: { body: 'micro', color: '#2bd67b', decal: 'stripes' },
    alicia: { body: 'hatch', color: '#ff5a4e', decal: 'checker' },
    cheshire: { body: 'kart', color: '#e1ff00', decal: 'stripes' },
    holmes: { body: 'tata', color: '#f7ffd8', decal: 'checker' },
    dracula: { body: 'sedan', color: '#1d1d1d', decal: 'none' },
    pinocho: { body: 'kart', color: '#3a7bff', decal: 'flowers' },
    robin: { body: 'moto', color: '#2bd67b', decal: 'none' },
    caperucita: { body: 'hatch', color: '#ff5a4e', decal: 'flowers' },
  };
  const p = presets[charId] || presets.andres;
  return { body: p.body, engine: 'bencina', wheels: 'calle', spoiler: 'bajo', glider: 'lona', color: p.color, decal: p.decal };
}

export function computeStats(char, build) {
  const body = bodyById(build.body);
  const s = { ...body.base };
  const add = (m) => { for (const k in m) s[k] = (s[k] || 0) + m[k]; };
  add(char.mod || {});
  add(partById('engine', build.engine).mod);
  add(partById('wheels', build.wheels).mod);
  add(partById('spoiler', build.spoiler).mod);
  for (const k of STAT_KEYS) s[k] = Math.max(1, Math.min(10, s[k]));
  return s;
}

// Traduce estadísticas 1..10 a parámetros físicos (metros, segundos).
export function physicsFromStats(s, build) {
  const g = partById('glider', build.glider);
  const body = bodyById(build.body);
  return {
    maxSpeed: 30 + s.speed * 0.8,
    accel: 8 + s.accel * 1.5,
    steer: 1.55 + s.handling * 0.14,
    grip: 4.5 + s.handling * 0.55,
    mass: 0.6 + s.weight * 0.22,
    offroad: 0.42 + s.offroad * 0.05,
    armor: 1.45 - s.durability * 0.085,
    glideSink: g.sink, glideSteer: g.steer, glideSpeed: g.speed,
    len: body.len, wid: body.wid,
    moto: body.id === 'moto',
  };
}
