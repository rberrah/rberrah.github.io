// Selected documented CPIC assignments, not a variant caller or exhaustive knowledge base.
export const sources=Object.freeze({
 cpic:'https://www.clinpgx.org/page/pgxGeneRef',
 consensus:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6951851/',
 alleleTable:'https://www.ncbi.nlm.nih.gov/books/NBK574601/table/CYP2D6.T.clinical_allele_function_assign/',
 alleleUpdate:'https://blog.clinpgx.org/cyp2d6-allele-function-update/',
 cnvReference:'https://pharmcat.clinpgx.org/using/Outside-Call-Format/',
 latestGuideline:'https://pubmed.ncbi.nlm.nih.gov/41979467/',
 api:'https://api.cpicpgx.org/',
 clinpgx:'https://api.clinpgx.org/',
 license:'https://www.clinpgx.org/page/cpicLicensing',
 fda:'https://www.fda.gov/drugs/drug-interactions-labeling/drug-development-and-drug-interactions-table-substrates-inhibitors-and-inducers',
 geneva:'https://pubmed.ncbi.nlm.nih.gov/27009433/',
 original:'https://pubmed.ncbi.nlm.nih.gov/24722393/',
 inflammation:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8247903/',
 concordance:'https://pubmed.ncbi.nlm.nih.gov/36986840/',
 gloor:'https://doi.org/10.1111/bcp.16368',
 pgpInteraction:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6963818/'
});
export const alleles=Object.freeze({'*1':1,'*2':1,'*3':0,'*4':0,'*5':0,'*6':0,'*9':.25,'*10':.25,'*17':.5,'*41':.25});
// Selected known function assignments, not extrapolated to undocumented multiplicities.
export const copyLimit=Object.freeze({'*1':3,'*2':3,'*3':2,'*4':3,'*5':1,'*6':2,'*9':2,'*10':2,'*17':2,'*41':3});
export function diplotype(a,b,ca=1,cb=1){
 if(!Object.hasOwn(alleles,a)||!Object.hasOwn(alleles,b))return {status:'unknown'};
 if(![ca,cb].every(x=>Number.isInteger(x)&&x>=1&&x<=3)||ca>copyLimit[a]||cb>copyLimit[b])throw RangeError('unsupported copy structure');
 const score=alleles[a]*ca+alleles[b]*cb;
 return {status:'resolved',score,phenotype:score===0?'PM':score<1.25?'IM':score<=2.25?'NM':'UM'};
}
// No universal conversion from AS to enzyme activity: only the following explicit fictional model.
export function exposure(activity,fm){
 if(!Number.isFinite(activity)||activity<0||activity>3||!Number.isFinite(fm)||fm<0||fm>.95)throw RangeError('model domain');
 const cl=10*(1-fm+fm*activity);
 return {cl,auc:10/cl,half:Math.LN2*50/cl};
}
export function activityRange(score,lo,hi){
 if(![score,lo,hi].every(Number.isFinite)||score<0||score>6||lo<0||hi<lo||hi>1)throw RangeError('range');
 return [score/2*lo,score/2*hi];
}
// Compatibility, not posterior probabilities, not a genotype prediction.
// The score/2 relation is a toy assumption and must not be used for patients.
export function compatibleScores({observed,fm=.8,lo=0,hi=1,tol=.1,kind='activity'}){
 if(!Number.isFinite(observed)||observed<0||(kind==='cl'&&observed<=0)||!Number.isFinite(tol)||tol<0||tol>.5||!['activity','cl'].includes(kind))throw RangeError('observation');
 if(!Number.isFinite(fm)||fm<0||fm>.95)throw RangeError('fm');
 return Array.from({length:13},(_,i)=>i/4).map(score=>{
  const a=activityRange(score,lo,hi),p=kind==='cl'?a.map(v=>exposure(v,fm).cl):a;
  return {score,min:p[0],max:p[1],compatible:p[0]<=observed*(1+tol)+1e-10&&p[1]>=observed*(1-tol)-1e-10};
 });
}
export const probes=Object.freeze([
 ['CYP1A2','Caffeine','Paraxanthine',2],
 ['CYP2B6','Bupropion','Hydroxybupropion',3],
 ['CYP2C9','Flurbiprofen','4′-Hydroxyflurbiprofen',3],
 ['CYP2C19','Omeprazole','5-Hydroxyomeprazole',3],
 ['CYP2D6','Dextromethorphan','Dextrorphan',3],
 ['CYP3A','Midazolam','1′-Hydroxymidazolam',2]
].map(Object.freeze));
// Separate DBS protocols: 2016 time-specific indices; Gloor 2025 uses 2 h for all six CYPs.
export function genevaRatio({enzyme,time,parent,metabolite,sameMatrix=false,sameUnits=false,protocol='2016-single'}){
 const p=probes.find(x=>x[0]===enzyme);
 if(!p||!['2016-single','gloor-2025'].includes(protocol)||time!==(protocol==='gloor-2025'?2:p[3])||sameMatrix!==true||sameUnits!==true||!Number.isFinite(parent)||parent<=0||!Number.isFinite(metabolite)||metabolite<0)return {status:'not-interpretable'};
 return {status:'ratio-only',ratio:metabolite/parent,probe:p[1],metabolite:p[2]};
}
// Selected clinical index examples; classification is about substrate exposure, not a universal activity factor.
export const modifiers=Object.freeze([
 ['CYP1A2','fluvoxamine','inhibition','strong'],['CYP1A2','rifampicin','induction','moderate'],['CYP1A2','phenytoin','induction','moderate'],
 ['CYP2B6','rifampicin','induction','moderate'],['CYP2B6','carbamazepine','induction','strong'],['CYP2B6','clopidogrel','inhibition','weak'],
 ['CYP2C9','fluconazole','inhibition','moderate'],['CYP2C9','rifampicin','induction','moderate'],['CYP2C9','carbamazepine','induction','weak'],
 ['CYP2C8','gemfibrozil','inhibition','strong'],['CYP2C8','clopidogrel','inhibition','moderate'],['CYP2C8','rifampicin','induction','moderate'],
 ['CYP2C19','fluvoxamine','inhibition','strong'],['CYP2C19','fluconazole','inhibition','strong'],['CYP2C19','rifampicin','induction','strong'],['CYP2C19','phenytoin','induction','moderate'],
 ['CYP2D6','paroxetine','inhibition','strong'],['CYP2D6','fluoxetine','inhibition','strong'],['CYP2C19','fluoxetine','inhibition','strong'],['CYP2D6','mirabegron','inhibition','moderate'],['CYP2D6','fluvoxamine','inhibition','weak'],
 ['CYP3A','itraconazole','inhibition','strong'],['CYP3A','clarithromycin','inhibition','strong'],['CYP3A','fluconazole','inhibition','moderate'],['CYP3A','rifampicin','induction','strong'],['CYP3A','erythromycin','inhibition','moderate'],['CYP3A','verapamil','inhibition','moderate'],['CYP3A','fluvoxamine','inhibition','moderate'],['CYP3A','carbamazepine','induction','strong'],['CYP3A','phenytoin','induction','strong']
].map(Object.freeze));
export function modifierList(enzyme){return modifiers.filter(x=>x[0]===enzyme)}

