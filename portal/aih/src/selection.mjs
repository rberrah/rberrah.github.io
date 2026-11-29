import {regData,ridgeFit,regPredict,regRMSE,REGRESSION_SEED} from './regression.mjs';
export const SELECTION_SEED=REGRESSION_SEED;
export const CANDIDATES=Object.freeze([1,2,6,10].flatMap(degree=>[0,.01,.1].map(lambda=>Object.freeze({id:`${degree}:${lambda}`,degree,lambda}))));
export function selectionData(seed=SELECTION_SEED){
 const {train:development,test}=regData({seed,n:80,noise:.5});
 return {train:development.slice(0,32),validation:development.slice(32),test};
}
export function selectionTable(seed=SELECTION_SEED){
 const {train,validation}=selectionData(seed);
 const rows=CANDIDATES.map(c=>{const w=ridgeFit(train,c.degree,c.lambda),p=x=>regPredict(w,x);return {...c,trainRMSE:regRMSE(train,p),validationRMSE:regRMSE(validation,p)};});
 const best=rows.reduce((a,b)=>b.validationRMSE<a.validationRMSE?b:a);
 return {rows,best};
}
export function evaluateLocked(seed,id){
 const c=CANDIDATES.find(c=>c.id===id);if(!c)throw new RangeError('Unknown candidate');
 const {train,validation,test}=selectionData(seed),development=[...train,...validation];
 const w=ridgeFit(development,c.degree,c.lambda),mean=development.reduce((a,r)=>a+r.y,0)/development.length;
 return {id,testRMSE:regRMSE(test,x=>regPredict(w,x)),baselineRMSE:regRMSE(test,()=>mean),nFit:development.length,nTest:test.length};
}
