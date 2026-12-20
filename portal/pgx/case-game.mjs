// Connected, original teaching investigations. No individual patient data.
import {copyCandidates} from './phase.mjs';
import {phenotype} from './model.mjs';
export const cases=Object.freeze({
 mechanistic:{title:['Du laboratoire à la PK : CYP2D6','From laboratory to PK: CYP2D6'],evidence:['Dossier intégralement simulé, mécanismes documentés par PharmVar et CPIC/DPWG','Entirely simulated report, mechanisms documented by PharmVar and CPIC/DPWG'],doi:'10.1002/cpt.3044',steps:[['Compte rendu et hypothèses','Laboratory report and hypotheses'],['Phase, copies et contrôle qualité','Phase, copies and quality control'],['Modèle fonctionnel et PK','Functional and PK model'],['Concentrations et diagnostics','Concentrations and diagnostics'],['Sensibilité et hypothèses alternatives','Sensitivity and alternative hypotheses'],['Prédiction réservée après arrêt','Held-out prediction after withdrawal'],['Rapport pharmacologique','Pharmacological report']]},
 phenotype:{title:['Une discordance CYP2D6','A CYP2D6 discrepancy'],evidence:['Cas longitudinal simulé, inspiré de Gloor et al. (2025)','Simulated longitudinal case, inspired by Gloor et al. (2025)'],doi:'10.1111/bcp.16368',steps:[['Question et protocole','Question and protocol'],['Contrôle qualité','Quality control'],['Choix du modèle','Model choice'],['Analyse des mesures','Analyse measurements'],['Analyse de sensibilité','Sensitivity analysis'],['Validation temporelle','Temporal validation'],['Rapport scientifique','Scientific report']]},
 prepare:{title:['Interpréter PREPARE','Interpret PREPARE'],evidence:['Résultats agrégés publiés, Swen et al. (2023)','Published aggregate results, Swen et al. (2023)'],doi:'10.1016/S0140-6736(22)01841-4',steps:[['Question clinique','Clinical question'],['Population et plan','Population and design'],['Mesure d’effet','Effect measure'],['Analyse des résultats','Analyse results'],['Incertitude et biais','Uncertainty and bias'],['Transportabilité','Transportability'],['Rapport scientifique','Scientific report']]}
});
export const visits=Object.freeze([
 {day:0,time:2,parent:4,met:7.2,cl:10,context:'baseline'},
 {day:7,time:2,parent:4,met:1.8,cl:4,context:'exposed'},
 {day:14,time:3,parent:4,met:1.6,cl:4.4,context:'exposed'},
 {day:28,time:2,parent:4,met:6.6,cl:9.5,context:'followup'}
].map(Object.freeze));
export const prepareData=Object.freeze({actionable:Object.freeze({events:152,n:725,controlEvents:231,controlN:833,or:.70,ci:[.54,.91]}),all:Object.freeze({events:628,n:2923,controlEvents:934,controlN:3270,or:.70,ci:[.61,.79]})});
// Reported study flow, all enrolled participants, not the actionable subgroup.
export const prepareFlow=Object.freeze({pgx:Object.freeze({assigned:3342,withdrawn:52,lost:367}),control:Object.freeze({assigned:3602,withdrawn:47,lost:285})});
export function missingSensitivity(mode){
 if(!['none','both','pgx','control'].includes(mode))throw RangeError('missingness scenario');
 const q=prepareData.all,p=prepareFlow.pgx,c=prepareFlow.control;
 const pgxEvents=q.events+(['both','pgx'].includes(mode)?p.lost:0),controlEvents=q.controlEvents+(['both','control'].includes(mode)?c.lost:0);
 const a=pgxEvents/(p.assigned-p.withdrawn),b=controlEvents/(c.assigned-c.withdrawn);
 return {a,b,rd:a-b,rr:a/b,pgxEvents,controlEvents,pgxN:p.assigned-p.withdrawn,controlN:c.assigned-c.withdrawn};
}
const keys=['mechanistic','phenotype','prepare'],storageKey='pgx-connected-v1';

// Synthetic parent substrate: separate identical IV probe experiments, no carryover,
// no actual drug/participant or clinical dosing. An inhibitor signal is on [24,96) h.
export const mechanismEvidence=Object.freeze({kind:'synthetic',scope:'CYP2D6 copy assignment and a hypothetical parent IV substrate, enzyme turnover model and independent probe experiments',generator:'case-game.mjs v0.5 exact piecewise integrals; rounded synthetic concentrations',seed:42,limitations:{fr:'AS/2 est une hypothèse illustrative, pas une relation fonctionnelle validée. Signal inhibiteur fictif, aucune PK de l’inhibiteur, réponse PD fictive, pas de prescription.',en:'AS/2 is a teaching assumption, not a validated functional relationship. Fictional inhibitor signal, no inhibitor PK, fictional PD response, no prescribing.'}});
export const mechanismVisits=Object.freeze([{t:0,label:'baseline'},{t:72,label:'exposed'},{t:168,label:'recovery'}].map(Object.freeze));
export const mechanismTimes=Object.freeze([2,8,24]);
const mechDefaults=Object.freeze({buildA:'pending',buildB:'pending',prediction:'pending',recoveryPrediction:'pending',verdict:'pending',functional:'abundance',assignment:'unresolved',qc:'exclude',mode:'turnover',fm:.8,half:36,residual:.25,alternative:'instant',evidence:'separate'});
export function mechanismParameters(p={}){
 const q={...mechDefaults,...p};
 if(!['turnover','instant','none'].includes(q.mode)||![.5,.65,.8,.9].includes(q.fm)||![18,36,72].includes(q.half)||![.25,.5,.75].includes(q.residual))throw RangeError('mechanistic model domain');
 return q;
}
export function mechanismPool(t,p={}){
 const q=mechanismParameters(p);if(!Number.isFinite(t)||t<0)throw RangeError('time');
 const k=Math.LN2/q.half,r=q.residual,on=k/r,end=r+(1-r)*Math.exp(-on*72);
 if(q.mode==='none'||t<24)return 1;
 if(q.mode==='instant')return t<96?r:1;
 return t<96?r+(1-r)*Math.exp(-on*(t-24)):1+(end-1)*Math.exp(-k*(t-96));
}
// Exact integral of relative active enzyme pool over a probe observation window.
export function mechanismIntegral(start,end,p={}){
 const q=mechanismParameters(p);if(![start,end].every(Number.isFinite)||start<0||end<start)throw RangeError('interval');
 const k=Math.LN2/q.half,r=q.residual,on=k/r,stop=r+(1-r)*Math.exp(-on*72);
 const integrate=(a,b,base,amplitude,rate,origin)=>base*(b-a)+amplitude*Math.exp(-rate*(a-origin))*(-Math.expm1(-rate*(b-a)))/rate;
 let total=0;for(const [lo,hi,kind] of [[0,24,0],[24,96,1],[96,Infinity,2]]){
  const a=Math.max(start,lo),b=Math.min(end,hi);if(b<=a)continue;
  if(q.mode==='none'||kind===0)total+=b-a;
  else if(q.mode==='instant')total+=(kind===1?r:1)*(b-a);
  else if(kind===1)total+=integrate(a,b,r,1-r,on,24);
  else total+=integrate(a,b,1,stop-1,k,96);
 }return total;
}
export function mechanismConcentration(score,start,h,p={}){
 const q=mechanismParameters(p);if(![1,2].includes(score)||!Number.isFinite(h)||h<0)throw RangeError('probe domain');
 const aucIntegral=10*((1-q.fm)*h+q.fm*functionalConstruction(score,q.functional).capacity*mechanismIntegral(start,start+h,q));
 return 2*Math.exp(-aucIntegral/50);
}
// Trapezoidal AUC over the explicitly finite 24 h window; not Dose/CL
// when clearance changes. The PD marker is a toy Emax fraction, not clinical response.
export function mechanismExposure(score,start,p={},step=.25){
 if(![.5,.25,.125,.0625].includes(step))throw RangeError('quadrature step');
 let auc=0,prev=mechanismConcentration(score,start,0,p);
 for(let h=step;h<=24;h+=step){const c=mechanismConcentration(score,start,h,p);auc+=step*(prev+c)/2;prev=c}
 const c8=mechanismConcentration(score,start,8,p);
 return {auc,c8,pd:c8/(1+c8)};
}
// Locked truth for reproducibility only; observations are rounded, not trial data.
// Exposure visit middle sample has a missing time label (actual simulated time 10 h).
const mechanismTruth=Object.freeze({mode:'turnover',fm:.8,half:36,residual:.25});
export const mechanismObservations=Object.freeze(mechanismVisits.map((v,j)=>Object.freeze(mechanismTimes.map(h=>Object.freeze({h:j===1&&h===8?null:h,c:Number(mechanismConcentration(2,v.t,j===1&&h===8?10:h,mechanismTruth).toFixed(3))})))));
export function mechanismAnalysis(s){
 const q=mechanismParameters(s),candidates=copyCandidates(['resolved','assume'].includes(q.assignment)?'functional':q.assignment==='assumeOther'?'nonfunctional':'unknown');
 const scores=candidates.map(c=>c.score);
 const fits=(p,j)=>scores.map(score=>{
  const rows=mechanismObservations[j].flatMap(x=>{
   if(x.h===null&&q.qc!=='pool')return [];
   const h=x.h===null?8:x.h; // Deliberately invalid exploratory imputation; never changes the raw record.
   return [{...x,h,imputed:x.h===null,pred:mechanismConcentration(score,mechanismVisits[j].t,h,p)}];
  });
  const mae=rows.reduce((n,x)=>n+Math.abs(x.c-x.pred),0)/rows.length;
  return {score,rows,mae,...mechanismExposure(score,mechanismVisits[j].t,p),cl:10*(1-p.fm+p.fm*functionalConstruction(score,p.functional).capacity*mechanismPool(mechanismVisits[j].t,p))};
 });
 return {candidates,baseline:fits(q,0),exposed:fits(q,1),recovery:fits(q,2),alternative:fits({...q,mode:s.alternative},1),alternativeRecovery:fits({...q,mode:s.alternative},2)};
}

export function copyConstruction(a,b){
 const valid=x=>x==='1'||x==='2';
 return {attempted:a!=='pending'&&b!=='pending',valid:valid(a)&&valid(b)&&a!==b};
}
export function functionalConstruction(score,kind){
 if(![1,2].includes(score)||!['transcription','abundance','catalysis'].includes(kind))throw RangeError('functional construction');
 const capacity=score/2;
 const rna=kind==='transcription'?capacity:1,proteinPerRNA=kind==='abundance'?capacity:1,catalysis=kind==='catalysis'?capacity:1;
 const abundance=rna*proteinPerRNA;
 return {rna,proteinPerRNA,abundance,catalysis,capacity:abundance*catalysis};
}
export function defaultCase(id){
 if(!keys.includes(id))throw RangeError('case');
 if(id==='mechanistic')return {step:0,unlocked:0,...mechDefaults,revealed:false,posthoc:false,complete:false};
 return id==='phenotype'?{step:0,unlocked:0,method:'joint',qc:'ratio-only',methodChosen:false,qcChosen:false,fm:.8,altFm:.5,recovery:1,phenPrediction:'pending',phenRecovery:'pending',phenVerdict:'pending',revealed:false,posthoc:false,complete:false}:{step:0,unlocked:0,pop:'actionable',popChosen:false,effect:'rd',design:'cluster',missing:'none',baseline:.15,preparePrediction:'pending',prepareTransport:'pending',prepareVerdict:'pending',revealed:false,posthoc:false,complete:false};
}

export function normalizeHistory(id,input){
 const out=[];
 for(const x of Array.isArray(input)?input:[]){
  let v=null;
  if(id==='phenotype'&&['joint','ratio'].includes(x?.method)&&['ratio-only','visit','pool'].includes(x.qc)&&(x.method==='ratio'||[.4,.5,.6,.7,.8,.9].includes(x.fm)))v={method:x.method,qc:x.qc,fm:x.method==='joint'?x.fm:null};
  if(id==='prepare'&&['none','both','pgx','control'].includes(x?.missing))v={missing:x.missing};
  if(v&&!out.some(y=>JSON.stringify(y)===JSON.stringify(v)))out.push(v);
 }
 return out;
}
export function recordViewed(id,s){
 const v=id==='phenotype'&&s.step===3?{method:s.method,qc:s.qc,fm:s.fm}:id==='prepare'&&s.step===4&&s.pop==='all'?{missing:s.missing}:null;
 return normalizeHistory(id,[...(s.history||[]),v]);
}
function historyView(id,lang,s){
 const T=(fr,en)=>t(lang,fr,en),f=x=>fmt(lang,x,3);
 if(!s.history?.length)return '';
 const guidance=T('Retrouvez vos résultats précédents pendant la correction. Reprenez la décision, puis comparez les résultats compatibles avant de conclure.','Review previous results while correcting your choice. Revisit the decision, then compare compatible results before concluding.');
 const rows=s.history.map(x=>{
  if(id==='phenotype'){
   const a=phenotypeAnalysis({...s,...x});
   const qc={'ratio-only':T('Ratio J14 exclu','Day 14 ratio excluded'),visit:T('Visite J14 exclue','Day 14 visit excluded'),pool:T('Horaires mélangés (exploratoire)','Mixed times (exploratory)')}[x.qc];
   return '<li>'+qc+' — '+T('ratio exposé','exposed ratio')+' '+f(a.ratio)+'; '+(x.method==='joint'?'CL '+f(a.clMean)+' L/h; fm '+f(x.fm)+'; '+T('activité compatible','compatible activity')+' '+(a.activity.activity===null?T('incompatible','incompatible'):f(a.activity.activity)):T('ratios seuls','ratios only'))+'</li>';
  }
  const a=missingSensitivity(x.missing),label={none:T('Aucun événement','No events'),both:T('Événements dans les deux bras','Events in both arms'),pgx:T('Événements PGx seulement','PGx events only'),control:T('Événements témoins seulement','Control events only')}[x.missing];
  return '<li>'+label+' — RD '+f(100*a.rd)+' '+T('points','percentage points')+' ('+a.pgxEvents+'/'+a.pgxN+' ; '+a.controlEvents+'/'+a.controlN+')</li>';
 }).join('');
 return '<section data-case-history aria-labelledby="case-history-title"><h3 id="case-history-title">'+T('Résultats affichés précédemment','Previously displayed results')+'</h3><p>'+guidance+'</p><ul>'+rows+'</ul><p>'+ (id==='phenotype'?T('Comparer les ratios uniquement à horaires compatibles. Données fictives.','Compare ratios only at compatible sampling times. Fictional data.'):T('Scénarios extrêmes, mêmes dénominateurs de sensibilité, distincts des résultats observés et du sous-groupe actionnable.','Extreme scenarios with common sensitivity denominators, distinct from observed results and the actionable subgroup.'))+'</p></section>';
}

