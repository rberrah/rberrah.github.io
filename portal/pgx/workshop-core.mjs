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
 if(!p||!['2016-single','gloor-2025','lenoir-2021'].includes(protocol)||time!==(protocol==='2016-single'?p[3]:2)||sameMatrix!==true||sameUnits!==true||!Number.isFinite(parent)||parent<=0||!Number.isFinite(metabolite)||metabolite<0)return {status:'not-interpretable'};
 const ratio=metabolite/parent;if(!Number.isFinite(ratio))return {status:'not-interpretable'};
 return {status:'ratio-only',ratio,probe:p[1],metabolite:p[2]};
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
 const auc=samples[0][1]/2+samples[1][1]*2+samples[2][1]*1.5;
 return Number.isFinite(auc)?{status:'partial-auc-only',auc}:{status:'not-interpretable'};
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

// Local, fictional report only. Blank/BLQ/invalid values must never become zero.
export function parseReportNumber(x){if(typeof x==='number')return Number.isFinite(x)?x:null;if(typeof x!=='string'||!/^\s*(?:\d+(?:[.,]\d*)?|[.,]\d+)\s*$/.test(x))return null;const n=Number(x.trim().replace(',','.'));return Number.isFinite(n)?n:null}
export function genevaReport({protocol='gloor-2025',mode='concentrations',rows={},comparable=false,matrix='dbs'}={}){
 return probes.map(([enzyme,probe,metabolite,h])=>{
  const r=rows[enzyme]||{},time=parseReportNumber(r.time),parent=parseReportNumber(r.parent),met=parseReportNumber(r.metabolite),expected=protocol==='2016-single'?h:2;
  const direct=parseReportNumber(r.ratio),missing=x=>x===''||x==null;
  let reason=!['gloor-2025','2016-single','lenoir-2021'].includes(protocol)||!['concentrations','ratio'].includes(mode)?'protocol':mode==='ratio'?(missing(r.ratio)?'missing':direct===null||direct<0?'invalid':null):(missing(r.parent)||missing(r.metabolite)?'missing':parent===null||met===null||parent<=0||met<0?'invalid':null);
  if(!reason)reason=time!==expected?'time':r.match!==true?'matrix':null;
  let ratio=reason?null:mode==='ratio'?direct:(genevaRatio({enzyme,time,parent,metabolite:met,sameMatrix:true,sameUnits:true,protocol}).ratio??NaN);
  if(ratio!==null&&!Number.isFinite(ratio)){reason='invalid';ratio=null;}
  const comparison=ratio===null?{status:'not-comparable'}:researchReference({enzyme,ratio,protocol,confirmed:matrix==='dbs'&&comparable===true&&r.reference===true});
  const profiles=lenoirProfile({enzyme,ratio,protocol,matrix,confirmed:comparable===true&&r.reference===true});
  return {enzyme,probe,metabolite,expected,time,ratio,reason,comparison,profiles,hypothesis:functionalHypothesis(comparison,enzyme)};
 });
}
export function genevaExample(protocol='gloor-2025'){
 const values={CYP1A2:.42,CYP2B6:4.2,CYP2C9:.07,CYP2C19:.12,CYP2D6:.35,CYP3A:1.2};
 return Object.fromEntries(probes.map(([e,,,h])=>[e,{time:protocol==='2016-single'?h:2,parent:'10',metabolite:String(Number((10*values[e]).toFixed(3))),ratio:String(values[e]),match:true,reference:true}]));
}

