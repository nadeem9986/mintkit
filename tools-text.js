/* Text tools */
(function(){
const {def, $, esc, copy, toast} = MK;

def({id:'word-counter', cat:'text', name:'Word Counter', desc:'Words, characters, sentences and reading time as you type.',
mount(el){
  el.innerHTML = '<div class="panel"><textarea id="wc-in" placeholder="Start typing or paste text…" style="min-height:180px"></textarea></div>'+
  '<div class="stat-grid" id="wc-stats"></div>';
  const stats = ['Words','Characters','No spaces','Sentences','Paragraphs','Reading time'];
  el.querySelector('#wc-stats').innerHTML = stats.map(s=>'<div class="stat"><b>0</b><span>'+s+'</span></div>').join('');
  const bs = el.querySelectorAll('.stat b');
  el.querySelector('#wc-in').addEventListener('input', e=>{
    const t = e.target.value;
    const words = (t.match(/\S+/g)||[]).length;
    const mins = words/200, rt = words<40 ? (words/200*60).toFixed(0)+' sec' : mins.toFixed(1)+' min';
    const vals = [words, t.length, t.replace(/\s/g,'').length,
      (t.match(/[.!?…]+(\s|$)/g)||[]).length || (t.trim()?1:0),
      t.split(/\n\s*\n/).filter(x=>x.trim()).length, words?rt:'0'];
    vals.forEach((v,i)=>bs[i].textContent=v);
  });
}});

def({id:'case-converter', cat:'text', name:'Case Converter', desc:'Switch text between UPPER, lower, Title, camelCase, snake_case and more.',
mount(el){
  const cases = {
    'UPPERCASE': s=>s.toUpperCase(), 'lowercase': s=>s.toLowerCase(),
    'Title Case': s=>s.toLowerCase().replace(/(?:^|\s|\()\S/g, c=>c.toUpperCase()),
    'Sentence case': s=>s.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, c=>c.toUpperCase()),
    'camelCase': s=>s.toLowerCase().replace(/[^a-z0-9]+(.)/g, (_,c)=>c.toUpperCase()).replace(/^[^a-z0-9]+/,''),
    'PascalCase': s=>s.toLowerCase().replace(/(^|[^a-z0-9]+)(.)/g, (_,_1,c)=>c.toUpperCase()),
    'snake_case': s=>s.trim().toLowerCase().replace(/[^a-z0-9]+/g,'_'),
    'kebab-case': s=>s.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-'),
    'aLtErNaTiNg': s=>[...s].map((c,i)=>i%2?c.toUpperCase():c.toLowerCase()).join(''),
  };
  el.innerHTML = '<div class="panel"><textarea id="cc-in" placeholder="Type or paste text…"></textarea>'+
  '<div class="chip-row" id="cc-chips">'+Object.keys(cases).map(k=>'<button class="chip" data-c="'+k+'">'+k+'</button>').join('')+'</div></div>'+
  '<div class="panel"><h3>Result</h3><div class="out" id="cc-out"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="cc-copy">Copy</button></div></div>';
  let cur='';
  el.querySelectorAll('.chip').forEach(ch=>ch.onclick=()=>{
    el.querySelectorAll('.chip').forEach(c=>c.classList.remove('on')); ch.classList.add('on');
    cur = cases[ch.dataset.c](el.querySelector('#cc-in').value);
    el.querySelector('#cc-out').textContent = cur;
  });
  el.querySelector('#cc-copy').onclick = ()=>copy(cur);
}});

def({id:'lorem-ipsum', cat:'text', name:'Lorem Ipsum Generator', desc:'Placeholder paragraphs, sentences or words for mockups.',
mount(el){
  const W='lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
  const pick=()=>W[Math.random()*W.length|0];
  const sent=()=>{const n=6+Math.random()*10|0;let s=Array.from({length:n},pick).join(' ');return s[0].toUpperCase()+s.slice(1)+'.'};
  el.innerHTML = '<div class="panel"><div class="row">'+
    MK.field('Count','<input class="tin" id="li-n" type="number" value="3" min="1" max="99">')+
    MK.field('Unit','<select class="sel" id="li-u"><option>paragraphs</option><option>sentences</option><option>words</option></select>')+
    '<button class="btn" id="li-go">Generate</button></div></div>'+
    '<div class="panel"><h3>Result</h3><div class="out" id="li-out"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="li-copy">Copy</button></div></div>';
  el.querySelector('#li-go').onclick=()=>{
    const n=+el.querySelector('#li-n').value||1, u=el.querySelector('#li-u').value;
    let r='';
    if(u==='paragraphs') r=Array.from({length:n},()=>Array.from({length:3+Math.random()*3|0},sent).join(' ')).join('\n\n');
    else if(u==='sentences') r=Array.from({length:n},sent).join(' ');
    else r=Array.from({length:n},pick).join(' ');
    el.querySelector('#li-out').textContent = r;
  };
  el.querySelector('#li-copy').onclick=()=>copy(el.querySelector('#li-out').textContent);
  el.querySelector('#li-go').click();
}});

def({id:'slug-generator', cat:'text', name:'Slug Generator', desc:'Turn titles into clean URL slugs, one per line.',
mount(el){
  el.innerHTML = '<div class="panel"><textarea id="sl-in" placeholder="One title per line…">Hello World! This is a Test</textarea>'+
  '<div class="row"><label class="lbl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sl-num" checked> keep numbers</label>'+
  '<button class="btn" id="sl-go">Generate</button></div></div>'+
  '<div class="panel"><h3>Slugs</h3><div class="out" id="sl-out"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="sl-copy">Copy</button></div></div>';
  const go=()=>{
    const keepNum = el.querySelector('#sl-num').checked;
    el.querySelector('#sl-out').textContent = el.querySelector('#sl-in').value.split('\n').map(l=>
      l.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'')
       .replace(keepNum?/[^a-z0-9]+/g:/[^a-z]+/g,'-').replace(/^-+|-+$/g,'')).join('\n');
  };
  el.querySelector('#sl-go').onclick=go;
  el.querySelector('#sl-copy').onclick=()=>copy(el.querySelector('#sl-out').textContent);
  go();
}});

def({id:'text-diff', cat:'text', name:'Text Diff', desc:'Compare two texts line by line and see what changed.',
mount(el){
  el.innerHTML = '<div class="panel"><div class="row">'+
    MK.field('Original','<textarea class="mono-in" id="df-a" style="min-height:150px"></textarea>')+
    MK.field('Changed','<textarea class="mono-in" id="df-b" style="min-height:150px"></textarea>')+
    '</div><div class="row"><button class="btn" id="df-go">Compare</button></div></div>'+
    '<div class="panel"><h3>Differences</h3><div id="df-out" class="out" style="padding:6px 0"></div></div>';
  el.querySelector('#df-go').onclick=()=>{
    const a=el.querySelector('#df-a').value.split('\n'), b=el.querySelector('#df-b').value.split('\n');
    MKDiff.ready.then(()=>{
    const ops=MKDiff.diffLines(a,b);
    const out=ops.every(o=>o===MKDiff.EQ)?'':MKDiff.render(a,b,ops,esc);
    el.querySelector('#df-out').innerHTML=out||'<div class="diff-line">(identical)</div>';
    });
  };
}});

def({id:'text-cleanup', cat:'text', name:'List Sorter & Cleaner', desc:'Sort, dedupe, trim and clean line-separated lists.',
mount(el){
  el.innerHTML = '<div class="panel"><textarea id="tc-in" class="mono-in" placeholder="One item per line…"></textarea>'+
  '<div class="chip-row">'+['Sort A→Z','Sort Z→A','Sort by length','Remove duplicates','Trim lines','Remove empty lines','Number lines','Reverse order'].map(o=>'<button class="chip">'+o+'</button>').join('')+'</div></div>'+
  '<div class="panel"><h3>Result</h3><div class="out" id="tc-out"></div><div class="row" style="margin-top:10px"><button class="btn sm ghost" id="tc-copy">Copy</button></div></div>';
  const ops={
    'Sort A→Z':l=>[...l].sort((a,b)=>a.localeCompare(b)),
    'Sort Z→A':l=>[...l].sort((a,b)=>b.localeCompare(a)),
    'Sort by length':l=>[...l].sort((a,b)=>a.length-b.length),
    'Remove duplicates':l=>[...new Set(l)],
    'Trim lines':l=>l.map(x=>x.trim()),
    'Remove empty lines':l=>l.filter(x=>x.trim()),
    'Number lines':l=>l.map((x,i)=>(i+1)+'. '+x),
    'Reverse order':l=>[...l].reverse(),
  };
  el.querySelectorAll('.chip').forEach(ch=>ch.onclick=()=>{
    const r = ops[ch.textContent](el.querySelector('#tc-in').value.split('\n'));
    el.querySelector('#tc-out').textContent = r.join('\n');
  });
  el.querySelector('#tc-copy').onclick=()=>copy(el.querySelector('#tc-out').textContent);
}});

def({id:'markdown-preview', cat:'text', name:'Markdown Preview', desc:'Write Markdown on the left, see it rendered live on the right.',
mount(el){
  const inl = t => esc(t)
    .replace(/`([^`\n]+)`/g,'<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*|__([^_\n]+)__/g,(m,a,b)=>'<b>'+(a||b)+'</b>')
    .replace(/\*([^*\n]+)\*|(^|[^\w])_([^_\n]+)_(?!\w)/g,(m,a,p,b)=>a?'<i>'+a+'</i>':p+'<i>'+b+'</i>')
    .replace(/~~([^~\n]+)~~/g,'<s>$1</s>')
    .replace(/!?\[([^\]]*)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  const md = src => {
    const L = src.replace(/\r/g,'').split('\n'); let h='', i=0;
    while(i<L.length){
      const ln=L[i];
      if(/^```/.test(ln)){ let c=[]; i++; while(i<L.length&&!/^```/.test(L[i])) c.push(L[i++]); i++; h+='<pre><code>'+esc(c.join('\n'))+'</code></pre>'; continue; }
      if(!ln.trim()){ i++; continue; }
      let m;
      if(m=ln.match(/^(#{1,6})\s+(.*)$/)){ h+='<h'+m[1].length+'>'+inl(m[2])+'</h'+m[1].length+'>'; i++; continue; }
      if(/^(-{3,}|\*{3,})\s*$/.test(ln)){ h+='<hr>'; i++; continue; }
      if(/^>\s?/.test(ln)){ let q=[]; while(i<L.length&&/^>\s?/.test(L[i])) q.push(L[i++].replace(/^>\s?/,'')); h+='<blockquote>'+inl(q.join(' '))+'</blockquote>'; continue; }
      if(/^\s*[-*+]\s+/.test(ln)){ let it=[]; while(i<L.length&&/^\s*[-*+]\s+/.test(L[i])) it.push(L[i++].replace(/^\s*[-*+]\s+/,'')); h+='<ul>'+it.map(x=>'<li>'+inl(x)+'</li>').join('')+'</ul>'; continue; }
      if(/^\s*\d+[.)]\s+/.test(ln)){ let it=[]; while(i<L.length&&/^\s*\d+[.)]\s+/.test(L[i])) it.push(L[i++].replace(/^\s*\d+[.)]\s+/,'')); h+='<ol>'+it.map(x=>'<li>'+inl(x)+'</li>').join('')+'</ol>'; continue; }
      let p=[]; while(i<L.length&&L[i].trim()&&!/^(#{1,6}\s|```|>|\s*[-*+]\s|\s*\d+[.)]\s|-{3,}\s*$)/.test(L[i])) p.push(L[i++]);
      h+='<p>'+p.map(inl).join('<br>')+'</p>';
    }
    return h;
  };
  el.innerHTML = '<div class="panel"><div class="row">'+
    MK.field('Markdown','<textarea class="mono-in" id="md-in" style="min-height:260px"># Hello\n\n**Bold** and *italic*, `code`, [links](https://example.com).\n\n- one\n- two</textarea>')+
    MK.field('Preview','<div class="out" id="md-out" style="font-family:inherit;min-height:260px"></div>')+'</div></div>';
  const upd=()=>el.querySelector('#md-out').innerHTML=md(el.querySelector('#md-in').value);
  el.querySelector('#md-in').addEventListener('input',upd); upd();
}});

