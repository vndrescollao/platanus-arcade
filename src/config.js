// Configuración global y paleta (estilo neón oscuro heredado del juego original).
export const W = 640;
export const H = 360;

export const PAL = {
  bg: 0x0b0f03,
  bgCss: '#0b0f03',
  panel: 0x141a04,
  frame: 0x3a3a0a,
  lime: 0xe1ff00,
  limeCss: '#e1ff00',
  limeSoft: 0xa8c700,
  pink: 0xff6ec7,
  pinkCss: '#ff6ec7',
  white: 0xf7ffd8,
  whiteCss: '#f7ffd8',
  slate: 0xb8c48d,
  slateCss: '#b8c48d',
  dimCss: '#6b7350',
  red: 0xff7a7a,
  cyan: 0x5ef0ff,
  cyanCss: '#5ef0ff',
};


// Escala de mundo: 1 unidad = 1 metro. La textura del mapa se hornea a PXM px por metro.
export const PXM = 6;
export const CHUNK = 80; // metros por trozo de mapa horneado
export const FIXED_DT = 1 / 120;

export const LAPS_OPTIONS = [1, 2, 3, 4, 5];
export const DIFFICULTIES = [
  { id: 'baja', name: 'BAJA', speed: 0.86, rubber: 0.12, rubberAhead: 0.14, itemSkill: 0.4 },
  { id: 'media', name: 'MEDIA', speed: 0.94, rubber: 0.12, rubberAhead: 0.10, itemSkill: 0.7 },
  { id: 'alta', name: 'ALTA', speed: 1.0, rubber: 0.12, rubberAhead: 0.06, itemSkill: 1.0 },
];

export const POINTS = [15, 12, 10, 8, 6, 4, 2, 1];


