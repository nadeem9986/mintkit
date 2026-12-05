/* Daily-use tools (batch 7): currency, India income tax, compress PDF, compress image to KB, time zones, sign PDF */
(function(){
const {def, esc, copy, toast, field, download} = MK;
const $$ = (el,s)=>el.querySelector(s);
const T = (id,cat,name,desc,html,init)=>def({id,cat,name,desc,mount(el){el.innerHTML=html;init(el);}});
function loadLib(src){return new Promise((res,rej)=>{if(document.querySelector('script[src="'+src+'"]'))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(s);});}
let pdfjsP=null;
function loadPdfjs(){if(!pdfjsP)pdfjsP=import(new URL('vendor-pdfjs.mjs',document.baseURI).href).then(m=>{m.GlobalWorkerOptions.workerSrc=new URL('vendor-pdfjs-worker.mjs',document.baseURI).href;return m;});return pdfjsP;}
function dropUI(el,label,accept,cb){
  el.innerHTML='<div class="drop">'+label+'<br><span class="hint">Files stay on this device. Nothing is uploaded.</span><input type="file" accept="'+accept+'" hidden></div><div class="work" style="margin-top:14px"></div>';
  const d=$$(el,'.drop'),i=$$(el,'input'),w=$$(el,'.work');
  d.onclick=()=>i.click();d.ondragover=e=>{e.preventDefault();d.classList.add('over');};d.ondragleave=()=>d.classList.remove('over');
  d.ondrop=e=>{e.preventDefault();d.classList.remove('over');cb(e.dataTransfer.files[0],w);};i.onchange=()=>cb(i.files[0],w);
}
const base=f=>f.name.replace(/\.[^.]+$/,'');
const fmt=n=>n>1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
const inr=n=>Math.round(n).toLocaleString('en-IN');
const stat=(k,v)=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>';

/* ================= Currency converter (ECB rates via frankfurter.dev) ================= */
T('currency-converter','utils','Currency Converter','Live exchange rates for 30+ currencies including INR. Only the rate list is fetched, never your amounts.',
'<div class="panel"><div class="row">'+field('Amount','<input class="tin" id="a" type="number" value="100" inputmode="decimal">')+field('From','<select class="sel" id="f"></select>')+'<button class="btn ghost" id="sw" title="Swap" style="align-self:flex-end">\u21c4</button>'+field('To','<select class="sel" id="t"></select>')+'</div></div><div class="panel"><div class="out" id="o" style="font-size:20px">Loading rates\u2026</div><p class="hint" id="m"></p></div><div class="panel"><h3>Quick table</h3><div class="out" id="q"></div></div>',
el=>{
  let rates=null,names={},date='';
  const KEY='mk-fx';
  const fill=()=>{
    const codes=Object.keys(rates).sort();const opt=c=>'<option value="'+c+'">'+c+(names[c]?' \u2013 '+esc(names[c]):'')+'</option>';
    const f=$$(el,'#f').value||'USD',t=$$(el,'#t').value||'INR';
    $$(el,'#f').innerHTML=codes.map(opt).join('');$$(el,'#t').innerHTML=codes.map(opt).join('');$$(el,'#f').value=f;$$(el,'#t').value=t;go();
  };
  const conv=(a,f,t)=>a/rates[f]*rates[t];
  const go=()=>{ if(!rates)return;const a=parseFloat($$(el,'#a').value),f=$$(el,'#f').value,t=$$(el,'#t').value;
    if(isNaN(a)){$$(el,'#o').textContent='Enter an amount';return;}
    const r=conv(a,f,t);$$(el,'#o').textContent=a.toLocaleString()+' '+f+' = '+r.toLocaleString(undefined,{maximumFractionDigits:r<1?6:2})+' '+t;
    $$(el,'#m').textContent='1 '+f+' = '+conv(1,f,t).toLocaleString(undefined,{maximumFractionDigits:6})+' '+t+'  |  Reference rates from the European Central Bank, dated '+date+'. Bank and card rates differ.';
    $$(el,'#q').textContent=[1,10,100,1000,10000].map(n=>(n+' '+f).padEnd(11)+'= '+conv(n,f,t).toLocaleString(undefined,{maximumFractionDigits:2})+' '+t).join('\n');};
  const load=async()=>{
    try{
      const [l,c]=await Promise.all([fetch('https://api.frankfurter.dev/v1/latest?base=EUR').then(r=>{if(!r.ok)throw 0;return r.json()}),fetch('https://api.frankfurter.dev/v1/currencies').then(r=>r.json()).catch(()=>({}))]);
      rates=Object.assign({EUR:1},l.rates);names=c;date=l.date;MK.store.set(KEY,{rates,names,date});
    }catch(e){const c=MK.store.get(KEY,null);if(c){rates=c.rates;names=c.names;date=c.date+' (saved copy, you are offline)';}else{$$(el,'#o').textContent='Could not load rates. Check your connection and reopen this tool.';return;}}
    $$(el,'#f').innerHTML='<option>USD</option>';$$(el,'#t').innerHTML='<option>INR</option>';fill();
  };
  el.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=go);
  $$(el,'#sw').onclick=()=>{const a=$$(el,'#f').value;$$(el,'#f').value=$$(el,'#t').value;$$(el,'#t').value=a;go();};
  load();
});

/* ================= India income tax calculator ================= */
const NEW_SLABS=[[400000,0],[800000,.05],[1200000,.10],[1600000,.15],[2000000,.20],[2400000,.25],[Infinity,.30]];
const OLD_SLABS={0:[[250000,0],[500000,.05],[1000000,.20],[Infinity,.30]],1:[[300000,0],[500000,.05],[1000000,.20],[Infinity,.30]],2:[[500000,0],[1000000,.20],[Infinity,.30]]};
function slabTax(inc,slabs){let t=0,prev=0;for(const[lim,r]of slabs){if(inc>prev)t+=(Math.min(inc,lim)-prev)*r;prev=lim;}return t;}
function surcharge(tax,inc,regime){const r=inc>50000000&&regime==='old'?.37:inc>20000000?.25:inc>10000000?.15:inc>5000000?.10:0;return tax*r;}
function taxNew(gross,salaried){
  const std=salaried?75000:0,taxable=Math.max(0,gross-std);let tax=slabTax(taxable,NEW_SLABS);
  if(taxable<=1200000)tax=0;else tax=Math.min(tax,taxable-1200000);
  const sur=surcharge(tax,taxable,'new'),cess=(tax+sur)*.04;
  return {taxable,tax,sur,cess,total:tax+sur+cess};
}
function taxOld(gross,salaried,age,ded){
  const std=salaried?50000:0;
  const d=Math.min(ded.c80,150000)+ded.d80+Math.min(ded.nps,50000)+Math.min(ded.home,200000)+ded.hra+ded.other;
  const taxable=Math.max(0,gross-std-d);let tax=slabTax(taxable,OLD_SLABS[age]);
  if(taxable<=500000)tax=0;
  const sur=surcharge(tax,taxable,'old'),cess=(tax+sur)*.04;
  return {taxable,tax,sur,cess,total:tax+sur+cess,deductions:std+d};
}
window.__mkTax={taxNew,taxOld};
T('income-tax-calculator','business','Income Tax Calculator (India)','Compare the new and old tax regime for FY 2026-27 (AY 2027-28) and see which saves more.',
'<div class="panel"><div class="row">'+field('Annual income (\u20b9)','<input class="tin" id="g" type="number" value="1500000" inputmode="numeric">')+field('Age','<select class="sel" id="age"><option value="0">Below 60</option><option value="1">60 to 79</option><option value="2">80 and above</option></select>')+field('Income type','<select class="sel" id="sal"><option value="1">Salaried / pension (standard deduction)</option><option value="0">Other (no standard deduction)</option></select>')+'</div>'+
'<h3 style="margin-top:14px">Old regime deductions (\u20b9, yearly)</h3><div class="row">'+field('80C (cap 1.5L)','<input class="tin" id="c80" type="number" value="150000">')+field('80D health insurance','<input class="tin" id="d80" type="number" value="0">')+field('NPS 80CCD(1B) (cap 50k)','<input class="tin" id="nps" type="number" value="0">')+field('Home loan interest (cap 2L)','<input class="tin" id="home" type="number" value="0">')+field('HRA exemption','<input class="tin" id="hra" type="number" value="0">')+field('Other deductions','<input class="tin" id="oth" type="number" value="0">')+'</div></div>'+
'<div id="res"></div><p class="hint">Resident individual, salary or business income only. Planning estimate, not tax advice: capital gains, special-rate income, marginal relief on surcharge and some deductions are not modelled. Rates: slabs unchanged by Budget 2026 for FY 2026-27 (<a href="https://taxguru.in/income-tax-calculator/" target="_blank" rel="noopener">source</a>). Check your Form 16 and the official e-filing calculator before filing.</p>',
el=>{
  const n=s=>Math.max(0,parseFloat($$(el,s).value)||0);
  const go=()=>{const g=n('#g'),sal=$$(el,'#sal').value==='1',age=+$$(el,'#age').value;
    const a=taxNew(g,sal),b=taxOld(g,sal,age,{c80:n('#c80'),d80:n('#d80'),nps:n('#nps'),home:n('#home'),hra:n('#hra'),other:n('#oth')});
    const best=a.total<=b.total?'New regime':'Old regime',save=Math.abs(a.total-b.total);
    const card=(t,r)=>'<div class="panel"><h3>'+t+'</h3><div class="stat-grid">'+stat('Taxable income','\u20b9'+inr(r.taxable))+stat('Tax on slabs','\u20b9'+inr(r.tax))+(r.sur?stat('Surcharge','\u20b9'+inr(r.sur)):'')+stat('Cess 4%','\u20b9'+inr(r.cess))+stat('Total tax','\u20b9'+inr(r.total))+stat('Per month','\u20b9'+inr(r.total/12))+stat('Effective rate',(g?(r.total/g*100).toFixed(1):0)+'%')+'</div></div>';
    $$(el,'#res').innerHTML='<div class="panel" style="border-color:#16a34a"><b>'+best+' is cheaper'+(save>0?' by \u20b9'+inr(save)+' a year':' (same tax)')+'.</b></div>'+card('New regime (default)',a)+card('Old regime',b);};
  el.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=go);go();
});

