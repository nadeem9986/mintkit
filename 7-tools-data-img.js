/* Data tools + image tools (all local, canvas-based) */
(function(){
const {def, esc, copy, download, toast} = MK;

/* ---- CSV helpers ---- */
function parseCSV(text){
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){
      if(c==='"'){ if(text[i+1]==='"'){cur+='"';i++;} else q=false; }
      else cur+=c;
    }else if(c==='"') q=true;
    else if(c===','){row.push(cur);cur='';}
    else if(c==='\n'||c==='\r'){
      if(c==='\r'&&text[i+1]==='\n')i++;
      row.push(cur);rows.push(row);row=[];cur='';
    }else cur+=c;
  }
  if(cur!==''||row.length){row.push(cur);rows.push(row);}
  return rows.filter(r=>r.some(c=>c!==''));
}
function toCSV(rows){
  return rows.map(r=>r.map(c=>/[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c).join(',')).join('\n');
}

def({id:'csv-json', cat:'data', name:'CSV ↔ JSON Converter', desc:'Convert CSV to JSON objects or a JSON array back to CSV.',
mount(el){
  el.innerHTML='<div class="panel"><textarea class="mono-in" id="cj-in" style="min-height:150px" placeholder=\'Paste CSV (first row = headers) or a JSON array of objects\'></textarea>'+
  '<div class="row"><button class="btn" id="cj-toj">CSV → JSON</button><button class="btn ghost" id="cj-toc">JSON → CSV</button>'+
  '<button class="btn ghost" id="cj-copy">Copy result</button></div></div>'+
  '<div class="panel"><h3>Result</h3><div class="out" id="cj-out"></div></div>';
  const out=el.querySelector('#cj-out');
  el.querySelector('#cj-toj').onclick=()=>{
    try{
      const rows=parseCSV(el.querySelector('#cj-in').value);
      if(!rows.length)throw new Error('Nothing to convert');
      const head=rows[0];
      out.textContent=JSON.stringify(rows.slice(1).map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]??'']))),null,2);
    }catch(e){out.textContent=e.message;}
  };
  el.querySelector('#cj-toc').onclick=()=>{
    try{
      const arr=JSON.parse(el.querySelector('#cj-in').value);
      if(!Array.isArray(arr)||!arr.length)throw new Error('Needs a JSON array of objects');
      const head=[...new Set(arr.flatMap(o=>Object.keys(o)))];
      out.textContent=toCSV([head,...arr.map(o=>head.map(h=>String(o[h]??'')))]);
    }catch(e){out.textContent=e.message;}
  };
  el.querySelector('#cj-copy').onclick=()=>copy(out.textContent);
}});

def({id:'csv-viewer', cat:'data', name:'CSV Viewer', desc:'Render a CSV file or pasted data as a clean table.',
mount(el){
  el.innerHTML='<div class="panel"><textarea class="mono-in" id="cv-in" style="min-height:130px" placeholder="Paste CSV here…"></textarea>'+
  '<div class="row"><button class="btn" id="cv-go">Render table</button><span class="hint" id="cv-info"></span></div></div>'+
  '<div class="panel" style="overflow:auto"><div id="cv-out"></div></div>';
  el.querySelector('#cv-go').onclick=()=>{
    const rows=parseCSV(el.querySelector('#cv-in').value);
    if(!rows.length){el.querySelector('#cv-out').innerHTML='<p class="hint">Nothing to show.</p>';return;}
    el.querySelector('#cv-info').textContent=rows.length+' rows';
    el.querySelector('#cv-out').innerHTML='<table class="tbl"><thead><tr>'+rows[0].map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead>'+
      '<tbody>'+rows.slice(1,301).map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+
      (rows.length>301?'<p class="hint">Showing first 300 rows.</p>':'');
  };
}});