export function normalizeCase(id,input){
 const d=defaultCase(id),v=input&&typeof input==='object'?input:{};
 for(const [k,allowed] of Object.entries(id==='mechanistic'?{buildA:['pending','0','1','2','3'],buildB:['pending','0','1','2','3'],prediction:['pending','higher','same','lower'],recoveryPrediction:['pending','higher','same','lower'],verdict:['pending','primary','alternative','uncertain'],functional:['transcription','abundance','catalysis'],assignment:['unresolved','resolved','assume','assumeOther'],qc:['exclude','pool'],mode:['turnover','instant','none'],fm:[.5,.65,.8,.9],half:[18,36,72],residual:[.25,.5,.75],alternative:['turnover','instant','none'],evidence:['separate','clinical']} : id==='phenotype'?{phenPrediction:['pending','lower','same','higher'],phenRecovery:['pending','lower','same','higher'],phenVerdict:['pending','compatible','proven','unchanged'],method:['joint','ratio'],qc:['ratio-only','visit','pool'],fm:[.4,.5,.6,.7,.8,.9],altFm:[.4,.5,.6,.7,.8,.9],recovery:[.8,.9,1]}:{preparePrediction:['pending','lower','same','higher'],prepareTransport:['pending','larger','same','smaller'],prepareVerdict:['pending','context','universal','mechanism'],pop:['actionable','all'],effect:['rd','rr','or'],design:['cluster','independent'],missing:['none','both','pgx','control'],baseline:[.05,.10,.15,.25,.35]}))if(allowed.includes(v[k]))d[k]=v[k];
 if(id==='phenotype'){d.methodChosen=v.methodChosen===true&&['joint','ratio'].includes(v.method);d.qcChosen=v.qcChosen===true&&['ratio-only','visit','pool'].includes(v.qc);}
 if(id==='prepare')d.popChosen=v.popChosen===true&&['actionable','all'].includes(v.pop);
 const previousUnlocked=Number.isInteger(v.unlocked)?Math.max(0,Math.min(6,v.unlocked)):0;
 d.unlocked=previousUnlocked;
 for(let i=0;i<d.unlocked;i++)if(!validStage(id,i,d)){d.unlocked=i;break}
 d.step=Number.isInteger(v.step)?Math.max(0,Math.min(d.unlocked,v.step)):0;
 if(id==='mechanistic'){d.revealed=v.revealed===true||d.unlocked>=5;d.posthoc=d.revealed&&v.posthoc===true;}
 else if(id==='phenotype'||id==='prepare'){
  // Old PREPARE displayed outcomes at stage 1; old phenotype held out J28 until stage 5.
  const legacy=id==='prepare'?!Object.hasOwn(v,'preparePrediction'):!Object.hasOwn(v,'phenPrediction');
  const revealStage=id==='prepare'?(legacy?1:3):5;
  d.revealed=v.revealed===true||previousUnlocked>=revealStage;
  d.posthoc=d.revealed&&(v.posthoc===true||legacy||d.unlocked<previousUnlocked);
 }
 if(id!=='mechanistic')d.history=normalizeHistory(id,v.history);
 d.complete=v.complete===true&&d.unlocked===6&&validStage(id,6,d);return d;
}
export function phenotypeAnalysis(s){
 const used=visits.slice(0,3).filter(v=>v.time===2||s.qc!=='visit'),mr=used.filter(v=>v.time===2||s.qc==='pool'),cl=used.filter(v=>v.context==='exposed'),exposed=mr.filter(v=>v.context==='exposed');
 const mean=(a,f)=>a.reduce((n,x)=>n+f(x),0)/a.length;
 const base=visits[0].met/visits[0].parent,ratio=mean(exposed,x=>x.met/x.parent),clMean=mean(cl,x=>x.cl),rel=clMean/visits[0].cl;
 const infer=fm=>{const a=(rel-(1-fm))/fm;return {fm,activity:a>=-1e-10?Math.max(0,a):null}};
 const follow=visits[3],prediction=10*(1-s.fm+s.fm*s.recovery);
 return {ratioN:mr.length,clN:used.length,base,ratio,ratioChange:ratio/base-1,clMean,clRatio:rel,aucRatio:1/rel,meanAucRatio:mean(cl,x=>visits[0].cl/x.cl),activity:infer(s.fm),sensitivity:infer(s.altFm),followRatio:follow.met/follow.parent,prediction,error:Math.abs(prediction-follow.cl),holdoutCL:follow.cl};
}
// Independent-binomial Wald interval is a crude counterexample, not trial uncertainty.
export function prepareNaiveOR(pop){
 const q=prepareData[pop];if(!q)throw RangeError('population');
 const cells=[q.events,q.n-q.events,q.controlEvents,q.controlN-q.controlEvents];
 const or=cells[0]*cells[3]/(cells[1]*cells[2]),se=Math.sqrt(cells.reduce((v,n)=>v+1/n,0));
 return {or,se,ci:[Math.exp(Math.log(or)-1.96*se),Math.exp(Math.log(or)+1.96*se)]};
}
export function prepareAnalysis(s){
 const q=prepareData[s.pop],a=q.events/q.n,b=q.controlEvents/q.controlN,rr=a/b,rd=a-b,or=(q.events/(q.n-q.events))/(q.controlEvents/(q.controlN-q.controlEvents));
 return {q,a,b,rr,rd,or,selected:s.effect==='rd'?rd:s.effect==='rr'?rr:or,transportRisk:s.baseline*rr,transportRD:s.baseline*(rr-1)};
}
// A global predictive ranking requires concordance across all retained diplotypes.
export function mechanismConclusion(s,analysis=mechanismAnalysis(s)){
 const rows=analysis.recovery.map((g,i)=>{
  const alternative=analysis.alternativeRecovery[i].mae,difference=g.mae-alternative;
  return {score:g.score,primary:g.mae,alternative,winner:Math.abs(difference)<1e-10?'tie':difference<0?'primary':'alternative'};
 });
 const ranking=rows.every(r=>r.winner==='primary')?'primary':rows.every(r=>r.winner==='alternative')?'alternative':'conditional';
 return {rows,ranking,supported:s.verdict==='uncertain'||s.verdict===ranking};
}
// Reset clears the investigation, not knowledge of already viewed simulated evidence.
export function resetCase(id,previous){
 const fresh=defaultCase(id);
 return (previous?.revealed||previous?.unlocked>=(id==='prepare'?3:5))?{...fresh,revealed:true,posthoc:true}:fresh;
}
export function validStage(id,step,s){
 if(id==='mechanistic')return copyConstruction(s.buildA,s.buildB).valid&&!(step>=3&&(['assume','assumeOther'].includes(s.assignment)||s.qc==='pool')||step>=2&&s.prediction==='pending'||step>=4&&(s.recoveryPrediction==='pending'||s.mode===s.alternative)||step>=6&&(s.evidence==='clinical'||s.verdict==='pending'||!mechanismConclusion(s).supported));
 if(id==='phenotype'){if(!s.methodChosen||step>=1&&!s.qcChosen)return false;if(step>=2&&s.phenPrediction==='pending')return false;if(step>=3&&(s.qc==='pool'||s.method==='joint'&&phenotypeAnalysis(s).activity.activity===null))return false;if(step>=4&&s.phenRecovery==='pending')return false;if(step>=6&&s.phenVerdict!=='compatible')return false;return true}
 return !(step>=1&&!s.popChosen||step>=2&&s.preparePrediction==='pending'||step>=4&&s.design!=='cluster'||step>=5&&s.prepareTransport==='pending'||step>=6&&s.prepareVerdict!=='context');
}
export function transition(id,state,patch){
 const explicit={};
 for(const [key,allowed] of Object.entries(id==='phenotype'?{method:['joint','ratio'],qc:['ratio-only','visit','pool']}:id==='prepare'?{pop:['actionable','all']}:{}))if(Object.hasOwn(patch,key)&&allowed.includes(patch[key]))explicit[key+'Chosen']=true;
 const s=normalizeCase(id,{...state,...patch,...explicit});
 // Changes upstream invalidate downstream certification, without discarding other chosen parameters.
 const stages=id==='mechanistic'?{buildA:0,buildB:0,assignment:1,qc:1,functional:2,prediction:2,mode:2,fm:2,half:2,residual:2,alternative:4,recoveryPrediction:4,verdict:6,evidence:6}:id==='phenotype'?{method:0,qc:1,fm:2,altFm:4,recovery:2,phenPrediction:2,phenRecovery:4,phenVerdict:6}:{pop:1,effect:2,design:4,missing:4,baseline:5,preparePrediction:2,prepareTransport:5,prepareVerdict:6};
 for(const [k,n] of Object.entries(stages))if(Object.hasOwn(patch,k)&&state[k]!==s[k]){s.unlocked=Math.min(s.unlocked,n);s.step=Math.min(s.step,s.unlocked);s.complete=false;if(s.revealed&&(id==='phenotype'&&['method','qc','fm','recovery','phenPrediction','phenRecovery'].includes(k)||id==='mechanistic'&&['buildA','buildB','assignment','qc','functional','prediction','mode','fm','half','residual','alternative','recoveryPrediction'].includes(k)||id==='prepare'&&['pop','effect','preparePrediction'].includes(k)))s.posthoc=true}
 return s;
}
export function advance(id,s){
 const v=normalizeCase(id,s);if(!validStage(id,v.step,v))return v;
 if(v.step===6){v.complete=v.unlocked===6&&validStage(id,6,v);return v}
 v.step++;v.unlocked=Math.max(v.unlocked,v.step);if(v.step>=(id==='prepare'?3:5))v.revealed=true;return v;
}
const tr=(lang,a)=>a[lang==='fr'?0:1],t=(lang,fr,en)=>lang==='fr'?fr:en,fmt=(l,x,d=2)=>Number(x).toLocaleString(l,{maximumFractionDigits:d});
const metric=(label,value)=>`<div class="pgx-metric"><span>${label}</span><strong>${value}</strong></div>`;
const field=(key,label,options,val)=>`<label class="pgx-field" for="case-${key==='evidence'?'scope':key}">${label}<select id="case-${key==='evidence'?'scope':key}" data-case-key="${key}">${options.map(([v,l])=>`<option value="${v}" ${String(v)===String(val)?'selected':''}>${l}</option>`).join('')}</select></label>`;

