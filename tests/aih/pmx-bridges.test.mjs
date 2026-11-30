import assert from 'node:assert/strict';
import {svmExample,attentionExample,maskedDotAttention} from '../../portal/aih/src/pmx-bridges.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
for(const seed of [11,42,123])for(const separation of [1,3.6,5])for(const C of [.2,1,8])check('svm '+[seed,separation,C],()=>{const r=svmExample({seed,separation,C});assert.equal(r.train.length,36);assert.equal(r.test.length,120);assert.ok(r.test.every(p=>!r.train.some(q=>q.id===p.id)));assert.ok(Number.isFinite(r.objective)&&r.objective<=1.01);assert.ok(r.testAuc>=0&&r.testAuc<=1);assert.ok(r.trainErrors<=36&&r.testErrors<=120);assert.ok(r.support.every(id=>r.train[id].c*r.fit.score(r.train[id])<=1.03));});
check('fixed independent test across C',()=>assert.deepEqual(svmExample({C:.2}).test,svmExample({C:8}).test));
check('default separation fixture',()=>{const a=svmExample({separation:1}),b=svmExample({separation:5});assert.ok(b.testAuc>a.testAuc);});
check('invalid settings',()=>assert.throws(()=>svmExample({C:0}),RangeError));
for(const head of ['local','relation'])for(let i=0;i<6;i++)check('PMx attention '+head+i,()=>{const w=attentionExample(i,head);assert.ok(Math.abs(w.reduce((s,v)=>s+v,0)-1)<1e-12);assert.ok(w.slice(i+1).every(v=>v===0));});
check('distinct heads',()=>assert.notDeepEqual(attentionExample(5,'local'),attentionExample(5,'relation')));
check('invalid head',()=>assert.throws(()=>attentionExample(5,'x')));
check('computed attention equal logits',()=>assert.deepEqual(maskedDotAttention([0,0],[[1,2],[4,5],[9,9]],1),[.5,.5,0]));
check('computed attention causal invariance',()=>assert.deepEqual(maskedDotAttention([1,2],[[1,2],[2,1],[9,9]],1),maskedDotAttention([1,2],[[1,2],[2,1],[-99,-99]],1)));
check('computed attention analytic',()=>{let w=maskedDotAttention([1],[[0],[Math.log(3)]],1);assert.ok(Math.abs(w[0]-.25)<1e-12&&Math.abs(w[1]-.75)<1e-12)});
check('invalid dot input',()=>assert.throws(()=>maskedDotAttention([1],[[1,2]],0),RangeError));
console.log(count+' checks passed');