// Pharmaceutics 2023;15:979, Table 1: plasma AUC0–6 metabolite / parent.
// Educational research intervals, not a validated clinical classifier.
export const plasmaAucReference=Object.freeze(Object.fromEntries(Object.entries({CYP1A2:[.13,2.07],CYP2B6:[1.13,12.22],CYP2C9:[.03,.13],CYP2C19:[.27,15.09],CYP2D6:[.03,31.2],CYP3A:[.02,5.10]}).map(([e,[low,high]])=>[e,Object.freeze({low,high})])));
export function plasmaAucPhenotype({enzyme,ratio,matrix,confirmed=false}){
 const ref=plasmaAucReference[enzyme];
 if(matrix!=='plasma'||confirmed!==true||!ref||!Number.isFinite(ratio)||ratio<0)return {status:'not-comparable'};
 const status=ratio<ref.low?'below-study-interval':ratio>ref.high?'above-study-interval':'within-study-interval';
 const phenotype=enzyme==='CYP2D6'?(ratio<.03?null:ratio<3.4?'IM':ratio===3.4?'IM/EM':ratio<=31.2?'EM':null):null;
 return {status,ref,phenotype};
}
export function pgpAucPhenotype({auc,confirmed=false,matrix='dbs',window='0-6',dose=25}){
 const value=parseReportNumber(auc);
 if(matrix!=='dbs'||window!=='0-6'||dose!==25||confirmed!==true||value===null||value<0)return {status:'not-comparable'};
 // Table 1 Gaspar 2025 reports one-decimal categories; gaps are retained explicitly.
 const status=value<=59.1?'enhanced':value>=59.2&&value<=147.6?'normal':value>=147.7&&value<=218.4?'intermediate':value>218.4?'reduced':'boundary';
 return {status,value};
}
// Lenoir et al. 2021 Table 1: published cohort means, not individual trajectories.
export const lenoirMeans=Object.freeze(Object.fromEntries(Object.entries({CYP1A2:[.406,.190,.207,.264],CYP2B6:[1.591,3.501,3.728,4.199],CYP2C9:[.043,.077,.057,.063],CYP2C19:[.760,.688,.324,.564],CYP2D6:[1.217,.902,.946,.608],CYP3A:[.888,.797,.337,.336]}).map(([e,v])=>[e,Object.freeze(v)])));
export function lenoirRelative(enzyme){const v=lenoirMeans[enzyme];return v?v.map(x=>100*(x/v[0]-1)):[]}
export function functionalHypothesis(comparison,enzyme){
 if(!comparison||comparison.status==='not-comparable')return 'undetermined';
 if(comparison.phenotype)return comparison.phenotype;
 if(comparison.status==='below-study-interval')return ['CYP2D6','CYP2C19'].includes(enzyme)?'PM/IM-compatible':'low';
 if(comparison.status==='above-study-interval')return enzyme==='CYP2D6'?'UM-compatible':'high';
 return enzyme==='CYP3A'?'cyp3a-reference-compatible':'normal-compatible';
}

export const lenoirSD=Object.freeze(Object.fromEntries(Object.entries({CYP1A2:[.174,.095,.075,.111],CYP2B6:[1.069,1.613,2.309,1.988],CYP2C9:[.021,.077,.026,.036],CYP2C19:[.485,.745,.509,.720],CYP2D6:[1.459,.981,1.063,.509],CYP3A:[.539,.359,.125,.095]}).map(([e,v])=>[e,Object.freeze(v)])));

// Lenoir et al. (2021), supporting Table S2 (doi:10.1002/cpt.2146).
// Published mean ± SD, NOT actual decision thresholds or confidence intervals.
// NA is absent, never inferred. ±1 SD is an explicitly illustrative overlap rule.
export const lenoirS2=Object.freeze(Object.fromEntries(Object.entries({
 CYP1A2:{PM:[.117,.087],NM:[.33,.16],UM:[.60,.18]},
 CYP2B6:{PM:[.096,.034],NM:[1.89,1.08],UM:[8.8,3.9]},
 CYP2C9:{PM:[.041,.011],NM:[.046,.014],UM:[.090,.021]},
 CYP2C19:{PM:[.18,.10],NM:[.76,.46],UM:[5.42,2.46]},
 CYP2D6:{PM:[.05,.02],IM:[.46,.41],NM:[2.41,1.79]},
 CYP3A:{PM:[.22,.07],NM:[.57,.25],UM:[3.74,1.50]}
}).map(([e,groups])=>[e,Object.freeze(Object.entries(groups).map(([label,[mean,sd]])=>Object.freeze({label,mean,sd})))])));
export function lenoirProfile({enzyme,ratio,protocol='lenoir-2021',matrix='dbs',confirmed=false}={}){
 const ref=lenoirS2[enzyme];
 if(protocol!=='lenoir-2021'||matrix!=='dbs'||confirmed!==true||!ref||!Number.isFinite(ratio)||ratio<0)return {status:'not-comparable',matches:[]};
 const bands=ref.map(({label,mean,sd})=>({label,mean,sd,low:Math.max(0,mean-sd),high:mean+sd}));
 const matches=bands.filter(b=>ratio>=b.low-1e-12&&ratio<=b.high+1e-12).map(b=>b.label);
 return {status:matches.length===0?'no-band':matches.length===1?'one-band':'overlap',bands,matches,absent:['PM','IM','NM','UM'].filter(x=>!ref.some(b=>b.label===x))};
}
// Lloret-Linares 2017, Table 1: counts of paired investigations, historical categories.
export const lloretPaired=Object.freeze({CYP2D6:Object.freeze([[0,1,1,0],[4,11,3,2],[0,2,2,0],[0,0,0,2]].map(Object.freeze)),CYP2C19:Object.freeze([[0,0,0,0],[0,5,0,1],[0,1,0,2],[0,0,0,0]].map(Object.freeze))});
export function lloretConcordance(enzyme){
 const counts=lloretPaired[enzyme];if(!counts)return null;
 const n=counts.flat().reduce((s,v)=>s+v,0),same=counts.reduce((s,row,i)=>s+row[i],0);
 return {counts,n,same,discordant:n-same,percent:100*same/n};
}
