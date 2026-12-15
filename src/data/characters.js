// Personajes. Las modificaciones de estadísticas se suman a las del vehículo.
// stats: speed, accel, handling, weight, offroad, durability (escala 1..10 al combinarse)
export const CHARACTERS = [
  {
    id: 'andres', name: 'ANDRÉS', color: '#3a7bff', accent: '#e1ff00',
    traits: ['Equilibrado'],
    mod: { speed: 1, handling: 1 },
    look: { skin: '#e0b48f', hair: '#1c1512', hairStyle: 'wavyShort', beard: true, freckles: true, shirt: '#2550c8', tattoo: true },
  },
  {
    id: 'konstanza', name: 'KONSTANZA', color: '#ff6ec7', accent: '#c9a2ff',
    traits: ['Ágil'],
    mod: { accel: 1, handling: 2, weight: -1 },
    look: { skin: '#e8bf9c', hair: '#1a1210', hairStyle: 'longWavy', glasses: true, braces: true, freckles: true, shirt: '#ff9ad5', flowers: true },
  },
  {
    id: 'poker', name: 'POKER', color: '#f0b54a', accent: '#ff8fb1',
    traits: ['Aceleración', 'Todoterreno'],
    mod: { accel: 2, weight: -2, offroad: 1 },
    look: { dog: true, fur: '#e3b268', furDark: '#c48a3f', tongue: '#ff7aa2' },
  },
  // Clásicos: folclor chileno y literatura de dominio público (diseños propios).
  { id: 'pincoya', name: 'PINCOYA', color: '#35b59a', accent: '#f7cc5c', traits: ['Manejo', 'Liviana'], mod: { handling: 2, offroad: 1, weight: -1 }, look: { classic: true } },
  { id: 'camahueto', name: 'CAMAHUETO', color: '#ffd86b', accent: '#5ac8f0', traits: ['Pesado', 'Resistente'], mod: { weight: 2, durability: 2, accel: -1 }, look: { classic: true } },
  { id: 'trentren', name: 'TRENTREN', color: '#74d65a', accent: '#fff2bc', traits: ['Todoterreno', 'Resistente'], mod: { offroad: 2, durability: 1, speed: -1 }, look: { classic: true } },
  { id: 'alicia', name: 'ALICIA', color: '#ff7a8a', accent: '#f6dc96', traits: ['Aceleración'], mod: { accel: 2, weight: -1 }, look: { classic: true } },
  { id: 'cheshire', name: 'CHESHIRE', color: '#f8a040', accent: '#9ad83a', traits: ['Ágil'], mod: { handling: 2, accel: 1, durability: -1 }, look: { classic: true } },
  { id: 'holmes', name: 'HOLMES', color: '#c8b48c', accent: '#6a8aa8', traits: ['Equilibrado'], mod: { handling: 1, speed: 1 }, look: { classic: true } },
  { id: 'dracula', name: 'DRÁCULA', color: '#d0405a', accent: '#a8a4c0', traits: ['Rápido'], mod: { speed: 2, durability: -1 }, look: { classic: true } },
  { id: 'pinocho', name: 'PINOCHO', color: '#5ab8ff', accent: '#f4d29a', traits: ['Liviano', 'Todoterreno'], mod: { accel: 1, offroad: 1, weight: -1 }, look: { classic: true } },
  { id: 'robin', name: 'ROBIN', color: '#7ad05a', accent: '#e2414a', traits: ['Rápido', 'Ágil'], mod: { speed: 1, handling: 1, weight: -1 }, look: { classic: true } },
  { id: 'caperucita', name: 'CAPERUCITA', color: '#ff6a72', accent: '#fffaf0', traits: ['Ágil', 'Todoterreno'], mod: { accel: 1, handling: 1, offroad: 1, weight: -1 }, look: { classic: true } },
];
// Los tres protagonistas: siempre corren aunque nadie los elija.
export const CORE_CAST = ['andres', 'konstanza', 'poker'];
export const charById = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