// Choice-specific feedback. Predictions retain their existing delayed evidence reveal.
const choiceExplanations = {
  "mechanistic": {
    "assignment": {
      "unresolved": [
        "Deux signatures et trois copies ne désignent pas l’allèle dupliqué. Garder les deux possibilités évite une certitude artificielle.",
        "Two signatures and three copies do not identify the duplicated allele. Retaining both avoids false certainty."
      ],
      "resolved": [
        "Un test spécifique validé apporte une preuve indépendante de phase ; une courbe PK seule ne peut pas la remplacer.",
        "A validated allele-specific test adds independent phase evidence; a PK curve alone cannot replace it."
      ],
      "assume": [
        "Supposer *2 dupliqué élimine sans preuve le scénario *4 dupliqué et peut surestimer la capacité basale. Conservez les deux possibilités ou testez l’allèle.",
        "Assuming duplicated *2 discards duplicated *4 without evidence and may overestimate basal capacity. Retain both or test the allele."
      ],
      "assumeOther": [
        "Supposer *4 dupliqué élimine sans preuve le scénario *2 dupliqué et peut sous-estimer la capacité basale. Conservez les deux possibilités ou testez l’allèle.",
        "Assuming duplicated *4 discards duplicated *2 without evidence and may underestimate basal capacity. Retain both or test the allele."
      ]
    },
    "qc": {
      "exclude": [
        "L’heure est indispensable pour comparer concentration observée et prédite au même instant. Exclure ce seul point préserve les autres mesures documentées.",
        "Time is essential to compare observed and predicted concentration at the same instant. Excluding only this point preserves documented measurements."
      ],
      "pool": [
        "L’heure prévue n’est pas l’heure mesurée. Imputer 8 h peut créer un résidu artificiel ; testez cette hypothèse puis excluez le point du rapport principal, sauf preuve indépendante de l’heure.",
        "Scheduled time is not measured time. Imputing 8 h may create an artificial residual; test this assumption then exclude the point from the primary report unless independent timing evidence exists."
      ]
    },
    "functional": {
      "transcription": [
        "Moins d’ARN productif réduit la protéine à traduction égale. Mesurer ARN et protéine distinguerait cette hypothèse.",
        "Less productive RNA reduces protein at equal translation. Measuring RNA and protein could distinguish this hypothesis."
      ],
      "abundance": [
        "Moins de protéine par ARN réduit la quantité enzymatique sans imposer une baisse d’ARN. Quantifiez protéine et ARN.",
        "Less protein per RNA reduces enzyme abundance without requiring less RNA. Quantify protein and RNA."
      ],
      "catalysis": [
        "Une activité spécifique réduite laisse la quantité de protéine inchangée. Il faut une mesure de protéine et une mesure fonctionnelle ; la PK seule ne distingue pas ces factorisations.",
        "Lower specific activity leaves protein abundance unchanged. Protein and functional measurements are needed; PK alone cannot distinguish these factorizations."
      ]
    },
    "mode": {
      "turnover": [
        "La perte de protéine active et son renouvellement produisent un délai. Comparez au modèle instantané ; le modèle retenu reste une hypothèse.",
        "Loss and turnover of active protein create a delay. Compare with the instantaneous model; the selected model remains a hypothesis."
      ],
      "instant": [
        "Une inhibition instantanée suit le signal sans mémoire de renouvellement. Plausible pour un effet rapide, elle peut manquer une récupération retardée.",
        "Instant inhibition follows the signal without turnover memory. Plausible for rapid effects, it may miss delayed recovery."
      ],
      "none": [
        "Sans interaction, le signal ne change pas la fraction active. Comparateur nul utile, mais il ne peut expliquer seul un changement temporel sous les autres hypothèses fixes.",
        "Without interaction, the signal does not change active fraction. A useful null comparator, but it cannot alone explain temporal change under other fixed assumptions."
      ]
    },
    "evidence": {
      "separate": [
        "Séparer preuve génétique, hypothèse fonctionnelle et prédiction PK respecte ce qui est mesuré. Aucun effet clinique n’est évalué.",
        "Separating genetic evidence, functional assumptions and PK prediction respects what is measured. No clinical outcome is evaluated."
      ],
      "clinical": [
        "Les concentrations sont simulées, sans médicament réel ni validation clinique. Une meilleure MAE ne justifie pas une prescription ; il faut des preuves de bénéfice et de risque chez des patients.",
        "Concentrations are simulated, without a real drug or clinical validation. Lower MAE does not justify prescribing; patient benefit and risk evidence is required."
      ]
    }
  },
  "phenotype": {
    "method": {
      "joint": [
        "La CL IV indépendante complète les ratios : elle contraint l’activité sous un fm supposé, sans établir le mécanisme exclusif.",
        "Independent IV clearance complements ratios: it constrains activity under an assumed fm, without establishing an exclusive mechanism."
      ],
      "ratio": [
        "Les ratios seuls permettent une comparaison fonctionnelle prudente sous protocole identique, mais ne quantifient ni CL ni activité absolue.",
        "Ratios alone allow a cautious functional comparison under the same protocol, but quantify neither CL nor absolute activity."
      ]
    },
    "qc": {
      "ratio-only": [
        "Le ratio J14 à 3 h n’est pas comparable au protocole 2 h. Sa CL IV est indépendante de cet horaire : la conserver limite la perte d’information.",
        "The day 14 ratio at 3 h is incompatible with the 2 h protocol. Its IV CL is independent of that timing: retaining it limits information loss."
      ],
      "visit": [
        "Exclure toute la visite est prudent si sa qualité globale est douteuse, mais perd ici une CL mesurée indépendamment. Exclure seulement le ratio conserve cette information.",
        "Excluding the entire visit is conservative if overall quality is doubtful, but here discards an independently measured CL. Excluding only the ratio retains that information."
      ],
      "pool": [
        "Le ratio dépend du temps et des cinétiques parent/métabolite. Mélanger 2 h et 3 h peut confondre horaire et activité ; comparez puis excluez le ratio non comparable.",
        "The ratio depends on timing and parent/metabolite kinetics. Pooling 2 h and 3 h can confound timing with activity; compare, then exclude the incompatible ratio."
      ]
    },
    "phenVerdict": {
      "compatible": [
        "Le ratio diminue puis remonte tandis que le génotype est stable. Cela soutient une discordance fonctionnelle réversible sans identifier sa cause exclusive.",
        "The ratio falls and then rises while genotype is stable. This supports a reversible functional discrepancy without identifying its exclusive cause."
      ],
      "proven": [
        "La chronologie est compatible avec une interaction mais ne contrôle pas les autres causes : médicaments, inflammation, méthode ou fonction d’organes. Une comparaison indépendante serait nécessaire pour soutenir une causalité.",
        "Timing is compatible with an interaction but does not control other causes: drugs, inflammation, assay or organ function. Independent comparison is needed to support causality."
      ],
      "unchanged": [
        "Un génotype stable n’implique pas une activité stable. Les ratios comparables baissent puis remontent ; nier tout changement fonctionnel ne rend pas compte des observations.",
        "Stable genotype does not imply stable activity. Comparable ratios decline then recover; denying any functional change does not account for the observations."
      ]
    }
  },
  "prepare": {
    "pop": {
      "actionable": [
        "Cette population répond à la question principale sur les résultats actionnables pour le médicament index. Ne généralisez pas automatiquement.",
        "This population addresses the primary question about actionable results for the index drug. Do not automatically generalize."
      ],
      "all": [
        "Cette population répond à une question secondaire sur les participants évaluables. Elle ne remplace ni l’analyse principale ni tous les participants randomisés.",
        "This population addresses a secondary question about evaluable participants. It replaces neither the primary analysis nor all randomized participants."
      ]
    },
    "effect": {
      "rd": [
        "La différence de risques exprime le nombre supplémentaire ou évité pour 100 personnes. Elle dépend du risque initial et n’est pas une réduction relative.",
        "Risk difference expresses additional or avoided events per 100 people. It depends on baseline risk and is not a relative reduction."
      ],
      "rr": [
        "Le rapport des risques compare directement les probabilités. Un RR de 0,7 représenterait 30 % de réduction relative, pas 30 points absolus.",
        "Risk ratio directly compares probabilities. An RR of 0.7 would mean a 30% relative reduction, not 30 absolute points."
      ],
      "or": [
        "L’OR compare les odds p/(1−p), pas les probabilités. Le résultat publié tient compte du plan ; un OR brut ne le reproduit pas nécessairement.",
        "OR compares odds p/(1−p), not probabilities. The published result accounts for design; a crude OR need not reproduce it."
      ]
    },
    "design": {
      "cluster": [
        "L’IC publié tient compte du plan en grappes. Les effectifs agrégés ne permettent pas de reconstruire les périodes et grappes ; utilisez l’analyse publiée pour l’inférence.",
        "The published CI accounts for cluster design. Aggregate counts cannot reconstruct periods and clusters; use published analysis for inference."
      ],
      "independent": [
        "L’IC naïf suppose des participants indépendants et ignore les grappes et périodes du crossover. Même un IC proche du résultat publié ne valide pas cette hypothèse. Il reste exploratoire.",
        "The naive CI assumes independent participants and ignores clusters and crossover periods. Even a CI close to the published result does not validate this assumption. It remains exploratory."
      ]
    },
    "missing": {
      "none": [
        "Attribuer zéro événement à tous les perdus de vue pose une borne basse hypothétique dans chaque bras, pas une observation.",
        "Assigning zero events to all losses sets a hypothetical lower bound in each arm, not an observation."
      ],
      "both": [
        "Attribuer un événement à tous les perdus de vue augmente les risques des deux bras ; les proportions de pertes peuvent différer.",
        "Assigning an event to all losses increases risk in both arms; proportions lost may differ."
      ],
      "pgx": [
        "Attribuer les événements manquants uniquement au bras PGx teste un scénario défavorable à la stratégie, pas une estimation du vrai risque.",
        "Assigning missing events only to the PGx arm tests a scenario unfavorable to the strategy, not an estimate of true risk."
      ],
      "control": [
        "Attribuer les événements manquants uniquement aux témoins teste un scénario favorable à la stratégie, pas une preuve de bénéfice.",
        "Assigning missing events only to controls tests a scenario favorable to the strategy, not evidence of benefit."
      ]
    },
    "prepareTransport": {
      "larger": [
        "Sous RR constant inférieur à 1, le bénéfice absolu vaut risque initial × (1 − RR). Il augmente avec le risque initial ; la transportabilité du RR reste une hypothèse.",
        "Under constant RR below 1, absolute benefit equals baseline risk × (1 − RR). It increases with baseline risk; RR transportability remains an assumption."
      ],
      "same": [
        "Un RR constant n’implique pas une différence absolue constante : celle-ci est proportionnelle au risque initial. Comparez les deux risques de base.",
        "A constant RR does not imply a constant absolute difference: it is proportional to baseline risk. Compare the two baseline risks."
      ],
      "smaller": [
        "À RR inférieur à 1 fixé, multiplier le risque initial par sept multiplie aussi le bénéfice absolu par sept. Une baisse demanderait une autre hypothèse d’effet.",
        "With RR below 1 fixed, multiplying baseline risk by seven also multiplies absolute benefit by seven. A decrease would require a different effect assumption."
      ]
    },
    "prepareVerdict": {
      "context": [
        "L’essai compare des stratégies de soins et des événements cliniques. Il soutient leur utilité dans le contexte étudié, sous réserve de validité externe.",
        "The trial compares care strategies and clinical outcomes. It supports utility in the studied context, subject to external validity."
      ],
      "universal": [
        "Les médicaments, populations, pratiques et pertes de suivi limitent la transportabilité. Un effet moyen favorable ne garantit pas un bénéfice individuel ou universel.",
        "Drugs, populations, practice and losses to follow-up limit transportability. A favorable average effect does not guarantee individual or universal benefit."
      ],
      "mechanism": [
        "Le critère est un événement indésirable clinique, non l’activité enzymatique mesurée. L’essai évalue une stratégie, pas l’exactitude d’une prédiction enzymatique.",
        "The endpoint is a clinical adverse event, not measured enzyme activity. The trial evaluates a strategy, not enzyme prediction accuracy."
      ]
    }
  }
};
const explainedChoices=Object.fromEntries(keys.map(id=>[id,new Set()]));
export function choiceExplanation(id,key,value,lang){
 const row=choiceExplanations[id]?.[key]?.[String(value)] ?? (id==='mechanistic'&&key==='alternative'?choiceExplanations.mechanistic.mode[String(value)]:null);
 if(row)return tr(lang,row);
 if(id==='mechanistic'&&['buildA','buildB'].includes(key)&&value!=='pending'){
  if(Number(value)===0)return t(lang,'Trois copies *4 ne rendent pas compte de la signature *2 détectée. Il faut au moins une copie de chaque signature.','Three *4 copies cannot explain the detected *2 signature. At least one copy of each signature is required.');
  if(Number(value)===3)return t(lang,'Trois copies *2 ne rendent pas compte de la signature *4 détectée. Il faut au moins une copie de chaque signature.','Three *2 copies cannot explain the detected *4 signature. At least one copy of each signature is required.');
  if([1,2].includes(Number(value)))return t(lang,'Cette répartition explique les deux signatures et les trois copies. Comparez-la à une autre répartition distincte avant de conclure.','This distribution explains both signatures and three copies. Compare it with a distinct distribution before concluding.');
 }
 return '';
}
function explainedField(id,lang,key,label,options,value,chosen=true){
 if(!chosen)return field(key,label,[['pending',t(lang,'Choisir explicitement…','Make an explicit choice…')],...options],'pending');
 const message=choiceExplanation(id,key,value,lang);
 const explain=message?'<button type="button" class="pgx-choice-explain" data-case-explain="'+key+'">'+t(lang,'Pourquoi ce choix ?','Why this choice?')+'</button><p class="pgx-note" id="case-feedback-'+key+'" data-case-feedback="'+key+'" role="status">'+(explainedChoices[id].has(key)?message:'')+'</p>':'';
 return field(key,label,options,value)+explain;
}

