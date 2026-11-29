// Fictional repeated biomarker; deterministic common random numbers across settings.
export const longitudinalDefaults=Object.freeze({response:15,biological:8,analytical:4,missing:25,informative:0,seed:42});
export const visits=Object.freeze([0,7,14,28,56]);
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return (s+.5)/4294967296}}
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
export function longitudinal(p=longitudinalDefaults){
 for(const [k,lo,hi] of [['response',0,30],['biological',0,20],['analytical',0,15],['missing',0,60],['informative',-1,1],['seed',1,2147483647]])if(!Number.isFinite(p[k])||p[k]<lo||p[k]>hi||(k==='seed'&&!Number.isInteger(p[k])))throw new RangeError(k);
 const u=rng(p.seed),normal=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
 const people=Array.from({length:80},(_,i)=>{const base=normal(),slope=normal();let alive=true;const rows=visits.map((day,j)=>{const progress=1-Math.exp(-day/21),latent=60+p.biological*base+(-p.response+p.biological*slope)*progress,measured=latent+p.analytical*normal(),draw=u();
 // Discrete-time monotone dropout; missing is nominal cumulative MCAR risk by final visit.
 const hazard=1-Math.pow(1-p.missing/100,1/4);const weight=Math.exp(p.informative*(base+slope*progress)/2);const adjusted=1-Math.pow(1-hazard,weight);
 if(j>0&&draw<adjusted)alive=false;
 return {day,latent,measured,observed:alive};});return {id:i+1,rows};});
 const summary=visits.map((day,j)=>{const rows=people.map(a=>a.rows[j]),observed=people.filter(a=>a.rows[j].observed);return {day,n:observed.length,latent:mean(rows.map(r=>r.latent)),full:mean(rows.map(r=>r.measured)),available:mean(observed.map(a=>a.rows[j].measured)),paired:mean(observed.map(a=>a.rows[j].measured-a.rows[0].measured)),trueChange:mean(people.map(a=>a.rows[j].latent-a.rows[0].latent)),fullChange:mean(people.map(a=>a.rows[j].measured-a.rows[0].measured))};});
 return {people,summary};
}
