import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../portal/biomarkers/src/fit-validation-ui.mjs',import.meta.url),'utf8');
const start=source.indexOf('function fitFollowupAccepted(');
const end=source.indexOf('function mountFit(',start);
assert.ok(start>=0 && end>start);
const {render,accepted}=vm.runInNewContext(source.slice(start,end).replace(/export /g,'')+';({render:fitDecisionEvidence,accepted:fitFollowupAccepted})');
for(const lang of ['fr','en']){
 const l=(fr,en)=>lang==='fr'?fr:en;
 test('FIT closure and recovery '+lang,()=>{
  const rejected=render('close',l), recovered=render('review',l);
  assert.match(rejected,lang==='fr'?/Clôture refusée.*brouillon.*Corrigez/:/Closure rejected.*draft.*Revise/);
  assert.match(rejected,lang==='fr'?/2\/1 514.*0,132 %/:/2\/1,514.*0\.132%/);
  for(const html of [rejected,recovered]){
   assert.match(html,lang==='fr'?/1 078.*71,2 %/:/1,078.*71\.2%/);
   assert.match(html,lang==='fr'?/prévalence/:/prevalence/);
   assert.match(html,lang==='fr'?/ne constitue pas une estimation garantie du risque individuel/:/not a guaranteed estimate of individual risk/);
  }
  assert.match(recovered,lang==='fr'?/ne démontre pas un bénéfice clinique/:/does not demonstrate clinical benefit/);
  assert.doesNotMatch(recovered,lang==='fr'?/Clôture refusée/:/Closure rejected/);
 });
}

// Both the on-screen dossier and the exported assessment must reject premature closure.
test('FIT draft gate is shared by display and export',()=>{
 const gates=source.match(/if\(!fitPredictionAccepted\(s\.verificationPrediction\)\|\|!fitFollowupAccepted\(s\.followup\)\|\|!review&&\(!ready\(\)\|\|s\.locked!=='yes'\)\)(?:dossier|report)\.status='draft'/g);
 assert.equal(gates?.length,2);
 assert.ok(gates.some(g=>g.includes('dossier.status')));
 assert.ok(gates.some(g=>g.includes('report.status')));
});

test('FIT explicit choice and recovery',()=>{
 for(const choice of ['pending','close','unknown']) assert.equal(accepted(choice),false);
 assert.equal(accepted('review'),true);
 for(const lang of ['fr','en']) assert.match(render('pending',(fr,en)=>lang==='fr'?fr:en),lang==='fr'?/brouillon/:/draft/);
});
