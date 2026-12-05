/* More file, PDF and image tools (batch 5) */
(function(){
const {def, esc, copy, toast, field, download} = MK;
const $$ = (el,s)=>el.querySelector(s);
function loadLib(src){return new Promise((res,rej)=>{if(document.querySelector('script[src="'+src+'"]'))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(s);});}
function dropUI(el,label,accept,multi,cb){
  el.innerHTML='<div class="drop">'+label+'<br><span class="hint">Files stay on this device. Nothing is uploaded.</span><input type="file" accept="'+accept+'" '+(multi?'multiple':'')+' hidden></div><div class="work" style="margin-top:14px"></div>';
  const d=$$(el,'.drop'),i=$$(el,'input'),w=$$(el,'.work');
  d.onclick=()=>i.click();d.ondragover=e=>{e.preventDefault();d.classList.add('over');};d.ondragleave=()=>d.classList.remove('over');
  d.ondrop=e=>{e.preventDefault();d.classList.remove('over');cb([...e.dataTransfer.files],w);};i.onchange=()=>cb([...i.files],w);
}
const fmt=n=>n>1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
const readBuf=f=>f.arrayBuffer();
const base=f=>f.name.replace(/\.[^.]+$/,'');
/* parse "1-3, 5, 8-" into zero-based page indices */
function parseRanges(s,total){
  const out=[];for(const part of s.split(',').map(x=>x.trim()).filter(Boolean)){
    const m=/^(\d*)\s*-\s*(\d*)$/.exec(part);let a,b;
    if(m){a=m[1]?+m[1]:1;b=m[2]?+m[2]:total;}else if(/^\d+$/.test(part)){a=b=+part;}else throw new Error('Bad range "'+part+'"');
    if(a<1||b>total||a>b)throw new Error('Range '+part+' is outside 1-'+total);
    for(let p=a;p<=b;p++)out.push(p-1);
  }
  return out;
}
window.__mkRanges=parseRanges;

def({id:'split-pdf',cat:'files',name:'Split PDF',desc:'Extract pages or ranges from a PDF into a new file, or split every page into a ZIP.',
mount(el){
  dropUI(el,'Drop a PDF here or click to choose','application/pdf',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    try{await loadLib('vendor-pdf-lib.js');const buf=await readBuf(f);const src=await PDFLib.PDFDocument.load(buf,{ignoreEncryption:true});const n=src.getPageCount();
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b> <span class="hint">'+n+' pages, '+fmt(f.size)+'</span><div class="row" style="margin-top:12px">'+field('Pages to keep (e.g. 1-3, 5, 8-)','<input class="tin" id="r" value="1">')+'<button class="btn" id="go">Extract pages</button><button class="btn ghost" id="all">Split every page (ZIP)</button></div><p class="hint" id="m"></p></div>';
      $$(w,'#go').onclick=async()=>{try{const idx=parseRanges($$(w,'#r').value,n);if(!idx.length)throw new Error('Pick at least one page');const d=await PDFLib.PDFDocument.create();(await d.copyPages(src,idx)).forEach(p=>d.addPage(p));download(base(f)+'-pages.pdf',new Blob([await d.save()],{type:'application/pdf'}));$$(w,'#m').textContent='Done: '+idx.length+' page(s).';}catch(e){$$(w,'#m').textContent=e.message;}};
      $$(w,'#all').onclick=async()=>{try{await loadLib('vendor-jszip.js');const z=new JSZip();for(let i=0;i<n;i++){const d=await PDFLib.PDFDocument.create();d.addPage((await d.copyPages(src,[i]))[0]);z.file(base(f)+'-page-'+String(i+1).padStart(3,'0')+'.pdf',await d.save());}download(base(f)+'-split.zip',await z.generateAsync({type:'blob'}));$$(w,'#m').textContent='Done: '+n+' files in ZIP.';}catch(e){$$(w,'#m').textContent=e.message;}};
    }catch(e){w.innerHTML='<p class="err">Could not read this PDF: '+esc(e.message)+'</p>';}
  });
}});

def({id:'pdf-pages',cat:'files',name:'Rotate & Delete PDF Pages',desc:'Rotate pages or remove the ones you do not need.',
mount(el){
  dropUI(el,'Drop a PDF here or click to choose','application/pdf',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    try{await loadLib('vendor-pdf-lib.js');const doc=await PDFLib.PDFDocument.load(await readBuf(f),{ignoreEncryption:true});const n=doc.getPageCount();
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b> <span class="hint">'+n+' pages</span><div class="row" style="margin-top:12px">'+field('Pages (blank = all)','<input class="tin" id="r" placeholder="e.g. 2-4, 7">')+field('Action','<select class="sel" id="a"><option value="r90">Rotate 90\u00b0 clockwise</option><option value="r180">Rotate 180\u00b0</option><option value="r270">Rotate 90\u00b0 counter-clockwise</option><option value="del">Delete these pages</option></select>')+'<button class="btn" id="go">Apply and download</button></div><p class="hint" id="m"></p></div>';
      $$(w,'#go').onclick=async()=>{try{const raw=$$(w,'#r').value.trim();const idx=raw?parseRanges(raw,n):[...Array(n).keys()];const a=$$(w,'#a').value;
        if(a==='del'){if(idx.length>=n)throw new Error('That would delete every page.');[...new Set(idx)].sort((x,y)=>y-x).forEach(i=>doc.removePage(i));}
        else{const deg=+a.slice(1);idx.forEach(i=>{const p=doc.getPage(i);p.setRotation(PDFLib.degrees((p.getRotation().angle+deg)%360));});}
        download(base(f)+'-edited.pdf',new Blob([await doc.save()],{type:'application/pdf'}));$$(w,'#m').textContent='Done. If you edit again, drop the original file once more.';}catch(e){$$(w,'#m').textContent=e.message;}};
    }catch(e){w.innerHTML='<p class="err">Could not read this PDF: '+esc(e.message)+'</p>';}
  });
}});

