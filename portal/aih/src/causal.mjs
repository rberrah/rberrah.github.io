import {rng} from './model.mjs';
export const CAUSAL_SEED=20261128;
const cmean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
export function causalData({seed=CAUSAL_SEED,n=1000,strength=.6,effect=-.08}={}){
 if(!Number.isInteger(seed)||!Number.isInteger(n)||n<1||n>10000||!Number.isFinite(strength)||strength<0||strength>1||![-.08,0,.08].includes(effect))throw new RangeError('Invalid causal scenario');
 const r=rng(seed);return Array.from({length:n},(_,id)=>{const u=+(r()<.5),e=.5+(2*u-1)*strength/2,p0=.1+.5*u,p1=p0+effect,a=+(r()<e),v=r(),y0=+(v<p0),y1=+(v<p1);return {id,u,a,y:a?y1:y0,y0,y1,e};});
}
export function causalEstimate(rows,{observed=true,structuralOverlap=true}={}){
 if(!rows.length)throw new RangeError('Empty sample');
 const n=rows.length,groups=[0,1].map(u=>{const g=rows.filter(r=>r.u===u),t=g.filter(r=>r.a),c=g.filter(r=>!r.a);return {u,n:g.length,n1:t.length,n0:c.length,e:g.length?t.length/g.length:null,r1:cmean(t.map(r=>r.y)),r0:cmean(c.map(r=>r.y))};});
 const t=rows.filter(r=>r.a),c=rows.filter(r=>!r.a),naive=t.length&&c.length?cmean(t.map(r=>r.y))-cmean(c.map(r=>r.y)):null;
 const status=!observed?'unmeasured':!structuralOverlap?'structural':groups.some(g=>!g.n1||!g.n0)?'empty-cell':'ok';
 if(status!=='ok')return {groups,naive,status,standardized:null,ipw:null,ess:null,maxWeight:null};
 const standardized=groups.reduce((s,g)=>s+g.n/n*(g.r1-g.r0),0),weights=rows.map(r=>1/(r.a?groups[r.u].e:1-groups[r.u].e));
 const ipw=rows.reduce((s,r,i)=>s+(r.a?1:-1)*r.y*weights[i],0)/n;
 const ess=[0,1].map(a=>{const w=weights.filter((_,i)=>rows[i].a===a);return w.reduce((s,v)=>s+v,0)**2/w.reduce((s,v)=>s+v*v,0)});
 return {groups,naive,status,standardized,ipw,ess,maxWeight:Math.max(...weights)};
}
export function causalExperiment(options={}){
 const rows=causalData(options),effect=options.effect??-.08,strength=options.strength??.6,observed=options.observed??true;
 return {rows,truth:effect,finiteTruth:cmean(rows.map(r=>r.y1-r.y0)),...causalEstimate(rows,{observed,structuralOverlap:strength<1}),strength,observed};
}
