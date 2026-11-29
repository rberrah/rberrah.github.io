// PGx Explain v1 — synthetic, linear IV parent-drug model; not clinical.
export const diplotypes = Object.freeze([
  {id:'pm',name:'*4/*4',score:0}, {id:'im',name:'*1/*4',score:1},
  {id:'nm',name:'*1/*1',score:2}, {id:'um',name:'*1×2/*1',score:3}
].map(Object.freeze));
export const evidence = Object.freeze({kind:'synthetic',scope:'Hypothetical CYP2D6-dependent parent drug; fixed IV input',generator:'model.mjs v1 / scenario(seed)',seed:42,limitations:{fr:'Score normalisé et multiplicateur fictifs, clairance linéaire et volume fixe ; aucune prédiction clinique.',en:'Toy score normalization and multiplier, linear clearance and fixed volume; no clinical prediction.'}});
export function phenotype(score){
  if(!Number.isFinite(score)||score<0) throw new RangeError('score');
  return score===0?'pm':score<1.25?'im':score<=2.25?'nm':'um';
}
export function simulate({score=2,modifier=1,fm=.8}={}){
  if(![score,modifier,fm].every(Number.isFinite)||score<0||score>3||modifier<0||modifier>1||fm<0||fm>.95) throw new RangeError('simulation domain');
  const basal=score/2, activity=basal*modifier;
  const clCyp=10*fm*activity, clOther=10*(1-fm), cl=clCyp+clOther;
  const clBasal=10*(1-fm+fm*basal), aucRatio=10/cl, withinRatio=clBasal/cl;
  return {basal,activity,clCyp,clOther,cl,clBasal,aucRatio,withinRatio,halfLife:Math.LN2*50/cl};
}
export function curve(cl,t){
  if(!Number.isFinite(cl)||cl<=0||!Number.isFinite(t)||t<0)throw new RangeError('curve domain');
  return Math.exp(-cl*t/50);
}
// Seed selects one fictional residual-activity scenario; not a sampled patient.
export function scenario(seed=42){
  if(!Number.isInteger(seed))throw new TypeError('seed');
  const options=[.25,.5,.75]; return {score:2,fm:.8,modifier:options[((seed%3)+3)%3]};
}
