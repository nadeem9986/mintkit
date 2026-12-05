/* Developer tools */
(function(){
const {def, esc, copy, toast} = MK;

def({id:'json-formatter', cat:'dev', name:'JSON Formatter', desc:'Validate, format and minify JSON with clear error positions.',
mount(el){
  el.innerHTML='<div class="panel"><textarea class="mono-in" id="jf-in" placeholder=\'{"paste":"json here"}\' style="min-height:170px"></textarea>'+
  '<div class="row"><button class="btn" data-a="2">Format</button><button class="btn ghost" data-a="0">Minify</button>'+
  '<button class="btn ghost" id="jf-copy">Copy</button><span id="jf-msg"></span></div></div>'+
  '<div class="panel"><h3>Output</h3><div class="out" id="jf-out"></div></div>';
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
    const msg=el.querySelector('#jf-msg');
    try{
      const v=JSON.parse(el.querySelector('#jf-in').value);
      el.querySelector('#jf-out').textContent=JSON.stringify(v,null,+b.dataset.a||undefined);
      msg.innerHTML='<span class="ok-note">Valid JSON</span>';
    }catch(e){
      msg.innerHTML='<span class="err">'+esc(e.message)+'</span>';
      el.querySelector('#jf-out').textContent='';
    }
  });
  el.querySelector('#jf-copy').onclick=()=>copy(el.querySelector('#jf-out').textContent);
}});

def({id:'base64', cat:'dev', name:'Base64 Encoder / Decoder', desc:'Encode text to Base64 and decode it back, Unicode-safe.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Text','<textarea class="mono-in" id="b6-t" style="min-height:130px"></textarea>')+
    MK.field('Base64','<textarea class="mono-in" id="b6-b" style="min-height:130px"></textarea>')+'</div>'+
    '<div class="row"><span class="hint" id="b6-err"></span></div></div>';
  const t=el.querySelector('#b6-t'), b=el.querySelector('#b6-b'), err=el.querySelector('#b6-err');
  t.addEventListener('input',()=>{err.textContent='';const u=new TextEncoder().encode(t.value);let bin='';for(let i=0;i<u.length;i+=0x8000)bin+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));b.value=btoa(bin);});
  b.addEventListener('input',()=>{
    try{ t.value=new TextDecoder().decode(Uint8Array.from(atob(b.value.trim()),c=>c.charCodeAt(0))); err.textContent=''; }
    catch(e){ err.textContent=''; err.className='err'; err.textContent='Not valid Base64'; }
  });
}});

def({id:'url-encoder', cat:'dev', name:'URL Encoder / Decoder', desc:'Percent-encode and decode URLs and query strings.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Plain','<textarea class="mono-in" id="ue-p" style="min-height:110px"></textarea>')+
    MK.field('Encoded','<textarea class="mono-in" id="ue-e" style="min-height:110px"></textarea>')+'</div></div>';
  const p=el.querySelector('#ue-p'),e=el.querySelector('#ue-e');
  p.addEventListener('input',()=>e.value=encodeURIComponent(p.value));
  e.addEventListener('input',()=>{try{p.value=decodeURIComponent(e.value)}catch(_){}})
}});

def({id:'jwt-decoder', cat:'dev', name:'JWT Decoder', desc:'Inspect a JSON Web Token\'s header and payload. Signature is never sent anywhere.',
mount(el){
  el.innerHTML='<div class="panel"><textarea class="mono-in" id="jw-in" placeholder="eyJhbGciOi…" style="min-height:110px"></textarea></div>'+
  '<div class="row"><div class="col panel" style="margin:0"><h3>Header</h3><div class="out" id="jw-h"></div></div>'+
  '<div class="col panel" style="margin:0"><h3>Payload</h3><div class="out" id="jw-p"></div></div></div><div id="jw-note"></div>';
  const dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
  el.querySelector('#jw-in').addEventListener('input',e=>{
    const note=el.querySelector('#jw-note');
    try{
      const [h,p]=e.target.value.trim().split('.');
      const hd=dec(h), pl=dec(p);
      el.querySelector('#jw-h').textContent=JSON.stringify(hd,null,2);
      el.querySelector('#jw-p').textContent=JSON.stringify(pl,null,2);
      let extra='';
      if(pl.exp) extra = pl.exp*1000 > Date.now()
        ? '<span class="ok-note">Expires '+new Date(pl.exp*1000).toLocaleString()+'</span>'
        : '<span class="err">Expired '+new Date(pl.exp*1000).toLocaleString()+'</span>';
      note.innerHTML=extra;
    }catch(_){ note.innerHTML='<span class="err">Not a readable JWT yet…</span>'; }
  });
}});

