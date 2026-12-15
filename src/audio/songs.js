// Canciones originales del juego (todas compuestas para Turbo Conce).
// Notación de melodía por compás: "NOTA:duración" en semicorcheas (16 por compás), "." es silencio.
// Bajo: 16 caracteres por compás. R raíz, O octava, F quinta, T tercera, S séptima, L quinta abajo,
// "-" mantiene la nota anterior, "." silencio.
// Batería: patrones de 16 pasos por instrumento. X fuerte, x normal, g suave.

// ---------- Instrumentos ----------
export const INST = {
  saw: { wave: 'sawtooth', voices: [-9, 9], cut: 2600, cutEnv: 2200, cutDecay: 0.12, q: 2, a: 0.006, d: 0.25, s: 0.7, r: 0.12, vol: 0.15, vib: { rate: 5.6, depth: 14, delay: 0.18 }, rev: 0.28, del: 0.3 },
  sawSoft: { wave: 'sawtooth', voices: [-7, 7], cut: 1700, cutEnv: 900, q: 1, a: 0.02, d: 0.3, s: 0.7, r: 0.2, vol: 0.12, vib: { rate: 5, depth: 10, delay: 0.25 }, rev: 0.35, del: 0.25 },
  chip: { wave: 'pulse25', voices: [0], a: 0.003, d: 0.12, s: 0.75, r: 0.06, vol: 0.13, vib: { rate: 6, depth: 16, delay: 0.16 }, rev: 0.18, del: 0.22 },
  chipThin: { wave: 'pulse12', voices: [0], a: 0.002, d: 0.1, s: 0.6, r: 0.05, vol: 0.1, vib: { rate: 6.5, depth: 14, delay: 0.14 }, rev: 0.15, del: 0.25 },
  bell: { wave: 'organ', voices: [-4, 4], cut: 4200, cutEnv: 3000, cutDecay: 0.06, a: 0.003, d: 0.35, s: 0.35, r: 0.35, vol: 0.16, vib: { rate: 5, depth: 8, delay: 0.3 }, rev: 0.4, del: 0.3 },
  euro: { wave: 'sawtooth', voices: [-12, 0, 12], cut: 3200, cutEnv: 2500, cutDecay: 0.1, q: 1.5, a: 0.004, d: 0.2, s: 0.75, r: 0.1, vol: 0.13, vib: { rate: 6, depth: 12, delay: 0.2 }, rev: 0.25, del: 0.32 },
  reed: { wave: 'reed', voices: [-14, 0, 14], cut: 3000, q: 0.8, a: 0.015, d: 0.2, s: 0.85, r: 0.08, vol: 0.1, vib: { rate: 5.2, depth: 8, delay: 0.25 }, rev: 0.25, del: 0.12 },
  flute: { wave: 'flute', voices: [0, 4], a: 0.035, d: 0.2, s: 0.8, r: 0.1, vol: 0.16, vib: { rate: 5.4, depth: 18, delay: 0.12 }, rev: 0.35, del: 0.25 },
  steel: { wave: 'steel', voices: [0, 7], cut: 5000, a: 0.002, d: 0.25, s: 0.25, r: 0.2, vol: 0.18, rev: 0.3, del: 0.18 },
  brass: { wave: 'sawtooth', voices: [-8, 8], cut: 1400, cutEnv: 2200, cutDecay: 0.12, q: 1.2, a: 0.02, d: 0.2, s: 0.8, r: 0.1, vol: 0.13, vib: { rate: 5.5, depth: 12, delay: 0.2 }, rev: 0.25, del: 0.15 },
  marimba: { wave: 'marimba', voices: [0], a: 0.002, d: 0.12, s: 0.1, r: 0.12, vol: 0.13, rev: 0.2 },
  // Bajos
  bassSaw: { wave: 'sawtooth', voices: [0], cut: 420, cutEnv: 1500, cutDecay: 0.07, q: 4, a: 0.003, d: 0.15, s: 0.55, r: 0.05, vol: 0.3, sub: 0.6 },
  bassPluck: { wave: 'square', voices: [0], cut: 520, cutEnv: 1800, cutDecay: 0.05, q: 6, a: 0.002, d: 0.12, s: 0.35, r: 0.05, vol: 0.27, sub: 0.7 },
  bassTri: { wave: 'triangle', voices: [0], a: 0.003, d: 0.1, s: 0.9, r: 0.03, vol: 0.42 },
  bassFunk: { wave: 'sawtooth', voices: [0], cut: 650, cutEnv: 2400, cutDecay: 0.05, q: 7, a: 0.002, d: 0.1, s: 0.45, r: 0.06, vol: 0.27, sub: 0.55 },
  // Arpegios y colchones
  arp: { wave: 'square', voices: [0], cut: 2600, cutEnv: 1600, cutDecay: 0.04, q: 3, a: 0.002, d: 0.06, s: 0.2, r: 0.04, vol: 0.07, rev: 0.25, del: 0.35 },
  arpChip: { wave: 'pulse25', voices: [0], a: 0.002, d: 0.05, s: 0.25, r: 0.03, vol: 0.06, del: 0.3 },
  pad: { wave: 'sawtooth', voices: [-11, 0, 11], cut: 1100, q: 0.7, a: 0.35, d: 0.6, s: 0.8, r: 0.5, vol: 0.055, rev: 0.5 },
  padWarm: { wave: 'triangle', voices: [-8, 8], cut: 1800, a: 0.12, d: 0.5, s: 0.7, r: 0.4, vol: 0.09, rev: 0.45 },
  stab: { wave: 'sawtooth', voices: [-10, 10], cut: 1500, cutEnv: 2500, cutDecay: 0.05, q: 2, a: 0.003, d: 0.12, s: 0.0, r: 0.08, vol: 0.09, rev: 0.3, del: 0.2 },
};

