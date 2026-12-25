import test from 'node:test';
import assert from 'node:assert/strict';
import {fitDecisionEvidence,fitFollowupAccepted} from '../src/fit-validation-ui.mjs';
for(const [locale,l,pattern] of [['FR',(fr,en)=>fr,/436\/1 514 \(28,8 %\)/],['EN',(fr,en)=>en,/436\/1,514 \(28.8%\)/]]) test(`FIT ${locale}: closure and verification denominator`,()=>{assert.equal(fitFollowupAccepted('close'),false);assert.equal(fitFollowupAccepted('review'),true);assert.match(fitDecisionEvidence('close',l),pattern);assert.match(fitDecisionEvidence('review',l),pattern);assert.doesNotMatch(fitDecisionEvidence('pending',l),pattern);});
