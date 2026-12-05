/* Design, business and everyday calculators (batch 4) */
(function(){
const {def, esc, copy, toast, field, download} = MK;
const $$ = (el,s)=>el.querySelector(s);
const T = (id,cat,name,desc,html,init)=>def({id,cat,name,desc,mount(el){el.innerHTML=html;init(el);}});
const inr = n=>n.toLocaleString('en-IN',{maximumFractionDigits:2});
const num = (el,s)=>parseFloat($$(el,s).value);

/* ---- color helpers ---- */
const hex2rgb=h=>{h=h.replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');if(!/^[0-9a-f]{6}$/i.test(h))return null;return[0,2,4].map(i=>parseInt(h.substr(i,2),16));};
const rgb2hex=(r,g,b)=>'#'+[r,g,b].map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b);let h=0,s=0,l=(M+m)/2;if(M!==m){const d=M-m;s=l>.5?d/(2-M-m):d/(M+m);h=M===r?(g-b)/d+(g<b?6:0):M===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return[h,s*100,l*100];}
function hsl2rgb(h,s,l){h=((h%360)+360)%360;s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return[f(0)*255,f(8)*255,f(4)*255];}
const lum=([r,g,b])=>{const f=c=>{c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b);};
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
window.__mkColor={hex2rgb,rgb2hex,ratio};

T('contrast-checker','design','Contrast Checker','Check text and background colors against WCAG AA and AAA.',
'<div class="panel"><div class="row">'+field('Text color','<input type="color" id="fg" value="#1b1c17">')+field('Background','<input type="color" id="bg" value="#ffffff">')+'<button class="btn ghost" id="sw">Swap</button></div></div>'+
'<div class="panel" id="pv" style="padding:24px"><div style="font-size:24px;font-weight:700">Large sample text</div><div>Normal sample text for reading.</div></div><div class="stat-grid" id="s"></div>',
el=>{
  const go=()=>{const f=hex2rgb($$(el,'#fg').value),b=hex2rgb($$(el,'#bg').value),r=ratio(f,b);
    $$(el,'#pv').style.cssText='padding:24px;color:'+$$(el,'#fg').value+';background:'+$$(el,'#bg').value;
    const P=ok=>ok?'Pass':'Fail';
    $$(el,'#s').innerHTML=[['Ratio',r.toFixed(2)+':1'],['AA normal',P(r>=4.5)],['AA large',P(r>=3)],['AAA normal',P(r>=7)],['AAA large',P(r>=4.5)]].map(([k,v])=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>').join('');};
  el.querySelectorAll('input').forEach(i=>i.oninput=go);
  $$(el,'#sw').onclick=()=>{const a=$$(el,'#fg').value;$$(el,'#fg').value=$$(el,'#bg').value;$$(el,'#bg').value=a;go();};go();
});

T('palette-generator','design','Color Palette Generator','Shades, complementary, analogous and triadic colors from one base color.',
'<div class="panel"><div class="row">'+field('Base color','<input type="color" id="c" value="#16a34a">')+field('Hex','<input class="tin" id="h" value="#16a34a">')+'</div></div><div id="o"></div>',
el=>{
  const sw=(h)=>'<button class="swatch" data-h="'+h+'" title="Copy '+h+'" style="background:'+h+';width:92px;height:72px;border-radius:10px;border:1px solid rgba(0,0,0,.12);cursor:pointer;display:inline-flex;align-items:flex-end;padding:6px;margin:0 8px 8px 0;font-size:11px;color:'+(lum(hex2rgb(h))>.4?'#111':'#fff')+'">'+h+'</button>';
  const go=()=>{const rgb=hex2rgb($$(el,'#h').value);if(!rgb)return;const[h,s,l]=rgb2hsl(...rgb);
    const mk=(dh)=>rgb2hex(...hsl2rgb(h+dh,s,l));
    const sets={'Shades (light to dark)':[92,80,66,50,38,26,16].map(L=>rgb2hex(...hsl2rgb(h,s,L))),'Complementary':[mk(0),mk(180)],'Analogous':[mk(-30),mk(0),mk(30)],'Triadic':[mk(0),mk(120),mk(240)],'Split complementary':[mk(0),mk(150),mk(210)]};
    $$(el,'#o').innerHTML=Object.entries(sets).map(([k,v])=>'<div class="panel"><h3>'+k+'</h3>'+v.map(sw).join('')+'</div>').join('');
    el.querySelectorAll('.swatch').forEach(b=>b.onclick=()=>copy(b.dataset.h));};
  $$(el,'#c').oninput=()=>{$$(el,'#h').value=$$(el,'#c').value;go();};$$(el,'#h').oninput=go;go();
});

T('gradient-generator','design','CSS Gradient Generator','Build linear, radial or conic gradients and copy the CSS.',
'<div class="panel"><div class="row">'+field('Type','<select class="sel" id="t"><option>linear</option><option>radial</option><option>conic</option></select>')+field('Angle','<input class="tin" id="a" type="number" value="135" style="width:90px">')+field('Color 1','<input type="color" id="c1" value="#16a34a">')+field('Color 2','<input type="color" id="c2" value="#0ea5e9">')+field('Color 3 (optional)','<input type="color" id="c3" value="#ffffff"> <label><input type="checkbox" id="u3"> use</label>')+'</div></div><div class="panel"><div id="p" style="height:200px;border-radius:12px"></div><div class="out" id="o" style="margin-top:12px"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="cp">Copy CSS</button></div></div>',
el=>{
  const go=()=>{const cs=[$$(el,'#c1').value,$$(el,'#c2').value].concat($$(el,'#u3').checked?[$$(el,'#c3').value]:[]).join(', ');const t=$$(el,'#t').value,a=$$(el,'#a').value||0;
    const g=t==='linear'?'linear-gradient('+a+'deg, '+cs+')':t==='radial'?'radial-gradient(circle, '+cs+')':'conic-gradient(from '+a+'deg, '+cs+')';
    $$(el,'#p').style.background=g;$$(el,'#o').textContent='background: '+g+';';};
  el.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=go);$$(el,'#cp').onclick=()=>copy($$(el,'#o').textContent);go();
});

T('box-shadow','design','Box Shadow Generator','Tune a CSS box-shadow visually and copy the code.',
'<div class="panel"><div class="row">'+field('X offset','<input class="tin" id="x" type="number" value="0" style="width:80px">')+field('Y offset','<input class="tin" id="y" type="number" value="10" style="width:80px">')+field('Blur','<input class="tin" id="b" type="number" value="30" style="width:80px">')+field('Spread','<input class="tin" id="s" type="number" value="-5" style="width:80px">')+field('Color','<input type="color" id="c" value="#000000">')+field('Opacity %','<input class="tin" id="o" type="number" value="25" style="width:80px">')+'</div></div><div class="panel" style="padding:50px;text-align:center"><div id="p" style="display:inline-block;width:180px;height:110px;border-radius:14px;background:#fff;border:1px solid rgba(0,0,0,.06)"></div></div><div class="panel"><div class="out" id="out"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="cp">Copy CSS</button></div></div>',
el=>{
  const go=()=>{const rgb=hex2rgb($$(el,'#c').value);const v=[num(el,'#x')||0,num(el,'#y')||0,num(el,'#b')||0,num(el,'#s')||0].map(n=>n+'px').join(' ')+' rgba('+rgb.join(', ')+', '+((num(el,'#o')||0)/100)+')';
    $$(el,'#p').style.boxShadow=v;$$(el,'#out').textContent='box-shadow: '+v+';';};
  el.querySelectorAll('input').forEach(i=>i.oninput=go);$$(el,'#cp').onclick=()=>copy($$(el,'#out').textContent);go();
});

T('image-color-picker','design','Image Color Picker','Click any pixel of an image to get its color, plus the image\u2019s main colors.',
'<div class="drop" id="d">Drop an image or click to choose<br><span class="hint">Processed on this device only.</span><input type="file" accept="image/*" hidden></div><div id="w" style="margin-top:14px"></div>',
el=>{
  const d=$$(el,'#d'),inp=$$(el,'input');d.onclick=()=>inp.click();
  d.ondragover=e=>e.preventDefault();d.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0]);};inp.onchange=()=>load(inp.files[0]);
  function load(f){ if(!f)return; const img=new Image();img.onload=()=>{
    const w=$$(el,'#w'),cv=document.createElement('canvas'),sc=Math.min(1,700/img.width);cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);
    const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0,cv.width,cv.height);cv.style.cssText='max-width:100%;cursor:crosshair;border-radius:10px';
    w.innerHTML='<div class="panel"></div><div class="panel"><h3>Picked color</h3><div id="pk" class="out">Click the image.</div></div><div class="panel"><h3>Main colors</h3><div id="pal"></div></div>';
    w.firstChild.appendChild(cv);
    cv.onclick=e=>{const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*cv.width/r.width),y=Math.floor((e.clientY-r.top)*cv.height/r.height);const p=cx.getImageData(x,y,1,1).data;const hx=rgb2hex(p[0],p[1],p[2]);const[h,s,l]=rgb2hsl(p[0],p[1],p[2]);
      $$(el,'#pk').innerHTML='<span style="display:inline-block;width:28px;height:28px;border-radius:6px;vertical-align:middle;background:'+hx+';border:1px solid rgba(0,0,0,.2)"></span> '+hx+'  rgb('+p[0]+', '+p[1]+', '+p[2]+')  hsl('+Math.round(h)+', '+Math.round(s)+'%, '+Math.round(l)+'%)';copy(hx,'Copied '+hx);};
    const dt=cx.getImageData(0,0,cv.width,cv.height).data,bk={};
    for(let i=0;i<dt.length;i+=16){if(dt[i+3]<128)continue;const k=(dt[i]>>5)+','+(dt[i+1]>>5)+','+(dt[i+2]>>5);const o=bk[k]||(bk[k]={n:0,r:0,g:0,b:0});o.n++;o.r+=dt[i];o.g+=dt[i+1];o.b+=dt[i+2];}
    const cols=Object.values(bk).sort((a,b)=>b.n-a.n).map(o=>[o.r/o.n,o.g/o.n,o.b/o.n]);const pick=[];
    for(const c of cols){if(pick.every(p=>Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])>60))pick.push(c);if(pick.length>=6)break;}
    $$(el,'#pal').innerHTML=pick.map(c=>{const h=rgb2hex(...c);return '<button class="swatch" data-h="'+h+'" style="background:'+h+';width:92px;height:64px;border-radius:10px;border:1px solid rgba(0,0,0,.12);cursor:pointer;margin:0 8px 8px 0;font-size:11px;color:'+(lum(c)>.4?'#111':'#fff')+'">'+h+'</button>'}).join('');
    el.querySelectorAll('#pal .swatch').forEach(b=>b.onclick=()=>copy(b.dataset.h));
  };img.src=URL.createObjectURL(f);}
});

