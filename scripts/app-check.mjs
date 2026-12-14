// Prueba la app de escritorio: abre Electron, espera el juego, revisa errores y toma una captura.
// Uso: npm run build && node scripts/app-check.mjs [salida.png]
// Con APP_BIN=ruta/al/ejecutable prueba la app ya empaquetada (release/...).
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { _electron: electron } = require('playwright');
const out = process.argv[2] || 'e2e-shots/app.png';
const app = await electron.launch({ executablePath: process.env.APP_BIN || require('electron'), args: process.env.APP_BIN ? ['--no-sandbox'] : ['.', '--no-sandbox'], env: { ...process.env, TURBO_WINDOWED: '1' } });
const win = await app.firstWindow();
const errors = [];
win.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
win.on('pageerror', (e) => errors.push(e.message));
await win.waitForFunction(() => window.__turbo && window.__turbo.game.isBooted, null, { timeout: 30000 });
await win.waitForTimeout(2500);
const info = await win.evaluate(() => ({
  url: location.href,
  gamepadApi: typeof navigator.getGamepads === 'function',
  storage: (() => { try { localStorage.setItem('t', '1'); return localStorage.getItem('t') === '1'; } catch { return false; } })(),
  scenes: window.__turbo.game.scene.getScenes(true).map((s) => s.scene.key),
}));
await win.screenshot({ path: out });
console.log(JSON.stringify({ ...info, errors }, null, 1));
await app.close();
if (errors.length || !info.gamepadApi || !info.storage) process.exit(1);
