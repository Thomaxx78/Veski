/** Vérif rapide : console propre, collision, + frames clés pour contrôle visuel.
 * Sortie : captures/etape-c/verify/ */
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'verify');
mkdirSync(OUT, { recursive: true });
const URL = 'http://localhost:5174/stepC.html';

async function run(w, h, label, positions) {
  const b = await chromium.launch({ headless:true, args:['--enable-webgl','--use-gl=swiftshader','--no-sandbox','--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor:1 })).newPage();
  p.setDefaultTimeout(180000);
  const errs = [], diag = [];
  p.on('console', m => { const t=m.text(); if(m.type()==='error') errs.push(t.slice(0,160)); if(/SPLINE|CAM-TEST|TUBE|VIO|OUT|DIAG/.test(t)) diag.push(t); });
  p.on('pageerror', e => errs.push('PAGEERR: '+e.message.slice(0,160)));
  console.log(`\n[${label}] ${w}×${h}`);
  await p.goto(URL, { waitUntil:'domcontentloaded' });
  try { await p.waitForFunction(()=>window.__trainCoverage&&window.__trainCoverage()!=null,{timeout:180000,polling:1000}); } catch { console.log('  [warn] train non prêt'); }
  await p.waitForTimeout(2500);
  for (const st of positions) {
    await p.evaluate(f=>{ const d=document.getElementById('scroll-driver'); const hh=d.getBoundingClientRect().height-window.innerHeight; window.scrollTo({top:Math.round(hh*f),behavior:'instant'}); }, st);
    await p.waitForTimeout(1200);
    const cov = await p.evaluate(()=>window.__trainCoverage());
    const pct = String(Math.round(st*100)).padStart(3,'0');
    await p.screenshot({ path: join(OUT, `${label}_t${pct}.png`), type:'png', timeout:180000 });
    console.log(`  t=${pct}%  aire=${(cov.area*100).toFixed(0)}%  largeur=${(cov.w*100).toFixed(0)}%  hauteur=${(cov.h*100).toFixed(0)}%`);
  }
  console.log('  DIAG:', diag.join(' | ') || '(aucun)');
  console.log('  ERREURS:', errs.length ? '\n   '+errs.join('\n   ') : 'console propre ✓');
  await b.close();
}

await run(1440, 900, 'desktop', [0.28, 0.56, 1.0]);
await run(390,  844, 'mobile',  [0.56, 1.0]);
console.log('\nFait.');
