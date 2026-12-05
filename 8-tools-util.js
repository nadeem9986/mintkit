/* Utility + security tools */
(function(){
const {def, esc, copy, toast} = MK;

def({id:'unit-converter', cat:'utils', name:'Unit Converter', desc:'Length, mass, temperature, data, speed and area.',
mount(el){
  const U={
    Length:{m:1,km:1000,cm:.01,mm:.001,mi:1609.344,yd:.9144,ft:.3048,in:.0254},
    Mass:{kg:1,g:.001,mg:1e-6,lb:.45359237,oz:.028349523125,t:1000},
    Temperature:{}, // special
    Data:{B:1,KB:1024,MB:1024**2,GB:1024**3,TB:1024**4,KiB:1024,MiB:1024**2},
    Speed:{'m/s':1,'km/h':1/3.6,mph:.44704,knot:.514444},
    Area:{'m²':1,'km²':1e6,ha:1e4,acre:4046.8564224,'ft²':.09290304},
  };
  const cats=Object.keys(U);
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Category','<select class="sel" id="uc-c">'+cats.map(c=>'<option>'+c+'</option>').join('')+'</select>')+'</div>'+
    '<div class="row">'+
    MK.field('Value','<input class="tin" id="uc-v" type="number" value="1">')+
    MK.field('From','<select class="sel" id="uc-f"></select>')+
    MK.field('To','<select class="sel" id="uc-t"></select>')+'</div></div>'+
    '<div class="panel"><h3>Result</h3><div class="out" id="uc-out" style="font-size:17px"></div></div>';
  const c=el.querySelector('#uc-c'),f=el.querySelector('#uc-f'),t=el.querySelector('#uc-t'),v=el.querySelector('#uc-v');
  function fill(){
    if(c.value==='Temperature'){f.innerHTML=t.innerHTML=['°C','°F','K'].map(u=>'<option>'+u+'</option>').join('');}
    else f.innerHTML=t.innerHTML=Object.keys(U[c.value]).map(u=>'<option>'+u+'</option>').join('');
    t.selectedIndex=1; go();
  }
  function go(){
    const x=parseFloat(v.value);if(isNaN(x)){el.querySelector('#uc-out').textContent='';return;}
    let r;
    if(c.value==='Temperature'){
      let cel=f.value==='°C'?x:f.value==='°F'?(x-32)*5/9:x-273.15;
      r=t.value==='°C'?cel:t.value==='°F'?cel*9/5+32:cel+273.15;
    }else r=x*U[c.value][f.value]/U[c.value][t.value];
    el.querySelector('#uc-out').textContent=x+' '+f.value+' = '+(+r.toPrecision(8))+' '+t.value;
  }
  c.onchange=fill;[f,t,v].forEach(i=>i.oninput=go);fill();
}});

def({id:'percentage-calculator', cat:'utils', name:'Percentage Calculator', desc:'Percent of, what percent, and percentage change.',
mount(el){
  el.innerHTML='<div class="panel"><h3>What is X% of Y?</h3><div class="row">'+
    '<input class="tin" id="pc-a" type="number" placeholder="20" style="max-width:110px"><span>% of</span>'+
    '<input class="tin" id="pc-b" type="number" placeholder="150" style="max-width:110px">'+
    '<b class="mono" id="pc-r1">= –</b></div></div>'+
    '<div class="panel"><h3>X is what % of Y?</h3><div class="row">'+
    '<input class="tin" id="pc-c" type="number" placeholder="30" style="max-width:110px"><span>is what % of</span>'+
    '<input class="tin" id="pc-d" type="number" placeholder="150" style="max-width:110px">'+
    '<b class="mono" id="pc-r2">= –</b></div></div>'+
    '<div class="panel"><h3>Change from X to Y</h3><div class="row">'+
    '<input class="tin" id="pc-e" type="number" placeholder="100" style="max-width:110px"><span>→</span>'+
    '<input class="tin" id="pc-f" type="number" placeholder="125" style="max-width:110px">'+
    '<b class="mono" id="pc-r3">= –</b></div></div>';
  const g=id=>parseFloat(el.querySelector(id).value);
  const upd=()=>{
    el.querySelector('#pc-r1').textContent='= '+(g('#pc-a')/100*g('#pc-b')||0).toFixed(2).replace(/\.00$/,'');
    el.querySelector('#pc-r2').textContent='= '+((g('#pc-c')/g('#pc-d')*100)||0).toFixed(2)+'%';
    el.querySelector('#pc-r3').textContent='= '+(((g('#pc-f')-g('#pc-e'))/g('#pc-e')*100)||0).toFixed(1)+'%';
  };
  el.querySelectorAll('input').forEach(i=>i.oninput=upd);
}});

def({id:'date-difference', cat:'utils', name:'Date Difference', desc:'Days, weeks and business days between two dates, plus age.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('From','<input class="tin" id="dd-a" type="date">')+
    MK.field('To','<input class="tin" id="dd-b" type="date">')+
    '<button class="btn" id="dd-go">Calculate</button></div></div>'+
    '<div class="stat-grid" id="dd-out" style="margin-top:16px"></div>';
  el.querySelector('#dd-go').onclick=()=>{
    const a=new Date(el.querySelector('#dd-a').value),b=new Date(el.querySelector('#dd-b').value);
    if(isNaN(a)||isNaN(b))return;
    const days=Math.round(Math.abs(b-a)/864e5);
    let biz=0;for(let d=new Date(Math.min(a,b));d<=Math.max(a,b);d.setDate(d.getDate()+1)){const w=d.getDay();if(w&&w<6)biz++;}
    el.querySelector('#dd-out').innerHTML=[['Days',days],['Weeks',(days/7).toFixed(1)],['Business days',biz],
      ['Months ≈',(days/30.44).toFixed(1)],['Years ≈',(days/365.25).toFixed(2)]]
      .map(([s,v])=>'<div class="stat"><b>'+v+'</b><span>'+s+'</span></div>').join('');
  };
}});

def({id:'stopwatch-timer', cat:'utils', name:'Stopwatch & Timer', desc:'A clean stopwatch with laps and a countdown timer.',
mount(el){
  el.innerHTML='<div class="panel"><h3>Stopwatch</h3><div class="big-time" id="sw-t">00:00.0</div>'+
  '<div class="row" style="justify-content:center"><button class="btn" id="sw-go">Start</button>'+
  '<button class="btn ghost" id="sw-lap">Lap</button><button class="btn ghost" id="sw-rs">Reset</button></div>'+
  '<div class="out" id="sw-laps" style="margin-top:14px;min-height:auto"></div></div>'+
  '<div class="panel"><h3>Timer</h3><div class="big-time" id="tm-t">05:00</div>'+
  '<div class="row" style="justify-content:center"><input class="tin" id="tm-m" type="number" value="5" min="1" style="max-width:90px"><span>min</span>'+
  '<button class="btn" id="tm-go">Start</button><button class="btn ghost" id="tm-rs">Reset</button></div></div>';
  let t0=0,acc=0,run=false,laps=[];
  const fmt=ms=>{const m=ms/60000|0,s=(ms%60000/1000).toFixed(1).padStart(4,'0');return String(m).padStart(2,'0')+':'+s;};
  setInterval(()=>{if(run)el.querySelector('#sw-t').textContent=fmt(acc+Date.now()-t0);},100);
  el.querySelector('#sw-go').onclick=e=>{
    run=!run;
    if(run){t0=Date.now();e.target.textContent='Pause';}else{acc+=Date.now()-t0;e.target.textContent='Start';}
  };
  el.querySelector('#sw-rs').onclick=()=>{run=false;acc=0;laps=[];el.querySelector('#sw-t').textContent='00:00.0';el.querySelector('#sw-laps').textContent='';el.querySelector('#sw-go').textContent='Start';};
  el.querySelector('#sw-lap').onclick=()=>{laps.unshift(fmt(acc+(run?Date.now()-t0:0)));el.querySelector('#sw-laps').textContent=laps.map((l,i)=>'Lap '+(laps.length-i)+'  '+l).join('\n');};
  let tend=0,trun=false;
  setInterval(()=>{
    if(!trun)return;
    const left=tend-Date.now();
    el.querySelector('#tm-t').textContent=left>0?fmt(left):'00:00.0';
    if(left<=0){trun=false;toast('Timer done');
      try{const c=new (window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g2=c.createGain();o.connect(g2);g2.connect(c.destination);o.frequency.value=880;g2.gain.value=.2;o.start();o.stop(c.currentTime+.5);}catch(_){}}
  },100);
  el.querySelector('#tm-go').onclick=()=>{tend=Date.now()+(+el.querySelector('#tm-m').value||1)*60000;trun=true;};
  el.querySelector('#tm-rs').onclick=()=>{trun=false;el.querySelector('#tm-t').textContent=fmt((+el.querySelector('#tm-m').value||5)*60000);};
}});

def({id:'random-picker', cat:'utils', name:'Random Picker', desc:'Pick a random item from a list, roll dice or flip a coin.',
mount(el){
  el.innerHTML='<div class="panel"><textarea id="rp-in" placeholder="One option per line…">pizza\nbiryani\nburgers\ndosa</textarea>'+
  '<div class="row"><button class="btn" id="rp-go">Pick one</button><b class="mono" id="rp-out" style="font-size:19px"></b></div></div>'+
  '<div class="panel"><h3>Quick</h3><div class="row">'+
  '<button class="btn ghost" id="rp-coin">Flip a coin</button>'+
  '<button class="btn ghost" id="rp-d6">Roll a die</button>'+
  '<button class="btn ghost" id="rp-num">Number 1–100</button>'+
  '<b class="mono" id="rp-quick" style="font-size:19px"></b></div></div>';
  el.querySelector('#rp-go').onclick=()=>{
    const items=el.querySelector('#rp-in').value.split('\n').filter(x=>x.trim());
    el.querySelector('#rp-out').textContent=items.length?items[Math.random()*items.length|0]:'–';
  };
  el.querySelector('#rp-coin').onclick=()=>el.querySelector('#rp-quick').textContent=Math.random()<.5?'Heads':'Tails';
  el.querySelector('#rp-d6').onclick=()=>el.querySelector('#rp-quick').textContent='⚅'.replace('⚅',1+(Math.random()*6|0));
  el.querySelector('#rp-num').onclick=()=>el.querySelector('#rp-quick').textContent=1+(Math.random()*100|0);
}});

def({id:'aspect-ratio', cat:'utils', name:'Aspect Ratio Calculator', desc:'Scale dimensions by ratio (16:9, 4:3 and custom).',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Ratio','<input class="tin mono-in" id="ar-r" value="16:9" style="max-width:110px">')+
    MK.field('Width','<input class="tin" id="ar-w" type="number" placeholder="1920">')+
    MK.field('Height','<input class="tin" id="ar-h" type="number" placeholder="1080">')+'</div>'+
    '<p class="hint">Type a width or height and the other side follows the ratio.</p></div>';
  const r=el.querySelector('#ar-r'),w=el.querySelector('#ar-w'),h=el.querySelector('#ar-h');
  const ratio=()=>{const m=r.value.match(/(\d+(?:\.\d+)?)\s*[:x\/]\s*(\d+(?:\.\d+)?)/);return m?+m[1]/+m[2]:null;};
  w.oninput=()=>{const x=ratio();if(x&&w.value)h.value=Math.round(w.value/x);};
  h.oninput=()=>{const x=ratio();if(x&&h.value)w.value=Math.round(h.value*x);};
}});

def({id:'emi-calculator', cat:'utils', name:'EMI / Loan Calculator', desc:'Monthly payment, total interest and total cost of a loan.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Loan amount','<input class="tin" id="em-p" type="number" value="500000">')+
    MK.field('Annual interest %','<input class="tin" id="em-r" type="number" value="9" step="0.1">')+
    MK.field('Years','<input class="tin" id="em-y" type="number" value="5">')+'</div></div>'+
    '<div class="stat-grid" id="em-out"></div>';
  const upd=()=>{
    const P=+el.querySelector('#em-p').value,r=+el.querySelector('#em-r').value/1200,n=+el.querySelector('#em-y').value*12;
    if(!P||!n)return;
    const emi=r?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n;
    const tot=emi*n;
    el.querySelector('#em-out').innerHTML=[['EMI / month',emi.toFixed(0)],['Total interest',(tot-P).toFixed(0)],['Total payment',tot.toFixed(0)]]
      .map(([s,v])=>'<div class="stat"><b>'+(+v).toLocaleString('en-IN')+'</b><span>'+s+'</span></div>').join('');
  };
  el.querySelectorAll('input').forEach(i=>i.oninput=upd);upd();
}});