const plot=(lang,points,unit,max)=>{const X=d=>40+d/28*440,Y=y=>145-y/max*120;return `<svg class="pgx-plot" viewBox="0 0 510 185" role="img" aria-label="${unit}"><text x="40" y="13">${unit}</text>${[0,.25,.5,.75,1].map(f=>`<line x1="40" x2="480" y1="${Y(max*f)}" y2="${Y(max*f)}" stroke="currentColor" opacity=".15"/><text x="35" y="${Y(max*f)+4}" text-anchor="end">${fmt(lang,max*f,1)}</text>`).join('')}${[0,7,14,28].map(d=>`<text x="${X(d)}" y="164" text-anchor="middle">${d}</text>`).join('')}<text x="260" y="181" text-anchor="middle">${t(lang,'Jour','Day')}</text>${points.map(([d,y,valid])=>`<circle cx="${X(d)}" cy="${Y(y)}" r="5" fill="${valid?'var(--ex-accent)':'none'}" stroke="var(--ex-accent)" stroke-width="2"/>`).join('')}</svg>`};
function phenotypeView(lang,s){
 const T=(fr,en)=>t(lang,fr,en),f=x=>fmt(lang,x,3),a=phenotypeAnalysis(s),percent=x=>f(100*x)+' %',choices=(k,label,options)=>explainedField('phenotype',lang,k,label,options,s[k],k==='method'?s.methodChosen:k==='qc'?s.qcChosen:true),block=(h,p)=>`<div class="pgx-case"><strong>${h}</strong><p>${p}</p></div>`;
 const method=s.method==='joint'?T('Ratios + clairance indépendante','Ratios + independent clearance'):T('Ratios seuls','Ratios only');
 const qc=s.qc==='ratio-only'?T('Exclure seulement le ratio J14','Exclude only day 14 ratio'):s.qc==='visit'?T('Exclure toute la visite J14','Exclude entire day 14 visit'):T('Mélanger les horaires','Pool sampling times');
 const direction=[['pending',T('Choisir une prédiction…','Choose a prediction…')],['lower',T('Diminue','Decreases')],['same',T('Stable','Unchanged')],['higher',T('Augmente','Increases')]];
 const replay=s.revealed?block(T('Rejeu pédagogique','Teaching replay'),T('J28 a déjà été consulté dans ce navigateur ; les nouvelles hypothèses ne sont pas indépendantes de cette lecture.','Day 28 was already viewed in this browser; new hypotheses are not independent of that evidence.')):'';
 const predictionFeedback=(key,observed)=>block(T('Prédiction confrontée aux mesures','Prediction compared with measurements'),T('Votre prédiction : ','Your prediction: ')+direction.find(x=>x[0]===s[key])[1]+' · '+T('Observation : ','Observation: ')+direction.find(x=>x[0]===observed)[1]+'. '+(s[key]===observed?T('Direction concordante, sans preuve de causalité.','Direction agrees, without proving causality.'):(key==='phenPrediction'?(s[key]==='same'?T('La stabilité supposerait un ratio inchangé ; les valeurs comparables diminuent.','Stability would imply an unchanged ratio; comparable values decline.'):T('Une hausse impliquerait plus de métabolite relativement au parent ; les mesures montrent le contraire.','An increase would imply more metabolite relative to parent; measurements show the opposite.')):(s[key]==='same'?T('La stabilité ne rend pas compte de la remontée du ratio après retrait du facteur.','Stability does not account for ratio recovery after factor withdrawal.'):T('Une baisse supplémentaire contredit la remontée mesurée après retrait du facteur.','A further decline contradicts the measured recovery after factor withdrawal.')))+T(' La direction diffère : le ratio ne suffit pas à prouver le mécanisme.',' The direction differs: the ratio alone does not establish mechanism.')));
 const timing=block(T('Registre des visites','Visit log'),T('J0 : DBS 2 h, sans exposition. J7 : DBS 2 h, exposé. J14 : DBS 3 h, exposé ; CL IV indépendante. J28 : après disparition du facteur, réservé.','Day 0: 2 h DBS, unexposed. Day 7: 2 h DBS, exposed. Day 14: 3 h DBS, exposed; independent IV CL. Day 28: after factor withdrawal, held out.'));
 const table=`<div class="pgx-table" role="region" aria-label="${T('Données simulées','Simulated data')}" tabindex="0"><table><thead><tr><th>${T('Jour','Day')}</th><th>${T('DBS (h)','DBS (h)')}</th><th>${T('Parent','Parent')}</th><th>${T('Métabolite','Metabolite')}</th><th>CL (L/h)</th></tr></thead><tbody>${visits.slice(0,3).map(v=>`<tr><td>${v.day}</td><td>${v.time}</td><td>${f(v.parent)}</td><td>${f(v.met)}</td><td>${f(v.cl)}</td></tr>`).join('')}</tbody></table></div>`;
 const results=`<div class="pgx-metrics">${metric(T('Ratio basal','Baseline ratio'),f(a.base))}${metric(T('Ratio exposé','Exposed ratio'),f(a.ratio))}${metric(T('Variation du ratio','Ratio change'),percent(a.ratioChange))}${metric(T('Visites ratio retenues','Included ratio visits'),a.ratioN)}${s.method==='joint'?metric(T('CL exposée moyenne','Mean exposed CL'),f(a.clMean)+' L/h')+metric(T('AUC IV relative à CL moyenne','Relative IV AUC at mean CL'),'×'+f(a.aucRatio))+metric(T('Visites CL retenues','Included CL visits'),a.clN):''}</div>`;
 switch(s.step){
 case 0:return replay+block(T('Dossier fictif longitudinal','Fictional longitudinal report'),T('Génotypage CYP2D6 *1/*1, deux copies documentées ; score 2, phénotype génétique normal. Des mesures répétées avant, pendant et après une exposition à un inhibiteur index sont simulées. Question : une discordance fonctionnelle apparaît-elle, et les mesures permettent-elles de l’expliquer ?','CYP2D6 *1/*1, two documented copies; score 2, normal genetic phenotype. Repeat measurements before, during and after exposure to an index inhibitor are simulated. Question: does functional discordance arise, and can measurements explain it?'))+choices('method',T('Plan d’analyse','Analysis plan'),[['joint',T('Ratios + CL indépendante','Ratios + independent CL')],['ratio',T('Ratios seuls (analyse prudente)','Ratios only (conservative)')]])+T('<p>Les données sont entièrement fictives ; Gloor étudie l’association génotype–ratio, pas ce dossier.</p>','<p>All values are fictional; Gloor studies genotype–ratio association, not this case.</p>');
 case 1:return timing+block(T('Contrôle qualité','Quality control'),T('Le protocole de comparaison Gloor utilise un prélèvement DBS à 2 h. J14 est à 3 h ; sa CL IV est une mesure indépendante. Les concentrations seront ouvertes après votre prédiction. Concentrations sur une même échelle arbitraire, aucun seuil clinique.','Gloor comparison protocol uses 2 h DBS. Day 14 is at 3 h; its IV CL is independently measured. Concentrations will be opened after your prediction. Concentrations on a common arbitrary scale, no clinical cutoff.'))+choices('qc',T('Règle d’exclusion préspécifiée','Prespecified exclusion rule'),[['ratio-only',T('Exclure le ratio J14 ; garder sa CL si analysée','Exclude day 14 ratio; retain its CL if analysed')],['visit',T('Exclure toute la visite J14','Exclude entire day 14 visit')],['pool',T('Mélanger les ratios 2 h et 3 h','Pool 2 h and 3 h ratios')]])+(s.qc==='pool'?block(T('Hypothèse à tester','Assumption to test'),T('Cette stratégie sera testée : observez son effet sur le ratio avant de retenir une analyse finale.','This strategy will be tested: observe its effect on the ratio before selecting a final analysis.')):'');
 case 2:return replay+choices('phenPrediction',T('Avant les mesures : le ratio métabolite/parent à J7 sera-t-il plus faible ou plus élevé qu’à J0 ?','Before measurements: will the day 7 metabolite/parent ratio be lower or higher than at day 0?'),direction)+block(T('Méthode retenue','Selected method'),method+' · '+qc)+ (s.method==='joint'?T('<p>Modèle IV fictif : CL/CLref = (1 − fm) + fm × activité relative. La fraction métabolisée est supposée, non estimée par les ratios. CLref = 10 L/h.</p>','<p>Fictional IV model: CL/CLref = (1 − fm) + fm × relative activity. The metabolized fraction is assumed, not estimated from ratios. CLref = 10 L/h.</p>')+choices('fm','fm',[.4,.5,.6,.7,.8,.9].map(v=>[v,percent(v)]))+choices('recovery',T('Récupération attendue à J28, à fixer avant lecture des données réservées','Expected day 28 recovery, specify before viewing held-out data'),[.8,.9,1].map(v=>[v,percent(v)])):T('<p>Comparer le ratio au niveau basal, sans convertir ce ratio en activité absolue ni en CL.</p>','<p>Compare the ratio with baseline, without converting it into absolute activity or CL.</p>'));
 case 3:return predictionFeedback('phenPrediction','lower')+(s.qc==='pool'?block(T('Conséquence de votre mélange','Consequence of pooling'),T('Ratio exposé avec J14 : ','Exposed ratio including day 14: ')+f(a.ratio)+' · '+T('Ratio à 2 h seulement : ','2 h ratio only: ')+f(phenotypeAnalysis({...s,qc:'ratio-only'}).ratio)+'. '+T('Le changement est calculé sur des horaires différents : ce n’est pas un indice comparable. Révisez le contrôle qualité avant la validation.','The change uses different sampling times: it is not a comparable index. Revise quality control before validation.')):'')+(s.method==='joint'&&a.activity.activity===null?block(T('Bilan de clairance impossible','Impossible clearance balance'),T('CL mesurée : ','Measured CL: ')+f(a.clMean)+' L/h · '+T('CL minimale sans activité CYP2D6 : ','Minimum CL without CYP2D6 activity: ')+f(10*(1-s.fm))+' L/h. '+T('La clairance observée est plus faible que les voies alternatives supposées. Révisez fm ou retenez les ratios seuls ; une activité négative n’est pas biologique.','Observed clearance is below the assumed alternative pathways. Revise fm or retain ratios only; negative activity is not biological.')):'')+results+'<details><summary>'+T('Données brutes simulées','Raw simulated data')+'</summary>'+table+'</details>'+plot(lang,visits.slice(0,3).map(v=>[v.day,v.met/v.parent,v.time===2||s.qc==='pool']),T('Ratio métabolite/substrat','Metabolite/parent ratio'),2)+(s.qc==='pool'?T('<p>Le point J14 est inclus dans votre analyse exploratoire, malgré son horaire différent.</p>','<p>Day 14 is included in your exploratory analysis despite its different sampling time.</p>'):T('<p>Point vide : horaire non comparable ; exclu de l’estimation du ratio. Diminution compatible avec une modification fonctionnelle, pas preuve de causalité.</p>','<p>Open point: incompatible sampling time; excluded from ratio estimate. Decrease compatible with functional change, not proof of causality.</p>'))+(s.method==='joint'?plot(lang,visits.slice(0,3).map(v=>[v.day,v.cl,v.day!==14||s.qc!=='visit']),'CL (L/h)',10)+metric(T('Activité relative compatible sous fm choisi','Compatible relative activity under selected fm'),(a.activity.activity===null?T('Incompatible','Incompatible'):percent(a.activity.activity)))+T('<p>À dose IV identique et CL constante dans chaque expérience : D/CL moyenne n’est pas la moyenne de D/CL. Ici, les rapports sont respectivement ','<p>At equal IV dose and constant CL within each experiment: D/mean CL is not mean D/CL. Here, ratios are respectively ')+f(a.aucRatio)+' / '+f(a.meanAucRatio)+'.</p>': '');
 case 4:return replay+choices('phenRecovery',T('Avant J28 : après disparition du facteur, le ratio remontera-t-il par rapport à J7 ?','Before day 28: after factor withdrawal, will the ratio rise relative to day 7?'),direction)+results+(s.method==='joint'?choices('altFm',T('Hypothèse alternative de fm','Alternative fm assumption'),[.4,.5,.6,.7,.8,.9].map(v=>[v,percent(v)]))+`<div class="pgx-metrics">${metric(T('Activité principale','Main activity'),percent(a.activity.activity))}${metric(T('Activité alternative','Alternative activity'),a.sensitivity.activity===null?T('Incompatible','Incompatible'):percent(a.sensitivity.activity))}</div>`+T('<p>Le même changement de CL peut correspondre à différentes activités. Une valeur négative signale une incompatibilité du modèle, non une activité négative.</p>','<p>The same CL change may correspond to different activities. A negative value signals model incompatibility, not negative activity.</p>'):T('<p>Le ratio dépend aussi de la cinétique du métabolite, de l’horaire et de la méthode. Aucune conversion quantitative en activité absolue n’est justifiée. Les corrélations de rang ne sont pas une calibration quantitative.</p>','<p>The ratio also depends on metabolite kinetics, timing and assay. No quantitative conversion to absolute activity is justified. Rank correlations are not a quantitative calibration.</p>'))+block(T('Confronter aux données publiées : Gloor, tableau 2','Compare with published evidence: Gloor, Table 2'),T('CYP2D6 : corrélation de Spearman entre score génétique et ratio mesuré, ρ = 0,60 (288 volontaires) et 0,55 (487 patients). Les distributions se chevauchent ; ces corrélations ne donnent ni une erreur de prédiction individuelle ni une conversion ratio → CL. Le dossier longitudinal est fictif.','CYP2D6: Spearman correlation between genetic score and measured ratio, ρ = 0.60 (288 volunteers) and 0.55 (487 patients). Distributions overlap; these correlations give neither individual prediction error nor a ratio-to-CL conversion. The longitudinal case is fictional.'))+'<p><a href="https://doi.org/10.1111/bcp.16368">Gloor et al. (2025), Table 2</a></p>';
 case 5:return predictionFeedback('phenRecovery','higher')+block(T('Visite réservée J28','Held-out day 28'),T('Le scénario indique la disparition du facteur contextuel. Mesures réservées : ratio 1,65. Une seule visite, pas de validation externe.','The scenario states that the contextual factor is absent. Held-out measures: ratio 1.65. One visit, not external validation.'))+plot(lang,visits.map(v=>[v.day,v.met/v.parent,v.time===2]),T('Ratio métabolique','Metabolic ratio'),2)+(s.method==='joint'?`<p>${T('Hypothèse enregistrée','Recorded assumption')}: ${percent(s.recovery)} · ${s.posthoc?T('révision post hoc après lecture de J28','post hoc revision after seeing day 28'):T('fixée avant lecture de J28','specified before viewing day 28')}</p><div class="pgx-metrics">${metric(T('CL prédite sous cette hypothèse','CL predicted under assumption'),f(a.prediction)+' L/h')}${metric(T('CL réservée','Held-out CL'),f(a.holdoutCL)+' L/h')}${metric(T('Écart absolu','Absolute error'),f(a.error)+' L/h')}</div>`+T('<p>Une seule visite réservée ne constitue pas une validation externe. Une modification ultérieure du plan ou du modèle est signalée comme post hoc.</p>','<p>One held-out visit is not external validation. Subsequent changes to the plan or model are flagged as post hoc.</p>'):metric(T('Ratio J28 / basal','Day 28 / baseline ratio'),percent(a.followRatio/a.base)));
 default:return choices('phenVerdict',T('Que permettent d’affirmer ces mesures ?','What do these measurements establish?'),[['pending',T('Choisir…','Choose…')],['compatible',T('Discordance réversible compatible','Compatible reversible discrepancy')],['proven',T('Causalité individuelle démontrée','Individual causality proven')],['unchanged',T('Aucune modification fonctionnelle','No functional change')]])+(s.phenVerdict==='pending'?'':block(T('Vérifier votre conclusion','Check your conclusion'),s.phenVerdict==='compatible'?T('Le ratio change puis récupère partiellement ; le génotype reste stable.','Ratio changes then partially recovers; genotype remains stable.'):T('La baisse puis la récupération contredisent une absence de changement. La chronologie seule ne démontre ni causalité individuelle ni mécanisme exclusif.','Decline and recovery contradict no change. Timing alone proves neither individual causality nor exclusive mechanism.')))+(s.phenVerdict==='pending'?'':block(T('Conclusion traçable','Traceable conclusion'),T('Le génotype documenté est stable. Les mesures simulées sont compatibles avec une discordance partiellement réversible, compatible avec une phénoconversion ; elles ne démontrent ni son mécanisme exclusif ni une causalité individuelle.','Documented genotype is stable. Simulated measurements are compatible with a partially reversible discrepancy compatible with phenoconversion; they establish neither an exclusive mechanism nor individual causality.'))+`<p><strong>${T('Plan','Plan')}</strong> : ${method} · ${qc}</p>`+results+metric(T('Ratio J28 / basal','Day 28 / baseline ratio'),percent(a.followRatio/a.base))+(s.method==='joint'?`<p>fm = ${percent(s.fm)} · ${T('activité compatible','compatible activity')} ${percent(a.activity.activity)} · ${T('activité alternative','alternative activity')} (${T('fm','fm')} ${percent(s.altFm)}) : ${a.sensitivity.activity===null?T('incompatible','incompatible'):percent(a.sensitivity.activity)} · ${T('hypothèse J28','day 28 assumption')} ${percent(s.recovery)} · ${T('CL prédite / observée','predicted / observed CL')} ${f(a.prediction)} / ${f(a.holdoutCL)} L/h · ${T('écart','error')} ${f(a.error)} L/h · ${s.posthoc?T('révision post hoc','post hoc revision'):T('hypothèse préspécifiée','prespecified assumption')}</p>`:'')+T('<p>Suite : vérifier médicaments et chronologie, méthode analytique, inflammation, fonction d’organes et autres voies ; tester le modèle sur des données indépendantes. Pas de conseil posologique.</p>','<p>Next: verify medications and timing, assay, inflammation, organ function and other pathways; test the model on independent data. No dosing advice.</p>'));
 }
}
function prepareView(lang,s){
 const T=(fr,en)=>t(lang,fr,en),f=x=>fmt(lang,x),a=prepareAnalysis(s),p=x=>f(x*100)+' %',choices=(k,label,opts)=>explainedField('prepare',lang,k,label,opts,s[k],k==='pop'?s.popChosen:true),block=(h,body)=>`<div class="pgx-case"><strong>${h}</strong><p>${body}</p></div>`,pop=s.pop==='actionable'?T('Sous-groupe actionnable (analyse principale)','Actionable subgroup (primary analysis)'):T('Tous les participants analysables (analyse secondaire)','All evaluable participants (secondary analysis)'),eff=s.effect==='rd'?T('Différence de risques','Risk difference'):s.effect==='rr'?T('Risque relatif','Risk ratio'):T('Odds ratio','Odds ratio');
 const direction=[['pending',T('Choisir…','Choose…')],['lower',T('Moins fréquents','Less frequent')],['same',T('Aussi fréquents','Equally frequent')],['higher',T('Plus fréquents','More frequent')]];
 const transportOptions=[['pending',T('Choisir…','Choose…')],['larger',T('Augmente','Increases')],['same',T('Reste identique','Unchanged')],['smaller',T('Diminue','Decreases')]];
 const replay=s.revealed?block(T('Rejeu des résultats publiés','Replay of published results'),T('Vous avez déjà consulté les résultats de PREPARE dans ce navigateur. Vos nouvelles prédictions sont des exercices de rejeu, pas une validation indépendante.','You have already viewed PREPARE results in this browser. New predictions are replay exercises, not independent validation.')):'';
 const predictionFeedback=()=>block(T('Confronter votre prédiction','Compare your prediction'),T('Votre prédiction : ','Your prediction: ')+direction.find(x=>x[0]===s.preparePrediction)[1]+' · '+T('Observation brute : risque inférieur sous stratégie PGx.','Crude observation: lower risk under the PGx strategy.')+' '+(s.preparePrediction==='lower'?T('Direction concordante.','Direction agrees.'):(s.preparePrediction==='same'?T('La direction diffère : les risques observés ne sont pas égaux. Une absence de différence ne peut pas être déduite des effectifs seuls.','The direction differs: observed risks are not equal. Absence of a difference cannot be inferred from counts alone.'):T('La direction diffère : vous avez prédit plus d’événements sous PGx, mais la proportion événements/dénominateur est plus faible.','The direction differs: you predicted more events under PGx, but the event count divided by its denominator is lower.'))));
 const effectValue=s.effect==='rd'?f(100*a.rd)+' '+T('points','points'):f(a.selected);
 const miss=missingSensitivity(s.missing),missingLabels={none:T('Aucun perdu de vue avec événement','No lost participant with an event'),both:T('Tous les perdus de vue avec événement','All lost participants with an event'),pgx:T('Événement chez tous les perdus de vue PGx seulement','Event in all PGx losses only'),control:T('Événement chez tous les perdus de vue témoins seulement','Event in all control losses only')};
 const flow=T('Flux publié : 3 342 / 3 602 assignés, 52 / 47 retraits de consentement, 367 / 285 perdus de vue (PGx / témoin).','Published flow: 3,342 / 3,602 assigned, 52 / 47 consent withdrawals, 367 / 285 lost to follow-up (PGx / control).');
 const missingView=(interactive=false)=>s.pop!=='all'?'<p>'+T('Les effectifs manquants spécifiques au sous-groupe actionnable ne sont pas fournis dans les données agrégées utilisées ici. Pas d’imputation pour ce sous-groupe.','Actionable-subgroup-specific missing counts are unavailable in the aggregate data used here. No imputation for this subgroup.')+'</p>':block(T('Sensibilité aux pertes de suivi (hypothétique)','Missing-follow-up sensitivity (hypothetical)'),flow)+(interactive?choices('missing',T('Scénario extrême de données manquantes','Extreme missing-data scenario'),Object.entries(missingLabels)):'<p>'+missingLabels[s.missing]+'</p>')+`<div class="pgx-metrics">${metric(T('Risque PGx hypothétique','Hypothetical PGx risk'),p(miss.a))}${metric(T('Risque témoin hypothétique','Hypothetical control risk'),p(miss.b))}${metric(T('RD hypothétique','Hypothetical RD'),f(100*miss.rd)+' '+T('points','points'))}</div><p>${miss.pgxEvents} / ${miss.pgxN} · ${miss.controlEvents} / ${miss.controlN}</p>`+T('<p>Les retraits de consentement sont exclus des dénominateurs. Ces hypothèses extrêmes illustrent un biais potentiel ; elles ne reproduisent pas l’analyse de PREPARE et ne corrigent pas le plan en grappes.</p>','<p>Consent withdrawals are excluded from denominators. These extreme assumptions illustrate potential bias; they neither reproduce PREPARE analysis nor account for the cluster design.</p>');
 const orChart=()=>{const x=v=>42+(Math.log(v)-Math.log(.4))/(Math.log(1.6)-Math.log(.4))*420;return `<svg class="pgx-plot" viewBox="0 0 510 140" role="img" aria-label="${T('Odds ratio publié et intervalle de confiance','Published odds ratio and confidence interval')}: ${f(a.q.or)} [${a.q.ci.map(f).join(' – ')}]"><line x1="${x(1)}" x2="${x(1)}" y1="15" y2="100" stroke="currentColor" stroke-dasharray="4 4"/><line x1="${x(.4)}" x2="${x(1.6)}" y1="100" y2="100" stroke="currentColor"/>${[.4,.5,.7,1,1.4,1.6].map(v=>`<text x="${x(v)}" y="118" text-anchor="middle">${f(v)}</text>`).join('')}<line x1="${x(a.q.ci[0])}" x2="${x(a.q.ci[1])}" y1="56" y2="56" stroke="var(--ex-accent)" stroke-width="4"/><circle cx="${x(a.q.or)}" cy="56" r="6" fill="var(--ex-accent)" stroke="currentColor"/><text x="255" y="135" text-anchor="middle">OR · ${T('échelle log','log scale')}</text></svg>`};

 const results=`<p><strong>${pop}</strong></p><div class="pgx-metrics">${metric(T('PGx : événements / n','PGx: events / n'),a.q.events+' / '+a.q.n)}${metric(T('Témoin : événements / n','Control: events / n'),a.q.controlEvents+' / '+a.q.controlN)}${metric(T('Risque PGx','PGx risk'),p(a.a))}${metric(T('Risque témoin','Control risk'),p(a.b))}${metric(eff,effectValue)}</div><div class="pgx-bars">${[[T('Stratégie PGx','PGx strategy'),a.a],[T('Soins usuels','Usual care'),a.b]].map(([label,v])=>`<div><div class="pgx-bar-label"><span>${label}</span><strong>${p(v)}</strong></div><div class="pgx-bar-track"><span style="width:${100*v}%"></span></div></div>`).join('')}</div>`;
 switch(s.step){
 case 0:return replay+block(T('Question : utilité clinique','Question: clinical utility'),T('PREPARE évalue une stratégie de génotypage préemptif sur 12 gènes et les événements indésirables cliniquement pertinents. Distinguez l’association génotype–métabolisme du bénéfice d’une stratégie de soins.','PREPARE evaluates a preemptive 12-gene genotyping strategy and clinically relevant adverse drug reactions. Distinguish genotype–metabolism association from benefit of a care strategy.'))+T('<p>Étude multicentrique ouverte, randomisée en grappes avec crossover. 6 944 inclus. Critère : événement indésirable cliniquement pertinent dans les 12 semaines. Nous réanalysons uniquement les proportions agrégées publiées.</p>','<p>Open-label multicentre cluster-randomized crossover study. 6,944 enrolled. Endpoint: clinically relevant adverse drug reaction within 12 weeks. We reanalyse published aggregate proportions only.</p>');
 case 1:return block(T('Population et données','Population and data'),T('L’analyse principale porte sur les résultats actionnables pour le médicament index. L’analyse de tous les participants évaluables est secondaire dans la procédure hiérarchique. Les dénominateurs analysés ne sont pas l’effectif total inclus.','Primary analysis concerns actionable results for the index drug. All evaluable participants are secondary in the hierarchical procedure. Analysed denominators are not the total enrolled.'))+choices('pop',T('Population que vous décrivez','Population you describe'),[['actionable',T('Actionnable : n = 1 558','Actionable: n = 1,558')],['all',T('Tous évaluables : n = 6 193 (secondaire)','All evaluable: n = 6,193 (secondary)')]])+T('<p>Les événements seront révélés après le choix de la mesure et votre prédiction.</p>','<p>Events will be revealed after choosing an effect measure and recording a prediction.</p>');
 case 2:return replay+choices('preparePrediction',T('Avant les résultats : les événements seront-ils moins fréquents avec la stratégie PGx ?','Before the results: will events be less frequent with the PGx strategy?'),direction)+choices('effect',T('Estimand descriptif principal de votre rapport','Main descriptive estimand of your report'),[['rd',T('Différence absolue de risques','Absolute risk difference')],['rr',T('Rapport des risques','Risk ratio')],['or',T('Rapport des odds','Odds ratio')]])+T('<p>Les trois estimands sont défendables s’ils sont clairement nommés. Une réduction des odds n’est pas une réduction absolue du risque.</p>','<p>All three estimands are defensible if clearly named. An odds reduction is not an absolute risk reduction.</p>');
 case 3:return predictionFeedback()+results+`<p>${T('Autres estimands bruts, pour comparaison','Other crude estimands, for comparison')} : RD ${f(a.rd*100)} ${T('points','points')} · RR ${f(a.rr)} · OR ${f(a.or)}</p>`+T('<p>Les calculs bruts ne reproduisent pas l’analyse de l’essai tenant compte du plan.</p>','<p>Crude calculations do not reproduce the trial’s design-aware analysis.</p>')+block(T('Trois interprétations, pas trois effets équivalents','Three interpretations, not three equivalent effects'),T('Pour ces proportions brutes : réduction relative des risques ','For these crude proportions: relative risk reduction ')+p(1-a.rr)+' · '+T('réduction relative des odds ','relative odds reduction ')+p(1-a.or)+' · '+T('différence absolue de risques ','absolute risk difference ')+f(100*a.rd)+' '+T('points. Un OR publié de 0,70 ne signifie pas une réduction de 30 % du risque.','points. A published OR of 0.70 does not mean a 30% reduction in risk.'));
 case 4:return choices('design',T('Interprétation de l’incertitude','Interpretation of uncertainty'),[['cluster',T('Utiliser l’OR et l’IC publiés ; respecter le plan en grappes','Use published OR and CI; respect cluster design')],['independent',T('Tester un IC naïf : observations indépendantes','Try a naive CI: independent observations')]])+(s.design==='independent'?block(T('Calcul exploratoire sous indépendance','Exploratory independence calculation'),'OR '+f(prepareNaiveOR(s.pop).or)+' · IC/CI 95 % ['+prepareNaiveOR(s.pop).ci.map(f).join(' ; ')+'] · '+T('IC de Wald brut : hypothèse binomiale indépendante.','Crude Wald CI: independent binomial assumption.')):'')+block(T('Résultat publié','Published result'),'OR '+f(a.q.or)+' · IC/CI 95 % ['+a.q.ci.map(f).join(' ; ')+']')+orChart()+(s.design==='independent'?T('<p>Comparez les deux intervalles : même une proximité numérique ne valide pas l’hypothèse d’indépendance. L’agrégat ne permet pas de reconstruire les grappes et périodes. Retenez le résultat publié pour l’inférence.</p>','<p>Compare the intervals: numerical similarity does not validate independence. Aggregates cannot reconstruct clusters and periods. Retain the published result for inference.</p>'):T('<p>Essai ouvert, pertes de suivi et différences de contexte : examiner les biais. L’IC de l’OR publié n’est pas un IC de la RD brute.</p>','<p>Open-label trial, losses to follow-up and context differences: examine bias. Published OR CI is not a CI for the crude RD.</p>'))+missingView(true);
 case 5:return choices('prepareTransport',T('Sous RR constant inférieur à 1 : si le risque de base passe de 5 % à 35 %, que devient l’ampleur du bénéfice absolu ?','With constant RR below 1: if baseline risk rises from 5% to 35%, what happens to absolute benefit magnitude?'),transportOptions)+(s.prepareTransport==='pending'?'':block(T('Vérifier la prédiction','Check the prediction'),T('Réduction absolue simulée à 5 % : ','Simulated absolute reduction at 5%: ')+f(5*(1-a.rr))+' '+T('points ; à 35 % : ','points; at 35%: ')+f(35*(1-a.rr))+' '+T('points. ','points. ')+(s.prepareTransport==='larger'?T('Direction concordante.','Direction agrees.'):T('La différence augmente avec le risque de base sous cette hypothèse.','The difference increases with baseline risk under this assumption.')))+choices('baseline',T('Risque de base hypothétique dans un autre contexte','Hypothetical baseline risk in another context'),[.05,.10,.15,.25,.35].map(v=>[v,p(v)]))+`<div class="pgx-metrics">${metric(T('Risque simulé sous RR constant','Simulated risk under constant RR'),p(a.transportRisk))}${metric(T('Différence absolue simulée','Simulated absolute difference'),f(a.transportRD*100)+' '+T('points','points'))}</div>`+T('<p>Analyse de sensibilité fictive : RR brut supposé transportable, sans preuve. Ne pas traiter ces valeurs comme résultats de PREPARE ou prévisions d’un autre centre.</p>','<p>Fictional sensitivity analysis: crude RR assumed transportable, without evidence. Do not treat these values as PREPARE results or forecasts for another centre.</p>'));
 default:return choices('prepareVerdict',T('Quelle conclusion est soutenue par l’étude ?','Which conclusion is supported by the study?'),[['pending',T('Choisir…','Choose…')],['context',T('Utilité dans le contexte étudié','Utility in the studied context')],['universal',T('Bénéfice universel garanti','Universal benefit guaranteed')],['mechanism',T('Activité enzymatique prédite exactement','Enzyme activity predicted exactly')]])+(s.prepareVerdict==='pending'?'':block(T('Vérifier la portée','Check scope'),s.prepareVerdict==='context'?T('La comparaison des stratégies soutient l’utilité clinique dans le contexte étudié.','The strategy comparison supports clinical utility in the studied setting.'):T('L’essai ne teste ni chaque activité enzymatique, ni un bénéfice universel. Révisez la portée de la conclusion.','The trial tests neither every enzyme activity nor universal benefit. Revise the scope of the conclusion.'))+block(T('Conclusion traçable','Traceable conclusion'),T('L’étude soutient l’utilité de la stratégie PGx dans son contexte et pour les populations analysées. Elle ne démontre pas la prédiction exacte de chaque activité enzymatique ou un bénéfice universel.','The study supports utility of the PGx strategy in its setting and analysed populations. It does not establish exact prediction of each enzyme activity or universal benefit.'))+results+`<p>${T('Estimand choisi','Selected estimand')}: ${eff} · OR ${T('publié','published')} ${f(a.q.or)} [${a.q.ci.map(f).join(' ; ')}]</p><p>${T('Scénario de transportabilité fictif','Fictional transportability scenario')}: ${p(s.baseline)} → ${p(a.transportRisk)} · ${T('différence','difference')} ${f(a.transportRD*100)} ${T('points','points')}</p>`+T('<p>Vérifier la validité externe, les pertes de suivi, les médicaments concernés et le respect des recommandations avant toute extrapolation. Aucun résultat individuel ni conseil de prescription.</p>','<p>Check external validity, loss to follow-up, covered drugs and adherence to guidelines before extrapolation. No individual result or prescribing advice.</p>')+missingView(false));
 }
}

