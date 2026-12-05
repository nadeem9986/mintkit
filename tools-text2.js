/* More text and developer tools (batch 3) */
(function(){
const {def, esc, copy, toast, field} = MK;
const $$ = (el,s)=>el.querySelector(s);
const T = (id,cat,name,desc,html,init)=>def({id,cat,name,desc,mount(el){el.innerHTML=html;init(el);}});
const out = (txt)=>'<div class="out" id="o"></div>';

/* ---- Text ---- */
T('text-binary','text','Text to Binary / Hex','Convert text to binary, hex or octal and back (UTF-8).',
'<div class="panel"><div class="chip-row"><button class="chip on" data-b="2">Binary</button><button class="chip" data-b="16">Hex</button><button class="chip" data-b="8">Octal</button><button class="chip" data-b="10">Decimal</button></div>'+
'<div class="row">'+field('Text','<textarea id="a" style="min-height:110px">Hello, mintkit!</textarea>')+field('Encoded','<textarea id="b" style="min-height:110px"></textarea>')+'</div></div>',
el=>{
  let base=2; const a=$$(el,'#a'), b=$$(el,'#b'); const pad={2:8,16:2,8:3,10:0};
  const enc=()=>{ b.value=[...new TextEncoder().encode(a.value)].map(n=>{let s=n.toString(base);return pad[base]?s.padStart(pad[base],'0'):s}).join(' '); };
  const dec=()=>{ try{ const bytes=b.value.trim().split(/[\s,]+/).filter(Boolean).map(x=>{const n=parseInt(x,base);if(isNaN(n)||n<0||n>255)throw 0;return n}); a.value=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(bytes)); b.style.borderColor=''; }catch(e){ b.style.borderColor='#dc2626'; } };
  a.oninput=enc; b.oninput=dec;
  el.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{el.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));c.classList.add('on');base=+c.dataset.b;enc();});
  enc();
});

T('nato-alphabet','text','NATO Phonetic Alphabet','Spell out any text with Alpha, Bravo, Charlie.',
'<div class="panel"><textarea id="a" placeholder="Type a word or name…">mintkit 42</textarea></div><div class="panel"><h3>Spelled out</h3><div class="out" id="o"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button></div></div>',
el=>{
  const N={a:'Alfa',b:'Bravo',c:'Charlie',d:'Delta',e:'Echo',f:'Foxtrot',g:'Golf',h:'Hotel',i:'India',j:'Juliett',k:'Kilo',l:'Lima',m:'Mike',n:'November',o:'Oscar',p:'Papa',q:'Quebec',r:'Romeo',s:'Sierra',t:'Tango',u:'Uniform',v:'Victor',w:'Whiskey',x:'X-ray',y:'Yankee',z:'Zulu','0':'Zero','1':'One','2':'Two','3':'Three','4':'Four','5':'Five','6':'Six','7':'Seven','8':'Eight','9':'Niner'};
  const go=()=>{ $$(el,'#o').textContent=[...$$(el,'#a').value.toLowerCase()].map(c=>N[c]||(c===' '?'/':c)).join(' '); };
  $$(el,'#a').oninput=go; $$(el,'#c').onclick=()=>copy($$(el,'#o').textContent); go();
});

function toRoman(n){const m=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let s='';for(const[v,r]of m)while(n>=v){s+=r;n-=v}return s}
function fromRoman(s){s=s.toUpperCase().trim();if(!/^[MDCLXVI]+$/.test(s))return NaN;const v={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};let t=0;for(let i=0;i<s.length;i++){const a=v[s[i]],b=v[s[i+1]]||0;t+=a<b?-a:a}return toRoman(t)===s?t:NaN}
T('roman-numerals','text','Roman Numeral Converter','Numbers to Roman numerals and back (1 to 3999).',
'<div class="panel"><div class="row">'+field('Number','<input class="tin" id="n" type="number" min="1" max="3999" value="2026">')+field('Roman numeral','<input class="tin" id="r">')+'</div><p class="hint" id="m"></p></div>',
el=>{
  const n=$$(el,'#n'),r=$$(el,'#r'),m=$$(el,'#m');
  n.oninput=()=>{const v=+n.value;if(v>=1&&v<=3999&&Number.isInteger(v)){r.value=toRoman(v);m.textContent='';}else{r.value='';m.textContent='Enter a whole number from 1 to 3999.';}};
  r.oninput=()=>{const v=fromRoman(r.value);if(isNaN(v)){m.textContent=r.value?'Not a valid Roman numeral.':'';}else{n.value=v;m.textContent='';}};
  n.oninput();
});