def({id:'morse-translator', cat:'text', name:'Morse Code Translator', desc:'Text to Morse and back, with audio playback.',
mount(el){
  const M={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.',0:'-----','.':'.-.-.-',',':'--..--','?':'..--..','!':'-.-.--'};
  const R={}; for(const k in M)R[M[k]]=k;
  const toM=t=>t.toUpperCase().split('').map(c=>c===' '?'/':(M[c]||'')).filter(Boolean).join(' ');
  const fromM=t=>t.trim().split(/\s+/).map(w=>w==='/'?' ':(R[w]||'')).join('');
  el.innerHTML='<div class="panel"><div class="row">'+
    MK.field('Text','<textarea id="mo-t">SOS hello</textarea>')+
    MK.field('Morse','<textarea class="mono-in" id="mo-m"></textarea>')+'</div>'+
    '<div class="row"><button class="btn" id="mo-play">▶ Play Morse</button><span class="hint">dot = short beep, dash = long beep</span></div></div>';
  const ti=el.querySelector('#mo-t'), mi=el.querySelector('#mo-m');
  ti.addEventListener('input',()=>mi.value=toM(ti.value));
  mi.addEventListener('input',()=>ti.value=fromM(mi.value));
  mi.value=toM(ti.value);
  el.querySelector('#mo-play').onclick=()=>{
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    let t=ctx.currentTime+0.05;
    for(const ch of mi.value){
      const d = ch==='.'?0.08 : ch==='-'?0.24 : ch===' '?0.16 : ch==='/'?0.4 : 0;
      if(d&&(ch==='.'||ch==='-')){
        const o=ctx.createOscillator(),g=ctx.createGain();
        o.frequency.value=650;o.connect(g);g.connect(ctx.destination);
        g.gain.setValueAtTime(0.2,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);
        o.start(t);o.stop(t+d);
      }
      t+=d+0.08;
    }
  };
}});
})();
