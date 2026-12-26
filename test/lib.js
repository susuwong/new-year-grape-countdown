const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const CSP="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'";
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
exports.open=async(root,o={})=>{
  const s=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'x','content-security-policy':CSP});r.end(fs.readFileSync(f))}).listen(0);
  const b=await chromium.launch({args:['--autoplay-policy=user-gesture-required']});
  const c=await b.newContext({viewport:o.vp||{width:390,height:844},deviceScaleFactor:o.dpr||1,timezoneId:o.tz||'Asia/Shanghai',hasTouch:true,reducedMotion:o.rm?'reduce':null});
  const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(String(e)));p.on('console',m=>m.type()==='error'&&!/favicon/.test(m.location().url)&&err.push(m.text()));
  await p.addInitScript(({start,frozen,xhs})=>{const real=Date.now,b0=real();window.__off=start-b0;window.__fix=frozen?start:null;Date.now=()=>window.__fix!==null?window.__fix:real()+window.__off;
    window.__calls=[];if(xhs)window.xhs={miniTool:{getWindowInfo:async()=>xhs,setKeepScreenOn:async a=>{window.__calls.push(['awake',a.keepScreenOn])},vibrateShort:async a=>{window.__calls.push(['vib',Date.now()])}}};
    const A=window.AudioContext;window.__osc=[];if(A){const f=A.prototype.createOscillator;A.prototype.createOscillator=function(){const n=f.call(this),st=n.start.bind(n),c=this;n.start=t=>{window.__osc.push([Date.now()+(t-c.currentTime)*1000,n.frequency.value]);st(t)};return n}}
  },{start:o.start,frozen:!!o.frozen,xhs:o.xhs||null});
  await p.goto('http://localhost:'+s.address().port+'/');
  const at=async t=>{await p.evaluate(t=>new Promise(r=>{window.__fix=t;requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))}),t)};
  return{p,err,at,close:async()=>{await b.close();s.close()}};
};
exports.T=Date.parse('2027-01-01T00:00:00+08:00');
