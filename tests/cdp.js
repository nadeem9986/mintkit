// Headless-Chrome test runner: node tests/cdp.js <test-module>
const {spawn}=require('child_process');const path=require('path');const ROOT=path.resolve(__dirname,'..');const http=require('http');
const srv=http.createServer((q,r)=>{const fs=require('fs');let p=ROOT+(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]);fs.readFile(p,(e,d)=>{if(e&&!/\.[a-z0-9]+$/.test(p)){p=ROOT+'/index.html';d=fs.readFileSync(p);e=null;}if(e){r.writeHead(404);r.end();}else{const t=(p.endsWith('.js')||p.endsWith('.mjs'))?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html':p.endsWith('.pdf')?'application/pdf':'application/octet-stream';r.writeHead(200,{'content-type':t});r.end(d);}});}).listen(8765);
const ch=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=9333','--user-data-dir=/tmp/chp','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  for(let k=0;k<40;k++){try{await fetch('http://127.0.0.1:9333/json');break}catch(e){await sleep(500)}}
  const tabs=await (await fetch('http://127.0.0.1:9333/json')).json();
  const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
  let id=0;const pend={};const logs=[];
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id];}else if(d.method==='Runtime.exceptionThrown')logs.push('EXC '+JSON.stringify(d.params.exceptionDetails.exception&&d.params.exceptionDetails.exception.description||d.params.exceptionDetails.text));else if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error')logs.push('CONSOLE '+d.params.args.map(a=>a.value||a.description).join(' '));};
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
  await send('Runtime.enable');await send('Page.enable');
  await send('Page.navigate',{url:'http://127.0.0.1:8765/'});await sleep(2000);
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});return r.result.exceptionDetails?'ERR '+JSON.stringify(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description):r.result.result.value;};
  const test=require(path.resolve(process.argv[2]));
  await test(ev,sleep,logs,send);
  console.log('LOGS',logs);
  ch.kill();srv.close();process.exit(0);
})();
