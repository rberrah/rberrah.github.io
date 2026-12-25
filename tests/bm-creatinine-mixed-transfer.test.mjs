import test from 'node:test';
import assert from 'node:assert/strict';
import {creatinineDiscordancePanel} from '../portal/biomarkers/src/creatinine-discordance.mjs';
for(const locale of ['fr','en']) test('mixed transfer after correction '+locale,()=>{
 const state={bioPrediction:'filtration',bioMeasurement:'independent-filtration',bioConclusion:'production',bioFirstMeasurement:'repeat'};
 const render=s=>creatinineDiscordancePanel(s,()=>'',locale);
 assert.ok(render(state).includes(locale==='fr'?'Transfert fictif':'Fictional transfer'));
 assert.ok(!render(state).includes(locale==='fr'?'×1,5':'×1.5'));
 assert.ok(render({...state,bioTransfer:'1.5'}).includes(locale==='fr'?'2 × 0,75 = 1,5':'2 × 0.75 = 1.5'));
 assert.ok(!render({...state,bioConclusion:'filtration'}).includes(locale==='fr'?'Transfert fictif':'Fictional transfer'));
});

