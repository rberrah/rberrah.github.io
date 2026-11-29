// Controlled synthetic patient-overlap demonstration. No clinical prediction model.
export const REPEATED_SEED=20261127;
export function repeatedExperiment({seed=REPEATED_SEED,overlap=0}={}){
 if(!Number.isInteger(seed)||!Number.isInteger(overlap)||overlap<0||overlap>100)throw new RangeError('Invalid seed or overlap');
 let s=seed>>>0; const rand=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
 const patients=Array.from({length:300},(_,id)=>({id,y:+(rand()<.4)}));
 const test=patients.slice(200).map(p=>({...p,visit:4}));
 // Same 200 training patients, 600 visits, and same 100 test patients in every condition.
 // Replace development patients by test patients, never by their test visit.
 const trainingPatients=[...patients.slice(0,200-overlap),...patients.slice(200,200+overlap)];
 const train=trainingPatients.flatMap(p=>[1,2,3].map(visit=>({...p,visit})));
 const lookup=new Map(trainingPatients.map(p=>[p.id,p.y]));
 const prevalence=trainingPatients.reduce((a,p)=>a+p.y,0)/trainingPatients.length;
 const prediction=test.map(p=>lookup.has(p.id)?lookup.get(p.id):prevalence);
 // Pairwise AUC with half-credit for ties; no AUC for one-class test.
 let pairs=0,credit=0;
 for(let i=0;i<test.length;i++)if(test[i].y)for(let j=0;j<test.length;j++)if(!test[j].y){pairs++;credit+=prediction[i]>prediction[j]?1:prediction[i]===prediction[j]?.5:0;}
 const brier=prediction.reduce((a,p,i)=>a+(p-test[i].y)**2,0)/test.length;
 return {train,test,prediction,overlap,prevalence,auc:pairs?credit/pairs:null,brier,shared:test.filter(p=>lookup.has(p.id)).length};
}