/* ================= Compress image to a target size ================= */
T('compress-image-kb','images','Compress Image to 20 KB, 50 KB, 100 KB','Shrink a photo or signature to an exact size limit for form uploads. Runs on your device.',
'<div class="drop" id="d">Drop an image or click to choose<br><span class="hint">Files stay on this device. Nothing is uploaded.</span><input type="file" accept="image/*" hidden></div><div id="w" style="margin-top:14px"></div>',
el=>{
  const d=$$(el,'#d'),inp=$$(el,'input');d.onclick=()=>inp.click();d.ondragover=e=>e.preventDefault();d.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0]);};inp.onchange=()=>load(inp.files[0]);
  async function encode(img,scale,q){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);return {blob:await new Promise(r=>c.toBlob(r,'image/jpeg',q)),w:c.width,h:c.height};}
  async function fit(img,limit){
    let scale=1;
    for(let step=0;step<14;step++){
      let lo=.2,hi=.95,best=null;
      const top=await encode(img,scale,hi);if(top.blob.size<=limit)return {...top,q:hi,scale};
      for(let i=0;i<7;i++){const mid=(lo+hi)/2,r=await encode(img,scale,mid);if(r.blob.size<=limit){best={...r,q:mid,scale};lo=mid;}else hi=mid;}
      if(best)return best;
      scale*=.85;
    }
    return null;
  }
  function load(f){ if(!f)return;const img=new Image();img.onload=()=>{
    const w=$$(el,'#w');w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b> <span class="hint">'+fmt(f.size)+', '+img.naturalWidth+'\u00d7'+img.naturalHeight+'</span><div class="chip-row" id="pre" style="margin-top:10px"></div><div class="row">'+field('Target size (KB)','<input class="tin" id="kb" type="number" value="50" style="width:110px" inputmode="numeric">')+'<button class="btn" id="go">Compress</button></div></div><div id="r"></div>';
    $$(w,'#pre').innerHTML=[20,50,100,200,500,1024].map(k=>'<button class="chip" data-k="'+k+'">'+(k>=1024?'1 MB':k+' KB')+'</button>').join('');
    w.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{$$(w,'#kb').value=c.dataset.k;run();});
    const run=async()=>{const kb=parseFloat($$(w,'#kb').value);if(!(kb>=3)){toast('Enter a size of at least 3 KB');return;}$$(w,'#r').innerHTML='<p class="hint">Compressing\u2026</p>';
      const r=await fit(img,kb*1024);
      if(!r){$$(w,'#r').innerHTML='<p class="err">Could not reach '+kb+' KB without making the image tiny. Try a larger limit.</p>';return;}
      const url=URL.createObjectURL(r.blob);
      $$(w,'#r').innerHTML='<div class="panel"><img src="'+url+'" style="max-width:100%;max-height:240px;border-radius:8px"><div class="stat-grid" style="margin-top:12px">'+stat('New size',fmt(r.blob.size))+stat('Limit',kb+' KB')+stat('Dimensions',r.w+'\u00d7'+r.h)+stat('Quality',Math.round(r.q*100)+'%')+'</div><div class="row" style="margin-top:12px"><button class="btn" id="dl">Download JPG</button></div><p class="hint">Saved as JPEG (transparent areas become white). Size is the file size, as upload forms check it.</p></div>';
      $$(w,'#dl').onclick=()=>download(base(f)+'-'+Math.round(r.blob.size/1024)+'kb.jpg',r.blob);};
    $$(w,'#go').onclick=run;
  };img.onerror=()=>toast('Could not read this image');img.src=URL.createObjectURL(f);}
});

