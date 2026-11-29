import assert from 'node:assert/strict';
import {rng,metrics} from '../../portal/aih/src/model.mjs';
import {ensembleData,ensembleTree,ensembleTreePredict,ensembleFit,ensembleCompare,ensembleTest,FAMILIES,ensembleColor,ensembleTruth} from '../../portal/aih/src/ensemble.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
check('determinism',()=>assert.deepEqual(ensembleData(),ensembleData()));
check('invalid inputs',()=>assert.throws(()=>ensembleData(42,'invalid'),RangeError));
check('exact tree split',()=>{let rows=Array.from({length:48},(_,i)=>({x:[i,0],y:+(i>=24)})),tree=ensembleTree(rows,1,rng(1));assert.equal(tree.cut,23.5);assert.equal(ensembleTreePredict(tree,[0,0]),0);assert.equal(ensembleTreePredict(tree,[47,0]),1)});
check('constant baseline',()=>{let rows=[{x:[0,0],y:0},{x:[1,1],y:1}];assert.equal(ensembleFit(rows,'constant')([0,1]),.5)});
for(const seed of [20261128,42,123])for(const scenario of ['linear','interaction']){
 const {train,validation,test}=ensembleData(seed,scenario),models=ensembleCompare(seed,scenario),result=ensembleTest(seed,scenario,models);
 check('disjoint '+seed+scenario,()=>{assert.deepEqual([train.length,validation.length,test.length],[600,300,600]);assert.equal(new Set([...train,...validation,...test].map(r=>r.id)).size,1500)});
 check('families '+seed+scenario,()=>assert.deepEqual(models.map(m=>m.family),FAMILIES));
 for(let i=0;i<models.length;i++)check('fit and refit '+[seed,scenario,models[i].family].join('/'),()=>{const m=models[i],r=result[i];assert.ok(!('test' in m));assert.ok(r.p.every(p=>Number.isFinite(p)&&p>=0&&p<=1));assert.deepEqual(r.test,metrics(r.y,r.p));assert.equal(r.calibration.reduce((s,b)=>s+b.n,0),600);const f=ensembleFit([...train,...validation],m.family,m.depth,seed);assert.deepEqual(r.p,test.map(row=>f(row.x)));const depths=['constant','logistic','logistic-interaction'].includes(m.family)?[0]:m.family==='boosting'?[1,3]:[2,5];for(const d of depths){const p=ensembleFit(train,m.family,d,seed);assert.ok(m.validation.brier<=metrics(validation.map(v=>v.y),validation.map(v=>p(v.x))).brier+1e-14)}});
}
check('illustrative nonlinear advantage',()=>{const r=ensembleTest();assert.ok(r.find(m=>m.family==='bagging').test.brier<r.find(m=>m.family==='logistic').test.brier)});


check('probability and class encodings',()=>{assert.equal(ensembleColor(.48,.2),'#8098b0');assert.equal(ensembleColor(.48,.2,'class'),'#9b451c');assert.equal(ensembleColor(.48,.8,'class'),'#9bcce4')});
check('interaction logistic recovers nonlinear structure',()=>{const {train}=ensembleData();const a=ensembleFit(train,'logistic'),b=ensembleFit(train,'logistic-interaction');assert.ok([[-1,-1],[-1,1],[1,-1],[1,1]].every(x=>a(x)>.2));assert.ok(b([1,1])>b([1,-1]));assert.ok(b([-1,-1])>b([-1,1]));assert.ok(ensembleTruth('interaction',[1,1])>.99);assert.ok(ensembleTruth('interaction',[1,-1])<.01);const models=ensembleCompare();assert.ok(models.find(m=>m.family==='logistic-interaction').validation.brier<models.find(m=>m.family==='logistic').validation.brier);});

console.log(count+' checks passed');
