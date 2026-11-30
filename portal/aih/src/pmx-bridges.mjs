import {rng,auc} from './model.mjs';
import {fitLinearSvm} from './pmx-svm.mjs';
import {tokenAttentionWeights} from './pmx-attention.mjs';
export function svmExample({C=1,separation=3.6,seed=11}={}){
 if(!Number.isFinite(C)||C<.2||C>8||!Number.isFinite(separation)||separation<1||separation>5||!Number.isInteger(seed))throw new RangeError('Invalid SVM scenario');
 const make=(seed,n,offset)=>{const r=rng(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());return Array.from({length:n},(_,i)=>{const c=i<n/2?1:-1;return {id:offset+i,c,x:5-c*separation/2+1.05*normal(),y:5+c*separation/2+1.05*normal()};});};
 const train=make(seed,36,0),test=make(seed+1,120,1000),fit=fitLinearSvm(train,C);
 const errors=rows=>rows.filter(p=>p.c*fit.score(p)<=0).length;
 const support=train.filter(p=>p.c*fit.score(p)<=1.03).map(p=>p.id),norm=Math.hypot(fit.wx,fit.wy);
 const objective=.5*norm**2/C+train.reduce((s,p)=>s+Math.max(0,1-p.c*fit.score(p)),0)/train.length;
 return {train,test,fit,support,margin:norm>1e-10?10/norm:null,objective,trainErrors:errors(train),testErrors:errors(test),testAuc:auc(test.map(p=>+(p.c===1)),test.map(fit.score))};
}
export function attentionExample(target,head){return tokenAttentionWeights(target,head);}
// Computed scaled dot-product attention for a separate, fixed synthetic Q/K example.
export function maskedDotAttention(query,keys,target){
 if(!query.length||!Number.isInteger(target)||target<0||target>=keys.length||keys.some(k=>k.length!==query.length)||![...query,...keys.flat()].every(Number.isFinite))throw new RangeError('Invalid attention input');
 const logits=keys.slice(0,target+1).map(k=>k.reduce((s,v,i)=>s+v*query[i],0)/Math.sqrt(query.length));
 const max=Math.max(...logits),exp=logits.map(v=>Math.exp(v-max)),sum=exp.reduce((s,v)=>s+v,0);
 return keys.map((_,i)=>i<=target?exp[i]/sum:0);
}

/** Synthetic single-head attention: 4 invented tokens, 2-dimensional row vectors.
 * X = E + positionalScale P, Q=X WQ, K=X WK, V=X WV.
 * Masked logits are null in the trace and excluded from softmax.
 * No learned parameters, output projection, residual, normalization or FFN.
 */
export function attentionTrace({queryIndex=2,queryGain=1,keyMix=.5,valueGain=1,positionScale=1,temperature=1,causal=true}={}){
 const limits=[[queryGain,0,3],[keyMix,-1,1],[valueGain,0,2],[positionScale,0,2],[temperature,.25,3]];
 if(!Number.isInteger(queryIndex)||queryIndex<0||queryIndex>3||typeof causal!=='boolean'||limits.some(([x,a,b])=>!Number.isFinite(x)||x<a||x>b))throw new RangeError('Invalid attention settings');
 const E=[[1,0],[.5,1],[-.5,1],[1,-1]],P=[[0,0],[.25,-.25],[.5,-.5],[.75,-.75]];
 const WQ=[[queryGain,0],[0,1]],WK=[[1,keyMix],[0,1]],WV=[[valueGain,0],[0,1]];
 const X=E.map((r,i)=>r.map((v,j)=>v+positionScale*P[i][j]));
 const project=(rows,W)=>rows.map(r=>W[0].map((_,j)=>r.reduce((s,v,k)=>s+v*W[k][j],0)));
 const Q=project(X,WQ),K=project(X,WK),V=project(X,WV);
 const raw=Q.map(q=>K.map(k=>q.reduce((s,v,j)=>s+v*k[j],0)));
 const logits=raw.map((r,i)=>r.map((v,j)=>causal&&j>i?null:v/(Math.sqrt(2)*temperature)));
 const A=logits.map(r=>{const m=Math.max(...r.filter(v=>v!==null)),e=r.map(v=>v===null?0:Math.exp(v-m)),sum=e.reduce((s,v)=>s+v,0);return e.map(v=>v/sum)});
 const O=A.map(a=>[0,1].map(j=>a.reduce((s,v,i)=>s+v*V[i][j],0)));
 const contributions=A[queryIndex].map((a,i)=>V[i].map(v=>a*v));
 return {E,P,X,WQ,WK,WV,Q,K,V,raw,logits,A,O,queryIndex,contributions,entropy:Math.max(0,-A[queryIndex].reduce((s,a)=>s+(a>0?a*Math.log(a):0),0))};
}
