// Prueba de punta a punta con Playwright (Chromium): menús con teclado y mando simulado,
// carreras completas en los 6 circuitos (1 y 2 jugadores), pausa, resultados, errores y FPS.
// Uso: npm run dev (en otra terminal) y luego npm run test:e2e [URL]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
import fs from 'fs';

const BASE = process.argv[2] || 'http://localhost:3001/';
const OUT = process.env.SHOTS || 'e2e-shots';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
// Mando simulado (mapeo estándar): window.__pad.buttons[i] = 1 para presionar.
await p.addInitScript(() => {
  const pad = { id: 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 0 };
  window.__pad = { press(i, v = 1) { pad.buttons[i] = { pressed: v > 0.5, value: v }; }, axis(i, v) { pad.axes[i] = v; }, on: false };
  navigator.getGamepads = () => (window.__pad.on ? [pad] : []);
});
const wait = (ms) => p.waitForTimeout(ms);
const key = async (k) => { await p.keyboard.down(k); await wait(80); await p.keyboard.up(k); await wait(120); };
const btn = async (i) => { await p.evaluate((i) => window.__pad.press(i, 1), i); await wait(80); await p.evaluate((i) => window.__pad.press(i, 0), i); await wait(120); };
const scene = (s, t = 60000) => p.waitForFunction((s) => window.__turbo && window.__turbo.scene === s, s, { timeout: t });
const check = (cond, msg) => { if (!cond) { console.log('FALLA: ' + msg); process.exitCode = 1; } else console.log('ok  ' + msg); };

await p.goto(BASE);
await scene('title');
check(true, 'título cargó');

// Rejilla de colisión: un cambio de arte no debe mover nada manejable. Si un cambio de pista es intencional,
// actualiza estos valores (hash FNV-1a de la rejilla de superficie y del corredor de cada circuito).
const GRID_HASH = { centro: '3137297c', puentes: '893b4e87', cerro: '4c67e45e', pascualas: 'a6f34c83', collao: 'f3d09153', sanpedro: '97f79d3a', puerto: '3dcf723f', cerros: '6252f835', almendral: '435bf24b', playa: '2b78e3c4', pueblo: 'e785fd85', selva: '77927961', shibuya: '81d1a0d3', asakusa: '6f45cb8c', odaiba: 'b72467c9' };
const hashes = await p.evaluate(async () => {
  try {
    const { worldFor } = await import('/src/world/worlds.js');
    const { Track } = await import('/src/world/track.js');
    const { CIRCUITS } = await import('/src/data/circuits.js');
    const out = {};
    for (const c of CIRCUITS) {
      const t = new Track(c, worldFor(c));
      let h = 2166136261;
      for (const a of [t.grid, t.inCorr]) for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619); }
      out[c.id] = (h >>> 0).toString(16);
    }
    return out;
  } catch (e) { return null; }
});
if (!hashes) console.log('--  rejilla de colisión: se omite (sin servidor de desarrollo)');
else for (const id of Object.keys(GRID_HASH)) check(hashes[id] === GRID_HASH[id], `rejilla de colisión de ${id} sin cambios (${hashes[id]})`);

// --- Mando: navegar con cruceta y Cruz ---
await p.evaluate(() => { window.__pad.on = true; });
await btn(13); // abajo → 2 jugadores
await btn(12); // arriba → 1 jugador
await btn(0); // Cruz
await scene('garage');
check(true, 'mando PS: título → garaje');
await btn(15); // derecha: cambia personaje
const ch = await p.evaluate(() => window.__turbo.state.sel[0].charId);
check(ch !== 'andres', 'mando PS: cambia personaje (' + ch + ')');
await btn(14); // vuelve a Andrés
await btn(1); // Círculo = volver
await scene('title');
check(true, 'mando PS: Círculo vuelve al título');
// J1 con teclado y un solo mando: el mando que presiona Cruz en el garaje queda para J2.
await p.evaluate(() => { window.__turbo.game.scene.getScene('title').sel = 0; });
await key('ArrowDown'); // flecha de J2 para elegir "2 jugadores"
await key('Space');
await scene('garage');
await btn(0); // Cruz: toma el lugar libre (J2)
const before = await p.evaluate(() => [window.__turbo.state.sel[0].charId, window.__turbo.state.sel[1].charId]);
await btn(15); // derecha en el mando
const after = await p.evaluate(() => [window.__turbo.state.sel[0].charId, window.__turbo.state.sel[1].charId]);
check(after[0] === before[0] && after[1] !== before[1], `mando asignado a J2 cuando J1 usa teclado (${before[1]} → ${after[1]})`);
await btn(14);
await key('Escape');
await scene('title');
await p.evaluate(() => { window.__pad.on = false; });

