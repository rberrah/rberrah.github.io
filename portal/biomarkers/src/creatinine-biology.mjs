// Original teaching model, not patient-level or fitted data.
// Mass balance inspired by Waikar & Bonventre, doi:10.1681/ASN.2008070669.
// Concentration in µmol/L, time in hours, production in µmol/h, clearance L/h.
export const baseline=Object.freeze({production:576,filtration:6, secretion:.6,volume:42});
export const defaults=Object.freeze({production:100,filtration:100,secretion:100,volume:42,loss:0,bias:0,time:24});
export function creatinine(p={}){
 const x={...defaults,...p};
 for(const [k,lo,hi] of [['production',50,150],['filtration',10,150],['secretion',0,150],['volume',25,65],['loss',0,30],['bias',-15,15],['time',0,72]])if(!Number.isFinite(x[k])||x[k]<lo||x[k]>hi)throw new RangeError(k);
 // All scenarios start from the same reference concentration; V is constant within a scenario.
 const c0=baseline.production/(baseline.filtration+baseline.secretion);
 const generation=baseline.production*x.production/100, filtration=baseline.filtration*x.filtration/100, secretion=baseline.secretion*x.secretion/100,clearance=filtration+secretion;
 const equilibrium=generation/clearance,halfLife=Math.log(2)*x.volume/clearance;
 const at=t=>{if(!Number.isFinite(t)||t<0)throw new RangeError('time');const biological=equilibrium+(c0-equilibrium)*Math.exp(-clearance*t/x.volume);return {t,biological,measured:biological*(1-x.loss/100)+x.bias}};
 const point=at(x.time);
 return {p:x,c0,generation,filtration,secretion,clearance,equilibrium,halfLife,point,at,curve:Array.from({length:145},(_,i)=>at(i/2)),reference: c0};
}
export function signal(concentration,loss=0,offset=0){
 if(![concentration,loss,offset].every(Number.isFinite)||concentration<0||concentration>2000||loss<0||loss>30||offset< -15||offset>15)throw new RangeError('signal');
 // Arbitrary linear calibration; loss is fraction of dye signal, not a drug dose-response.
 const slope=.004,blank=.02,ideal=blank+slope*concentration,observed=blank+slope*(concentration*(1-loss/100)+offset);
 return {ideal,observed,reported:(observed-blank)/slope,reference:concentration,bias:concentration>0?100*((observed-blank)/slope-concentration)/concentration:null};
}
