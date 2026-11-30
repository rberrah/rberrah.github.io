// Original educational model, no patient records. EuBIVAS source: doi:10.1373/clinchem.2017.275115. Serial FIT: doi:10.1111/codi.16240 Table 2.
export function changeWindow(cvi,cva,first,second){
 if(![cvi,cva,first,second].every(Number.isFinite)||cvi<0||cvi>30||cva<0||cva>30||first<=0||second<=0)throw RangeError('parameters');
 const vBio=Math.log1p((cvi/100)**2),vAssay=Math.log1p((cva/100)**2),width=1.959963984540054*Math.sqrt(2*(vBio+vAssay)),lower=Math.exp(-width),upper=Math.exp(width),ratio=second/first;
 return {ratio,lower,upper,low:first*lower,high:first*upper,vBio,vAssay,outside:ratio<lower||ratio>upper};
}
export const serialRows=Object.freeze([{"first":false,"second":false,"n":3487,"crc":3},{"first":true,"second":false,"n":944,"crc":4},{"first":false,"second":true,"n":704,"crc":10},{"first":true,"second":true,"n":626,"crc":25}].map(Object.freeze));
export function serialSummary(rule){
 const rules={first:r=>r.first,second:r=>r.second,either:r=>r.first||r.second,both:r=>r.first&&r.second};
 if(!Object.hasOwn(rules,rule))throw RangeError('rule');
 const selected=serialRows.filter(rules[rule]),n=serialRows.reduce((s,r)=>s+r.n,0),crc=serialRows.reduce((s,r)=>s+r.crc,0),positive=selected.reduce((s,r)=>s+r.n,0),detected=selected.reduce((s,r)=>s+r.crc,0);
 return {n,crc,positive,detected,negative:n-positive,crcNegative:crc-detected,discordant:serialRows.filter(r=>r.first!==r.second).reduce((s,r)=>s+r.n,0)};
}
