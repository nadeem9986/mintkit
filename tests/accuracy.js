// Known-answer accuracy tests. Run: node tests/cdp.js tests/accuracy.js  (needs Chrome)
module.exports = async (ev) => {
  let fail = 0, pass = 0;
  const run = (id, setup) => ev(`(async()=>{const t=MK.TOOLS.find(x=>x.id==='${id}');const el=document.createElement('div');document.body.appendChild(el);t.mount(el);
    const set=(s,v)=>{const x=el.querySelector(s);x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}))};
    ${setup};await new Promise(r=>setTimeout(r,250));const o=(el.innerText+' '+[...el.querySelectorAll('input,textarea')].map(x=>x.value).join(' ')).replace(/\\s+/g,' ');el.remove();return o})()`);
  const check = async (name, id, setup, re) => {
    const out = await run(id, setup);
    if (re.test(out)) pass++; else { fail++; console.log('FAIL', name, '\n  got:', out.slice(0, 300), '\n  want:', re); }
  };
  // EMI: P*r*(1+r)^n/((1+r)^n-1)
  const emi = (P, rate, yrs) => { const r = rate / 1200, n = yrs * 12; return P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1); };
  const inr = (x) => Math.round(x).toLocaleString('en-IN');
  await check('EMI 5L 9% 5y', 'emi-calculator', '', new RegExp(inr(emi(500000, 9, 5))));
  await check('EMI 50L 8.5% 20y', 'emi-calculator', "set('#em-p','5000000');set('#em-r','8.5');set('#em-y','20')", new RegExp(inr(emi(5e6, 8.5, 20))));
  await check('GST 1000@18% excl', 'gst-calculator', "set('#a','1000');set('#r','18')", /180/);
  await check('SIP 5000 12% 10y', 'sip-calculator', '', /11,61,6\d\d/);
  await check('Compound 1L 8% 10y yearly', 'compound-interest', "set('#n','1')", /2,15,892/);
  await check('BMI 170/65', 'bmi-calculator', '', /22\.5/);
  await check('Age 2000-12-06 on 2026-12-05', 'age-calculator', "set('#d','2000-12-06')", /25\D+11\D+29/);
  await check('Date diff 338 days', 'date-difference', "set('#dd-a','2026-01-01');set('#dd-b','2026-12-05');el.querySelector('#dd-go').click()", /338/);
  await check('Roman 1994', 'roman-numerals', "set('#n','1994')", /MCMXCIV/);
  await check('Base 255', 'base-converter', "set('#v','255')", /ff/i);
  await check('SHA-256 abc', 'hash-generator', "set('textarea','abc')", /ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad/);
  await check('SHA-1 abc', 'hash-generator', "set('textarea','abc')", /a9993e364706816aba3e25717850c26c9cd0d89d/);
  await check('Base64 unicode', 'base64', "set('textarea','Héllo ✓')", /SMOpbGxvIOKckw==/);
  // tax (India FY2026-27 new regime, salaried, standard deduction 75k, rebate to 12L taxable, cess 4%)
  const r = await ev(`[1275000,1575000,2475000].map(g=>Math.round(__mkTax.taxNew(g,true).total)).join()`);
  if (r === '0,109200,312000') pass++; else { fail++; console.log('FAIL tax new', r); }
  const z = await ev(`new Date(__mkTz.zonedToUtc(2026,12,5,10,0,'Asia/Kolkata')).toISOString()`);
  if (z === '2026-12-05T04:30:00.000Z') pass++; else { fail++; console.log('FAIL tz', z); }
  const pw = await ev(`[__mkPw('password'),__mkPw('P@ssw0rd!'),__mkPw('aaaaaaaa'),__mkPw('correct horse battery staple'),__mkPw('Zq7#mL9$vP2x@Kd8')].map(Math.round).join()`);
  const [p1, p2, p3, p4, p5] = pw.split(',').map(Number);
  if (p1 <= 15 && p2 <= 25 && p3 <= 15 && p4 >= 40 && p4 < 80 && p5 >= 80) pass++; else { fail++; console.log('FAIL password strength', pw); }
  console.log(`accuracy: ${pass} passed, ${fail} failed`);
  if (fail) process.exitCode = 1;
};