def({id:'json-diff', cat:'data', name:'JSON Diff', desc:'Pretty-print two JSON documents and diff them line by line.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('JSON A','<textarea class="mono-in" id="jd-a" style="min-height:140px"></textarea>')+
    MK.field('JSON B','<textarea class="mono-in" id="jd-b" style="min-height:140px"></textarea>')+'</div>'+
    '<div class="row"><button class="btn" id="jd-go">Diff</button></div></div>'+
    '<div class="panel"><h3>Differences</h3><div class="out" id="jd-out" style="padding:6px 0"></div></div>';
  el.querySelector('#jd-go').onclick=()=>{
    let a,b;
    try{a=JSON.stringify(JSON.parse(el.querySelector('#jd-a').value),null,2).split('\n');}catch(e){el.querySelector('#jd-out').textContent='A: '+e.message;return;}
    try{b=JSON.stringify(JSON.parse(el.querySelector('#jd-b').value),null,2).split('\n');}catch(e){el.querySelector('#jd-out').textContent='B: '+e.message;return;}
    const m=a.length,n=b.length,dp=Array.from({length:m+1},()=>new Uint16Array(n+1));
    for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
    let out='',i=0,j=0;
    while(i<m&&j<n){
      if(a[i]===b[j]){out+='<div class="diff-line">  '+esc(a[i])+'</div>';i++;j++;}
      else if(dp[i+1][j]>=dp[i][j+1])out+='<div class="diff-line diff-del">- '+esc(a[i++])+'</div>';
      else out+='<div class="diff-line diff-add">+ '+esc(b[j++])+'</div>';
    }
    while(i<m)out+='<div class="diff-line diff-del">- '+esc(a[i++])+'</div>';
    while(j<n)out+='<div class="diff-line diff-add">+ '+esc(b[j++])+'</div>';
    el.querySelector('#jd-out').innerHTML=out;
  };
}});

/* ---- image helpers ---- */
function imgDrop(el, label, cb){
  el.innerHTML='<div class="drop" id="'+el.id+'-drop">'+label+'<br><span class="hint">Click or drop an image. It never leaves this device.</span>'+
    '<input type="file" accept="image/*" hidden></div><div id="'+el.id+'-work" style="margin-top:14px"></div>';
  const drop=el.querySelector('.drop'), inp=el.querySelector('input');
  drop.onclick=()=>inp.click();
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');if(e.dataTransfer.files[0])load(e.dataTransfer.files[0]);};
  inp.onchange=()=>inp.files[0]&&load(inp.files[0]);
  function load(file){
    const img=new Image();
    img.onload=()=>{cb(img,file,el.querySelector('#'+el.id+'-work'));};
    img.src=URL.createObjectURL(file);
  }
}
function fmtKB(n){return n>1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(0)+' KB';}

def({id:'image-compressor', cat:'images', name:'Image Compressor', desc:'Shrink JPEG/WebP images with a live quality preview.',
mount(el){
  imgDrop(el,'<b>Drop an image to compress</b>',(img,file,work)=>{
    work.innerHTML='<div class="row">'+MK.field('Quality','<input type="range" id="ic-q" min="5" max="95" value="70" style="width:100%">')+
      '<div class="stat" style="min-width:130px"><b id="ic-size">–</b><span id="ic-orig">was '+fmtKB(file.size)+'</span></div></div>'+
      '<div class="row"><div class="col"><label class="lbl">Preview</label><canvas class="preview" id="ic-cv"></canvas></div></div>'+
      '<div class="row"><button class="btn" id="ic-dl">Download compressed</button></div>';
    const cv=work.querySelector('#ic-cv'),ctx=cv.getContext('2d');
    const maxW=Math.min(img.width,900),sc=maxW/img.width;
    cv.width=img.width;cv.height=img.height;cv.style.maxWidth='100%';
    let blob;
    function go(){
      ctx.drawImage(img,0,0);
      cv.toBlob(b=>{blob=b;work.querySelector('#ic-size').textContent=fmtKB(b.size);},'image/webp',work.querySelector('#ic-q').value/100);
    }
    work.querySelector('#ic-q').oninput=go; go();
    work.querySelector('#ic-dl').onclick=()=>download(file.name.replace(/\.\w+$/,'')+'-compressed.webp',blob);
  });
}});

def({id:'image-converter', cat:'images', name:'Image Converter', desc:'Convert images between PNG, JPEG and WebP locally.',
mount(el){
  imgDrop(el,'<b>Drop an image to convert</b>',(img,file,work)=>{
    work.innerHTML='<div class="row">'+MK.field('Convert to','<select class="sel" id="iv-f"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp" selected>WebP</option></select>')+
      '<button class="btn" id="iv-dl">Convert & download</button><span class="hint" id="iv-info"></span></div>'+
      '<div class="row"><div class="col"><canvas class="preview" id="iv-cv"></canvas></div></div>';
    const cv=work.querySelector('#iv-cv');cv.width=img.width;cv.height=img.height;
    cv.getContext('2d').drawImage(img,0,0);
    work.querySelector('#iv-dl').onclick=()=>{
      const f=work.querySelector('#iv-f').value;
      cv.toBlob(b=>{
        work.querySelector('#iv-info').textContent=fmtKB(file.size)+' → '+fmtKB(b.size);
        download(file.name.replace(/\.\w+$/,'')+'.'+f.split('/')[1],b);
      },f,0.92);
    };
  });
}});

