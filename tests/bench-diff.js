// Benchmark: old LCS vs JS Myers vs Rust/WASM Myers. Run: node tests/cdp.js tests/bench-diff.js
module.exports=async(ev,sleep,logs,send)=>{
 const scripts=`window.__lcs=(a,b)=>{const m=a.length,n=b.length,dp=Array.from({length:m+1},()=>new Uint16Array(n+1));for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);let e=0,i=0,j=0;while(i<m&&j<n){if(a[i]===b[j]){i++;j++}else if(dp[i+1][j]>=dp[i][j+1]){i++;e++}else{j++;e++}}return e+(m-i)+(n-j)};
 window.__edits=(ops)=>ops.reduce((s,o)=>s+(o!==0),0);1`;
 await ev(`new Promise(r=>{const s=document.createElement('script');s.src='/mk-diff.js';s.onload=r;document.head.appendChild(s)})`);
 await ev(`MKDiff.ready.then(()=>MKDiff.hasWasm())`);
 console.log('wasm loaded:',await ev('MKDiff.hasWasm()'));
 await ev(scripts);
 for(const rate of [1,4]){
  await send('Emulation.setCPUThrottlingRate',{rate});
  console.log('--- CPU throttle',rate+'x');
  for(const [lines,every] of [[1000,7],[3000,7],[10000,13],[50000,1000]]){
   const gen=`const a=Array.from({length:${lines}},(_,i)=>'line '+(i*7919%9999)+' text '+i);const b=a.slice();for(let i=0;i<${lines};i+=${every})b[i]='chg '+i;`;
   const T=(code)=>ev(`(()=>{${gen}const t0=performance.now();${code};return Math.round((performance.now()-t0)*10)/10})()`);
   const lcs=lines<=10000?await T('__lcs(a,b)'):'skip(O(n^2) memory)';
   const js=await T(`MKDiff.diffLines(a,b,{engine:'js'})`);
   const wa=await T(`MKDiff.diffLines(a,b,{engine:'wasm'})`);
   const same=await ev(`(()=>{${gen}const x=MKDiff.diffLines(a,b,{engine:'js'}),y=MKDiff.diffLines(a,b,{engine:'wasm'});return __edits(x)+"/"+__edits(y)+(${lines}<=3000?" lcs="+__lcs(a,b):"")})()`);
   console.log(String(lines).padStart(6),'lines, every',String(every).padEnd(5),'oldLCS',String(lcs).padEnd(8),'JS-Myers',String(js).padEnd(8),'WASM-Myers',String(wa).padEnd(8),'edits js/wasm',same);
  }
 }
};
