import {generate,rng,fit,sigmoid,metrics,bins,SEED,roc} from './model.mjs';
import {pairedBrierCI,auditCalibration,courseLink} from './journeys.mjs';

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
const devInitial=()=>({step:0,rate:.3,leak:false,inspected:false,family:'mean',threshold:.3,reason:'accuracy',locked:null});
let devState=devInitial(),devReport=null;
export function mountDevelopmentGame(parent,lang){
 const fr=lang==='fr',t=(a,b)=>fr?a:b,num=v=>v==null?'—':new Intl.NumberFormat(lang,{minimumFractionDigits:3,maximumFractionDigits:3}).format(v);
 const precise=v=>v==null?'—':new Intl.NumberFormat(lang,{minimumFractionDigits:6,maximumFractionDigits:6}).format(v);
 const names={basic:t('Âge + groupe','Age + group'),mean:t('Avec marqueur · moyenne','With marker · mean'),median:t('Avec marqueur · médiane','With marker · median'),indicator:t('Marqueur + indicateur de manque','Marker + missingness indicator'),leak:t('Variable future (interdite)','Future variable (ineligible)')};
 const reasonNames={accuracy:t('Performance probabiliste','Probability accuracy'),availability:t('Disponibilité au moment de prédire','Availability at prediction time'),simplicity:t('Parcimonie et faisabilité','Parsimony and feasibility')};
 const sec=document.createElement('section');sec.id='development-game';sec.className='card';parent.append(sec);
 const element=(tag,txt)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;return a;};
 function draw(){
  const st=devState,step=st.step,p=developmentPreview(st.rate);sec.replaceChildren();
  const h=element('h2',[t('1 · Définir la question et le protocole','1 · Define the question and protocol'),t('2 · Auditer les données','2 · Audit the data'),t('3 · Ajuster et comparer','3 · Fit and compare'),t('4 · Figer la stratégie','4 · Freeze the strategy'),t('5 · Évaluer et conclure','5 · Evaluate and report')][step]);h.tabIndex=-1;
  const progress=element('progress');progress.max=5;progress.value=step+1;progress.setAttribute('aria-label',t('Progression','Progress'));sec.append(h,progress,element('p',t('Étape','Step')+' '+(step+1)+'/5'));
  const info=element('p',t('Cas simulé : prédire à l’admission un événement binaire à 30 jours, une ligne par patient, aucune censure. Les valeurs d’âge et de marqueur sont standardisées, sans unité. Aucun seuil réel.','Synthetic case: predict a binary event within 30 days at admission, one row per patient, no censoring. Age and marker are standardized and unitless. No real threshold.'));sec.append(info);
  const refs=element('p');refs.innerHTML='<a href="https://doi.org/10.1136/bmj-2023-078276">Step-by-step guide (BMJ, 2024)</a> · <a href="https://doi.org/10.1093/jamia/ocad178">Davis et al. (2024)</a> · <a href="https://doi.org/10.1136/bmj-2023-078378">TRIPOD+AI (2024)</a>. '+t('Adaptation pédagogique simulée, pas de reproduction des études.','Synthetic teaching adaptation, not a replication of the studies.');sec.append(refs);
  function select(key,label,values){const wrap=element('div');wrap.className='controls';const lab=element('label',label),input=element('select');input.id='dg-'+key;lab.htmlFor=input.id;for(const [v,name] of values){const o=element('option',name);o.value=v;input.append(o);}input.value=String(st[key]);input.onchange=()=>{st[key]=['rate','threshold'].includes(key)?+input.value:input.value;if(key==='rate'){st.inspected=false;st.leak=false;}draw();sec.querySelector('#dg-'+key).focus();};wrap.append(lab,input);sec.append(wrap);}
  function table(caption,headers,rows){const wrap=element('div');wrap.className='scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',caption);const tb=element('table');tb.append(element('caption',caption));const head=element('thead'),hr=element('tr');headers.forEach(v=>{const th=element('th',v);th.scope='col';hr.append(th);});head.append(hr);tb.append(head);const body=element('tbody');for(const row of rows){const tr=element('tr');row.forEach((v,i)=>{const c=element(i?'td':'th',String(v));if(!i)c.scope='row';tr.append(c);});body.append(tr);}tb.append(body);wrap.append(tb);sec.append(wrap);}
  const plot=(points,kind)=>{const calibration=kind==='calibration',svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 310 280');svg.setAttribute('class','chart');svg.setAttribute('role','img');svg.setAttribute('aria-label',calibration?t('Calibration','Calibration'):'ROC');const add=(tag,attrs,txt)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;svg.append(e);};for(const v of [0,.25,.5,.75,1]){const x=42+220*v,y=238-220*v;add('line',{x1:x,x2:x,y1:18,y2:238,stroke:'currentColor',opacity:.14});add('line',{x1:42,x2:262,y1:y,y2:y,stroke:'currentColor',opacity:.14});add('text',{x,y:252,'text-anchor':'middle'},String(v));add('text',{x:36,y:y+3,'text-anchor':'end'},String(v));}add('line',{x1:42,y1:238,x2:262,y2:18,stroke:'currentColor','stroke-dasharray':'4 4'});if(calibration){for(const b of points)add('circle',{cx:42+220*b.p,cy:238-220*b.y,r:4+Math.sqrt(b.n)/6,stroke:'currentColor'});}else add('polyline',{points:points.map(([x,y])=>(42+220*x)+','+(238-220*y)).join(' '),class:'curve'});add('text',{x:152,y:273,'text-anchor':'middle'},calibration?t('Prédit','Predicted'):t('1 − spécificité','1 − specificity'));add('text',{x:12,y:128,transform:'rotate(-90 12 128)','text-anchor':'middle'},calibration?t('Observé','Observed'):t('Sensibilité','Sensitivity'));sec.append(svg);};
  if(step===0){
   sec.append(element('p',t('Objectif : estimer le risque absolu, pas seulement classer les patients. Critère principal : Brier ; critères secondaires : AUROC et calibration. Le test indépendant est réservé à la fin.','Objective: estimate absolute risk, not merely rank patients. Primary criterion: Brier; secondary criteria: AUROC and calibration. The independent test is reserved until the end.')));
   table(t('Plan préspécifié','Prespecified design'),[t('Cohorte','Cohort'),'n'],[[t('Entraînement','Training'),1200],[t('Validation de sélection','Selection validation'),600],[t('Test interne indépendant','Independent internal test'),600]]);
   select('rate',t('Scénario de manque du marqueur (taux nominal)','Marker missingness scenario (nominal rate)'),[0,.3,.6].map(v=>[v,Math.round(v*100)+' %']));
   sec.append(element('p',t('Les effectifs sont fixés pour l’exercice, pas justifiés par un calcul de taille. Le manque dépend du groupe observé ; le taux réalisé peut différer du taux nominal.','Sample sizes are fixed for teaching, not justified by a sample size calculation. Missingness depends on observed group; realized rates may differ from nominal rates.')));
  }else if(step===1){
   table(t('Dictionnaire des variables','Data dictionary'),[t('Variable','Variable'),t('Moment','Timing'),t('Rôle','Role')],[[t('Âge','Age'),t('Admission','Admission'),t('Prédicteur','Predictor')],[t('Groupe','Group'),t('Admission','Admission'),t('Prédicteur','Predictor')],[t('Marqueur','Marker'),t('Admission, parfois manquant','Admission, sometimes missing'),t('Prédicteur','Predictor')],[t('Compte rendu futur','Future report'),t('Après événement','After event'),t('Fuite, exclure','Leakage, exclude')],[t('Événement','Event'),t('J30','Day 30'),t('Cible','Outcome')]]);
   table(t('Audit des cohortes de développement','Development cohort audit'),[t('Cohorte','Cohort'),'n',t('Événements','Events'),t('Marqueur manquant','Missing marker')],[[t('Train','Train'),p.train.n,p.train.events,p.train.missing],[t('Validation','Validation'),p.validation.n,p.validation.events,p.validation.missing]]);
   table(t('Manque par groupe dans le train','Missingness by group in training'),[t('Groupe','Group'),'n',t('Manquants','Missing'),'%'],p.train.group.map(g=>[g.group,g.n,g.missing,num(100*g.missing/g.n)]));
   const b=element('button',st.leak?t('Masquer la démonstration de fuite','Hide leakage demonstration'):t('Simuler une erreur : inclure la variable future','Simulate an error: include the future variable'));b.id='dg-leak';b.setAttribute('aria-pressed',String(st.leak));b.onclick=()=>{st.leak=!st.leak;st.inspected=true;draw();sec.querySelector('#dg-leak').focus();};sec.append(b);
   if(st.leak){const a=p.candidates.find(x=>x.family==='mean'),l=p.candidates.find(x=>x.family==='leak');table(t('Même validation, fuite temporelle artificielle','Same validation, artificial temporal leakage'),[t('Modèle','Model'),'AUROC','Brier'],[[names.mean,num(a.validation.auc),num(a.validation.brier)],[names.leak,num(l.validation.auc),num(l.validation.brier)]]);sec.append(element('p',t('Ce score n’est pas exploitable : le compte rendu dépend de l’issue et n’existe pas à l’admission. Le modèle est inéligible, même sur des patients distincts.','This score is unusable: the report depends on the outcome and is unavailable at admission. The model is ineligible even on distinct patients.')));}
  }else if(step===2||step===3){
   table(t('Comparaison sur les mêmes patients de validation','Comparison on the same validation patients'),[t('Modèle','Model'),t('Imputation train','Training imputation'),'Brier train','Brier val.','AUROC val.'],[[t('Constant','Constant'),'—','—',precise(p.baseline.brier),num(p.baseline.auc)],...p.candidates.filter(x=>x.family!=='leak').map(x=>[names[x.family],num(x.impute),precise(x.training.brier),precise(x.validation.brier),num(x.validation.auc)])]);
   select('family',t('Modèle candidat','Candidate model'),DEVELOPMENT_MODELS.map(x=>[x,names[x]]));
   const selected=p.candidates.find(x=>x.family===st.family);
   sec.append(element('p',t('Coefficients entraînés : ','Training coefficients: ')+selected.coefficients.map(num).join(' / ')+'. '+t('Ordre : intercept, âge, groupe, marqueur si inclus, indicateur de manque si inclus. Pénalisation L2 faible, intercept non pénalisé.','Order: intercept, age, group, marker if included, missingness indicator if included. Weak L2 penalty, unpenalized intercept.')));
   sec.append(element('p',t('L’imputation est apprise sur le train seulement. Tous les candidats sont comparés sur les mêmes lignes, y compris les patients sans marqueur. Les différences minimes de Brier ne prouvent pas une supériorité.','Imputation is learned from training only. All candidates are compared on the same rows, including patients with missing marker. Tiny Brier differences do not establish superiority.')));
   if(step===3){select('reason',t('Motif du choix','Reason for selection'),Object.entries(reasonNames));select('threshold',t('Seuil fictif fixé avant test','Fictional threshold fixed before testing'),[.1,.3,.5,.7].map(v=>[v,num(v)]));const best=p.candidates.filter(x=>x.family!=='leak').reduce((a,b)=>a.validation.brier<=b.validation.brier?a:b);sec.append(element('p',t('Meilleur Brier de validation : ','Lowest validation Brier: ')+names[best.family]+'. '+(st.family===best.family?t('Votre choix minimise le critère principal.','Your choice minimizes the primary criterion.'):t('Votre choix ne minimise pas le Brier : justifiez le compromis de disponibilité ou de simplicité.','Your choice does not minimize Brier: justify the availability or simplicity trade-off.'))+' '+t('Après verrouillage, réajuster sur les 1 800 patients de développement, imputation comprise.','After locking, refit on all 1,800 development patients, including imputation.')));}
  }else{
   const r=devReport;sec.append(element('p',t('Protocole figé : ','Frozen protocol: ')+names[r.family]+' · '+reasonNames[st.locked.reason]+' · '+t('seuil ','threshold ')+num(r.threshold)+' · '+t('imputation finale ','final imputation ')+num(r.impute)));
   table(t('Test interne — 600 patients jamais utilisés pour ajuster ou sélectionner','Internal test — 600 patients never used for fitting or selection'),[t('Métrique','Metric'),t('Modèle','Model'),t('Constant','Constant')],[['AUROC',num(r.m.auc),num(r.baseline.auc)],['Brier',num(r.m.brier),num(r.baseline.brier)],[t('Risque moyen','Mean risk'),num(r.m.mean),num(r.baseline.mean)],[t('Fréquence observée','Observed frequency'),num(r.m.observed),num(r.baseline.observed)],[t('Sensibilité','Sensitivity'),num(r.m.sensitivity),num(r.baseline.sensitivity)],[t('Spécificité','Specificity'),num(r.m.specificity),num(r.baseline.specificity)],[t('Intercept calibration','Calibration intercept'),num(r.calibration.intercept),'—'],[t('Pente calibration','Calibration slope'),num(r.calibration.slope),'—']]);
   plot(r.roc,'roc');plot(r.bins,'calibration');table(t('Calibration descriptive','Descriptive calibration'),['n',t('Prédit','Predicted'),t('Observé','Observed')],r.bins.map(b=>[b.n,num(b.p),num(b.y)]));
   table(t('Sous-groupes exploratoires, sans conclusion d’équité','Exploratory subgroups, no fairness conclusion'),[t('Groupe','Group'),'n',t('Événements','Events'),'AUROC','Brier'],r.groups.map(g=>[g.group,g.n,g.events,num(g.auc),num(g.brier)]));
   sec.append(element('h3',t('Rapport final','Final report')),element('p',t('Différence de Brier modèle − constant, IC 95 % bootstrap apparié conditionnel (300 tirages) : ','Model minus constant Brier difference, conditional paired 95% bootstrap CI (300 resamples): ')+num(r.ci.delta)+' ['+num(r.ci.lo)+' ; '+num(r.ci.hi)+']. '+(r.ci.hi<0?t('Le modèle améliore le Brier sur ce test simulé.','The model improves Brier on this simulated test.'):t('L’amélioration du Brier n’est pas établie sur ce test simulé.','Brier improvement is not established on this simulated test.'))),element('p',t('Le test ne sert pas à retoucher le modèle. Ce cas ne valide pas une utilisation clinique : il manque une validation externe réelle, l’étude des conséquences et une taille d’échantillon justifiée. L’IC ne tient pas compte de l’incertitude de développement.','Do not use the test to revise the model. This case does not validate clinical use: real external validation, assessment of consequences and justified sample size are missing. The CI does not account for development uncertainty.')));
  }
  const link=element('p');link.innerHTML=courseLink(['clinical-target','split-audit','clinical-fit','clinical-split','interpretation-course'][step],lang)+' · <a href="#game">'+t('Tous les parcours','All journeys')+'</a>';sec.append(link);
  const actions=element('div');actions.className='actions';const button=(id,label,fn)=>{const b=element('button',label);b.id='dg-'+id;b.onclick=fn;actions.append(b);return b;};
  if(step>0&&step<4)button('prev',t('Précédent','Previous'),()=>{st.step--;draw();sec.querySelector('h2').focus();});
  if(step<4){const next=button('next',step===3?t('Figer et dévoiler le test','Lock and reveal test'):t('Suivant','Next'),()=>{if(step===1&&!st.inspected)return;if(step===3){st.locked={rate:st.rate,family:st.family,threshold:st.threshold,reason:st.reason};devReport=developmentFinal(st.locked);}st.step++;draw();sec.querySelector('h2').focus();});next.disabled=step===1&&!st.inspected;}
  button('reset',t('Recommencer','Restart'),()=>{devState=devInitial();devReport=null;draw();sec.querySelector('h2').focus();});sec.append(actions);
 }
 draw();
}
