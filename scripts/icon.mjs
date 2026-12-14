// Genera build/icon.png (1024x1024, fondo transparente) desde scripts/icon.html.
// Uso: npm run dev (en otra terminal) y luego node scripts/icon.mjs http://localhost:3001
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:3001';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
await p.goto(`${base}/scripts/icon.html`);
await p.waitForFunction('window.done');
await p.locator('#c').screenshot({ path: 'build/icon.png', omitBackground: true });
await b.close();
