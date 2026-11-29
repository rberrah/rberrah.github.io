// AIH synthetic regression v0.1.0; no clinical measurements.
export const REGRESSION_SEED=20261128;
export const truth=x=>0.4+1.2*x-0.8*x*x;
export function regBasis(x,d){const a=[1];if(d>0)a.push(x);for(let j=2;j<=d;j++)a.push(2*x*a[j-1]-a[j-2]);return a;}
export function regData({seed=REGRESSION_SEED,n=16,noise=.5}={}){
 if(!Number.isInteger(seed)||!Number.isInteger(n)||n<12||n>500||!Number.isFinite(noise)||noise<0||noise>2)throw new RangeError('Invalid data settings');
 let s=seed>>>0;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
 const normal=()=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());
 const make=(count,offset)=>Array.from({length:count},(_,i)=>{const x=-1+2*r();return {id:offset+i,x,y:truth(x)+noise*normal()};});
 // Test generated first so changing training size does not change test sample.
 const test=make(500,1000),train=make(n,0);return {train,test};
}
export function ridgeFit(rows,degree,lambda){
 if(!Number.isInteger(degree)||degree<1||degree>10||rows.length<=degree||!Number.isFinite(lambda)||lambda<0)throw new RangeError('Invalid fit settings');
 const p=degree+1,A=Array.from({length:p},()=>Array(p+1).fill(0));
 for(const row of rows){const a=regBasis(row.x,degree);for(let j=0;j<p;j++){for(let k=0;k<p;k++)A[j][k]+=a[j]*a[k]/rows.length;A[j][p]+=a[j]*row.y/rows.length;}}
 for(let j=1;j<p;j++)A[j][j]+=lambda;
 // Pivoted elimination, small bounded system; reject numerically singular fits.
 for(let j=0;j<p;j++){let k=j;for(let i=j+1;i<p;i++)if(Math.abs(A[i][j])>Math.abs(A[k][j]))k=i;[A[j],A[k]]=[A[k],A[j]];if(Math.abs(A[j][j])<1e-12)throw new RangeError('Singular fit');const v=A[j][j];for(let q=j;q<=p;q++)A[j][q]/=v;for(let i=0;i<p;i++)if(i!==j){const f=A[i][j];for(let q=j;q<=p;q++)A[i][q]-=f*A[j][q];}}
 return A.map(a=>a[p]);
}
export function regPredict(w,x){return regBasis(x,w.length-1).reduce((s,v,i)=>s+v*w[i],0);}
export function regRMSE(rows,predict){return Math.sqrt(rows.reduce((s,r)=>s+(r.y-predict(r.x))**2,0)/rows.length);}
export function regressionExperiment({seed=REGRESSION_SEED,n=16,noise=.5,degree=2,lambda=0}={}){
 const {train,test}=regData({seed,n,noise});const w=ridgeFit(train,degree,lambda),predict=x=>regPredict(w,x),mean=train.reduce((s,r)=>s+r.y,0)/train.length;
 const curve=Array.from({length:201},(_,i)=>{const x=-1+i/100;return {x,y:predict(x),truth:truth(x)};});
 return {train,test,w,curve,trainRMSE:regRMSE(train,predict),testRMSE:regRMSE(test,predict),baselineRMSE:regRMSE(test,()=>mean),norm:Math.hypot(...w.slice(1))};
}
