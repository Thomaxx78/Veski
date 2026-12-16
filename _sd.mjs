import { chromium } from 'playwright';
const b=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=swiftshader','--no-sandbox','--disable-dev-shm-usage']});
const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
p.setDefaultTimeout(150000);
const logs=[],errs=[];
p.on('console',m=>{const t=m.text();if(m.type()==='error')errs.push(t.slice(0,160));if(/VERT0|DBG|STATION/.test(t))logs.push(t);});
p.on('pageerror',e=>errs.push('PE:'+e.message.slice(0,160)));
await p.goto('http://localhost:5174/stepD.html',{waitUntil:'domcontentloaded'});
try{await p.waitForFunction(()=>window.__renderInfo,{timeout:150000,polling:1000});}catch{}
await p.waitForTimeout(1500);
console.log('RINFO',JSON.stringify(await p.evaluate(()=>window.__renderInfo())));
console.log('LOGS',logs.join(' | '));
console.log('ERRS',errs.length?errs.join(';'):'propre');
await b.close();
