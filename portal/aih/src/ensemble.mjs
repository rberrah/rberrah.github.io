import {rng,sigmoid,logit,fit,metrics,bins} from './model.mjs';
export const ENSEMBLE_SEED=20261128;
export const FAMILIES=Object.freeze(['constant','logistic','logistic-interaction','tree','bagging','forest','boosting']);
const ensMean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export function ensembleData(seed=ENSEMBLE_SEED,scenario='interaction'){
 if(!Number.isInteger(seed)||!['linear','interaction'].includes(scenario))throw new RangeError('Invalid settings');
 const r=rng(seed),rows=Array.from({length:1500},(_,id)=>{const x=[2*r()-1,2*r()-1],z=scenario==='linear'?-.3+3*x[0]+2*x[1]:-.3+8*x[0]*x[1];return {id,x,y:+(r()<sigmoid(z))};});
 return {train:rows.slice(0,600),validation:rows.slice(600,900),test:rows.slice(900)};
}
// Greedy regression CART, shared exact split search for the engine and teaching inspector.
// Binary labels: squared-error impurity = p(1-p); Gini = 2 p(1-p).
export function ensembleSplitSearch(rows,features,minLeaf=12,inspect=false){
 const mean=ensMean(rows.map(r=>r.y)),total=mean*rows.length;
 let best=null,gain=1e-12;const candidates=[];
 for(const j of features){const sorted=rows.slice().sort((a,b)=>a.x[j]-b.x[j]);let left=0;
  for(let i=1;i<sorted.length;i++){left+=sorted[i-1].y;if(i<minLeaf||sorted.length-i<minLeaf||sorted[i-1].x[j]===sorted[i].x[j])continue;
   const delta=left*left/i+(total-left)**2/(sorted.length-i)-total*total/sorted.length;
   const cut=(sorted[i-1].x[j]+sorted[i].x[j])/2;
   if(inspect)candidates.push({j,cut,gain:delta,nLeft:i,nRight:sorted.length-i,meanLeft:left/i,meanRight:(total-left)/(sorted.length-i)});
   if(delta>gain){gain=delta;best={j,cut};}
  }
 }
 return {best,gain:best?gain:0,candidates};
}
export function ensembleTree(rows,depth,random,mtry=2,minLeaf=12,inspect=false){
 const mean=ensMean(rows.map(r=>r.y)),stats=inspect?{n:rows.length,nodeMean:mean,impurity:ensMean(rows.map(r=>(r.y-mean)**2))}:{};
 if(!depth||rows.length<2*minLeaf)return {mean,...stats};
 const features=mtry===1?[Math.floor(random()*2)]:[0,1],search=ensembleSplitSearch(rows,features,minLeaf,inspect),best=search.best;
 const trace=inspect?{...stats,features,candidates:search.candidates,gain:search.gain}:{};
 if(!best)return {mean,...trace};
 const left=rows.filter(r=>r.x[best.j]<=best.cut),right=rows.filter(r=>r.x[best.j]>best.cut);
 return {...best,...trace,left:ensembleTree(left,depth-1,random,mtry,minLeaf,inspect),right:ensembleTree(right,depth-1,random,mtry,minLeaf,inspect)};
}
export function ensembleBagTrees(rows,depth,seed=ENSEMBLE_SEED,family='forest',inspect=false){
 if(!['bagging','forest'].includes(family))throw RangeError('family');
 const r=rng(seed);
 return Array.from({length:24},()=>{const sample=Array.from({length:rows.length},()=>rows[Math.floor(r()*rows.length)]),tree=ensembleTree(sample,depth,r,family==='forest'?1:2,12,inspect);return {tree,...(inspect?{unique:new Set(sample.map(v=>v.id)).size}: {})};});
}
export function ensemblePath(tree,x){
 const out=[];let node=tree,id='root';
 while(!('mean' in node)){const left=x[node.j]<=node.cut;out.push({id,j:node.j,cut:node.cut,left});id+=left?'L':'R';node=left?node.left:node.right;}
 return {path:out,leaf:id,p:node.mean};
}
export function ensembleTreePredict(tree,x){return 'mean' in tree?tree.mean:ensembleTreePredict(x[tree.j]<=tree.cut?tree.left:tree.right,x);}
export function ensembleFit(rows,family,depth=2,seed=ENSEMBLE_SEED){
 const prevalence=ensMean(rows.map(r=>r.y)),r=rng(seed);
 if(family==='constant')return ()=>prevalence;
 if(family==='logistic'||family==='logistic-interaction'){const features=x=>family==='logistic'?[1,...x]:[1,...x,x[0]*x[1]];const w=fit(rows.map(r=>features(r.x)),rows.map(r=>r.y));return x=>sigmoid(features(x).reduce((s,v,i)=>s+v*w[i],0));}
 if(family==='tree'){const tree=ensembleTree(rows,depth,r);return x=>ensembleTreePredict(tree,x);}
 if(family==='bagging'||family==='forest'){
  const trees=ensembleBagTrees(rows,depth,seed,family).map(v=>v.tree);
  return x=>ensMean(trees.map(t=>ensembleTreePredict(t,x)));
 }
 if(family==='boosting'){
  const b=ensembleBoostFit(rows,depth,seed);return x=>sigmoid(b.start+b.rate*b.trees.reduce((s,t)=>s+ensembleTreePredict(t,x),0));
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

// Same sequential residual algorithm as the comparison engine, with optional teaching checkpoints.
export function ensembleBoostFit(rows,depth,seed=ENSEMBLE_SEED,steps=48,rate=.4){
 if(!Number.isInteger(steps)||steps<0||steps>48||!Number.isFinite(rate)||rate<=0||rate>1)throw RangeError('boosting settings');
 const prevalence=ensMean(rows.map(r=>r.y)),r=rng(seed),start=logit(Math.max(1e-6,Math.min(1-1e-6,prevalence))),scores=rows.map(()=>start),trees=[];
 for(let k=0;k<steps;k++){
  const residual=rows.map((row,i)=>({x:row.x,y:row.y-sigmoid(scores[i])})),tree=ensembleTree(residual,depth,r);trees.push(tree);rows.forEach((row,i)=>scores[i]+=rate*ensembleTreePredict(tree,row.x));
 }
 return {start,rate,trees};
}
export function ensembleBoostPath(model,x,y=null){
 let score=model.start;const path=[{k:0,score,p:sigmoid(score),increment:0,residual:y===null?null:y-sigmoid(score)}];
 for(const tree of model.trees){const correction=ensembleTreePredict(tree,x),increment=model.rate*correction;score+=increment;path.push({k:path.length,score,p:sigmoid(score),correction,increment,residual:y===null?null:y-sigmoid(score)});}
 return path;
}
export function ensembleBoostHistory(model,rows){
 const scores=rows.map(()=>model.start),y=rows.map(r=>r.y),values=[];
 const record=k=>{const p=scores.map(sigmoid),brier=metrics(y,p).brier,logloss=ensMean(scores.map((s,i)=>Math.max(s,0)+Math.log1p(Math.exp(-Math.abs(s)))-y[i]*s));values.push({k,brier,logloss});};
 record(0);for(const tree of model.trees){rows.forEach((row,i)=>scores[i]+=model.rate*ensembleTreePredict(tree,row.x));record(values.length);}
 return values;
}
