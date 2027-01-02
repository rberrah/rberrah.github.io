import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document={querySelectorAll:()=>[],documentElement:{lang:'en'}};
const {predictionLabel,predictionFeedback,creatinineClearanceTransfer,filtrationUncertaintyWitness}=await import('../portal/biomarkers/src/creatinine-biology-ui.mjs');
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
 assert.ok(panel().includes('data-cr-precision-choice'));assert.ok(!panel().includes('data-cr-precision-figure'));
 const precision=value=>root.emit('change',{value,hasAttribute:k=>k==='data-cr-precision-choice'});
 precision('a');assert.ok(panel().includes('data-cr-precision-figure'));assert.ok(panel().includes(locale==='fr'?'A : 5,0–5,8 L/h ; B : 5,6–6,4 L/h.':'A: 5.0–5.8 L/h; B: 5.6–6.4 L/h.'));assert.equal(state().clearancePrecisionFirst,'a');
 precision('both');await reload();assert.equal(state().clearancePrecisionFirst,'a');assert.equal(state().clearancePrecision,'both');assert.ok(panel().includes(locale==='fr'?'Exact : 5,7':'Correct: 5.7'));
 const narrow=value=>root.emit('change',{value,hasAttribute:k=>k==='data-cr-narrow-choice'});
 assert.ok(!panel().includes('data-cr-narrow-figure'));narrow('a');assert.ok(panel().includes(locale==='fr'?'au-delà de 5,6':'above 5.6'));narrow('b');assert.ok(panel().includes(locale==='fr'?'en dessous de 5,8':'below 5.8'));narrow('neither');assert.ok(panel().includes('data-cr-narrow-figure'));await reload();assert.equal(state().clearanceNarrowFirst,'a');assert.equal(state().clearanceNarrow,'neither');

 pick('later');assert.equal(state().clearancePrecision,'');assert.equal(state().clearancePrecisionFirst,'');assert.equal(state().clearanceNarrow,'');assert.equal(state().clearanceNarrowFirst,'');assert.ok(!panel().includes('data-cr-precision-choice'));pick('independent');assert.ok(!panel().includes('data-cr-precision-figure'));
 precision('b');precision('both');narrow('neither');
 root.emit('click',{closest:()=>({dataset:{},hasAttribute:k=>k==='data-cr-clearance-reset'})});
 assert.equal(state().clearanceChoice,'');assert.equal(state().clearanceFirst,'');assert.equal(state().clearancePrecision,'');assert.equal(state().clearancePrecisionFirst,'');assert.equal(state().clearanceNarrow,'');assert.equal(state().clearanceNarrowFirst,'');assert.ok(!panel().includes('data-cr-clearance-figure'));
 const kinetic=()=>root.querySelector('[data-cr-kinetic-output]').innerHTML;
 const kpick=value=>root.emit('change',{value,hasAttribute:k=>k==='data-cr-kinetic-choice'});
 assert.ok(!kinetic().includes('<figure>'));kpick('instant');assert.ok(kinetic().includes(locale==='fr'?'La clairance change immédiatement':'Clearance changes immediately'));assert.ok(kinetic().includes('<figure>'));
 kpick('unchanged');assert.ok(kinetic().includes(locale==='fr'?'Le délai ne signifie pas':'Delay does not mean'));
 await reload();assert.equal(state().kineticFirst,'instant');assert.equal(state().kineticChoice,'unchanged');
 kpick('gradual');assert.equal(state().kineticFirst,'instant');assert.ok(kinetic().includes(locale==='fr'?'Correct : le bilan de masse':'Correct: mass balance'));assert.ok(kinetic().includes('72 h'));
 root.emit('click',{closest:()=>({dataset:{},hasAttribute:k=>k==='data-cr-kinetic-reset'})});
 assert.equal(state().kineticFirst,'');assert.equal(state().kineticChoice,'');assert.ok(!kinetic().includes('<figure>'));
 const rcv=()=>root.querySelector('[data-cr-variability-output]').innerHTML;
 const rpick=value=>root.emit('change',{value,hasAttribute:k=>k==='data-cr-variability-choice'});
 assert.ok(!rcv().includes('<figure>'));rpick('all');assert.ok(rcv().includes(locale==='fr'?'variabilité biologique':'biological or analytical variation'));
 rpick('none');assert.ok(rcv().includes(locale==='fr'?'pas un diagnostic':'not a diagnosis'));rpick('last');assert.ok(rcv().includes(locale==='fr'?'Correct : +20 %':'Correct: +20%'));assert.ok(rcv().includes('96 µmol/L'));
 await reload();assert.equal(state().variabilityFirst,'all');assert.equal(state().variabilityChoice,'last');
 root.emit('click',{closest:()=>({dataset:{},hasAttribute:k=>k==='data-cr-variability-reset'})});assert.equal(state().variabilityFirst,'');assert.equal(state().variabilityChoice,'');assert.ok(!rcv().includes('<figure>'));
 const production=()=>root.querySelector('[data-cr-production-output]').innerHTML;
 const ppick=value=>root.emit('change',{value,hasAttribute:k=>k==='data-cr-production-choice'});
 assert.ok(!production().includes('<figure '));ppick('yes');assert.ok(production().includes(locale==='fr'?'rapport production/clairance':'generation/clearance ratio'));assert.ok(production().includes('<figure '));
 ppick('no');assert.ok(production().includes(locale==='fr'?'diminution proportionnelle':'proportional reductions'));assert.ok(production().includes('A = B'));assert.ok(production().includes('stroke-dasharray="5 3"'));
 assert.ok(production().includes('data-cr-production-table'));assert.ok(production().includes('white-space:nowrap'));assert.ok(production().indexOf('<svg')<production().indexOf('<table'));
 const rows=[...production().matchAll(/<tr><th scope="row"[^>]*>(\d+)<\/th><td[^>]*>([^<]+)<\/td><td[^>]*>([^<]+)<\/td><td[^>]*>([^<]+)<\/td><\/tr>/g)].map(m=>m.slice(1).map(x=>Number(x.replace(',','.'))));
 assert.equal(rows.length,4);for(const [t,a,b,c] of rows){assert.equal(a,b);assert.ok(Math.abs(a-576/6.6)<=.051);assert.ok(Math.abs(c-(576/3.3+(576/6.6-576/3.3)*Math.exp(-3.3*t/42)))<=.051);}
 await reload();assert.equal(state().productionFirst,'yes');assert.equal(state().productionChoice,'no');assert.ok(production().includes('<figure '));
 root.emit('click',{closest:()=>({dataset:{},hasAttribute:k=>k==='data-cr-production-reset'})});assert.equal(state().productionFirst,'');assert.equal(state().productionChoice,'');assert.ok(!production().includes('<figure '));



});

