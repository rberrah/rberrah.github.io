// Bounded symbolic dictionary search, all quantities dimensionless.
const symRng=seed=>{let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);};
export const SYMBOLIC_SEED=20261128;
const symTerms=[['x',x=>x,1],['x²',x=>x*x,2],['x³',x=>x*x*x,3],['√x',Math.sqrt,2],['log(1+x)',Math.log1p,3],['x/(0.5+x)',x=>x/(.5+x),4],['x/(1+x)',x=>x/(1+x),3],['x/(2+x)',x=>x/(2+x),4],['exp(−x)',x=>Math.exp(-x),3],['exp(−2x)',x=>Math.exp(-2*x),4]];
export const symbolicTruth=(x,law)=>law==='saturation'?.3+2*x/(1+x):law==='quadratic'?.2+.8*x-.1*x*x:law==='outside'?.3+1.5/(1+Math.exp(-4*(x-1))):NaN;
export function symbolicData({seed=SYMBOLIC_SEED,law='saturation',noise=.05,n=60}={}){
 if(!Number.isInteger(seed)||!['saturation','quadratic','outside'].includes(law)||![0,.05,.2].includes(noise)||![20,60,120].includes(n))throw new RangeError('Invalid scenario');
 const r=symRng(seed),normal=()=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r());let id=0;
 const make=(count,lo,hi)=>Array.from({length:count},()=>{const x=lo+(hi-lo)*r();return {id:id++,x,y:symbolicTruth(x,law)+noise*normal()};});
 const test=make(200,0,2),extra=make(200,2,6),validation=make(60,0,2),train=make(n,0,2);return {train,validation,test,extra};
}
const symDot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function symbolicFit(rows,terms){
 // Modified Gram-Schmidt QR; reject near-rank-deficient designs.
 const columns=[rows.map(()=>1),...terms.map(j=>rows.map(r=>symTerms[j][1](r.x)))],q=[],R=columns.map(()=>columns.map(()=>0));
 for(let j=0;j<columns.length;j++){let v=columns[j].slice();for(let i=0;i<j;i++){R[i][j]=symDot(q[i],v);v=v.map((x,k)=>x-R[i][j]*q[i][k]);}R[j][j]=Math.hypot(...v);if(R[j][j]<1e-9)throw new Error('Rank deficient');q.push(v.map(x=>x/R[j][j]));}
 const y=rows.map(r=>r.y),w=columns.map(()=>0);for(let j=w.length-1;j>=0;j--){w[j]=(symDot(q[j],y)-w.slice(j+1).reduce((s,v,i)=>s+v*R[j][j+1+i],0))/R[j][j];}return w;
}
export const symbolicPredict=(candidate,x)=>candidate.w[0]+candidate.terms.reduce((s,j,i)=>s+candidate.w[i+1]*symTerms[j][1](x),0);
export const symbolicRMSE=(candidate,rows)=>Math.sqrt(rows.reduce((s,r)=>s+(symbolicPredict(candidate,r.x)-r.y)**2,0)/rows.length);
export function symbolicSearch(settings={}){
 const data=symbolicData(settings),sets=[[]];for(let i=0;i<symTerms.length;i++){sets.push([i]);for(let j=i+1;j<symTerms.length;j++)sets.push([i,j]);}
 const rows=sets.map(terms=>{const c={id:terms.join(',')||'constant',terms,w:symbolicFit(data.train,terms),complexity:1+terms.reduce((s,j)=>s+2+symTerms[j][2],0),expression:terms.map(j=>symTerms[j][0]).join(' + ')||'constant'};return {...c,trainRMSE:symbolicRMSE(c,data.train),validationRMSE:symbolicRMSE(c,data.validation)};});
 const pareto=rows.filter(a=>!rows.some(b=>b.complexity<=a.complexity&&b.validationRMSE<=a.validationRMSE&&(b.complexity<a.complexity||b.validationRMSE<a.validationRMSE))).sort((a,b)=>a.complexity-b.complexity||a.validationRMSE-b.validationRMSE);
 return {data,rows,pareto};
}
export function symbolicSelect(search,penalty=.005){if(![0,.001,.005,.02,.1].includes(penalty))throw new RangeError('Invalid penalty');return search.rows.slice().sort((a,b)=>a.validationRMSE+penalty*a.complexity-b.validationRMSE-penalty*b.complexity||a.complexity-b.complexity||a.id.localeCompare(b.id))[0];}
export function symbolicEvaluate(search,id){const c=search.rows.find(r=>r.id===id);if(!c)throw new RangeError('Unknown candidate');return {candidate:c,testRMSE:symbolicRMSE(c,search.data.test),extraRMSE:symbolicRMSE(c,search.data.extra),baselineRMSE:symbolicRMSE(search.rows[0],search.data.test)};}
