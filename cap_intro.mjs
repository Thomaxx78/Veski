// node cap_intro.mjs <outdir> <t1,t2,...> [mobile]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
const [,, outdir, tlist, mobile] = process.argv;
const ts = (tlist||'0,0.1,0.25,0.5,0.7,0.85,1').split(',').map(Number);
const MOB = mobile==='mobile';
const W = MOB?390:1440, H = MOB?844:900;
mkdirSync(outdir, {recursive:true});
const b = await chromium.launch({headless:true,args:['--use-gl=swiftshader','--no-sandbox','--disable-dev-shm-usage','--ignore-gpu-blocklist']});
const p = await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1})).newPage();
p.setDefaultTimeout(200000);
const errs=[];
p.on('console',m=>{const t=m.text();if(m.type()==='error')errs.push(t.slice(0,160));if(/\[[A-Z]/.test(t))console.log('  '+t.slice(0,140));});
p.on('pageerror',e=>errs.push('PE:'+e.message.slice(0,160)));
await p.goto('http://localhost:5174/intro.html?cap=1&hud=1',{waitUntil:'domcontentloaded'});
try{ await p.waitForFunction(()=>window.__ready===true,{timeout:200000,polling:500}); }catch{ console.log('TIMEOUT ready'); }
await p.waitForTimeout(2000);   // laisse le ciel EXR finir de charger
const tag = MOB?'m':'d';
for(const t of ts){
  await p.evaluate(tt=>window.__renderAt(tt), t);   // seek exact + 1 rendu synchrone
  await p.waitForTimeout(250);
  const st = await p.evaluate(()=>window.__state||null);
  const name = `${outdir}/${tag}_t${String(Math.round(t*100)).padStart(3,'0')}.png`;
  await p.screenshot({path:name});
  console.log(`${name}  ${JSON.stringify(st)}`);
}
console.log('ERRS '+(errs.length?[...new Set(errs)].slice(0,8).join(' ;; '):'propre'));
await b.close();
