/**
 * Capture finale stepC.html — rendu réel + effets (brume/bloom/grain).
 * Desktop 1440×900 + mobile 390×844, à 0/14/28/42/56/70/84/100 %.
 * Par frame : couverture train (pixels réels), écart-type zone sombre, fraction noire.
 * Sortie : captures/etape-c/final/
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), 'final');
mkdirSync(OUT_DIR, { recursive: true });
const BASE_URL = 'http://localhost:5174/stepC.html';
const SCROLL_T = [0, 0.14, 0.28, 0.42, 0.56, 0.70, 0.84, 1.0];

async function shoot(width, height, label) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl','--use-gl=swiftshader','--enable-accelerated-2d-canvas','--no-sandbox','--disable-dev-shm-usage'],
  });
  const page = await (await browser.newContext({ viewport:{width,height}, deviceScaleFactor:1 })).newPage();
  page.setDefaultTimeout(180000);
  const diag = [], errs = [];
  page.on('console', m => { const t=m.text(); if(m.type()==='error') errs.push(t.slice(0,140)); if(/CAM-TEST|TUBE|VIO|SPLINE/.test(t)) diag.push(t); });
  page.on('pageerror', e => errs.push('PAGEERR: '+e.message.slice(0,140)));
  console.log(`\n[${label}] ${width}×${height}`);
  await page.goto(BASE_URL, { waitUntil:'domcontentloaded' });
  try { await page.waitForFunction(()=>window.__trainCoverage&&window.__trainCoverage()!=null,{timeout:180000,polling:1000}); }
  catch { console.log('  [warn] train non prêt'); }
  await page.waitForTimeout(2500);
  for (const st of SCROLL_T) {
    await page.evaluate((f)=>{ const d=document.getElementById('scroll-driver');
      const h=d.getBoundingClientRect().height-window.innerHeight;
      window.scrollTo({top:Math.round(h*f),behavior:'instant'}); }, st);
    await page.waitForTimeout(1200);
    const m = await page.evaluate(()=>({ cov: window.__trainCoverage(), st: window.__frameStats() }));
    const pct = String(Math.round(st*100)).padStart(3,'0');
    await page.screenshot({ path: join(OUT_DIR, `${label}_t${pct}.png`), type:'png', timeout:180000 });
    const c=m.cov, s=m.st;
    console.log(`  t=${pct}%  train=${(c.area*100).toFixed(0)}% (l${(c.w*100).toFixed(0)}/h${(c.h*100).toFixed(0)})  noir=${(s.blackFrac*100).toFixed(0)}%  σuni=${s.flatStd.toFixed(1)}(µ${s.flatMean.toFixed(0)})  σsombre=${s.darkStd.toFixed(1)}`);
  }
  console.log('  DIAG:', diag.filter(d=>/CAM-TEST|TUBE/.test(d)).join(' | ') || '(—)');
  console.log('  ERREURS:', errs.length ? errs.join(' ; ') : 'console propre ✓');
  await browser.close();
}

await shoot(1440, 900, 'desktop');
await shoot(390,  844, 'mobile');
console.log('\nFait.');