def({id:'regex-tester', cat:'dev', name:'Regex Tester', desc:'Test regular expressions live with flags, matches and groups.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Pattern','<input class="tin mono-in" id="rx-p" value="(\\\\w+)@(\\\\w+\\\\.\\\\w+)">')+
    MK.field('Flags','<input class="tin mono-in" id="rx-f" value="g" style="max-width:110px">')+'</div>'+
    '<label class="lbl" style="margin-top:12px">Test string</label><textarea class="mono-in" id="rx-t">mail me at dev@example.com or admin@site.org</textarea></div>'+
    '<div class="panel"><h3>Matches</h3><div class="out" id="rx-out"></div></div>';
  const upd=()=>{
    const out=el.querySelector('#rx-out');
    try{
      const re=new RegExp(el.querySelector('#rx-p').value, el.querySelector('#rx-f').value);
      const ms=[...el.querySelector('#rx-t').value.matchAll(re)];
      out.textContent = ms.length
        ? ms.map((m,i)=>'Match '+(i+1)+': '+JSON.stringify(m[0])+(m.length>1?'\n  groups: '+m.slice(1).map(JSON.stringify).join(', '):'')+(m.index!=null?'\n  at index '+m.index:'')).join('\n\n')
        : 'No matches';
    }catch(e){ out.textContent=e.message; }
  };
  el.querySelectorAll('input,textarea').forEach(i=>i.addEventListener('input',upd)); upd();
}});

def({id:'timestamp-converter', cat:'dev', name:'Timestamp Converter', desc:'Unix timestamps to human dates and back, with live now.',
mount(el){
  el.innerHTML='<div class="panel"><div class="stat-grid"><div class="stat"><b id="ts-now">–</b><span>Current Unix time</span></div></div>'+
  '<div class="row" style="margin-top:14px">'+
  MK.field('Unix timestamp','<input class="tin mono-in" id="ts-in" placeholder="1733400000">')+
  '<button class="btn" id="ts-go">Convert →</button></div>'+
  '<div class="row">'+MK.field('Date & time (local)','<input class="tin" id="ts-d" type="datetime-local" step="1">')+
  '<button class="btn ghost" id="ts-back">→ Unix</button></div></div>'+
  '<div class="panel"><h3>Result</h3><div class="out" id="ts-out"></div></div>';
  setInterval(()=>el.querySelector('#ts-now').textContent=Math.floor(Date.now()/1000),500);
  el.querySelector('#ts-go').onclick=()=>{
    const v=el.querySelector('#ts-in').value.trim();
    const ms=v.length>11?+v:+v*1000;
    if(!isFinite(ms)){el.querySelector('#ts-out').textContent='Not a number';return;}
    const d=new Date(ms);
    el.querySelector('#ts-out').textContent='Local:  '+d.toLocaleString()+'\nUTC:    '+d.toUTCString()+'\nISO:    '+d.toISOString();
  };
  el.querySelector('#ts-back').onclick=()=>{
    const v=el.querySelector('#ts-d').value;
    if(v) el.querySelector('#ts-out').textContent='Unix: '+Math.floor(new Date(v).getTime()/1000);
  };
}});

