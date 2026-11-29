// Unit-variance Gaussian null and block-factor alternatives; sample covariance.
export const RMT_SEED=20261128;
const rmtRng=seed=>{let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);};
export function rmtData({n=40,p=20,factors=2,loading=.6,seed=RMT_SEED}={}){
 if(!Number.isInteger(n)||n<2||!Number.isInteger(p)||p<1||!Number.isInteger(factors)||factors<0||factors>Math.floor(p/4)||!Number.isFinite(loading)||loading<0||loading>1||!Number.isInteger(seed))throw new RangeError('Invalid scenario');
 const r=rmtRng(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());
 return Array.from({length:n},()=>{const f=Array.from({length:Math.floor(p/4)},normal);return Array.from({length:p},(_,j)=>{const e=normal(),b=Math.floor(j/4);return b<factors?Math.sqrt(loading)*f[b]+Math.sqrt(1-loading)*e:e;});});
}
export function rmtCovariance(X){
 if(X.length<2||!X[0]?.length||X.some(r=>r.length!==X[0].length||r.some(v=>!Number.isFinite(v))))throw new RangeError('Invalid matrix');
 const n=X.length,p=X[0].length,mean=Array.from({length:p},(_,j)=>X.reduce((s,r)=>s+r[j],0)/n),Z=X.map(r=>r.map((v,j)=>v-mean[j]));
 return Array.from({length:p},(_,i)=>Array.from({length:p},(_,j)=>Z.reduce((s,r)=>s+r[i]*r[j],0)/(n-1)));
}
export function rmtEigen(M){
 const p=M.length;if(!p||M.some((r,i)=>r.length!==p||r.some((v,j)=>!Number.isFinite(v)||Math.abs(v-M[j][i])>1e-9)))throw new RangeError('Expected symmetric matrix');
 const A=M.map(r=>r.slice()),tol=1e-12*Math.max(1,...A.map((r,i)=>Math.abs(r[i])));let converged=false;
 for(let sweep=0;sweep<80;sweep++){
  let max=0;for(let i=0;i<p;i++)for(let j=i+1;j<p;j++)max=Math.max(max,Math.abs(A[i][j]));if(max<=tol){converged=true;break;}
  for(let i=0;i<p;i++)for(let j=i+1;j<p;j++){const b=A[i][j];if(Math.abs(b)<=tol)continue;const a=A[i][i],d=A[j][j],tau=(d-a)/(2*b),t=(tau>=0?1:-1)/(Math.abs(tau)+Math.hypot(1,tau)),c=1/Math.hypot(1,t),s=t*c;
   for(let k=0;k<p;k++)if(k!==i&&k!==j){const u=A[k][i],v=A[k][j];A[k][i]=A[i][k]=c*u-s*v;A[k][j]=A[j][k]=s*u+c*v;}
   A[i][i]=a-t*b;A[j][j]=d+t*b;A[i][j]=A[j][i]=0;
  }
 }
 if(!converged)throw new Error('Jacobi convergence failed');return A.map((r,i)=>r[i]).sort((a,b)=>b-a);
}
export function rmtReference(n,p){const q=p/(n-1);return {q,lower:(1-Math.sqrt(q))**2,upper:(1+Math.sqrt(q))**2,zeroMass:Math.max(0,1-1/q)};}
export function rmtExperiment(settings={}){
 const o={n:40,p:20,factors:2,loading:.6,seed:RMT_SEED,...settings},X=rmtData(o),reference=rmtReference(o.n,o.p),eigenvalues=rmtEigen(rmtCovariance(X)),trace=eigenvalues.reduce((s,v)=>s+v,0);
 return {reference,eigenvalues,above:eigenvalues.filter(v=>v>reference.upper).length,zero:eigenvalues.filter(v=>Math.abs(v)<1e-9).length,explained:eigenvalues.map(v=>trace>0?Math.max(0,v)/trace:null)};
}
export function rmtNull({n=40,p=20,seed=RMT_SEED,reps=40}={}){
 if(!Number.isInteger(reps)||reps<1||reps>200)throw new RangeError('Invalid repetitions');const upper=rmtReference(n,p).upper,maxima=Array.from({length:reps},(_,i)=>rmtExperiment({n,p,factors:0,seed:(seed+100003+7919*i)>>>0}).eigenvalues[0]);
 return {reps,maxima,exceed:maxima.filter(v=>v>upper).length};
}
