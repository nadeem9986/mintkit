/* PDF and Office conversions (batch 6). Everything runs in the browser.
   Libraries (loaded on demand): pdf.js (Apache-2.0), mammoth (BSD-2-Clause), SheetJS CE (Apache-2.0), pdf-lib, JSZip (MIT). */
(function(){
const {def, esc, copy, toast, field, download} = MK;
const $$ = (el,s)=>el.querySelector(s);
const FILES='files';
function loadLib(src){return new Promise((res,rej)=>{if(document.querySelector('script[src="'+src+'"]'))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(s);});}
let pdfjsP=null;
function loadPdfjs(){
  if(!pdfjsP) pdfjsP=import(new URL('vendor-pdfjs.mjs',document.baseURI).href).then(m=>{m.GlobalWorkerOptions.workerSrc=new URL('vendor-pdfjs-worker.mjs',document.baseURI).href;return m;});
  return pdfjsP;
}
function dropUI(el,label,accept,multi,cb){
  el.innerHTML='<div class="drop">'+label+'<br><span class="hint">Files stay on this device. Nothing is uploaded.</span><input type="file" accept="'+accept+'" '+(multi?'multiple':'')+' hidden></div><div class="work" style="margin-top:14px"></div>';
  const d=$$(el,'.drop'),i=$$(el,'input'),w=$$(el,'.work');
  d.onclick=()=>i.click();d.ondragover=e=>{e.preventDefault();d.classList.add('over');};d.ondragleave=()=>d.classList.remove('over');
  d.ondrop=e=>{e.preventDefault();d.classList.remove('over');cb([...e.dataTransfer.files],w);};i.onchange=()=>cb([...i.files],w);
}
const base=f=>f.name.replace(/\.[^.]+$/,'');
const fmt=n=>n>1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
const xml=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
async function openPdf(f,onPwd){
  const pdfjs=await loadPdfjs();
  const task=pdfjs.getDocument({data:new Uint8Array(await f.arrayBuffer()),fontExtraProperties:true});
  return task.promise;
}

/* ---------- PDF text, images and tables -> structured blocks ---------- */
const fontFlags=(page,name,cache)=>{
  if(cache[name])return cache[name];
  let f='';try{const o=page.commonObjs.get(name);f=(o&&(o.name||'')+' '+(o.fontName||'')+(o.bold?' bold':'')+(o.italic?' italic':''))||'';}catch(e){}
  const r={b:/bold|black|heavy|semibold|demi/i.test(f),i:/italic|oblique/i.test(f)};
  cache[name]=r;return r;
};
const mulM=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
/* find raster images on a page and crop them from a rendering of the page */
async function pageImages(page,pdfjs,ops,lines){
  const OPS=pdfjs.OPS,fn=ops.fnArray,args=ops.argsArray,vp1=page.getViewport({scale:1});
  const boxes=[],pb=[];let ctm=[1,0,0,1,0,0],clip=null,lastP=null,pendClip=false;const st=[];
  for(let i=0;i<fn.length;i++){
    const f=fn[i];
    if(f===OPS.save)st.push([ctm.slice(),clip]);
    else if(f===OPS.restore){if(st.length)[ctm,clip]=st.pop();}
    else if(f===OPS.clip||f===OPS.eoClip)pendClip=true;   /* in pdf.js the clip op comes before its path */
    else if(false){if(lastP)clip=clip?{x0:Math.max(clip.x0,lastP.x0),x1:Math.min(clip.x1,lastP.x1),y0:Math.max(clip.y0,lastP.y0),y1:Math.min(clip.y1,lastP.y1)}:{x0:lastP.x0,x1:lastP.x1,y0:lastP.y0,y1:lastP.y1};}
    else if(f===OPS.transform)ctm=mulM(ctm,args[i]);
    else if(f===OPS.paintFormXObjectBegin){st.push([ctm.slice(),clip]);if(args[i]&&args[i][0])ctm=mulM(ctm,args[i][0]);}
    else if(f===OPS.paintFormXObjectEnd){if(st.length)[ctm,clip]=st.pop();}
    else if(f===OPS.constructPath){
      const mm=args[i]&&args[i][2];
      if(mm&&mm[0]!==undefined&&isFinite(mm[0])&&isFinite(mm[2])){
        const xs=[mm[0],mm[2]],ys=[mm[1],mm[3]],X=[],Y=[];
        for(const u of xs)for(const v of ys){X.push(ctm[0]*u+ctm[2]*v+ctm[4]);Y.push(ctm[1]*u+ctm[3]*v+ctm[5]);}
        const b={x0:Math.min(...X),x1:Math.max(...X),y0:Math.min(...Y),y1:Math.max(...Y),n:1};
        b.thin=(b.x1-b.x0<1.5||b.y1-b.y0<1.5)?1:0;
        lastP=b;
        if(pendClip){pendClip=false;clip=clip?{x0:Math.max(clip.x0,b.x0),x1:Math.min(clip.x1,b.x1),y0:Math.max(clip.y0,b.y0),y1:Math.min(clip.y1,b.y1)}:{x0:b.x0,x1:b.x1,y0:b.y0,y1:b.y1};}
        if((b.x1-b.x0)*(b.y1-b.y0)>0.6*vp1.width*vp1.height)continue;   /* page background */
        if(b.x1>-1e4&&b.x0<1e4)pb.push(b);
      }
    }
    else if(f===OPS.paintImageXObject||f===OPS.paintInlineImageXObject||f===OPS.paintImageMaskXObject||f===OPS.paintJpegXObject){
      const xs=[],ys=[];for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){xs.push(ctm[0]*u+ctm[2]*v+ctm[4]);ys.push(ctm[1]*u+ctm[3]*v+ctm[5]);}
      const bx={x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
      let w=bx.x1-bx.x0,h=bx.y1-bx.y0;
      if(clip){   /* pictures hidden or trimmed by a clip path: skip the hidden ones, crop the trimmed ones */
        const ix0=Math.max(bx.x0,clip.x0),ix1=Math.min(bx.x1,clip.x1),iy0=Math.max(bx.y0,clip.y0),iy1=Math.min(bx.y1,clip.y1);
        if(ix1-ix0<4||iy1-iy0<4||(ix1-ix0)*(iy1-iy0)<0.05*w*h)continue;
        if((ix1-ix0)*(iy1-iy0)<0.97*w*h){bx.x0=ix0;bx.x1=ix1;bx.y0=iy0;bx.y1=iy1;bx.cut=true;w=ix1-ix0;h=iy1-iy0;}
      }
      if(w<24||h<24)continue;
      if(w*h>0.85*vp1.width*vp1.height)continue;               /* full-page background or scan */
      if(boxes.some(o=>Math.abs(o.x0-bx.x0)<2&&Math.abs(o.y1-bx.y1)<2&&Math.abs(o.x1-bx.x1)<2))continue;
      if(f===OPS.paintImageXObject&&typeof args[i][0]==='string'&&Math.abs(ctm[1])<1e-3&&Math.abs(ctm[2])<1e-3&&ctm[0]>0&&ctm[3]>0&&!bx.cut)bx.name=args[i][0];
      boxes.push(bx);
    }
  }
  /* vector figures: cluster nearby drawn paths that look like a chart or diagram, not a table rule */
  const clusters=[];
  for(const b of pb){
    let c=clusters.find(c=>b.x0<=c.x1+8&&b.x1>=c.x0-8&&b.y0<=c.y1+8&&b.y1>=c.y0-8);
    if(c){c.x0=Math.min(c.x0,b.x0);c.x1=Math.max(c.x1,b.x1);c.y0=Math.min(c.y0,b.y0);c.y1=Math.max(c.y1,b.y1);c.n++;c.thin+=b.thin;}
    else clusters.push({...b});
  }
  for(let k=0;k<3;k++)for(let a=0;a<clusters.length;a++)for(let b=a+1;b<clusters.length;b++){const p=clusters[a],q=clusters[b];if(p&&q&&q.x0<=p.x1+8&&q.x1>=p.x0-8&&q.y0<=p.y1+8&&q.y1>=p.y0-8){p.x0=Math.min(p.x0,q.x0);p.x1=Math.max(p.x1,q.x1);p.y0=Math.min(p.y0,q.y0);p.y1=Math.max(p.y1,q.y1);p.n+=q.n;p.thin+=q.thin;clusters.splice(b,1);b--;}}
  for(const c of clusters){
    const w=c.x1-c.x0,h=c.y1-c.y0;
    if(c.n<15||w<60||h<50||w*h>0.7*vp1.width*vp1.height||c.thin/c.n>0.8)continue;
    if(boxes.some(o=>o.x0<=c.x0+4&&o.x1>=c.x1-4&&o.y0<=c.y0+4&&o.y1>=c.y1-4))continue;
    boxes.push({x0:c.x0,x1:c.x1,y0:c.y0,y1:c.y1,vec:true});
  }
  for(const bx of boxes){ if(!bx.vec)continue;      /* pull in axis labels and titles that sit just outside the drawn paths */
    for(let k=0;k<3;k++)for(const l of lines||[]){
      if(l.text.length>24)continue;
      const lx1=l.endX||l.x+l.text.length*l.h*0.5;
      if(l.x>=bx.x0-40&&lx1<=bx.x1+40&&l.y>=bx.y0-22&&l.y<=bx.y1+22){bx.x0=Math.min(bx.x0,l.x);bx.x1=Math.max(bx.x1,lx1);bx.y0=Math.min(bx.y0,l.y-l.h*0.3);bx.y1=Math.max(bx.y1,l.y+l.h);}
    }
    bx.x0=Math.max(0,bx.x0-2);bx.y0=Math.max(0,bx.y0-2);bx.x1=Math.min(vp1.width,bx.x1+2);bx.y1=Math.min(vp1.height,bx.y1+2);
  }
  if(!boxes.length)return [];
  let cv=null,vp=null;
  const crop=async bx=>{
    if(!cv){const sc=Math.min(2.5,1800/vp1.width);vp=page.getViewport({scale:sc});
      cv=document.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
      const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
      await page.render({canvasContext:cx,canvas:cv,viewport:vp}).promise;}
    const p0=vp.convertToViewportPoint(bx.x0,bx.y1),p1=vp.convertToViewportPoint(bx.x1,bx.y0);
    const x=Math.max(0,Math.floor(Math.min(p0[0],p1[0]))),y=Math.max(0,Math.floor(Math.min(p0[1],p1[1])));
    const w=Math.min(cv.width-x,Math.ceil(Math.abs(p1[0]-p0[0]))),h=Math.min(cv.height-y,Math.ceil(Math.abs(p1[1]-p0[1])));
    if(w<8||h<8)return null;
    const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(cv,x,y,w,h,0,0,w,h);
    return c;
  };
  /* the picture itself, at its own resolution and with transparency, when pdf.js has decoded it */
  const raw=bx=>{
    if(!bx.name)return null;
    let o=null;try{o=page.objs.get(bx.name);}catch(e){return null;}
    if(!o||!o.width||!o.height)return null;
    const sc=Math.min(1,1600/Math.max(o.width,o.height)),W=Math.max(1,Math.round(o.width*sc)),H=Math.max(1,Math.round(o.height*sc));
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
    if(o.bitmap){g.drawImage(o.bitmap,0,0,W,H);return c;}
    if(o.data&&(o.kind===3||o.kind===2)&&o.data.length>=o.width*o.height*(o.kind===3?4:3)){
      const rgba=new Uint8ClampedArray(o.width*o.height*4);
      if(o.kind===3)rgba.set(o.data.subarray(0,rgba.length));else for(let i=0,j=0;i<o.data.length&&j<rgba.length;i+=3,j+=4){rgba[j]=o.data[i];rgba[j+1]=o.data[i+1];rgba[j+2]=o.data[i+2];rgba[j+3]=255;}
      const t=document.createElement('canvas');t.width=o.width;t.height=o.height;t.getContext('2d').putImageData(new ImageData(rgba,o.width,o.height),0,0);g.drawImage(t,0,0,W,H);return c;
    }
    return null;
  };
  const out=[];
  for(const bx of boxes){
    let c=null;try{c=raw(bx);}catch(e){c=null;}
    if(c){   /* a picture whose pixels are all transparent is invisible on the page: leave it out */
      try{const t=document.createElement('canvas');t.width=Math.min(64,c.width);t.height=Math.min(64,c.height);const g=t.getContext('2d');g.drawImage(c,0,0,t.width,t.height);const d=g.getImageData(0,0,t.width,t.height).data;let mx=0;for(let k=3;k<d.length;k+=4)if(d[k]>mx)mx=d[k];if(mx<8)continue;}catch(e){}
    }
    if(!c)c=await crop(bx);
    if(!c)continue;
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));
    out.push({img:new Uint8Array(await blob.arrayBuffer()),url:URL.createObjectURL(blob),pw:bx.x1-bx.x0,ph:bx.y1-bx.y0,x:bx.x0,x1:bx.x1,y:bx.y1,y0:bx.y0,vec:!!bx.vec,text:''});
  }
  return out;
}
const runsText=r=>r.map(x=>x.t).join('');
async function extractBlocks(pdf, progress, onPage){
  const pdfjs=await loadPdfjs();
  const pages=[],pageImgs=[],pageW=[],pageH=[];const hf={lines:[],imgs:[],h:842};
  for(let p=1;p<=pdf.numPages;p++){
    progress&&progress(p,pdf.numPages);
    const page=await pdf.getPage(p);
    let ops=null;try{ops=await page.getOperatorList();}catch(e){}
    const tc=await page.getTextContent(),fc={};
    const lines=[];let cur=null;
    const addRun=(l,t,fl)=>{const last=l.runs[l.runs.length-1];if(last&&last.b===fl.b&&last.i===fl.i)last.t+=t;else l.runs.push({t,b:fl.b,i:fl.i});};
    for(const it of tc.items){
      if(!('str' in it))continue;
      const h=Math.abs(it.height)||Math.abs(it.transform[3])||10,x=it.transform[4],y=it.transform[5];
      if(it.str===''){ if(it.hasEOL&&cur){lines.push(cur);cur=null;} continue; }
      const fl=fontFlags(page,it.fontName,fc);
      if(cur&&it.str.trim()===''&&it.width>h*0.7&&Math.abs(y-cur.y)<0.4*Math.max(h,cur.h)){addRun(cur,'\t',fl);cur.endX=x+it.width;continue;}
      if(cur && Math.abs(y-cur.y)<0.4*Math.max(h,cur.h) && x>=cur.endX-h*0.5){
        const gap=x-cur.endX,cl=runsText(cur.runs);
        const sep=gap>h*0.8?'\t':gap>h*0.18&&!/\s$/.test(cl)&&!/^\s/.test(it.str)?' ':'';
        if(sep)addRun(cur,sep,{b:cur.runs[cur.runs.length-1].b,i:cur.runs[cur.runs.length-1].i});
        addRun(cur,it.str,fl);cur.endX=x+it.width;cur.h=Math.max(cur.h,h);
      }else{
        if(cur)lines.push(cur);
        cur={runs:[{t:it.str,b:fl.b,i:fl.i}],x,y,h,endX:x+it.width};
      }
      if(it.hasEOL){lines.push(cur);cur=null;}
    }
    if(cur)lines.push(cur);
    const fin=lines.map(l=>{const r=l.runs.map(o=>({...o}));if(r.length){r[0].t=r[0].t.replace(/^\s+/,'');r[r.length-1].t=r[r.length-1].t.replace(/\s+$/,'');}return {runs:r.filter(o=>o.t),x:l.x,y:l.y,h:l.h,endX:l.endX,text:r.map(o=>o.t).join('').trim()};}).filter(l=>l.text);
    let imgs=[];
    if(ops){try{imgs=await pageImages(page,pdfjs,ops,fin);}catch(e){imgs=[];}}
    const vf=imgs.filter(m=>m.vec);
    if(vf.length){for(let q=fin.length-1;q>=0;q--){const l=fin[q];if(vf.some(m=>l.x>=m.x-2&&l.x<=m.x1+2&&l.y>=m.y0-2&&l.y<=m.y+2))fin.splice(q,1);}}
    pageW.push(page.getViewport({scale:1}).width);pageH.push(page.getViewport({scale:1}).height);
    pages.push(fin);
    pageImgs.push(imgs);
    if(onPage)await onPage(p,pdf.numPages,page,pages[pages.length-1],imgs);
  }
  /* running headers/footers: text lines and pictures repeated at the same spot on many pages are dropped */
  if(pages.length>=4){
    const need=Math.max(3,Math.ceil(pages.length*0.3)),tk=l=>l.text.replace(/\d+/g,'#').toLowerCase().slice(0,80)+'@'+Math.round(l.y/4),ik=m=>[Math.round(m.x/4),Math.round(m.y/4),Math.round(m.pw/4),Math.round(m.ph/4)].join(',');
    const tc={},ic={};
    pages.forEach((L,pi)=>{new Set(L.map(tk)).forEach(k=>tc[k]=(tc[k]||0)+1);new Set(pageImgs[pi].map(ik)).forEach(k=>ic[k]=(ic[k]||0)+1);});
    let hp=0,hb=-1;pages.forEach((L,pi)=>{const c=L.filter(l=>tc[tk(l)]>=need).length+pageImgs[pi].filter(m=>ic[ik(m)]>=need).length;if(c>hb){hb=c;hp=pi;}});hf.h=pageH[hp];
    hf.first=pageImgs[0].some(m=>m.y>pageH[0]*0.8)&&!pageImgs[0].some(m=>ic[ik(m)]>=need);/* cover page has its own pictures at the top and no running header */
    pages.forEach((L,pi)=>{for(let q=L.length-1;q>=0;q--)if(tc[tk(L[q])]>=need){if(pi===hp)hf.lines.push(L[q]);L.splice(q,1);}
      if(pi===hp)hf.imgs=pageImgs[pi].filter(m=>ic[ik(m)]>=need);
      pageImgs[pi]=pageImgs[pi].filter(m=>ic[ik(m)]<need);});
  }
  /* body font size = most common (weighted by chars) */
  const hist={};pages.forEach(L=>L.forEach(l=>{const k=Math.round(l.h);hist[k]=(hist[k]||0)+l.text.length;}));
  const body=+(Object.entries(hist).sort((a,b)=>b[1]-a[1])[0]||[11])[0]||11;
  const bulletRe=/^([\u2022\u25cf\u25cb\u25e6\u25aa\u25a0\u2013\u2014\u00b7\uf0b7\uf0a7\ue000-\uf8ff*]|-\s|\d{1,3}[.)]\s|\(?[a-zA-Z]\)\s|[a-z]\.\s|[ivx]{1,4}\.\s|o\t)/;
  const out=[];
  pages.forEach((L,pi)=>{
    const blocks=[];let para=null,prev=null;
    const mk=l=>({runs:l.runs.map(o=>({...o})),text:l.text,x:l.x,y:l.y,size:l.h,pageW:pageW[pi],center:l.x>pageW[pi]*0.12&&Math.abs((l.x+l.endX)/2-pageW[pi]/2)<8});
    for(let li=0;li<L.length;li++){
      const l=L[li];
      /* table: 3+ consecutive lines split into the same number of short cells */
      const cells=l.text.split('\t').map(c=>c.trim()).filter(Boolean);
      const markerFirst=cells.length>=2&&/^(?:[^\w\s]|[a-zA-Z0-9]{1,3}[.)]|o)$/.test(cells[0]),leader=/\.{5,}/.test(l.text);
      if(cells.length>=2&&!markerFirst&&!leader&&cells.every(c=>c.length<60)){
        let lj=li+1;const rows=[l];
        while(lj<L.length){const c2=L[lj].text.split('\t').map(c=>c.trim()).filter(Boolean);if(c2.length===cells.length&&!/^(?:[^\w\s]|[a-zA-Z0-9]{1,3}[.)]|o)$/.test(c2[0])&&c2.every(c=>c.length<60)){rows.push(L[lj]);lj++;}else break;}
        if(rows.length>=3){
          blocks.push({table:rows.map(r=>r.text.split('\t').map(c=>c.trim()).filter(Boolean)),text:rows.map(r=>r.text.replace(/\t/g,' ')).join(' '),x:l.x,y:l.y,size:l.h});
          li=lj-1;para=null;prev=null;continue;
        }
      }
      const heading=l.h>body*1.22&&l.text.length<140;
      const bullet=bulletRe.test(l.text.trim());
      const newPara=!para||heading||para.heading||bullet||/\.{5,}/.test(l.text)||/\.{5,}/.test(para.text)||(prev&&(prev.y-l.y>prev.h*1.75||l.y>prev.y+prev.h*0.5));
      if(newPara){ para=mk(l); para.heading=heading; para.bullet=bullet; blocks.push(para); }
      else{
        para.center=false;
        if(/[A-Za-z]-$/.test(para.text)&&/^[a-z]/.test(l.text)){para.text+=l.text;para.runs.push(...l.runs.map(o=>({...o})));}
        else{para.text+=' '+l.text;para.runs.push({t:' ',b:false,i:false},...l.runs.map(o=>({...o})));}
      }
      prev=l;
    }
    /* place images in reading order: after the last text block above them in the same column */
    for(const im of pageImgs[pi].slice().sort((a,b)=>Math.abs(a.y-b.y)<4?a.x-b.x:b.y-a.y)){
      let at=-1;
      blocks.forEach((k,bi)=>{if(k.img?k.y>=im.y-4:(k.y>=im.y-2&&k.x>=im.x-20&&k.x<=im.x1))at=bi;});
      blocks.splice(at+1,0,{img:im.img,url:im.url,pw:im.pw,ph:im.ph,text:'',x:im.x,y:im.y,y0:im.y0});
    }
    for(let q=blocks.length-1;q>0;q--){const a=blocks[q-1],b=blocks[q];if(a.img&&b.img&&Math.abs((a.y+a.y0)/2-(b.y+b.y0)/2)<Math.max(a.ph,b.ph)/2){(a.more=a.more||[]).push(b,...(b.more||[]));blocks.splice(q,1);}}
    out.push(blocks);
  });
  return {pages:out,body,hf};
}
/* ---------- live conversion preview ---------- */
function pvUI(w,opts){
  opts=opts||{};
  const box=MK.h('<div class="mkpv"><div class="mkpv-bar"><i></i></div><p class="hint mkpv-step">Starting\u2026</p>'+
    '<div class="mkpv-grid"><div class="mkpv-card"><div class="mkpv-cap">PDF page <b class="pvn">\u2013</b></div><div class="mkpv-src"><canvas></canvas></div></div>'+
    '<div class="mkpv-card"><div class="mkpv-cap">'+(opts.target||'Word document')+' <span class="hint pvs"></span></div><div class="mkpv-doc"></div></div></div></div>');
  w.appendChild(box);
  const bar=box.querySelector('.mkpv-bar i'),step=box.querySelector('.mkpv-step'),cv=box.querySelector('canvas'),doc=box.querySelector('.mkpv-doc'),pvn=box.querySelector('.pvn'),pvs=box.querySelector('.pvs');
  const set=(pct,txt)=>{bar.style.width=pct+'%';if(txt)step.textContent=txt;};
  const raf=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  return {
    set,
    async page(p,n,page,lines,imgs){
      set(Math.round(p/n*60),'Reading page '+p+' of '+n+'\u2026');
      pvn.textContent=p+' / '+n;
      try{
        const vp0=page.getViewport({scale:1}),sc=Math.min(1.2,240/vp0.width),vp=page.getViewport({scale:sc});
        cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
        const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
        await page.render({canvasContext:cx,canvas:cv,viewport:vp}).promise;
      }catch(e){}
      const sec=document.createElement('div');sec.className='mkpv-pg';
      sec.innerHTML='<div class="mkpv-pgn">Page '+p+'</div>';
      doc.appendChild(sec);
      for(const l of lines.slice(0,40)){
        const d=document.createElement('div');d.className='mkpv-raw';d.textContent=l.text.replace(/\t/g,'    ');sec.appendChild(d);
      }
      if(lines.length>40){const d=document.createElement('div');d.className='hint';d.textContent='\u2026 '+(lines.length-40)+' more lines';sec.appendChild(d);}
      (imgs||[]).forEach(im=>{const i=document.createElement('img');i.src=im.url;i.className='mkpv-img';sec.appendChild(i);});
      doc.scrollTop=doc.scrollHeight;
      await raf();
    },
    async final(pages,body,text){
      set(70,'Building paragraphs and headings\u2026');
      doc.innerHTML='';pvs.textContent='';
      let shown=0;
      for(let pi=0;pi<pages.length;pi++){
        const sec=document.createElement('div');sec.className='mkpv-pg';
        sec.innerHTML='<div class="mkpv-pgn">Page '+(pi+1)+'</div>';
        for(const k of pages[pi]){
          if(k.img){[k,...(k.more||[])].forEach(m=>{const i=document.createElement('img');i.src=m.url;i.className='mkpv-img';i.style.display='inline-block';i.style.marginRight='6px';sec.appendChild(i);});continue;}
          if(k.table){const t=document.createElement('table');t.className='mkpv-tbl';k.table.forEach(r=>{const tr=t.insertRow();r.forEach(c=>{tr.insertCell().textContent=c;});});sec.appendChild(t);continue;}
          const e=document.createElement(text?'p':(k.heading?(k.size>body*1.5?'h3':'h4'):'p'));
          e.className=k.heading&&!text?'mkpv-h':'mkpv-p';
          if(!k.heading&&!text&&k.runs){k.runs.forEach(r=>{let n=document.createTextNode(r.t.replace(/\t/g,'    '));if(r.i){const x=document.createElement('i');x.appendChild(n);n=x;}if(r.b){const x=document.createElement('b');x.appendChild(n);n=x;}e.appendChild(n);});}
          else e.textContent=k.text.replace(/\t/g,'    ');
          if(k.bullet&&!text)e.style.paddingLeft='14px';
          sec.appendChild(e);
        }
        doc.appendChild(sec);shown++;
        set(70+Math.round((pi+1)/pages.length*25),'Building page '+(pi+1)+' of '+pages.length+'\u2026');
        if(pi<8||pi%5===0){doc.scrollTop=doc.scrollHeight;await raf();}
      }
      doc.scrollTop=0;
    },
    done(txt){set(100,txt);box.classList.add('done');}
  };
}
window.__mkExtract=extractBlocks;

