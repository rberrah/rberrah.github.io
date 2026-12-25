import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitDecisionEvidence,fitFollowupAccepted} from '../portal/biomarkers/src/fit-validation-ui.mjs';
for (const locale of ['fr','en']) {
 test('FIT premature closure recovery '+locale,()=>{
 const l=(fr,en)=>locale==='fr'?fr:en;
 const rejected=fitDecisionEvidence('close',l);
 assert.match(rejected,locale==='fr'?/1 512 négatifs sans cancer enregistré/:/1,512 negatives without recorded cancer/);
 assert.match(rejected,locale==='fr'?/vérification indépendante/:/independent verification/);
 assert.match(rejected,locale==='fr'?/71,2 %/:/71.2%/);
 assert.equal(fitFollowupAccepted('close'),false);
 assert.equal(fitFollowupAccepted('review'),true);
 assert.doesNotMatch(fitDecisionEvidence('review',l),/1 512 négatifs sans cancer enregistré|1,512 negatives without recorded cancer/);
 });
}