/* ================= Compress PDF ================= */
const PRESETS=[['Light',150,.8],['Balanced',110,.65],['Strong',80,.5],['Smallest',60,.4]];
T('compress-pdf','files','Compress PDF','Make a PDF smaller for email or upload limits. Pages become images, so text is no longer selectable.',
'<div id="x"></div>',
el=>{
  dropUI($$(el,'#x'),'Drop a PDF here or click to choose','application/pdf',async(f,w)=>{
    if(!f)return;
    try{const pdfjs=await loadPdfjs();await loadLib('vendor-pdf-lib.js');
      const pdf=await pdfjs.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b> <span class="hint">'+pdf.numPages+' pages, '+fmt(f.size)+'</span><div class="row" style="margin-top:12px">'+field('Level','<select class="sel" id="lv">'+PRESETS.map((p,i)=>'<option value="'+i+'"'+(i===1?' selected':'')+'>'+p[0]+' ('+p[1]+' dpi)</option>').join('')+'</select>')+field('Or target size (KB, optional)','<input class="tin" id="kb" type="number" placeholder="e.g. 500" inputmode="numeric">')+'<button class="btn" id="go">Compress</button></div><p class="hint">Honest limits: every page is turned into a picture, so text can no longer be selected or searched, and links are lost. Best for scans and photo-heavy PDFs. If your PDF is mostly text it may not get smaller.</p><p id="m" class="hint"></p></div>';
      const build=async(dpi,q,onp)=>{const doc=await PDFLib.PDFDocument.create();
        for(let p=1;p<=pdf.numPages;p++){onp&&onp(p);const pg=await pdf.getPage(p),v1=pg.getViewport({scale:1}),vp=pg.getViewport({scale:dpi/72}),cv=document.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
          await pg.render({canvasContext:cx,canvas:cv,viewport:vp}).promise;
          const jb=await new Promise(r=>cv.toBlob(r,'image/jpeg',q));const img=await doc.embedJpg(new Uint8Array(await jb.arrayBuffer()));const page=doc.addPage([v1.width,v1.height]);page.drawImage(img,{x:0,y:0,width:v1.width,height:v1.height});}
        return new Blob([await doc.save()],{type:'application/pdf'});};
      $$(w,'#go').onclick=async()=>{const m=$$(w,'#m'),kb=parseFloat($$(w,'#kb').value);
        try{let order=kb>0?[0,1,2,3]:[+$$(w,'#lv').value],blob=null,used=null;
          for(const i of order){used=PRESETS[i];blob=await build(used[1],used[2],p=>{m.textContent='Level '+used[0]+': page '+p+' of '+pdf.numPages+'\u2026';});if(!(kb>0)||blob.size<=kb*1024)break;}
          const ok=blob.size<f.size;
          m.innerHTML=(ok?'Done ('+used[0]+'): <b>'+fmt(f.size)+' \u2192 '+fmt(blob.size)+'</b> ('+Math.round((1-blob.size/f.size)*100)+'% smaller).':'<span class="err">The result ('+fmt(blob.size)+') is not smaller than the original ('+fmt(f.size)+'). This PDF is already compact, so keep the original or try a stronger level.</span>')+(kb>0&&blob.size>kb*1024?' <span class="err">Could not reach '+kb+' KB.</span>':'')+(ok?' <button class="btn sm" id="dl">Download</button>':'');
          if(ok)$$(w,'#dl').onclick=()=>download(base(f)+'-compressed.pdf',blob);
        }catch(e){m.innerHTML='<span class="err">Failed: '+esc(e.message||e)+'</span>';}};
    }catch(e){w.innerHTML='<p class="err">Could not read this PDF: '+esc(e.message||e)+'</p>';}
  });
});

