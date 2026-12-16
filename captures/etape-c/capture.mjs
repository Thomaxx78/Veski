/**
 * Playwright capture script for stepC.html
 * Usage: node captures/etape-c/capture.mjs
 * Requires: Playwright + Chromium (npx playwright install chromium)
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const OUT_DIR = dirname(fileURLToPath(import.meta.url));
mkdirSync(OUT_DIR, { recursive: true });

const BASE_URL = 'http://localhost:5174/stepC.html';

// 8 scroll positions: positions 2–5 (index 1–4) are during the train pass
const SCROLL_T = [0, 0.14, 0.28, 0.42, 0.56, 0.70, 0.84, 1.0];

async function captureViewport(width, height, label) {
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--enable-webgl',
      '--use-gl=swiftshader',
      '--enable-accelerated-2d-canvas',
      '--no-sandbox',
      '--disable-dev-shm-usage',
    ],
  });
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();

  // Log browser console errors for debugging
  page.on('console', msg => { if (msg.type() === 'error') console.log(`  [browser-err] ${msg.text().slice(0, 120)}`); });

  console.log(`\n[${label}] viewport ${width}×${height}`);
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });

  // Wait for loader to disappear (train loaded) with generous timeout
  try {
    await page.waitForFunction(
      () => document.getElementById('loader')?.classList.contains('hidden'),
      { timeout: 60000 }
    );
  } catch {
    console.log(`  [warn] loader did not hide in 60s — proceeding anyway`);
  }
  // Extra settle: grain shader + animation frame
  await page.waitForTimeout(2000);

  for (const st of SCROLL_T) {
    // Set exact scroll position
    await page.evaluate((fraction) => {
      const driver = document.getElementById('scroll-driver');
      const h = driver.getBoundingClientRect().height - window.innerHeight;
      window.scrollTo({ top: Math.round(h * fraction), behavior: 'instant' });
    }, st);

    // Wait for scroll inertia + camera smoothing to settle
    await page.waitForTimeout(900);

    const pct = String(Math.round(st * 100)).padStart(3, '0');
    const path = join(OUT_DIR, `${label}_t${pct}.png`);
    await page.screenshot({ path, type: 'png', fullPage: false });
    console.log(`  ✓ t=${st.toFixed(2)} → ${path}`);
  }

  await browser.close();
}

await captureViewport(1440, 900, 'desktop');
await captureViewport(390,  844, 'mobile');

console.log('\nAll captures saved to captures/etape-c/');
