/**
 * Capture debug (?debug=1) de stepC.html — desktop 1440×900, à 28/56/100%.
 * Sortie : captures/etape-c/debug/
 * Usage : node captures/etape-c/debug_capture.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), 'debug');
mkdirSync(OUT_DIR, { recursive: true });

const BASE_URL = 'http://localhost:5174/stepC.html?debug=1';
const SCROLL_T = [0.28, 0.56, 1.0];

const browser = await chromium.launch({
  headless: true,
  args: ['--enable-webgl', '--use-gl=swiftshader', '--enable-accelerated-2d-canvas',
         '--no-sandbox', '--disable-dev-shm-usage'],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('console', msg => { if (msg.type() === 'error') console.log(`  [err] ${msg.text().slice(0,140)}`); });

console.log('[debug] 1440×900');
await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
try {
  await page.waitForFunction(() => document.getElementById('loader')?.classList.contains('hidden'), { timeout: 60000 });
} catch { console.log('  [warn] loader non masqué en 60s'); }
await page.waitForTimeout(2000);

for (const st of SCROLL_T) {
  await page.evaluate((fraction) => {
    const driver = document.getElementById('scroll-driver');
    const h = driver.getBoundingClientRect().height - window.innerHeight;
    window.scrollTo({ top: Math.round(h * fraction), behavior: 'instant' });
  }, st);
  await page.waitForTimeout(900);
  const pct = String(Math.round(st * 100)).padStart(3, '0');
  const path = join(OUT_DIR, `debug_t${pct}.png`);
  await page.screenshot({ path, type: 'png' });
  console.log(`  ✓ t=${st.toFixed(2)} → ${path}`);
}
await browser.close();
console.log('Fait.');
