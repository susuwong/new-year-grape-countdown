const {open,T}=require('./lib');(async()=>{
// 1) 真实跨年：从 T-64s 起实时走到 +40s
const real=async()=>{const h=await open('../dist',{start:T-64000,xhs:{menuButtons:{},safeArea:{top:0}}});await h.p.waitForTimeout(1000);await h.p.touchscreen.tap(195,400);
 const t0=Date.now();const seen=[];let last='';while(Date.now()-t0<104000){const r=await h.p.evaluate(()=>[Date.now(),document.getElementById('timer').textContent]);if(r[1]!==last){last=r[1];seen.push([((r[0]-T)/1000).toFixed(2),last])}await h.p.waitForTimeout(40)}
 const o=await h.p.evaluate(()=>[window.__osc,window.__calls]);const bells=o[0].filter(a=>Math.abs(a[1]-196)<.1).map(a=>((a[0]-T)/1000).toFixed(3));const fps=await h.p.evaluate(()=>new Promise(r=>{let n=0,s=performance.now();(function f(){n++;performance.now()-s<1000?requestAnimationFrame(f):r(n)})()}));
 console.log('REAL',JSON.stringify(seen),'\nbells',bells.join(' '),'others',JSON.stringify([...new Set(o[0].filter(a=>a[1]>=523).map(a=>((a[0]-T)/1000).toFixed(1)))]),'\ncalls',JSON.stringify(o[1].map(c=>c[0]=='vib'?((c[1]-T)/1000).toFixed(2):c)),'fps',fps,h.err);await h.close()};
// 2) 预演：点两下开始，快进，返回，再来一次走完
const prev=async()=>{const h=await open('../dist',{start:T-432e6});const p=h.p;const st=()=>p.evaluate(()=>['hint-play','hint-skip','hint-sound','back','clock','bunch','finale'].filter(i=>getComputedStyle(document.getElementById(i)).display!=='none').join());
 await p.waitForTimeout(1500);console.log('PRE0',await st());await p.touchscreen.tap(195,320);await p.waitForTimeout(700);console.log('tap1',await st());
 await p.touchscreen.tap(195,320);await p.waitForTimeout(1500);console.log('tap2',await st());await p.touchscreen.tap(195,320);await p.waitForTimeout(2500);console.log('skip',await st());
 await p.touchscreen.tap(60,30);await p.waitForTimeout(700);console.log('back',await st());
 await p.touchscreen.tap(195,320);await p.waitForTimeout(600);await p.touchscreen.tap(195,320);await p.waitForTimeout(600);await p.touchscreen.tap(195,320);await p.waitForTimeout(58000);console.log('end',await st(),'bells',await p.evaluate(()=>window.__osc.filter(a=>Math.abs(a[1]-196)<.1).length));await p.touchscreen.tap(60,30);await p.waitForTimeout(500);console.log('back',await st(),h.err);await h.close()};
// 3) 中途进入、元旦当天、过完元旦、切后台
const mid=async()=>{const h=await open('../dist',{start:T+10500});await h.p.waitForTimeout(300);await h.p.touchscreen.tap(195,300);const t=()=>h.p.evaluate(()=>document.getElementById('timer').textContent);console.log('MID',await t());await h.p.waitForTimeout(3500);console.log('bells after late entry',await h.p.evaluate(T=>window.__osc.filter(a=>Math.abs(a[1]-196)<.1).map(a=>((a[0]-T)/1000).toFixed(2)),T));
 for(const d of [3600*5,86400-1,86400+5]){await h.at(T+d*1000);await h.at(T+d*1000+500);console.log(d,await t())}console.log(h.err);await h.close();
 for(const tz of ['Europe/Madrid','America/New_York']){const k=await open('../dist',{start:Date.parse('2026-12-31T12:00:00Z'),tz});await k.p.waitForTimeout(300);console.log(tz,await k.p.evaluate(()=>document.getElementById('timer').textContent));await k.close()}
 const q=await open('../dist',{start:T-432e6,rm:true});await q.p.waitForTimeout(800);console.log('RM',q.err);await q.close()};
await Promise.all([real(),prev(),mid()])})()
