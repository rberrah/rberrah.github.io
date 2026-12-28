import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultCase,transition,advance,normalizeCase,resetCase,validStage,recoveryQuantRows,recoveryQuantWitness,mechanismConcentration} from '../portal/pgx/case-game.mjs';
function stage4(){
 let s=defaultCase('mechanistic');
 const choose=p=>s=transition('mechanistic',s,p),next=()=>s=advance('mechanistic',s);
 choose({buildA:'1',buildB:'2'});next();choose({assignment:'resolved'});next();choose({prediction:'higher'});next();next();choose({recoveryPrediction:'lower'});
 assert.equal(s.step,4);return s;
}
test('all supported turnover configurations yield ordered and finite C24 predictions',()=>{
 let n=0;
 for(const score of [1,2])for(const fm of [.5,.65,.8,.9])for(const half of [18,36,72])for(const residual of [.25,.5,.75])for(const functional of ['abundance','transcription','catalysis']){
  const q={fm,half,residual,functional,mode:'none'},rows=recoveryQuantRows(score,q),[b,f,i]=rows;
  assert.ok(b.predicted<i.predicted&&i.predicted<f.predicted);
  assert.equal(i.predicted,mechanismConcentration(score,168,24,{...q,mode:'turnover'}));
  assert.equal(i.error,0);assert.ok(b.error<0&&f.error>0);
  assert.ok(rows.every(r=>Number.isFinite(r.predicted)&&r.predicted>0));n++;
 }
 assert.equal(n,216);
 assert.throws(()=>recoveryQuantWitness(2,{},'unknown'),RangeError);
});
test('wrong C24 decisions block, corrected one resumes and upstream changes invalidate',()=>{
 let s=stage4();
 for(const wrong of ['baseline','frozen']){s=transition('mechanistic',s,{recoveryQuant:wrong});assert.equal(advance('mechanistic',s).step,4)}
 s=normalizeCase('mechanistic',JSON.parse(JSON.stringify(s)));assert.equal(s.recoveryQuantFirst,'baseline');
 s=transition('mechanistic',s,{recoveryQuant:'integral'});assert.equal(validStage('mechanistic',4,s),true);s=advance('mechanistic',s);assert.equal(s.step,5);
 assert.equal(s.revealed,true);assert.equal(s.recoveryQuantFirst,'baseline');
 const legacy={...s};delete legacy.recoveryQuant;delete legacy.recoveryQuantFirst;
 const restored=normalizeCase('mechanistic',legacy);assert.equal(restored.step,4);assert.equal(restored.revealed,true);assert.equal(restored.posthoc,true);
 for(const p of [{buildA:'2'},{buildB:'1'},{half:72},{fm:.5}]){
  const revised=transition('mechanistic',s,p);assert.equal(revised.recoveryQuant,'pending');assert.equal(revised.recoveryQuantFirst,'pending');assert.equal(revised.complete,false);
 }
 assert.equal(resetCase('mechanistic',s).recoveryQuantFirst,'pending');
});
test('both locale renderers withhold plot until choice and show three measured-scale predictions',async()=>{
 let saved={mechanistic:stage4()};
 globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(_,v)=>{saved=JSON.parse(v)}};
 const {mountConnectedCases}=await import('../portal/pgx/case-game.mjs?recovery-visual');
 const host={innerHTML:'',querySelectorAll(sel){
  if(sel==='[data-case-key]')return [...this.innerHTML.matchAll(/<select id="([^"]+)" data-case-key="([^"]+)"/g)].map(m=>{const el={id:m[1],dataset:{caseKey:m[2]},value:'',focus(){}};this[m[2]]=el;return el});
  return [];
 },querySelector(sel){return this[sel]??(this[sel]={focus(){}})}};
 try{
  mountConnectedCases(host,'fr','case-mechanistic');assert.doesNotMatch(host.innerHTML,/data-recovery-figure/);
  host.recoveryQuant.value='baseline';host.recoveryQuant.onchange();
  assert.match(host.innerHTML,/retour immédiat au niveau basal ignore/);assert.match(host.innerHTML,/Trois prédictions/);
  assert.equal((host.innerHTML.match(/data-recovery-row=/g)||[]).length,3);
  assert.equal((host.innerHTML.match(/data-recovery-bar/g)||[]).length,3);
  mountConnectedCases(host,'en','case-mechanistic');assert.match(host.innerHTML,/Immediate return to baseline ignores/);assert.match(host.innerHTML,/Three predictions/);
  host.recoveryQuant.value='integral';host.recoveryQuant.onchange();assert.match(host.innerHTML,/Correct: integrate clearance/);
  assert.equal(saved.mechanistic.recoveryQuantFirst,'baseline');
 }finally{delete globalThis.localStorage}
});