T('text-stats','text','Text Statistics','Word frequency, longest words, reading and speaking time.',
'<div class="panel"><textarea id="a" style="min-height:160px" placeholder="Paste text to analyse…"></textarea></div><div class="stat-grid" id="s"></div><div class="panel"><h3>Top words</h3><div class="out" id="o">Paste some text.</div></div>',
el=>{
  const STOP=new Set('the a an and or but of to in on at for with is are was were be been it this that as by from i you he she we they not no so if then than'.split(' '));
  $$(el,'#a').oninput=e=>{
    const t=e.target.value, w=(t.toLowerCase().match(/[\p{L}\p{N}']+/gu)||[]);
    const f={};w.forEach(x=>{if(!STOP.has(x)&&x.length>1)f[x]=(f[x]||0)+1});
    const top=Object.entries(f).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,15);
    const uniq=new Set(w).size, longest=w.reduce((a,b)=>b.length>a.length?b:a,'');
    const st=[['Words',w.length],['Unique',uniq],['Avg word len',w.length?(w.join('').length/w.length).toFixed(1):0],['Longest',longest||'-'],['Read time',(w.length/230).toFixed(1)+' min'],['Speak time',(w.length/130).toFixed(1)+' min']];
    $$(el,'#s').innerHTML=st.map(([k,v])=>'<div class="stat"><b>'+esc(v)+'</b><span>'+k+'</span></div>').join('');
    $$(el,'#o').textContent=top.length?top.map(([k,v])=>k.padEnd(18)+'x'+v+'  '+(w.length?(v/w.length*100).toFixed(1):0)+'%').join('\n'):'Paste some text.';
  };
});

T('find-replace','text','Find & Replace','Find and replace text with optional regex and live match count.',
'<div class="panel"><div class="row">'+field('Find','<input class="tin" id="f">')+field('Replace with','<input class="tin" id="r">')+'</div><div class="chip-row"><label class="chip"><input type="checkbox" id="rx"> Regex</label> <label class="chip"><input type="checkbox" id="ci"> Ignore case</label> <label class="chip"><input type="checkbox" id="wd"> Whole word</label></div>'+
'<textarea id="a" style="min-height:140px" placeholder="Your text…"></textarea></div><div class="panel"><h3>Result <span class="hint" id="n"></span></h3><div class="out" id="o"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button></div></div>',
el=>{
  const go=()=>{
    const f=$$(el,'#f').value,t=$$(el,'#a').value,n=$$(el,'#n'),o=$$(el,'#o');
    if(!f){o.textContent=t;n.textContent='';return;}
    try{
      let p=$$(el,'#rx').checked?f:f.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); if($$(el,'#wd').checked)p='\\b(?:'+p+')\\b';
      const re=new RegExp(p,'g'+($$(el,'#ci').checked?'i':''));
      n.textContent='('+(t.match(re)||[]).length+' matches)'; o.textContent=t.replace(re,$$(el,'#r').value);
    }catch(e){n.textContent='(invalid pattern)';}
  };
  el.querySelectorAll('input,textarea').forEach(i=>i.oninput=i.onchange=go);
  $$(el,'#c').onclick=()=>copy($$(el,'#o').textContent);
});

T('text-extractor','text','Extract Emails, Links & More','Pull emails, URLs, hashtags, @mentions, phone numbers or numbers out of any text.',
'<div class="panel"><div class="chip-row" id="k"></div><textarea id="a" style="min-height:140px" placeholder="Paste text…"></textarea></div><div class="panel"><h3>Found <span class="hint" id="n"></span></h3><div class="out" id="o"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button></div></div>',
el=>{
  const R={Emails:/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,Links:/https?:\/\/[^\s<>"')]+/g,Hashtags:/#[\p{L}\p{N}_]+/gu,Mentions:/@[A-Za-z0-9_]{2,}/g,Phones:/\+?\d[\d\s().-]{7,}\d/g,Numbers:/-?\d+(?:[.,]\d+)?/g};
  let cur='Emails';
  $$(el,'#k').innerHTML=Object.keys(R).map(k=>'<button class="chip'+(k===cur?' on':'')+'">'+k+'</button>').join('');
  const go=()=>{const m=[...new Set($$(el,'#a').value.match(R[cur])||[])];$$(el,'#n').textContent='('+m.length+' unique)';$$(el,'#o').textContent=m.join('\n');};
  el.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{el.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));c.classList.add('on');cur=c.textContent;go();});
  $$(el,'#a').oninput=go; $$(el,'#c').onclick=()=>copy($$(el,'#o').textContent); go();
});

