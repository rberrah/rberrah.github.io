// Hypothetical sample-chain model, NOT fitted FIT data or a clinical prediction.
// C0 represents Hb concentration in a fictional homogenized stool at collection.
// Median recovery = sampling fraction * exp(-log(2)*delay/halfLife)*assay recovery.
// Multiplicative independent log errors, zero mean on log scale; no disease labels.
import {cdf} from './diagnostic.mjs';
export const defaults=Object.freeze({hb:15,sampling:100,delay:1,halfLife:4,recovery:100,sampleCV:30,assayCV:8,threshold:10});
export const limits=Object.freeze({hb:[2,100,1],sampling:[50,150,10],delay:[0,7,1],halfLife:[1,10,1],recovery:[60,120,10],sampleCV:[0,60,5],assayCV:[0,20,1],threshold:[5,30,1]});
export function sampleChain(input={}){
 const p={...defaults,...input};for(const [k,[lo,hi]] of Object.entries(limits))if(!Number.isFinite(p[k])||p[k]<lo||p[k]>hi)throw RangeError(k);
 const remaining=Math.exp(-Math.LN2*p.delay/p.halfLife),sample=p.hb*p.sampling/100,stored=sample*remaining,median=stored*p.recovery/100;
 const sigma=Math.sqrt(Math.log1p((p.sampleCV/100)**2)+Math.log1p((p.assayCV/100)**2));
 const probability=(hb,delay=p.delay)=>{const m=hb*p.sampling/100*Math.exp(-Math.LN2*delay/p.halfLife)*p.recovery/100;return sigma===0?+(m>=p.threshold):cdf(Math.log(m/p.threshold)/sigma)};
 return {p,sample,stored,median,remaining,sigma,positive:probability(p.hb),q05:median*Math.exp(-1.6448536269514722*sigma),q95:median*Math.exp(1.6448536269514722*sigma),decay:Array.from({length:71},(_,i)=>({day:i/10,hb:sample*Math.exp(-Math.LN2*(i/10)/p.halfLife)*p.recovery/100})),curve:sigma===0?(()=>{const cross=p.threshold/(p.sampling/100*remaining*p.recovery/100);return cross>100?[{hb:0,p:0},{hb:100,p:0}]:[{hb:0,p:0},{hb:cross,p:0},{hb:cross,p:1},{hb:100,p:1}]})():[{hb:0,p:0},...Array.from({length:100},(_,i)=>({hb:i+1,p:probability(i+1)}))]};
}