function mechanismView(lang,s){
 const T=(fr,en)=>t(lang,fr,en),f=(x,d=3)=>fmt(lang,x,d),p=x=>f(100*x,1)+' %',a=mechanismAnalysis(s),q=mechanismParameters(s),choices=(k,label,options)=>explainedField('mechanistic',lang,k,label,options,s[k]);
 const block=(h,body)=>'<div class="pgx-case"><strong>'+h+'</strong><p>'+body+'</p></div>';
 const modes=[['turnover',T('Inactivation et renouvellement','Inactivation and turnover')],['instant',T('Inhibition réversible instantanée','Instant reversible inhibition')],['none',T('Aucune interaction','No interaction')]];
 const ph=score=>phenotype(score)==='nm'?T('Normal (NM)','Normal (NM)'):T('Intermédiaire (IM)','Intermediate (IM)');
 const sources='<p><a href="https://doi.org/10.1111/cts.12692">CPIC / DPWG (2020)</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/15788540/">'+T('Inactivation CYP2D6 : modèle publié (2005)','CYP2D6 inactivation: published model (2005)')+'</a> · <a href="https://www.clinpgx.org/">ClinPGx</a></p>';
 // Compact labelled records avoid splitting words or numbers in narrow report tables.
 const precise=x=>x!==0&&Math.abs(x)<.00001?new Intl.NumberFormat(lang,{notation:'scientific',maximumSignificantDigits:3}).format(x):f(x,5);
 const record=(heading,items)=>'<article class="pgx-mechanism-record"><h4>'+heading+'</h4><dl>'+items.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl></article>';
 const records=(label,items)=>'<section class="pgx-mechanism-records" aria-label="'+label+'">'+items.join('')+'</section>';
 const cand=(candidates=a.candidates)=>records(T('Diplotypes possibles','Possible diplotypes'),candidates.map(c=>record(c.diplotype,[['AS',c.score],[T('Phénotype prédit','Predicted phenotype'),ph(c.score)],[T('Activité basale fictive','Fictional basal activity'),p(c.score/2)]])));

 const copies=(candidates=a.candidates)=>'<div class="pgx-case-copies" aria-label="'+T('Assignation des copies compatible avec le compte rendu','Copy assignment compatible with the report')+'">'+candidates.map(v=>{const homologs=v.assignment==='functional'?[['*2','*2'],['*4']]:[['*2'],['*4','*4']];return '<article><strong>'+v.diplotype+' · AS '+v.score+'</strong>'+homologs.map((alleles,i)=>'<div class="pgx-homolog"><span>'+T('Chr.','Chr.')+' '+(i+1)+'</span><div>'+alleles.map(k=>'<b class="'+(k==='*4'?'pgx-null-copy':'pgx-functional-copy')+'">'+k+'</b>').join('')+'</div></div>').join('')+'</article>'}).join('')+'<p class="pgx-note">'+T('*2 : fonction normale assignée ; *4 : absence de fonction assignée. Schéma de copies résolues dans chaque hypothèse, non résultat moléculaire observé.','*2: assigned normal function; *4: assigned no function. Resolved copies within each hypothesis, not an observed molecular result.')+'</p></div>';
 const timeline=()=>{const X=h=>42+440*h/192,Y=v=>142-112*v;const path=Array.from({length:193},(_,i)=>(i?'L':'M')+X(i).toFixed(2)+','+Y(mechanismPool(i,q)).toFixed(2)).join(' ');return '<svg class="pgx-plot" viewBox="0 0 510 185" role="img" aria-label="'+T('Fraction enzymatique active dans le temps','Active enzyme fraction over time')+'"><rect x="'+X(24)+'" y="30" width="'+(X(96)-X(24))+'" height="112" fill="var(--ex-subtle)"/><text x="42" y="16">'+T('Enzyme active / niveau basal','Active enzyme / baseline')+'</text>'+[0,.5,1].map(v=>'<line x1="42" x2="482" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="currentColor" opacity=".2"/><text x="35" y="'+(Y(v)+4)+'" text-anchor="end">'+f(v,1)+'</text>').join('')+[0,24,72,96,168,192].map(v=>'<text x="'+X(v)+'" y="161" text-anchor="middle">'+v+'</text>').join('')+'<path d="'+path+'" stroke="var(--ex-accent)" fill="none" stroke-width="2.5"/><text x="260" y="180" text-anchor="middle">'+T('Temps (h) ; signal 24–96 h','Time (h); signal 24–96 h')+'</text></svg><p>'+T('Fraction active à H72 : ','Active fraction at H72: ')+p(mechanismPool(72,q))+' · '+T('H168 : ','H168: ')+p(mechanismPool(168,q))+'</p>'};
 const results=(j,fits)=>{const v=mechanismVisits[j],X=h=>42+h/24*440,Y=c=>143-c/2*112,points=mechanismObservations[j].flatMap(x=>x.h===null?(s.qc==='pool'?[{...x,h:8,imputed:true}]:[]):[x]);return '<svg class="pgx-plot" viewBox="0 0 510 185" role="img" aria-label="'+T('Concentrations prédites et observations simulées','Predicted concentrations and simulated observations')+'"><text x="42" y="15">C (mg/L)</text>'+[0,.5,1,1.5,2].map(c=>'<line x1="42" x2="482" y1="'+Y(c)+'" y2="'+Y(c)+'" stroke="currentColor" opacity=".15"/><text x="35" y="'+(Y(c)+4)+'" text-anchor="end">'+f(c,1)+'</text>').join('')+[0,6,12,18,24].map(h=>'<text x="'+X(h)+'" y="163" text-anchor="middle">'+h+'</text>').join('')+fits.map((fit,i)=>'<path d="'+Array.from({length:49},(_,k)=>(k?'L':'M')+X(k/2).toFixed(2)+','+Y(mechanismConcentration(fit.score,v.t,k/2,q)).toFixed(2)).join(' ')+'" fill="none" stroke="var(--ex-accent)" stroke-width="2" '+(i?'stroke-dasharray="6 4"':'')+'/>').join('')+points.map(x=>'<circle cx="'+X(x.h)+'" cy="'+Y(x.c)+'" r="'+(x.imputed?'5':'4')+'" fill="'+(x.imputed?'none':'var(--ink)')+'" stroke="'+(x.imputed?'var(--ink)':'var(--panel)')+'" stroke-width="1.5"'+(x.imputed?' stroke-dasharray="2 2"':'')+'/>').join('')+'<text x="260" y="181" text-anchor="middle">'+T('Temps après sonde (h)','Time after probe (h)')+'</text></svg><p>'+T('● Observations simulées ; cercle vide en pointillé : heure imputée à tort, si présente. Ligne continue : premier diplotype ; tirets : second, si présent.','● Simulated observations; dashed open circle: unjustified imputed time, if present. Solid line: first diplotype; dashed: second, if present.')+'</p><details><summary>'+T('Prédictions et résidus détaillés','Detailed predictions and residuals')+'</summary><div class="pgx-table" tabindex="0" role="region" aria-label="'+T('Prédictions et résidus','Predictions and residuals')+'"><table><thead><tr><th>AS</th><th>h</th><th>'+T('Observé','Observed')+'</th><th>'+T('Prédit','Predicted')+'</th><th>'+T('Obs − préd','Obs − pred')+'</th></tr></thead><tbody>'+fits.flatMap(g=>g.rows.map(r=>'<tr><td>'+g.score+'</td><td>'+r.h+(r.imputed?'*':'')+'</td><td>'+f(r.c)+'</td><td>'+f(r.pred)+'</td><td>'+f(r.c-r.pred)+'</td></tr>')).join('')+'</tbody></table></div></details>'+fits.map(g=>metric('AS '+g.score+' · MAE (mg/L)',precise(g.mae))).join('')};
 const comparative=(first,second)=>records(T('Comparaison des erreurs','Error comparison'),first.map((x,i)=>record('AS '+x.score+' · MAE (mg/L)',[[T('Modèle principal','Primary model'),precise(x.mae)],[T('Modèle concurrent','Competing model'),precise(second[i].mae)]])));
 const raw=()=>'<div class="pgx-table" role="region" tabindex="0" aria-label="'+T('Données brutes simulées H0 et H72','Raw simulated H0 and H72 data')+'"><table><thead><tr><th>'+T('Expérience','Experiment')+'</th><th>'+T('Temps après sonde (h)','Time after probe (h)')+'</th><th>C (mg/L)</th></tr></thead><tbody>'+mechanismObservations.slice(0,2).flatMap((rows,j)=>rows.map(r=>'<tr><td>H'+mechanismVisits[j].t+'</td><td>'+(r.h===null?T('Manquant','Missing'):r.h)+'</td><td>'+f(r.c)+'</td></tr>')).join('')+'</tbody></table></div>';
 const exposure=(fits)=>records(T('Exposition prédite et effet fictif','Predicted exposure and fictional effect'),fits.map(g=>record('AS '+g.score,[[T('CL initiale (L/h)','Initial CL (L/h)'),f(g.cl)],[ 'AUC₀–₂₄ (mg·h/L)',f(g.auc)],['C8 (mg/L)',f(g.c8)],['E8/Emax',p(g.pd)]])))+'<p>'+T('AUC₀–₂₄ intégrée numériquement (pas 0,25 h), pas Dose/CL : CL peut varier pendant la mesure. E8/Emax = C8/(1 mg/L + C8) est un effet PD simulé, pas une réponse clinique.','AUC₀–₂₄ numerically integrated (0.25 h step), not Dose/CL: CL can vary during measurement. E8/Emax = C8/(1 mg/L + C8) is a simulated PD effect, not clinical response.')+'</p>';
 const chain=()=>'<div class="pgx-chain" aria-label="'+T('Chaîne du compte rendu à la réponse','Chain from report to response')+'">'+[
 ['ADN / DNA','CN = 3',T('Copies compatibles, preuve analytique à distinguer du score.','Compatible copies, analytical evidence distinct from score.')],
 ['ARN / RNA',T('Non mesuré','Not measured'),T('La transcription et l’épissage ne sont pas observés.','Transcription and splicing are not observed.')],
 [T('Protéine','Protein'),T('Non mesurée','Not measured'),T('Abondance et renouvellement restent hypothétiques.','Abundance and turnover remain hypothetical.')],
 [T('Activité','Activity'),a.candidates.map(c=>p(c.score/2)).join(' / '),T('Capacité basale AS/2 supposée ; fraction active E(t) variable.','Assumed AS/2 basal capacity; time-varying active fraction E(t).')],
 [T('Clairance','Clearance'),a.exposed.map(g=>f(g.cl)).join(' / ')+' L/h',T('CL instantanée à H72 ; voie alternative conservée.','Instantaneous CL at H72; other pathway retained.')],
 [T('Exposition','Exposure'),a.exposed.map(g=>f(g.auc)).join(' / ')+' mg·h/L',T('AUC₀–₂₄ prédite, sans ajustement aux observations.','Predicted AUC₀–₂₄ without fitting to observations.')],
 [T('Réponse PD','PD response'),a.exposed.map(g=>p(g.pd)).join(' / '),T('Effet fictif à 8 h ; bénéfice et toxicité cliniques inconnus.','Fictional 8 h effect; clinical benefit and toxicity unknown.')]
 ].map(([label,value,note],i)=>'<article class="pgx-chain-node"><span class="pgx-chain-index">0'+(i+1)+'</span><h4>'+label+'</h4><strong class="pgx-chain-value">'+value+'</strong><p>'+note+'</p></article>').join('')+'</div>';

 const partition=()=>'<div class="pgx-dyn-snapshot" id="case-clearance-flux"><h4>'+T('Où passe la clairance à H72 ?','Where does clearance go at H72?')+'</h4><p>'+T('Les barres séparent la voie CYP2D6 de la clairance restante. La fraction de référence fm ne change pas avec l’inhibiteur ; la contribution effective change.','Bars separate CYP2D6 from remaining clearance. Reference fraction fm does not change with inhibitor; effective contribution changes.')+'</p>'+a.exposed.map(g=>{const alt=10*(1-q.fm),enzyme=10*q.fm*functionalConstruction(g.score,q.functional).capacity*mechanismPool(72,q),share=100*enzyme/(alt+enzyme);return '<article data-case-flux="'+g.score+'" data-cl="'+g.cl.toFixed(8)+'"><strong>AS '+g.score+' · CL '+f(g.cl)+' L/h</strong><div class="pgx-flux-track" aria-hidden="true"><i style="width:'+share+'%"></i><b style="width:'+(100-share)+'%"></b></div><p>CYP2D6 '+f(enzyme)+' L/h · '+T('Autres voies','Other pathways')+' '+f(alt)+' L/h · '+T('Contribution CYP effective','Effective CYP contribution')+' '+f(share,1)+' %</p></article>'}).join('')+'<p class="pgx-note">'+T('Parts relatives de CL(t), pas des fractions de dose ni des mesures directes.','Relative shares of CL(t), not dose fractions or direct measurements.')+'</p></div>';
 const direction=(delta)=>Math.abs(delta)<1e-10?'same':delta>0?'higher':'lower';
 const directions=[['pending',T('Choisir une prédiction…','Choose a prediction…')],['higher',T('Plus élevée','Higher')],['same',T('Identique','Unchanged')],['lower',T('Plus basse','Lower')]];
 const c24=g=>g.rows.find(r=>r.h===24).pred;
 const observedDirection=(key,j,k)=>{const first=mechanismObservations[j].find(x=>x.h===24).c,second=mechanismObservations[k].find(x=>x.h===24).c;return block(T('Votre prédiction face aux mesures simulées','Your prediction against simulated measurements'),'C24 : '+f(first)+' → '+f(second)+' mg/L · '+(s[key]===direction(second-first)?T('Sens concordant.','Direction agrees.'):T('Sens discordant : révisez le modèle ou vos hypothèses.','Direction disagrees: revise the model or your assumptions.')))};
 const comparePrediction=(key,first,second)=>first.map((g,i)=>{const actual=direction(c24(second[i])-c24(g));return block('AS '+g.score+' · C24',f(c24(g))+' → '+f(c24(second[i]))+' mg/L · '+(s[key]===actual?T('Prédiction cohérente avec le modèle.','Prediction consistent with the model.'):T('Votre prédiction diffère du calcul : examinez la clairance intégrée.','Your prediction differs from the calculation: examine integrated clearance.')))}).join('');
 const construction=()=>{const c=copyConstruction(s.buildA,s.buildB),options=[['pending',T('Choisir…','Choose…')],...['0','1','2','3'].map(n=>[n,n+' × *2 ; '+(3-Number(n))+' × *4'])];return ['buildA','buildB'].map((k,i)=>choices(k,T('Hypothèse ','Hypothesis ')+(i+1)+' · '+T('répartition des trois copies','distribution of three copies'),options)+(s[k]!=='pending'?'<div class="pgx-homolog"><span>'+T('Copies proposées','Proposed copies')+'</span><div>'+Array.from({length:3},(_,j)=>'<b class="'+(j<Number(s[k])?'pgx-functional-copy':'pgx-null-copy')+'">'+(j<Number(s[k])?'*2':'*4')+'</b>').join('')+'</div></div>':'')).join('')+(c.attempted?(c.valid?block(T('Deux hypothèses compatibles','Two compatible hypotheses'),T('Les deux signatures sont présentes et CN = 3. Dans ce catalogue sans hybrides, une copie de chaque signature est nécessaire ; la troisième peut être *2 ou *4.','Both signatures are present and CN = 3. In this non-hybrid catalogue, one copy of each signature is required; the third can be *2 or *4.'))+copies(copyCandidates('unknown')):block(T('Revoir la construction','Revise the construction'),T('Chaque hypothèse doit expliquer les deux signatures, avec trois copies, et les deux hypothèses doivent être distinctes.','Each hypothesis must explain both signatures, with three copies, and the two hypotheses must differ.'))):'')};
 const functionalPanel=()=>choices('functional',T('Comment une capacité réduite pourrait-elle apparaître ?','How might reduced capacity arise?'),[['transcription',T('Moins d’ARN productif','Less productive RNA')],['abundance',T('Moins de protéine par unité d’ARN','Less protein per unit RNA')],['catalysis',T('Moins d’activité par unité de protéine','Less activity per unit protein')]])+a.candidates.map(c=>{const x=functionalConstruction(c.score,s.functional);return block('AS '+c.score,T('ARN productif relatif ','Relative productive RNA ')+f(x.rna)+' × '+T('protéine par ARN ','protein per RNA ')+f(x.proteinPerRNA)+' = '+f(x.abundance)+T(' de protéine ; × activité spécifique ',' protein; × specific activity ')+f(x.catalysis)+' = '+f(x.capacity)+T(' de capacité basale supposée.',' assumed basal capacity.'))}).join('')+T('<p>Ces factorisations fictives de AS/2 ne décrivent pas la biologie de *4. La PK dépend de leur produit, identique ici. Sous ces hypothèses, une mesure de protéine distingue la catalyse de la baisse d’abondance ; une mesure d’ARN productif distingue ensuite les deux causes de baisse d’abondance. Aucune de ces mesures n’est disponible.</p>','<p>These fictional factorizations of AS/2 do not describe *4 biology. PK depends on their product, identical here. Under these assumptions, protein measurement separates catalysis from lower abundance; productive RNA measurement then separates the two causes of lower abundance. None of these measurements is available.</p>');
 const exploratory=()=>{const badAssignment=['assume','assumeOther'].includes(s.assignment),badTime=s.qc==='pool';if(!badAssignment&&!badTime)return '';
 const reference=mechanismAnalysis({...s,assignment:badAssignment?'unresolved':s.assignment,qc:'exclude'});
 const rows=a.exposed.map(g=>{const r=reference.exposed.find(x=>x.score===g.score);const imputed=g.rows.find(x=>x.imputed);return block('AS '+g.score+' · MAE H72 (mg/L)',T('Stratégie choisie : ','Selected strategy: ')+precise(g.mae)+' (n='+g.rows.length+') · '+T('Heures documentées : ','Documented times: ')+precise(r.mae)+' (n='+r.rows.length+')'+(imputed?' · '+T('Résidu à l’heure imputée : ','Residual at imputed time: ')+precise(imputed.c-imputed.pred)+' mg/L':'') )}).join('');
 return '<section class="pgx-case" id="case-exploration"><h3>'+T('Conséquences de votre stratégie','Consequences of your strategy')+'</h3>'+ (badAssignment?'<p>'+T('Votre supposition a éliminé un des deux diplotypes sans nouvelle preuve. Comparez les erreurs basales en conservant les deux possibilités : ','Your assumption discarded one of two diplotypes without new evidence. Compare baseline errors retaining both possibilities: ')+reference.baseline.map(g=>'AS '+g.score+' : '+precise(g.mae)+' mg/L').join(' · ')+'. '+T('Même une faible erreur ne résout pas la phase.','Even a small error does not establish phase.')+'</p>':'')+(badTime?rows+'<p>'+T('L’imputation ajoute un point au mauvais temps potentiel. Les MAE portent sur des ensembles différents : leur variation n’est pas une preuve d’amélioration du modèle. La mesure brute reste intacte ; * = heure supposée.','Imputation adds a point at a potentially wrong time. MAEs cover different sets: their change does not establish model improvement. Raw measurement is unchanged; * = assumed time.')+'</p>':'')+'<p><strong>'+T('Analyse exploratoire non admissible pour le rapport final. Revenez à l’étape 2 pour conserver l’ambiguïté ou obtenir une preuve indépendante, et exclure l’heure inconnue.','Exploratory analysis not admissible for the final report. Return to stage 2 to retain ambiguity or obtain independent evidence, and exclude the unknown time.')+'</strong></p></section>';
 };
 const conclusion=()=>{const result=mechanismConclusion(s,a);return s.verdict==='pending'?'':block(T('Vérifier votre argument','Check your argument'),result.rows.map(r=>'AS '+r.score+' : '+precise(r.primary)+' vs '+precise(r.alternative)+' mg/L · '+(r.winner==='tie'?T('écart numérique négligeable','negligible numerical difference'):r.winner==='primary'?T('erreur principale plus faible','lower primary error'):T('erreur concurrente plus faible','lower competing error'))).join(' ; ')+'. '+(result.supported?(result.ranking==='conditional'?T('Le classement est conditionnel au diplotype ou ne départage pas les modèles. La prudence est justifiée.','The ranking depends on the diplotype or does not separate models. Caution is justified.'):T('Le classement descriptif est concordant entre les hypothèses retenues ; une meilleure prédiction ne démontre pas le mécanisme moléculaire.','Descriptive ranking agrees across the retained hypotheses; better prediction does not establish a molecular mechanism.')):T('Conclusion non soutenue : revoyez le sens de la différence pour chaque diplotype. Une conclusion globale exige une erreur strictement plus faible pour tous les diplotypes retenus.','Unsupported conclusion: reconsider the direction of the difference for each diplotype. A global conclusion requires strictly lower error across every retained diplotype.')))};
 const replayNotice=s.revealed?block(T('Rejeu pédagogique','Teaching replay'),T('Les observations H168 ont déjà été ouvertes dans ce navigateur. Vous pouvez recommencer, mais une nouvelle comparaison ne sera pas indépendante des résultats déjà vus.','The H168 observations were already opened in this browser. You may restart, but a new comparison is not independent of previously viewed results.')):'';
 const limits=T('Aucune concentration réelle, aucun médicament réel, aucune estimation clinique des paramètres. Les trois expériences IV fictives (100 mg, V = 50 L) sont distinctes, sans résidu entre elles.','No real concentrations or drug, no clinical parameter estimation. The three fictional IV experiments (100 mg, V = 50 L) are separate, without carryover.');
 switch(s.step){
 case 0:return block(T('Un laboratoire, trois copies','One laboratory, three copies'),T('Le laboratoire détecte les signatures *2 et *4 et estime trois copies intactes de CYP2D6 dans ce scénario restreint. Il ne sait pas sur quel chromosome se trouve la copie supplémentaire. Un substrat parent fictif est étudié avant et pendant un signal inhibiteur. Pouvez-vous reconstruire deux génomes compatibles, puis expliquer les concentrations ?','The laboratory detects *2 and *4 signatures and estimates three intact CYP2D6 copies in this restricted scenario. It does not know which chromosome carries the additional copy. A fictional parent substrate is studied before and during an inhibitor signal. Can you reconstruct two compatible genomes, then explain the concentrations?'))+replayNotice+construction()+'<details><summary>'+T('Information du laboratoire','Laboratory information')+'</summary><p>'+T('Les deux signatures ont été détectées. Les hybrides, délétions complexes et variants hors catalogue sont exclus de ce scénario, pas de la pratique réelle.','Both signatures were detected. Hybrids, complex deletions and out-of-catalogue variants are excluded from this scenario, not real practice.')+'</p></details>'+sources;
 case 1:return block(T('Registre des prélèvements','Sampling log'),T('Sondes IV indépendantes à H0 et H72 ; prélèvements 2, 8 et 24 h prévus. À H72, l’heure du prélèvement intermédiaire manque. Les concentrations seront ouvertes après la prédiction.','Independent IV probes at H0 and H72; planned samples at 2, 8 and 24 h. At H72 the middle sample time is missing. Concentrations will be opened after prediction.'))+choices('assignment',T('Traitement de l’incertitude analytique','Handling assay uncertainty'),[['unresolved',T('Conserver les deux diplotypes compatibles','Retain both compatible diplotypes')],['resolved',T('Demander un test spécifique d’allèle simulé','Request a simulated allele-specific test')],['assume',T('Supposer que *2 est dupliqué, sans autre test','Assume *2 is duplicated, without another test')],['assumeOther',T('Supposer que *4 est dupliqué, sans autre test','Assume *4 is duplicated, without another test')]])+(s.assignment==='resolved'?block(T('Compte rendu complémentaire fictif','Fictional supplemental report'),T('Test spécifique d’allèle sur produit de longue portée : duplication *2 confirmée, contrôles valides dans le scénario. Les hybrides CYP2D6/CYP2D7 et autres allèles ne sont pas modélisés.','Allele-specific test on a long-range product: *2 duplication confirmed, controls valid in the scenario. CYP2D6/CYP2D7 hybrids and other alleles are not modelled.')):'')+copies()+cand()+choices('qc',T('Échantillon H72 : heure du prélèvement intermédiaire manquante','H72 experiment: intermediate sample time missing'),[['exclude',T('Exclure ce point ; conserver les autres','Exclude this point; retain others')],['pool',T('Utiliser l’heure prévue (8 h)','Use the scheduled time (8 h)')]])+(['assume','assumeOther'].includes(s.assignment)||s.qc==='pool'?block(T('Stratégie à éprouver','Strategy to investigate'),T('Vos hypothèses seront appliquées aux calculs exploratoires. Elles ne constituent pas encore une analyse finale.','Your assumptions will be applied to exploratory calculations. They do not yet constitute a final analysis.')):'')+sources;
 case 2:return functionalPanel()+block(T('Chaîne d’hypothèses','Chain of assumptions'),T('ADN → ARN → protéine : aucune mesure disponible. AS/2 est une hypothèse de capacité basale, non une mesure d’ARN ou d’activité. E(t) est la fraction de protéine enzymatiquement active ; CL(t) = 10 × [(1 − fm) + fm × AS/2 × E(t)] L/h. C(t) = 2 exp(−∫ CL dt / 50) mg/L.','DNA → RNA → protein: none measured. AS/2 is a basal capacity assumption, not measured RNA or activity. E(t) is the fraction of enzymatically active protein; CL(t) = 10 × [(1 − fm) + fm × AS/2 × E(t)] L/h. C(t) = 2 exp(−∫ CL dt / 50) mg/L.'))+choices('mode',T('Modèle de l’interaction','Interaction model'),modes)+choices('fm',T('Fraction CYP2D6 de la CL de référence','CYP2D6 fraction of reference CL'),[.5,.65,.8,.9].map(v=>[v,p(v)]))+choices('half',T('Demi-vie de renouvellement fictive (h)','Fictional turnover half-life (h)'),[18,36,72].map(v=>[v,v]))+choices('residual',T('Fraction active stationnaire sous signal','Steady active fraction under signal'),[.25,.5,.75].map(v=>[v,p(v)]))+choices('prediction',T('Avant de voir les mesures : C24 à H72 par rapport à H0 ?','Before seeing measurements: C24 at H72 compared with H0?'),directions)+(s.prediction==='pending'?'':comparePrediction('prediction',a.baseline,a.exposed)+partition()+'<details><summary>'+T('Chaîne complète et exposition prédite','Full chain and predicted exposure')+'</summary>'+chain()+timeline()+'</details>')+'<p>'+limits+'</p>'+T('<p>Avec renouvellement : dE/dt = kdeg(1−E) − kinact E pendant le signal ; kinact = kdeg(1/r−1). Après arrêt kinact = 0. Le modèle instantané ne décrit pas la perte de protéine active. Paramètres arbitraires.</p>','<p>With turnover: dE/dt = kdeg(1−E) − kinact E during signal; kinact = kdeg(1/r−1). After withdrawal kinact = 0. The instantaneous model does not describe loss of active protein. Arbitrary parameters.</p>');
 case 3:return observedDirection('prediction',0,1)+exploratory()+'<details><summary>'+T('Données brutes et contrôle qualité','Raw data and quality control')+'</summary>'+raw()+'</details>'+block(T('Avant signal (H0)','Before signal (H0)'),T('Comparer les courbes sans ajuster le score aux concentrations. Les résidus sont descriptifs, pas des probabilités de diplotype.','Compare curves without fitting the score to concentrations. Residuals are descriptive, not diplotype probabilities.'))+results(0,a.baseline)+'<details><summary>'+T('Exposition et effet prédits','Predicted exposure and effect')+'</summary>'+exposure(a.baseline)+'</details>'+block(T('Pendant signal (H72)','During signal (H72)'),(s.qc==='pool'?T('Vous avez attribué 8 h au prélèvement sans heure. Observez le résidu supplémentaire avant de réviser ce choix.','You assigned 8 h to the sample without a time. Observe the additional residual before revising this choice.'):T('Le point intermédiaire à heure manquante est exclu. Ne pas attribuer une concentration élevée à la génétique seule.','The middle sample with unknown timing is excluded. Do not attribute high concentration to genetics alone.')))+results(1,a.exposed)+'<details><summary>'+T('Exposition et effet prédits','Predicted exposure and effect')+'</summary>'+exposure(a.exposed)+'</details>';
 case 4:return replayNotice+choices('alternative',T('Modèle concurrent à comparer avant ouverture de H168','Competing model to compare before opening H168'),modes)+(s.mode===s.alternative?block(T('Même modèle sélectionné','Same model selected'),T('Les deux colonnes sont identiques par construction. Choisissez un modèle différent pour évaluer une hypothèse concurrente.','Both columns are identical by construction. Select a different model to evaluate a competing hypothesis.')):'')+comparative(a.exposed,a.alternative)+T('<p>Deux hypothèses peuvent produire des erreurs proches au cours de l’exposition. Ce ne sont ni un test statistique ni un classement validé. Préspécifier la comparaison et vérifier le retour après arrêt.</p>','<p>Two hypotheses may produce similar errors during exposure. This is neither a statistical test nor a validated ranking. Prespecify the comparison and check recovery after withdrawal.</p>')+choices('recoveryPrediction',T('Avant ouverture : C24 à H168 par rapport à H72 ?','Before reveal: C24 at H168 compared with H72?'),directions)+(s.recoveryPrediction==='pending'?'':a.recovery.map((g,i)=>block('AS '+g.score+' · C24 H168',T('Modèle principal : ','Primary model: ')+f(c24(g))+' mg/L · '+T('Concurrent : ','Competing model: ')+f(c24(a.alternativeRecovery[i]))+' mg/L')).join('')+'<details><summary>'+T('Cinétique prédite','Predicted kinetics')+'</summary>'+timeline()+'</details>');
 case 5:return block(T('Épreuve réservée H168','Held-out H168 experiment'),T('Le signal a cessé à H96. Les mesures de H168 sont affichées ; comparer les erreurs avec les paramètres choisis, sans réajuster.','Signal ended at H96. H168 measurements are displayed; compare errors with chosen parameters, without refitting.'))+(s.posthoc?'<p>'+T('Analyse post hoc : rejeu ou hypothèses modifiées après révélation.','Post hoc analysis: replay or assumptions modified after reveal.')+'</p>':'<p>'+T('Hypothèses fixées avant révélation.','Assumptions fixed before reveal.')+'</p>')+comparePrediction('recoveryPrediction',a.exposed,a.recovery)+observedDirection('recoveryPrediction',1,2)+results(2,a.recovery)+'<details><summary>'+T('Exposition et effet prédits','Predicted exposure and effect')+'</summary>'+exposure(a.recovery)+'</details>'+comparative(a.recovery,a.alternativeRecovery)+T('<p>Une expérience réservée simulée ne valide pas cliniquement le modèle.</p>','<p>One simulated held-out experiment does not clinically validate the model.</p>');
 default:return cand()+block(T('Rapport mécanistique','Mechanistic report'),T('La génétique propose une capacité basale ; le signal modifie la fraction active. Les concentrations renseignent la PK sous hypothèses. Même une bonne prédiction ne démontre ni l’activité réelle, ni le mécanisme exclusif, ni un bénéfice clinique.','Genetics suggests basal capacity; the signal modifies active fraction. Concentrations inform PK under assumptions. Even a good prediction establishes neither actual activity, exclusive mechanism nor clinical benefit.'))+'<p>'+T('Modèle principal : ','Primary model: ')+modes.find(x=>x[0]===s.mode)[1]+' · fm '+p(s.fm)+' · t½ '+s.half+' h · r '+p(s.residual)+' · '+(s.posthoc?T('post hoc','post hoc'):T('préspécifié','prespecified'))+'</p>'+(s.mode===s.alternative?block(T('Même modèle sélectionné','Same model selected'),T('Pas de comparaison entre mécanismes distincts.','No comparison between distinct mechanisms.')):'')+comparative(a.recovery,a.alternativeRecovery)+choices('verdict',T('Quel modèle a une MAE H168 plus faible pour tous les diplotypes retenus ?','Which model has lower H168 MAE for every retained diplotype?'),[['pending',T('Choisir une conclusion…','Choose a conclusion…')],['primary',T('Principal meilleur pour tous','Primary lower for all')],['alternative',T('Concurrent meilleur pour tous','Competing lower for all')],['uncertain',T('Mécanisme non identifié','Mechanism not identified')]])+conclusion()+choices('evidence',T('Portée de la conclusion','Scope of conclusion'),[['separate',T('Distinguer les niveaux de preuve','Distinguish evidence levels')],['clinical',T('Recommander un traitement','Recommend treatment')]])+'<details class="pgx-mechanism-report-detail"><summary>'+T('Traçabilité des diagnostics','Diagnostic traceability')+'</summary>'+block(T('Traçabilité des diagnostics','Diagnostic traceability'),T('MAE descriptives en mg/L, H0 puis H72 puis H168 ; le point sans heure de H72 est exclu.','Descriptive MAE in mg/L, H0 then H72 then H168; the H72 point with unknown time is excluded.'))+records(T('Erreurs par expérience','Errors per experiment'),a.baseline.map((v,i)=>record('AS '+v.score+' · MAE (mg/L)',[['H0',precise(v.mae)],['H72',precise(a.exposed[i].mae)],['H168',precise(a.recovery[i].mae)]])))+'</details>'+'<details class="pgx-mechanism-report-detail"><summary>'+T('Exposition, niveaux de preuve et références','Exposure, evidence levels and references')+'</summary>'+exposure(a.exposed)+'<div class="pgx-evidence-grid">'+[
 [T('Preuve fonctionnelle','Functional evidence'),T('Les scores sont documentés par consensus ; ARN, protéine et activité réelle ne sont pas mesurés. Une étude d’inactivation in vitro ne valide pas les paramètres de ce scénario.','Scores are documented by consensus; RNA, protein and actual activity are unmeasured. An in vitro inactivation study does not validate this scenario’s parameters.')],
 [T('Association clinique','Clinical association'),T('Les relations entre génotype, exposition et réponse nécessitent des données sur un médicament réel, des covariables et des critères cliniques. Une MAE simulée n’est pas une association clinique.','Genotype, exposure and response relationships require real-drug data, covariates and clinical outcomes. Simulated MAE is not a clinical association.')],
 [T('Actionnabilité','Actionability'),T('Une recommandation dépend du couple gène–médicament, du contexte et du niveau de preuve. Aucune action individuelle ne peut être tirée de ce dossier fictif.','Guidance depends on gene–drug pair, context and evidence level. No individual action can be derived from this fictional dossier.')]
 ].map(([h,p])=>'<article><h4>'+h+'</h4><p>'+p+'</p></article>').join('')+'</div>'+'<p>'+T('Pour un vrai couple gène–médicament, vérifier indépendamment les preuves et recommandations : ','For a real gene–drug pair, independently check evidence and guidelines: ')+'<a href="https://doi.org/10.1002/cpt.1409">CPIC CYP2D6–atomoxetine (2019)</a>. '+T('Ce substrat simulé n’est pas l’atomoxétine.','This simulated substrate is not atomoxetine.')+' <a href="../chapitres/actionnabilite/?lang='+lang+'">'+T('Cours actionnabilité','Actionability course')+'</a> · <a href="/pharmacometrie/?lang='+lang+'">PMx Explain</a></p>'+sources+'</details>';
 }
}