T('text-reverser','text','Text Reverser & Flipper','Reverse text, reverse words, flip upside down or mirror lines.',
'<div class="panel"><textarea id="a" placeholder="Type something…">Hello World</textarea></div><div class="panel"><div class="chip-row" id="k"></div><div class="out" id="o"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button></div></div>',
el=>{
  const flip={a:'ɐ',b:'q',c:'ɔ',d:'p',e:'ǝ',f:'ɟ',g:'ƃ',h:'ɥ',i:'ᴉ',j:'ɾ',k:'ʞ',l:'l',m:'ɯ',n:'u',o:'o',p:'d',q:'b',r:'ɹ',s:'s',t:'ʇ',u:'n',v:'ʌ',w:'ʍ',x:'x',y:'ʎ',z:'z','.':'˙',',':"'",'?':'¿','!':'¡','(' :')',')':'(','[':']',']':'[','_':'‾'};
  const M={'Reverse text':s=>[...s].reverse().join(''),'Reverse words':s=>s.split(/\s+/).reverse().join(' '),'Reverse each word':s=>s.replace(/\S+/g,w=>[...w].reverse().join('')),'Reverse lines':s=>s.split('\n').reverse().join('\n'),'Upside down':s=>[...s.toLowerCase()].reverse().map(c=>flip[c]||c).join('')};
  let cur='Reverse text';
  $$(el,'#k').innerHTML=Object.keys(M).map(k=>'<button class="chip'+(k===cur?' on':'')+'">'+k+'</button>').join('');
  const go=()=>{$$(el,'#o').textContent=M[cur]($$(el,'#a').value);};
  el.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{el.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));c.classList.add('on');cur=c.textContent;go();});
  $$(el,'#a').oninput=go; $$(el,'#c').onclick=()=>copy($$(el,'#o').textContent); go();
});

function words(n,ind){
  const o=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'],t=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  const b100=n=>n<20?o[n]:t[Math.floor(n/10)]+(n%10?'-'+o[n%10]:'');
  const b1000=n=>n<100?b100(n):o[Math.floor(n/100)]+' hundred'+(n%100?' and '+b100(n%100):'');
  if(n===0n)return 'zero';
  let parts=[],x=n;
  if(ind){ const units=[['crore',10000000n],['lakh',100000n],['thousand',1000n]]; let rest=x;
    for(const[nm,v]of units){const q=rest/v;if(q>0n){parts.push(words(q,true)+' '+nm);rest%=v;}}
    if(rest>0n)parts.push(b1000(Number(rest))); return parts.join(' ');
  }
  const sc=['','thousand','million','billion','trillion','quadrillion'];let i=0;
  while(x>0n){const c=Number(x%1000n);if(c)parts.unshift(b1000(c)+(sc[i]?' '+sc[i]:''));x/=1000n;i++;}
  return parts.join(' ');
}
T('number-to-words','text','Number to Words','Spell out a number in words (international or Indian lakh/crore system).',
'<div class="panel"><div class="row">'+field('Number','<input class="tin" id="n" value="1234567">')+field('System','<select class="sel" id="s"><option value="i">International</option><option value="n">Indian (lakh, crore)</option></select>')+'</div><div class="out" id="o" style="font-size:17px"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button></div></div>',
el=>{
  const go=()=>{const raw=$$(el,'#n').value.replace(/[,\s]/g,'');const o=$$(el,'#o');
    if(!/^-?\d{1,30}$/.test(raw)){o.textContent=raw?'Enter a whole number (up to 30 digits).':'';return;}
    const neg=raw[0]==='-';const v=BigInt(raw.replace('-',''));o.textContent=(neg?'minus ':'')+words(v,$$(el,'#s').value==='n');};
  $$(el,'#n').oninput=$$(el,'#s').onchange=go; $$(el,'#c').onclick=()=>copy($$(el,'#o').textContent); go();
});