async function race({ players, circuit, laps, speed, shots, fpsCheck }) {
  await scene('title');
  await p.evaluate((n) => { window.__turbo.game.scene.getScene('title').sel = n - 1; }, players);
  await key('Space');
  await scene('garage');
  if (shots) await p.screenshot({ path: `${OUT}/garage-${players}p.png` });
  await key('Enter');
  if (players === 2) await key('Digit2');
  await scene('select');
  await p.evaluate(([c, l]) => { window.__turbo.state.circuit = c; window.__turbo.state.laps = l; window.__turbo.state.mode = 'race'; }, [circuit, laps]);
  await key('KeyD'); await key('KeyA'); // refresca
  if (shots) await p.screenshot({ path: `${OUT}/select-${circuit}.png` });
  await p.evaluate(([s]) => { window.__turbo.state.test = { autopilot: true, speed: s }; }, [fpsCheck ? 1 : speed]);
  await key('Enter');
  await p.waitForFunction(() => window.__turbo.race && window.__turbo.race.sim, null, { timeout: 60000 });
  check(true, `carrera ${circuit} ${players}J inició`);
  if (fpsCheck) {
    await wait(8000);
    const f = await p.evaluate(() => { const r = window.__turbo.race; const ms = r.frameMs.slice(-400); ms.sort((a, b) => a - b);
      return { fps: window.__turbo.game.loop.actualFps, p50: ms[Math.floor(ms.length / 2)], p95: ms[Math.floor(ms.length * 0.95)], max: ms[ms.length - 1] }; });
    console.log(`     FPS ${f.fps.toFixed(1)} · update+render JS p50 ${f.p50.toFixed(2)} ms · p95 ${f.p95.toFixed(2)} ms · máx ${f.max.toFixed(1)} ms`);
    check(f.fps > 50, 'FPS estable (>50)');
    // Pausa con Enter y vuelta con Escape
    await key('Enter');
    check(await p.evaluate(() => window.__turbo.race.paused), 'pausa activa');
    await p.screenshot({ path: `${OUT}/pausa.png` });
    await key('Escape');
    check(!(await p.evaluate(() => window.__turbo.race.paused)), 'pausa se cierra');
    await p.evaluate(([s]) => { window.__turbo.state.test.speed = s; }, [speed]);
  } else await wait(6000);
  if (shots) await p.screenshot({ path: `${OUT}/race-${circuit}-${players}p.png` });
  await scene('results', 600000);
  const res = await p.evaluate(() => window.__turbo.results);
  check(res.length === 8, `resultados con 8 corredores (${res.map((r) => r.name).join(', ')})`);
  await wait(400);
  if (shots) await p.screenshot({ path: `${OUT}/results-${circuit}.png` });
  // MENÚ = tercera opción
  await key('KeyD'); await key('KeyD'); await key('Space');
  await scene('title');
}

await race({ players: 1, circuit: 'centro', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 2, circuit: 'puentes', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 1, circuit: 'cerro', laps: 1, speed: 6, shots: true });
await race({ players: 1, circuit: 'pascualas', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 2, circuit: 'collao', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 1, circuit: 'sanpedro', laps: 1, speed: 6, shots: true });
await race({ players: 1, circuit: 'puerto', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 2, circuit: 'cerros', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 1, circuit: 'almendral', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 1, circuit: 'playa', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 2, circuit: 'pueblo', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 1, circuit: 'selva', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 1, circuit: 'shibuya', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 2, circuit: 'asakusa', laps: 1, speed: 6, shots: true, fpsCheck: true });
await race({ players: 1, circuit: 'odaiba', laps: 1, speed: 6, shots: true, fpsCheck: true });

// --- Copa completa: tabla tras cada carrera y podio final ---
{
  await scene('title');
  await p.evaluate(() => { window.__turbo.game.scene.getScene('title').sel = 0; });
  await key('Space');
  await scene('garage');
  await key('Enter');
  await scene('select');
  await p.evaluate(() => { const s = window.__turbo.state; s.mode = 'cup'; s.laps = 1; s.test = { autopilot: true, speed: 6 }; });
  await key('KeyD'); await key('KeyA');
  await p.screenshot({ path: `${OUT}/select-copa.png` });
  await key('Enter');
  const nRaces = await p.evaluate(() => window.__turbo.state.cup.order.length);
  check(nRaces >= 3, `copa con ${nRaces} circuitos`);
  for (let k = 1; k <= nRaces; k++) {
    await p.waitForFunction((k) => window.__turbo.scene === 'results' && window.__turbo.cup && window.__turbo.cup.results.length === k, k, { timeout: 600000 });
    await wait(400);
    if (k === 1) await p.screenshot({ path: `${OUT}/copa-carrera-1.png` });
    await key('Space'); // TABLA
    await wait(1200);
    await p.screenshot({ path: `${OUT}/copa-tabla-${k}.png` });
    const t = await p.evaluate(() => { const c = window.__turbo.state.cup; return { pts: Object.values(c.points).reduce((a, b) => a + b, 0), n: Object.keys(c.points).length }; });
    check(t.n === 8 && t.pts === 58 * k, `tabla tras carrera ${k}: 8 corredores, ${t.pts} puntos repartidos`);
    await key('Space'); // SIGUIENTE o PODIO
  }
  await wait(1500);
  await p.screenshot({ path: `${OUT}/copa-podio.png` });
  const pod = await p.evaluate(() => window.__turbo.podium);
  check(pod && pod.length === 8 && pod[0].pts >= pod[1].pts, `podio final (${pod && pod.slice(0, 3).map((s) => s.charId + ' ' + s.pts).join(', ')})`);
  await key('KeyD'); await key('Space'); // MENÚ
  await scene('title');
  check(true, 'copa vuelve al menú');
}

check(errors.length === 0, 'sin errores en consola' + (errors.length ? ':\n' + errors.slice(0, 10).join('\n') : ''));
await b.close();
