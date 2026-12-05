/* File & PDF tools. Vendor libs (JSZip, pdf-lib, qrcodejs) load on demand from this directory. */
(function(){
const {def, esc, copy, download, toast} = MK;

function loadLib(src){
  return new Promise((res,rej)=>{
    if(document.querySelector('script[src="'+src+'"]')) return res();
    const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));
    document.head.appendChild(s);
  });
}
function fileDrop(el, label, accept, multi, cb){
  el.innerHTML='<div class="drop">'+label+'<br><span class="hint">Files stay on this device — nothing is uploaded.</span>'+
    '<input type="file" accept="'+accept+'" '+(multi?'multiple':'')+' hidden></div><div class="work" style="margin-top:14px"></div>';
  const drop=el.querySelector('.drop'),inp=el.querySelector('input');
  drop.onclick=()=>inp.click();
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');cb([...e.dataTransfer.files],el.querySelector('.work'));};
  inp.onchange=()=>cb([...inp.files],el.querySelector('.work'));
}
const fmtKB=n=>n<1024?n+' B':n>1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(0)+' KB';

def({id:'qr-generator', cat:'files', name:'QR Code Generator', desc:'Create a QR code for any link or text and download it.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Text or URL','<input class="tin" id="qr-t" value="https://n4deem.is-a.dev">')+
    MK.field('Size','<select class="sel" id="qr-s"><option>256</option><option selected>512</option><option>1024</option></select>')+
    '<button class="btn" id="qr-go">Generate</button></div></div>'+
    '<div class="panel" style="text-align:center"><div id="qr-out" style="display:inline-block"></div>'+
    '<div class="row" style="justify-content:center;margin-top:14px"><button class="btn ghost" id="qr-dl">Download PNG</button></div></div>';
  let last=null;
  el.querySelector('#qr-go').onclick=async()=>{
    await loadLib('vendor-qrcode.js');
    const box=el.querySelector('#qr-out');box.innerHTML='';
    const size=+el.querySelector('#qr-s').value;
    new QRCode(box,{text:el.querySelector('#qr-t').value||' ',width:size,height:size,colorDark:'#1b1c17',colorLight:'#ffffff'});
    last=box;
  };
  el.querySelector('#qr-dl').onclick=()=>{
    const cv=last&&last.querySelector('canvas');
    if(cv)cv.toBlob(b=>download('qr-code.png',b));
    else toast('Generate one first');
  };
}});

def({id:'merge-pdf', cat:'files', name:'Merge PDF', desc:'Combine several PDFs into one, in the order you add them.',
mount(el){
  fileDrop(el,'<b>Drop PDFs here (2 or more)</b>','application/pdf',true,async(files,work)=>{
    files=files.filter(f=>/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name));
    if(files.length<2){work.innerHTML='<p class="err">Add at least two PDF files.</p>';return;}
    work.innerHTML='<p class="hint">Merging '+files.length+' PDFs…</p><ol class="hint" style="margin-left:18px">'+
      files.map(f=>'<li>'+esc(f.name)+' ('+fmtKB(f.size)+')</li>').join('')+'</ol>';
    try{
      await loadLib('vendor-pdf-lib.js');
      const out=await PDFLib.PDFDocument.create();
      for(const f of files){
        const src=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:true});
        (await out.copyPages(src,src.getPageIndices())).forEach(p=>out.addPage(p));
      }
      const bytes=await out.save();
      work.querySelector('p').textContent='Done — '+out.getPageCount()+' pages, '+fmtKB(bytes.length)+'.';
      const btn=MK.h('<button class="btn" style="margin-top:10px">Download merged.pdf</button>');
      btn.onclick=()=>download('merged.pdf',new Blob([bytes],{type:'application/pdf'}));
      work.appendChild(btn);
    }catch(e){work.innerHTML='<p class="err">'+esc(e.message)+'</p>';}
  });
}});

def({id:'images-to-pdf', cat:'files', name:'Images to PDF', desc:'Turn photos (JPG/PNG) into a single PDF, one image per page.',
mount(el){
  fileDrop(el,'<b>Drop images here</b>','image/*',true,async(files,work)=>{
    files=files.filter(f=>/^image\//.test(f.type));
    if(!files.length){work.innerHTML='<p class="err">No images found.</p>';return;}
    work.innerHTML='<p class="hint">Building a PDF from '+files.length+' images…</p>';
    try{
      await loadLib('vendor-pdf-lib.js');
      const doc=await PDFLib.PDFDocument.create();
      for(const f of files){
        const buf=await f.arrayBuffer();
        const img=/png/i.test(f.type)?await doc.embedPng(buf):await doc.embedJpg(buf);
        const page=doc.addPage([img.width,img.height]);
        page.drawImage(img,{x:0,y:0,width:img.width,height:img.height});
      }
      const bytes=await doc.save();
      work.querySelector('p').textContent='Done — '+doc.getPageCount()+' pages, '+fmtKB(bytes.length)+'.';
      const btn=MK.h('<button class="btn" style="margin-top:10px">Download images.pdf</button>');
      btn.onclick=()=>download('images.pdf',new Blob([bytes],{type:'application/pdf'}));
      work.appendChild(btn);
    }catch(e){work.innerHTML='<p class="err">'+esc(e.message)+'</p>';}
  });
}});

def({id:'zip-creator', cat:'files', name:'ZIP Creator', desc:'Pack any files into a ZIP archive, right in the browser.',
mount(el){
  fileDrop(el,'<b>Drop files to pack into a ZIP</b>','*/*',true,async(files,work)=>{
    if(!files.length)return;
    work.innerHTML='<p class="hint">Packing '+files.length+' files…</p><ol class="hint" style="margin-left:18px">'+
      files.map(f=>'<li>'+esc(f.name)+' ('+fmtKB(f.size)+')</li>').join('')+'</ol>';
    try{
      await loadLib('vendor-jszip.js');
      const zip=new JSZip();
      for(const f of files)zip.file(f.name,f);
      const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
      work.querySelector('p').textContent='Done — '+fmtKB(blob.size)+' zipped.';
      const btn=MK.h('<button class="btn" style="margin-top:10px">Download files.zip</button>');
      btn.onclick=()=>download('files.zip',blob);
      work.appendChild(btn);
    }catch(e){work.innerHTML='<p class="err">'+esc(e.message)+'</p>';}
  });
}});

def({id:'file-inspector', cat:'files', name:'File Inspector', desc:'See any file\'s type, size and SHA-256 fingerprint.',
mount(el){
  fileDrop(el,'<b>Drop one file to inspect</b>','*/*',false,async(files,work)=>{
    const f=files[0];if(!f)return;
    work.innerHTML='<p class="hint">Hashing…</p>';
    const buf=await f.arrayBuffer();
    const h=await crypto.subtle.digest('SHA-256',buf);
    const hex=[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');
    work.innerHTML='<div class="stat-grid">'+
      '<div class="stat"><b>'+esc(f.name)+'</b><span>name</span></div>'+
      '<div class="stat"><b>'+fmtKB(f.size)+'</b><span>size</span></div>'+
      '<div class="stat"><b>'+esc(f.type||'unknown')+'</b><span>type</span></div>'+
      '<div class="stat"><b>'+new Date(f.lastModified).toLocaleDateString()+'</b><span>modified</span></div></div>'+
      '<label class="lbl" style="margin-top:12px">SHA-256</label><div class="out">'+hex+'</div>'+
      '<div class="row" style="margin-top:10px"><button class="btn sm ghost" id="fi-copy">Copy hash</button></div>';
    work.querySelector('#fi-copy').onclick=()=>copy(hex);
  });
}});
})();
