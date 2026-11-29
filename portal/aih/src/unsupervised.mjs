const unsRng=seed=>{let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);};
export const UNS_SEED=20261128;
const unsMean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const unsDot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unsDist=(a,b)=>a.reduce((s,v,i)=>s+(v-b[i])**2,0);
export function unsData({seed=UNS_SEED,separation=3,scale=20}={}){
 if(!Number.isInteger(seed)||![0,1.5,3].includes(separation)||![1,5,20].includes(scale))throw new RangeError('Invalid data settings');
 const r=unsRng(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());let id=0;
 const make=n=>Array.from({length:3*n},(_,i)=>{const g=i%3,z=normal(),e=normal();return {id:id++,g,x:[separation*(g-1)+.65*z,scale*(.15*separation*(g-1)+.4*z+.8*e)]};});
 return {train:make(60),test:make(40)};
}
export function unsPreprocess(X,standardize=true){
 if(X.length<2||X.some(x=>x.length!==2||x.some(v=>!Number.isFinite(v))))throw new RangeError('Expected finite 2D data');
 const mean=[0,1].map(j=>unsMean(X.map(x=>x[j]))),sd=mean.map((m,j)=>Math.sqrt(unsMean(X.map(x=>(x[j]-m)**2))));
 return {mean,scale:sd.map(s=>standardize&&s>1e-12?s:1)};
}
export const unsTransform=(x,p)=>x.map((v,j)=>(v-p.mean[j])/p.scale[j]);
export function unsPca(X){
 const center=unsPreprocess(X,false).mean,Z=X.map(x=>x.map((v,j)=>v-center[j]));
 const a=unsMean(Z.map(x=>x[0]**2)),b=unsMean(Z.map(x=>x[0]*x[1])),d=unsMean(Z.map(x=>x[1]**2)),gap=Math.hypot(a-d,2*b),angle=.5*Math.atan2(2*b,a-d),v=[Math.cos(angle),Math.sin(angle)],eigenvalues=[(a+d+gap)/2,Math.max(0,(a+d-gap)/2)];
 return {center,vectors:[v,[-v[1],v[0]]],eigenvalues,explained:a+d>0?eigenvalues[0]/(a+d):null};
}
export const unsProject=(x,p)=>p.vectors.map(v=>unsDot(x.map((a,j)=>a-p.center[j]),v));
export function unsAssign(X,centers){return X.map(x=>centers.reduce((best,c,i)=>unsDist(x,c)<unsDist(x,centers[best])?i:best,0));}
export function unsKmeans(X,k,seed){
 if(!Number.isInteger(k)||k<1||k>X.length||!Number.isInteger(seed))throw new RangeError('Invalid clustering settings');
 const r=unsRng(seed),ids=X.map((_,i)=>i);for(let i=ids.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
 let centers=ids.slice(0,k).map(i=>X[i].slice()),history=[],previous=null,converged=false;
 for(let it=0;it<100;it++){const labels=unsAssign(X,centers);history.push(X.reduce((s,x,i)=>s+unsDist(x,centers[labels[i]]),0));if(previous&&labels.every((v,i)=>v===previous[i])){converged=true;break;}previous=labels;
  centers=centers.map((c,j)=>{const group=X.filter((_,i)=>labels[i]===j);return group.length?[0,1].map(d=>unsMean(group.map(x=>x[d]))):c;});}
 const labels=unsAssign(X,centers),inertia=X.reduce((s,x,i)=>s+unsDist(x,centers[labels[i]]),0);return {centers,labels,inertia,history,converged,occupied:new Set(labels).size};
}
export function unsARI(a,b){
 if(a.length!==b.length||a.length<2)throw new RangeError('Invalid partitions');const pairs=n=>n*(n-1)/2,counts=x=>{const m=new Map();for(const v of x)m.set(v,(m.get(v)||0)+1);return [...m.values()].reduce((s,n)=>s+pairs(n),0);};
 const A=counts(a),B=counts(b),AB=counts(a.map((v,i)=>JSON.stringify([v,b[i]]))),expected=A*B/pairs(a.length),den=(A+B)/2-expected;return Math.abs(den)<1e-12?1:(AB-expected)/den;
}
export function unsExperiment({seed=UNS_SEED,separation=3,scale=20,standardize=true,k=3,start=42}={}){
 const data=unsData({seed,separation,scale}),prep=unsPreprocess(data.train.map(r=>r.x),standardize),train=data.train.map(r=>unsTransform(r.x,prep)),test=data.test.map(r=>unsTransform(r.x,prep)),pca=unsPca(train),fit=unsKmeans(train,k,start),labels=unsAssign(test,fit.centers),stabilityStarts=[42,11,29,71,123].filter(s=>s!==start).slice(0,4),stability=stabilityStarts.map(s=>unsARI(labels,unsAssign(test,unsKmeans(train,k,s).centers)));
 return {data,prep,pca,fit,labels,stabilityStarts,stability,meanStability:unsMean(stability),truthARI:unsARI(labels,data.test.map(r=>r.g)),scores:test.map(x=>unsProject(x,pca))};
}