def({id:'pdf-stamp',cat:'files',name:'PDF Page Numbers & Watermark',desc:'Add page numbers and a text watermark to every page.',
mount(el){
  dropUI(el,'Drop a PDF here or click to choose','application/pdf',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    try{await loadLib('vendor-pdf-lib.js');const buf=await readBuf(f);
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b><div class="row" style="margin-top:12px"><label class="chip"><input type="checkbox" id="pn" checked> Page numbers</label>'+field('Position','<select class="sel" id="pp"><option value="c">Bottom center</option><option value="r">Bottom right</option><option value="l">Bottom left</option></select>')+field('Watermark text (optional)','<input class="tin" id="wm" placeholder="e.g. CONFIDENTIAL">')+'<button class="btn" id="go">Apply and download</button></div><p class="hint" id="m"></p></div>';
      $$(w,'#go').onclick=async()=>{try{const doc=await PDFLib.PDFDocument.load(buf,{ignoreEncryption:true});const font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);const pages=doc.getPages();const wm=$$(w,'#wm').value.trim().replace(/[^\x20-\x7e]/g,'');
        pages.forEach((p,i)=>{const{width,height}=p.getSize();
          if($$(w,'#pn').checked){const t=(i+1)+' / '+pages.length,sz=10,tw=font.widthOfTextAtSize(t,sz),pos=$$(w,'#pp').value;p.drawText(t,{x:pos==='c'?(width-tw)/2:pos==='r'?width-tw-30:30,y:20,size:sz,font,color:PDFLib.rgb(.3,.3,.3)});}
          if(wm){const sz=Math.min(90,width/Math.max(4,wm.length)*1.6),tw=font.widthOfTextAtSize(wm,sz),a=Math.PI/4;p.drawText(wm,{x:width/2-Math.cos(a)*tw/2,y:height/2-Math.sin(a)*tw/2,size:sz,font,color:PDFLib.rgb(.6,.6,.6),opacity:.3,rotate:PDFLib.degrees(45)});}
        });
        download(base(f)+'-stamped.pdf',new Blob([await doc.save()],{type:'application/pdf'}));$$(w,'#m').textContent='Done.';}catch(e){$$(w,'#m').textContent=e.message;}};
    }catch(e){w.innerHTML='<p class="err">Could not read this PDF: '+esc(e.message)+'</p>';}
  });
}});

def({id:'image-to-base64',cat:'images',name:'Image to Base64',desc:'Turn an image into a data URI or Base64 string for HTML and CSS.',
mount(el){
  dropUI(el,'Drop an image here or click to choose','image/*',false,(files,w)=>{
    const f=files[0];if(!f)return;const r=new FileReader();
    r.onload=()=>{const uri=r.result;w.innerHTML='<div class="panel"><img src="'+uri+'" style="max-width:240px;max-height:160px;border-radius:8px"><p class="hint">'+esc(f.name)+', '+fmt(f.size)+', Base64 is about '+fmt(uri.length)+'</p><textarea readonly style="min-height:120px" id="o"></textarea><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="a">Copy data URI</button><button class="btn sm ghost" id="b">Copy Base64 only</button><button class="btn sm ghost" id="c">Copy CSS url()</button></div></div>';
      $$(w,'#o').value=uri;$$(w,'#a').onclick=()=>copy(uri);$$(w,'#b').onclick=()=>copy(uri.split(',')[1]);$$(w,'#c').onclick=()=>copy('background-image: url("'+uri+'");');};
    r.readAsDataURL(f);
  });
}});

