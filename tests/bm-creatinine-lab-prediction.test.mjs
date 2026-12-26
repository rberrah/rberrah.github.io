import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../portal/biomarkers/src/creatinine-biology-ui.mjs',import.meta.url),'utf8');
const code=source.slice(source.indexOf('export function predictionLabel'),source.indexOf('function mount(root)')).replaceAll('export function','function');
const {predictionLabel,predictionFeedback}=new Function(code+';return {predictionLabel,predictionFeedback}')();
for(const locale of ['fr','en'])test('creatinine correction '+locale,()=>{
 for(const [measured,expected] of [[80,'lower'],[100,'same'],[110,'higher']]){
 const wrong=expected==='lower'?'higher':'lower';
 assert.equal(predictionFeedback(wrong,100,measured,locale).correct,false);
 const result=predictionFeedback(expected,100,measured,locale);
 assert.equal(result.correct,true);assert.equal(result.delta,measured-100);
 assert.notEqual(predictionLabel(wrong,locale),predictionLabel(expected,locale));
 }
 assert.ok(source.includes('predictionLabel(first,lang())'));
});