/* ---- Developer ---- */
T('base-converter','dev','Number Base Converter','Convert between binary, octal, decimal, hex and any base up to 36.',
'<div class="panel"><div class="row">'+field('Value','<input class="tin" id="v" value="255">')+field('From base','<select class="sel" id="f"></select>')+'</div></div><div class="panel"><div class="out" id="o"></div></div>',
el=>{
  const f=$$(el,'#f');f.innerHTML=Array.from({length:35},(_,i)=>i+2).map(b=>'<option'+(b===10?' selected':'')+'>'+b+'</option>').join('');
  const D='0123456789abcdefghijklmnopqrstuvwxyz';
  const go=()=>{const base=+f.value,s=$$(el,'#v').value.trim().toLowerCase().replace(/^-/,'');const neg=$$(el,'#v').value.trim().startsWith('-');const o=$$(el,'#o');
    if(!s){o.textContent='';return;}
    let n=0n;for(const ch of s){const d=D.indexOf(ch);if(d<0||d>=base){o.textContent='Invalid digit "'+ch+'" for base '+base;return;}n=n*BigInt(base)+BigInt(d);}
    o.textContent=[2,8,10,16,32,36].map(b=>('base '+b).padEnd(9)+(neg?'-':'')+n.toString(b)).join('\n');};
  $$(el,'#v').oninput=f.onchange=go;go();
});

T('hmac-generator','dev','HMAC Generator','Create an HMAC signature with SHA-256, SHA-384 or SHA-512.',
'<div class="panel"><div class="row">'+field('Message','<textarea id="m" style="min-height:80px">hello</textarea>')+field('Secret key','<input class="tin" id="k" value="secret">')+field('Algorithm','<select class="sel" id="a"><option>SHA-256</option><option>SHA-384</option><option>SHA-512</option><option>SHA-1</option></select>')+'</div></div><div class="panel"><h3>Hex</h3><div class="out" id="h"></div><h3 style="margin-top:12px">Base64</h3><div class="out" id="b"></div></div>',
el=>{
  const go=async()=>{const e=new TextEncoder();try{
    const key=await crypto.subtle.importKey('raw',e.encode($$(el,'#k').value),{name:'HMAC',hash:$$(el,'#a').value},false,['sign']);
    const sig=new Uint8Array(await crypto.subtle.sign('HMAC',key,e.encode($$(el,'#m').value)));
    $$(el,'#h').textContent=[...sig].map(x=>x.toString(16).padStart(2,'0')).join('');$$(el,'#b').textContent=btoa(String.fromCharCode(...sig));
  }catch(err){$$(el,'#h').textContent=String(err);}};
  el.querySelectorAll('input,textarea,select').forEach(i=>i.oninput=i.onchange=go);go();
});

