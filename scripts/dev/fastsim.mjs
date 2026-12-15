// Simulación directa (sin dibujar) con todos en piloto automático: detecta atascos y tiempos.
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [circ = '0', laps = '3', diff = '1', wear = '1', seed = '7', players = '1'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('pageerror', (e) => console.log('PAGEERR ' + e.message + ' ' + e.stack.split('\n').slice(1, 3).join(' ')));
await p.addInitScript((e) => { globalThis.__exp = JSON.parse(e || '{}'); }, process.env.EXP || '{}');
await p.goto('http://localhost:3001/?quick');
await p.waitForFunction(() => window.__turbo && window.__turbo.scene === 'select');
await p.evaluate(([c, l, d, w, s, pl]) => { const st = window.__turbo.state; st.players = +pl; st.laps = +l; st.difficulty = +d; st.wear = w === '1'; st.circuit = isNaN(+c) ? c : ['centro', 'puentes', 'cerro', 'puerto', 'cerros'][+c]; st.test = { autopilot: true, speed: 1, seed: +s }; }, [circ, laps, diff, wear, seed, players]);
await p.keyboard.down('Enter'); await p.waitForTimeout(100); await p.keyboard.up('Enter');
await p.waitForFunction(() => window.__turbo.race && window.__turbo.race.sim, null, { timeout: 60000 });
const out = await p.evaluate(() => {
  const r = window.__turbo.race; r.paused = true; const sim = r.sim; const dt = 1 / 120;
  const ev = {}; const em = sim.emit.bind(sim); sim.emit = (e) => { ev[e.type] = (ev[e.type] || 0) + 1; em(e); };
  let n = 0; const t0 = performance.now();
  while (sim.phase !== 'done' && n < 120 * 900) {
    const ctr = []; for (const k of r.humans) ctr[k.pIdx] = k.finished ? { steer: 0, throttle: 0 } : sim.aiControl(k, dt, k.prog);
    sim.step(dt, ctr); sim.events.length = 0; n++;
  }
  return { ms: (performance.now() - t0).toFixed(0), simT: sim.raceTime.toFixed(1), len: sim.track.length.toFixed(0), laps: sim.laps, phase: sim.phase,
    res: sim.finishOrder.map((k) => k.char.id + ' ' + k.finishTime.toFixed(1) + (k.estimated ? '~' : '') + ' hp' + k.hp.toFixed(0) + ' lap' + (isFinite(k.bestLap) ? k.bestLap.toFixed(1) : '-')),
    rescues: sim.stats.rescues, trapped: sim.stats.trapped, ev };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
