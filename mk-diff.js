/* Line diff shared by Text Diff and JSON Diff.
   Myers O(ND) linear-space diff. Runs in Rust/WebAssembly (mintkit-core.wasm,
   source in /rust) and falls back to an identical JS implementation. */
(function(){
  const EQ=0, DEL=1, ADD=2;
  function snake(a,b){
    const n=a.length,m=b.length,delta=n-m,odd=delta&1,max=((n+m+1)>>1),off=max+1,size=2*max+3;
    const vf=new Int32Array(size),vb=new Int32Array(size);
    for(let d=0;d<=max;d++){
      for(let k=-d;k<=d;k+=2){
        let x=(k===-d||(k!==d&&vf[off+k-1]<vf[off+k+1]))?vf[off+k+1]:vf[off+k-1]+1;
        const x0=x,y0=x-k;let y=y0;
        while(x<n&&y<m&&a[x]===b[y]){x++;y++;}
        vf[off+k]=x;
        if(odd&&k>=delta-(d-1)&&k<=delta+(d-1)&&x+vb[off+delta-k]>=n)return [x0,y0,x,y];
      }
      for(let k=-d;k<=d;k+=2){
        let x=(k===-d||(k!==d&&vb[off+k-1]<vb[off+k+1]))?vb[off+k+1]:vb[off+k-1]+1;
        const x0=x,y0=x-k;let y=y0;
        while(x<n&&y<m&&a[n-1-x]===b[m-1-y]){x++;y++;}
        vb[off+k]=x;
        if(!odd&&k>=delta-d&&k<=delta+d&&x+vf[off+delta-k]>=n)return [n-x,m-y,n-x0,m-y0];
      }
    }
  }
  function solveJS(a,b,ops){
    let p=0;while(p<a.length&&p<b.length&&a[p]===b[p])p++;
    for(let i=0;i<p;i++)ops.push(EQ);
    a=a.subarray(p);b=b.subarray(p);
    let s=0;while(s<a.length&&s<b.length&&a[a.length-1-s]===b[b.length-1-s])s++;
    const A=a.subarray(0,a.length-s),B=b.subarray(0,b.length-s);
    if(!A.length)for(let i=0;i<B.length;i++)ops.push(ADD);
    else if(!B.length)for(let i=0;i<A.length;i++)ops.push(DEL);
    else{const [x0,y0,x1,y1]=snake(A,B);solveJS(A.subarray(0,x0),B.subarray(0,y0),ops);for(let i=x0;i<x1;i++)ops.push(EQ);solveJS(A.subarray(x1),B.subarray(y1),ops);}
    for(let i=0;i<s;i++)ops.push(EQ);
  }
  let wasm=null;
  const ready=(async()=>{
    try{
      const base=(document.currentScript&&document.currentScript.src)||'';
      const url=new URL('mintkit-core.wasm',base||document.baseURI).href;
      const r=await fetch(url);
      const {instance}=await WebAssembly.instantiate(await r.arrayBuffer(),{});
      wasm=instance.exports;
    }catch(e){wasm=null;}
  })();
  function toIds(a,b){
    const map=new Map();const f=l=>{let v=map.get(l);if(v===undefined){v=map.size;map.set(l,v);}return v;};
    return [Uint32Array.from(a,f),Uint32Array.from(b,f)];
  }
  function diffWasm(A,B){
    const mem=()=>new Uint8Array(wasm.memory.buffer);
    const pa=wasm.mk_alloc(A.length*4),pb=wasm.mk_alloc(B.length*4),po=wasm.mk_alloc(8);
    new Uint32Array(wasm.memory.buffer,pa,A.length).set(A);
    new Uint32Array(wasm.memory.buffer,pb,B.length).set(B);
    const pr=wasm.mk_diff(pa,A.length,pb,B.length,po);
    const len=new Uint32Array(wasm.memory.buffer,po,1)[0];
    const out=mem().slice(pr,pr+len);
    wasm.mk_free(pr,len);wasm.mk_free(pa,A.length*4);wasm.mk_free(pb,B.length*4);wasm.mk_free(po,8);
    return out;
  }
  /* diffLines(aLines, bLines, {engine:'auto'|'js'|'wasm'}) -> Uint8Array of EQ/DEL/ADD */
  function diffLines(a,b,o){
    const [A,B]=toIds(a,b);const eng=(o&&o.engine)||'auto';
    if(wasm&&eng!=='js')return diffWasm(A,B);
    const ops=[];solveJS(A,B,ops);return Uint8Array.from(ops);
  }
  /* render ops into the diff markup used by both tools */
  function render(a,b,ops,esc){
    let i=0,j=0,out=[];
    for(const op of ops){
      if(op===EQ){out.push('<div class="diff-line">  '+esc(a[i])+'</div>');i++;j++;}
      else if(op===DEL)out.push('<div class="diff-line diff-del">- '+esc(a[i++])+'</div>');
      else out.push('<div class="diff-line diff-add">+ '+esc(b[j++])+'</div>');
    }
    return out.join('');
  }
  window.MKDiff={EQ,DEL,ADD,diffLines,render,ready,hasWasm:()=>!!wasm};
})();
