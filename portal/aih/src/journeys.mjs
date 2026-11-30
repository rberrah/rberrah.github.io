import {experiment,metrics,bins,generate,split,fit,features,sigmoid,logit,rng,SEED} from './model.mjs';
export const COURSE_IDS=Object.freeze(['clinical-target','clinical-fit','clinical-split','clinical-roc','clinical-calibration','clinical-generalization','regression-lab','selection-module','ensemble-module','validation-module','calibration-audit','split-audit','pmx-bridges','neural-module','interpretation-course','importance-module','causal-module','causal-paths','symbolic-module','unsupervised-module','rmt-module']);
export function journeyRoute(hash){const [page,section,...rest]=hash.replace(/^#/,'').split('/');if(rest.length)return {page:'home',section:null};if(page==='learn'&&COURSE_IDS.includes(section))return {page,section};return {page:['home','game','game-interpret','game-comparison','game-development','learn','practice','tools','explore','resources'].includes(page)&&!section?page:'home',section:null};}
export function courseLink(id,lang){if(!COURSE_IDS.includes(id))throw new RangeError('Unknown course');return '<a href="#learn/'+id+'">'+(lang==='fr'?'Voir le cours correspondant':'Open related lesson')+'</a>';}
export function appendCourse(parent,id,lang){const p=document.createElement('p');p.className='course-link';p.innerHTML=courseLink(id,lang);parent.append(p);}
export function addGameCourseLinks(parent,lang){for(const id of ['selection-module','ensemble-module','calibration-audit','split-audit','pmx-bridges','neural-module']){const el=parent.querySelector('#'+id);if(el)appendCourse(el,id,lang);}}
export function interpretationData({scale=2,shift=0,threshold=.3}={}){const r=experiment({scale,shift});const m=metrics(r.y,r.p,threshold),base=metrics(r.y,r.y.map(()=>r.baseline),threshold),raw=experiment({scale:1,shift}),ref=metrics(raw.y,raw.p,threshold),n=r.y.length,odds=threshold/(1-threshold);return {n,m,base,ref,bins:bins(r.y,r.p,5),benefit:{model:(m.tp-m.fp*odds)/n,all:m.observed-(1-m.observed)*odds,none:0}};}
export const journeyQuestions=[{id:'clinical-calibration',q:['Que démontre une AUROC identique après multiplication des logits ?','What does identical AUROC after scaling logits establish?'],a:[['Même classement, calibration potentiellement différente','Same ranking, potentially different calibration'],['Même exactitude des probabilités','Same probability accuracy']],correct:0,why:['Comparer Brier et les fréquences par classe. Une transformation croissante ne change pas les rangs.','Compare Brier and bin frequencies. A monotonic transformation preserves ranks.'],hint:['Comparez les deux AUROC puis les deux Brier.','Compare both AUROCs, then both Brier scores.']},{id:'clinical-generalization',q:['Le risque observé change dans le centre simulé. Quelle action est justifiée ?','Observed risk changes in the simulated center. Which action is justified?'],a:[['Vérifier calibration et représentativité avant utilisation','Check calibration and representativeness before use'],['Déployer car l’AUROC suffit','Deploy because AUROC suffices']],correct:0,why:['Une cohorte simulée ne valide pas un centre réel. Estimer l’incertitude et prévoir une validation indépendante après toute correction.','A simulated cohort does not validate a real center. Assess uncertainty and independently validate any correction.'],hint:['Comparez risque moyen et fréquence observée.','Compare mean risk and observed frequency.']},{id:'interpretation-course',q:['Le bénéfice net est supérieur aux stratégies de référence à un seuil fictif. Que conclure ?','Net benefit exceeds reference strategies at a fictional threshold. What follows?'],a:[['Une utilité clinique est démontrée','Clinical utility is established'],['Un résultat décisionnel simulé, à confirmer avec des coûts et seuils justifiés','A simulated decision result, to confirm with justified costs and thresholds']],correct:1,why:['Le bénéfice net pondère les faux positifs selon le seuil. Il ne prouve ni bénéfice réel, ni causalité, ni équité.','Net benefit weights false positives by the threshold. It does not establish real benefit, causality or fairness.'],hint:['Le seuil représente un compromis de coût, non une recommandation.','Threshold encodes a cost trade-off, not a recommendation.']}];
export function mountInterpretationLesson(parent,lang){const s=document.createElement('section');s.id='interpretation-course';s.className='card';s.innerHTML=lang==='fr'?'<h2>Interpréter les résultats : utilité décisionnelle</h2><p>Le bénéfice net à un seuil pₜ vaut TP/n − FP/n × pₜ/(1−pₜ). Comparez le modèle aux stratégies intervenir pour tous et pour personne. Le seuil encode un compromis fictif entre faux positifs et vrais positifs. Une simulation ne démontre pas de bénéfice clinique.</p><a href="#game-interpret">Mission d’interprétation</a>':'<h2>Interpret results: decision utility</h2><p>Net benefit at threshold pₜ is TP/n − FP/n × pₜ/(1−pₜ). Compare with act-all and act-none. The threshold encodes a fictional trade-off between false and true positives. Simulation does not establish clinical benefit.</p><a href="#game-interpret">Interpretation mission</a>';parent.append(s);}

const auditDot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const auditCache=new Map();
export function auditCohorts(scale=2,shift=1){
 if(![1,2,3].includes(scale)||![-1,0,1].includes(shift))throw new RangeError('Invalid audit scenario');
 const key=scale+':'+shift;if(auditCache.has(key))return auditCache.get(key);
 const {train,cal}=split(generate(SEED));
 const w=fit(train.map(r=>features(r)),train.map(r=>r.y));
 const score=r=>scale*auditDot(w,features(r));
 // All three patient sets are disjoint. The external test is generated only when locked.
 const local=generate(SEED+11,600,shift,2400);
 const cohort=rows=>({ids:rows.map(r=>r.id),y:rows.map(r=>r.y),z:rows.map(score)});
 const out={trainN:train.length,internal:cohort(cal),local:cohort(local),baseline:train.reduce((s,r)=>s+r.y,0)/train.length,score};
 auditCache.set(key,out);return out;
}
export function auditUpdate(local,method){
 if(method==='none')return [0,1];
 if(method==='full')return fit(local.z.map(z=>[1,z]),local.y,1600);
 if(method!=='intercept')throw new RangeError('Invalid update');
 // Offset logistic intercept: bisection solves sum(y-p)=0 with fixed slope.
 let lo=-30,hi=30;const target=local.y.reduce((s,v)=>s+v,0);
 for(let i=0;i<70;i++){const mid=(lo+hi)/2,expected=local.z.reduce((s,z)=>s+sigmoid(mid+z),0);if(expected>target)hi=mid;else lo=mid;}
 return [(lo+hi)/2,1];
}
export function auditCalibration(y,z){
 // Diagnostic regressions only, never used to update predictions.
 const events=y.reduce((a,b)=>a+b,0);if(events===0||events===y.length)return {intercept:null,slope:null};
 const intercept=auditUpdate({y,z},'intercept')[0];
 let a=intercept,b=1;
 for(let k=0;k<60;k++){
  let g0=0,g1=0,h00=0,h01=0,h11=0;
  for(let i=0;i<y.length;i++){const p=sigmoid(a+b*z[i]),v=p*(1-p),e=y[i]-p;g0+=e;g1+=e*z[i];h00+=v;h01+=v*z[i];h11+=v*z[i]*z[i];}
  const det=h00*h11-h01*h01;if(!(det>1e-10))return {intercept,slope:null};
  const da=(h11*g0-h01*g1)/det,db=(h00*g1-h01*g0)/det;
  if(!Number.isFinite(da)||!Number.isFinite(db))return {intercept,slope:null};
  if(Math.max(Math.abs(da),Math.abs(db))<1e-9)return {intercept,slope:b};
  // Backtracking on the unpenalized Bernoulli log likelihood.
  const ll=(a,b)=>z.reduce((v,x,i)=>{const u=a+b*x;return v+y[i]*u-(Math.max(u,0)+Math.log1p(Math.exp(-Math.abs(u))))},0);
  let step=1,old=ll(a,b);while(step>1e-8&&ll(a+step*da,b+step*db)<old-1e-10)step/=2;
  if(step<=1e-8)return {intercept,slope:null};a+=step*da;b+=step*db;
  if(Math.max(Math.abs(a),Math.abs(b))>100)return {intercept,slope:null};
 }
 return {intercept,slope:null};
}
function auditSummary(c,coef,threshold){
 const z=c.z.map(z=>coef[0]+coef[1]*z),p=z.map(sigmoid),m=metrics(c.y,p,threshold),cal=auditCalibration(c.y,z);
 return {m:{...m,calIntercept:cal.intercept,calSlope:cal.slope},p,bins:bins(c.y,p,5)};
}
function auditNet(y,p,t){
 const m=metrics(y,p,t),n=y.length,odds=t/(1-t);
 return {threshold:t,model:(m.tp-m.fp*odds)/n,all:m.observed-(1-m.observed)*odds,none:0};
}
export function auditPreview({scale=2,shift=1,method='none',threshold=.3}={}){
 const c=auditCohorts(scale,shift),coef=auditUpdate(c.local,method);
 return {trainN:c.trainN,internal:auditSummary(c.internal,[0,1],threshold),local:auditSummary(c.local,[0,1],threshold),adapted:auditSummary(c.local,coef,threshold),coef};
}
export function pairedBrierCI(y,p,raw,B=300,seed=431){
 const d=y.map((v,i)=>(p[i]-v)**2-(raw[i]-v)**2),n=d.length,r=rng(seed);
 const values=Array.from({length:B},()=>{let sum=0;for(let i=0;i<n;i++)sum+=d[Math.floor(r()*n)];return sum/n;}).sort((a,b)=>a-b);
 return {delta:d.reduce((s,v)=>s+v,0)/n,lo:values[Math.floor(.025*(B-1))],hi:values[Math.ceil(.975*(B-1))],B};
}
export function auditFinal({scale=2,shift=1,method='none',threshold=.3}={}){
 if(![.1,.3,.5,.7].includes(threshold))throw new RangeError('Invalid threshold');
 const c=auditCohorts(scale,shift),coef=auditUpdate(c.local,method);
 const rows=generate(SEED+12,600,shift,3000),test={ids:rows.map(r=>r.id),y:rows.map(r=>r.y),z:rows.map(c.score)};
 const raw=auditSummary(test,[0,1],threshold),updated=auditSummary(test,coef,threshold),baseline={...metrics(test.y,test.y.map(()=>c.baseline),threshold),calIntercept:auditUpdate({y:test.y,z:test.y.map(()=>logit(c.baseline))},'intercept')[0],calSlope:null};
 return {ids:test.ids,localIds:c.local.ids,y:test.y,raw,updated,baseline,coef,ci:pairedBrierCI(test.y,updated.p,raw.p),decision:auditNet(test.y,updated.p,threshold),sensitivity:[.1,.3,.5,.7].map(t=>auditNet(test.y,updated.p,t))};
}
const initialAudit=()=>({step:0,scale:2,shift:1,method:'none',threshold:.3,locked:null,hint:false});
let auditState=initialAudit(),auditResult=null;
export function mountInterpretationGame(parent,lang){
 const fr=lang==='fr',t=(a,b)=>fr?a:b,f=v=>v==null?'—':new Intl.NumberFormat(lang,{maximumFractionDigits:3,minimumFractionDigits:3}).format(v);
 const s=document.createElement('section');s.id='interpret-game';s.className='card';parent.append(s);
 const methods={none:t('Conserver le modèle','Keep model'),intercept:t('Ajuster seulement l’intercept','Update intercept only'),full:t('Ajuster intercept et pente','Update intercept and slope')};
 const el=(tag,txt)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;return a;};
 function draw(){
  const st=auditState,step=st.step,r=auditPreview(st);s.replaceChildren();
  const labels=[t('Examiner le modèle initial','Examine the original model'),t('Diagnostiquer le changement de centre','Diagnose center shift'),t('Décider de la recalibration','Decide on recalibration'),t('Interpréter le test indépendant','Interpret the independent test')];const map=el('ol');map.className='aih-step-map';map.setAttribute('aria-label',t('Étapes','Steps'));for(const [i,label] of labels.entries()){const item=el('li');if(i===step)item.setAttribute('aria-current','step');const number=el('span',i<step?'✓':String(i+1));number.className='aih-step-number';const text=el('span',label);text.className='aih-step-label';item.append(number,text);map.append(item);}s.append(map);const h=el('h2',(step+1)+' · '+labels[step]);h.tabIndex=-1;s.append(h);
  s.append(el('p',t('Mission : auditer un modèle de risque à 30 jours avant une éventuelle étude dans un autre centre. Tous les patients et seuils sont fictifs.','Mission: audit a 30-day risk model before a possible study in another center. All patients and thresholds are fictional.')));
  const progress=el('progress');progress.max=4;progress.value=step+1;progress.setAttribute('aria-label',t('Progression','Progress'));const progressText=el('p',t('Étape','Step')+' '+(step+1)+'/4'+(step===3?' · '+t('Protocole figé','Protocol locked'):''));progressText.className='aih-progress-text';s.append(progress,progressText);
  const refs=el('p');refs.innerHTML='<a href="https://doi.org/10.1186/s12916-019-1466-7">Van Calster et al. (2019)</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/17099194/">Vickers &amp; Elkin (2006)</a> · <a href="https://doi.org/10.1136/bmj-2023-078378">TRIPOD+AI (2024)</a>. '+t('Adaptation simulée, aucune reproduction de données publiées.','Synthetic adaptation, not a replication of published data.');s.append(refs);
  const design=el('p',t('1 200 patients pour ajuster le modèle → 600 pour l’audit interne → 600 du centre cible pour l’audit et l’ajustement éventuel → 600 autres pour le test final.','1,200 patients for fitting → 600 for internal audit → 600 from the target center for audit and possible updating → 600 separate patients for final testing.'));s.append(design);
  function select(key,label,values){
   const wrap=el('div');wrap.className='controls';const lab=el('label',label),input=el('select');input.id='ij-'+key;lab.htmlFor=input.id;
   for(const [v,name] of values){const o=el('option',name);o.value=v;input.append(o);}input.value=st[key];input.onchange=()=>{st[key]=key==='method'?input.value:+input.value;st.hint=false;draw();s.querySelector('#ij-'+key).focus();};wrap.append(lab,input);s.append(wrap);
  }
  function table(caption,headers,rows){
   const wrap=el('div');wrap.className='scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',caption);
   const tb=el('table');tb.append(el('caption',caption));const head=el('thead'),hr=el('tr');headers.forEach(v=>{const th=el('th',v);th.scope='col';hr.append(th)});head.append(hr);tb.append(head);const body=el('tbody');
   for(const row of rows){const tr=el('tr');row.forEach((v,i)=>{const cell=el(i===0?'th':'td',String(v));if(i===0)cell.scope='row';tr.append(cell)});body.append(tr);}tb.append(body);wrap.append(tb);s.append(wrap);
  }
  function metricsTable(labels,ms){table(t('Performances et calibration','Performance and calibration'),[t('Métrique','Metric'),...labels],[['AUROC',...ms.map(m=>f(m.auc))],['Brier',...ms.map(m=>f(m.brier))],[t('Risque moyen','Mean risk'),...ms.map(m=>f(m.mean))],[t('Fréquence observée','Observed frequency'),...ms.map(m=>f(m.observed))],[t('Intercept de calibration (cible 0)','Calibration intercept (target 0)'),...ms.map(m=>f(m.calIntercept))],[t('Pente de calibration (cible 1)','Calibration slope (target 1)'),...ms.map(m=>f(m.calSlope))]]);}
  function calibration(data){
   table(t('Calibration descriptive par classe de risque','Descriptive calibration by risk bin'),['n',t('Prédit','Predicted'),t('Observé','Observed')],data.bins.map(b=>[b.n,f(b.p),f(b.y)]));
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 310 280');svg.setAttribute('class','chart');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('Calibration : points observés versus prédits','Calibration: observed versus predicted points'));
   const add=(tag,attrs,txt)=>{const x=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);if(txt)x.textContent=txt;svg.append(x)};
   for(const v of [0,.25,.5,.75,1]){const x=42+v*220,y=238-v*220;add('line',{x1:x,x2:x,y1:18,y2:238,stroke:'currentColor',opacity:.14});add('line',{x1:42,x2:262,y1:y,y2:y,stroke:'currentColor',opacity:.14});add('text',{x,y:252,'text-anchor':'middle',fill:'currentColor','font-size':10},String(v));add('text',{x:36,y:y+3,'text-anchor':'end',fill:'currentColor','font-size':10},String(v));}
   add('line',{x1:42,y1:238,x2:262,y2:18,stroke:'currentColor','stroke-dasharray':'4 4'});for(const b of data.bins)add('circle',{cx:42+220*b.p,cy:238-220*b.y,r:4+Math.sqrt(b.n)/6,fill:'#b85c38',stroke:'currentColor'});
   add('text',{x:152,y:273,fill:'currentColor','text-anchor':'middle','font-size':12},t('Probabilité prédite','Predicted probability'));add('text',{x:12,y:128,transform:'rotate(-90 12 128)',fill:'currentColor','text-anchor':'middle','font-size':12},t('Fréquence observée','Observed frequency'));s.append(svg);
  }
  if(step===0){
   s.append(el('p',t('Modifiez la dispersion des logits. Comparez au modèle d’origine sur les mêmes patients : le classement ne change pas nécessairement lorsque les probabilités deviennent trop extrêmes.','Modify logit spread. Compare with the original on the same patients: rankings need not change when probabilities become too extreme.')));
   select('scale',t('Facteur des logits','Logit factor'),[1,2,3].map(v=>[v,String(v)]));
   const ref=auditPreview({...st,scale:1}).internal;metricsTable([t('Modèle audité','Audited model'),t('Logits × 1','Logits × 1')],[r.internal.m,ref.m]);calibration(r.internal);
  }else if(step===1){
   select('shift',t('Décalage de risque du centre cible (logit)','Target-center risk shift (logit)'),[[-1,'−1'],[0,'0'],[1,'+1']]);
   metricsTable([t('Interne','Internal'),t('Centre cible — audit','Target center — audit')],[r.internal.m,r.local.m]);calibration(r.local);
   s.append(el('p',t('L’écart observé − prédit est ','Observed minus predicted is ')+f(r.local.m.observed-r.local.m.mean)+'. '+t('Une bonne AUROC ne garantit pas la calibration dans une nouvelle population.','Good AUROC does not guarantee calibration in a new population.')));
  }else if(step===2){
   select('method',t('Stratégie de mise à jour','Updating strategy'),Object.entries(methods));select('threshold',t('Seuil fictif préspécifié','Prespecified fictional threshold'),[.1,.3,.5,.7].map(v=>[v,f(v)]));
   metricsTable([t('Avant','Before'),t('Après — mêmes données d’ajustement','After — same updating data')],[r.local.m,r.adapted.m]);calibration(r.adapted);
   s.append(el('p',t('Intercept et pente appliqués : ','Applied intercept and slope: ')+r.coef.map(f).join(' / ')+'. '+t('Une amélioration ici est apparente : le test final est encore masqué. Plusieurs stratégies peuvent être justifiées. L’ajustement conjoint utilise une faible pénalisation L2 de la pente.','Any improvement here is apparent: final test remains hidden. More than one strategy can be justified. Joint updating uses weak L2 slope regularization.')));
  }else{
   const d=auditResult;metricsTable([t('Initial','Original'),t('Retenu','Selected'),t('Constant','Constant')],[d.raw.m,d.updated.m,d.baseline]);calibration(d.updated);
   s.append(el('p',t('Différence de Brier (retenu − initial), IC bootstrap apparié 95 % conditionnel : ','Brier difference (selected − original), conditional paired 95% bootstrap CI: ')+f(d.ci.delta)+' ['+f(d.ci.lo)+' ; '+f(d.ci.hi)+']. '+t('300 rééchantillonnages des patients de test, modèle figé ; intervalle illustratif.','300 resamples of test patients, frozen model; illustrative interval.')));
   table(t('Analyse de sensibilité descriptive — ne pas optimiser le seuil sur le test','Descriptive sensitivity analysis — do not optimize threshold on test'),[t('Seuil','Threshold'),t('Modèle','Model'),t('Tous','All'),t('Aucun','None')],d.sensitivity.map(v=>[f(v.threshold),f(v.model),f(v.all),f(v.none)]));
   const h3=el('h3',t('Rapport final','Final report'));s.append(h3);
   s.append(el('p',t('Protocole figé : ','Frozen protocol: ')+t('logits × ','logits × ')+st.locked.scale+', '+t('décalage ','shift ')+st.locked.shift+', '+methods[st.locked.method]+', '+t('seuil ','threshold ')+f(st.locked.threshold)+'.'));
   const better=d.ci.hi<0?t('Brier inférieur sur ce test (intervalle entièrement négatif).','Lower Brier on this test (entirely negative interval).'):d.ci.lo>0?t('Brier supérieur sur ce test (intervalle entièrement positif).','Higher Brier on this test (entirely positive interval).'):t('L’intervalle inclut zéro : avantage incertain ou nul.','The interval includes zero: benefit is uncertain or absent.');
   s.append(el('p',better+' '+(d.decision.model>Math.max(d.decision.all,d.decision.none)?t('Au seuil fixé, le bénéfice net simulé dépasse les deux stratégies de référence.','At the fixed threshold, simulated net benefit exceeds both reference strategies.'):t('Au seuil fixé, le modèle ne dépasse pas les deux références.','At the fixed threshold, the model does not outperform both reference strategies.'))));
   s.append(el('p',t('Conclusion : pas de déploiement clinique sur cette seule simulation. Vérifier les données réelles, les sous-groupes, les coûts et la validation prospective ; l’IC ne propage pas l’incertitude de développement.','Conclusion: no clinical deployment based on this simulation alone. Check real data, subgroups, costs and prospective validation; the CI does not propagate development uncertainty.')));
  }
  const link=el('p');link.innerHTML=courseLink(['clinical-calibration','clinical-generalization','calibration-audit','interpretation-course'][step],lang)+' · <a href="#game">'+t('Tous les parcours','All journeys')+'</a>';s.append(link);
  const actions=el('div');actions.className='actions aih-journey-actions';const button=(id,label,fn)=>{const b=el('button',label);b.id='ij-'+id;if(id==='next')b.className='aih-primary-action';if(id==='reset')b.className='aih-reset-action';b.onclick=fn;actions.append(b);return b;};
  if(step<3){const hint=button('hint',t('Indice','Hint'),()=>{st.hint=!st.hint;draw();s.querySelector('#ij-hint').focus()});hint.setAttribute('aria-expanded',String(st.hint));if(st.hint)s.append(el('p',[t('Comparez AUROC et Brier, puis la courbe.','Compare AUROC and Brier, then the curve.'),t('Comparez risque moyen et fréquence observée.','Compare mean risk and observed frequency.'),t('Une correction locale doit être validée sur d’autres patients.','A local update needs testing on different patients.')][step]));}
  if(step>0&&step<3)button('prev',t('Précédent','Previous'),()=>{st.step--;draw();s.querySelector('h2').focus()});
  if(step===2){const warning=el('p',t('Après cette étape, la stratégie et le seuil restent figés. Recommencer réutilise le même test simulé.','After this step, strategy and threshold stay locked. Restarting reuses the same simulated test.'));warning.className='aih-gate';s.append(warning);}
  if(step<3)button('next',step===2?t('Figer et dévoiler le test','Lock and reveal test'):t('Suivant','Next'),()=>{if(step===2){st.locked={scale:st.scale,shift:st.shift,method:st.method,threshold:st.threshold};auditResult=auditFinal(st.locked);}st.step++;st.hint=false;draw();s.querySelector('h2').focus()});
  button('reset',t('Recommencer','Restart'),()=>{auditState=initialAudit();auditResult=null;draw();s.querySelector('#ij-scale').focus()});s.append(actions);
 }
 draw();
}
