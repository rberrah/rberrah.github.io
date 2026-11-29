import {rng,sigmoid,logit,fit,metrics,bins} from './model.mjs';
export const ENSEMBLE_SEED=20261128;
export const FAMILIES=Object.freeze(['constant','logistic','logistic-interaction','tree','bagging','forest','boosting']);
const ensMean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export function ensembleData(seed=ENSEMBLE_SEED,scenario='interaction'){
 if(!Number.isInteger(seed)||!['linear','interaction'].includes(scenario))throw new RangeError('Invalid settings');
 const r=rng(seed),rows=Array.from({length:1500},(_,id)=>{const x=[2*r()-1,2*r()-1],z=scenario==='linear'?-.3+3*x[0]+2*x[1]:-.3+8*x[0]*x[1];return {id,x,y:+(r()<sigmoid(z))};});
 return {train:rows.slice(0,600),validation:rows.slice(600,900),test:rows.slice(900)};
}
// Greedy regression CART: squared-error impurity, equivalent to binary Gini up to a constant.
export function ensembleTree(rows,depth,random,mtry=2,minLeaf=12){
 const mean=ensMean(rows.map(r=>r.y));if(!depth||rows.length<2*minLeaf)return {mean};
 const features=mtry===1?[Math.floor(random()*2)]:[0,1];let best=null,gain=1e-12;
 for(const j of features){const sorted=rows.slice().sort((a,b)=>a.x[j]-b.x[j]),total=mean*rows.length;let left=0;
  for(let i=1;i<sorted.length;i++){left+=sorted[i-1].y;if(i<minLeaf||sorted.length-i<minLeaf||sorted[i-1].x[j]===sorted[i].x[j])continue;
   const delta=left*left/i+(total-left)**2/(sorted.length-i)-total*total/sorted.length;
   if(delta>gain){gain=delta;best={j,cut:(sorted[i-1].x[j]+sorted[i].x[j])/2};}
  }
 }
 if(!best)return {mean};const left=rows.filter(r=>r.x[best.j]<=best.cut),right=rows.filter(r=>r.x[best.j]>best.cut);
 return {...best,left:ensembleTree(left,depth-1,random,mtry,minLeaf),right:ensembleTree(right,depth-1,random,mtry,minLeaf)};
}
export function ensembleTreePredict(tree,x){return 'mean' in tree?tree.mean:ensembleTreePredict(x[tree.j]<=tree.cut?tree.left:tree.right,x);}
export function ensembleFit(rows,family,depth=2,seed=ENSEMBLE_SEED){
 const prevalence=ensMean(rows.map(r=>r.y)),r=rng(seed);
 if(family==='constant')return ()=>prevalence;
 if(family==='logistic'||family==='logistic-interaction'){const features=x=>family==='logistic'?[1,...x]:[1,...x,x[0]*x[1]];const w=fit(rows.map(r=>features(r.x)),rows.map(r=>r.y));return x=>sigmoid(features(x).reduce((s,v,i)=>s+v*w[i],0));}
 if(family==='tree'){const tree=ensembleTree(rows,depth,r);return x=>ensembleTreePredict(tree,x);}
 if(family==='bagging'||family==='forest'){
  const trees=Array.from({length:24},()=>ensembleTree(Array.from({length:rows.length},()=>rows[Math.floor(r()*rows.length)]),depth,r,family==='forest'?1:2));
  return x=>ensMean(trees.map(t=>ensembleTreePredict(t,x)));
 }
 if(family==='boosting'){
  const start=logit(Math.max(1e-6,Math.min(1-1e-6,prevalence))),scores=rows.map(()=>start),trees=[],rate=.4;
  for(let k=0;k<48;k++){const residual=rows.map((row,i)=>({x:row.x,y:row.y-sigmoid(scores[i])})),tree=ensembleTree(residual,depth,r);trees.push(tree);rows.forEach((row,i)=>scores[i]+=rate*ensembleTreePredict(tree,row.x));}
  return x=>sigmoid(start+rate*trees.reduce((s,t)=>s+ensembleTreePredict(t,x),0));
 }
 throw new RangeError('Unknown family');
}
export function ensembleCompare(seed=ENSEMBLE_SEED,scenario='interaction'){
 const {train,validation}=ensembleData(seed,scenario),y=validation.map(r=>r.y);
 return FAMILIES.map(family=>{
  const depths=['constant','logistic','logistic-interaction'].includes(family)?[0]:family==='boosting'?[1,3]:[2,5];
  const candidates=depths.map(depth=>{const predict=ensembleFit(train,family,depth,seed);return {family,depth,predict,validation:metrics(y,validation.map(r=>predict(r.x)))};});
  return candidates.reduce((a,b)=>b.validation.brier<a.validation.brier?b:a);
 });
}
export function ensembleTest(seed=ENSEMBLE_SEED,scenario='interaction',chosen=ensembleCompare(seed,scenario)){
 const {train,validation,test}=ensembleData(seed,scenario),development=[...train,...validation],y=test.map(r=>r.y);
 return chosen.map(c=>{const predict=ensembleFit(development,c.family,c.depth,seed),p=test.map(r=>predict(r.x));return {family:c.family,depth:c.depth,test:metrics(y,p),calibration:bins(y,p,5),p,y};});
}

export function ensembleColor(p,threshold,mode='probability'){const colors=['#e6f2fa','#9bcce4','#8098b0','#cb9168','#9b451c'];return mode==='class'?(p>=threshold?'#9b451c':'#9bcce4'):colors[Math.min(4,Math.floor(p*5))];}
export function ensembleTruth(scenario,x){return sigmoid(scenario==='linear'?-.3+3*x[0]+2*x[1]:-.3+8*x[0]*x[1]);}
