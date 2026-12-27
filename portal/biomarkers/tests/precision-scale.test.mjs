import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {qc} from '../src/assay.mjs';
const source=readFileSync(new URL('../src/assay-ui.mjs',import.meta.url),'utf8');
// Extract pure helper and actual handler predicate without mounting the DOM.
const scale=new Function(source.match(/export function precisionScale[\\s\\S]*?\\n}/)[0].replace('export ','')+';return precisionScale')();
test('published aggregate absolute precision in both locales',()=>{
 for(const locale of ['fr','en']) for(const [i,expected] of [[0,1.0848],[3,9.471052]]) assert.ok(Math.abs(scale(qc[i],'matched',locale).sd-expected)<1e-9);
});
test('precision correction gates forward but not backward navigation',()=>{
 const predicate="!(+state.stage===2&&next===3&&state.precisionPrediction!=='different')";
 assert.ok(source.includes(predicate));
 const allowed=new Function('state','next','return '+predicate);
 for(const p of ['pending','same','different']) for(const next of [1,3]) assert.equal(allowed({stage:'2',precisionPrediction:p},next),next===1||p==='different');
});
