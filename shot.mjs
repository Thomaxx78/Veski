// Usage: node shot.mjs "<path-with-query>" out.png [w] [h] [waitFlag]
import { chromium } from 'playwright';
const [,, rel, out, wArg, hArg] = process.argv;
const W = +(wArg||1440), H = +(hArg||900);
const b = await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=swiftshader','--no-sandbox','--disable-dev-shm-usage','--ignore-gpu-blocklist']});
const p = await (await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1})).newPage();
p.setDefaultTimeout(180000);
const errs=[], logs=[];
p.on('console',m=>{const t=m.text();if(m.type()==='error')errs.push(t.slice(0,180));if(/\[[A-Z]/.test(t))logs.push(t.slice(0,180));});
p.on('pageerror',e=>errs.push('PE:'+e.message.slice(0,180)));
await p.goto('http://localhost:5174/'+rel,{waitUntil:'domcontentloaded'});
try{ await p.waitForFunction(()=>window.__ready===true,{timeout:180000,polling:500}); }
catch{ console.log('TIMEOUT waiting __ready'); }
await p.waitForTimeout(1200);
let meta=null; try{ meta=await p.evaluate(()=>window.__meta||null);}catch{}
await p.screenshot({path:out});
if(meta) console.log('META '+JSON.stringify(meta));
if(logs.length) console.log('LOGS '+logs.join(' | '));
console.log('ERRS '+(errs.length?errs.slice(0,6).join(' ;; '):'propre'));
console.log('SAVED '+out);
await b.close();
