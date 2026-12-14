import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [circ = 'centro', zx, zy] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
await p.goto('http://localhost:3001/?quick');
await p.waitForFunction(() => window.__turbo && window.__turbo.scene === 'select');
await p.evaluate((c) => { const st = window.__turbo.state; st.circuit = c; st.laps = 3; st.test = { autopilot: true, seed: 7 }; }, circ);
await p.keyboard.down('Enter'); await p.waitForTimeout(100); await p.keyboard.up('Enter');
await p.waitForFunction(() => window.__turbo.race && window.__turbo.race.sim, null, { timeout: 60000 });
const out = await p.evaluate(([zx, zy]) => {
  const r = window.__turbo.race; r.paused = true; const sim = r.sim; const dt = 1 / 120; const t = sim.track;
  const trail = new Map(); let n = 0; const evs = [];
  const em = sim.emit.bind(sim); sim.emit = (e) => { if (e.k) { const tr = trail.get(e.k) || []; tr.push('EV ' + e.type); trail.set(e.k, tr); } em(e); };
  while (sim.phase !== 'done' && n < 120 * 300) {
    const ctr = []; for (const k of r.humans) ctr[k.pIdx] = sim.aiControl(k, dt, k.prog);
    const before = sim.stats.rescues.length;
    sim.step(dt, ctr); sim.events.length = 0; n++;
    if (n % 12 === 0) for (const k of sim.karts) { const tr = trail.get(k) || []; tr.push([k.x.toFixed(1), k.y.toFixed(1), (k.h * 57.3).toFixed(0), Math.hypot(k.vx, k.vy).toFixed(1), 'z' + k.z.toFixed(1), k.air ? 'AIR' : '', k.glide ? 'GL' : '', 's' + t.surf(k.x, k.y), 'S' + k.s.toFixed(0), 'safe' + k.lastSafeS.toFixed(0)].join(' ')); if (tr.length > 70) tr.shift(); trail.set(k, tr); }
    if (sim.stats.rescues.length > before) { const rs = sim.stats.rescues[sim.stats.rescues.length - 1]; if (Math.hypot(rs[0] - zx, rs[1] - zy) < 40) { const k = sim.karts.find((q) => q.char.id === rs[2]); return { rs, trail: trail.get(k) }; } }
  }
  return 'none';
}, [+zx, +zy]);
console.log(JSON.stringify(out, null, 0).replace(/","/g, '"\n"'));
await b.close();