/* ================= Time zone converter ================= */
function tzOffset(ms,tz){const p=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(ms)).reduce((a,x)=>(a[x.type]=+x.value,a),{});return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(ms/1000)*1000;}
function zonedToUtc(y,mo,d,h,mi,tz){const guess=Date.UTC(y,mo-1,d,h,mi);let t=guess-tzOffset(guess,tz);t=guess-tzOffset(t,tz);return t;}
window.__mkTz={zonedToUtc,tzOffset};
T('timezone-converter','utils','Time Zone Converter','Convert a meeting time across cities and time zones, with daylight saving handled.',
'<div class="panel"><div class="row">'+field('Date and time','<input class="tin" id="dt" type="datetime-local">')+field('In time zone','<select class="sel" id="src"></select>')+'<button class="btn ghost" id="now" style="align-self:flex-end">Now</button></div><div class="row" style="margin-top:8px">'+field('Add a zone','<select class="sel" id="add"></select>')+'</div></div><div class="panel"><div id="o"></div></div>',
el=>{
  const all=(Intl.supportedValuesOf?Intl.supportedValuesOf('timeZone'):['UTC','America/New_York','Europe/London']).slice();if(!all.includes('UTC'))all.unshift('UTC');if(!all.includes('Asia/Kolkata'))all.push('Asia/Kolkata');all.sort();
  let local=Intl.DateTimeFormat().resolvedOptions().timeZone;if(local==='Asia/Calcutta')local='Asia/Kolkata';
  let zones=MK.store.get('mk-tz',['Asia/Kolkata','America/New_York','America/Los_Angeles','Europe/London','Asia/Dubai','Asia/Singapore','Asia/Tokyo','Australia/Sydney']).filter(z=>all.includes(z));
  const opts=all.map(z=>'<option>'+z+'</option>').join('');$$(el,'#src').innerHTML=opts;$$(el,'#add').innerHTML='<option value="">Choose\u2026</option>'+opts;
  $$(el,'#src').value=all.includes(local)?local:'UTC';
  const setNow=()=>{const n=new Date(),p=n=>String(n).padStart(2,'0');$$(el,'#dt').value=n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate())+'T'+p(n.getHours())+'T'.slice(0,0)+':'+p(n.getMinutes());if(all.includes(local))$$(el,'#src').value=local;};
  const go=()=>{const v=$$(el,'#dt').value;if(!v){return;}const m=/^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(v),src=$$(el,'#src').value;
    const utc=zonedToUtc(+m[1],+m[2],+m[3],+m[4],+m[5],src);const srcDay=Date.UTC(+m[1],+m[2]-1,+m[3]);
    $$(el,'#o').innerHTML=[src].concat(zones.filter(z=>z!==src)).map(z=>{const off=tzOffset(utc,z),loc=new Date(utc+off);const day=Date.UTC(loc.getUTCFullYear(),loc.getUTCMonth(),loc.getUTCDate());const dd=Math.round((day-srcDay)/864e5);const gmt=(off<0?'-':'+')+String(Math.floor(Math.abs(off)/36e5)).padStart(2,'0')+':'+String(Math.abs(off)/6e4%60).padStart(2,'0');
      return '<div class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(0,0,0,.07)"><span><b>'+esc(z.replace(/_/g,' '))+'</b> <span class="hint">GMT'+gmt+(z===src?' (source)':'')+'</span></span><span class="mono">'+String(loc.getUTCHours()).padStart(2,'0')+':'+String(loc.getUTCMinutes()).padStart(2,'0')+' <span class="hint">'+loc.toUTCString().slice(0,11)+(dd?(dd>0?' (+'+dd+' day)':' ('+dd+' day)'):'')+'</span>'+(z!==src?' <button class="btn sm ghost" data-rm="'+esc(z)+'">\u00d7</button>':'')+'</span></div>';}).join('');
    el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{zones=zones.filter(z=>z!==b.dataset.rm);MK.store.set('mk-tz',zones);go();});};
  $$(el,'#add').onchange=()=>{const z=$$(el,'#add').value;if(z&&!zones.includes(z)){zones.push(z);MK.store.set('mk-tz',zones);}$$(el,'#add').value='';go();};
  $$(el,'#dt').oninput=$$(el,'#src').onchange=go;$$(el,'#now').onclick=()=>{setNow();go();};setNow();go();
});

