import {generate,rng,fit,sigmoid,metrics,bins,SEED,roc} from './model.mjs';
import {pairedBrierCI,auditCalibration,courseLink} from './journeys.mjs';
import {wilson} from './validation.mjs';

// A fixed synthetic binary prognosis task. Missingness depends only on a measured baseline group.
export const DEVELOPMENT_MODELS=['basic','mean','median','indicator'];
const devMean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const devMedian=a=>{const b=a.slice().sort((x,y)=>x-y),i=Math.floor(b.length/2);return b.length%2?b[i]:(b[i-1]+b[i])/2;};
const devCache=new Map();
export function developmentCohort(part,rate=.3){
 if(![0,.3,.6].includes(rate))throw new RangeError('Invalid missingness rate');
 const plans={train:[1200,0,31],validation:[600,1200,32],test:[600,1800,33]};
 if(!Object.hasOwn(plans,part))throw new RangeError('Invalid cohort');
 const [n,offset,seed]=plans[part],r=rng(SEED+seed+100);
 return generate(SEED+seed,n,0,offset).map(({id,age,marker,group,y,future})=>({id,age,marker:r()<rate*(group?1.4:.6)?null:marker,group,y,future}));
}
export function developmentFit(rows,family){
 if(![...DEVELOPMENT_MODELS,'leak'].includes(family))throw new RangeError('Unknown model');
 const observed=rows.filter(r=>r.marker!==null).map(r=>r.marker);
 const impute=family==='basic'?null:family==='median'?devMedian(observed):devMean(observed);
 const features=r=>[1,r.age,r.group,...(family==='basic'?[]:[r.marker??impute]),...(family==='indicator'?[+(r.marker===null)]:[]),...(family==='leak'?[r.future]:[])];
 const coefficients=fit(rows.map(features),rows.map(r=>r.y),1200);
 const score=r=>features(r).reduce((s,v,i)=>s+v*coefficients[i],0);
 return {family,impute,coefficients,score,predict:r=>sigmoid(score(r)),ids:rows.map(r=>r.id)};
}
function devEvaluate(rows,predict,threshold=.3){
 const y=rows.map(r=>r.y),p=rows.map(predict);
 return {m:metrics(y,p,threshold),p,y,bins:bins(y,p,5)};
}
export function developmentPreview(rate=.3){
 if(devCache.has(rate))return devCache.get(rate);
 const train=developmentCohort('train',rate),validation=developmentCohort('validation',rate),prev=devMean(train.map(r=>r.y));
 const summary=rows=>({n:rows.length,events:rows.reduce((s,r)=>s+r.y,0),missing:rows.filter(r=>r.marker===null).length,group:[0,1].map(g=>{const a=rows.filter(r=>r.group===g);return {group:g,n:a.length,missing:a.filter(r=>r.marker===null).length};})});
 const candidates=[...DEVELOPMENT_MODELS,'leak'].map(family=>{const model=developmentFit(train,family);return {family,impute:model.impute,coefficients:model.coefficients,training:devEvaluate(train,model.predict).m,validation:devEvaluate(validation,model.predict).m};});
 const result={train:summary(train),validation:summary(validation),candidates,baseline:devEvaluate(validation,()=>prev).m,trainIds:train.map(r=>r.id),validationIds:validation.map(r=>r.id)};
 devCache.set(rate,result);return result;
}
export function developmentFinal({rate=.3,family='mean',threshold=.3}={}){
 if(!DEVELOPMENT_MODELS.includes(family)||![.1,.3,.5,.7].includes(threshold))throw new RangeError('Ineligible final protocol');
 const development=[...developmentCohort('train',rate),...developmentCohort('validation',rate)],model=developmentFit(development,family);
 const test=developmentCohort('test',rate),prev=devMean(development.map(r=>r.y)),r=devEvaluate(test,model.predict,threshold),baseline=devEvaluate(test,()=>prev,threshold);
 const calibration=auditCalibration(r.y,test.map(model.score)),ci=pairedBrierCI(r.y,r.p,baseline.p,300,731);
 const groups=[0,1].map(g=>{const a=test.filter(r=>r.group===g);return {group:g,n:a.length,events:a.reduce((s,r)=>s+r.y,0),...devEvaluate(a,model.predict,threshold).m};});
 return {family,threshold,rate,n:test.length,events:r.y.reduce((a,b)=>a+b,0),impute:model.impute,coefficients:model.coefficients,developmentIds:model.ids,testIds:test.map(r=>r.id),...r,baseline:baseline.m,ci,calibration,groups,roc:roc(r.y,r.p)};
}
// Pointwise binomial intervals conditional on the frozen model and independent synthetic test rows.
export function subgroupSensitivity(groups){
 return groups.map(g=>{
  if(!Number.isInteger(g.tp)||!Number.isInteger(g.fn)||g.tp<0||g.fn<0||g.events!==g.tp+g.fn)throw new RangeError('Invalid event counts');
  return {group:g.group,tp:g.tp,events:g.events,sensitivity:g.events?g.tp/g.events:null,ci:wilson(g.tp,g.events)};
 });
}
// Development-only trace and threshold experiments. Never load test rows here.
const trialCache=new Map(),auditCache=new Map(),leakCache=new Map();
function developmentAudit(rate){
 if(auditCache.has(rate))return auditCache.get(rate);
 const train=developmentCohort('train',rate),validation=developmentCohort('validation',rate),prev=devMean(train.map(r=>r.y));
 const summary=rows=>({n:rows.length,events:rows.reduce((s,r)=>s+r.y,0),missing:rows.filter(r=>r.marker===null).length,group:[0,1].map(g=>{const a=rows.filter(r=>r.group===g);return {group:g,n:a.length,missing:a.filter(r=>r.marker===null).length};})});
 const result={train:summary(train),validation:summary(validation),baseline:devEvaluate(validation,()=>prev).m};auditCache.set(rate,result);return result;
}
function developmentLeakExperiment(rate){
 if(leakCache.has(rate))return leakCache.get(rate);
 const train=developmentCohort('train',rate),validation=developmentCohort('validation',rate),m=developmentFit(train,'leak');
 const result=devEvaluate(validation,m.predict).m;leakCache.set(rate,result);return result;
}
export function developmentInvestigation(rate,family){
 if(!DEVELOPMENT_MODELS.includes(family))throw new RangeError('Ineligible development strategy');
 const key=rate+'/'+family;if(trialCache.has(key))return trialCache.get(key);
 const train=developmentCohort('train',rate),validation=developmentCohort('validation',rate),m=developmentFit(train,family);
 const row=validation.find(r=>r.marker===null)??validation[0];
 const x=[1,row.age,row.group,...(family==='basic'?[]:[row.marker??m.impute]),...(family==='indicator'?[+(row.marker===null)]:[])];
 const result={training:devEvaluate(train,m.predict).m,validation:devEvaluate(validation,m.predict).m,trace:{id:row.id,age:row.age,group:row.group,marker:row.marker,impute:m.impute,terms:x.map((v,i)=>({x:v,beta:m.coefficients[i],contribution:v*m.coefficients[i]})),p:m.predict(row)},thresholds:[.1,.3,.5,.7].map(threshold=>({threshold,...devEvaluate(validation,m.predict,threshold).m}))};
 trialCache.set(key,result);return result;
}
const DG_EXPOSURE='aih-synthetic-development-test-exposed-v1';
function exposure(){try{return localStorage.getItem(DG_EXPOSURE)==='1'}catch{return false;}}
const devInitial=()=>({step:0,rate:.3,leak:false,inspected:false,family:'mean',threshold:.3,reason:'accuracy',locked:null,missingPrediction:'',leakPrediction:'',modelPrediction:'',thresholdPrediction:'',groupChoice:'',groupFirst:'',trials:{},thresholdTrials:{},testSeen:exposure(),replay:false});
let devState=devInitial(),devReport=null;
function rememberExposure(){try{localStorage.setItem(DG_EXPOSURE,'1')}catch{}}

