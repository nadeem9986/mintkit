// Repeated real-touch drag test for the image cropper at 390x844. N=30 by default. PRE=1 mounts every tool first (suite-like state).
// Run: node tests/cdp.js tests/cropper-touch.js
module.exports=async(ev,sleep,logs,send)=>{
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await send('Emulation.setTouchEmulationEnabled',{enabled:true});
 await ev(`window.__png=async(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').fillRect(0,0,w,h);return new Promise(r=>cv.toBlob(r))};1`);
 let bad=0,N=+process.env.N||30;
 if(process.env.PRE)await ev(`(async()=>{for(const t of MK.TOOLS){const e=document.createElement('div');e.className='__rt';document.body.appendChild(e);try{t.mount(e)}catch(x){}await new Promise(r=>setTimeout(r,60))}return 1})()`);const kinds={};
 for(let n=0;n<N;n++){
  await ev(`(async()=>{document.querySelectorAll('.__rt').forEach(e=>e.remove());const el=document.createElement('div');el.className='__rt';document.body.appendChild(el);MK.TOOLS.find(x=>x.id==='image-cropper').mount(el);const dt=new DataTransfer();dt.items.add(new File([await __png(400,300)],'a.png',{type:'image/png'}));const i=el.querySelector('input');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,600));const c=el.querySelector('#cr-cv');window.__ev=[];['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchend','touchcancel'].forEach(t=>c.addEventListener(t,e=>window.__ev.push(t),{capture:true}));c.scrollIntoView({behavior:'instant',block:'center'});await new Promise(r=>setTimeout(r,500));window.__r=c.getBoundingClientRect().toJSON();return 1})()`);
  const R=JSON.parse(await ev(`JSON.stringify(__r)`));const x0=R.x+R.width*.25,y0=R.y+R.height*.25,x1=R.x+R.width*.75,y1=R.y+R.height*.75;
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});await sleep(100);
  for(let k=1;k<=6;k++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*k/6,y:y0+(y1-y0)*k/6}]});await sleep(30);}
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(200);
  if(!process.env.NOMOUSE)await send('Input.dispatchMouseEvent',{type:'mousePressed',x:x0,y:y0,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:x1,y:y1,button:'left'});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:x1,y:y1,button:'left',clickCount:1});
  const r=JSON.parse(await ev(`JSON.stringify({dis:document.querySelector('#cr-dl').disabled,info:document.querySelector('#cr-info').textContent,ev:[...new Set(__ev)].join(','),n:__ev.length})`));
  if(r.dis){bad++;console.log('FAIL',JSON.stringify(r));}
 }
 console.log('touch drags failed:',bad,'of',N);
 if(bad)throw new Error('cropper touch drag failed '+bad+' of '+N);
};
