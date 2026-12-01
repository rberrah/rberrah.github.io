import {WDBC_ROWS} from './wdbc-data.mjs';
import {rng,fit,sigmoid,metrics,bins,roc,auc} from './model.mjs';
import {ensembleSplitSearch} from './ensemble.mjs';
import {auditCalibration,pairedBrierCI} from './journeys.mjs';
export const WDBC_FAMILIES=['radius','radius-texture','three','tree-2','tree-5'];
const vars={radius:[0],'radius-texture':[0,1],three:[0,1,2],leak:[0,1,2,3]};
const wMean=a=>a.reduce((s,v)=>s+v,0)/a.length;
export function wdbcSplit(seed=20261129){
 const r=rng(seed),out={train:[],validation:[],test:[]};
 for(const label of [0,1]){
 const rows=WDBC_ROWS.map((v,id)=>({id,x:v.slice(0,3),y:v[3]})).filter(v=>v.y===label);
 for(let i=rows.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];}
 const n=Math.floor(.6*rows.length),m=Math.floor(.8*rows.length);out.train.push(...rows.slice(0,n));out.validation.push(...rows.slice(n,m));out.test.push(...rows.slice(m));}
 return out;
}
export function wdbcFit(rows,family){
 if(['tree-2','tree-5'].includes(family)){const tree=wdbcTree(rows,Number(family.slice(-1))),predict=r=>wdbcTreePath(tree,r.x).p;return {family,tree,w:[],centers:[],scales:[],predict,score:r=>{const p=predict(r);return Math.log(p/(1-p));}};}
 if(!Object.hasOwn(vars,family))throw Error('family');
 // Leak demonstration intentionally copies the target into a feature; never eligible for final evaluation.
 const value=(r,i)=>i===3?r.y:r.x[i];
 const ids=vars[family],centers=ids.map(i=>wMean(rows.map(r=>value(r,i))));
 const scales=ids.map((i,j)=>Math.sqrt(wMean(rows.map(r=>(value(r,i)-centers[j])**2)))||1);
 const features=r=>[1,...ids.map((i,j)=>(value(r,i)-centers[j])/scales[j])];
 const w=fit(rows.map(features),rows.map(r=>r.y),1600),score=r=>features(r).reduce((s,v,i)=>s+v*w[i],0);
 return {family,centers,scales,w,score,predict:r=>sigmoid(score(r))};
}
function wEval(rows,predict,t=.3){const y=rows.map(r=>r.y),p=rows.map(predict);return {y,p,m:metrics(y,p,t),bins:bins(y,p,5),roc:roc(y,p)};}
export function wdbcPreview(){const {train,validation}=wdbcSplit(),p=wMean(train.map(r=>r.y));return {train,validation,baseline:wEval(validation,()=>p).m,models:WDBC_FAMILIES.map(family=>{const m=wdbcFit(train,family);return {family,tree:m.tree,w:m.w,centers:m.centers,scales:m.scales,train:wEval(train,m.predict).m,validation:wEval(validation,m.predict).m,validationCurve:wEval(validation,m.predict).roc,validationBins:wEval(validation,m.predict).bins,validationPredictions:validation.map(m.predict)};})};}
export function wdbcLeak(){const {train,validation}=wdbcSplit(),m=wdbcFit(train,'leak');return wEval(validation,m.predict).m;}
export function wdbcFinal(family,threshold=.3){
 if(!WDBC_FAMILIES.includes(family)||![.1,.3,.5,.7].includes(threshold))throw Error('protocol');
 const {train,validation,test}=wdbcSplit(),dev=[...train,...validation],model=wdbcFit(dev,family),p=wMean(dev.map(r=>r.y)),result=wEval(test,model.predict,threshold),ref=wEval(test,()=>p,threshold);
 return {...result,ref:ref.m,ci:pairedBrierCI(result.y,result.p,ref.p,1000,219),cal:auditCalibration(result.y,test.map(model.score)),family,threshold,devIds:dev.map(r=>r.id),testIds:test.map(r=>r.id),w:model.w,centers:model.centers,scales:model.scales,tree:model.tree};
}

