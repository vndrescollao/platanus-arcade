// Secuenciador de música: interpreta las canciones de songs.js con los sintetizadores de synth.js.
// Se planifica con anticipación (lookahead) para que la música no dependa de los cuadros del juego.
import { voice, drums } from './synth.js';
import { SONGS, INST, DRUMS, ARPS } from './songs.js';

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
  sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], dim: [0, 3, 6], add9: [0, 4, 7, 14], m9: [0, 3, 7, 10, 14],
};

function parseChord(name) {
  const m = /^([A-G])(#|b)?(.*)$/.exec(name);
  const pc = (NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  return { pc, iv: QUAL[m[3]] || QUAL[''] };
}

function parseNote(s) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(s);
  if (!m) return null;
  return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

function parseBar(str) {
  const out = [];
  let step = 0;
  for (const tok of str.trim().split(/\s+/)) {
    const [n, d] = tok.split(':');
    const len = Number(d) || 1;
    if (n !== '.') out.push({ step, midi: parseNote(n), len });
    step += len;
  }
  return out;
}

function vel(ch) { return ch === 'X' ? 1 : ch === 'x' ? 0.7 : ch === 'g' ? 0.38 : 0; }

// Prepara una canción (memoriza la interpretación de cada compás).
const prepared = {};
function prep(id) {
  if (prepared[id]) return prepared[id];
  const s = SONGS[id];
  const sections = {};
  for (const [k, sec] of Object.entries(s.sections)) {
    sections[k] = {
      ...sec,
      chordsP: sec.chords.map(parseChord),
      leadP: sec.lead ? sec.lead.map(parseBar) : null,
    };
  }
  prepared[id] = { ...s, id, sections };
  return prepared[id];
}

export class Sequencer {
  // out: { music (destino), rev, del, delayNode? }
  constructor(c, out, songId) {
    this.c = c; this.out = out;
    this.song = prep(songId);
    this.pos = 0; // índice en order
    this.bar = 0; // compás dentro de la sección
    this.step = 0; // semicorchea dentro del compás
    this.t = c.currentTime + 0.08;
    this.tempoMul = 1;
    this.intense = false;
    this.jump = null;
    this.firstBar = true;
    this.setDelay();
  }

  // Pasos por compás: 16 (semicorcheas) o 12 (tresillos de corchea, 12/8).
  barSteps() { return this.section().steps || this.song.steps || 16; }
  stepDur() { return 60 / (this.song.bpm * this.tempoMul) / (this.barSteps() / 4); }

  setDelay() {
    if (this.out.delayNode) this.out.delayNode.delayTime.setTargetAtTime(this.stepDur() * 3, this.c.currentTime, 0.05);
  }

  // Vuelta final: más rápido, más batería y salta al coro en el próximo compás.
  final() {
    if (this.intense) return;
    this.intense = true;
    this.tempoMul = 1.08;
    this.setDelay();
    const order = this.song.order;
    const chorus = order.lastIndexOf('B');
    if (chorus >= 0) this.jump = chorus;
  }

  section() { return this.song.sections[this.song.order[this.pos]]; }

  schedule(until) {
    while (this.t < until) {
      this.playStep(this.t);
      this.t += this.stepDur();
      this.step++;
      if (this.step >= this.barSteps()) {
        this.step = 0;
        this.bar++;
        this.firstBar = false;
        const sec = this.section();
        if (this.jump !== null) { this.pos = this.jump; this.bar = 0; this.jump = null; }
        else if (this.bar >= sec.chords.length) {
          this.bar = 0;
          this.pos++;
          if (this.pos >= this.song.order.length) this.pos = this.song.loopFrom || 0;
        }
      }
    }
  }

  playStep(t0) {
    const c = this.c, out = this.out, song = this.song, sec = this.section();
    const st = this.step, bar = this.bar;
    const sd = this.stepDur();
    const N = this.barSteps();
    const t = t0 + (N === 16 && st % 2 === 1 ? (song.swing || 0) * sd * 2 : 0);
    const chord = sec.chordsP[bar % sec.chordsP.length];
    const lastBar = bar === sec.chords.length - 1;
    const sends = { rev: out.rev, del: out.del };
    const d = out.music;
    const inst = song.inst;

    // Batería
    let pat = DRUMS[(lastBar && sec.fill && this.jump === null) ? sec.fill : sec.drums] || DRUMS.none;
    if (this.firstBar && song.order[this.pos] === 'I') pat = DRUMS[sec.drums] || DRUMS.none;
    const hit = (lane) => (pat[lane] ? vel(pat[lane][st]) : 0);
    let v;
    if ((v = hit('k'))) drums.kick(c, d, t, v);
    if ((v = hit('s'))) drums.snare(c, d, t, v, sends);
    if ((v = hit('c'))) drums.clap(c, d, t, v, sends);
    if ((v = hit('h'))) drums.hat(c, d, t, v);
    else if (this.intense && sec.drums !== 'half' && st % 2 === 1 && N === 16) drums.hat(c, d, t, 0.35);
    if ((v = hit('o'))) drums.ohat(c, d, t, v);
    if ((v = hit('sh'))) drums.shaker(c, d, t, v);
    if ((v = hit('cg'))) drums.conga(c, d, t, v, sends, 360);
    if ((v = hit('cl'))) drums.conga(c, d, t, v, sends, 240);
    if ((v = hit('gu'))) drums.guiro(c, d, t, v);
    if ((v = hit('cb'))) drums.cowbell(c, d, t, v);
    if (pat.t && pat.t[st] && pat.t[st] !== '.') drums.tom(c, d, t, 0.8, sends, [0, 190, 150, 115][Number(pat.t[st])] || 140);
    if (st === 0 && bar === 0 && sec.crash && !this.firstBar) drums.crash(c, d, t, 0.9, sends);
    if (this.intense && st === 0 && bar % 4 === 0) drums.crash(c, d, t, 0.5, sends);

    // Bajo
    const bp = sec.bass;
    if (bp) {
      const ch = bp[st];
      if (ch && ch !== '.' && ch !== '-') {
        let len = 1;
        while (st + len < N && bp[st + len] === '-') len++;
        const root = 36 + ((chord.pc - 36) % 12 + 12) % 12;
        const r = root > 45 ? root - 12 : root;
        const iv = chord.iv;
        const off = { R: 0, O: 12, F: 7, T: iv[1], S: iv[3] ?? 10, L: -5 }[ch] ?? 0;
        voice(c, d, t, r + off, sd * len * 0.92, INST[inst.bass], sends);
      }
    }

    // Colchón (acorde por compás)
    if (sec.pad && st === 0) {
      const base = 55 + ((chord.pc - 55) % 12 + 12) % 12; // raíz entre Sol3 y Fa#4
      for (const iv of chord.iv.slice(0, 4)) voice(c, d, t, base + iv, sd * N, INST[inst.pad], sends, (iv % 2 ? 0.25 : -0.25));
    }

    // Golpes de acorde
    if (sec.stab && sec.stab[st] === 'x' && inst.stab) {
      const base = 60 + ((chord.pc - 60) % 12 + 12) % 12;
      for (const iv of chord.iv.slice(0, 3)) voice(c, d, t, base + iv, sd * 1.5, INST[inst.stab], sends);
    }

    // Arpegio
    if (sec.arp) {
      const idx = ARPS[sec.arp][st % ARPS[sec.arp].length];
      if (idx >= 0) {
        const iv = chord.iv;
        const tones = [iv[0], iv[1], iv[2], iv[0] + 12, iv[1] + 12, iv[2] + 12];
        const base = 60 + ((chord.pc - 60) % 12 + 12) % 12;
        voice(c, d, t, base + tones[idx], sd * 0.9, INST[inst.arp], sends, st % 4 < 2 ? -0.3 : 0.3);
      }
    }

    // Melodía (y armonía)
    if (sec.leadP) {
      const notes = sec.leadP[bar % sec.leadP.length];
      for (const n of notes) {
        if (n.step !== st || n.midi == null) continue;
        const m = n.midi + (sec.shift || 0);
        voice(c, d, t, m, sd * n.len * 0.95, INST[inst.lead], sends);
        if ((sec.harmony || (this.intense && inst.lead2)) && inst.lead2) {
          voice(c, d, t, m + (sec.harmony || -12), sd * n.len * 0.9, INST[inst.lead2], sends, 0.35);
        }
      }
    }
  }
}

// ---------- Reproductor en tiempo real ----------
let current = null; // { id, seq, gain, timer }

export function startSong(c, bus, id) {
  if (!SONGS[id]) return;
  if (current && current.id === id) return;
  stopSong(0.5);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(1, c.currentTime + 0.15);
  gain.connect(bus.music);
  // Los envíos de reverb y eco van por gain para que el fundido también los afecte.
  const rev = c.createGain(); rev.connect(bus.rev);
  const del = c.createGain(); del.connect(bus.del);
  const seq = new Sequencer(c, { music: gain, rev, del, delayNode: bus.delayNode }, id);
  const tick = () => {
    if (c.state !== 'running') { seq.t = Math.max(seq.t, c.currentTime + 0.05); return; }
    if (seq.t < c.currentTime) seq.t = c.currentTime + 0.02; // tras un tirón largo no se amontonan notas
    seq.schedule(c.currentTime + 0.22);
  };
  const timer = setInterval(tick, 40);
  current = { id, seq, gain, rev, del, timer };
  tick();
}

export function stopSong(fade = 0.4) {
  if (!current) return;
  const { gain, rev, del, timer, seq } = current;
  clearInterval(timer);
  const c = seq.c, t = c.currentTime;
  for (const g of [gain, rev, del]) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
  }
  setTimeout(() => { gain.disconnect(); rev.disconnect(); del.disconnect(); }, (fade + 3) * 1000);
  current = null;
}

export function currentSong() { return current ? current.id : null; }
export function songFinal() { if (current) current.seq.final(); }