/* ---------- security ---------- */

def({id:'password-generator', cat:'security', name:'Password Generator', desc:'Strong random passwords with length and character options.',
mount(el){
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Length','<input class="tin" id="pg-l" type="number" value="20" min="4" max="128" style="max-width:100px">')+
    '<label class="lbl"><input type="checkbox" id="pg-u" checked> A-Z</label>'+
    '<label class="lbl"><input type="checkbox" id="pg-d" checked> 0-9</label>'+
    '<label class="lbl"><input type="checkbox" id="pg-s" checked> symbols</label>'+
    '<button class="btn" id="pg-go">Generate</button></div></div>'+
    '<div class="panel"><div class="out" id="pg-out" style="font-size:16px"></div>'+
    '<div class="row" style="margin-top:10px"><button class="btn sm ghost" id="pg-copy">Copy</button><span class="hint" id="pg-ent"></span></div></div>';
  const gen=()=>{
    let chars='abcdefghijklmnopqrstuvwxyz';
    if(el.querySelector('#pg-u').checked)chars+='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if(el.querySelector('#pg-d').checked)chars+='0123456789';
    if(el.querySelector('#pg-s').checked)chars+='!@#$%^&*()-_=+[]{};:,.<>?';
    const n=+el.querySelector('#pg-l').value||20;
    const arr=crypto.getRandomValues(new Uint32Array(n));
    const pw=[...arr].map(x=>chars[x%chars.length]).join('');
    el.querySelector('#pg-out').textContent=pw;
    el.querySelector('#pg-ent').textContent='≈ '+Math.round(n*Math.log2(chars.length))+' bits of entropy';
  };
  el.querySelector('#pg-go').onclick=gen;
  el.querySelector('#pg-copy').onclick=()=>copy(el.querySelector('#pg-out').textContent);
  gen();
}});

