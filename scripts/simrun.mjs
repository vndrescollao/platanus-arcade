// Carrera acelerada con piloto automático: mide tiempos, choques, vida y errores.
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [circ = '0', laps = '1', speed = '6', players = '1'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errs = [];
p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + e.stack.split('\n')[1]));
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:3001/?quick');
await p.waitForFunction(() => window.__turbo && window.__turbo.scene === 'select');
await p.evaluate(([c, l, s, pl]) => { const st = window.__turbo.state; st.players = +pl; st.laps = +l; st.circuit = ['centro', 'puentes', 'cerro'][+c]; st.test = { autopilot: true, speed: +s, seed: 7 }; }, [circ, laps, speed, players]);
await p.keyboard.down('Enter'); await p.waitForTimeout(100); await p.keyboard.up('Enter');
await p.waitForFunction(() => window.__turbo.race && window.__turbo.race.sim, null, { timeout: 60000 });
await p.evaluate(() => { const sim = window.__turbo.race.sim; const em = sim.emit.bind(sim); window.__ev = {}; sim.emit = (e) => { const key = e.type + (e.k ? ':' + e.k.char.id : ''); window.__ev[key] = (window.__ev[key] || 0) + 1; em(e); }; });
const t0 = Date.now();
let last = '';
while (Date.now() - t0 < 300000) {
  await p.waitForTimeout(3000);
  const st = await p.evaluate(() => { const r = window.__turbo.race; if (!r) return { done: true, scene: window.__turbo.scene };
    return { t: r.sim.raceTime.toFixed(0), ks: r.sim.karts.map((k) => k.char.id.slice(0, 4) + ' L' + k.lap + ' p' + k.prog.toFixed(0) + ' v' + Math.hypot(k.vx, k.vy).toFixed(0) + ' hp' + k.hp.toFixed(0)).join(' | ') }; });
  if (st.done) break;
  last = st.t + ' ' + st.ks; console.log(last);
}
const res = await p.evaluate(() => ({ results: (window.__turbo.results || []).map((r) => r.name + ' ' + r.time.toFixed(1) + (r.estimated ? '~' : '') + ' best' + (isFinite(r.best) ? r.best.toFixed(1) : '-')), ev: window.__ev }));
console.log(JSON.stringify(res, null, 0));
console.log(errs.join('\n'));
await b.close();
