import fs from 'fs';
const [,, url, out, y, wait='1500', hover=''] = process.argv;
const list = await (await fetch('http://127.0.0.1:9333/json/new?about:blank',{method:'PUT'})).json();
const ws = new WebSocket(list.webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0;const pend=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m.result);pend.delete(m.id)}};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
await send('Emulation.setDeviceMetricsOverride',{width:1440,height:760,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url});await sleep(800);
if(y){await send('Runtime.evaluate',{expression:`scrollTo(0,${y})`});}
await sleep(+wait);
if(hover){await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:+hover.split(',')[0],y:+hover.split(',')[1]});await sleep(300)}
const r=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync(out,Buffer.from(r.data,'base64'));
const ev=await send('Runtime.evaluate',{expression:`JSON.stringify({st:stack.scrollTop,y:scrollY})`});console.log(ev.result.value);
process.exit(0);
