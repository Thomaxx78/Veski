/**
 * Capture BLOC 1-3 de stepC.html — rendu réel (métal + reflets + lumière),
 * SANS grain/bloom/brume/cônes. Desktop 1440×900 + mobile 390×844, à 0/28/56/100%.
 * Sortie : captures/etape-c/bloc/
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), 'bloc');
mkdirSync(OUT_DIR, { recursive: true });
const BASE_URL = 'http://localhost:5174/stepC.html';
const SCROLL_T = [0, 0.28, 0.56, 1.0];

async function shoot(width, height, label) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--use-gl=swiftshader', '--enable-accelerated-2d-canvas',
           '--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await (await browser.newContext({ viewport:{width,height}, deviceScaleFactor:1 })).newPage();
  page.on('console', m => { if (m.type()==='error') console.log(`  [err] ${m.text().slice(0,140)}`); });
  console.log(`[${label}] ${width}×${height}`);
  await page.goto(BASE_URL, { waitUntil:'domcontentloaded' });
  try { await page.waitForFunction(()=>document.getElementById('loader')?.classList.contains('hidden'),{timeout:60000}); }
  catch { console.log('  [warn] loader non masqué'); }
  await page.waitForTimeout(2500);
  for (const st of SCROLL_T) {
    await page.evaluate((f)=>{ const d=document.getElementById('scroll-driver');
      const h=d.getBoundingClientRect().height-window.innerHeight;
      window.scrollTo({top:Math.round(h*f),behavior:'instant'}); }, st);
    await page.waitForTimeout(900);
    const pct = String(Math.round(st*100)).padStart(3,'0');
    const path = join(OUT_DIR, `${label}_t${pct}.png`);
    await page.screenshot({ path, type:'png' });
    console.log(`  ✓ t=${st.toFixed(2)} → ${path}`);
  }
  await browser.close();
}

await shoot(1440, 900, 'desktop');
await shoot(390,  844, 'mobile');
console.log('Fait.');
