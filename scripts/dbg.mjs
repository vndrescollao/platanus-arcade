import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('pageerror', (e) => console.log('PAGEERR ' + e.message));
await p.goto('http://localhost:3001/?quick');
await p.waitForFunction(() => window.__turbo && window.__turbo.scene === 'select');
await p.keyboard.down('Enter'); await p.waitForTimeout(100); await p.keyboard.up('Enter');
await p.waitForFunction(() => window.__turbo.race && window.__turbo.race.sim);
await p.keyboard.down('KeyW');
for (let i = 0; i < 16; i++) {
  await p.waitForTimeout(600);
  console.log(await p.evaluate(() => { const r = window.__turbo.race, k = r.humans[0], t = r.track;
    return [r.sim.phase, r.sim.raceTime.toFixed(1), k.x.toFixed(1), k.y.toFixed(1), (k.h*57.3).toFixed(0), Math.hypot(k.vx,k.vy).toFixed(1), 'surf', t.surf(k.x,k.y), 'hp', k.hp.toFixed(0), 'spin', k.spinT.toFixed(2), 'stall', k.stallT.toFixed(2), 'fall', k.fallT.toFixed(2), 'prog', k.prog.toFixed(0)].join(' '); }));
}
await b.close();
