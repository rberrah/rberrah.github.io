import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitFollowupAccepted,fitDecisionEvidence} from './fit-validation-ui.mjs';
for(const lang of [0,1]) test('explicit FIT decision '+lang,()=>{const l=(...a)=>a[lang];assert.equal(fitFollowupAccepted('pending'),false);assert.equal(fitFollowupAccepted('close'),false);assert.equal(fitFollowupAccepted('review'),true);assert.match(fitDecisionEvidence('pending',l),/brouillon|draft/);assert.match(fitDecisionEvidence('close',l),/0[,.]132/);});
