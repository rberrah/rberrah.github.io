import test from 'node:test';
import assert from 'node:assert/strict';
import {fitPredictionAccepted,fitPredictionFeedback,fitDecisionEvidence,fitFollowupAccepted,fitVerificationFigure} from '../portal/biomarkers/src/fit-validation-ui.mjs';
for(const [locale,l] of [['FR',(fr,en)=>fr],['EN',(fr,en)=>en]]) test('FIT prediction and verification '+locale,()=>{
 assert.equal(fitPredictionAccepted('higher'),true);
 for(const choice of ['pending','same','lower','invalid']) assert.equal(fitPredictionAccepted(choice),false);
 assert.equal(fitPredictionFeedback('pending',l),'');
 for(const choice of ['same','lower']) assert.ok(fitPredictionFeedback(choice,l).includes(l('À corriger','Revise')));
 assert.ok(fitPredictionFeedback('higher',l).includes('Correct'));
 assert.equal(fitFollowupAccepted('close'),false);
 assert.equal(fitFollowupAccepted('review'),true);
 assert.ok(!fitDecisionEvidence('pending',l).includes('data-fit-verification-figure'));
 for(const choice of ['close','review']){
 const html=fitDecisionEvidence(choice,l);
 assert.ok(!fitDecisionEvidence(choice,l,false).includes('data-fit-verification-figure'));
 assert.ok(html.includes(l('436/1 514 (28,8 %)','436/1,514 (28.8%)')));
 assert.ok(html.includes(l('0,132 %','0.132 %')));
 assert.ok(html.includes(l('0,330 %','0.330 %')));
 assert.ok(html.includes(l('+0,198','+0.198')));
 assert.ok(html.includes('10.1155/2024/4849620'));
 assert.ok(html.includes(l('sans prédiction clinique','not a clinical prediction')));
 }
 const widths=[...fitVerificationFigure(l).matchAll(/<rect[^>]*width="([\d.]+)"/g)].map(m=>Number(m[1]));
 assert.equal(widths.length,2);
 assert.ok(Math.abs(widths[0]-100*2/1514/0.4*210)<1e-9);
 assert.ok(Math.abs(widths[1]/widths[0]-2.5)<1e-9);
});