/* cron */
function cronField(s,min,max,names){
  const set=new Set();
  for(let part of s.split(',')){
    let step=1;if(part.includes('/')){const[p,st]=part.split('/');step=+st;part=p;if(!(step>0))throw new Error('bad step');}
    let a,b;
    if(part==='*'||part==='?'){a=min;b=max;}
    else if(part.includes('-')){[a,b]=part.split('-').map(x=>nm(x));}
    else{a=nm(part);b=s.includes('/')?max:a;}
    if(isNaN(a)||isNaN(b)||a<min||b>max||a>b)throw new Error('out of range: '+part);
    for(let i=a;i<=b;i+=step)set.add(i);
  }
  function nm(x){if(names&&names[x.toLowerCase()]!==undefined)return names[x.toLowerCase()];return /^\d+$/.test(x)?+x:NaN;}
  return set;
}
function cronParse(expr){
  const p=expr.trim().split(/\s+/);if(p.length!==5)throw new Error('Need 5 fields: minute hour day-of-month month day-of-week');
  const mon={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12},dw={sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
  const f={m:cronField(p[0],0,59),h:cronField(p[1],0,23),dom:cronField(p[2],1,31),mo:cronField(p[3],1,12,mon),dow:cronField(p[4].replace(/7/g,'0'),0,6,dw),domStar:p[2]==='*',dowStar:p[4]==='*'};
  return f;
}
function cronNext(f,from,n){
  const res=[];const d=new Date(from.getTime());d.setSeconds(0,0);d.setMinutes(d.getMinutes()+1);
  for(let i=0;i<600000&&res.length<n;i++){
    const okDay=f.domStar&&f.dowStar?true:f.domStar?f.dow.has(d.getDay()):f.dowStar?f.dom.has(d.getDate()):(f.dom.has(d.getDate())||f.dow.has(d.getDay()));
    if(f.mo.has(d.getMonth()+1)&&okDay&&f.h.has(d.getHours())&&f.m.has(d.getMinutes()))res.push(new Date(d));
    d.setMinutes(d.getMinutes()+1);
  }
  return res;
}
window.__mkCron={cronParse,cronNext};
T('cron-helper','dev','Cron Expression Helper','Check a 5-field cron expression and see the next run times.',
'<div class="panel"><div class="row">'+field('Cron expression','<input class="tin mono" id="e" value="*/15 9-17 * * mon-fri">')+'</div><div class="chip-row" id="p"></div><p class="hint">Format: minute hour day-of-month month day-of-week. Times shown in your local time zone.</p></div><div class="panel"><h3>Next runs</h3><div class="out" id="o"></div></div>',
el=>{
  const pre={'Every minute':'* * * * *','Hourly':'0 * * * *','Daily 9:00':'0 9 * * *','Weekdays 9:00':'0 9 * * 1-5','Mondays 8:30':'30 8 * * 1','1st of month':'0 0 1 * *'};
  $$(el,'#p').innerHTML=Object.keys(pre).map(k=>'<button class="chip">'+k+'</button>').join('');
  el.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{$$(el,'#e').value=pre[c.textContent];go();});
  const go=()=>{const o=$$(el,'#o');try{const f=cronParse($$(el,'#e').value);const r=cronNext(f,new Date(),8);o.textContent=r.length?r.map(d=>d.toLocaleString([], {weekday:'short',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})).join('\n'):'No run found in the next ~1 year.';}catch(e){o.textContent='Invalid: '+e.message;}};
  $$(el,'#e').oninput=go;go();
});

T('chmod-calculator','dev','Chmod Calculator','Build Unix file permissions: octal and symbolic.',
'<div class="panel"><div id="g" class="row" style="gap:28px"></div></div><div class="panel"><div class="out" id="o"></div></div>',
el=>{
  const who=['Owner','Group','Others'],what=['Read','Write','Execute'];let bits=[7,5,5];
  const draw=()=>{
    $$(el,'#g').innerHTML=who.map((w,i)=>'<div><h3>'+w+'</h3>'+what.map((x,j)=>'<label style="display:block;margin:4px 0"><input type="checkbox" data-i="'+i+'" data-j="'+j+'" '+(bits[i]&(4>>j)?'checked':'')+'> '+x+'</label>').join('')+'</div>').join('');
    el.querySelectorAll('input').forEach(c=>c.onchange=()=>{bits[+c.dataset.i]^=4>>+c.dataset.j;draw();});
    const sym=bits.map(b=>(b&4?'r':'-')+(b&2?'w':'-')+(b&1?'x':'-')).join('');
    $$(el,'#o').textContent='chmod '+bits.join('')+' file\nchmod u='+sym.slice(0,3).replace(/-/g,'')+',g='+sym.slice(3,6).replace(/-/g,'')+',o='+sym.slice(6).replace(/-/g,'')+' file\nls -l:  -'+sym;
  };draw();
});