/* ---------- DOCX writer ---------- */
async function buildDocx(pages,body,hf){
  await loadLib('vendor-jszip.js');
  const z=new JSZip();
  z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
  z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  z.file('word/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="250" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style></w:styles>');
  const xs0=[];pages.forEach(p=>p.forEach(k=>{if(!k.img&&!k.table&&!k.bullet&&k.x>20)xs0.push(Math.round(k.x));}));const marginX=xs0.length?xs0.sort((p,q)=>p-q)[Math.floor(xs0.length*0.05)]:56;
  let b='',nImg=0;const rels=[];
  let curSz=0;const rpr=r=>(r.b||r.i||curSz?'<w:rPr>'+(r.b?'<w:b/>':'')+(r.i?'<w:i/>':'')+(curSz?'<w:sz w:val="'+curSz+'"/><w:szCs w:val="'+curSz+'"/>':'')+'</w:rPr>':'');
  const runXml=runs=>runs.map(r=>r.t.split('\t').map(t=>'<w:r>'+rpr(r)+'<w:t xml:space="preserve">'+xml(t)+'</w:t></w:r>').join('<w:r><w:tab/></w:r>')).join('');
  const maxW=6120000;
  pages.forEach((blocks,pi)=>{
    if(pi>0)b+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    blocks.forEach(k=>{
      if(k.img){
        const row=[k,...(k.more||[])];let tw=row.reduce((a,m)=>a+m.pw*12700,0);const f=tw>maxW?maxW/tw:1;
        b+='<w:p><w:pPr><w:keepNext/>'+(k.center?'<w:jc w:val="center"/>':'')+'</w:pPr>'+row.map(m=>{
          nImg++;let cx=Math.round(m.pw*12700*f),cy=Math.round(m.ph*12700*f);if(cx>maxW){cy=Math.round(cy*maxW/cx);cx=maxW;}
          z.file('word/media/image'+nImg+'.png',m.img);rels.push('<Relationship Id="rIdImg'+nImg+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image'+nImg+'.png"/>');
          return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+nImg+'" name="Picture '+nImg+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="'+nImg+'" name="image'+nImg+'.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg'+nImg+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'+(m===row[row.length-1]?'':'<w:r><w:t xml:space="preserve">  </w:t></w:r>');
        }).join('')+'</w:p>';
        return;
      }
      if(k.table){
        const nc=Math.max(...k.table.map(r=>r.length)),bd='<w:top w:val="single" w:sz="4" w:color="888888"/><w:left w:val="single" w:sz="4" w:color="888888"/><w:bottom w:val="single" w:sz="4" w:color="888888"/><w:right w:val="single" w:sz="4" w:color="888888"/><w:insideH w:val="single" w:sz="4" w:color="888888"/><w:insideV w:val="single" w:sz="4" w:color="888888"/>';
        b+='<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>'+bd+'</w:tblBorders></w:tblPr><w:tblGrid>'+Array(nc).fill('<w:gridCol w:w="'+Math.floor(9638/nc)+'"/>').join('')+'</w:tblGrid>'+
          k.table.map(r=>'<w:tr>'+Array.from({length:nc},(_,ci)=>'<w:tc><w:tcPr><w:tcW w:w="'+Math.floor(9638/nc)+'" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r><w:t xml:space="preserve">'+xml(r[ci]||'')+'</w:t></w:r></w:p></w:tc>').join('')+'</w:tr>').join('')+'</w:tbl><w:p/>';
        return;
      }
      const boldChars=(k.runs||[]).reduce((a,r)=>a+(r.b?r.t.length:0),0),isH=k.heading&&boldChars>=k.text.length*0.5;
      const style=isH?(k.size>body*1.5?'Heading1':'Heading2'):'';
      curSz=(!style&&Math.abs(k.size-body)>0.6)?Math.max(8,Math.min(120,Math.round(k.size*2))):0;
      let runs=k.runs&&k.runs.length?k.runs:[{t:k.text}];
      let ppr=style?'<w:pStyle w:val="'+style+'"/>':'';
      if(k.bullet&&!style){
        const m=k.text.match(/^(\S+)\s+/);
        if(m){runs=runs.map(r=>({...r}));let rm=m[0].length,i=0;while(rm>0&&i<runs.length){const t=runs[i].t;if(t.length<=rm){rm-=t.length;runs.splice(i,1);}else{runs[i].t=t.slice(rm);rm=0;}}runs.unshift({t:(/^[\ue000-\uf8ff]$/.test(m[1])?'\u2022':m[1])+'\t',b:false,i:false});}
        ppr+='<w:ind w:left="'+(360+Math.round(Math.max(0,Math.min(k.x-marginX,300))/18)*360)+'" w:hanging="360"/>';
      }
      const toc=/\.{5,}/.test(k.text)&&!style;
      if(toc){runs=runs.map(r=>({...r,t:r.t.replace(/[\s\t]*\.{5,}[\s\t]*/g,'\t')}));ppr+='<w:tabs><w:tab w:val="left" w:pos="700"/><w:tab w:val="right" w:leader="dot" w:pos="9638"/></w:tabs>';}
      if(k.center&&!k.bullet)ppr+='<w:jc w:val="center"/>';
      b+='<w:p>'+(ppr?'<w:pPr>'+ppr+'</w:pPr>':'')+(style?k.text.split('\t').map(t=>'<w:r><w:t xml:space="preserve">'+xml(t)+'</w:t></w:r>').join('<w:r><w:tab/></w:r>'):runXml(runs))+'</w:p>';
    });
  });
  /* running header and footer from the repeated items (trailing page numbers become a PAGE field) */
  let sect='';const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  const part=(name,tag,lines,imgs)=>{
    if(!lines.length&&!imgs.length)return '';
    let x='',hr=[],n=0;
    const rows=[];imgs.slice().sort((p,q)=>q.y-p.y||p.x-q.x).forEach(m=>{const r=rows[rows.length-1];if(r&&Math.abs((r[0].y+r[0].y0)/2-(m.y+m.y0)/2)<Math.max(r[0].ph,m.ph)/2)r.push(m);else rows.push([m]);});
    rows.forEach(row=>{x+='<w:p>'+row.map(m=>{n++;z.file('word/media/'+name+n+'.png',m.img);hr.push('<Relationship Id="rId'+n+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/'+name+n+'.png"/>');const cx=Math.round(m.pw*12700*0.8),cy=Math.round(m.ph*12700*0.8);
      return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+(900+n)+'" name="'+name+n+'"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="'+(900+n)+'" name="'+name+n+'.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId'+n+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r><w:r><w:t xml:space="preserve">  </w:t></w:r>';}).join('')+'</w:p>';});
    const tl=lines.slice().sort((p,q)=>q.y-p.y||p.x-q.x);const grp=[];tl.forEach(l=>{const g=grp[grp.length-1];if(g&&Math.abs(g[0].y-l.y)<3)g.push(l);else grp.push([l]);});
    grp.forEach(g=>{x+='<w:p>'+g.map((l,gi)=>{const m=l.text.match(/^(.*?)(\d+)\s*$/);const sz=Math.max(12,Math.round(l.h*2));const rp='<w:rPr><w:sz w:val="'+sz+'"/></w:rPr>';
      const t=m?m[1]:l.text;return (gi?'<w:r><w:tab/></w:r>':'')+'<w:r>'+rp+'<w:t xml:space="preserve">'+xml(t)+'</w:t></w:r>'+(m?'<w:fldSimple w:instr="PAGE"><w:r>'+rp+'<w:t>1</w:t></w:r></w:fldSimple>':'');}).join('')+'</w:p>';});
    z.file('word/'+name+'1.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:'+tag+' '+NS+'>'+x+'</w:'+tag+'>');
    if(hr.length)z.file('word/_rels/'+name+'1.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+hr.join('')+'</Relationships>');
    return name;
  };
  if(hf&&(hf.lines.length||hf.imgs.length)){
    const top=m=>m.y>hf.h/2;
    const hn=part('header','hdr',hf.lines.filter(top),hf.imgs.filter(top)),fn=part('footer','ftr',hf.lines.filter(l=>!top(l)),hf.imgs.filter(m=>!top(m)));
    let ct='',dr='';
    if(hn){ct+='<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>';dr+='<Relationship Id="rIdHdr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>';sect+='<w:headerReference w:type="default" r:id="rIdHdr"/>';if(hf.first){z.file('word/header2.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr '+NS+'><w:p/></w:hdr>');ct+='<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>';dr+='<Relationship Id="rIdHdr2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header2.xml"/>';sect+='<w:headerReference w:type="first" r:id="rIdHdr2"/>';}}
    if(fn){ct+='<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>';dr+='<Relationship Id="rIdFtr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>';sect+='<w:footerReference w:type="default" r:id="rIdFtr"/>'+(hf.first?'<w:footerReference w:type="first" r:id="rIdFtr"/>':'');}
    rels.push(dr);
    const ctx=await z.file('[Content_Types].xml').async('string');z.file('[Content_Types].xml',ctx.replace('</Types>',ct+'</Types>'));
  }
  if(rels.length)z.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'+rels.join('')+'</Relationships>');
  if(!b)b='<w:p/>';
  z.file('word/document.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>'+b+'<w:sectPr>'+sect+'<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="'+(hf&&hf.imgs.some(m=>m.y>hf.h/2)?1500:1134)+'" w:right="1134" w:bottom="1134" w:left="1134" w:header="400" w:footer="500" w:gutter="0"/>'+(hf&&hf.first&&hf.imgs.some(m=>m.y>hf.h/2)?'<w:titlePg/>':'')+'</w:sectPr></w:body></w:document>');
  return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
window.__mkDocx=buildDocx;

const NOTE='<p class="hint">Honest limits: this keeps text, headings, bullet lists, bold/italic, embedded pictures, charts drawn as vector graphics, and tables found by spacing. Exact layout, columns, fonts, equations, merged cells and borderless irregular tables are not kept. Scanned PDFs (pictures of pages) have no text to extract and need OCR, which this tool does not do.</p>';

def({id:'pdf-to-word',cat:FILES,name:'PDF to Word Converter',desc:'Convert a PDF to an editable Word (.docx) file. Text, headings, lists, bold/italic, pictures, charts and simple tables are kept; runs on your device.',
mount(el){
  dropUI(el,'Drop a PDF here or click to choose','application/pdf',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b> <span class="hint">'+fmt(f.size)+'</span><p class="hint" id="m">Reading\u2026</p></div>'+NOTE;
    try{
      const pdf=await openPdf(f);
      const pv=pvUI(w,{target:'Word document'});
      const {pages,body,hf}=await extractBlocks(pdf,(p,n)=>{$$(w,'#m').textContent='Reading page '+p+' of '+n+'\u2026';},(p,n,page,lines,imgs)=>pv.page(p,n,page,lines,imgs));
      const chars=pages.reduce((a,b)=>a+b.reduce((c,k)=>c+k.text.length,0),0);
      if(chars<20){$$(w,'#m').innerHTML='<span class="err">No selectable text found. This looks like a scanned PDF, which needs OCR. Nothing was converted.</span>';pv.set(100,'No text found');return;}
      await pv.final(pages,body,false);
      pv.set(97,'Writing the .docx file\u2026');
      const blob=await buildDocx(pages,body,hf);
      pv.done('Done. The preview shows exactly the text that went into the file.');
      $$(w,'#m').innerHTML='Done: '+pdf.numPages+' page(s), '+chars.toLocaleString()+' characters. <button class="btn sm" id="dl">Download .docx</button>';
      $$(w,'#dl').onclick=()=>download(base(f)+'.docx',blob);
    }catch(e){$$(w,'#m').innerHTML='<span class="err">Could not read this PDF: '+esc(e.message||e)+'</span>';}
  });
}});

def({id:'pdf-to-text',cat:FILES,name:'PDF to Text Converter',desc:'Extract the text from a PDF as a plain .txt file you can copy.',
mount(el){
  dropUI(el,'Drop a PDF here or click to choose','application/pdf',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b><p class="hint" id="m">Reading\u2026</p></div>';
    try{
      const pdf=await openPdf(f);const {pages}=await extractBlocks(pdf,(p,n)=>{$$(w,'#m').textContent='Reading page '+p+' of '+n+'\u2026';});
      const txt=pages.map((b,i)=>(pages.length>1?'--- Page '+(i+1)+' ---\n':'')+b.map(k=>k.text).join('\n\n')).join('\n\n');
      if(txt.replace(/---.*---|\s/g,'').length<5){$$(w,'#m').innerHTML='<span class="err">No selectable text found (scanned PDF). OCR is not supported.</span>';return;}
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b> <span class="hint">'+pdf.numPages+' page(s)</span><textarea readonly style="min-height:260px;margin-top:10px" id="o"></textarea><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button><button class="btn sm" id="d">Download .txt</button></div></div>';
      $$(w,'#o').value=txt;$$(w,'#c').onclick=()=>copy(txt);$$(w,'#d').onclick=()=>download(base(f)+'.txt',new Blob([txt],{type:'text/plain'}));
    }catch(e){$$(w,'#m').innerHTML='<span class="err">Could not read this PDF: '+esc(e.message||e)+'</span>';}
  });
}});

def({id:'pdf-to-images',cat:FILES,name:'PDF to JPG / PNG Converter',desc:'Turn every PDF page into a JPG or PNG image, downloaded as a ZIP.',
mount(el){
  dropUI(el,'Drop a PDF here or click to choose','application/pdf',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    try{
      const pdf=await openPdf(f);
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b> <span class="hint">'+pdf.numPages+' page(s)</span><div class="row" style="margin-top:12px">'+field('Format','<select class="sel" id="fm"><option value="jpeg">JPG</option><option value="png">PNG</option></select>')+field('Quality','<select class="sel" id="sc"><option value="1">Standard (72 dpi)</option><option value="2" selected>High (144 dpi)</option><option value="3">Very high (216 dpi)</option></select>')+'<button class="btn" id="go">Convert</button></div><p class="hint" id="m"></p><div id="pv" class="row"></div></div>';
      $$(w,'#go').onclick=async()=>{
        try{await loadLib('vendor-jszip.js');const z=new JSZip(),fm=$$(w,'#fm').value,sc=+$$(w,'#sc').value,ext=fm==='png'?'png':'jpg';$$(w,'#pv').innerHTML='';
          for(let p=1;p<=pdf.numPages;p++){
            $$(w,'#m').textContent='Rendering page '+p+' of '+pdf.numPages+'\u2026';
            const page=await pdf.getPage(p),vp=page.getViewport({scale:sc}),cv=document.createElement('canvas');cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);
            const cx=cv.getContext('2d');if(fm==='jpeg'){cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);}
            await page.render({canvasContext:cx,canvas:cv,viewport:vp}).promise;
            const blob=await new Promise(r=>cv.toBlob(r,'image/'+fm,.92));
            z.file(base(f)+'-page-'+String(p).padStart(3,'0')+'.'+ext,blob);
            if(p<=6){const i=new Image();i.src=URL.createObjectURL(blob);i.style.cssText='height:90px;border:1px solid rgba(0,0,0,.12);border-radius:6px';$$(w,'#pv').appendChild(i);}
          }
          download(base(f)+'-images.zip',await z.generateAsync({type:'blob'}));$$(w,'#m').textContent='Done: '+pdf.numPages+' image(s) in a ZIP.';
        }catch(e){$$(w,'#m').textContent='Failed: '+(e.message||e);}
      };
    }catch(e){w.innerHTML='<p class="err">Could not read this PDF: '+esc(e.message||e)+'</p>';}
  });
}});

/* ---------- Word ---------- */
const DOC_CSS='body{font:12pt/1.5 Calibri,Arial,sans-serif;max-width:760px;margin:24px auto;padding:0 20px;color:#111}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px}img{max-width:100%}h1,h2,h3{line-height:1.25}';
async function docxToHtml(f){
  await loadLib('vendor-mammoth.js');
  return mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()});
}
def({id:'word-to-pdf',cat:FILES,name:'Word to PDF Converter',desc:'Convert a Word (.docx) file to PDF using your browser\u2019s Save as PDF.',
mount(el){
  dropUI(el,'Drop a Word .docx file here or click to choose','.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    if(!/\.docx$/i.test(f.name)){w.innerHTML='<p class="err">Only .docx files are supported. Old .doc files: open in Word or Google Docs and save as .docx first.</p>';return;}
    try{const r=await docxToHtml(f);
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b><div class="row" style="margin-top:10px"><button class="btn" id="pr">Print / Save as PDF</button></div><p class="hint">In the print window choose "Save as PDF" as the destination. Formatting follows the document text, headings, lists, tables and images. Page headers, footers, exact fonts and page breaks may differ from Word.'+(r.messages.length?' ('+r.messages.length+' formatting note(s) from the converter.)':'')+'</p></div><div class="panel"><h3>Preview</h3><iframe id="fr" style="width:100%;height:420px;border:1px solid rgba(0,0,0,.12);border-radius:8px;background:#fff"></iframe></div>';
      const doc='<!doctype html><meta charset="utf-8"><title>'+esc(base(f))+'</title><style>'+DOC_CSS+'</style>'+r.value;
      $$(w,'#fr').srcdoc=doc;
      $$(w,'#pr').onclick=()=>{const fr=$$(w,'#fr');fr.contentWindow.focus();fr.contentWindow.print();};
    }catch(e){w.innerHTML='<p class="err">Could not read this file: '+esc(e.message||e)+'</p>';}
  });
}});