def({id:'password-strength', cat:'security', name:'Password Strength Checker', desc:'Estimate crack time from length, variety and patterns.',
mount(el){
  el.innerHTML='<div class="panel"><input class="tin mono-in" id="ps-in" type="text" placeholder="Type a password (never leaves this tab)" autocomplete="off">'+
  '<div class="meter" style="margin-top:14px"><i id="ps-bar" style="width:0;background:var(--acc)"></i></div>'+
  '<p class="hint" id="ps-note"></p></div>';
  el.querySelector('#ps-in').addEventListener('input',e=>{
    const p=e.target.value;
    let pool=0;
    if(/[a-z]/.test(p))pool+=26;if(/[A-Z]/.test(p))pool+=26;
    if(/\d/.test(p))pool+=10;if(/[^a-zA-Z0-9]/.test(p))pool+=32;
    let bits=p.length*Math.log2(pool||1);
    if(/^(.)\1+$/.test(p)||/^(0123|1234|abcd|qwerty|password)/i.test(p))bits=Math.min(bits,15);
    const score=Math.max(0,Math.min(4,Math.floor(bits/20)));
    const labels=['Very weak','Weak','Okay','Strong','Excellent'];
    const cols=['#dc2626','#ea580c','#ca8a04','#16a34a','#15803d'];
    const secs=Math.pow(2,bits)/1e10;
    const human=secs<60?secs.toFixed(0)+' sec':secs<3600?(secs/60).toFixed(0)+' min':secs<86400?(secs/3600).toFixed(0)+' hr':secs<31557600?(secs/86400).toFixed(0)+' days':(secs/31557600).toExponential(1)+' years';
    const bar=el.querySelector('#ps-bar');
    bar.style.width=((score+1)/5*100)+'%';bar.style.background=cols[score];
    el.querySelector('#ps-note').textContent=p?labels[score]+' · ≈'+bits.toFixed(0)+' bits · ~'+human+' at 10 billion guesses/sec':'';
  });
}});