def({id:'uuid-generator', cat:'dev', name:'UUID Generator', desc:'Random v4 UUIDs, one or a batch, one click to copy.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('How many','<input class="tin" id="uu-n" type="number" value="5" min="1" max="200">')+
    '<button class="btn" id="uu-go">Generate</button><label class="lbl" style="display:flex;gap:7px;align-items:center"><input type="checkbox" id="uu-up"> UPPERCASE</label></div></div>'+
    '<div class="panel"><h3>UUIDs</h3><div class="out" id="uu-out"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="uu-copy">Copy all</button></div></div>';
  el.querySelector('#uu-go').onclick=()=>{
    const up=el.querySelector('#uu-up').checked;
    el.querySelector('#uu-out').textContent=Array.from({length:+el.querySelector('#uu-n').value||1},
      ()=>{const u=crypto.randomUUID();return up?u.toUpperCase():u}).join('\n');
  };
  el.querySelector('#uu-copy').onclick=()=>copy(el.querySelector('#uu-out').textContent);
  el.querySelector('#uu-go').click();
}});

def({id:'hash-generator', cat:'dev', name:'Hash Generator', desc:'SHA-1, SHA-256, SHA-384 and SHA-512 of any text, computed locally.',
mount(el){
  el.innerHTML='<div class="panel"><textarea class="mono-in" id="ha-in" placeholder="Text to hash…">hello world</textarea></div><div id="ha-outs"></div>';
  const algos=['SHA-1','SHA-256','SHA-384','SHA-512'];
  el.querySelector('#ha-outs').innerHTML=algos.map(a=>'<div class="panel"><h3>'+a+'</h3><div class="out" data-a="'+a+'" style="min-height:auto"></div></div>').join('');
  const upd=async()=>{
    const data=new TextEncoder().encode(el.querySelector('#ha-in').value);
    for(const a of algos){
      const h=await crypto.subtle.digest(a,data);
      el.querySelector('[data-a="'+a+'"]').textContent=[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');
    }
  };
  el.querySelector('#ha-in').addEventListener('input',upd); upd();
}});

def({id:'html-entities', cat:'dev', name:'HTML Entities', desc:'Escape and unescape HTML special characters.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Raw','<textarea class="mono-in" id="he-r" style="min-height:120px"></textarea>')+
    MK.field('Escaped','<textarea class="mono-in" id="he-e" style="min-height:120px"></textarea>')+'</div></div>';
  const r=el.querySelector('#he-r'),e=el.querySelector('#he-e');
  r.addEventListener('input',()=>e.value=r.value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'));
  e.addEventListener('input',()=>{const d=document.createElement('textarea');d.innerHTML=e.value;r.value=d.value;});
}});

def({id:'color-converter', cat:'dev', name:'Color Converter', desc:'Convert between HEX, RGB and HSL with a live swatch.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Pick','<input type="color" id="cc-c" value="#16a34a" style="width:70px;height:44px;border:none;background:none;cursor:pointer">')+
    MK.field('HEX','<input class="tin mono-in" id="cc-hex" value="#16a34a">')+
    MK.field('RGB','<input class="tin mono-in" id="cc-rgb">')+
    MK.field('HSL','<input class="tin mono-in" id="cc-hsl">')+'</div></div>'+
    '<div class="panel"><div class="swatch" id="cc-sw"></div></div>';
  const $i=s=>el.querySelector(s);
  function rgb2hsl(r,g,b){
    r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0,l=(mx+mn)/2;
    if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);
      h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6;}
    return [Math.round(h*360),Math.round(s*100),Math.round(l*100)];
  }
  function set(r,g,b){
    const hex='#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
    const [h,s,l]=rgb2hsl(r,g,b);
    $i('#cc-hex').value=hex; $i('#cc-rgb').value='rgb('+r+', '+g+', '+b+')';
    $i('#cc-hsl').value='hsl('+h+', '+s+'%, '+l+'%)';
    $i('#cc-sw').style.background=hex; $i('#cc-c').value=hex;
  }
  $i('#cc-c').addEventListener('input',e=>{const v=e.target.value;set(parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16));});
  $i('#cc-hex').addEventListener('input',e=>{const m=e.target.value.match(/^#?([0-9a-f]{6})$/i);if(m){const v='#'+m[1];set(parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16));}});
  $i('#cc-rgb').addEventListener('input',e=>{const m=e.target.value.match(/(\d+)\D+(\d+)\D+(\d+)/);if(m)set(+m[1],+m[2],+m[3]);});
  set(22,163,74);
}});
})();