T('url-parser','dev','URL Parser','Split a URL into protocol, host, path, query parameters and hash.',
'<div class="panel"><input class="tin" id="u" value="https://user:pw@example.com:8080/a/b?x=1&y=two#frag"></div><div class="panel"><div class="out" id="o"></div></div>',
el=>{
  const go=()=>{const o=$$(el,'#o');try{const u=new URL($$(el,'#u').value.trim());
    const q=[...u.searchParams].map(([k,v])=>'  '+k+' = '+v).join('\n')||'  (none)';
    o.textContent=['Protocol  '+u.protocol,'Username  '+(u.username||'-'),'Password  '+(u.password?'(set)':'-'),'Host      '+u.hostname,'Port      '+(u.port||'(default)'),'Path      '+u.pathname,'Hash      '+(u.hash||'-'),'Origin    '+u.origin,'Query:',q].join('\n');}catch(e){o.textContent='Not a valid absolute URL (include https://).';}};
  $$(el,'#u').oninput=go;go();
});

const HTTP={100:'Continue',101:'Switching Protocols',200:'OK',201:'Created',202:'Accepted',204:'No Content',206:'Partial Content',301:'Moved Permanently',302:'Found',303:'See Other',304:'Not Modified',307:'Temporary Redirect',308:'Permanent Redirect',400:'Bad Request: the server cannot parse the request',401:'Unauthorized: authentication missing or invalid',403:'Forbidden: authenticated but not allowed',404:'Not Found',405:'Method Not Allowed',406:'Not Acceptable',408:'Request Timeout',409:'Conflict',410:'Gone',413:'Payload Too Large',414:'URI Too Long',415:'Unsupported Media Type',418:"I'm a teapot",422:'Unprocessable Content: valid syntax, invalid data',429:'Too Many Requests: rate limited',500:'Internal Server Error',501:'Not Implemented',502:'Bad Gateway',503:'Service Unavailable',504:'Gateway Timeout'};
T('http-status','dev','HTTP Status Codes','Look up what any HTTP status code means.',
'<div class="panel"><input class="tin" id="q" placeholder="Search a code or word, e.g. 404 or redirect"></div><div class="panel"><div class="out" id="o"></div></div>',
el=>{
  const go=()=>{const q=$$(el,'#q').value.toLowerCase().trim();const r=Object.entries(HTTP).filter(([c,m])=>!q||c.startsWith(q)||m.toLowerCase().includes(q)||(q==='redirect'&&c[0]==='3')||(q==='error'&&c[0]>='4'));$$(el,'#o').textContent=r.length?r.map(([c,m])=>c+'  '+m).join('\n'):'No match.';};
  $$(el,'#q').oninput=go;go();
});

