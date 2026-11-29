// M04: synthetic paired measurements, not clinical data.
export const seed=42;
export const defaults=Object.freeze({bias:0,noise:2,loss:0,spread:40});
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
const ss=x=>{const m=mean(x);return x.reduce((s,v)=>s+(v-m)**2,0)};
export function simulate({bias,noise,loss,spread},n=60){
 if(![bias,noise,loss,spread].every(Number.isFinite)||Math.abs(bias)>20||noise<0||noise>8||loss<0||loss>30||spread<5||spread>60||!Number.isInteger(n)||n<3||n>1000)throw new RangeError('Invalid simulation');
 let state=seed;const u=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)+.5)/4294967296;
 const z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
 const pairs=Array.from({length:n},(_,i)=>{const truth=50+spread*(i/(n-1)-.5);return [truth+noise*z(),truth*(1-loss/100)+bias+noise*z()]});
 const qc=Array.from({length:20},()=>50+noise*z());
 return {pairs,qc};
}
export function agreement(pairs){
 if(!Array.isArray(pairs)||pairs.length<3||pairs.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))throw new RangeError('Invalid pairs');
 const n=pairs.length,a=pairs.map(p=>p[0]),b=pairs.map(p=>p[1]),d=pairs.map(([x,y])=>y-x),m=pairs.map(([x,y])=>(x+y)/2),ma=mean(a),mb=mean(b),g=(ma+mb)/2;
 const bias=mean(d),sd=Math.sqrt(ss(d)/(n-1)),den=Math.sqrt(ss(a)*ss(b));
 const r=den>0?pairs.reduce((s,[x,y])=>s+(x-ma)*(y-mb),0)/den:null;
 const msr=2*ss(m)/(n-1),msc=n*((ma-g)**2+(mb-g)**2),mse=ss(d)/(2*(n-1));
 const iden=msr+mse+2*(msc-mse)/n;
 return {bias,sd,lower:bias-1.96*sd,upper:bias+1.96*sd,r,icc:iden>0?(msr-mse)/iden:null,points:m.map((x,i)=>[x,d[i]])};
}
export function cv(qc){
 if(!Array.isArray(qc)||qc.length<2||!qc.every(Number.isFinite)||mean(qc)<=0)throw new RangeError('Invalid QC');
 return 100*Math.sqrt(ss(qc)/(qc.length-1))/mean(qc);
}
