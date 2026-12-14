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
  {
    id: 'caracol', name: 'CARACOL', color: '#7bd35a', accent: '#e1ff00',
    traits: ['Resistente'],
    mod: { weight: 2, durability: 2, speed: -1 },
    look: { snail: true, body: '#b9e07a', shell: '#8a5a2b' },
  },
  {
    id: 'lobo', name: 'LOBO', color: '#5ef0ff', accent: '#2a8aa0',
    traits: ['Pesado', 'Rápido'],
    mod: { weight: 2, speed: 1, handling: -1 },
    look: { seal: true, body: '#7f8f9c' },
  },
  {
    id: 'gabi', name: 'GAVIOTA', color: '#f7ffd8', accent: '#ffb02e',
    traits: ['Ágil'],
    mod: { accel: 1, handling: 1, weight: -1 },
    look: { gull: true, body: '#f4f4ee' },
  },
  {
    id: 'campanil', name: 'ROBOT', color: '#ffb02e', accent: '#ff6ec7',
    traits: ['Resistente', 'Rápido'],
    mod: { durability: 1, speed: 1 },
    look: { robot: true, body: '#d9d2c0' },
  },
  {
    id: 'jibia', name: 'JIBIA', color: '#c9a2ff', accent: '#ff6ec7',
    traits: ['Manejo'],
    mod: { handling: 2, offroad: -1 },
    look: { squid: true, body: '#e7869a' },
  },
];
export const charById = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