T('user-agent-parser','dev','User Agent Parser','Detect browser, OS and device from a user agent string.',
'<div class="panel"><textarea id="u" style="min-height:70px"></textarea><div class="row" style="margin-top:8px"><button class="btn sm ghost" id="me">Use my browser</button></div></div><div class="panel"><div class="out" id="o"></div></div>',
el=>{
  const parse=ua=>{
    const b=[[/Edg\/([\d.]+)/,'Edge'],[/OPR\/([\d.]+)/,'Opera'],[/Firefox\/([\d.]+)/,'Firefox'],[/Chrome\/([\d.]+)/,'Chrome'],[/Version\/([\d.]+).*Safari/,'Safari'],[/MSIE ([\d.]+)/,'Internet Explorer']].map(([r,n])=>{const m=ua.match(r);return m&&n+' '+m[1]}).find(Boolean)||'Unknown';
    const os=[[/Windows NT 10/,'Windows 10/11'],[/Windows NT ([\d.]+)/,'Windows NT $1'],[/Android ([\d.]+)/,'Android $1'],[/iPhone OS ([\d_]+)/,'iOS $1'],[/Mac OS X ([\d_]+)/,'macOS $1'],[/CrOS/,'ChromeOS'],[/Linux/,'Linux']].map(([r,n])=>{const m=ua.match(r);return m&&n.replace('$1',(m[1]||'').replace(/_/g,'.'))}).find(Boolean)||'Unknown';
    const dev=/Mobi|Android.*Mobile|iPhone/.test(ua)?'Mobile':/iPad|Tablet|Android/.test(ua)?'Tablet':'Desktop';
    const eng=/AppleWebKit/.test(ua)?(/Chrome/.test(ua)?'Blink/WebKit':'WebKit'):/Gecko\//.test(ua)?'Gecko':'Unknown';
    return 'Browser  '+b+'\nOS       '+os+'\nDevice   '+dev+'\nEngine   '+eng;};
  const go=()=>{$$(el,'#o').textContent=$$(el,'#u').value.trim()?parse($$(el,'#u').value):'Paste a user agent string.';};
  $$(el,'#u').oninput=go;$$(el,'#me').onclick=()=>{$$(el,'#u').value=navigator.userAgent;go();};$$(el,'#me').click();
});

