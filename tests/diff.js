// Correctness: JS and WASM diff engines give an optimal edit count (equal to LCS) on random inputs.
module.exports = async (ev) => {
  await ev(`new Promise(r=>{const s=document.createElement('script');s.src='/mk-diff.js';s.onload=r;document.head.appendChild(s)})`);
  await ev('MKDiff.ready.then(()=>1)');
  const r = await ev(`(()=>{
    if(!MKDiff.hasWasm())return 'NO WASM';
    let seed=12345;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)};
    const lcs=(a,b)=>{const dp=Array.from({length:a.length+1},()=>new Int32Array(b.length+1));for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);return dp[0][0]};
    let bad=0;
    for(let t=0;t<1500;t++){
      const al=rnd()%5+1,A=Array.from({length:rnd()%40},()=>'l'+rnd()%al),B=Array.from({length:rnd()%40},()=>'l'+rnd()%al);
      for(const eng of ['js','wasm']){
        const ops=MKDiff.diffLines(A,B,{engine:eng});let i=0,j=0,e=0,ok=true;
        for(const o of ops){if(o===0){if(A[i]!==B[j])ok=false;i++;j++}else if(o===1){i++;e++}else{j++;e++}}
        if(!ok||i!==A.length||j!==B.length||e!==A.length+B.length-2*lcs(A,B))bad++;
      }
    }
    return bad===0?'ok':'BAD '+bad})()`);
  console.log('diff engines vs LCS (1500 random cases x2 engines):', r);
  if (r !== 'ok') process.exitCode = 1;
};
