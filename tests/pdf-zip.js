module.exports=async(ev)=>{
 await ev(`window.__blobs=[];const o=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{window.__blobs.push(b);return o(b)};HTMLAnchorElement.prototype.click=function(){window.__dl=this.download};window.__w=ms=>new Promise(r=>setTimeout(r,ms));
 window.__m=(id)=>{const t=MK.TOOLS.find(x=>x.id===id);const el=document.createElement('div');document.body.appendChild(el);t.mount(el);return el};
 window.__feed=(el,files)=>{const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));const i=el.querySelector('input[type=file]');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))};1`);
 const T=async(n,c)=>console.log(n.padEnd(14),await ev(`(async()=>{try{${c}}catch(e){return 'EXC '+e}})()`));
 await T('zip',`const el=__m('zip-creator');__feed(el,[new File(['hello'],'a.txt')]);await __w(1200);return el.innerText.replace(/\\s+/g,' ')`);
 await T('split',`const el=__m('split-pdf');__feed(el,[new File([await (await fetch('/_t_real1.pdf')).blob()],'r.pdf')]);await __w(2000);const r=el.querySelector('#r');r.value='1-3, 5';const go=el.querySelector('#go');go.click();await __w(2500);const bl=__blobs[__blobs.length-1];const d=await PDFLib.PDFDocument.load(await bl.arrayBuffer());return el.innerText.replace(/\\s+/g,' ').slice(0,150)+' | pages='+d.getPageCount()`);
 await T('split-all',`const el=__m('split-pdf');__feed(el,[new File([await (await fetch('/_t_real1.pdf')).blob()],'r.pdf')]);await __w(2000);el.querySelector('#all').click();await __w(5000);const bl=__blobs[__blobs.length-1];const z=await JSZip.loadAsync(await bl.arrayBuffer());return Object.keys(z.files).length+' files in zip'`);
 await T('pdf-pages',`const el=__m('pdf-pages');__feed(el,[new File([await (await fetch('/_t_real1.pdf')).blob()],'r.pdf')]);await __w(2500);return el.innerText.replace(/\\s+/g,' ').slice(0,200)`);
};
