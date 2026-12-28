import test from 'node:test';
import assert from 'node:assert/strict';
import {qc,precisionScale,precisionComparisonRows,precisionTransferReport,precisionNavigationAllowed,precisionResumeStage,assayReport} from '../portal/biomarkers/src/assay.mjs';
const choices={precisionFirst:'same',precisionPrediction:'different',precisionTransferFirst:'lower',precisionTransfer:'higher'};
test('published aggregate SDs, shared linear scale and both systems',()=>{
 const rows=precisionComparisonRows(),expected=[1.0848,9.471052,1.333633,2.39308];
 assert.deepEqual(rows.map(r=>r.id),['PC1','B3','PC1','B3']);
 assert.deepEqual(rows.map(r=>r.method),['matched','matched','open','open']);
 rows.forEach((r,i)=>assert.ok(Math.abs(r.sd-expected[i])<1e-10));
 assert.ok(rows[3].cv<rows[2].cv&&rows[3].sd>rows[2].sd);
 assert.throws(()=>precisionScale(qc[0],'nonexistent'),RangeError);
 assert.throws(()=>precisionScale({matched:[NaN,0,1]},'matched'),RangeError);
});
test('both decisions must be corrected and older progress resumes at precision',()=>{
 for(const a of ['pending','same','different'])for(const b of ['pending','lower','same','higher']){
  const state={stage:'2',precisionPrediction:a,precisionTransfer:b};
  const complete=a==='different'&&b==='higher';
  assert.equal(precisionTransferReport(state).complete,complete);
  assert.equal(precisionNavigationAllowed(state,3),complete);
  assert.equal(precisionNavigationAllowed(state,1),true);
  assert.equal(precisionResumeStage({...state,stage:'5'}),complete?'5':'2');
 }
 assert.equal(precisionResumeStage({stage:'5'}),'2');
 assert.equal(precisionResumeStage({stage:'1'}),'1');
 const report=precisionTransferReport(JSON.parse(JSON.stringify(choices)));
 assert.equal(report.first,'same');assert.equal(report.final,'different');assert.equal(report.transferFirst,'lower');assert.equal(report.transferFinal,'higher');assert.equal(report.complete,true);
});
test('guided final dossier requires both precision challenges; independent remains independent',()=>{
 const state={mechanism:'signal',calculation:'correct',conclusion:'defer',plan:'paired'};
 assert.equal(assayReport(state).status,'draft');
 assert.equal(assayReport({...state,precisionPrediction:'different',precisionTransfer:'lower'}).status,'draft');
 const report=assayReport({...state,...choices});
 assert.equal(report.status,'reasoned-teaching-assessment');
 assert.deepEqual(report.learning.precision,precisionTransferReport(choices));
 assert.equal(assayReport(state,'independent').status,'reasoned-teaching-assessment');
 assert.equal(assayReport(state,'independent').learning.precision,undefined);
});
test('actual bilingual figure uses common 0–10 scale with exact aggregate values',async()=>{
 const original=globalThis.document;globalThis.document={getElementById:()=>null};
 try {
  const {precisionFigure}=await import('../portal/biomarkers/src/assay-ui.mjs');
  const expected=[1.0848,9.471052,1.333633,2.39308];
  for(const lang of ['fr','en']){
   const html=precisionFigure(lang,'matched')+precisionFigure(lang,'open');
   const ss=[...html.matchAll(/data-sd="([^"]+)"/g)].map(m=>Number(m[1]));
   assert.equal(ss.length,4);ss.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<1e-10));
   const widths=[...html.matchAll(/style="width:([\d.]+)%"/g)].map(m=>Number(m[1]));
   widths.forEach((v,i)=>assert.ok(Math.abs(v-10*expected[i])<1e-10));
   assert.match(html,lang==='fr'?/même échelle 0–10/:/same 0–10/);
   assert.match(html,lang==='fr'?/9,47 µmol\/L/:/9.47 µmol\/L/);
  }
  assert.throws(()=>precisionFigure('en','invalid'),RangeError);
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
});