def({id:'image-resizer', cat:'images', name:'Image Resizer', desc:'Resize by pixels or percentage with aspect-ratio lock.',
mount(el){
  imgDrop(el,'<b>Drop an image to resize</b>',(img,file,work)=>{
    work.innerHTML='<div class="row">'+
      MK.field('Width','<input class="tin" id="ir-w" type="number" value="'+img.width+'">')+
      MK.field('Height','<input class="tin" id="ir-h" type="number" value="'+img.height+'">')+
      MK.field('or %','<input class="tin" id="ir-p" type="number" placeholder="50">')+
      '<button class="btn" id="ir-dl">Resize & download</button></div>'+
      '<p class="hint">Original: '+img.width+' × '+img.height+'. Editing one side updates the other.</p>';
    const w=work.querySelector('#ir-w'),h=work.querySelector('#ir-h'),p=work.querySelector('#ir-p'),r=img.width/img.height;
    w.oninput=()=>{h.value=Math.round(w.value/r);p.value='';};
    h.oninput=()=>{w.value=Math.round(h.value*r);p.value='';};
    p.oninput=()=>{if(p.value){w.value=Math.round(img.width*p.value/100);h.value=Math.round(img.height*p.value/100);}};
    work.querySelector('#ir-dl').onclick=()=>{
      const cv=document.createElement('canvas');
      cv.width=+w.value||img.width;cv.height=+h.value||img.height;
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      cv.toBlob(b=>download(file.name.replace(/\.\w+$/,'')+'-'+cv.width+'x'+cv.height+'.png',b),'image/png');
    };
  });
}});

def({id:'image-cropper', cat:'images', name:'Image Cropper', desc:'Drag on the image to pick a crop, then export it.',
mount(el){
  imgDrop(el,'<b>Drop an image to crop</b>',(img,file,work)=>{
    work.innerHTML='<div class="row"><div class="col"><canvas class="preview" id="cr-cv" style="cursor:crosshair"></canvas></div></div>'+
      '<div class="row"><button class="btn" id="cr-dl" disabled>Crop & download</button><span class="hint" id="cr-info">Drag a rectangle on the image</span></div>';
    const cv=work.querySelector('#cr-cv'),ctx=cv.getContext('2d');
    const scale=Math.min(1,800/img.width);
    cv.width=img.width*scale;cv.height=img.height*scale;
    let sx,sy,ex,ey,drag=false;
    function draw(){
      ctx.drawImage(img,0,0,cv.width,cv.height);
      if(ex!=null){
        ctx.strokeStyle='#16a34a';ctx.lineWidth=2;
        ctx.fillStyle='rgba(22,163,74,.12)';
        const x=Math.min(sx,ex),y=Math.min(sy,ey),w=Math.abs(ex-sx),h=Math.abs(ey-sy);
        ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
      }
    }
    const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
    cv.onmousedown=e=>{[sx,sy]=pos(e);ex=ey=null;drag=true;draw();};
    cv.onmousemove=e=>{if(drag){[ex,ey]=pos(e);draw();}};
    cv.onmouseup=()=>{drag=false;
      const dl=work.querySelector('#cr-dl');
      if(ex!=null&&Math.abs(ex-sx)>5&&Math.abs(ey-sy)>5){
        dl.disabled=false;
        work.querySelector('#cr-info').textContent=Math.round(Math.abs(ex-sx)/scale)+' × '+Math.round(Math.abs(ey-sy)/scale)+' px';
      }
    };
    work.querySelector('#cr-dl').onclick=()=>{
      const out=document.createElement('canvas');
      out.width=Math.abs(ex-sx)/scale;out.height=Math.abs(ey-sy)/scale;
      out.getContext('2d').drawImage(img,Math.min(sx,ex)/scale,Math.min(sy,ey)/scale,out.width,out.height,0,0,out.width,out.height);
      out.toBlob(b=>download(file.name.replace(/\.\w+$/,'')+'-crop.png',b),'image/png');
    };
    draw();
  });
}});
})();