/* ================= Sign PDF ================= */
T('sign-pdf','files','Sign PDF','Draw or type your signature and place it on any page of a PDF. Nothing is uploaded.',
'<div id="x"></div>',
el=>{
  dropUI($$(el,'#x'),'Drop a PDF here or click to choose','application/pdf',async(f,w)=>{
    if(!f)return;
    try{const pdfjs=await loadPdfjs();await loadLib('vendor-pdf-lib.js');const bytes=new Uint8Array(await f.arrayBuffer());
      const pdf=await pdfjs.getDocument({data:bytes.slice()}).promise;
      let pageNo=1,sig=null,placements=[],cvW=0,cvH=0,vp1=null;
      w.innerHTML='<div class="panel"><h3>1. Your signature</h3><div class="chip-row"><button class="chip on" data-m="draw">Draw</button><button class="chip" data-m="type">Type</button><button class="chip" data-m="img">Upload image</button></div><div id="mode"></div></div>'+
      '<div class="panel"><h3>2. Place it</h3><div class="row"><button class="btn sm ghost" id="pv">\u2039 Prev</button><span id="pn" class="hint"></span><button class="btn sm ghost" id="nx">Next \u203a</button>'+field('Size','<input type="range" id="sz" min="60" max="320" value="160">')+'<button class="btn sm ghost" id="undo">Undo last</button></div><p class="hint" id="hint">Create a signature, then tap the page where it should go.</p><div style="position:relative;overflow:auto;max-width:100%"><canvas id="pg" style="max-width:100%;border:1px solid rgba(0,0,0,.15);background:#fff;touch-action:manipulation"></canvas></div></div><div class="panel"><button class="btn" id="dl">Download signed PDF</button> <span class="hint" id="m"></span></div>';
      /* signature creation */
      const mode=$$(w,'#mode');
      const setSig=c=>{sig=c;$$(w,'#hint').textContent='Signature ready. Tap the page to place it.';};
      const trim=src=>{const x=src.getContext('2d'),d=x.getImageData(0,0,src.width,src.height).data;let x0=src.width,y0=src.height,x1=0,y1=0;for(let y=0;y<src.height;y++)for(let xx=0;xx<src.width;xx++)if(d[(y*src.width+xx)*4+3]>10){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y;}if(x1<x0)return null;const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(src,x0,y0,o.width,o.height,0,0,o.width,o.height);return o;};
      const modes={
        draw(){mode.innerHTML='<canvas id="pad" width="600" height="200" style="width:100%;max-width:600px;height:auto;border:1px dashed #999;border-radius:8px;background:#fff;touch-action:none"></canvas><div class="row" style="margin-top:8px"><button class="btn sm ghost" id="clr">Clear</button><button class="btn sm" id="use">Use this signature</button></div>';
          const pad=$$(w,'#pad'),x=pad.getContext('2d');x.lineWidth=3;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#111';let dn=false;
          const pos=e=>{const r=pad.getBoundingClientRect();return[(e.clientX-r.left)*pad.width/r.width,(e.clientY-r.top)*pad.height/r.height];};
          pad.onpointerdown=e=>{dn=true;pad.setPointerCapture(e.pointerId);const[a,b]=pos(e);x.beginPath();x.moveTo(a,b);x.lineTo(a+.1,b+.1);x.stroke();};pad.onpointermove=e=>{if(!dn)return;const[a,b]=pos(e);x.lineTo(a,b);x.stroke();};pad.onpointerup=()=>{dn=false;};
          $$(w,'#clr').onclick=()=>x.clearRect(0,0,pad.width,pad.height);$$(w,'#use').onclick=()=>{const t=trim(pad);if(!t){toast('Draw your signature first');return;}setSig(t);};},
        type(){mode.innerHTML='<div class="row">'+field('Your name','<input class="tin" id="nm" placeholder="Type your name">')+field('Style','<select class="sel" id="st"><option value="italic 64px \'Brush Script MT\', \'Segoe Script\', cursive">Script</option><option value="italic 60px Georgia, serif">Serif italic</option><option value="56px \'Comic Sans MS\', cursive">Casual</option></select>')+'<button class="btn sm" id="use" style="align-self:flex-end">Use</button></div>';
          $$(w,'#use').onclick=()=>{const t=$$(w,'#nm').value.trim();if(!t){toast('Type your name');return;}const c=document.createElement('canvas');c.width=900;c.height=160;const x=c.getContext('2d');x.font=$$(w,'#st').value;x.fillStyle='#111';x.textBaseline='middle';x.fillText(t,20,80);const tr=trim(c);if(tr)setSig(tr);};},
        img(){mode.innerHTML='<input type="file" accept="image/*" id="si"><p class="hint">Use a photo of your signature on white paper. White is made transparent.</p>';
          $$(w,'#si').onchange=()=>{const fl=$$(w,'#si').files[0];if(!fl)return;const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const l=(a[i]+a[i+1]+a[i+2])/3;if(l>200)a[i+3]=0;else if(l>150)a[i+3]=Math.round((200-l)*5);}x.putImageData(d,0,0);const tr=trim(c);if(tr)setSig(tr);};im.src=URL.createObjectURL(fl);};}
      };
      w.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{w.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));c.classList.add('on');modes[c.dataset.m]();});modes.draw();
      /* page preview */
      const cv=$$(w,'#pg');
      const render=async()=>{const pg=await pdf.getPage(pageNo);vp1=pg.getViewport({scale:1});const sc=Math.min(2,Math.max(1,900/vp1.width)),vp=pg.getViewport({scale:sc});cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);cvW=cv.width;cvH=cv.height;const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cvW,cvH);await pg.render({canvasContext:cx,canvas:cv,viewport:vp}).promise;
        placements.filter(p=>p.page===pageNo).forEach(p=>{const wpx=p.w*cvW,hpx=wpx*p.s.height/p.s.width;cx.drawImage(p.s,p.cx*cvW-wpx/2,p.cy*cvH-hpx/2,wpx,hpx);});$$(w,'#pn').textContent='Page '+pageNo+' of '+pdf.numPages+'  \u2022  '+placements.length+' signature(s) placed';};
      $$(w,'#pv').onclick=()=>{if(pageNo>1){pageNo--;render();}};$$(w,'#nx').onclick=()=>{if(pageNo<pdf.numPages){pageNo++;render();}};
      cv.onclick=e=>{if(!sig){toast('Create your signature first');return;}const r=cv.getBoundingClientRect();placements.push({page:pageNo,cx:(e.clientX-r.left)/r.width,cy:(e.clientY-r.top)/r.height,w:(+$$(w,'#sz').value)/vp1.width,s:sig});render();};
      $$(w,'#undo').onclick=()=>{placements.pop();render();};
      $$(w,'#dl').onclick=async()=>{const m=$$(w,'#m');if(!placements.length){m.textContent='Place at least one signature first.';return;}
        try{const doc=await PDFLib.PDFDocument.load(bytes,{ignoreEncryption:true});const cache=new Map();
          for(const p of placements){let img=cache.get(p.s);if(!img){const b=await new Promise(r=>p.s.toBlob(r,'image/png'));img=await doc.embedPng(new Uint8Array(await b.arrayBuffer()));cache.set(p.s,img);}
            const page=doc.getPage(p.page-1),{width,height}=page.getSize(),rot=((page.getRotation().angle%360)+360)%360;
            if(rot!==0){m.textContent='Page '+p.page+' is rotated; placement may be off. Rotate it upright first using Rotate & Delete PDF Pages.';}
            const wpt=p.w*width,hpt=wpt*p.s.height/p.s.width;page.drawImage(img,{x:p.cx*width-wpt/2,y:height-p.cy*height-hpt/2,width:wpt,height:hpt});}
          download(base(f)+'-signed.pdf',new Blob([await doc.save()],{type:'application/pdf'}));if(!m.textContent)m.textContent='Done. This is a visual signature, not a certified digital signature.';
        }catch(e){m.textContent='Failed: '+(e.message||e);}};
      render();
    }catch(e){w.innerHTML='<p class="err">Could not read this PDF: '+esc(e.message||e)+'</p>';}
  });
});
})();