def({id:'totp-authenticator', cat:'security', name:'TOTP Code Generator', desc:'Generate 6-digit authenticator codes from a secret key, offline.',
mount(el){
  el.innerHTML='<div class="panel"><label class="lbl">Base32 secret (like the one behind a QR setup key)</label>'+
  '<input class="tin mono-in" id="to-s" placeholder="JBSWY3DPEHPK3PXP">'+
  '<div class="big-time" id="to-code">––––––</div><p class="hint" id="to-left"></p></div>'+
  '<p class="hint">Runs fully offline. The secret stays in this tab only — mintkit stores nothing.</p>';
  let secret=null;
  function b32(s){
    const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,val=0;const out=[];
    for(const c of s.toUpperCase().replace(/=+$/,'')){
      const i=A.indexOf(c);if(i<0)continue;
      val=(val<<5)|i;bits+=5;
      if(bits>=8){out.push((val>>(bits-8))&255);bits-=8;}
    }
    return new Uint8Array(out);
  }
  async function key(){secret=await crypto.subtle.importKey('raw',b32(el.querySelector('#to-s').value),{name:'HMAC',hash:'SHA-1'},false,['sign']);}
  el.querySelector('#to-s').addEventListener('input',()=>{key().then(tick).catch(()=>el.querySelector('#to-code').textContent='bad key');});
  async function tick(){
    if(!secret)return;
    const t=Math.floor(Date.now()/30000),buf=new ArrayBuffer(8),dv=new DataView(buf);
    dv.setUint32(4,t);
    const sig=new Uint8Array(await crypto.subtle.sign('HMAC',secret,buf));
    const off=sig[19]&0xf;
    const code=((sig[off]&0x7f)<<24|sig[off+1]<<16|sig[off+2]<<8|sig[off+3])%1e6;
    el.querySelector('#to-code').textContent=String(code).padStart(6,'0');
    el.querySelector('#to-left').textContent='refreshes in '+(30-Math.floor(Date.now()/1000)%30)+'s';
  }
  setInterval(tick,1000);
}});
})();
