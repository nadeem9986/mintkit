/* mintkit core: registry, router, search palette, favorites, recents */
window.MK = (function(){
  const CATS = [
    {id:'text', name:'Text', icon:'¶', blurb:'Count, convert, compare and clean up text'},
    {id:'dev', name:'Developer', icon:'&lt;/&gt;', blurb:'JSON, Base64, JWT, regex, hashes and more'},
    {id:'data', name:'Data', icon:'▦', blurb:'CSV and JSON conversion, viewing and diffing'},
    {id:'images', name:'Images', icon:'◫', blurb:'Compress, convert, resize and crop locally'},
    {id:'utils', name:'Utilities', icon:'⌘', blurb:'Converters and everyday calculators'},
    {id:'security', name:'Security', icon:'⚿', blurb:'Passwords, hashes and one-time codes'},
    {id:'design', name:'Design', icon:'◐', blurb:'Colors, gradients, shadows and placeholders'},
    {id:'business', name:'Business', icon:'₹', blurb:'GST, SIP, invoices and money calculators'},
    {id:'files', name:'Files & PDF', icon:'⧉', blurb:'Merge PDFs, images to PDF, make ZIPs'},
  ];
  const TOOLS = [];           // {id,cat,name,desc,mount(el)}
  const $ = s => document.querySelector(s);
  const app = () => $('#app');

  /* ---------- base path (GitHub Pages subpath aware) ---------- */
  const BASE = location.pathname.indexOf('/mintkit/') === 0 ? '/mintkit/' : '/';
  const url = p => BASE + p;                       // internal path -> url
  const strip = p => p.startsWith(BASE) ? p.slice(BASE.length) : p.replace(/^\//,'');

  /* ---------- storage ---------- */
  const store = {
    get(k,d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d }catch(e){ return d } },
    set(k,v){ localStorage.setItem(k, JSON.stringify(v)) }
  };
  let favs = store.get('mk-favs', []);
  let recent = store.get('mk-recent', []);

  const isFav = id => favs.includes(id);
  function toggleFav(id){
    favs = isFav(id) ? favs.filter(f=>f!==id) : [id, ...favs];
    store.set('mk-favs', favs);
    document.querySelectorAll('[data-fav="'+id+'"]').forEach(b=>b.classList.toggle('on', isFav(id)));
  }
  function noteRecent(id){
    recent = [id, ...recent.filter(r=>r!==id)].slice(0,8);
    store.set('mk-recent', recent);
  }

  /* ---------- theme ---------- */
  function applyTheme(t){
    document.documentElement.dataset.theme = t;
    $('#themeToggle').textContent = t === 'dark' ? '☀' : '☾';
    store.set('mk-theme', t);
  }
  function initTheme(){
    applyTheme(store.get('mk-theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark':'light'));
    $('#themeToggle').onclick = () => applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
  }

  /* ---------- tiny dom helpers (shared with tools) ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function h(html){ const d=document.createElement('div'); d.innerHTML=html; return d.firstElementChild; }
  function toast(msg){
    let t = $('.toast');
    if(!t){ t = h('<div class="toast"></div>'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(()=>t.classList.remove('show'), 1600);
  }
  function copy(text, msg){
    navigator.clipboard.writeText(text).then(()=>toast(msg||'Copied'), ()=>toast('Copy failed'));
  }
  function download(name, blob){
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
  }
  function field(label, inner){
    return '<div class="col"><label class="lbl">'+esc(label)+'</label>'+inner+'</div>';
  }

  /* ---------- registry ---------- */
  function def(tool){ TOOLS.push(tool); }
  const byId = id => TOOLS.find(t=>t.id===id);
  const byCat = c => TOOLS.filter(t=>t.cat===c);

  /* ---------- home ---------- */
  function starBtn(id){
    return '<button class="star'+(isFav(id)?' on':'')+'" data-fav="'+id+'" title="Pin to favorites">'+(isFav(id)?'★':'☆')+'</button>';
  }
  function toolCard(t){
    return '<a class="card" data-nav href="'+url('t/'+t.id+'/')+'">'+
      '<h3>'+esc(t.name)+starBtn(t.id)+'</h3><p>'+esc(t.desc)+'</p>'+
      '<span class="tag">'+esc(catName(t.cat))+'</span></a>';
  }
  function catName(id){ const c = CATS.find(c=>c.id===id); return c?c.name:id; }

  function renderHome(){
    const favTools = favs.map(byId).filter(Boolean);
    const recentTools = recent.map(byId).filter(Boolean);
    app().innerHTML =
    '<section class="hero">'+
      '<h1>Free tools that run<br><em>in your browser.</em></h1>'+
      '<p>Text, code, data, images and files — processed on this device. Your files never leave it.</p>'+
      '<div class="hero-badges"><span class="badge">'+TOOLS.length+' tools</span><span class="badge">No sign-up</span><span class="badge">No uploads</span><span class="badge">Free forever</span></div>'+
      '<div class="hero-search" id="heroSearch"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input placeholder="Try “json”, “compress”, “password”…"></div>'+
    '</section>'+
    (favTools.length ? '<section class="sec"><div class="sec-head"><h2>Pinned</h2></div><div class="grid">'+favTools.map(toolCard).join('')+'</div></section>' : '')+
    (recentTools.length ? '<section class="sec"><div class="sec-head"><h2>Recent</h2></div><div class="grid">'+recentTools.map(toolCard).join('')+'</div></section>' : '')+
    '<section class="sec"><div class="sec-head"><h2>Categories</h2></div><div class="grid">'+
      CATS.map(c=>'<a class="card cat-card" data-nav href="'+url('c/'+c.id+'/')+'"><span class="ci">'+c.icon+'</span><span><h3>'+c.name+'</h3><p>'+esc(c.blurb)+'</p></span><span class="n">'+byCat(c.id).length+'</span></a>').join('')+
    '</div></section>'+
    '<section class="sec"><div class="sec-head"><h2>All tools</h2><span class="count">'+TOOLS.length+'</span></div>'+
      '<div class="grid" id="allGrid">'+TOOLS.map(toolCard).join('')+'</div></section>';

    const inp = $('#heroSearch input');
    inp.addEventListener('input', ()=>{
      const q = inp.value.trim().toLowerCase();
      const list = q ? TOOLS.filter(t=>(t.name+' '+t.desc+' '+catName(t.cat)).toLowerCase().includes(q)) : TOOLS;
      $('#allGrid').innerHTML = list.map(toolCard).join('') || '<p class="hint">Nothing matches “'+esc(q)+'”.</p>';
      bindCards();
    });
    bindCards();
  }

  function renderCategory(catId){
    const c = CATS.find(c=>c.id===catId);
    if(!c) return renderHome();
    app().innerHTML =
      '<div class="tool-head"><div class="crumb"><a data-nav href="'+url('')+'">Home</a><span>/</span><span>'+c.name+'</span></div>'+
      '<h1>'+c.name+'</h1><p class="desc">'+esc(c.blurb)+'. Everything runs locally.</p></div>'+
      '<div class="grid">'+byCat(catId).map(toolCard).join('')+'</div>';
    bindCards();
  }

  function renderTool(id){
    const t = byId(id);
    if(!t) return renderHome();
    noteRecent(id);
    document.title = t.name+' — mintkit';
    app().innerHTML =
      '<div class="tool-head"><div class="crumb"><a data-nav href="'+url('')+'">Home</a><span>/</span>'+
      '<a data-nav href="'+url('c/'+t.cat+'/')+'">'+catName(t.cat)+'</a></div>'+
      '<div class="tool-title-row"><h1>'+esc(t.name)+'</h1>'+
      '<button class="fav-btn'+(isFav(id)?' on':'')+'" data-fav="'+id+'">'+(isFav(id)?'★':'☆')+'</button></div>'+
      '<p class="desc">'+esc(t.desc)+'</p></div>'+
      '<div id="toolBody"></div>';
    bindCards();
    try{ t.mount($('#toolBody')); }catch(e){ $('#toolBody').innerHTML = '<div class="panel"><p class="err">This tool hit an error: '+esc(e.message)+'</p></div>'; }
  }

  function renderAbout(){
    app().innerHTML = '<div class="prose"><h1>About mintkit</h1>'+
    '<p>mintkit is a free collection of everyday tools for text, code, data, images and files. Every tool runs entirely in your browser: no accounts, no uploads, no tracking of your files. What you paste or drop here never leaves this device.</p>'+
    '<p>Why local matters:</p>'+
    '<ul><li>Private — documents and data stay on your machine.</li>'+
    '<li>Fast — no waiting for uploads or queues.</li>'+
    '<li>Free — no paywall, no credits, no sign-up.</li></ul>'+
    '<p>Built by <a href="https://github.com/nadeem9986" style="color:var(--acc-ink)">Nadeem</a>. Open source, MIT licensed.</p></div>';
  }

  function bindCards(){
    app().querySelectorAll('[data-fav]').forEach(b=>{
      b.onclick = e => { e.preventDefault(); e.stopPropagation(); toggleFav(b.dataset.fav); };
    });
  }

  /* ---------- router ---------- */
  function route(){
    const p = strip(location.pathname).replace(/^\.?\//,'').replace(/\/$/,'');
    document.title = 'mintkit — free tools that run in your browser';
    if(p.startsWith('t/')) renderTool(p.slice(2));
    else if(p.startsWith('c/')) renderCategory(p.slice(2));
    else if(p === 'about') renderAbout();
    else renderHome();
    window.scrollTo(0,0);
    markNav();
  }
  function markNav(){
    const p = strip(location.pathname);
    document.querySelectorAll('#navCats a').forEach(a=>{
      a.classList.toggle('on', p.indexOf('c/'+a.dataset.cat) === 0);
    });
  }
  function navTo(u){ history.pushState(null,'',u); route(); }

  /* ---------- search palette ---------- */
  let palSel = 0, palList = [];
  function openPalette(){ $('#paletteOverlay').hidden = false; const i=$('#paletteInput'); i.value=''; palRender(''); i.focus(); }
  function closePalette(){ $('#paletteOverlay').hidden = true; }
  function palRender(q){
    q = q.trim().toLowerCase();
    palList = q ? TOOLS.filter(t=>(t.name+' '+t.desc+' '+catName(t.cat)).toLowerCase().includes(q)) : TOOLS.slice(0,12);
    palSel = 0;
    $('#paletteList').innerHTML = palList.map((t,i)=>
      '<div class="palette-item'+(i===palSel?' sel':'')+'" data-i="'+i+'">'+esc(t.name)+'<span class="p-cat">'+catName(t.cat)+'</span></div>').join('')
      || '<div class="palette-item">No matches</div>';
    $('#paletteList').querySelectorAll('.palette-item[data-i]').forEach(el=>{
      el.onmousedown = e => { e.preventDefault(); palGo(+el.dataset.i); };
    });
  }
  function palGo(i){ const t = palList[i]; if(t){ closePalette(); navTo(url('t/'+t.id+'/')); } }
  function palKey(e){
    if(e.key==='Escape') closePalette();
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      palSel = (palSel + (e.key==='ArrowDown'?1:-1) + palList.length) % Math.max(palList.length,1);
      $('#paletteList').querySelectorAll('.palette-item').forEach((el,i)=>el.classList.toggle('sel', i===palSel));
    }
    else if(e.key==='Enter') palGo(palSel);
  }

  /* ---------- boot ---------- */
  function start(){
    // restore deep link from 404 redirect
    const redir = sessionStorage.getItem('mk-redirect');
    if(redir){ sessionStorage.removeItem('mk-redirect'); history.replaceState(null,'',BASE+redir); }
    $('#navCats').innerHTML = CATS.map(c=>'<a data-nav data-cat="'+c.id+'" href="'+url('c/'+c.id+'/')+'">'+c.name+'</a>').join('');
    document.querySelector('.brand').setAttribute('href', url(''));
    document.querySelector('#footAbout').setAttribute('href', url('about/'));
    initTheme();
    document.addEventListener('click', e=>{
      const a = e.target.closest('a[data-nav]');
      if(a){ e.preventDefault(); navTo(a.getAttribute('href')); }
    });
    addEventListener('popstate', route);
    $('#openPalette').onclick = openPalette;
    $('#paletteOverlay').addEventListener('click', e=>{ if(e.target.id==='paletteOverlay') closePalette(); });
    $('#paletteInput').addEventListener('input', e=>palRender(e.target.value));
    $('#paletteInput').addEventListener('keydown', palKey);
    addEventListener('keydown', e=>{
      if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){ e.preventDefault(); openPalette(); }
    });
    route();
  }

  return {CATS, TOOLS, def, start, h, esc, toast, copy, download, field, $, url, store, isFav, toggleFav};
})();