// ---------- Batería ----------
export const DRUMS = {
  none: {},
  intro: { k: 'X...x...X...x...', h: '..x...x...x...x.' },
  four: { k: 'X...X...X...X...', s: '....X.......X...', h: 'XgxgXgxgXgxgXgxg', o: '..............x.' },
  outrun: { k: 'X...X...X...X...', s: '....X.......X..g', h: 'x.xgx.xgx.xgx.xg', o: '..x...x...x...x.' },
  euro: { k: 'X...X...X...X...', s: '....X.......X...', c: '....x.......x...', o: '..x...x...x...x.', h: 'g.g.g.g.g.g.g.g.' },
  rock: { k: 'X.....x.X.x.....', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.', o: '..............x.' },
  funk: { k: 'X......x..X.....', s: '....X..g.g..X...', h: 'xgxgxgxgxgxgxgxg', sh: '..x...x...x...x.' },
  house: { k: 'X...X...X...X...', c: '....X.......X...', o: '..x...x...x...x.', sh: 'gxgxgxgxgxgxgxgx' },
  half: { k: 'X.........x.....', s: '........X.......', h: 'x...x...x...x...' },
  swingS: { k: 'X.....x...X.....', s: '....X.......X...', h: 'x.xxx.xxx.xxx.xx', sh: '..x...x...x...x.' },
  fill: { k: 'X...X...X.....X.', s: '....X...x.x.XxXX', t: '........1.2.3...', h: 'x.x.x.x.........' },
  fillLight: { k: 'X...X...X...X...', s: '....X.......xXxX', h: 'x.x.x.x.x.x.....' },
  dnb: { k: 'X.........X.....', s: '....X..g.g..X...', h: 'xgxgxgxgxgxgxgxg', o: '..............x.' },
  shanty: { k: 'X..x..X..x..', s: '...X.....X..', h: 'x.gx.gx.gx.g', sh: '.x..x..x..x.' },
  shantyFill: { k: 'X..x..X..x..', s: '...X..x.xXxX', h: 'x.gx.gx.....' },
  cumbia: { k: 'X.......X.......', c: '....X.......X...', gu: 'x.xxx.xxx.xxx.xx', cg: '..x...x.x.x...x.', cl: '......X.......X.' },
  calypso: { k: 'X..x..X.X..x..X.', s: '....x.......x...', cg: '..x.x...x.x..xx.', sh: 'xgxgxgxgxgxgxgxg' },
  soca: { k: 'X...X...X...X...', c: '....X.......X...', cb: 'x..x..x...x..x..', o: '..x...x...x...x.', cg: '.xx..xx..xx..xx.' },
  tribal: { k: 'X..x..X...x..x..', t: '1.2..3.1..2.3...', cg: '..x..x....x..x.x', c: '............X...', sh: 'xgxgxgxgxgxgxgxg' },
  sleigh: { k: 'X...X...X...X...', s: '....X.......X...', sh: 'xxxxxxxxxxxxxxxx', o: '..x...x...x...x.' },
  fanfare: { k: 'X.......X.......', s: '....X.......X...', c: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
};

// Patrones de arpegio: índices sobre [raíz, 3ª, 5ª, raíz+8va, 3ª+8va, 5ª+8va]
export const ARPS = {
  up: [0, 1, 2, 3, 4, 5, 4, 3, 0, 1, 2, 3, 4, 5, 4, 3],
  climb: [0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 4],
  pulse: [0, 3, 2, 3, 0, 3, 2, 3, 1, 3, 2, 3, 1, 3, 2, 3],
  waltz: [0, 2, 3, 1, 2, 3, 0, 2, 3, 1, 2, 3],
  eighth: [0, -1, 2, -1, 3, -1, 2, -1, 1, -1, 2, -1, 4, -1, 2, -1],
};

// ---------- Canciones ----------
// sections: { chords, bass, drums, lead, arp, pad, stab, fill, crash, shift }
// order: secuencia de secciones; loopFrom: índice al que vuelve al terminar.
export const SONGS = {
  // Menú: city pop / funk suave, Re mayor.
  plaza: {
    name: 'PLAZA', bpm: 104, swing: 0.06,
    inst: { lead: 'bell', bass: 'bassFunk', arp: 'arpChip', pad: 'padWarm', stab: 'stab' },
    sections: {
      I: { chords: ['Gmaj7', 'F#m7', 'Em7', 'A7sus4'], bass: 'R-..R..OR-..F.O.', drums: 'half', pad: true },
      A: {
        chords: ['Gmaj7', 'F#m7', 'Em7', 'A7', 'Gmaj7', 'F#m7', 'Bm7', 'A7'],
        bass: 'R-..R..OR-..F.O.', drums: 'funk', pad: true, fill: 'fillLight',
        lead: [
          'F#5:3 A5:3 B5:2 A5:4 F#5:4', 'E5:3 F#5:3 E5:2 C#5:6 .:2', 'D5:3 E5:3 G5:2 B5:4 A5:2 G5:2', 'F#5:6 E5:2 .:4 A4:2 C#5:2',
          'D5:3 F#5:3 A5:2 B5:4 D6:4', 'C#6:3 A5:3 F#5:2 A5:6 .:2', 'B5:3 A5:3 F#5:2 D5:4 E5:2 F#5:2', 'E5:8 .:4 C#5:2 E5:2',
        ],
      },
      B: {
        chords: ['Em7', 'A7', 'F#m7', 'Bm7', 'Em7', 'A7', 'Dmaj7', 'Dmaj7'],
        bass: 'R-..R.F.R-..O.T.', drums: 'funk', pad: true, arp: 'eighth', stab: '..x.....x.....x.', fill: 'fillLight', crash: true,
        lead: [
          'B5:4 A5:2 G5:2 E5:8', '.:2 C#5:2 E5:2 G5:2 F#5:4 E5:4', 'A5:4 F#5:2 E5:2 C#5:8', '.:2 D5:2 F#5:2 A5:2 B5:4 A5:4',
          'G5:4 F#5:2 E5:2 B5:8', 'A5:2 G5:2 F#5:2 E5:2 C#5:4 E5:4', 'F#5:12 E5:2 D5:2', 'D5:8 .:8',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // Carrera 1: synthwave, La menor.
  diagonal: {
    name: 'DIAGONAL', bpm: 148,
    inst: { lead: 'saw', bass: 'bassSaw', arp: 'arp', pad: 'pad' },
    sections: {
      I: { chords: ['Am', 'F', 'C', 'G'], bass: 'R.O.R.O.R.O.R.O.', drums: 'intro', arp: 'up', pad: true },
      A: {
        chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'E'],
        bass: 'R.O.R.O.R.O.R.O.', drums: 'outrun', arp: 'up', fill: 'fill', crash: true,
        lead: [
          'A4:2 C5:2 E5:4 D5:2 C5:2 D5:2 E5:2', 'F5:6 E5:2 C5:4 A4:4', 'G4:2 C5:2 E5:4 G5:4 E5:4', 'D5:8 B4:4 G4:4',
          'A4:2 C5:2 E5:4 A5:4 G5:2 E5:2', 'F5:4 A5:4 G5:2 F5:2 E5:4', 'E5:4 G5:4 C6:4 B5:2 C6:2', 'B5:8 G#5:4 E5:4',
        ],
      },
      B: {
        chords: ['F', 'G', 'Am', 'Am', 'F', 'G', 'E', 'E'],
        bass: 'RRO.RRO.RRO.RRO.', drums: 'four', arp: 'climb', pad: true, fill: 'fill', crash: true,
        lead: [
          'C6:4 A5:2 C6:2 A5:4 F5:4', 'D6:4 B5:2 D6:2 B5:4 G5:4', 'E6:6 D6:2 C6:4 B5:2 A5:2', 'A5:12 .:4',
          'C6:4 A5:2 C6:2 F6:4 E6:4', 'D6:4 B5:2 G5:2 D6:4 B5:4', 'B5:4 G#5:4 E5:4 G#5:4', 'B5:12 .:4',
        ],
      },
      C: {
        chords: ['Dm', 'Am', 'F', 'G', 'Dm', 'Am', 'F', 'E'],
        bass: 'R-------R-------', drums: 'half', arp: 'up', pad: true, fill: 'fill',
      },
    },
    order: ['I', 'A', 'B', 'C', 'A', 'B'], loopFrom: 1,
  },

  // Carrera 2: eurobeat, Mi menor.
  puentes: {
    name: 'PUENTES', bpm: 156,
    inst: { lead: 'euro', bass: 'bassPluck', arp: 'arp', pad: 'pad', stab: 'stab' },
    sections: {
      I: { chords: ['Em', 'C', 'D', 'B'], bass: '..O-..O-..O-..O-', drums: 'intro', pad: true, arp: 'pulse' },
      A: {
        chords: ['Em', 'C', 'D', 'Bm', 'Em', 'C', 'D', 'B'],
        bass: '..O-..O-..O-..O-', drums: 'euro', arp: 'pulse', fill: 'fill', crash: true,
        lead: [
          'E5:2 G5:2 B5:2 G5:2 A5:2 B5:2 D6:2 B5:2', 'C6:4 B5:2 A5:2 G5:4 E5:4', 'F#5:2 A5:2 D6:2 A5:2 B5:2 A5:2 F#5:2 D5:2', 'F#5:8 D5:4 B4:4',
          'E5:2 G5:2 B5:2 E6:2 D6:2 B5:2 G5:2 B5:2', 'C6:2 B5:2 C6:2 E6:2 D6:4 C6:4', 'D6:2 C6:2 B5:2 A5:2 F#5:4 A5:4', 'D#6:8 B5:8',
        ],
        shift: -12,
      },
      B: {
        chords: ['C', 'D', 'Bm', 'Em', 'C', 'D', 'B', 'B'],
        bass: 'R.O-R.O-R.O-R.O-', drums: 'euro', arp: 'climb', pad: true, stab: 'x..x..x...x..x..', fill: 'fill', crash: true,
        lead: [
          'G5:4 E6:4 D6:2 C6:2 B5:4', 'A5:4 F#6:4 E6:2 D6:2 A5:4', 'B5:4 D6:4 F#6:4 E6:2 D6:2', 'E6:12 .:4',
          'G6:4 E6:4 C6:4 E6:4', 'F#6:4 D6:4 A5:4 D6:4', 'D#6:4 F#6:4 B6:4 A6:2 F#6:2', 'F#6:12 .:4',
        ],
        shift: -12,
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // Carrera 3: chiptune rock, Re menor.
  cerro: {
    name: 'CERRO', bpm: 144,
    inst: { lead: 'chip', bass: 'bassTri', arp: 'arpChip', pad: 'pad', lead2: 'chipThin' },
    sections: {
      I: { chords: ['Dm', 'Bb', 'C', 'A'], bass: 'R.R.R.R.R.R.R.O.', drums: 'rock', arp: 'eighth' },
      A: {
        chords: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'Gm', 'A'],
        bass: 'R.R.R.R.R.R.R.O.', drums: 'rock', fill: 'fill', crash: true, arp: 'eighth',
        lead: [
          'D5:3 F5:3 A5:2 G5:2 F5:2 E5:2 F5:2', 'D5:6 A#4:2 C5:2 D5:2 F5:4', 'E5:3 G5:3 C6:2 A#5:2 A5:2 G5:2 E5:2', 'A5:8 C#5:4 E5:4',
          'D5:3 F5:3 A5:2 D6:4 C6:2 A5:2', 'A#5:4 A5:2 G5:2 F5:4 D5:4', 'G5:3 A#5:3 D6:2 C6:2 A#5:2 A5:2 G5:2', 'A5:12 .:4',
        ],
      },
      B: {
        chords: ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A'],
        bass: 'RRRRRRRRRRRRRRRO', drums: 'four', fill: 'fill', crash: true, arp: 'up', pad: true,
        lead: [
          'F5:2 F5:2 .:2 F5:2 D6:4 C6:4', 'E5:2 E5:2 .:2 E5:2 C6:4 A#5:4', 'A5:4 F5:4 D5:4 F5:4', 'A5:12 .:4',
          'F5:2 A#5:2 D6:2 F6:2 E6:4 D6:4', 'E6:2 C6:2 G5:2 C6:2 E6:4 C6:4', 'C#6:4 E6:4 A5:4 C#6:4', 'E6:12 .:4',
        ],
        harmony: -12,
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // Carrera 4 (circuitos nuevos): house arcade, Sol dórico.
  costanera: {
    name: 'COSTANERA', bpm: 138, swing: 0.04,
    inst: { lead: 'sawSoft', bass: 'bassFunk', arp: 'arpChip', pad: 'pad', stab: 'stab' },
    sections: {
      I: { chords: ['Gm7', 'C7', 'Fmaj7', 'Dm7'], bass: 'R..R..R.R..R.OR.', drums: 'house', stab: '..x...x...x...x.', pad: true },
      A: {
        chords: ['Gm7', 'C7', 'Fmaj7', 'Dm7', 'Gm7', 'C7', 'Fmaj7', 'D7'],
        bass: 'R..R..R.R..R.OR.', drums: 'house', stab: '..x...x...x...x.', fill: 'fillLight', crash: true,
        lead: [
          'A#5:2 A5:2 G5:2 F5:2 G5:4 D5:4', 'E5:2 G5:2 A#5:2 C6:2 A#5:4 G5:4', 'A5:6 C6:2 E6:4 C6:4', 'D6:4 C6:2 A5:2 F5:8',
          'A#5:2 A5:2 G5:2 F5:2 G5:2 A#5:2 D6:4', 'E6:4 D6:2 C6:2 A#5:4 G5:4', 'A5:4 C6:4 F6:4 E6:4', 'F#5:4 A5:4 C6:4 D6:4',
        ],
      },
      B: {
        chords: ['Ebmaj7', 'F', 'Dm7', 'Gm7', 'Ebmaj7', 'F', 'D7', 'D7'],
        bass: 'R.OR..R.R.OR..FO', drums: 'four', arp: 'climb', pad: true, fill: 'fill', crash: true,
        lead: [
          'G5:4 A#5:4 D6:6 .:2', 'C6:4 A5:4 F5:6 .:2', 'F5:2 A5:2 C6:2 D6:2 F6:4 D6:4', 'D6:12 .:4',
          'D#6:4 D6:4 A#5:4 G5:4', 'F5:4 A5:4 C6:4 A5:4', 'F#5:4 A5:4 C6:4 D6:4', 'F#6:8 D6:8',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // ---------- Concepción (más temas) ----------
  // Collao: drum and bass chiptune, Sol menor.
  collao: {
    name: 'COLLAO', bpm: 166,
    inst: { lead: 'chip', bass: 'bassSaw', arp: 'arp', pad: 'pad', lead2: 'chipThin' },
    sections: {
      I: { chords: ['Gm', 'Eb', 'Bb', 'F'], bass: 'R-------R---F-O-', drums: 'dnb', arp: 'up', pad: true },
      A: {
        chords: ['Gm', 'Eb', 'Bb', 'F', 'Gm', 'Eb', 'Cm', 'D'],
        bass: 'R-------R---F-O-', drums: 'dnb', arp: 'pulse', fill: 'fill', crash: true,
        lead: [
          'G5:2 A#5:2 D6:4 C6:2 A#5:2 A5:4', 'G5:6 A#5:2 G5:4 D#5:4', 'F5:2 A#5:2 D6:2 F6:2 D6:4 A#5:4', 'C6:8 A5:4 F5:4',
          'G5:2 A#5:2 D6:4 G6:4 F6:2 D6:2', 'D#6:4 D6:2 C6:2 A#5:4 G5:4', 'C6:2 D#6:2 G6:4 F6:2 D#6:2 C6:4', 'D6:8 F#5:4 A5:4',
        ],
      },
      B: {
        chords: ['Eb', 'F', 'Gm', 'Gm', 'Eb', 'F', 'D', 'D'],
        bass: 'R.R.R---R.R.F-O-', drums: 'dnb', arp: 'climb', pad: true, fill: 'fill', crash: true, harmony: -12,
        lead: [
          'A#5:4 G5:4 D#6:6 .:2', 'C6:4 A5:4 F6:6 .:2', 'G6:4 F6:2 D6:2 A#5:4 D6:4', 'G5:12 .:4',
          'D#6:2 D6:2 A#5:2 G5:2 D#6:4 G6:4', 'F6:2 D#6:2 C6:2 A5:2 F6:4 C6:4', 'F#6:4 D6:4 A5:4 D6:4', 'D6:12 .:4',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // San Pedro: synth pop luminoso, Si bemol mayor.
  laguna: {
    name: 'LAGUNA', bpm: 142,
    inst: { lead: 'sawSoft', bass: 'bassSaw', arp: 'arp', pad: 'pad', lead2: 'bell' },
    sections: {
      I: { chords: ['Bb', 'F', 'Gm', 'Eb'], bass: 'RRO.RRO.RRO.RRO.', drums: 'intro', arp: 'climb', pad: true },
      A: {
        chords: ['Bb', 'F', 'Gm', 'Eb', 'Bb', 'F', 'Eb', 'F'],
        bass: 'RRO.RRO.RRO.RRO.', drums: 'outrun', arp: 'climb', fill: 'fillLight', crash: true,
        lead: [
          'D5:4 F5:2 A#5:2 A5:4 F5:4', 'C5:2 F5:2 A5:4 G5:4 F5:4', 'D5:4 G5:2 A#5:2 A5:2 G5:2 D5:4', 'G5:6 F5:2 D#5:8',
          'D5:4 F5:2 A#5:2 D6:4 C6:4', 'A5:4 C6:2 A5:2 F5:8', 'G5:2 A#5:2 D#6:4 D6:2 C6:2 A#5:4', 'A5:8 C6:4 A5:4',
        ],
      },
      B: {
        chords: ['Gm', 'Eb', 'Bb', 'F', 'Gm', 'Eb', 'Cm', 'F'],
        bass: 'R.O.R.O.R.O.R.OO', drums: 'four', arp: 'up', pad: true, fill: 'fill', crash: true, harmony: 12,
        lead: [
          'A#5:4 D6:4 G6:4 F6:4', 'D#6:4 D6:2 C6:2 A#5:8', 'D6:4 F6:4 D6:4 A#5:4', 'C6:8 A5:4 F5:4',
          'A#5:4 D6:4 G6:4 F6:2 D6:2', 'D#6:4 G6:4 F6:2 D#6:2 D6:4', 'C6:4 D#6:4 G6:4 D#6:4', 'F6:8 C6:4 A5:4',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // ---------- Valparaíso ----------
  // Puerto: vals marinero rápido en 12/8, con acordeón. Re menor.
  puerto: {
    name: 'PUERTO', bpm: 150, steps: 12,
    inst: { lead: 'reed', bass: 'bassPluck', arp: 'arpChip', pad: 'padWarm', lead2: 'chipThin' },
    sections: {
      I: { chords: ['Dm', 'A7', 'Dm', 'A7'], bass: 'R..O..F..O..', drums: 'shanty', arp: 'waltz' },
      A: {
        chords: ['Dm', 'A7', 'Dm', 'A7', 'Gm', 'Dm', 'A7', 'Dm'],
        bass: 'R..O..F..O..', drums: 'shanty', arp: 'waltz', fill: 'shantyFill', crash: true,
        lead: [
          'A4:3 D5:3 F5:2 E5:1 D5:3', 'C#5:3 E5:3 A5:4 G5:2', 'F5:3 E5:2 D5:1 A5:3 F5:3', 'E5:9 .:3',
          'D5:3 G5:3 A#5:4 A5:2', 'A5:3 F5:2 D5:1 F5:3 A5:3', 'G5:3 E5:2 C#5:1 E5:3 G5:3', 'D5:9 .:3',
        ],
      },
      B: {
        chords: ['F', 'C', 'Dm', 'A7', 'Bb', 'F', 'Gm', 'A7'],
        bass: 'R..F..O..F..', drums: 'shanty', pad: true, arp: 'waltz', fill: 'shantyFill', crash: true, harmony: -12,
        lead: [
          'C6:3 A5:2 F5:1 A5:3 C6:3', 'E5:3 G5:2 C6:1 E6:6', 'D6:3 C6:2 A5:1 F5:3 A5:3', 'C#6:6 E6:6',
          'D6:3 A#5:2 F5:1 D6:3 F6:3', 'C6:3 A5:2 F5:1 A5:6', 'A#5:3 G5:2 D5:1 G5:3 A#5:3', 'A5:6 C#6:3 E6:3',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // Cerros: swing de ascensor, Fa mayor.
  ascensor: {
    name: 'ASCENSOR', bpm: 136, swing: 0.17,
    inst: { lead: 'chip', bass: 'bassPluck', arp: 'arpChip', pad: 'padWarm', stab: 'stab', lead2: 'bell' },
    sections: {
      I: { chords: ['F', 'D7', 'Gm7', 'C7'], bass: 'R...T...F...O...', drums: 'swingS', stab: '....x.......x...' },
      A: {
        chords: ['F', 'D7', 'Gm7', 'C7', 'Am7', 'D7', 'Gm7', 'C7'],
        bass: 'R...T...F...O...', drums: 'swingS', stab: '....x.......x...', fill: 'fillLight', crash: true,
        lead: [
          'C5:2 F5:2 A5:2 C6:4 A5:2 F5:4', 'F#5:2 A5:2 C6:2 D6:4 C6:2 A5:4', 'A#5:4 A5:2 G5:2 F5:4 D5:4', 'E5:2 G5:2 A#5:2 C6:6 .:4',
          'C6:2 A5:2 E5:2 G5:4 A5:2 C6:4', 'D6:4 C6:2 A5:2 F#5:4 A5:4', 'A#5:2 D6:2 F6:4 E6:2 D6:2 A#5:4', 'A#5:4 G5:4 E5:4 C5:4',
        ],
      },
      B: {
        chords: ['Bbmaj7', 'Bbm', 'F', 'D7', 'Gm7', 'C7', 'F', 'F'],
        bass: 'R...T...F...T...', drums: 'swingS', pad: true, arp: 'eighth', fill: 'fillLight', crash: true, harmony: -12,
        lead: [
          'D6:6 C6:2 A5:8', 'C#6:6 A#5:2 F5:8', 'A5:2 C6:2 F6:4 E6:2 D6:2 C6:4', 'F#5:4 A5:4 C6:4 D6:4',
          'D6:4 A#5:4 G5:4 F5:4', 'E5:2 G5:2 A#5:2 C6:2 E6:4 D6:4', 'C6:2 A5:2 F5:4 A5:4 C6:4', 'F6:8 .:8',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // Almendral: cumbia arcade con flauta y güiro, Re menor.
  feria: {
    name: 'FERIA', bpm: 112,
    inst: { lead: 'flute', bass: 'bassFunk', arp: 'marimba', pad: 'padWarm', lead2: 'reed' },
    sections: {
      I: { chords: ['Dm', 'A7', 'A7', 'Dm'], bass: 'R...F..FR...F...', drums: 'cumbia', arp: 'eighth' },
      A: {
        chords: ['Dm', 'A7', 'A7', 'Dm', 'Dm', 'Gm', 'A7', 'Dm'],
        bass: 'R...F..FR...F...', drums: 'cumbia', arp: 'eighth', fill: 'fillLight', crash: true,
        lead: [
          'A5:2 G5:1 F5:1 E5:2 D5:2 F5:4 A5:4', 'G5:2 F5:1 E5:1 C#5:2 E5:2 A5:8', 'G5:2 A5:2 G5:2 E5:2 C#5:4 A4:4', 'D5:8 .:4 A4:2 C#5:2',
          'D5:2 F5:2 A5:4 D6:4 C6:2 A5:2', 'A#5:4 A5:2 G5:2 D5:4 G5:4', 'E5:2 G5:2 A5:2 C#6:2 E6:4 C#6:4', 'D6:8 .:8',
        ],
      },
      B: {
        chords: ['F', 'C', 'Gm', 'A7', 'F', 'C', 'Gm', 'A7'],
        bass: 'R...F..FR...F..O', drums: 'cumbia', pad: true, arp: 'pulse', fill: 'fillLight', crash: true, harmony: -12,
        lead: [
          'C6:4 A5:2 F5:2 A5:4 C6:4', 'E6:4 D6:2 C6:2 G5:8', 'A#5:4 D6:4 A#5:2 A5:2 G5:4', 'A5:4 C#6:4 E6:8',
          'F6:4 E6:2 D6:2 C6:4 A5:4', 'G5:4 C6:2 E6:2 D6:4 C6:4', 'A#5:2 A5:2 G5:2 F5:2 E5:4 G5:4', 'A5:12 .:4',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // ---------- Isla ----------
  // Playa: calypso con steel drum, Do mayor.
  olas: {
    name: 'OLAS', bpm: 128, swing: 0.08,
    inst: { lead: 'steel', bass: 'bassFunk', arp: 'marimba', pad: 'padWarm', lead2: 'steel' },
    sections: {
      I: { chords: ['C', 'F', 'G7', 'C'], bass: 'R..R..O.R..R..F.', drums: 'calypso', arp: 'pulse' },
      A: {
        chords: ['C', 'F', 'G7', 'C', 'Am', 'F', 'G7', 'C'],
        bass: 'R..R..O.R..R..F.', drums: 'calypso', arp: 'pulse', fill: 'fillLight', crash: true,
        lead: [
          'E5:2 G5:2 C6:3 B5:1 C6:2 G5:2 E5:4', 'F5:2 A5:2 C6:3 A5:1 F5:4 .:4', 'G5:2 B5:2 D6:3 C6:1 B5:2 G5:2 F5:4', 'E5:8 .:4 G5:2 A5:2',
          'C6:2 B5:2 A5:3 E5:1 A5:4 C6:4', 'A5:2 G5:2 F5:3 C5:1 F5:4 A5:4', 'B5:2 D6:2 F6:3 E6:1 D6:4 B5:4', 'C6:12 .:4',
        ],
      },
      B: {
        chords: ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'],
        bass: 'R..R..O.R.F.O.F.', drums: 'calypso', pad: true, arp: 'climb', fill: 'fillLight', crash: true, harmony: -12,
        lead: [
          'A5:3 C6:3 F6:2 E6:2 D6:2 C6:4', 'B5:3 D6:3 G6:2 F6:2 E6:2 D6:4', 'G5:3 B5:3 E6:2 D6:2 B5:2 G5:4', 'A5:12 .:4',
          'F6:3 E6:3 C6:2 A5:4 C6:4', 'D6:3 B5:3 G5:2 B5:4 D6:4', 'E6:4 G6:4 E6:2 D6:2 C6:4', 'C6:8 .:8',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // Pueblo: soca con metales y cencerro, Sol mayor.
  mercado: {
    name: 'MERCADO', bpm: 152,
    inst: { lead: 'brass', bass: 'bassPluck', arp: 'marimba', pad: 'pad', stab: 'stab', lead2: 'steel' },
    sections: {
      I: { chords: ['G', 'D', 'Em', 'C'], bass: '.R.O.R.O.R.O.R.O', drums: 'soca', arp: 'eighth' },
      A: {
        chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'],
        bass: '.R.O.R.O.R.O.R.O', drums: 'soca', arp: 'eighth', stab: '..x...x...x...x.', fill: 'fill', crash: true,
        lead: [
          'B4:2 D5:2 G5:2 B5:2 A5:2 G5:2 D5:4', 'F#5:2 A5:2 D6:4 C6:2 A5:2 F#5:4', 'G5:2 B5:2 E6:4 D6:2 B5:2 G5:4', 'E5:4 G5:4 C6:6 .:2',
          'D6:2 B5:2 G5:2 B5:2 D6:4 G6:4', 'F#6:4 E6:2 D6:2 A5:8', 'E6:2 D6:2 C6:2 B5:2 C6:4 E6:4', 'D6:8 A5:4 F#5:4',
        ],
      },
      B: {
        chords: ['C', 'D', 'Bm', 'Em', 'C', 'D', 'G', 'G'],
        bass: 'R.O.R.O.R.O.R.OO', drums: 'soca', arp: 'climb', pad: true, fill: 'fill', crash: true, harmony: 12,
        lead: [
          'G5:4 C6:4 E6:4 C6:4', 'A5:4 D6:4 F#6:4 D6:4', 'B5:4 D6:4 F#6:6 .:2', 'E6:4 D6:2 B5:2 G5:8',
          'E6:2 E6:2 .:2 E6:2 D6:4 C6:4', 'D6:2 D6:2 .:2 D6:2 C6:4 A5:4', 'B5:4 D6:4 G6:8', 'G6:8 .:8',
        ],
        shift: -12,
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // Selva: tambores, marimba y flauta, Mi menor.
  lianas: {
    name: 'LIANAS', bpm: 140,
    inst: { lead: 'flute', bass: 'bassSaw', arp: 'marimba', pad: 'pad', lead2: 'marimba' },
    sections: {
      I: { chords: ['Em', 'C', 'D', 'Em'], bass: 'R..R..R.R..R..O.', drums: 'tribal', arp: 'pulse' },
      A: {
        chords: ['Em', 'C', 'D', 'Em', 'Em', 'C', 'B7', 'Em'],
        bass: 'R..R..R.R..R..O.', drums: 'tribal', arp: 'pulse', fill: 'fill', crash: true,
        lead: [
          'E5:3 G5:3 B5:2 A5:2 G5:2 F#5:4', 'E5:6 G5:2 C6:4 B5:4', 'A5:3 F#5:3 D5:2 F#5:2 A5:2 D6:4', 'B5:12 .:4',
          'E6:3 D6:3 B5:2 G5:2 A5:2 B5:4', 'C6:3 B5:3 G5:2 E5:8', 'D#5:3 F#5:3 A5:2 B5:4 A5:2 F#5:2', 'E5:12 .:4',
        ],
      },
      B: {
        chords: ['Am', 'Em', 'C', 'D', 'Am', 'Em', 'B7', 'B7'],
        bass: 'R.R.R..OR.R.R..O', drums: 'tribal', arp: 'climb', pad: true, fill: 'fill', crash: true, harmony: -12,
        lead: [
          'A5:4 C6:4 E6:6 .:2', 'D6:2 B5:2 G5:4 B5:8', 'C6:4 E6:4 G6:4 E6:4', 'F#6:8 D6:4 A5:4',
          'E6:4 C6:4 A5:4 C6:4', 'B5:4 G5:4 E5:4 G5:4', 'F#5:4 A5:4 B5:4 D#6:4', 'F#6:12 .:4',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // ---------- Tokio (próximo mundo) ----------
  // City pop / fusión japonesa rápida, Mi mayor.
  neon: {
    name: 'NEÓN', bpm: 160,
    inst: { lead: 'saw', bass: 'bassFunk', arp: 'arp', pad: 'pad', stab: 'stab', lead2: 'bell' },
    sections: {
      I: { chords: ['Amaj7', 'G#m7', 'F#m7', 'B7'], bass: 'R.O.R.ORR.O.R.OR', drums: 'four', arp: 'climb', pad: true },
      A: {
        chords: ['Amaj7', 'G#m7', 'F#m7', 'B7', 'Amaj7', 'G#m7', 'C#m7', 'B7'],
        bass: 'R.O.R.ORR.O.R.OR', drums: 'outrun', stab: '..x..x....x..x..', fill: 'fill', crash: true, shift: -12,
        lead: [
          'C#6:2 B5:2 G#5:2 E5:2 G#5:4 B5:4', 'B5:2 D#6:2 F#6:4 D#6:2 B5:2 G#5:4', 'A5:2 C#6:2 E6:4 F#6:2 E6:2 C#6:4', 'D#6:6 C#6:2 B5:4 A5:4',
          'G#5:2 A5:2 C#6:2 E6:2 G#6:4 E6:4', 'F#6:4 D#6:2 B5:2 G#5:8', 'E6:2 D#6:2 C#6:2 B5:2 G#5:4 C#6:4', 'B5:8 D#6:4 F#6:4',
        ],
      },
      B: {
        chords: ['C#m7', 'Amaj7', 'B7', 'G#m7', 'C#m7', 'Amaj7', 'F#m7', 'B7'],
        bass: 'R.O.R.O.R.O.R.OO', drums: 'four', arp: 'up', pad: true, fill: 'fill', crash: true, shift: -12, harmony: 12,
        lead: [
          'E6:4 C#6:2 E6:2 G#6:6 .:2', 'G#6:4 E6:2 C#6:2 E6:8', 'F#6:4 D#6:2 B5:2 D#6:4 F#6:4', 'G#6:4 F#6:2 D#6:2 B5:8',
          'C#6:2 E6:2 G#6:4 F#6:2 E6:2 C#6:4', 'E6:4 C#6:4 A5:4 C#6:4', 'F#6:4 E6:2 C#6:2 A5:4 C#6:4', 'D#6:12 .:4',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // ---------- Nieve (mundo futuro) ----------
  // Campanas y cascabeles, Mi menor / Sol mayor.
  nieve: {
    name: 'NIEVE', bpm: 150,
    inst: { lead: 'bell', bass: 'bassSaw', arp: 'arpChip', pad: 'pad', lead2: 'chipThin' },
    sections: {
      I: { chords: ['Em', 'C', 'G', 'D'], bass: 'R.O.R.O.R.O.R.O.', drums: 'intro', arp: 'climb', pad: true },
      A: {
        chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'B7'],
        bass: 'R.O.R.O.R.O.R.O.', drums: 'sleigh', arp: 'climb', fill: 'fill', crash: true, shift: -12,
        lead: [
          'B5:4 E6:2 G6:2 F#6:4 E6:4', 'E6:4 D6:2 C6:2 G5:8', 'D6:4 G6:2 B6:2 A6:4 G6:4', 'F#6:8 A6:4 F#6:4',
          'G6:4 F#6:2 E6:2 B5:4 E6:4', 'E6:4 G6:4 C7:4 B6:4', 'A6:4 G6:2 E6:2 C6:4 E6:4', 'D#6:8 F#6:4 B6:4',
        ],
      },
      B: {
        chords: ['C', 'D', 'Bm', 'Em', 'C', 'D', 'G', 'G'],
        bass: 'RRO.RRO.RRO.RRO.', drums: 'sleigh', arp: 'up', pad: true, fill: 'fill', crash: true, shift: -12, harmony: -12,
        lead: [
          'E6:4 G6:4 C7:6 .:2', 'D7:4 C7:2 A6:2 F#6:8', 'F#6:4 B6:4 D7:6 .:2', 'B6:4 G6:4 E6:8',
          'C7:2 B6:2 G6:4 E6:4 G6:4', 'A6:2 F#6:2 D6:4 F#6:4 A6:4', 'B6:4 D7:4 B6:8', 'G6:12 .:4',
        ],
      },
    },
    order: ['I', 'A', 'B', 'A', 'B'], loopFrom: 1,
  },

  // Resultados y tabla: fanfarria y un loop alegre, Do mayor.
  podio: {
    name: 'PODIO', bpm: 120, swing: 0.05,
    inst: { lead: 'chip', bass: 'bassFunk', arp: 'arpChip', pad: 'padWarm', stab: 'stab', lead2: 'chipThin' },
    sections: {
      F: {
        chords: ['C', 'G'], bass: 'R...R...F...O...', drums: 'fanfare', crash: true, pad: true,
        lead: ['C5:2 C5:1 C5:1 G5:4 E5:2 G5:2 C6:4', 'B5:2 C6:2 D6:2 B5:2 C6:8'], harmony: -5,
      },
      A: {
        chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm7', 'G'],
        bass: 'R..R..O.R.-.F.O.', drums: 'swingS', arp: 'eighth', pad: true, stab: '....x.......x...',
        lead: [
          'E5:4 G5:4 C6:4 G5:4', 'A5:6 G5:2 E5:4 C5:4', 'F5:4 A5:4 C6:4 A5:4', 'G5:6 B5:2 D6:4 B5:4',
          'E5:4 G5:4 C6:4 E6:4', 'C6:6 B5:2 A5:4 E5:4', 'F5:4 A5:4 C6:4 D6:4', 'B5:8 G5:8',
        ],
      },
      B: {
        chords: ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'],
        bass: 'R.R.O.R.R.R.O.F.', drums: 'swingS', arp: 'up', pad: true, fill: 'fillLight',
      },
    },
    order: ['F', 'A', 'B'], loopFrom: 1,
  },
};

// Canciones de carrera: una por circuito; los mundos nuevos usan las de su mundo y luego todas.
export const RACE_SONGS = ['diagonal', 'puentes', 'cerro', 'costanera', 'collao', 'laguna', 'puerto', 'ascensor', 'feria', 'olas', 'mercado', 'lianas', 'neon', 'nieve'];
const BY_CIRCUIT = {
  centro: 'diagonal', puentes: 'puentes', cerro: 'cerro', pascualas: 'costanera', collao: 'collao', sanpedro: 'laguna',
  puerto: 'puerto', cerros: 'ascensor', almendral: 'feria', playa: 'olas', pueblo: 'mercado', selva: 'lianas',
};
const BY_WORLD = { valpo: ['puerto', 'ascensor', 'feria'], isla: ['olas', 'mercado', 'lianas'], tokyo: ['neon'], tokio: ['neon'], nieve: ['nieve'], snow: ['nieve'] };

export function songForCircuit(id, index = 0, world = null) {
  if (BY_CIRCUIT[id]) return BY_CIRCUIT[id];
  const w = BY_WORLD[world];
  if (w) return w[Math.abs(index) % w.length];
  return RACE_SONGS[Math.abs(index) % RACE_SONGS.length];
}