export function normalizeProgress(value,lengths){
 const result={};for(const [id,n] of Object.entries(lengths)){const v=value?.[id];result[id]=Array.isArray(v)?[...new Set(v.filter(x=>Number.isInteger(x)&&x>=0&&x<n))].sort((a,b)=>a-b):[];}return result;
}
export function canVisit(step,done,n,free=false){return Number.isInteger(step)&&step>=0&&step<n&&(free||step===0||Array.from({length:step},(_,i)=>i).every(i=>done.includes(i)));}
export function genevaPgp({samples,protocol='2014-dbs',sameUnits=false}){
 if(protocol!=='2014-dbs'||sameUnits!==true||!Array.isArray(samples)||samples.length!==3||!samples.every((v,i)=>Array.isArray(v)&&v[0]===[2,3,6][i]&&Number.isFinite(v[1])&&v[1]>=0))return {status:'not-interpretable'};
 return {status:'partial-auc-only',auc:(samples[0][1]+samples[1][1])/2+(samples[1][1]+samples[2][1])*3/2};
}

// Selected numerical facts from Gloor et al. (2025), BJCP DOI 10.1111/bcp.16368, Tables 2 and 4.
// The tolerance intervals cover 90% of a selected reference population with 95% confidence.
// These are study-specific research reference intervals, NOT routine clinical phenotype cutoffs.
export const gloorReference=Object.freeze({
 CYP2D6:Object.freeze({n:51,low:.64,high:6.31,healthyR:.60,patientR:.55,healthyN:288,patientN:487,group:'all'}),
 CYP2C19:Object.freeze({n:68,low:.22,high:2.72,healthyR:.48,patientR:.17,healthyN:217,patientN:521,group:'all'}),
 CYP2C9:Object.freeze({n:170,low:.025,high:.113,healthyR:.29,patientR:.35,healthyN:309,patientN:522,group:'ADD/ALE/PRA'}),
 CYP1A2:Object.freeze({n:35,low:.10,high:1.08,healthyR:.29,patientR:.14,healthyN:226,patientN:436,group:'nonsmokers'}),
 CYP2B6:Object.freeze({n:117,low:.87,high:11.62,healthyR:.01,patientR:.16,healthyN:312,patientN:523,group:'ADD/PRA'}),
 CYP3A:Object.freeze({n:200,low:.14,high:5.68,healthyR:.10,patientR:.14,healthyN:300,patientN:504,group:'3A4 *1/*1; 3A5 *3/*3'})
});
export function researchReference({enzyme,ratio,protocol,confirmed=false}){
 const ref=gloorReference[enzyme];
 if(protocol!=='gloor-2025'||confirmed!==true||!ref||!Number.isFinite(ratio)||ratio<0)return {status:'not-comparable'};
 return {status:ratio<ref.low?'below-study-interval':ratio>ref.high?'above-study-interval':'within-study-interval',ref};
}
// Only meaningful evidence tasks, not counting arbitrary clicks. A correct answer alone does not pass them.
export function evidenceReady(journey,step,values,observations=[]){
 const v=values||{},n=k=>Number(v[k]);
 if(journey==='variant'&&step===0)return v.a==='*1'&&v.b==='*10'&&n('ca')===1&&n('cb')===1;
 if(journey==='enzyme'&&step===0)return n('activity')===0&&n('fm')===80;
 if(journey==='enzyme'&&step===1)return [20,80].every(f=>observations.some(x=>Number(x.fm)===f&&Number(x.activity)===25));
 if(journey==='geneva'&&step===1)return v.enzyme==='CYP2D6'&&n('time')===2&&v.protocol==='2016-single';
 if(journey==='geneva'&&step===3)return v.enzyme==='CYP2D6'&&v.protocol==='gloor-2025'&&n('time')===2&&n('parent')===4&&n('met')===2&&v.match===true&&v.refmatch===true;
 if(journey==='inverse'&&step===1)return [0,100].every(lo=>observations.some(x=>Number(x.obs)===6&&Number(x.fm)===80&&Number(x.lo)===lo&&Number(x.tol)===5));
 return true;
}