let saved={};try{saved=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
const state=Object.fromEntries(keys.map(id=>[id,normalizeCase(id,saved[id])]));
const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{}};
export function mountConnectedCases(host,lang,hash=''){
 const T=(fr,en)=>t(lang,fr,en),id=keys.find(k=>hash==='case-'+k);
 if(!id){host.innerHTML=`<div class="pgx-game-banner"><p class="pgx-kicker">PGx GAME · ${T('ENQUÊTE SCIENTIFIQUE','SCIENTIFIC INVESTIGATION')}</p><h2>${T('Du dossier à la conclusion','From report to conclusion')}</h2><p>${T('Trois cas suivis. Commencez par le dossier du laboratoire à la PK. Vos choix changent les données retenues, les calculs et le rapport final. Les exercices indépendants sont dans Exercices.','Three connected cases. Start with the laboratory-to-PK report. Your choices change included data, calculations and final report. Independent exercises are in Exercises.')}</p></div><div class="pgx-journey-grid">${keys.map((k,i)=>`<a class="pgx-journey-card" href="#case-${k}"><svg class="pgx-art" viewBox="0 0 80 100" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">${i===0?'<path d="M10 80V10m0 70h60M10 20l22 48 18-3 20-40"/><circle cx="32" cy="68" r="4"/>':'<path d="M10 85V10m0 75h60M20 85V35h16v50M48 85V20h16v65"/>'}</svg><div><small>${T('CAS','CASE')} 0${i+1} · ${state[k].complete?T('Terminé','Complete'):state[k].unlocked+'/7'}</small><h3>${tr(lang,cases[k].title)}</h3><p>${tr(lang,cases[k].evidence)}</p><strong>${T('Ouvrir le dossier','Open case')} →</strong></div></a>`).join('')}</div><p><a href="../exercices/?lang=${lang}">${T('Accéder aux exercices indépendants','Open independent exercises')}</a></p>`;return}
 function draw(focus=''){const s=state[id],c=cases[id];const displayedHistory=id==='mechanistic'?null:recordViewed(id,s);host.innerHTML=`<a class="pgx-return" href="#game">${T('← Tous les dossiers','← All cases')}</a><div class="pgx-campaign${keys.includes(id)?' pgx-campaign-mechanistic':''}"><aside class="pgx-sidebar"><p class="pgx-kicker">${T('CARTE DE MISSION','MISSION MAP')}</p><h2>${tr(lang,c.title)}</h2><progress max="7" value="${s.complete?7:s.unlocked}" aria-label="${T('Progression','Progress')}"></progress><p>${s.complete?7:s.unlocked}/7 ${T('étapes validées','stages completed')}</p><nav aria-label="${T('Étapes','Stages')}">${c.steps.map((v,i)=>`<button type="button" data-case-step="${i}" ${keys.includes(id)?`aria-label="${i<s.unlocked||s.complete?`✓ ${tr(lang,v)} — ${T('Étape validée','Completed stage')} ${i+1}`:`${i+1}. ${tr(lang,v)}`}" title="${tr(lang,v)}"`:''} ${i>s.unlocked?'disabled':''} ${i===s.step?'aria-current="step"':''}><span>${i<s.unlocked||s.complete?'✓':(i+1)+'.'}</span> <span>${tr(lang,v)}</span></button>`).join('')}</nav><button id="case-reset" type="button">${T('Réinitialiser ce dossier','Reset case')}</button></aside><div class="pgx-workspace"><p class="pgx-kicker">${tr(lang,c.evidence)}</p><h2 id="case-heading" tabindex="-1">${tr(lang,c.steps[s.step])}</h2><div id="case-evidence">${id==='mechanistic'?mechanismView(lang,s):id==='phenotype'?phenotypeView(lang,s):prepareView(lang,s)}</div>${displayedHistory?.length?historyView(id,lang,{...s,history:displayedHistory}):''}<p class="pgx-source"><a href="https://doi.org/${c.doi}" target="_blank" rel="noopener noreferrer">${T('Publication de référence','Reference publication')}</a></p><details><summary>${T('Aide méthodologique','Methodological hint')}</summary><p>${T('Vérifiez la provenance, les hypothèses, les valeurs retenues et ce qui reste non identifiable. Vous pouvez revenir sur vos décisions ; les étapes ultérieures devront être revalidées.','Check provenance, assumptions, included values and what remains unidentifiable. Revisit decisions; later stages will require revalidation.')}</p></details><div class="pgx-actions"><button type="button" id="case-prev" ${s.step===0?'disabled':''}>${T('Précédent','Previous')}</button><button type="button" id="case-next" class="pgx-primary" ${validStage(id,s.step,s)&&!s.complete?'':'disabled'}>${s.step===6?T('Valider le rapport','Validate report'):T('Continuer','Continue')} →</button></div><p id="case-status" role="status">${s.complete?T('Rapport terminé. Les décisions et résultats sont sauvegardés.','Report complete. Decisions and results saved.'):validStage(id,s.step,s)?'':id==='mechanistic'?T('Complétez la construction ou la prédiction ; corrigez les choix incompatibles.','Complete the construction or prediction; revise incompatible choices.'):T('Choisissez explicitement votre stratégie ou corrigez une hypothèse avant de continuer.','Choose your strategy explicitly or revise an assumption before continuing.')}</p></div></div>`;
 if(displayedHistory){s.history=displayedHistory;persist()}
 host.querySelectorAll('[data-case-key]').forEach(el=>el.onchange=()=>{const k=el.dataset.caseKey,v=typeof state[id][k]==='number'?Number(el.value):el.value;explainedChoices[id].add(k);state[id]=transition(id,state[id],{[k]:v});persist();draw('#'+el.id)});
 host.querySelectorAll('[data-case-explain]').forEach(el=>el.onclick=()=>{const k=el.dataset.caseExplain;explainedChoices[id].add(k);const output=host.querySelector('[data-case-feedback="'+k+'"]');if(output)output.textContent=choiceExplanation(id,k,state[id][k],lang);});
 host.querySelectorAll('[data-case-step]').forEach(el=>el.onclick=()=>{state[id].step=Number(el.dataset.caseStep);persist();draw('#case-heading')});
 host.querySelector('#case-reset').onclick=()=>{explainedChoices[id].clear();state[id]=resetCase(id,state[id]);persist();draw('#case-heading')};
 host.querySelector('#case-prev').onclick=()=>{state[id].step=Math.max(0,state[id].step-1);persist();draw('#case-heading')};
 host.querySelector('#case-next').onclick=()=>{state[id]=advance(id,state[id]);persist();draw('#case-heading')};
 if(focus)host.querySelector(focus)?.focus();
 }draw();
}
