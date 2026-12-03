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

import {attentionTrace} from '../../portal/aih/src/pmx-bridges.mjs';
check('QKV projections, row sums, masking, output reconstruction',()=>{
 for(const causal of [true,false])for(const queryIndex of [0,1,2,3])for(const temperature of [.25,1,3]){
  const r=attentionTrace({causal,queryIndex,temperature});
  for(let i=0;i<4;i++){assert.ok(Math.abs(r.A[i].reduce((s,v)=>s+v,0)-1)<1e-12);for(let j=0;j<4;j++){if(causal&&j>i){assert.equal(r.A[i][j],0);assert.equal(r.logits[i][j],null)}else assert.ok(Math.abs(r.logits[i][j]-r.raw[i][j]/Math.sqrt(2)/temperature)<1e-12)}
   for(let j=0;j<2;j++)assert.ok(Math.abs(r.O[i][j]-r.A[i].reduce((s,a,k)=>s+a*r.V[k][j],0))<1e-12)}
  for(let j=0;j<2;j++)assert.ok(Math.abs(r.O[queryIndex][j]-r.contributions.reduce((s,c)=>s+c[j],0))<1e-12);
 }
});
check('V changes content, not attention',()=>{const a=attentionTrace(),b=attentionTrace({valueGain:0});assert.deepEqual(a.A,b.A);assert.ok(b.O.every(r=>r[0]===0));assert.notDeepEqual(a.O,b.O)});
check('Q and K can change routing',()=>{assert.notDeepEqual(attentionTrace().A,attentionTrace({queryGain:0}).A);assert.notDeepEqual(attentionTrace().A,attentionTrace({keyMix:-1}).A)});
check('causal first token and unmasked future',()=>{assert.deepEqual(attentionTrace().A[0],[1,0,0,0]);assert.ok(attentionTrace({causal:false}).A[0][3]>0)});
check('position zero and lower temperature',()=>{assert.deepEqual(attentionTrace({positionScale:0}).X,attentionTrace().E);assert.ok(attentionTrace({temperature:.25}).entropy<attentionTrace({temperature:3}).entropy)});
check('reject invalid trace settings',()=>{for(const opts of [{queryIndex:4},{temperature:0},{keyMix:NaN},{causal:'yes'}])assert.throws(()=>attentionTrace(opts),RangeError)});

console.log(count+' checks passed');

import {attentionHeatStyle} from '../../portal/aih/src/pmx-bridges-ui.mjs';
for(let i=0;i<=1000;i++){
 const {fill,text,contrast}=attentionHeatStyle(i/1000);
 const rgb=fill.match(/\d+/g).map(Number);
 const lin=n=>{const x=n/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4};
 const L=.2126*lin(rgb[0])+.7152*lin(rgb[1])+.0722*lin(rgb[2]);
 const ratio=text==='#000000'?(L+.05)/.05:1.05/(L+.05);
 assert.ok(ratio>=4.5&&Math.abs(ratio-contrast)<1e-12);
}
