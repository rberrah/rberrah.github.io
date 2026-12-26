import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assayRecoveryDecision} from '../src/troponin-ui.mjs';
for(const locale of ['fr','en']) test(locale+' assay correction',()=>{assert.equal(assayRecoveryDecision('higher',100,70,locale).ok,false);assert.equal(assayRecoveryDecision('lower',100,70,locale).ok,true);assert.equal(assayRecoveryDecision('lower',100,70,locale).delta,-30);});