/* JSON -> YAML */
function toYaml(v,ind){
  const pad='  '.repeat(ind);
  const sc=s=>{ if(s===''||/^[\s]|[\s]$|^[-?:,\[\]{}#&*!|>'"%@`]|: |\s#|^(true|false|null|yes|no|on|off|~)$/i.test(s)||/^[\d.+-]+(e[+-]?\d+)?$/i.test(s)||/\n/.test(s))return JSON.stringify(s);return s;};
  if(v===null)return 'null'; if(typeof v==='string')return sc(v); if(typeof v!=='object')return String(v);
  if(Array.isArray(v)){ if(!v.length)return '[]'; return v.map(x=>{const c=toYaml(x,ind+1);return (x&&typeof x==='object'&&(Array.isArray(x)?x.length:Object.keys(x).length))?pad+'- '+c.replace(new RegExp('^'+'  '.repeat(ind+1)),''):pad+'- '+c;}).join('\n');}
  const k=Object.keys(v); if(!k.length)return '{}';
  return k.map(key=>{const x=v[key],kk=sc(key);const nonEmpty=x&&typeof x==='object'&&(Array.isArray(x)?x.length:Object.keys(x).length);return nonEmpty?pad+kk+':\n'+toYaml(x,ind+1):pad+kk+': '+toYaml(x,ind+1);}).join('\n');
}
window.__mkYaml=toYaml;
T('json-yaml','dev','JSON to YAML','Turn JSON into clean, readable YAML.',
'<div class="panel"><div class="row">'+field('JSON','<textarea id="a" style="min-height:220px">{"name":"mintkit","tools":40,"tags":["fast","private"],"author":{"id":"n4deem","active":true}}</textarea>')+field('YAML','<textarea id="b" style="min-height:220px" readonly></textarea>')+'</div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy YAML</button></div><p class="hint" id="m"></p></div>',
el=>{
  const go=()=>{try{$$(el,'#b').value=toYaml(JSON.parse($$(el,'#a').value),0);$$(el,'#m').textContent='';}catch(e){$$(el,'#m').textContent='Invalid JSON: '+e.message;}};
  $$(el,'#a').oninput=go;$$(el,'#c').onclick=()=>copy($$(el,'#b').value);go();
});

/* JSON -> TypeScript */
function tsType(v,name,decls){
  if(v===null)return 'null'; if(Array.isArray(v)){if(!v.length)return 'unknown[]';const ts=[...new Set(v.map(x=>tsType(x,name+'Item',decls)))];return (ts.length>1?'('+ts.join(' | ')+')':ts[0])+'[]';}
  if(typeof v==='object'){const nm=name.replace(/(^|[^a-zA-Z0-9]+)(.)/g,(_,a,c)=>c.toUpperCase())||'Root';const body=Object.entries(v).map(([k,x])=>'  '+(/^[a-zA-Z_$][\w$]*$/.test(k)?k:JSON.stringify(k))+': '+tsType(x,k,decls)+';').join('\n');
    let id=nm,i=2;while(decls[id]&&decls[id]!==body)id=nm+i++;decls[id]=body;return id;}
  return typeof v;
}
T('json-to-ts','dev','JSON to TypeScript','Generate TypeScript interfaces from a JSON sample.',
'<div class="panel"><div class="row">'+field('JSON','<textarea id="a" style="min-height:220px">{"id":1,"name":"Ada","email":null,"roles":["admin","dev"],"address":{"city":"Pune","zip":"411001"}}</textarea>')+field('TypeScript','<textarea id="b" style="min-height:220px" readonly></textarea>')+'</div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button></div><p class="hint" id="m"></p></div>',
el=>{
  const go=()=>{try{const d={};const t=tsType(JSON.parse($$(el,'#a').value),'Root',d);
    let s=Object.entries(d).map(([k,b])=>'interface '+k+' {\n'+b+'\n}').join('\n\n');if(!d[t])s+='\n\ntype Root = '+t+';';$$(el,'#b').value=s;$$(el,'#m').textContent='';}catch(e){$$(el,'#m').textContent='Invalid JSON: '+e.message;}};
  $$(el,'#a').oninput=go;$$(el,'#c').onclick=()=>copy($$(el,'#b').value);go();
});

/* SQL formatter */
function sqlFmt(q){
  const kw=['select','from','where','group by','order by','having','limit','offset','union all','union','inner join','left join','right join','full join','join','on','insert into','values','update','set','delete from','and','or'];
  let s=q.replace(/\s+/g,' ').trim();
  const big=['select','from','where','group by','order by','having','limit','offset','union all','union','inner join','left join','right join','full join','join','insert into','values','update','set','delete from'];
  const parts=[];let cur='',inStr=null,depth=0;
  // protect strings
  const strs=[];s=s.replace(/'(?:[^']|'')*'/g,m=>{strs.push(m);return '\u0001'+(strs.length-1)+'\u0001'});
  big.sort((a,b)=>b.length-a.length);
  const re=new RegExp('\\b('+big.join('|').replace(/ /g,'\\s+')+')\\b','gi');
  s=s.replace(re,m=>'\n'+m.toUpperCase().replace(/\s+/g,' '));
  s=s.replace(/\b(and|or|on)\b/gi,(m,a,off)=>(a.toLowerCase()==='on'?'':'\n  ')+a.toUpperCase());
  s=s.replace(/,\s*/g,(m,off)=>',\n  ');
  s=s.replace(/^\n/,'').replace(/\n\s*\n/g,'\n').replace(/ +\n/g,'\n').replace(/\u0001(\d+)\u0001/g,(_,i)=>strs[+i]);
  return s;
}
window.__mkSql=sqlFmt;
T('sql-formatter','dev','SQL Formatter','Put SQL keywords on their own lines so queries are readable.',
'<div class="panel"><div class="row">'+field('SQL','<textarea id="a" style="min-height:180px">select id,name from users u inner join orders o on o.user_id=u.id where u.active=1 and o.total>100 order by o.total desc limit 10</textarea>')+field('Formatted','<textarea id="b" style="min-height:180px" readonly></textarea>')+'</div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="c">Copy</button></div><p class="hint">Simple keyword-based formatting. It does not validate SQL.</p></div>',
el=>{const go=()=>{$$(el,'#b').value=sqlFmt($$(el,'#a').value);};$$(el,'#a').oninput=go;$$(el,'#c').onclick=()=>copy($$(el,'#b').value);go();});
})();
