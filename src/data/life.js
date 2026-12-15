// Vida en la pista por circuito: tránsito (carriles con autos) y peatones (pasos de cebra).
// Formato compartido con los mundos nuevos (circuit.life o WORLDS[world].life):
//   traffic: [{ pts: [[x, y], ...], n, speed, width }]  eje del carril, en el sentido de circulación
//   walkers: [{ pts: [[x, y], ...], n }]                 recorrido de ida y vuelta (si falta: pasos de cebra del mapa)
// Chile maneja por la derecha: el carril del mismo sentido va a la derecha del corredor.
export const LIFE = {
  centro: {
    traffic: [
      { pts: [[1655.5, 1015], [1655.5, 1425]], n: 3, speed: 10 },
      { pts: [[1664.5, 1425], [1664.5, 1015]], n: 2, speed: 12 },
      { pts: [[1640, 1444.5], [1090, 1444.5]], n: 2, speed: 11 },
    ],
    // walkers: se generan solos en los pasos de cebra que cruzan la pista
  },
  puentes: {
    traffic: [
      { pts: [[645.5, 2300], [645.5, 2700]], n: 3, speed: 11 },
      { pts: [[990, 2255.5], [670, 2255.5]], n: 2, speed: 10 },
    ],
    walkers: [
      { pts: [[750, 2979], [750, 3001]], n: 3 },
      { pts: [[839, 2620], [861, 2620]], n: 2 },
    ],
  },
  cerro: {
    traffic: [
      { pts: [[1975, 1697], [1785, 1716.5]], n: 2, speed: 9 },
    ],
    walkers: [
      { pts: [[1650, 1450], [1670, 1450]], n: 3 },
      { pts: [[1650, 1300], [1670, 1300]], n: 2 },
    ],
  },
};
