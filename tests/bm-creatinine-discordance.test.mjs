import test from 'node:test';
import assert from 'node:assert/strict';
import {creatinineDecision as d} from '../portal/biomarkers/src/creatinine-discordance.mjs';
for(const lang of ['fr','en']) test('prediction, measurement and recovery '+lang,()=>{assert.equal(d('', 'independent-filtration','production',lang).revealed,false);assert.equal(d('filtration','repeat','production',lang).revealed,false);assert.equal(d('filtration','independent-filtration','filtration',lang).corrected,false);assert.equal(d('filtration','independent-filtration','production',lang).corrected,true);});

import {creatinineDiscordancePanel as panel,creatinineDiscordanceReport as report,creatinineDiscordanceSummary as summary,creatinineTransfer} from '../portal/biomarkers/src/creatinine-discordance.mjs';
import {readFileSync} from 'node:fs';
const seed={bioPrediction:'pending',bioFirstMeasurement:'pending',bioMeasurement:'pending',bioFirstConclusion:'pending',bioConclusion:'pending'};
const field=(key,label,options,disabled=false)=>'<select data-case-field="'+key+'"'+(disabled?' disabled':'')+'>'+options.map(([v,f,e])=>'<option value="'+v+'">'+f+' '+e+'</option>').join('')+'</select>';
for(const locale of ['fr','en'])test('mounted decision markup and report '+locale,()=>{
 const initial=panel(seed,field,locale);assert.ok(initial.includes('bioPrediction'));assert.ok(!initial.includes('bioMeasurement'));assert.ok(!initial.includes('bioConclusion'));
 const predicted={...seed,bioPrediction:'filtration'};assert.ok(panel(predicted,field,locale).includes('bioMeasurement'));assert.ok(!panel(predicted,field,locale).includes('bioConclusion'));
 const repeated={...predicted,bioFirstMeasurement:'repeat',bioMeasurement:'repeat'};const wrong=panel(repeated,field,locale);assert.ok(wrong.includes('bioPrediction" disabled'));assert.ok(!wrong.includes('bioConclusion'));assert.ok(wrong.includes(locale==='fr'?'ne sépare pas':'does not separate'));
 const measured={...repeated,bioMeasurement:'independent-filtration'};const result=panel(measured,field,locale);assert.ok(result.includes('bioConclusion'));assert.ok(result.includes('×2'));assert.ok(result.includes('×1'));assert.ok(!result.includes(locale==='fr'?'Production impliquée :':'Implied generation:'));assert.equal(report(measured,locale).completed,false);
 const incorrect={...measured,bioFirstConclusion:'filtration',bioConclusion:'filtration'};assert.ok(panel(incorrect,field,locale).includes(locale==='fr'?'ne concorde pas':'conflicts'));assert.equal(report(incorrect,locale).completed,false);
 const correct={...incorrect,bioConclusion:'production'};assert.ok(panel(correct,field,locale).includes(locale==='fr'?'Production impliquée :':'Implied generation:'));assert.equal(report(correct,locale).primaryCompleted,true);assert.equal(report(correct,locale).completed,false);assert.equal(report({...correct,bioTransfer:'1.5'},locale).transferCompleted,true);assert.equal(report({...correct,bioTransfer:'1.5'},locale).completed,false);assert.equal(report({...correct,bioTransfer:'1.5',bioKinetics:'transient',bioKineticForecast:'1.75'},locale).completed,true);assert.equal(report(correct,locale).firstMeasurement,'repeat');assert.equal(report(correct,locale).firstConclusion,'filtration');assert.deepEqual(report(correct,locale).observation,{creatinineRatio:2,filtrationRatio:1,impliedProductionRatio:2});
});
test('Game integration source contract',()=>{
 const ui=readFileSync(new URL('../portal/biomarkers/src/assay-ui.mjs',import.meta.url),'utf8');
 for(const part of ['assayInvestigationReady()&&bioReady()','creatinineDiscordancePanel(state,pilotField,lang())','biologicalDiscordance:creatinineDiscordanceReport(state,lang())','state.bioFirstMeasurement=state.bioMeasurement','state.bioFirstConclusion=state.bioConclusion'])assert.ok(ui.includes(part),part);
});

for(const lang of ['fr','en']) test('repeat measurement cannot identify mechanism '+lang,()=>{
 for(const prediction of ['production','filtration']){
 const r=d(prediction,'repeat','production',lang);
 assert.equal(r.revealed,false);assert.equal(r.corrected,false);assert.equal(r.observation,null);
 assert.ok(r.feedback.includes(lang==='fr'?'×0,5':'×0.5'));assert.ok(r.feedback.includes('×2'));
 assert.equal(d(prediction,'independent-filtration','production',lang).corrected,true);
 }
});

for(const locale of ['fr','en'])test('two-case mechanistic report records first and corrected answers '+locale,()=>{
 const first={...seed,bioPrediction:'filtration',bioFirstMeasurement:'repeat',bioMeasurement:'independent-filtration',bioFirstConclusion:'filtration',bioConclusion:'production'};
 assert.equal(report(first,locale).primaryCompleted,true);
 assert.equal(report(first,locale).completed,false);
 assert.equal(report(first,locale).transfer.observation,null);
 assert.ok(summary(first,locale).includes(locale==='fr'?'reste à terminer':'remains incomplete'));
 const wrong={...first,bioFirstTransfer:'2',bioTransfer:'2'};
 assert.equal(report(wrong,locale).completed,false);
 assert.deepEqual(report(wrong,locale).transfer.observation,{creatinineRatio:2,filtrationRatio:.75,impliedProductionRatio:1.5});
 const correct={...wrong,bioTransfer:'1.5'};
 assert.equal(report(correct,locale).transferCompleted,true);assert.equal(report(correct,locale).completed,false);
 const h=summary(correct,locale);
 assert.ok(h.includes(locale==='fr'?'Première estimation : ×2':'First estimate: ×2'));
 assert.ok(h.includes(locale==='fr'?'Estimation retenue : ×1,5':'Final estimate: ×1.5'));
 assert.ok(h.includes(locale==='fr'?'filtration stable':'unchanged filtration'));
 assert.ok(h.includes(locale==='fr'?'Deux mécanismes':'both change')||h.includes(locale==='fr'?'production et filtration varient':'both change'));
 assert.equal(creatinineTransfer('1.5',locale).observation.impliedProductionRatio,1.5);
});

