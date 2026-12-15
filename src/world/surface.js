// Códigos de superficie (rejilla de 1 m).
export const S = {
  NONE: 0, GRASS: 1, ROAD: 2, PAVE: 3, DIRT: 4, SAND: 5, FOREST: 6, WATER: 7, SOLID: 8,
  BOOST: 9, RAMP: 10, MEGARAMP: 11, OUT: 12,
};
// speed: multiplicador de velocidad máxima; grip: multiplicador de agarre; off: si aplica estadística todo terreno.
export const SURF = [];
SURF[S.NONE] = { speed: 0.6, grip: 0.8, off: true };
SURF[S.GRASS] = { speed: 0.62, grip: 0.75, off: true, dust: '#2f5a1c' };
SURF[S.ROAD] = { speed: 1, grip: 1 };
SURF[S.PAVE] = { speed: 0.96, grip: 0.95 };
SURF[S.DIRT] = { speed: 0.86, grip: 0.8, off: true, half: true, dust: '#7a5a2a' };
SURF[S.SAND] = { speed: 0.55, grip: 0.65, off: true, dust: '#b9a35a' };
SURF[S.FOREST] = { speed: 0.5, grip: 0.7, off: true, dust: '#24461a' };
SURF[S.WATER] = { speed: 0.3, grip: 0.4, water: true };
SURF[S.SOLID] = { speed: 0, grip: 1, solid: true };
SURF[S.BOOST] = { speed: 1, grip: 1, boost: true };
SURF[S.RAMP] = { speed: 1, grip: 1, ramp: 1 };
SURF[S.MEGARAMP] = { speed: 1, grip: 1, ramp: 2 };
SURF[S.OUT] = { speed: 0, grip: 1, solid: true };

export const TYPE_SURF = {
  ground: S.GRASS, grass: S.GRASS, park: S.GRASS, campus: S.GRASS, forest: S.FOREST, water: S.WATER,
  sand: S.SAND, pave: S.PAVE, plaza: S.PAVE, sidewalk: S.PAVE, road: S.ROAD, bridge: S.ROAD, dirt: S.DIRT,
  building: S.SOLID, tree: S.SOLID, rail: S.SOLID, tower: S.SOLID, fountain: S.SOLID, raildeck: S.PAVE, boardwalk: S.PAVE,
  boost: S.BOOST, ramp: S.RAMP, megaramp: S.MEGARAMP, cone: S.SOLID,
};