T('svg-placeholder','design','SVG Placeholder Generator','Create a placeholder image as SVG, data URI or PNG.',
'<div class="panel"><div class="row">'+field('Width','<input class="tin" id="w" type="number" value="600" style="width:90px">')+field('Height','<input class="tin" id="h" type="number" value="400" style="width:90px">')+field('Text','<input class="tin" id="t" placeholder="600 x 400">')+field('Background','<input type="color" id="bg" value="#dcfce7">')+field('Text color','<input type="color" id="fg" value="#166534">')+'</div></div><div class="panel"><div id="p" style="overflow:auto"></div><div class="out" id="o" style="margin-top:12px;max-height:120px;overflow:auto"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c1">Copy SVG</button><button class="btn sm ghost" id="c2">Copy data URI</button><button class="btn sm ghost" id="dl">Download PNG</button></div></div>',
el=>{
  let svg='';
  const go=()=>{const w=Math.max(1,num(el,'#w')||600),h=Math.max(1,num(el,'#h')||400),t=$$(el,'#t').value||(w+' x '+h);
    svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><rect width="100%" height="100%" fill="'+$$(el,'#bg').value+'"/><text x="50%" y="50%" fill="'+$$(el,'#fg').value+'" font-family="sans-serif" font-size="'+Math.max(12,Math.min(w,h)/8)+'" text-anchor="middle" dominant-baseline="middle">'+esc(t)+'</text></svg>';
    $$(el,'#p').innerHTML=svg;$$(el,'#o').textContent=svg;};
  el.querySelectorAll('input').forEach(i=>i.oninput=go);
  $$(el,'#c1').onclick=()=>copy(svg);$$(el,'#c2').onclick=()=>copy('data:image/svg+xml;utf8,'+encodeURIComponent(svg));
  $$(el,'#dl').onclick=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);c.toBlob(b=>download('placeholder.png',b));};im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);};
  go();
});