def({id:'word-to-text',cat:FILES,name:'Word to Text & HTML',desc:'Extract plain text or clean HTML from a Word (.docx) file.',
mount(el){
  dropUI(el,'Drop a Word .docx file here or click to choose','.docx',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    try{await loadLib('vendor-mammoth.js');const buf=await f.arrayBuffer();const [t,h]=await Promise.all([mammoth.extractRawText({arrayBuffer:buf}),mammoth.convertToHtml({arrayBuffer:buf})]);
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b><div class="chip-row" style="margin-top:10px"><button class="chip on" data-k="t">Text</button><button class="chip" data-k="h">HTML</button></div><textarea readonly id="o" style="min-height:260px"></textarea><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button><button class="btn sm" id="d">Download</button></div></div>';
      let k='t';const cur=()=>k==='t'?t.value:h.value;$$(w,'#o').value=cur();
      w.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{w.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));c.classList.add('on');k=c.dataset.k;$$(w,'#o').value=cur();});
      $$(w,'#c').onclick=()=>copy(cur());$$(w,'#d').onclick=()=>download(base(f)+(k==='t'?'.txt':'.html'),new Blob([cur()],{type:k==='t'?'text/plain':'text/html'}));
    }catch(e){w.innerHTML='<p class="err">Could not read this file: '+esc(e.message||e)+'</p>';}
  });
}});

