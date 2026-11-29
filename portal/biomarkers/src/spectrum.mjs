// Idealized deconvoluted mass spectrum; no fitted or measured clinical data.
export const spectrumDefaults=Object.freeze({composition:50,dilution:100,loss:0,width:20});
export const centers=Object.freeze([66450,66570,67600]);
export const masses=Object.freeze(Array.from({length:401},(_,i)=>66000+5*i));
function profile(width){return centers.map(mu=>{const v=masses.map(m=>Math.exp(-.5*((m-mu)/width)**2)),sum=v.reduce((a,b)=>a+b,0);return v.map(x=>x/sum)})}
export function spectrum(p={...spectrumDefaults}){
 for(const [k,min,max] of [['composition',0,100],['dilution',20,100],['loss',0,100],['width',10,80]])if(!Number.isFinite(p[k])||p[k]<min||p[k]>max)throw new RangeError(k);
 const t=p.composition/100,d=p.dilution/100,h=1-p.loss/100;
 const latent=[70-40*t,25+10*t,5+30*t];
 const instrument=(areas,width)=>{const total=areas.reduce((a,b)=>a+b,0),fractions=areas.map(a=>a/total),shapes=profile(width);const raw=masses.map((_,i)=>areas.reduce((s,a,j)=>s+a*shapes[j][i],0));return {areas,total,fractions,raw,tic:raw.map(x=>x/total),ratio:areas[2]/areas[0]}};
 return {latent,a:instrument(latent,20),b:instrument(latent.map((a,i)=>a*d*(i===2?h:1)),p.width)};
}
