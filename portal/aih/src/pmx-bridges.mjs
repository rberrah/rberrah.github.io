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
