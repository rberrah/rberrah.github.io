import test from 'node:test';
import assert from 'node:assert/strict';
import {fitDecisionEvidence,fitFollowupAccepted} from '../src/fit-validation-ui.mjs';
for (const [locale, evidence, correction] of [['fr','1 078','même fenêtre de suivi'],['en','1,078','follow-up window']]) {
 test('FIT comparable verification recovery '+locale,()=>{
 const l=(fr,en)=>locale==='fr'?fr:en;
 assert.equal(fitFollowupAccepted('close'),false);
 assert.equal(fitFollowupAccepted('review'),true);
 assert.ok(fitDecisionEvidence('close',l).includes(evidence));
 assert.ok(fitDecisionEvidence('close',l).includes(correction));
 assert.ok(!fitDecisionEvidence('review',l).includes(correction));
 });
}