/* ---------- Excel / CSV ---------- */
def({id:'excel-to-csv',cat:'data',name:'Excel to CSV & JSON Converter',desc:'Convert an Excel (.xlsx) sheet to CSV or JSON. Pick any sheet.',
mount(el){
  dropUI(el,'Drop an Excel .xlsx or .csv file here or click to choose','.xlsx,.xls,.csv,.ods',false,async(files,w)=>{
    const f=files[0];if(!f)return;
    try{await loadLib('vendor-xlsx.js');const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});
      w.innerHTML='<div class="panel"><b>'+esc(f.name)+'</b><div class="row" style="margin-top:10px">'+field('Sheet','<select class="sel" id="sh">'+wb.SheetNames.map(n=>'<option>'+esc(n)+'</option>').join('')+'</select>')+field('Output','<select class="sel" id="fm"><option value="csv">CSV</option><option value="json">JSON</option></select>')+'</div><textarea readonly id="o" style="min-height:240px;margin-top:10px"></textarea><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button><button class="btn sm" id="d">Download</button></div><p class="hint">Formulas are converted to their last saved values. Formatting, charts and images are dropped.</p></div>';
      const get=()=>{const s=wb.Sheets[$$(w,'#sh').value];return $$(w,'#fm').value==='csv'?XLSX.utils.sheet_to_csv(s):JSON.stringify(XLSX.utils.sheet_to_json(s,{defval:''}),null,2);};
      const go=()=>{$$(w,'#o').value=get();};go();$$(w,'#sh').onchange=$$(w,'#fm').onchange=go;
      $$(w,'#c').onclick=()=>copy($$(w,'#o').value);
      $$(w,'#d').onclick=()=>{const j=$$(w,'#fm').value==='json';download(base(f)+'-'+$$(w,'#sh').value+(j?'.json':'.csv'),new Blob([$$(w,'#o').value],{type:j?'application/json':'text/csv'}));};
    }catch(e){w.innerHTML='<p class="err">Could not read this file: '+esc(e.message||e)+'</p>';}
  });
}});

