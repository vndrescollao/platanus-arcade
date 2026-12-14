// Vuelca la rejilla de superficie alrededor de puntos (para depurar atascos).
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
import fs from 'fs';
const [circ, ...pts] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
await p.goto('http://localhost:3001/?quick');
await p.waitForFunction(() => window.__turbo && window.__turbo.scene === 'select');
await p.evaluate((c) => { window.__turbo.state.circuit = c; window.__turbo.state.test = { autopilot: true }; }, circ);
await p.keyboard.down('Enter'); await p.waitForTimeout(100); await p.keyboard.up('Enter');
await p.waitForFunction(() => window.__turbo.race && window.__turbo.race.sim, null, { timeout: 60000 });
for (const pt of pts) {
  const [x, y] = pt.split(',').map(Number);
  const url = await p.evaluate(([cx, cy]) => {
    const t = window.__turbo.race.track; const R = 70, S = 4;
    const cv = document.createElement('canvas'); cv.width = cv.height = R * 2 * S; const ctx = cv.getContext('2d');
    const col = ['#000', '#2a6a2a', '#555', '#888', '#8a6a3a', '#c8b060', '#1a4a1a', '#1a4aa0', '#d03030', '#e0e000', '#ff8800', '#ff00ff', '#300000'];
    for (let j = 0; j < R * 2; j++) for (let i = 0; i < R * 2; i++) { ctx.fillStyle = col[t.surf(cx - R + i, cy - R + j)] || '#fff'; ctx.fillRect(i * S, j * S, S, S); }
    ctx.fillStyle = '#0ff';
    for (const q of t.pts) { const X = (q[0] - cx + R) * S, Y = (q[1] - cy + R) * S; if (X >= 0 && Y >= 0 && X < R * 2 * S && Y < R * 2 * S) ctx.fillRect(X - 1, Y - 1, 3, 3); }
    ctx.fillStyle = '#f0f';
    for (const sc of t.shortcuts) for (const q of sc.p) { const X = (q[0] - cx + R) * S, Y = (q[1] - cy + R) * S; ctx.fillRect(X - 1, Y - 1, 3, 3); }
    ctx.fillStyle = '#fff'; ctx.fillRect(R * S - 3, R * S - 3, 7, 7);
    return cv.toDataURL();
  }, [x, y]);
  fs.writeFileSync(`/tmp/claude-0/shots/surf-${x}-${y}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
await b.close();