for(const locale of ['fr','en'])test('filtration versus secretion counterexample '+locale,()=>{
 const x=creatinineClearanceTransfer('independent',locale);assert.ok(x.correct);assert.ok(x.synthetic);
 const [a,b]=x.scenarios;assert.ok(Math.abs(a.filtration-5.4)<1e-12);assert.equal(a.secretion,.6);assert.equal(b.filtration,6);assert.equal(b.secretion,0);
 assert.ok(Math.abs(a.clearance-b.clearance)<1e-12);assert.ok(Math.abs(a.c24-b.c24)<1e-12);assert.ok(Math.abs(a.c72-b.c72)<1e-12);assert.ok(x.maxTrajectoryDifference<1e-12);assert.equal(x.trajectory.length,145);assert.equal(x.trajectory[0].t,0);assert.equal(x.trajectory.at(-1).t,72);for(const q of x.trajectory){assert.ok(Math.abs(q.a-q.b)<1e-12);assert.ok(q.a>=80&&q.a<=100);}
 assert.ok(!creatinineClearanceTransfer('repeat',locale).correct);assert.ok(!creatinineClearanceTransfer('later',locale).correct);
 assert.notEqual(creatinineClearanceTransfer('repeat',locale).feedback,creatinineClearanceTransfer('later',locale).feedback);
});

test('bounded uncertainty can overlap or invalidate both scenarios',()=>{
 const w=filtrationUncertaintyWitness();assert.equal(w.observed,5.7);assert.equal(w.bound,.4);
 assert.deepEqual(w.wide,[{center:5.4,lo:5,hi:5.8,compatible:true},{center:6,lo:5.6,hi:6.4,compatible:true}]);
 assert.deepEqual(w.narrow,[{center:5.4,lo:5.2,hi:5.6,compatible:false},{center:6,lo:5.8,hi:6.2,compatible:false}]);
});
