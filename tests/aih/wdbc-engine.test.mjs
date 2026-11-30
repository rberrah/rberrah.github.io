import assert from 'node:assert/strict';
import {WDBC_ROWS} from '../../portal/aih/src/wdbc-data.mjs';
import {wdbcSplit,wdbcPreview,wdbcFit,wdbcFinal,wdbcLeak,WDBC_FAMILIES} from '../../portal/aih/src/wdbc-engine.mjs';
assert.equal(WDBC_ROWS.length,569);assert.equal(WDBC_ROWS.filter(r=>r[3]===1).length,212);
const {train,validation,test}=wdbcSplit();
assert.equal(new Set([...train,...validation,...test].map(r=>r.id)).size,569);
assert.deepEqual(wdbcSplit(),wdbcSplit());assert.ok(!('test' in wdbcPreview()));
for(const family of WDBC_FAMILIES){const a=wdbcFinal(family,.3),b=wdbcFinal(family,.7),m=wdbcFit([...train,...validation],family);assert.deepEqual(a.p,test.map(m.predict));assert.deepEqual(a.p,b.p);assert.equal(a.m.auc,b.m.auc);assert.equal(a.m.brier,b.m.brier);assert.equal(a.testIds.length,test.length);assert.equal(new Set([...a.devIds,...a.testIds]).size,569);assert.ok(Math.abs(a.ci.delta-(a.m.brier-a.ref.brier))<1e-12);assert.ok(a.ci.lo<=a.ci.hi);assert.ok(a.p.every(v=>Number.isFinite(v)&&v>=0&&v<=1));}
assert.throws(()=>wdbcFinal('bad'));assert.throws(()=>wdbcFinal('leak'));assert.equal(wdbcLeak().auc,1);
