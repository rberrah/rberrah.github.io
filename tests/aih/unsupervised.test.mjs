import assert from 'node:assert/strict';
import {unsData,unsPreprocess,unsTransform,unsPca,unsProject,unsKmeans,unsARI,unsExperiment} from '../../portal/aih/src/unsupervised.mjs';
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
check('analytic PCA',()=>{const p=unsPca([[-2,0],[2,0],[0,-1],[0,1]]);near(p.eigenvalues[0],2);near(p.eigenvalues[1],.5);near(p.explained,.8);near(unsProject([2,0],p)[0],2)});
check('correlated PCA',()=>{const p=unsPca([[-1,-1],[1,1]]);near(p.eigenvalues[0],2);near(p.eigenvalues[1],0);near(p.explained,1)});
check('constant feature',()=>{const p=unsPreprocess([[1,2],[1,4]]);assert.deepEqual(p.scale,[1,1]);assert.deepEqual(unsTransform([1,4],p),[0,1]);assert.equal(unsPca([[1,1],[1,1]]).explained,null)});
check('ARI analytic',()=>{near(unsARI([0,0,1,1],[1,1,0,0]),1);near(unsARI([0,0,1,1],[0,1,0,1]),-.5);near(unsARI([0,0],[1,1]),1);near(unsARI([0,1],[1,0]),1)});
check('kmeans analytic',()=>{const X=[[-3,0],[-2,0],[2,0],[3,0]],r=unsKmeans(X,2,42);near(r.inertia,1);near(unsARI(r.labels,[0,0,1,1]),1)});
for(const seed of [20261128,42,123])for(const separation of [0,1.5,3])for(const standardize of [false,true])for(const k of [2,3,4])check('experiment '+[seed,separation,standardize,k],()=>{const r=unsExperiment({seed,separation,standardize,k});assert.equal(r.data.train.length,180);assert.equal(r.data.test.length,120);assert.equal(new Set([...r.data.train,...r.data.test].map(x=>x.id)).size,300);assert.ok(r.pca.explained>=.5-1e-12&&r.pca.explained<=1+1e-12);assert.ok(r.fit.history.every((v,i,h)=>i===0||v<=h[i-1]+1e-8));assert.ok(r.fit.converged&&r.fit.occupied===k);assert.ok(r.stability.every(v=>v>=-1&&v<=1));const [u,v]=r.pca.vectors;near(u[0]*v[0]+u[1]*v[1],0);near(Math.hypot(...u),1);assert.ok(r.truthARI>=-1&&r.truthARI<=1)});
check('scale and standardization',()=>{const a=unsExperiment({scale:1}),b=unsExperiment({scale:20});near(a.pca.explained,b.pca.explained);near(unsARI(a.labels,b.labels),1);});
for(const start of [42,11,29,71,123])check('exclude self '+start,()=>{const r=unsExperiment({start});assert.equal(r.stabilityStarts.length,4);assert.equal(new Set(r.stabilityStarts).size,4);assert.ok(!r.stabilityStarts.includes(start))});
check('reproducible',()=>assert.deepEqual(unsExperiment(),unsExperiment()));
check('invalid inputs',()=>{assert.throws(()=>unsData({scale:0}));assert.throws(()=>unsKmeans([[0,1]],2,42));assert.throws(()=>unsARI([0],[0]));});
console.log(count+' checks passed');
