import assert from 'node:assert/strict';
import {regData,ridgeFit,ridgeObjective,ridgeGradientTrace,ridgeCurvature} from '../../portal/aih/src/regression.mjs';
let count=0;function ck(v){assert.ok(v);count++}
const rows=[{x:-1,y:0},{x:1,y:2}];const ex=ridgeGradientTrace(rows,{start:[0,0],rate:.2,steps:1});ck(ex.history[0].g.every(v=>v===-1));ck(ex.history[1].w.every(v=>v===.2));
for(const lambda of [0,.1,1]){const {train}=regData({n:40}),w=[.2,-.4],g=ridgeObjective(train,w,lambda).g;
 for(let j=0;j<2;j++){const a=w.slice(),b=w.slice();a[j]+=1e-5;b[j]-=1e-5;ck(Math.abs(g[j]-(ridgeObjective(train,a,lambda).loss-ridgeObjective(train,b,lambda).loss)/2e-5)<1e-8);}
 const optimum=ridgeFit(train,1,lambda),result=ridgeGradientTrace(train,{lambda,rate:.2,steps:500});ck(Math.hypot(...ridgeObjective(train,optimum,lambda).g)<1e-10);ck(Math.hypot(...result.history.at(-1).w.map((v,j)=>v-optimum[j]))<1e-6);ck(result.history.every((v,i)=>!i||v.loss<=result.history[i-1].loss+1e-12));
 const fast=ridgeGradientTrace(train,{lambda,rate:3,steps:50});ck(fast.diverged||fast.history.some((v,i)=>i&&v.loss>fast.history[i-1].loss));
}
const simple=ridgeCurvature(rows,0,1.8);ck(simple.eigen.every(v=>v===1));ck(simple.critical===2);ck(simple.stable);ck(simple.factors.every(v=>Math.abs(v+.8)<1e-12));ck(!ridgeCurvature(rows,0,2).stable);
for(const n of [16,40,100])for(const lambda of [0,.1,1]){
 const {train}=regData({n}),w=[.4,-.7],c=ridgeCurvature(train,lambda,.2),g=ridgeObjective(train,w,lambda).g;
 ck(c.eigen[0]>0);ck(Math.abs(c.eigen[0]+c.eigen[1]-c.matrix[0][0]-c.matrix[1][1])<1e-12);ck(c.stable&&c.rho<1);
 for(let j=0;j<2;j++){const v=w.slice();v[j]+=1e-4;const g2=ridgeObjective(train,v,lambda).g;ck(g2.every((a,i)=>Math.abs((a-g[i])/1e-4-c.matrix[i][j])<1e-8));}
 const opt=ridgeFit(train,1,lambda),trace=ridgeGradientTrace(train,{start:w,lambda,rate:.2,steps:1}),e0=Math.hypot(...w.map((v,i)=>v-opt[i])),e1=Math.hypot(...trace.history[1].w.map((v,i)=>v-opt[i]));
 ck(e1<=c.rho*e0+1e-12);
 ck(!ridgeCurvature(train,lambda,3).stable);
}
console.log(count+' optimization checks passed');