def({id:'metadata-remover',cat:'images',name:'Image Metadata Remover',desc:'Strip EXIF, GPS location and camera data by re-saving the image.',
mount(el){
  dropUI(el,'Drop photos here or click to choose','image/jpeg,image/png,image/webp',true,(files,w)=>{
    w.innerHTML='';
    files.forEach(f=>{const row=document.createElement('div');row.className='panel';row.innerHTML='<b>'+esc(f.name)+'</b> <span class="hint">'+fmt(f.size)+'</span> <span class="hint st">working\u2026</span>';w.appendChild(row);
      const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);
        const type=f.type==='image/png'?'image/png':f.type==='image/webp'?'image/webp':'image/jpeg';
        c.toBlob(b=>{const ext=type==='image/png'?'png':type==='image/webp'?'webp':'jpg';row.querySelector('.st').textContent='cleaned, '+fmt(b.size);const bt=document.createElement('button');bt.className='btn sm';bt.textContent='Download';bt.style.marginLeft='10px';bt.onclick=()=>download(base(f)+'-clean.'+ext,b);row.appendChild(bt);},type,.95);};
      im.onerror=()=>row.querySelector('.st').textContent='could not read this image';im.src=URL.createObjectURL(f);});
  });
}});

def({id:'zip-extractor',cat:'files',name:'ZIP Extractor',desc:'Open a ZIP, browse its contents and download single files.',
mount(el){
  dropUI(el,'Drop a ZIP file here or click to choose','.zip,application/zip',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    try{await loadLib('vendor-jszip.js');const z=await JSZip.loadAsync(await readBuf(f));const ents=Object.values(z.files).filter(e=>!e.dir);
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b> <span class="hint">'+ents.length+' files</span><div id="l"></div></div>';
      ents.forEach(e=>{const r=document.createElement('div');r.className='row';r.style.cssText='justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.06)';r.innerHTML='<span class="mono" style="word-break:break-all">'+esc(e.name)+'</span>';const b=document.createElement('button');b.className='btn sm ghost';b.textContent='Download';b.onclick=async()=>download(e.name.split('/').pop(),await e.async('blob'));r.appendChild(b);$$(w,'#l').appendChild(r);});
    }catch(e){w.innerHTML='<p class="err">Could not open this ZIP: '+esc(e.message)+'</p>';}
  });
}});

def({id:'favicon-generator',cat:'images',name:'Favicon Generator',desc:'Make favicon and app-icon PNG sizes from one image, bundled as a ZIP.',
mount(el){
  dropUI(el,'Drop a square-ish logo (PNG, JPG, SVG)','image/*',false,(files,w)=>{
    const f=files[0];if(!f)return;const im=new Image();
    im.onload=async()=>{try{await loadLib('vendor-jszip.js');const sizes=[16,32,48,64,180,192,512];const z=new JSZip();const names={180:'apple-touch-icon.png',192:'android-chrome-192x192.png',512:'android-chrome-512x512.png'};
      w.innerHTML='<div class="panel"><div class="row" id="pv"></div><button class="btn" id="dl" style="margin-top:12px">Download ZIP</button></div>';
      for(const s of sizes){const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');const m=Math.max(im.width,im.height)||1;const sc=s/m;x.drawImage(im,(s-im.width*sc)/2,(s-im.height*sc)/2,im.width*sc,im.height*sc);
        const blob=await new Promise(r=>c.toBlob(r,'image/png'));z.file(names[s]||('favicon-'+s+'x'+s+'.png'),blob);
        if(s<=64){const i=document.createElement('img');i.src=c.toDataURL();i.title=s+'px';i.style.cssText='width:'+Math.max(s,32)+'px;image-rendering:auto;border:1px solid rgba(0,0,0,.1)';$$(w,'#pv').appendChild(i);}}
      z.file('README.txt','Add to <head>:\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n');
      $$(w,'#dl').onclick=async()=>download('favicons.zip',await z.generateAsync({type:'blob'}));
    }catch(e){w.innerHTML='<p class="err">'+esc(e.message)+'</p>';}};
    im.onerror=()=>{w.innerHTML='<p class="err">Could not read this image.</p>';};im.src=URL.createObjectURL(f);
  });
}});
})();