// All exploratory statistics use the training set; common histogram edges across classes.
export function wdbcEDA(rows,feature){
 if(![0,1,2].includes(feature)||!rows.length)throw Error('feature');
 const v=rows.map(r=>r.x[feature]),lo=Math.min(...v),hi=Math.max(...v),width=(hi-lo||1)/12;
 const hist=Array.from({length:12},(_,i)=>({lo:lo+i*width,hi:lo+(i+1)*width,benign:0,malignant:0}));
 for(const r of rows)hist[Math.min(11,Math.floor((r.x[feature]-lo)/width))][r.y?'malignant':'benign']++;
 const groups=[0,1].map(y=>{const values=rows.filter(r=>r.y===y).map(r=>r.x[feature]).sort((a,b)=>a-b),mean=wMean(values);
 const q=p=>{const i=(values.length-1)*p,k=Math.floor(i);return values[k]+(values[Math.min(k+1,values.length-1)]-values[k])*(i-k);};
 return {y,n:values.length,mean,sd:Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/(values.length-1)),q1:q(.25),median:q(.5),q3:q(.75)};});
 const x=rows.map(r=>r.x[0]),mx=wMean(x),my=wMean(v),cov=x.reduce((s,z,i)=>s+(z-mx)*(v[i]-my),0),ssx=x.reduce((s,z)=>s+(z-mx)**2,0),ssy=v.reduce((s,z)=>s+(z-my)**2,0);
 return {hist,groups,correlation:cov/Math.sqrt(ssx*ssy)};
}
export function wdbcExplain(model,row){
 if(!WDBC_FAMILIES.includes(model.family))throw Error('family');
 if(model.tree)return wdbcTreePath(model.tree,row.x);
 const terms=vars[model.family].map((feature,i)=>{const raw=row.x[feature],z=(raw-model.centers[i])/model.scales[i],coefficient=model.w[i+1];return {feature,raw,center:model.centers[i],scale:model.scales[i],z,coefficient,contribution:z*coefficient};});
 const score=model.w[0]+terms.reduce((s,t)=>s+t.contribution,0);
 return {id:row.id,intercept:model.w[0],terms,score,p:sigmoid(score)};
}
export function wdbcErrorBins(y,p,threshold){
 const out=Array.from({length:10},(_,i)=>({lo:i/10,hi:(i+1)/10,tn:0,tp:0,fn:0,fp:0}));
 p.forEach((v,i)=>out[Math.min(9,Math.floor(v*10))][y[i]?(v>=threshold?'tp':'fn'):(v>=threshold?'fp':'tn')]++);
 return out;
}
// Portable offline Node/JS reproduction of the frozen fit and primary metrics.
// No dynamic code evaluation in the website; only a downloadable source string.
export function wdbcReproductionScript(family,threshold){
 if(!WDBC_FAMILIES.includes(family)||![.1,.3,.5,.7].includes(threshold))throw Error('protocol');
 return [
 '// Wisconsin Diagnostic Breast Cancer, UCI DOI 10.24432/C5DW2B, CC BY 4.0.',
 '// Adapted from scikit-learn 1.7.2, blob 979a3dcb6786a29213bec3ea3a427c514c79975b.',
 '// Teaching reanalysis: three selected features, malignant=1; not clinical validation.',
 '// Run: node aih-wisconsin-reproduction.mjs (no dependencies).',
 'const WDBC_ROWS='+JSON.stringify(WDBC_ROWS)+';',
 'const vars='+JSON.stringify(vars)+';',
 'const WDBC_FAMILIES='+JSON.stringify(WDBC_FAMILIES)+';',
 'const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);',
 'const sigmoid='+sigmoid.toString()+';',
 'const wMean='+wMean.toString()+';',
 'const ensMean=wMean;',
 ...[ensembleSplitSearch,wdbcTree,wdbcTreePath].map(f=>f.toString()),
 ...[rng,fit,auc,metrics,wdbcSplit,wdbcFit].map(f=>f.toString()),
 'const {train,validation,test}=wdbcSplit(20261129);',
 'const family='+JSON.stringify(family)+',threshold='+threshold+';',
 'const dev=[...train,...validation],m=wdbcFit(dev,family),y=test.map(r=>r.y),p=test.map(m.predict);',
 'const ref=wMean(dev.map(r=>r.y));',
 'console.log(JSON.stringify({family,threshold,n:test.length,centers:m.centers,scales:m.scales,coefficients:m.w,tree:m.tree,metrics:metrics(y,p,threshold),baseline:metrics(y,y.map(()=>ref),threshold)},null,2));',
 '// Calibration and bootstrap are in the separate JSON report; this script reproduces fit and primary metrics.'
 ].join('\n');
}

/** Validation-only decision trade-off. Hypothetical costs, not clinical utility. */
export function wdbcThresholdTradeoff(y,p){
 if(!Array.isArray(y)||!Array.isArray(p)||!y.length||y.length!==p.length||!y.every(v=>v===0||v===1)||!p.every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw new RangeError('Invalid validation predictions');
 return [.1,.3,.5,.7].map(threshold=>{
  let tp=0,tn=0,fp=0,fn=0;
  y.forEach((v,i)=>{if(v===1){if(p[i]>=threshold)tp++;else fn++;}else if(p[i]>=threshold)fp++;else tn++;});
  return {threshold,tp,tn,fp,fn,sensitivity:tp+fn?tp/(tp+fn):null,specificity:tn+fp?tn/(tn+fp):null,equalCost:fp+fn,missCost5:fp+5*fn};
 });
}

// Greedy CART on all three original features; minimum leaf 12, add-one smoothing.
// Split search is the same exact SSE/Gini-equivalent search as the ensemble workshop.
export function wdbcTree(rows,depth){
 const n=rows.length,positive=rows.reduce((s,r)=>s+r.y,0),p=(positive+1)/(n+2),node={n,positive,p};
 if(depth===0||n<24)return node;
 const {best,gain}=ensembleSplitSearch(rows,[0,1,2],12);
 if(!best)return node;
 const left=rows.filter(r=>r.x[best.j]<=best.cut),right=rows.filter(r=>r.x[best.j]>best.cut);
 return {...node,...best,gain,left:wdbcTree(left,depth-1),right:wdbcTree(right,depth-1)};
}
export function wdbcTreePath(tree,x){
 const path=[];let node=tree;
 while(node.left){const left=x[node.j]<=node.cut;path.push({feature:node.j,raw:x[node.j],cut:node.cut,left,n:node.n,positive:node.positive,gain:node.gain});node=left?node.left:node.right;}
 return {path,n:node.n,positive:node.positive,p:node.p};
}
