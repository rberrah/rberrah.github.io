import test from 'node:test';
import assert from 'node:assert/strict';
import {creatinineKinetics} from '../portal/biomarkers/src/creatinine-discordance.mjs';
for(const locale of ['fr','en']) test('transient recovery '+locale,()=>{const wrong=creatinineKinetics('steady',locale);assert.equal(wrong.correct,false);assert.equal(wrong.observed,1.5);assert.equal(wrong.trueClearance,.5);assert.equal(wrong.apparentClearance,2/3);assert.match(wrong.feedback,/0[.,]667/);assert.equal(creatinineKinetics('transient',locale).correct,true);assert.equal(creatinineKinetics('pending',locale).correct,false);});

import {creatinineKineticForecast,creatinineDiscordancePanel,creatinineDiscordanceReport,creatinineDiscordanceSummary} from '../portal/biomarkers/src/creatinine-discordance.mjs';
const seed={bioPrediction:'filtration',bioFirstMeasurement:'repeat',bioMeasurement:'independent-filtration',bioFirstConclusion:'filtration',bioConclusion:'production',bioFirstTransfer:'2',bioTransfer:'1.5',bioKinetics:'pending',bioKineticForecast:'pending'};
const field=(key,label)=>'<label>'+label+'<select data-case-field="'+key+'"></select></label>';
for(const locale of ['fr','en'])test('kinetic two-part gated decision, trajectory and first-choice report '+locale,()=>{
 const panel=s=>creatinineDiscordancePanel(s,field,locale),report=s=>creatinineDiscordanceReport(s,locale);
 assert.equal(report(seed).transferCompleted,true);assert.equal(report(seed).completed,false);
 assert.match(panel(seed),/data-creatinine-kinetics/);assert.doesNotMatch(panel(seed),/data-case-field="bioKineticForecast"/);
 const wrong={...seed,bioKinetics:'steady',bioFirstKinetics:'steady'};
 assert.equal(report(wrong).completed,false);assert.match(panel(wrong),/0[.,]667/);assert.doesNotMatch(panel(wrong),/data-case-field="bioKineticForecast"/);
 const corrected={...wrong,bioKinetics:'transient'};
 assert.match(panel(corrected),/data-case-field="bioKineticForecast"/);assert.doesNotMatch(panel(corrected),/data-creatinine-kinetics-forecast-feedback/);
 assert.equal(report(corrected).kinetics.forecast.trajectory,null);
 for(const choice of ['1.5','2']){
  const wrongForecast={...corrected,bioKineticForecast:choice};assert.equal(report(wrongForecast).completed,false);assert.match(panel(wrongForecast),/data-creatinine-kinetics-forecast-feedback/);
 }
 const done={...corrected,bioFirstKineticForecast:'2',bioKineticForecast:'1.75'};
 const out=report(JSON.parse(JSON.stringify(done)));
 assert.equal(out.completed,true);assert.equal(out.kinetics.firstChoice,'steady');assert.equal(out.kinetics.forecast.firstChoice,'2');assert.equal(out.kinetics.forecast.choice,'1.75');
 assert.deepEqual(out.kinetics.forecast.trajectory.map(x=>x.concentrationRatio),[1,1.5,1.75,1.875]);
 assert.deepEqual(out.kinetics.forecast.trajectory.map(x=>2-x.concentrationRatio),[1,.5,.25,.125]);
 assert.match(panel(done),/data-creatinine-kinetic-equation/);assert.match(panel(done),/C\/C₀ = 2 − 2<sup>−u<\/sup>/);
 assert.match(panel(done),/(?:Écart|Gap) 0[.,]25/);assert.doesNotMatch(panel(corrected),/data-creatinine-kinetic-equation/);
 assert.ok(creatinineDiscordanceSummary(done,locale).includes(locale==='fr'?'Première prévision à deux demi-vies : ×2':'First forecast at two half-lives: ×2'));
 assert.ok(creatinineKineticForecast('1.75',locale).correct);
 assert.equal(report({...done,bioTransfer:'2'}).completed,false);
 assert.equal(report({...done,bioKinetics:'steady'}).completed,false);
 assert.doesNotMatch(panel({...done,bioTransfer:'2'}),/data-creatinine-kinetics/);
});

