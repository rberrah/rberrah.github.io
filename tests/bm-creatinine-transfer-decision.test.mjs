import test from 'node:test';
import assert from 'node:assert/strict';
import {creatinineTransfer,creatinineDiscordanceReport} from '../portal/biomarkers/src/creatinine-discordance.mjs';
test('transfer requires correct calculation in both languages',()=>{
 for(const locale of ['fr','en']){
  for(const choice of ['pending','2','0.75','1.5'])assert.equal(creatinineTransfer(choice,locale).correct,choice==='1.5');
  const state={bioPrediction:'production',bioMeasurement:'independent-filtration',bioConclusion:'production',bioFirstTransfer:'2',bioTransfer:'1.5'};
  assert.deepEqual(creatinineDiscordanceReport(state,locale).transfer,{firstChoice:'2',choice:'1.5',correct:true,observation:{creatinineRatio:2,filtrationRatio:.75,impliedProductionRatio:1.5}});
 }
});

