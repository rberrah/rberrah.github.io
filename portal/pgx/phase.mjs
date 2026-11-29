// Educational enumeration only: no sequence, patient calls, allele inference or clinical use.
export const phaseEvidence=Object.freeze({kind:'synthetic',scope:'Two fictitious binary markers; separate selected CYP2D6 copy-number ambiguity example',generator:'phase.mjs v1 deterministic enumeration',seed:42,limitations:{fr:'Marqueurs fictifs, catalogue non clinique, pas de fréquences ni de probabilités ; exemple de copies documenté séparément.',en:'Fictional markers, nonclinical catalogue, no frequencies or probabilities; copy example documented separately.'}});
export function phasePairs(a,b){
  if(![a,b].every(x=>Number.isInteger(x)&&x>=0&&x<=2))throw new RangeError('marker counts');
  const h=['00','01','10','11'],out=[];
  for(let i=0;i<h.length;i++)for(let j=i;j<h.length;j++){
    const p=[h[i],h[j]];
    if(Number(p[0][0])+Number(p[1][0])===a&&Number(p[0][1])+Number(p[1][1])===b)out.push(p);
  }
  return out;
}
export function copyCandidates(assignment='unknown'){
  if(!['unknown','functional','nonfunctional'].includes(assignment))throw new RangeError('copy assignment');
  const candidates=[{assignment:'functional',diplotype:'*2×2/*4',score:2},{assignment:'nonfunctional',diplotype:'*2/*4×2',score:1}];
  return candidates.filter(x=>assignment==='unknown'||x.assignment===assignment);
}
