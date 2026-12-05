// Regression suite: every tool at a phone viewport (390x844, touch), repeated RUNS times to catch flakiness.
// Run: node tests/cdp.js tests/regression.js        (RUNS=3 by default, set RUNS=1 for a quick pass)
const RUNS=+process.env.RUNS||3;
module.exports=async(ev,sleep,logs,send)=>{
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await send('Emulation.setTouchEmulationEnabled',{enabled:true});
 await ev(`(async()=>{
  for(const u of ['vendor-pdf-lib.js','vendor-jszip.js'])await new Promise(r=>{const s=document.createElement('script');s.src=u;s.onload=r;document.head.appendChild(s)});
  window.__blobs=[];const o=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{window.__blobs.push(b);return o(b)};
  HTMLAnchorElement.prototype.click=function(){window.__dl={name:this.download,blob:window.__blobs[window.__blobs.length-1]}};
  window.__w=ms=>new Promise(r=>setTimeout(r,ms));
  window.__m=id=>{document.querySelectorAll('.__rt').forEach(e=>e.remove());const t=MK.TOOLS.find(x=>x.id===id);const el=document.createElement('div');el.className='__rt';document.body.appendChild(el);t.mount(el);return el};
  window.__feed=(el,files)=>{const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));const i=el.querySelector('input[type=file]');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))};
  window.__png=async(w,h,c)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle=c||'#2a7de1';g.fillRect(0,0,w,h);g.fillStyle='#e1432a';g.fillRect(w/4,h/4,w/2,h/2);return new Promise(r=>cv.toBlob(r,'image/png'))};
  window.__pdf=async(n)=>{const d=await PDFLib.PDFDocument.create();for(let i=0;i<n;i++)d.addPage([300,400]).drawText('Page '+(i+1),{x:20,y:350});return await d.save()};
  window.__btn=(el,re)=>{const b=[...el.querySelectorAll('button')].find(x=>re.test(x.textContent));if(!b)throw new Error('no button '+re);b.click()};
  window.__dims=async b=>{const i=await createImageBitmap(b);return i.width+'x'+i.height};
  return 1})()`);
 const ids=JSON.parse(await ev(`JSON.stringify(MK.TOOLS.map(t=>t.id))`));
 const res={};const rec=(n,ok,msg)=>{(res[n]=res[n]||{pass:0,fail:0,msgs:[]});ok?res[n].pass++:(res[n].fail++,res[n].msgs.push(msg));};
 const ONLY=process.env.ONLY?new RegExp(process.env.ONLY):null;
 const T=async(n,code,expect)=>{if(ONLY&&!ONLY.test(n))return;try{const r=await ev(`(async()=>{try{${code}}catch(e){return 'EXC '+e.message}})()`);rec(n,!/^(EXC|ERR)/.test(String(r))&&expect(r),String(r).slice(0,160));}catch(e){rec(n,false,String(e).slice(0,160));}};
 for(let run=1;run<=RUNS;run++){
  console.log('--- run',run,'of',RUNS);
  // 1) every tool mounts, renders something, fits the phone width, throws nothing
  for(const id of ids){
   if(ONLY&&!ONLY.test('mount:'+id))continue;
   const before=logs.length;
   await T('mount:'+id,`const el=__m(id_);await __w(120);const sw=document.documentElement.scrollWidth,ov=[...el.querySelectorAll('*')].filter(n=>n.getBoundingClientRect().right>innerWidth+1&&getComputedStyle(n).position!=='fixed'&&!n.closest('pre,textarea,table,canvas,.mkpv,.tbl-wrap,[style*="overflow"]')).length;return JSON.stringify({len:el.innerText.length,ctl:!!el.querySelector('input,textarea,select,button,canvas'),sw,iw:innerWidth,ov})`.replace('id_',JSON.stringify(id)),r=>{const j=JSON.parse(r);return (j.len>10||j.ctl)&&j.sw<=j.iw+1&&j.ov<=2;});
   if(logs.length>before)rec('mount:'+id,false,'console: '+logs.slice(before).join(' ').slice(0,150));
  }
  // 2) image tools: real downloads with decoded dimensions
  await T('image-converter png/jpeg/webp',`const out=[];for(const [mime,ext] of [['image/png','png'],['image/jpeg','jpeg'],['image/webp','webp']]){const el=__m('image-converter');__feed(el,[new File([await __png(120,80)],'a.png',{type:'image/png'})]);await __w(500);const s=el.querySelector('#iv-f');s.value=mime;s.dispatchEvent(new Event('change'));__dl=null;el.querySelector('#iv-dl').click();await __w(600);out.push(ext+':'+__dl.name.split('.').pop()+':'+__dl.blob.type+':'+await __dims(__dl.blob))}return out.join(' ')`,r=>r==='png:png:image/png:120x80 jpeg:jpeg:image/jpeg:120x80 webp:webp:image/webp:120x80');
  await T('image-resizer 60 wide keeps ratio',`const el=__m('image-resizer');__feed(el,[new File([await __png(120,80)],'a.png',{type:'image/png'})]);await __w(500);const w=el.querySelector('#ir-w');w.value=60;w.dispatchEvent(new Event('input'));const h=el.querySelector('#ir-h').value;el.querySelector('#ir-dl').click();await __w(600);return h+' '+await __dims(__dl.blob)`,r=>r==='40 60x40');
  await T('image-resizer 50 percent',`const el=__m('image-resizer');__feed(el,[new File([await __png(200,100)],'a.png',{type:'image/png'})]);await __w(500);const p=el.querySelector('#ir-p');p.value=50;p.dispatchEvent(new Event('input'));el.querySelector('#ir-dl').click();await __w(600);return await __dims(__dl.blob)`,r=>r==='100x50');
  // 3) image cropper: a real touch drag, then a real mouse drag
  for(const kind of ['touch','mouse']){
   await ev(`(async()=>{const el=__m('image-cropper');__feed(el,[new File([await __png(400,300)],'a.png',{type:'image/png'})]);await __w(600);window.__cvr=el.querySelector('#cr-cv').getBoundingClientRect().toJSON();el.querySelector('#cr-cv').scrollIntoView({behavior:'instant',block:'center'});await __w(700);window.__cvr=el.querySelector('#cr-cv').getBoundingClientRect().toJSON();window.__ev=[];const cc=el.querySelector('#cr-cv');['pointerdown','pointermove','pointerup','pointercancel','mousedown','mouseup'].forEach(t=>cc.addEventListener(t,()=>window.__ev.push(t),{capture:true}));return 1})()`);
   const R=JSON.parse(await ev(`JSON.stringify(window.__cvr)`));const x0=R.x+R.width*0.25,y0=R.y+R.height*0.25,x1=R.x+R.width*0.75,y1=R.y+R.height*0.75;
   if(kind==='touch'){await sleep(300);await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});await sleep(150);for(let k=1;k<=6;k++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*k/6,y:y0+(y1-y0)*k/6}]});await sleep(30);}await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await send('Input.dispatchMouseEvent',{type:'mousePressed',x:x0,y:y0,button:'left',clickCount:1});for(let k=1;k<=6;k++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:x0+(x1-x0)*k/6,y:y0+(y1-y0)*k/6,button:'left'});await sleep(30);}await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:x1,y:y1,button:'left',clickCount:1});}
   await T('image-cropper '+kind+' drag -> about 200x150',`await __w(200);const el=document.querySelector('.__rt');const b=el.querySelector('#cr-dl');if(b.disabled)return 'button still disabled: '+el.querySelector('#cr-info').textContent+' events='+[...new Set(__ev)].join(',')+'x'+__ev.length+' rectNow='+JSON.stringify(el.querySelector('#cr-cv').getBoundingClientRect().toJSON())+' R='+JSON.stringify(__cvr)+' scrollY='+scrollY;b.click();await __w(600);const d=await __dims(__dl.blob);const [w,h]=d.split('x').map(Number);return (Math.abs(w-200)<=12&&Math.abs(h-150)<=12)?'ok':'wrong size '+d`,r=>r==='ok');
  }
  // 4) PDF and archive tools with generated files
  await T('merge-pdf 2+3 pages = 5',`const el=__m('merge-pdf');__feed(el,[new File([await __pdf(2)],'a.pdf',{type:'application/pdf'}),new File([await __pdf(3)],'b.pdf',{type:'application/pdf'})]);await __w(900);__btn(el,/Download/);const d=await PDFLib.PDFDocument.load(await __dl.blob.arrayBuffer());return d.getPageCount()`,r=>r==5);
  await T('images-to-pdf 2 images = 2 pages',`const el=__m('images-to-pdf');__feed(el,[new File([await __png(80,60)],'a.png',{type:'image/png'}),new File([await __png(60,80)],'b.png',{type:'image/png'})]);await __w(900);__btn(el,/Download/);const d=await PDFLib.PDFDocument.load(await __dl.blob.arrayBuffer());const p=d.getPage(0).getSize();return d.getPageCount()+' '+p.width+'x'+p.height`,r=>r==='2 80x60');
  await T('zip-creator 2 files',`const el=__m('zip-creator');__feed(el,[new File(['hello'],'a.txt'),new File(['world!'],'b.txt')]);await __w(900);__btn(el,/Download/);const z=await JSZip.loadAsync(await __dl.blob.arrayBuffer());return Object.keys(z.files).sort().join(',')+' '+await z.file('b.txt').async('string')`,r=>r==='a.txt,b.txt world!');
  await T('zip-extractor reads zip',`const z=new JSZip();z.file('x.txt','abc');z.file('y.txt','defg');const blob=await z.generateAsync({type:'blob'});const el=__m('zip-extractor');__feed(el,[new File([blob],'t.zip')]);await __w(1200);return el.innerText.replace(/\\s+/g,' ')`,r=>/x\.txt/.test(r)&&/y\.txt/.test(r));
  await T('split-pdf range 1-2 of 4',`const el=__m('split-pdf');__feed(el,[new File([await __pdf(4)],'a.pdf',{type:'application/pdf'})]);await __w(1500);const r=el.querySelector('#r');r.value='1-2';el.querySelector('#go').click();await __w(1500);const d=await PDFLib.PDFDocument.load(await __dl.blob.arrayBuffer());return d.getPageCount()`,r=>r==2);
  await T('pdf-to-text finds text',`const el=__m('pdf-to-text');__feed(el,[new File([await __pdf(2)],'a.pdf',{type:'application/pdf'})]);for(let k=0;k<40&&!/Page 2/.test(el.innerText+(el.querySelector('textarea')?el.querySelector('textarea').value:''));k++)await __w(250);return (el.innerText+(el.querySelector('textarea')?el.querySelector('textarea').value:'')).replace(/\\s+/g,' ').slice(0,200)`,r=>/Page 1/.test(r)&&/Page 2/.test(r));
  await T('text-to-pdf makes a PDF',`const el=__m('text-to-pdf');const t=el.querySelector('textarea');t.value='Hello world\\nsecond line';t.dispatchEvent(new Event('input'));__btn(el,/Download|Create|Convert|Make/);await __w(1200);const d=await PDFLib.PDFDocument.load(await __dl.blob.arrayBuffer());return d.getPageCount()`,r=>r>=1);
 }
 const rows=Object.entries(res);let fails=0;
 for(const [n,v] of rows)if(v.fail){fails++;console.log('FAIL',n,v.pass+'/'+(v.pass+v.fail),v.msgs[0]);}
 console.log('\nSUMMARY: '+rows.length+' checks x '+RUNS+' runs, '+(rows.length-fails)+' fully passing, '+fails+' with failures, console errors: '+logs.length);
 if(logs.length)console.log(logs.slice(0,10).join('\n'));
 if(fails||logs.length)throw new Error('regression failures');
};