export function mountDevelopmentGame(parent,lang){
 const fr=lang==='fr',t=(a,b)=>fr?a:b,num=v=>v==null?'—':new Intl.NumberFormat(lang,{minimumFractionDigits:3,maximumFractionDigits:3}).format(v);
 const precise=v=>v==null?'—':new Intl.NumberFormat(lang,{minimumFractionDigits:6,maximumFractionDigits:6}).format(v);
 const names={basic:t('Âge + groupe','Age + group'),mean:t('Avec marqueur · moyenne','With marker · mean'),median:t('Avec marqueur · médiane','With marker · median'),indicator:t('Marqueur + indicateur de manque','Marker + missingness indicator'),leak:t('Avec compte rendu futur','With future report')};
 const hypothesisNames={lower:t('plus faible','lower'),same:t('proche','similar'),higher:t('plus élevé','higher'),uncertain:t('incertain','uncertain')};
 const reasonNames={accuracy:t('Performance probabiliste','Probability accuracy'),availability:t('Disponibilité au moment de prédire','Availability at prediction time'),simplicity:t('Parcimonie et faisabilité','Parsimony and feasibility')};
 const sec=document.createElement('section');sec.id='development-game';sec.className='card aih-synthetic-investigation';parent.append(sec);
 const focusStage=()=>{const h=sec.querySelector('h2');h.focus({preventScroll:true});h.scrollIntoView?.({block:'start',inline:'nearest',behavior:'instant'});};
 const element=(tag,txt)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;return a;};
 function draw(){
  const st=devState,step=st.step,p=step===0||step===4?null:developmentAudit(st.rate);st.testSeen=st.testSeen||exposure();sec.replaceChildren();
  const h=element('h2',[t('Votre mission','Your mission'),t('Enquêter sur les données','Investigate the data'),t('Essayer des modèles','Try models'),t('Tester puis figer le seuil','Test then freeze the threshold'),t('Évaluer et conclure','Evaluate and report')][step]);h.tabIndex=-1;
  const progress=element('progress');progress.max=5;progress.value=step+1;progress.setAttribute('aria-label',t('Progression','Progress'));sec.append(h,progress,element('p',t('Étape','Step')+' '+(step+1)+'/5'));
  const info=element('p',t('Cas simulé : prédire à l’admission un événement binaire à 30 jours, une ligne par patient, aucune censure. Les valeurs d’âge et de marqueur sont standardisées, sans unité. Aucun seuil réel.','Synthetic case: predict a binary event within 30 days at admission, one row per patient, no censoring. Age and marker are standardized and unitless. No real threshold.'));sec.append(info);
  const disclosure=element('details'),summary=element('summary',t('Sources et contexte scientifique','Sources and scientific context'));disclosure.append(summary);const refs=element('p');refs.innerHTML='<a href="https://doi.org/10.1136/bmj-2023-078276">Step-by-step guide (BMJ, 2024)</a> · <a href="https://doi.org/10.1093/jamia/ocad178">Davis et al. (2024)</a> · <a href="https://doi.org/10.1136/bmj-2023-078378">TRIPOD+AI (2024)</a>. '+t('Adaptation pédagogique simulée, pas de reproduction des études.','Synthetic teaching adaptation, not a replication of the studies.');disclosure.append(refs);
  function select(key,label,values){const wrap=element('div');wrap.className='controls';const lab=element('label',label),input=element('select');input.id='dg-'+key;lab.htmlFor=input.id;for(const [v,name] of values){const o=element('option',name);o.value=v;input.append(o);}input.value=String(st[key]);input.onchange=()=>{st[key]=['rate','threshold'].includes(key)?+input.value:input.value;if(key==='rate'){st.inspected=false;st.leak=false;st.missingPrediction='';st.leakPrediction='';st.trials={};st.thresholdTrials={};st.modelPrediction='';st.thresholdPrediction='';}if(key==='family'){st.modelPrediction=st.trials[st.family]??'';st.thresholdPrediction='';}draw();sec.querySelector('#dg-'+key).focus();};wrap.append(lab,input);sec.append(wrap);}
  function table(caption,headers,rows){const wrap=element('div');wrap.className='scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',caption);const tb=element('table');tb.append(element('caption',caption));const head=element('thead'),hr=element('tr');headers.forEach(v=>{const th=element('th',v);th.scope='col';hr.append(th);});head.append(hr);tb.append(head);const body=element('tbody');for(const row of rows){const tr=element('tr');row.forEach((v,i)=>{const c=element(i?'td':'th',String(v));if(!i)c.scope='row';if(/^[−+\-]?\d+(?:[.,\u202f\u00a0 ]\d+)*$/.test(String(v).trim()))c.className='dg-number';tr.append(c);});body.append(tr);}tb.append(body);wrap.append(tb);sec.append(wrap);}
  const choose=(key,label,values)=>select(key,label,[['',t('Choisir une hypothèse','Choose a hypothesis')],...values]);
  const action=(id,label,disabled,fn)=>{const b=element('button',label);b.id='dg-'+id;b.disabled=disabled;b.onclick=()=>{if(b.disabled)return;fn();draw();sec.querySelector('#dg-'+id)?.focus();};sec.append(b);return b;};
  const plot=(points,kind)=>{const calibration=kind==='calibration',svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 310 280');svg.setAttribute('class','chart');svg.setAttribute('role','img');svg.setAttribute('aria-label',calibration?t('Calibration','Calibration'):'ROC');const add=(tag,attrs,txt)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;svg.append(e);};for(const v of [0,.25,.5,.75,1]){const x=42+220*v,y=238-220*v;add('line',{x1:x,x2:x,y1:18,y2:238,stroke:'currentColor',opacity:.14});add('line',{x1:42,x2:262,y1:y,y2:y,stroke:'currentColor',opacity:.14});add('text',{x,y:252,'text-anchor':'middle'},String(v));add('text',{x:36,y:y+3,'text-anchor':'end'},String(v));}add('line',{x1:42,y1:238,x2:262,y2:18,stroke:'currentColor','stroke-dasharray':'4 4'});if(calibration){for(const b of points)add('circle',{cx:42+220*b.p,cy:238-220*b.y,r:4+Math.sqrt(b.n)/6,stroke:'currentColor'});}else add('polyline',{points:points.map(([x,y])=>(42+220*x)+','+(238-220*y)).join(' '),class:'curve'});add('text',{x:152,y:273,'text-anchor':'middle'},calibration?t('Prédit','Predicted'):t('1 − spécificité','1 − specificity'));add('text',{x:12,y:128,transform:'rotate(-90 12 128)','text-anchor':'middle'},calibration?t('Observé','Observed'):t('Sensibilité','Sensitivity'));sec.append(svg);};
  if(step===0){
   sec.append(element('p',t('À l’admission, certains patients n’ont pas de mesure du marqueur. Peut-on encore estimer leur risque à 30 jours ? Votre mission est de proposer une stratégie applicable avant de connaître l’événement.','At admission, some patients have no marker measurement. Can we still estimate their 30-day risk? Your mission is to propose a strategy usable before the outcome is known.')));
   sec.append(element('p',t('Critère principal : Brier (plus petit = meilleur). AUROC et calibration sont secondaires. Le test est réservé.','Primary criterion: Brier (lower is better). AUROC and calibration are secondary. The test is reserved.')));
   table(t('Plan préspécifié','Prespecified design'),[t('Cohorte','Cohort'),'n'],[[t('Entraînement','Training'),1200],[t('Validation de sélection','Selection validation'),600],[t('Test interne indépendant','Independent internal test'),600]]);
   select('rate',t('Scénario de manque du marqueur (taux nominal)','Marker missingness scenario (nominal rate)'),[0,.3,.6].map(v=>[v,Math.round(v*100)+' %']));
   choose('missingPrediction',t('Avant de voir les données : dans quel groupe le marqueur sera-t-il le plus souvent manquant ?','Before seeing the data: in which group will the marker be missing more often?'),[['0',t('Groupe 0','Group 0')],['1',t('Groupe 1','Group 1')],['same',t('Taux proches','Similar rates')],['uncertain',t('Je ne sais pas','Not sure')]]);
   sec.append(element('p',t('Effectifs fixés pour l’exercice, sans calcul de taille. Le taux réalisé peut différer du taux nominal.','Sample sizes fixed for teaching, without sample size calculation. Realized rates may differ from nominal rates.')));
  }else if(step===1){
   table(t('Dictionnaire des variables','Data dictionary'),[t('Variable','Variable'),t('Moment','Timing'),t('Rôle','Role')],[[t('Âge','Age'),t('Admission','Admission'),t('Prédicteur','Predictor')],[t('Groupe','Group'),t('Admission','Admission'),t('Prédicteur','Predictor')],[t('Marqueur','Marker'),t('Admission, parfois manquant','Admission, sometimes missing'),t('Prédicteur','Predictor')],[t('Compte rendu futur','Future report'),t('Après événement','After event'),t('À examiner','To investigate')],[t('Événement','Event'),t('J30','Day 30'),t('Cible','Outcome')]]);
   table(t('Audit des cohortes de développement','Development cohort audit'),[t('Cohorte','Cohort'),'n',t('Événements','Events'),t('Marqueur manquant','Missing marker')],[[t('Train','Train'),p.train.n,p.train.events,p.train.missing],[t('Validation','Validation'),p.validation.n,p.validation.events,p.validation.missing]]);
   table(t('Manque par groupe dans le train','Missingness by group in training'),[t('Groupe','Group'),'n',t('Manquants','Missing'),'%'],p.train.group.map(g=>[g.group,g.n,g.missing,num(100*g.missing/g.n)]));
   sec.append(element('p',t('Votre hypothèse sur le manque : ','Your missingness hypothesis: ')+({0:t('groupe 0','group 0'),1:t('groupe 1','group 1'),same:t('taux proches','similar rates'),uncertain:t('incertain','uncertain')}[st.missingPrediction]??'—')+'. '+t('Le simulateur rend le manque dépendant du groupe observé (à taux nominal non nul). Comparez les proportions, pas uniquement les nombres.','The simulator makes missingness depend on the observed group (at nonzero nominal rate). Compare proportions, not just counts.')));
   choose('leakPrediction',t('Si le compte rendu futur est ajouté, que prévoyez-vous pour le Brier de validation ?','If the future report is added, what do you expect for validation Brier?'),[['lower',t('Plus faible','Lower')],['same',t('Proche','Similar')],['higher',t('Plus élevé','Higher')],['uncertain',t('Incertain','Uncertain')]]);
   const b=action('leak',st.leak?t('Retirer le compte rendu futur','Remove future report'):t('Essayer le compte rendu futur','Try the future report'),!st.leakPrediction&&!st.leak,()=>{st.leak=!st.leak;st.inspected=true;});b.setAttribute('aria-pressed',String(st.leak));
   if(st.leak){const a=developmentInvestigation(st.rate,'mean').validation,l=developmentLeakExperiment(st.rate);table(t('Même validation, fuite temporelle artificielle','Same validation, artificial temporal leakage'),[t('Modèle','Model'),'AUROC','Brier'],[[names.mean,num(a.auc),num(a.brier)],[names.leak,num(l.auc),num(l.brier)]]);sec.append(element('p',t('Ce score n’est pas exploitable : le compte rendu dépend de l’issue et n’existe pas à l’admission. Le modèle est inéligible, même sur des patients distincts.','This score is unusable: the report depends on the outcome and is unavailable at admission. The model is ineligible even on distinct patients.')));}
  }else if(step===2||step===3){
   const tried=Object.keys(st.trials),eligible=step===2?DEVELOPMENT_MODELS:DEVELOPMENT_MODELS.filter(x=>tried.includes(x));
   select('family',t('Stratégie candidate','Candidate strategy'),eligible.map(x=>[x,names[x]]));
   if(step===2){
    choose('modelPrediction',t('Avant l’ajustement : Brier par rapport au risque constant ?','Before fitting: Brier versus constant risk?'),[['lower',t('Plus faible','Lower')],['same',t('Proche','Similar')],['higher',t('Plus élevé','Higher')],['uncertain',t('Incertain','Uncertain')]]);
    action('fit',t('Ajuster sur le train et évaluer sur la validation','Fit on training and evaluate on validation'),!st.modelPrediction,()=>{if(!Object.hasOwn(st.trials,st.family))st.trials[st.family]=st.modelPrediction;});
   }
   if(tried.includes(st.family)){
    const experiment=developmentInvestigation(st.rate,st.family),v=experiment.trace;
    sec.append(element('h3',t('Un patient de validation, même stratégie','One validation patient, same strategy')));
    sec.append(element('p',t('Ligne simulée ','Simulated row ')+v.id+' · '+t('âge standardisé ','standardized age ')+num(v.age)+' · '+t('groupe ','group ')+v.group+' · '+t('marqueur ','marker ')+(v.marker===null?t('manquant','missing'):num(v.marker))));
    sec.append(element('p',(st.family==='basic'?t('Le marqueur est ignoré.','The marker is ignored.'):v.marker===null?t('Marqueur remplacé par ','Marker replaced with ')+num(v.impute)+'.':t('Le marqueur observé est utilisé.','The observed marker is used.'))+' '+t('Risque prédit : ','Predicted risk: ')+num(100*v.p)+' %.'));
    const details=element('details');details.append(element('summary',t('Suivre le calcul de la probabilité','Follow the probability calculation')));
    const termNames=[t('Intercept','Intercept'),t('Âge','Age'),t('Groupe','Group'),t('Marqueur','Marker'),t('Manque','Missingness')];
    table(t('Contributions au logit','Contributions to logit'),[t('Terme','Term'),'x','β','βx'],v.terms.map((r,i)=>[termNames[i],num(r.x),num(r.beta),num(r.contribution)]));details.append(sec.lastElementChild);
    const score=v.terms.reduce((s,r)=>s+r.contribution,0);details.append(element('p','logit = '+num(score)+' · p = 1/(1+exp(−logit)) = '+num(v.p)),element('p',t('Régression logistique à pénalisation L2 faible, intercept non pénalisé.','Logistic regression with weak L2 penalty, unpenalized intercept.')));sec.append(details);
    const delta=experiment.validation.brier-p.baseline.brier;sec.append(element('p',t('Hypothèse initiale : Brier ','Initial hypothesis: Brier ')+hypothesisNames[st.trials[st.family]]+' · Δ Brier = '+precise(delta)+' ('+t('modèle − constant','model − constant')+').'));
    sec.append(element('p',t('L’imputation est apprise sur le train seulement. Tous les candidats utilisent les mêmes patients de validation, même sans marqueur.','Imputation is learned from training only. All candidates use the same validation patients, including those with missing marker.')));
   }
   if(tried.length){
    table(t('Vos expériences sur la même validation','Your experiments on the same validation'),[t('Modèle','Model'),'Brier val.','AUROC val.'],[[t('Constant','Constant'),precise(p.baseline.brier),num(p.baseline.auc)],...tried.map(f=>{const x=developmentInvestigation(st.rate,f).validation;return [names[f],precise(x.brier),num(x.auc)];})]);
    sec.append(element('p',t('Ces écarts sont descriptifs : une différence minime de Brier ne démontre pas une supériorité.','These differences are descriptive: a tiny Brier difference does not establish superiority.')));
    const detail=element('details');detail.append(element('summary',t('Ajustement et imputation du train','Training fit and imputation')));
    table(t('Stratégies essayées sur le train','Strategies tried on training'),[t('Modèle','Model'),t('Imputation','Imputation'),'Brier train'],tried.map(f=>{const x=developmentInvestigation(st.rate,f);return [names[f],num(x.trace.impute),precise(x.training.brier)];}));detail.append(sec.lastElementChild);sec.append(detail);
   }
   if(step===3){
    select('reason',t('Motif du choix','Reason for selection'),Object.entries(reasonNames));
    choose('thresholdPrediction',t('Si le seuil augmente, comment évoluent les faux négatifs ?','If the threshold increases, how do false negatives change?'),[['more',t('Augmentent ou restent stables','Increase or stay the same')],['less',t('Diminuent','Decrease')],['uncertain',t('Incertain','Uncertain')]]);
    select('threshold',t('Seuil fictif à essayer sur la validation','Fictional threshold to try on validation'),[.1,.3,.5,.7].map(v=>[v,num(v)]));
    action('threshold-run',t('Appliquer le seuil aux mêmes probabilités','Apply threshold to the same probabilities'),!st.thresholdPrediction,()=>{const history=st.thresholdTrials[st.family]??(st.thresholdTrials[st.family]=[]);if(!history.includes(st.threshold))history.push(st.threshold);});
    const rows=developmentInvestigation(st.rate,st.family).thresholds.filter(x=>(st.thresholdTrials[st.family]??[]).includes(x.threshold));
    if(rows.length)table(t('Vos seuils · mêmes probabilités de validation','Your thresholds · same validation probabilities'),[t('Seuil','Threshold'),'FN','FP',t('Sens.','Sens.'),t('Spéc.','Spec.')],rows.map(x=>[num(x.threshold),x.fn,x.fp,num(x.sensitivity),num(x.specificity)]));
    if(rows.length>=2){const lo=rows[0],hi=rows.at(-1);sec.append(element('p',t('Entre vos deux seuils extrêmes : FN ','Between your lowest and highest thresholds: FN ')+lo.fn+' → '+hi.fn+' · FP '+lo.fp+' → '+hi.fp+'. '+t('Le Brier et l’AUROC restent inchangés.','Brier and AUROC stay unchanged.')));}
    sec.append(element('p',t('Justifiez votre compromis. Après verrouillage, réajuster sur les 1 800 patients de développement, imputation comprise. Les seuils ne sont pas cliniques.','Justify your trade-off. After locking, refit on all 1,800 development patients, including imputation. Thresholds are not clinical.')));
   }
  }else{
   const r=devReport;
   sec.append(element('p',st.replay?t('Mode rejeu : ces issues de test ont déjà été accessibles dans ce navigateur. Ce n’est pas une nouvelle validation indépendante.','Replay mode: these test outcomes have already been accessible in this browser. This is not a new independent validation.'):t('Aucune ouverture antérieure détectée dans ce navigateur. Protocole figé avant consultation.','No previous exposure detected in this browser. Protocol frozen before inspection.')));
   sec.append(element('p',t('Protocole figé : ','Frozen protocol: ')+names[r.family]+' · '+reasonNames[st.locked.reason]+' · '+t('seuil ','threshold ')+num(r.threshold)+' · '+t('imputation finale ','final imputation ')+num(r.impute)));
   table(t('Test interne — 600 patients jamais utilisés pour ajuster ou sélectionner','Internal test — 600 patients never used for fitting or selection'),[t('Métrique','Metric'),t('Modèle','Model'),t('Constant','Constant')],[['AUROC',num(r.m.auc),num(r.baseline.auc)],['Brier',num(r.m.brier),num(r.baseline.brier)],[t('Risque moyen','Mean risk'),num(r.m.mean),num(r.baseline.mean)],[t('Fréquence observée','Observed frequency'),num(r.m.observed),num(r.baseline.observed)],[t('Sensibilité','Sensitivity'),num(r.m.sensitivity),num(r.baseline.sensitivity)],[t('Spécificité','Specificity'),num(r.m.specificity),num(r.baseline.specificity)],[t('Intercept calibration','Calibration intercept'),num(r.calibration.intercept),'—'],[t('Pente calibration','Calibration slope'),num(r.calibration.slope),'—']]);
   const diagnostics=element('details');diagnostics.append(element('summary',t('Diagnostics : ROC, calibration et sous-groupes','Diagnostics: ROC, calibration and subgroups')));plot(r.roc,'roc');diagnostics.append(sec.lastElementChild);plot(r.bins,'calibration');diagnostics.append(sec.lastElementChild);table(t('Calibration descriptive','Descriptive calibration'),['n',t('Prédit','Predicted'),t('Observé','Observed')],r.bins.map(b=>[b.n,num(b.p),num(b.y)]));diagnostics.append(sec.lastElementChild);
   table(t('Sous-groupes exploratoires, sans conclusion d’équité','Exploratory subgroups, no fairness conclusion'),[t('Groupe','Group'),'n',t('Événements','Events'),'AUROC','Brier'],r.groups.map(g=>[g.group,g.n,g.events,num(g.auc),num(g.brier)]));diagnostics.append(sec.lastElementChild);
   sec.append(element('h3',t('Rapport final','Final report')),element('p',t('Différence de Brier modèle − constant, IC 95 % bootstrap apparié conditionnel (300 tirages) : ','Model minus constant Brier difference, conditional paired 95% bootstrap CI (300 resamples): ')+num(r.ci.delta)+' ['+num(r.ci.lo)+' ; '+num(r.ci.hi)+']. '+(r.ci.hi<0?t('Le modèle améliore le Brier sur ce test simulé.','The model improves Brier on this simulated test.'):t('L’amélioration du Brier n’est pas établie sur ce test simulé.','Brier improvement is not established on this simulated test.'))),element('p',t('Le test ne sert pas à retoucher le modèle. Ce cas ne valide pas une utilisation clinique : il manque une validation externe réelle, l’étude des conséquences et une taille d’échantillon justifiée. L’IC ne tient pas compte de l’incertitude de développement.','Do not use the test to revise the model. This case does not validate clinical use: real external validation, assessment of consequences and justified sample size are missing. The CI does not account for development uncertainty.')));
   sec.append(diagnostics);
   const audit=element('section');audit.id='dg-subgroup-decision';
   audit.append(element('h3',t('Que conclure sur les sous-groupes ?','What can we conclude about subgroups?')),element('p',t('Au seuil figé, comparez la sensibilité chez les sujets ayant réellement eu l’événement. Quelle interprétation est défendable ?','At the frozen threshold, compare sensitivity among subjects who actually experienced the event. Which interpretation is defensible?')));
   const options=[['global',t('La performance globale suffit à garantir une sensibilité identique','Overall performance guarantees identical sensitivity')],['gap',t('Toute différence observée démontre une iniquité','Any observed difference establishes unfairness')],['denominator',t('Comparer les vrais positifs aux événements par groupe et quantifier l’incertitude','Compare true positives with events within each group and quantify uncertainty')]];
   const buttons=element('div');buttons.setAttribute('role','group');buttons.setAttribute('aria-label',t('Votre interprétation','Your interpretation'));buttons.style.cssText='display:grid;gap:.45rem;min-width:0';
   const output=element('div');output.id='dg-subgroup-result';const evidence=subgroupSensitivity(r.groups),pct=v=>v==null?'—':new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:1}).format(v);
   function renderEvidence(){
    for(const b of buttons.children)b.setAttribute('aria-pressed',String(b.id==='dg-subgroup-'+st.groupChoice));
    output.replaceChildren();if(!st.groupChoice)return;
    const message=st.groupChoice==='denominator'?t('Exact : le dénominateur est le nombre d’événements, pas le nombre total de patients.','Correct: the denominator is the number of events, not the total number of patients.'):st.groupChoice==='global'?t('À revoir : une métrique globale agrège les groupes et peut masquer des sensibilités différentes.','Revise: an overall metric combines groups and can hide different sensitivities.'):t('À revoir : une différence observée peut refléter l’incertitude ou un changement de distribution ; ce n’est pas à elle seule une preuve d’iniquité.','Revise: an observed difference may reflect uncertainty or distribution shifts; it is not proof of unfairness on its own.');
    const feedback=element('p',message);feedback.id='dg-subgroup-feedback';feedback.setAttribute('role','status');output.append(feedback);
    const figure=element('figure');figure.id='dg-subgroup-figure';figure.style.cssText='margin:.75rem 0;min-width:0';figure.append(element('figcaption',t('Sensibilités et IC 95 % de Wilson, au seuil figé','Sensitivities and Wilson 95% CIs at the frozen threshold')));
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 340 118');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('Sensibilité par groupe, points et intervalles de Wilson de zéro à cent pour cent','Sensitivity by group, points and Wilson intervals from zero to one hundred percent'));svg.style.cssText='width:100%;height:auto;max-width:680px';
    const X=p=>42+260*p,add=(tag,attrs,txt)=>{const el=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(txt!==undefined)el.textContent=txt;svg.append(el);};
    for(const b of [0,.25,.5,.75,1])add('line',{x1:X(b),x2:X(b),y1:15,y2:110,stroke:'currentColor',opacity:.18});
    evidence.forEach((g,i)=>{const y=35+48*i;add('text',{x:8,y:y+5,'font-size':17,fill:'currentColor'},'G'+g.group);if(g.ci){add('line',{x1:X(g.ci[0]),x2:X(g.ci[1]),y1:y,y2:y,stroke:'currentColor','stroke-width':3,'data-dg-group':g.group,'data-lo':g.ci[0],'data-hi':g.ci[1]});for(const edge of g.ci)add('line',{x1:X(edge),x2:X(edge),y1:y-5,y2:y+5,stroke:'currentColor','stroke-width':2});add('circle',{cx:X(g.sensitivity),cy:y,r:5,fill:'currentColor'});}});
    figure.append(svg);const axis=element('div');axis.dataset.dgAxis='';axis.setAttribute('aria-hidden','true');axis.style.cssText='max-width:680px;display:grid;grid-template-columns:12.35% 76.47% 11.18%;font-size:1rem';const ticks=element('div');ticks.style.cssText='grid-column:2;display:flex;justify-content:space-between';for(const p of [0,.5,1])ticks.append(element('span',pct(p)));axis.append(ticks);figure.append(axis);for(const g of evidence){const line=element('p',t('Groupe ','Group ')+g.group+' : '+g.tp+'/'+g.events+' · '+(g.ci?pct(g.sensitivity)+' ['+pct(g.ci[0])+' ; '+pct(g.ci[1])+']':t('non estimable (aucun événement)','not estimable (no events)')));line.dataset.dgSensitivity=String(g.group);figure.append(line);}output.append(figure,element('p',t('Ces IC sont ponctuels, décrivent l’incertitude d’échantillonnage sous le modèle figé et ne constituent pas un test de différence entre groupes. Ils n’intègrent pas l’incertitude d’ajustement. Les groupes sont fictifs : ni équité, ni iniquité clinique n’est démontrée.','These pointwise CIs describe sampling uncertainty under the frozen model and are not a test of group differences. They omit fitting uncertainty. The groups are fictional: neither clinical fairness nor unfairness is established.')));
    const course=element('a',t('Revoir pourquoi les effectifs d’événements déterminent la précision','Review why event counts determine precision'));course.href='/aih/chapitres/clinical-generalization/?lang='+lang+'#foundation-subgroup';output.append(course);
    output.append(element('p',t('Premier choix : ','First choice: ')+options.find(a=>a[0]===st.groupFirst)?.[1]+' · '+t('Choix actuel : ','Current choice: ')+options.find(a=>a[0]===st.groupChoice)?.[1]));
   }
   for(const [key,label] of options){const b=element('button',label);b.type='button';b.id='dg-subgroup-'+key;b.style.cssText='white-space:normal;overflow-wrap:anywhere;min-height:44px;text-align:left';b.onclick=()=>{if(!st.groupFirst)st.groupFirst=key;st.groupChoice=key;renderEvidence();};buttons.append(b);}
   audit.append(buttons,output);sec.append(audit);renderEvidence();
   const lab=element('label',t('Votre conclusion : stratégie, erreurs, limites','Your conclusion: strategy, errors, limitations')),answer=element('textarea');answer.id='dg-conclusion';lab.htmlFor=answer.id;answer.rows=4;sec.append(lab,answer);
   sec.append(element('p',t('Votre texte n’est pas enregistré dans le navigateur. Vous pouvez exporter le rapport.','Your text is not stored in the browser. You can export the report.')));
   const download=element('button',t('Exporter le rapport JSON','Export JSON report'));download.id='dg-export';download.onclick=()=>{const data={provenance:'synthetic teaching simulation',protocol:st.locked,replay:st.replay,missingPrediction:st.missingPrediction,leakPrediction:st.leakPrediction,modelForecasts:st.trials,thresholdTrials:st.thresholdTrials,metrics:r.m,baseline:r.baseline,impute:r.impute,coefficients:r.coefficients,conditionalPairedBrierCI:r.ci,calibration:r.calibration,groups:r.groups,subgroupSensitivity:evidence,subgroupInterpretation:{first:st.groupFirst,current:st.groupChoice},conclusion:answer.value};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=element('a');a.href=url;a.download='aih-synthetic-development-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};sec.append(download);
  }
  if(st.testSeen&&step<4)sec.append(element('p',t('Mode rejeu : le test a déjà été ouvert dans ce navigateur.','Replay mode: the test has already been opened in this browser.')));
  if(step===4)sec.append(element('p',t('La détection du rejeu est locale : effacer le stockage ou changer de navigateur ne crée pas un nouveau test.','Replay detection is local: clearing storage or changing browsers does not create a new test.')));
  sec.append(disclosure);
  const link=element('p');link.innerHTML=courseLink(['clinical-target','split-audit','clinical-fit','clinical-split','interpretation-course'][step],lang)+' · <a href="#game">'+t('Tous les parcours','All journeys')+'</a>';sec.append(link);
  const actions=element('div');actions.className='actions';const button=(id,label,fn)=>{const b=element('button',label);b.id='dg-'+id;b.onclick=fn;actions.append(b);return b;};
  if(step>0&&step<4)button('prev',t('Précédent','Previous'),()=>{st.step--;draw();focusStage();});
  const gate=step===0&&!st.missingPrediction?t('Formulez une hypothèse.','State a hypothesis.'):step===1&&(!st.inspected||st.leak)?t('Essayez puis retirez la variable future.','Try then remove the future variable.'):step===2&&(Object.keys(st.trials).length<2||!Object.hasOwn(st.trials,st.family))?t('Essayez au moins deux modèles, dont celui choisi.','Try at least two models, including the selected one.'):step===3&&(!st.thresholdPrediction||(st.thresholdTrials[st.family]??[]).length<2||!(st.thresholdTrials[st.family]??[]).includes(st.threshold))?t('Comparez deux seuils et essayez celui retenu.','Compare two thresholds and try the selected one.'):'';
  if(step<4){if(gate){const hint=element('p',gate);hint.id='dg-gate';sec.append(hint);}const next=button('next',step===3?t('Figer et dévoiler le test','Lock and reveal test'):t('Suivant','Next'),()=>{if(gate)return;if(step===3){st.locked={rate:st.rate,family:st.family,threshold:st.threshold,reason:st.reason};st.replay=st.testSeen||exposure();devReport=developmentFinal(st.locked);st.testSeen=true;rememberExposure();}st.step++;draw();focusStage();});next.disabled=!!gate;if(gate)next.setAttribute('aria-describedby','dg-gate');}
  button('reset',t('Recommencer','Restart'),()=>{devState={...devInitial(),testSeen:st.testSeen||exposure()};devReport=null;draw();focusStage();});sec.append(actions);
 }
 draw();
}
