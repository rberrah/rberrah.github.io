import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document={querySelectorAll:()=>[],documentElement:{lang:'en'}};
const {predictionLabel,predictionFeedback,creatinineClearanceTransfer}=await import('../portal/biomarkers/src/creatinine-biology-ui.mjs');
const {creatinine}=await import('../portal/biomarkers/src/creatinine-biology.mjs');
for(const locale of ['fr','en'])test('creatinine calculated correction '+locale,()=>{
 for(const [p,expected] of [[{loss:20},'lower'],[{},'same'],[{bias:10},'higher']]){
  const m=creatinine(p),values=['lower','same','higher'].map(v=>predictionFeedback(v,m.point.biological,m.point.measured,locale));
  assert.equal(new Set(values.map(v=>v.message)).size,3);
  for(const [i,direction] of ['lower','same','higher'].entries()){assert.equal(values[i].correct,direction===expected);assert.equal(values[i].delta,m.point.measured-m.point.biological);assert.equal(values[i].expected,expected);}
  assert.notEqual(predictionLabel('lower',locale),predictionLabel('higher',locale));
 }
 assert.equal(predictionFeedback('same',100,100.049,locale).correct,true);
 assert.equal(predictionFeedback('higher',100,100.051,locale).correct,true);
});
for(const locale of ['fr','en'])test('creatinine free exploration and persisted challenge '+locale,async()=>{
 const mem=new Map();globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 globalThis.MutationObserver=class{observe(){}};
 let root,results;const nodes=new Map();
 function makeRoot(){const listeners={};results={innerHTML:'',focus(){}};return {innerHTML:'',addEventListener:(k,fn)=>listeners[k]=fn,querySelector:s=>{if(s==='[data-cr-results]')return results;if(!nodes.has(s))nodes.set(s,{focus(){},textContent:''});return nodes.get(s)},querySelectorAll:()=>[],emit:(k,target)=>listeners[k]({target})};}
 globalThis.document={documentElement:{lang:locale},querySelectorAll:s=>s==='[data-creatinine-lab]'?[root]:[]};
 let n=0;async function reload(){root=makeRoot();await import('../portal/biomarkers/src/creatinine-biology-ui.mjs?lab='+locale+'&reload='+n++);}
 const click=dataset=>root.emit('click',{closest:()=>({dataset,hasAttribute:()=>false})});
 const predict=value=>root.emit('change',{value,hasAttribute:k=>k==='data-cr-prediction'});
 const state=()=>JSON.parse(mem.get('bm-progress-v1:creatinine-biology-v1')).controls;
 await reload();assert.ok(results.innerHTML.includes('bm-biology-charts'));assert.ok(!results.innerHTML.includes('data-cr-prediction'));
 click({crPreset:'interference'});assert.ok(results.innerHTML.includes('bm-biology-charts'));
 click({crMode:'predict'});assert.equal(state().mode,'predict');assert.ok(!results.innerHTML.includes('bm-biology-charts'));assert.ok(results.innerHTML.includes('data-cr-prediction'));
 predict('higher');assert.equal(state().first,'higher');assert.ok(!results.innerHTML.includes('bm-biology-charts'));
 await reload();assert.equal(state().first,'higher');assert.ok(!results.innerHTML.includes('bm-biology-charts'));
 predict('same');assert.equal(state().first,'higher');assert.ok(!results.innerHTML.includes('bm-biology-charts'));
 predict('lower');assert.equal(state().first,'higher');assert.equal(state().prediction,'lower');assert.ok(results.innerHTML.includes('bm-biology-charts'));
 await reload();assert.ok(results.innerHTML.includes('bm-biology-charts'));assert.ok(results.innerHTML.includes(predictionLabel('higher',locale)));
 click({crMode:'explore'});assert.equal(state().first,'');assert.ok(results.innerHTML.includes('bm-biology-charts'));
 click({crMode:'predict'});assert.ok(!results.innerHTML.includes('bm-biology-charts'));assert.equal(state().prediction,'');
 click({crPreset:'reference'});predict('same');assert.ok(results.innerHTML.includes('bm-biology-charts'));
 root.emit('input',{dataset:{crField:'bias'},value:'10'});assert.equal(state().first,'');assert.ok(!results.innerHTML.includes('bm-biology-charts'));predict('higher');assert.ok(results.innerHTML.includes('bm-biology-charts'));
 const pick=value=>root.emit('change',{value,hasAttribute:k=>k==='data-cr-clearance-choice'});
 const panel=()=>root.querySelector('[data-cr-clearance-output]').innerHTML;
 assert.ok(!panel().includes('data-cr-clearance-figure'));pick('repeat');assert.ok(panel().includes('data-cr-clearance-figure'));assert.equal(state().clearanceFirst,'repeat');
 pick('later');await reload();assert.equal(state().clearanceChoice,'later');pick('independent');assert.equal(state().clearanceFirst,'repeat');assert.equal(state().clearanceChoice,'independent');
 assert.ok(panel().includes(locale==='fr'?'Correct : une mesure indépendante':'Correct: an ideal independent'));
 root.emit('click',{closest:()=>({dataset:{},hasAttribute:k=>k==='data-cr-clearance-reset'})});
 assert.equal(state().clearanceChoice,'');assert.equal(state().clearanceFirst,'');assert.ok(!panel().includes('data-cr-clearance-figure'));

});

for(const locale of ['fr','en'])test('filtration versus secretion counterexample '+locale,()=>{
 const x=creatinineClearanceTransfer('independent',locale);assert.ok(x.correct);assert.ok(x.synthetic);
 const [a,b]=x.scenarios;assert.ok(Math.abs(a.filtration-5.4)<1e-12);assert.equal(a.secretion,.6);assert.equal(b.filtration,6);assert.equal(b.secretion,0);
 assert.ok(Math.abs(a.clearance-b.clearance)<1e-12);assert.ok(Math.abs(a.c24-b.c24)<1e-12);assert.ok(Math.abs(a.c72-b.c72)<1e-12);assert.ok(x.maxTrajectoryDifference<1e-12);assert.equal(x.trajectory.length,145);assert.equal(x.trajectory[0].t,0);assert.equal(x.trajectory.at(-1).t,72);for(const q of x.trajectory){assert.ok(Math.abs(q.a-q.b)<1e-12);assert.ok(q.a>=80&&q.a<=100);}
 assert.ok(!creatinineClearanceTransfer('repeat',locale).correct);assert.ok(!creatinineClearanceTransfer('later',locale).correct);
 assert.notEqual(creatinineClearanceTransfer('repeat',locale).feedback,creatinineClearanceTransfer('later',locale).feedback);
});
