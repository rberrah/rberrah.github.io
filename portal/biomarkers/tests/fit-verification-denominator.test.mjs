import test from 'node:test';
import assert from 'node:assert/strict';
import {fitDecisionEvidence,fitFollowupAccepted} from '../src/fit-validation-ui.mjs';
for(const [locale,l,pattern] of [['FR',(fr,en)=>fr,/436\/1 514 \(28,8 %\)/],['EN',(fr,en)=>en,/436\/1,514 \(28.8%\)/]]) test(`FIT ${locale}: closure and verification denominator`,()=>{assert.equal(fitFollowupAccepted('close'),false);assert.equal(fitFollowupAccepted('review'),true);assert.match(fitDecisionEvidence('close',l),pattern);assert.match(fitDecisionEvidence('review',l),pattern);assert.doesNotMatch(fitDecisionEvidence('pending',l),pattern);});

for(const [locale,l,observed,hypothetical,limit] of [['FR',(fr,en)=>fr,'0,132 %','0,330 %','pas une observation'],['EN',(fr,en)=>en,'0.132%','0.330%','not an observation']]) test(`FIT ${locale}: hypothetical verification sensitivity`,()=>{assert.equal((100*2/1514).toFixed(3),'0.132');assert.equal((100*5/1514).toFixed(3),'0.330');assert.equal(5/2,2.5);for(const choice of ['close','review']){const html=fitDecisionEvidence(choice,l);assert.ok(html.includes(observed));assert.ok(html.includes(hypothetical));assert.ok(html.includes(limit));}assert.ok(!fitDecisionEvidence('pending',l).includes(hypothetical));});

for(const [locale,l] of [['FR',(fr,en)=>fr],['EN',(fr,en)=>en]]) test(`FIT ${locale}: quantitative figure scale and provenance`,()=>{
 for(const choice of ['close','review']){
  const html=fitDecisionEvidence(choice,l);
  const widths=[...html.matchAll(/<rect[^>]*width="([\d.]+)"/g)].map(m=>Number(m[1]));
  assert.equal(widths.length,2);
  assert.ok(Math.abs(widths[0]-100*2/1514/0.4*210)<1e-9);
  assert.ok(Math.abs(widths[1]/widths[0]-2.5)<1e-9);
  assert.ok(html.includes('10.1155/2024/4849620'));
  assert.ok(html.includes(l('sans prédiction clinique','not a clinical prediction')));
 }
 assert.ok(!fitDecisionEvidence('pending',l).includes('data-fit-verification-figure'));
});
