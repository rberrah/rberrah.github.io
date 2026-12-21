import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitFollowupAccepted,fitDecisionEvidence} from '../portal/biomarkers/src/fit-validation-ui.mjs';
for(const lang of [0,1]) test('explicit FIT decision '+lang,()=>{const l=(...a)=>a[lang];assert.equal(fitFollowupAccepted('pending'),false);assert.equal(fitFollowupAccepted('close'),false);assert.equal(fitFollowupAccepted('review'),true);assert.match(fitDecisionEvidence('pending',l),/brouillon|draft/);assert.match(fitDecisionEvidence('close',l),/0[,.]132/);});

for(const lang of [0,1]) test('invalid FIT choices remain drafts '+lang,()=>{
 const l=(...a)=>a[lang];
 for(const choice of ['unknown','','__proto__']){
  assert.equal(fitFollowupAccepted(choice),false);
  const feedback=fitDecisionEvidence(choice,l);
  assert.match(feedback,lang===0?/Choix invalide.*brouillon/:/Invalid choice.*draft/);
  assert.doesNotMatch(feedback,/Plan révisable|Revisable plan/);
 }
 assert.match(fitDecisionEvidence('close',l),/71[,.]2/);
});
