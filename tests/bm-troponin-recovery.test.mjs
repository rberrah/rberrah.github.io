import assert from 'node:assert/strict';
import {test} from 'node:test';
const {mechanismEvidence}=await import('../portal/biomarkers/src/reference-journey.mjs');
globalThis.document={querySelectorAll:()=>[],documentElement:{lang:'en'}};
const {assayRecoveryDecision}=await import('../portal/biomarkers/src/troponin-ui.mjs');
for(const lang of ['fr','en'])test(lang+' all real fictional recovery scenarios and choice-specific feedback',()=>{
 for(const scenario of ['early','late','stable'])for(const recovery of [50,70,90]){
  const x=mechanismEvidence('tro',scenario,{recovery});
  assert.equal(x.reference.biological,x.alternative.biological);
  assert.ok(x.alternative.measured<x.reference.measured);
  const responses=['higher','same','lower','pending'].map(p=>assayRecoveryDecision(p,x.reference.measured,x.alternative.measured,lang));
  for(const [i,d] of responses.entries()){
   assert.equal(d.delta,x.alternative.measured-x.reference.measured);
   assert.equal(d.expected,'lower');assert.equal(d.ok,i===2);
   assert.ok(d.feedback.includes('ng/L.'));
  }
  assert.equal(new Set(responses.map(d=>d.feedback)).size,4);
  assert.match(responses[0].feedback,lang==='fr'?/écart positif/:/positive difference/);
  assert.match(responses[1].feedback,lang==='fr'?/écart nul/:/zero difference/);
 }
 assert.equal(assayRecoveryDecision('same',0,0,lang).ok,true);
 assert.equal(assayRecoveryDecision('higher',3,5,lang).ok,true);
 assert.equal(assayRecoveryDecision('lower',3,5,lang).ok,false);
});
async function journey(lang){
const mem=new Map();
globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
globalThis.MutationObserver=class{constructor(f){this.f=f}observe(){}};
const nodes=new Map();
const stub=()=>({focus(){},scrollIntoView(){},closest(){return null},getBoundingClientRect(){return{top:0,bottom:0}},style:{},textContent:'',disabled:false});
function makeRoot(){
 const listeners={};return {innerHTML:'',addEventListener:(k,fn)=>listeners[k]=fn,querySelector:s=>{if(!nodes.has(s))nodes.set(s,stub());return nodes.get(s)},emit:(k,target)=>listeners[k]({target,preventDefault(){}})};
}
let root=makeRoot(),download;
globalThis.document={documentElement:{lang},querySelector:()=>null,querySelectorAll:s=>s==='[data-tro-game]'?[root]:[],createElement:()=>({click(){}})};
const oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;
URL.createObjectURL=b=>{download=b;return 'blob:fixture'};URL.revokeObjectURL=()=>{};
const entry='../portal/biomarkers/src/troponin-ui.mjs';
let loads=0;async function reload(){root=makeRoot();await import(entry+'?fixture='+lang+'&load='+loads++);}
const attr=(k,value='')=>({value,dataset:{},hasAttribute:x=>x===k,matches:x=>x==='['+k+']'});
const click=k=>root.emit('click',attr('data-tro-'+k));
const change=(key,value)=>root.emit('change',attr('data-tro-'+key,value));
const pilot=(key,value)=>root.emit('change',{value,dataset:{troPilot:key},hasAttribute:()=>false});
const answer=value=>change('answer',String(value));
const calc=value=>root.emit('submit',{matches:x=>x==='[data-tro-calc]',elements:{value:{value}}});
const state=()=>JSON.parse(mem.get('bm-progress-v1:troponin-game-v2'));
const step=()=>state().controls.step;
await reload();pilot('hypothesis','uncertain');pilot('choice','serial');pilot('prediction','different');click('run');answer(0);click('next');assert.equal(step(),'1');
change('scenario','late');change('exp-select','50');pilot('assayPrediction','higher');click('exp-record');answer(1);click('next');assert.equal(step(),'1');assert.ok(root.innerHTML.includes(lang==='fr'?'Corrigez la direction':'Correct the predicted direction'));
await reload();assert.equal(step(),'1');assert.equal(state().controls.firstAssayPrediction,'higher');assert.ok(root.innerHTML.includes('data-tro-exp-revise'));click('next');assert.equal(step(),'1');
click('exp-revise');pilot('assayPrediction','same');click('exp-record');click('next');assert.equal(step(),'1');assert.equal(state().controls.firstAssayPrediction,'higher');
click('exp-revise');pilot('assayPrediction','lower');click('exp-record');assert.equal(state().controls.firstAssayPrediction,'higher');assert.equal(state().controls.recordedAssayPrediction,'lower');click('next');assert.equal(step(),'2');
answer(1);calc(lang==='fr'?'17,09':'17.09');click('next');assert.equal(step(),'3');answer(0);calc(lang==='fr'?'-2,12':'-2.12');click('next');assert.equal(step(),'4');answer(1);change('plan','conditional');click('next');assert.equal(step(),'5');click('export');
let report=JSON.parse(await download.text());assert.equal(report.guidedInvestigation.firstAssayPrediction,'higher');assert.equal(report.guidedInvestigation.assayPrediction,'lower');assert.equal(report.syntheticExperiment.recovery,50);
await reload();click('export');assert.deepEqual(JSON.parse(await download.text()).guidedInvestigation,report.guidedInvestigation);
document.documentElement.lang=lang==='fr'?'en':'fr';await reload();click('export');assert.deepEqual(JSON.parse(await download.text()).guidedInvestigation,report.guidedInvestigation);
let s=state();s.controls.recordedAssayPrediction='higher';delete s.controls.firstAssayPrediction;mem.set('bm-progress-v1:troponin-game-v2',JSON.stringify(s));await reload();assert.equal(step(),'1');assert.ok(root.innerHTML.includes('data-tro-exp-revise'));assert.ok(!root.innerHTML.includes('data-tro-export'));click('next');assert.equal(step(),'1');
URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke;
}
for(const lang of ['fr','en'])test(lang+' mounted-handler recovery, report and legacy state (DOM double)',()=>journey(lang));
