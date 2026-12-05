// PDF to Word fidelity test: builds a PDF in the page (pdf-lib), converts it with the tool, inspects the .docx.
// Run: node tests/cdp.js tests/pdf2word.js
module.exports=async(ev)=>{
 const r=JSON.parse(await ev(`(async()=>{
  for(const u of ['vendor-pdf-lib.js','vendor-jszip.js'])await new Promise(r=>{const s=document.createElement('script');s.src=u;s.onload=r;document.head.appendChild(s)});
  const {PDFDocument,StandardFonts,rgb}=PDFLib;const doc=await PDFDocument.create();const pg=doc.addPage([595,842]);
  const f=await doc.embedFont(StandardFonts.Helvetica),fb=await doc.embedFont(StandardFonts.HelveticaBold),fi=await doc.embedFont(StandardFonts.HelveticaOblique);
  const cv=document.createElement('canvas');cv.width=160;cv.height=100;const c=cv.getContext('2d');c.fillStyle='#2a7de1';c.fillRect(0,0,160,100);c.fillStyle='#e1432a';c.beginPath();c.arc(80,50,30,0,7);c.fill();
  const png=await doc.embedPng(new Uint8Array(await (await new Promise(r=>cv.toBlob(r))).arrayBuffer()));
  pg.drawText('Test Report',{x:50,y:790,size:24,font:fb});
  pg.drawText('Plain words then',{x:50,y:760,size:11,font:f});pg.drawText('bold words',{x:140,y:760,size:11,font:fb});pg.drawText('and italic words.',{x:205,y:760,size:11,font:fi});
  pg.drawImage(png,{x:50,y:640,width:160,height:100});
  pg.drawText('Region',{x:50,y:610,size:11,font:f});pg.drawText('Q1',{x:150,y:610,size:11,font:f});pg.drawText('Q2',{x:230,y:610,size:11,font:f});
  pg.drawText('North',{x:50,y:595,size:11,font:f});pg.drawText('120',{x:150,y:595,size:11,font:f});pg.drawText('150',{x:230,y:595,size:11,font:f});
  pg.drawText('South',{x:50,y:580,size:11,font:f});pg.drawText('90',{x:150,y:580,size:11,font:f});pg.drawText('110',{x:230,y:580,size:11,font:f});
  pg.drawText('- first bullet',{x:50,y:550,size:11,font:f});pg.drawText('- second bullet',{x:50,y:535,size:11,font:f});
  for(let i=0;i<20;i++){pg.drawRectangle({x:60+i*12,y:300,width:8,height:20+(i*37%80),color:rgb(.2,.4,.8)});pg.drawLine({start:{x:60+i*12,y:300},end:{x:68+i*12,y:420-i*3},thickness:1,color:rgb(.8,.2,.2)});}
  const bytes=await doc.save();
  window.__blobs=[];const o=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{window.__blobs.push(b);return o(b)};
  const t=MK.TOOLS.find(x=>x.id==='pdf-to-word');const el=document.createElement('div');document.body.appendChild(el);t.mount(el);
  const file=new File([bytes],'t.pdf',{type:'application/pdf'});const dt=new DataTransfer();dt.items.add(file);const i=el.querySelector('input[type=file]');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}));
  for(let k=0;k<120&&!el.querySelector('#dl');k++)await new Promise(r=>setTimeout(r,250));
  el.querySelector('#dl').click();await new Promise(r=>setTimeout(r,300));
  const z=await JSZip.loadAsync(await __blobs[__blobs.length-1].arrayBuffer());const x=await z.file('word/document.xml').async('string');
  return JSON.stringify({media:Object.keys(z.files).filter(n=>/^word\\/media\\/.+\\.png$/.test(n)).length,tbl:(x.match(/<w:tbl>/g)||[]).length,bold:(x.match(/<w:b\\/>/g)||[]).length,ital:(x.match(/<w:i\\/>/g)||[]).length,hang:(x.match(/w:hanging/g)||[]).length,draw:(x.match(/<w:drawing>/g)||[]).length,cols:(x.match(/<w:gridCol/g)||[]).length,hasText:/Test Report/.test(x)&&/North/.test(x)});
 })()`));
 const checks={'raster+vector images in word/media (>=2)':r.media>=2,'drawing elements match media':r.draw===r.media,'one table':r.tbl===1,'table has 3 columns':r.cols===3,'bold kept':r.bold>=1,'italic kept':r.ital>=1,'bullets indented':r.hang>=2,'text present':r.hasText};
 let bad=0;for(const k in checks){console.log(checks[k]?'PASS':'FAIL',k);if(!checks[k])bad++;}
 console.log(JSON.stringify(r));
 if(bad)throw new Error(bad+' converter checks failed');
};