/* ---- Business & money ---- */
T('gst-calculator','business','GST Calculator','Add or remove GST (India) and see CGST/SGST split.',
'<div class="panel"><div class="row">'+field('Amount (\u20b9)','<input class="tin" id="a" type="number" value="1000">')+field('GST rate','<select class="sel" id="r"><option>0</option><option>3</option><option>5</option><option>12</option><option selected>18</option><option>28</option></select>')+field('Mode','<select class="sel" id="m"><option value="add">Add GST (amount is net)</option><option value="rem">Remove GST (amount includes GST)</option></select>')+'</div></div><div class="stat-grid" id="s"></div>',
el=>{
  const go=()=>{const a=num(el,'#a')||0,r=+$$(el,'#r').value;let net,gst;
    if($$(el,'#m').value==='add'){net=a;gst=a*r/100;}else{net=a/(1+r/100);gst=a-net;}
    $$(el,'#s').innerHTML=[['Net amount','\u20b9'+inr(net)],['GST ('+r+'%)','\u20b9'+inr(gst)],['CGST ('+r/2+'%)','\u20b9'+inr(gst/2)],['SGST ('+r/2+'%)','\u20b9'+inr(gst/2)],['Total','\u20b9'+inr(net+gst)]].map(([k,v])=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>').join('');};
  el.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=go);go();
});

T('sip-calculator','business','SIP Calculator','Estimate the future value of a monthly SIP investment.',
'<div class="panel"><div class="row">'+field('Monthly amount (\u20b9)','<input class="tin" id="p" type="number" value="5000">')+field('Expected return % / year','<input class="tin" id="r" type="number" value="12" step="0.1">')+field('Years','<input class="tin" id="y" type="number" value="10">')+'</div><p class="hint">Estimate only. Market returns are not guaranteed.</p></div><div class="stat-grid" id="s"></div>',
el=>{
  const go=()=>{const P=num(el,'#p')||0,r=(num(el,'#r')||0)/1200,n=Math.round((num(el,'#y')||0)*12);
    const fv=r===0?P*n:P*((Math.pow(1+r,n)-1)/r)*(1+r),inv=P*n;
    $$(el,'#s').innerHTML=[['Invested','\u20b9'+inr(inv)],['Estimated gain','\u20b9'+inr(fv-inv)],['Future value','\u20b9'+inr(fv)]].map(([k,v])=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>').join('');};
  el.querySelectorAll('input').forEach(i=>i.oninput=go);go();
});

T('compound-interest','business','Compound Interest Calculator','See how savings grow with compounding and yearly contributions.',
'<div class="panel"><div class="row">'+field('Principal','<input class="tin" id="p" type="number" value="100000">')+field('Rate % / year','<input class="tin" id="r" type="number" value="8" step="0.1">')+field('Years','<input class="tin" id="y" type="number" value="10">')+field('Yearly addition','<input class="tin" id="c" type="number" value="0">')+field('Compounds','<select class="sel" id="n"><option value="1">Yearly</option><option value="4">Quarterly</option><option value="12" selected>Monthly</option><option value="365">Daily</option></select>')+'</div></div><div class="stat-grid" id="s"></div><div class="panel"><h3>Year by year</h3><div class="out" id="o"></div></div>',
el=>{
  const go=()=>{const P=num(el,'#p')||0,r=(num(el,'#r')||0)/100,Y=Math.min(100,Math.round(num(el,'#y')||0)),C=num(el,'#c')||0,n=+$$(el,'#n').value;let bal=P,rows=[],dep=P;
    for(let y=1;y<=Y;y++){bal=bal*Math.pow(1+r/n,n)+C;dep+=C;rows.push('Year '+String(y).padStart(2)+'   '+inr(bal));}
    $$(el,'#s').innerHTML=[['Deposited',inr(dep)],['Interest earned',inr(bal-dep)],['Final balance',inr(bal)]].map(([k,v])=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>').join('');$$(el,'#o').textContent=rows.join('\n');};
  el.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=go);go();
});

T('tip-splitter','business','Tip & Bill Splitter','Split a bill between people with tip.',
'<div class="panel"><div class="row">'+field('Bill','<input class="tin" id="b" type="number" value="1200">')+field('Tip %','<input class="tin" id="t" type="number" value="10">')+field('People','<input class="tin" id="n" type="number" value="4" min="1">')+'</div></div><div class="stat-grid" id="s"></div>',
el=>{const go=()=>{const b=num(el,'#b')||0,t=num(el,'#t')||0,n=Math.max(1,Math.round(num(el,'#n')||1)),tip=b*t/100;
  $$(el,'#s').innerHTML=[['Tip',inr(tip)],['Total',inr(b+tip)],['Per person',inr((b+tip)/n)]].map(([k,v])=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>').join('');};
  el.querySelectorAll('input').forEach(i=>i.oninput=go);go();});

T('invoice-generator','business','Invoice Generator','Fill in line items and print or save a clean invoice as PDF.',
'<div class="panel"><div class="row">'+field('From','<input class="tin" id="fr" value="Your Name / Business">')+field('Bill to','<input class="tin" id="to" value="Client Name">')+field('Invoice #','<input class="tin" id="no" value="INV-001">')+field('Currency symbol','<input class="tin" id="cu" value="\u20b9" style="width:80px">')+field('Tax %','<input class="tin" id="tx" type="number" value="0" style="width:90px">')+'</div>'+
'<h3>Items</h3><div id="rows"></div><div class="row" style="margin-top:8px"><button class="btn sm ghost" id="add">+ Add item</button></div></div><div class="panel"><div class="row"><button class="btn" id="pr">Print / Save as PDF</button></div><p class="hint">Opens a print view. Choose "Save as PDF" as the destination. Nothing is uploaded.</p></div>',
el=>{
  const rows=$$(el,'#rows');
  const addRow=(d,q,p)=>{const r=document.createElement('div');r.className='row';r.innerHTML='<input class="tin" placeholder="Description" value="'+esc(d||'')+'" style="flex:3"><input class="tin" type="number" placeholder="Qty" value="'+(q||1)+'" style="flex:1;max-width:90px"><input class="tin" type="number" placeholder="Price" value="'+(p||0)+'" style="flex:1;max-width:120px"><button class="btn sm ghost">\u00d7</button>';r.querySelector('button').onclick=()=>r.remove();rows.appendChild(r);};
  addRow('Design work',1,5000);addRow('Hosting',2,500);$$(el,'#add').onclick=()=>addRow();
  $$(el,'#pr').onclick=()=>{
    const cu=$$(el,'#cu').value;let sub=0;
    const items=[...rows.children].map(r=>{const i=r.querySelectorAll('input');const q=+i[1].value||0,p=+i[2].value||0;sub+=q*p;return '<tr><td>'+esc(i[0].value)+'</td><td class="n">'+q+'</td><td class="n">'+cu+inr(p)+'</td><td class="n">'+cu+inr(q*p)+'</td></tr>';}).join('');
    const tax=sub*(num(el,'#tx')||0)/100;
    const w=window.open('','_blank');if(!w){toast('Allow pop-ups to print');return;}
    w.document.write('<!doctype html><title>'+esc($$(el,'#no').value)+'</title><style>body{font:14px system-ui,sans-serif;margin:40px;color:#111}h1{margin:0 0 20px}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left}.n{text-align:right}.tot{margin-top:16px;text-align:right;line-height:1.8}.b{font-size:18px;font-weight:700}</style><h1>Invoice '+esc($$(el,'#no').value)+'</h1><div><b>From:</b> '+esc($$(el,'#fr').value)+'</div><div><b>Bill to:</b> '+esc($$(el,'#to').value)+'</div><div><b>Date:</b> '+new Date().toLocaleDateString()+'</div><table><tr><th>Description</th><th class="n">Qty</th><th class="n">Price</th><th class="n">Amount</th></tr>'+items+'</table><div class="tot">Subtotal: '+cu+inr(sub)+'<br>Tax: '+cu+inr(tax)+'<br><span class="b">Total: '+cu+inr(sub+tax)+'</span></div><script>onload=()=>print()<\/script>');
    w.document.close();
  };
});

/* ---- Utilities ---- */
T('age-calculator','utils','Age Calculator','Exact age in years, months and days, plus days until your next birthday.',
'<div class="panel"><div class="row">'+field('Date of birth','<input class="tin" id="d" type="date">')+field('Age on','<input class="tin" id="o" type="date">')+'</div></div><div class="stat-grid" id="s"></div>',
el=>{
  const today=new Date();$$(el,'#o').value=today.toISOString().slice(0,10);
  const go=()=>{const d=new Date($$(el,'#d').value+'T00:00:00'),o=new Date($$(el,'#o').value+'T00:00:00');if(isNaN(d)||isNaN(o)||d>o){$$(el,'#s').innerHTML='';return;}
    let y=o.getFullYear()-d.getFullYear(),m=o.getMonth()-d.getMonth(),dd=o.getDate()-d.getDate();
    if(dd<0){m--;dd+=new Date(o.getFullYear(),o.getMonth(),0).getDate();}if(m<0){y--;m+=12;}
    let nb=new Date(o.getFullYear(),d.getMonth(),d.getDate());if(nb<o)nb=new Date(o.getFullYear()+1,d.getMonth(),d.getDate());
    const days=Math.round((o-d)/864e5);
    $$(el,'#s').innerHTML=[['Years',y],['Months',m],['Days',dd],['Total days',days.toLocaleString()],['Next birthday in',Math.round((nb-o)/864e5)+' days']].map(([k,v])=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>').join('');};
  el.querySelectorAll('input').forEach(i=>i.oninput=go);
});

T('bmi-calculator','utils','BMI Calculator','Body mass index from height and weight (metric or imperial).',
'<div class="panel"><div class="row">'+field('Units','<select class="sel" id="u"><option value="m">Metric (cm, kg)</option><option value="i">Imperial (in, lb)</option></select>')+field('Height','<input class="tin" id="h" type="number" value="170">')+field('Weight','<input class="tin" id="w" type="number" value="65">')+'</div><p class="hint">BMI is a rough screening number, not a diagnosis.</p></div><div class="stat-grid" id="s"></div>',
el=>{const go=()=>{let h=num(el,'#h'),w=num(el,'#w');if(!(h>0&&w>0)){$$(el,'#s').innerHTML='';return;}
  const b=$$(el,'#u').value==='m'?w/Math.pow(h/100,2):703*w/(h*h);const c=b<18.5?'Underweight':b<25?'Healthy range':b<30?'Overweight':'Obese';
  $$(el,'#s').innerHTML=[['BMI',b.toFixed(1)],['Category',c]].map(([k,v])=>'<div class="stat"><b>'+v+'</b><span>'+k+'</span></div>').join('');};
  el.querySelectorAll('input,select').forEach(i=>i.oninput=i.onchange=go);go();});

/* expression calculator: recursive descent, no eval */
function calc(src){
  const t=src.replace(/\s+/g,'').replace(/\u00d7/g,'*').replace(/\u00f7/g,'/').replace(/\u03c0/g,'pi');let i=0;
  const F={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sqrt:Math.sqrt,ln:Math.log,log:Math.log10,abs:Math.abs,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round,fact:n=>{if(n<0||n!==Math.floor(n)||n>170)throw new Error('factorial domain');let r=1;for(let k=2;k<=n;k++)r*=k;return r;}};
  const C={pi:Math.PI,e:Math.E};
  let deg=false;
  function expr(){let v=term();while(t[i]==='+'||t[i]==='-'){const o=t[i++];const r=term();v=o==='+'?v+r:v-r;}return v;}
  function term(){let v=unary();while(t[i]==='*'||t[i]==='/'||t[i]==='%'){const o=t[i++];const r=unary();v=o==='*'?v*r:o==='/'?v/r:v%r;}return v;}
  function pow(){let b=post();if(t[i]==='^'){i++;return Math.pow(b,unary());}return b;}
  function unary(){if(t[i]==='-'){i++;return -unary();}if(t[i]==='+'){i++;return unary();}return pow();}
  function post(){let v=atom();while(t[i]==='!'){i++;v=F.fact(v);}return v;}
  function atom(){
    if(t[i]==='('){i++;const v=expr();if(t[i]!==')')throw new Error('missing )');i++;return v;}
    let m=/^\d*\.?\d+(e[+-]?\d+)?/i.exec(t.slice(i));if(m){i+=m[0].length;return parseFloat(m[0]);}
    m=/^[a-z]+/.exec(t.slice(i));if(m){const n=m[0];i+=n.length;if(C[n]!==undefined)return C[n];if(F[n]){if(t[i]!=='(')throw new Error('use '+n+'(...)');i++;const v=expr();if(t[i]!==')')throw new Error('missing )');i++;return F[n](v);}throw new Error('unknown '+n);}
    throw new Error('unexpected '+(t[i]||'end'));
  }
  const v=expr();if(i<t.length)throw new Error('unexpected '+t[i]);return v;
}
window.__mkCalc=calc;
T('calculator','utils','Scientific Calculator','Type an expression: + - * / ^ % ! with sin, cos, tan, sqrt, ln, log and pi. History included.',
'<div class="panel"><input class="tin mono" id="e" placeholder="e.g. (2+3)*sqrt(16)^2 / 5!" style="font-size:18px" autofocus><div class="out" id="o" style="font-size:22px;margin-top:12px">0</div><p class="hint">Trig functions use radians. Press Enter to save to history.</p></div><div class="panel"><h3>History</h3><div class="out" id="h">Nothing yet.</div></div>',
el=>{
  const hist=[];
  const val=()=>{const s=$$(el,'#e').value;if(!s.trim()){$$(el,'#o').textContent='0';return null;}try{const v=calc(s);if(!isFinite(v))throw new Error('not a finite number');const r=+v.toPrecision(14);$$(el,'#o').textContent=String(r);return r;}catch(e){$$(el,'#o').textContent='\u2026 '+e.message;return null;}};
  $$(el,'#e').oninput=val;
  $$(el,'#e').onkeydown=e=>{if(e.key==='Enter'){const v=val();if(v!==null){hist.unshift($$(el,'#e').value+' = '+v);$$(el,'#h').textContent=hist.slice(0,15).join('\n');$$(el,'#e').value=String(v);}}};
});

T('text-to-speech','utils','Text to Speech','Read text aloud using your browser\u2019s built-in voices.',
'<div class="panel"><textarea id="t" style="min-height:120px">Hello from mintkit. Everything here runs in your browser.</textarea><div class="row" style="margin-top:10px">'+field('Voice','<select class="sel" id="v"></select>')+field('Speed','<input type="range" id="r" min="0.5" max="2" step="0.1" value="1">')+'<button class="btn" id="p">Speak</button><button class="btn ghost" id="s">Stop</button></div><p class="hint" id="m"></p></div>',
el=>{
  if(!('speechSynthesis' in window)){$$(el,'#m').textContent='Your browser does not support speech synthesis.';return;}
  const fill=()=>{const vs=speechSynthesis.getVoices();$$(el,'#v').innerHTML=vs.map((v,i)=>'<option value="'+i+'">'+esc(v.name+' ('+v.lang+')')+'</option>').join('');};
  fill();speechSynthesis.onvoiceschanged=fill;
  $$(el,'#p').onclick=()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance($$(el,'#t').value);const vs=speechSynthesis.getVoices();if(vs[+$$(el,'#v').value])u.voice=vs[+$$(el,'#v').value];u.rate=+$$(el,'#r').value;speechSynthesis.speak(u);};
  $$(el,'#s').onclick=()=>speechSynthesis.cancel();
});
})();