def({id:'csv-to-excel',cat:'data',name:'CSV to Excel Converter',desc:'Turn a CSV file or pasted CSV into an Excel (.xlsx) workbook.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row"><button class="btn ghost" id="pk">Choose CSV file</button><input type="file" accept=".csv,text/csv,.txt" id="fi" hidden></div><textarea id="t" style="min-height:180px;margin-top:10px" placeholder="Or paste CSV here\u2026">name,qty,price\nPen,10,2.5\nBook,3,120</textarea><div class="row" style="margin-top:10px"><button class="btn" id="go">Download .xlsx</button></div><p class="hint" id="m"></p></div>';
  $$(el,'#pk').onclick=()=>$$(el,'#fi').click();
  $$(el,'#fi').onchange=async()=>{const f=$$(el,'#fi').files[0];if(f)$$(el,'#t').value=await f.text();};
  $$(el,'#go').onclick=async()=>{try{await loadLib('vendor-xlsx.js');const txt=$$(el,'#t').value;if(!txt.trim())throw new Error('Nothing to convert');
    const wb=XLSX.read(txt,{type:'string'});const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});download('converted.xlsx',new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));$$(el,'#m').textContent='Done.';}catch(e){$$(el,'#m').textContent=e.message||String(e);}};
}});

/* ---------- Text to PDF ---------- */
def({id:'text-to-pdf',cat:FILES,name:'Text to PDF Converter',desc:'Turn plain text into a simple, paginated PDF.',
mount(el){
  el.innerHTML='<div class="panel"><textarea id="t" style="min-height:220px" placeholder="Paste or type text\u2026"></textarea><div class="row" style="margin-top:10px">'+field('Font size','<select class="sel" id="fs"><option>10</option><option selected>12</option><option>14</option></select>')+'<button class="btn" id="go">Download PDF</button></div><p class="hint" id="m">Uses a standard font: letters outside Western European languages (e.g. Hindi, Arabic, emoji) are replaced with ?.</p></div>';
  $$(el,'#go').onclick=async()=>{try{await loadLib('vendor-pdf-lib.js');
    const raw=$$(el,'#t').value;if(!raw.trim())throw new Error('Type some text first');
    const clean=raw.replace(/\t/g,'    ').replace(/[^\n\x20-\x7e\u00a0-\u00ff]/g,'?');const lost=(clean.match(/\?/g)||[]).length-(raw.match(/\?/g)||[]).length;
    const doc=await PDFLib.PDFDocument.create(),font=await doc.embedFont(PDFLib.StandardFonts.Helvetica),sz=+$$(el,'#fs').value,W=595,H=842,M=56,mw=W-2*M,lh=sz*1.4;
    let page=doc.addPage([W,H]),y=H-M;
    const wrap=line=>{const out=[];let cur='';for(const word of line.split(/(\s+)/)){const t=cur+word;if(font.widthOfTextAtSize(t,sz)>mw&&cur.trim()){out.push(cur.replace(/\s+$/,''));cur=word.replace(/^\s+/,'');}else cur=t;
      while(font.widthOfTextAtSize(cur,sz)>mw){let i=cur.length;while(i>1&&font.widthOfTextAtSize(cur.slice(0,i),sz)>mw)i--;out.push(cur.slice(0,i));cur=cur.slice(i);}}out.push(cur);return out;};
    for(const para of clean.split('\n'))for(const ln of wrap(para)){if(y<M){page=doc.addPage([W,H]);y=H-M;}if(ln.trim())page.drawText(ln,{x:M,y:y-sz,size:sz,font,color:PDFLib.rgb(.1,.1,.1)});y-=lh;}
    download('text.pdf',new Blob([await doc.save()],{type:'application/pdf'}));$$(el,'#m').textContent='Done.'+(lost>0?' '+lost+' unsupported character(s) were replaced with ?.':'');
  }catch(e){$$(el,'#m').textContent=e.message||String(e);}};
}});
})();
