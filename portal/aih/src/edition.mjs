// Available scope only; deferred topics are not links.
export const EDITION='0.1';
export const EDITION_TOPICS=Object.freeze([
 ['clinical-target','Prédiction clinique','Clinical prediction'],
 ['regression-lab','Optimisation et régularisation','Optimization and regularization'],
 ['ensemble-module','Classification et ensembles','Classification and ensembles'],
 ['calibration-audit','Calibration et incertitude','Calibration and uncertainty'],
 ['neural-module','Réseaux neuronaux','Neural networks'],
 ['importance-module','Interprétabilité','Interpretability'],
 ['causal-module','Inférence causale','Causal inference'],
 ['symbolic-module','Régression symbolique','Symbolic regression'],
 ['unsupervised-module','PCA, clustering et RMT','PCA, clustering and RMT'],
 ['pmx-bridges','SVM et introduction à l’attention','SVM and introduction to attention']
]);
export function editionMarkup(lang){
 const fr=lang==='fr',t=(a,b)=>fr?a:b;
 return '<section class="card" id="edition-scope"><h2>'+t('Prototype en refonte · v','Prototype under redesign · v')+EDITION+'</h2><p>'+t('Cours et simulations disponibles :','Available lessons and simulations:')+'</p><ul>'+EDITION_TOPICS.map(([id,a,b])=>'<li><a href="#learn/'+id+'">'+t(a,b)+'</a></li>').join('')+'</ul><p><a href="#game-interpret">'+t('Parcours indépendant : interpréter les résultats','Independent path: interpret results')+'</a></p><p><a href="#game-development">'+t('Développer un modèle clinique','Develop a clinical model')+'</a> · <a href="#game-comparison">'+t('Comparer des modèles','Compare models')+'</a></p><p>'+t('À développer : Transformers et évaluation des LLM, PINN, Neural ODE structurées en pharmacométrie, puis imagerie.','Deferred: Transformers and LLM evaluation, PINNs, structured Neural ODEs in pharmacometrics, then imaging.')+'</p><p>'+t('Données simulées et étude publique Wisconsin explicitement identifiée. Aucun usage clinique. Les exercices reprennent leur état pendant la session ; les préférences de langue et de thème sont mémorisées si le navigateur le permet.','Simulated data and explicitly identified Wisconsin public study. No clinical use. Exercises retain state during the session; language and theme preferences are remembered if the browser permits.')+'</p><p><a href="./NOTICE.txt">'+t('Mentions et licences','Notices and licenses')+'</a></p></section>';
}

export function homeMarkup(lang){
 const fr=lang==='fr',t=(a,b)=>fr?a:b;
 const spaces=[['game','Game','Game','Construire une stratégie de validation, puis confronter ses choix aux données.','Build a validation strategy and test your choices against data.'],['learn','Cours','Learn','Comprendre le modèle, les métriques et les limites.','Understand the model, metrics and limitations.'],['practice','Exercices','Practice','Résoudre des problèmes indépendants, avec correction.','Solve independent problems with worked feedback.'],['tools','Outils','Tools','Évaluer un modèle simulé, avec comparateur et tableau de résultats.','Evaluate a simulated model against a baseline and inspect results.'],['explore','Illustrations','Explore','Manipuler les hypothèses et observer les courbes.','Change assumptions and inspect curves.']];
 return '<div class="eyebrow">'+t('IA EN SANTÉ','AI IN HEALTH')+'</div><h1>'+t('Comprendre l’IA en santé, une décision à la fois.','Understand AI in health, one decision at a time.')+'</h1><p class="lead">'+t('De la prédiction clinique à la découverte scientifique. Explorez les données, les modèles et les erreurs qui changent leur interprétation.','From clinical prediction to scientific discovery. Explore data, models and the errors that change their interpretation.')+'</p><div class="home-actions"><a href="#game">'+t('Commencer le Game','Start the Game')+'</a><a href="#learn">'+t('Explorer les cours','Explore lessons')+'</a></div><aside class="notice">'+t('Simulation pédagogique uniquement : patients fictifs, aucune recommandation clinique, aucun seuil réel.','Educational simulation only: fictional patients, no clinical recommendations, no real decision threshold.')+'</aside><h2>'+t('Cinq espaces pour apprendre','Five ways to learn')+'</h2><div class="grid home-grid">'+spaces.map(([id,a,b,c,d],i)=>'<a class="card card-link" href="#'+id+'"><div class="eyebrow">0'+(i+1)+'</div><h3>'+t(a,b)+'</h3><p>'+t(c,d)+'</p><strong>'+t('Explorer','Explore')+' →</strong></a>').join('')+'</div>'+editionMarkup(lang);
}


// A controlled experiment compares actual values produced by an existing workshop.
// Snapshots contain only synthetic settings/outputs. They are never persisted to disk.
const trialSessions=new Map();
export function guidedComparison(before,after,mode='change'){
 if(!before||!after||before.context!==after.context)return {status:'context'};
 if(!Number.isFinite(before.x)||!Number.isFinite(after.x)||!Number.isFinite(before.y)||!Number.isFinite(after.y))return {status:'undefined'};
 const dx=after.x-before.x;
 if(!dx)return {status:'unchanged'};
 if((mode==='step'&&dx!==1)||(mode==='increase'&&dx<=0))return {status:'direction'};
 const dy=after.y-before.y,tol=1e-10*Math.max(1,Math.abs(before.y),Math.abs(after.y));
 return {status:'ready',dy,direction:Math.abs(dy)<=tol?'same':dy>0?'up':'down'};
}
// Distinguish a recorded result from the live workshop state.
export function sameTrialSnapshot(a,b){
 return !!a&&!!b&&a.context===b.context&&a.x===b.x&&a.y===b.y&&a.z===b.z;
}
export function attachGuidedTrial(host,lang){
 const spec=host.__aihTrial;if(!spec)return;
 const fr=lang==='fr',t=(a,b)=>fr?a:b,L=x=>x[fr?0:1],f=v=>Number.isFinite(v)?new Intl.NumberFormat(lang,{maximumSignificantDigits:6}).format(v):'—';
 let st=trialSessions.get(spec.id);if(!st){st={prediction:'',baseline:null,result:null};trialSessions.set(spec.id,st);}
 let panel=host.querySelector(':scope > .aih-guided-trial');
 const comparison=guidedComparison(st.baseline,spec.current,spec.mode),complete=!!st.result&&sameTrialSnapshot(st.result.after,spec.current),ready=!!st.baseline&&comparison.status==='ready'&&!complete;
 const valid=spec.available!==false&&Number.isFinite(spec.current.x)&&Number.isFinite(spec.current.y);
 const key=JSON.stringify([lang,spec.current,spec.mode,spec.available,st]);
 const control=host.querySelector(spec.control)||document.querySelector(spec.control);
 // Return action sits beside the actual control, even if it is outside this panel's host.
 function syncReturn(){
  const id='trial-return-'+spec.id;let jump=document.getElementById(id);
  if(!st.baseline||!control){if(jump)jump.remove();return;}
  if(!jump){jump=document.createElement('button');jump.id=id;jump.type='button';jump.className='aih-trial-return';}
  if(jump.previousElementSibling!==control)control.after(jump);
  const label=ready?t('Comparer mon résultat','Compare my result'):complete?t('Relire le résultat','Review result'):t('Revenir à l’expérience','Return to experiment');
  if(jump.textContent!==label)jump.textContent=label;
  jump.onclick=()=>{const target=panel.querySelector(ready?'[data-trial="observe"]':complete?'[data-trial="result-title"]':'h3');if(target)target.focus();};
 }
 if(panel&&panel.__renderKey===key){syncReturn();return;}
 if(!panel){panel=document.createElement('section');panel.className='aih-guided-trial';panel.id='trial-'+spec.id;panel.setAttribute('aria-label',t('Expérience guidée','Guided experiment'));const heading=host.querySelector(':scope > h2, :scope > h3');if(heading)heading.after(panel);else host.prepend(panel);}
 panel.__renderKey=key;panel.dataset.stage=complete?'result':st.baseline?'manipulate':st.prediction?'predict':'initial';
 const q=id=>panel.querySelector('[data-trial="'+id+'"]'),labels={up:t('Augmente','Increases'),down:t('Diminue','Decreases'),same:t('Reste identique','Stays the same')};
 const status={context:t('Un autre réglage a changé. Rétablissez le contexte initial ou démarrez une nouvelle expérience.','Another setting changed. Restore the initial context or start a new experiment.'),unchanged:t('Modifiez uniquement le paramètre indiqué.','Change only the specified parameter.'),direction:t('Respectez le sens ou le nombre de pas demandé.','Follow the required direction or number of steps.'),undefined:t('Valeur non définie ; choisissez un état calculable.','Undefined value; choose a computable state.'),ready:t('Comparaison contrôlée disponible.','Controlled comparison available.')};
 const phase=complete?t('3 / 3 · Interpréter','3 / 3 · Interpret'):st.baseline?t('2 / 3 · Manipuler','2 / 3 · Manipulate'):t('1 / 3 · Anticiper','1 / 3 · Predict');
 const pair=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
 panel.innerHTML='<p class="eyebrow">'+phase+'</p><h3 tabindex="-1">'+L(spec.question)+'</h3><p class="aih-trial-instruction">'+L(spec.action)+'</p><dl class="aih-trial-values">'+pair(L(spec.parameter),f(spec.current.x))+pair(L(spec.measure),f(spec.current.y))+(st.baseline?pair(t('Référence','Baseline'),f(st.baseline.y)):'')+'</dl><label '+(st.baseline?'hidden':'')+'>'+t('Votre anticipation','Your prediction')+' <select data-trial="prediction" aria-label="'+t('Votre prédiction','Your prediction')+'" '+(st.baseline?'disabled':'')+'><option value="">'+t('Choisir avant de modifier','Choose before changing')+'</option>'+Object.entries(labels).map(([v,label])=>'<option value="'+v+'">'+label+'</option>').join('')+'</select></label>'+(st.baseline?'<p class="aih-trial-locked">'+t('Anticipation enregistrée : ','Recorded prediction: ')+labels[st.prediction]+'</p>':'')+'<div class="actions"><button type="button" data-trial="record" '+(!labels[st.prediction]||st.baseline||!valid?'disabled':'')+'>'+t('Enregistrer la référence','Record baseline')+'</button><button type="button" data-trial="observe" '+(!ready?'disabled':'')+'>'+t('Comparer au résultat','Compare result')+'</button><button type="button" data-trial="reset">'+t('Nouvelle expérience','New experiment')+'</button></div><p data-trial="status" role="status">'+(complete?t('Comparaison terminée. Modifiez le paramètre à nouveau ou recommencez.','Comparison complete. Change the parameter again or restart.'):st.baseline?status[comparison.status]:!valid?t('Préparez un état initial permettant la manipulation demandée.','Prepare an initial state that allows the requested manipulation.'):t('Enregistrez avant de manipuler.','Record before manipulating.'))+'</p>'+(st.result?'<div class="aih-trial-result"><h4 tabindex="-1" data-trial="result-title">'+(complete?t('Résultat de votre expérience','Your experiment result'):t('Dernière comparaison (état antérieur)','Last comparison (previous state)'))+'</h4><p>'+L(spec.parameter)+' : '+f(st.result.before.x)+' → '+f(st.result.after.x)+'. '+(st.result.direction===st.prediction?t('Votre anticipation concorde.','Your prediction agrees.'):t('Votre anticipation ne concorde pas : examinez le mécanisme.','Your prediction differs: inspect the mechanism.'))+'</p>'+'<div class="aih-measure-grid">'+pairedMeasureMarkup(L(spec.measure),st.result.before.y,st.result.after.y,lang,['boost-step','neural-probe','calibration-scale','validation-threshold'].includes(spec.id))+(spec.secondary?pairedMeasureMarkup(L(spec.secondary),st.result.before.z,st.result.after.z,lang,['tree-depth','boost-step','calibration-scale','validation-threshold'].includes(spec.id)):'')+'</div><p class="aih-trial-explanation">'+L(spec.explanation)+'</p></div>':'');
 const choose=q('prediction');choose.value=st.prediction;
 function redraw(focus){panel.__renderKey='';attachGuidedTrial(host,lang);if(focus){const target=q(focus);if(target&&!target.disabled)target.focus();}}
 choose.onchange=()=>{if(st.baseline)return;st.prediction=labels[choose.value]?choose.value:'';redraw('prediction')};
 q('record').onclick=()=>{if(!labels[st.prediction]||st.baseline||!valid)return;st.baseline={...spec.current};st.result=null;redraw('reset');if(control&&!control.disabled)control.focus();};
 q('observe').onclick=()=>{const r=guidedComparison(st.baseline,spec.current,spec.mode);if(r.status!=='ready'||sameTrialSnapshot(st.result?.after,spec.current))return;st.result={...r,before:{...st.baseline},after:{...spec.current}};redraw('result-title')};
 q('reset').onclick=()=>{st.prediction='';st.baseline=null;st.result=null;redraw('prediction')};
 syncReturn();
}

/** Zero-inclusive linear scale for two observed values, no rescaling between before/after. */
export function pairedMeasureGeometry(a,b,unitInterval=false){
 if(!Number.isFinite(a)||!Number.isFinite(b))return null;
 const lo=Math.min(0,a,b),hi=Math.max(unitInterval?1:0,a,b);
 const max=hi===lo?lo+1:hi,span=max-lo;
 if(!Number.isFinite(span))return null;
 const pos=x=>100*((x-lo)/span);
 return {lo,hi:max,zero:pos(0),before:pos(a),after:pos(b)};
}
export function pairedMeasureMarkup(label,a,b,lang,unitInterval=false){
 const fr=lang==='fr',t=(a,b)=>fr?a:b,f=v=>Number.isFinite(v)?new Intl.NumberFormat(lang,{maximumSignificantDigits:6}).format(v):'—';
 const g=pairedMeasureGeometry(a,b,unitInterval);
 const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 if(!g)return '<p class="aih-measure-unavailable">'+esc(label)+' : '+f(a)+' → '+f(b)+' · '+t('Comparaison graphique non définie','Graphical comparison undefined')+'</p>';
 const bar=(name,v,p,cls)=>'<div class="aih-measure-row"><span>'+name+'</span><div class="aih-measure-track" aria-hidden="true"><i class="aih-zero" style="left:'+g.zero+'%"></i><i class="aih-measure-bar '+cls+'" style="left:'+Math.min(g.zero,p)+'%;width:'+Math.abs(p-g.zero)+'%"></i><i class="aih-measure-point '+cls+'" style="left:'+p+'%"></i></div><strong>'+f(v)+'</strong></div>';
 return '<figure class="aih-measure-pair"><figcaption>'+esc(label)+'</figcaption>'+bar(t('Avant','Before'),a,g.before,'before')+bar(t('Après','After'),b,g.after,'after')+'<div class="aih-measure-axis-row" aria-hidden="true"><div class="aih-measure-axis"><span>'+f(g.lo)+'</span><span>'+f(g.hi)+'</span></div></div><p class="aih-measure-delta">Δ = '+f(b-a)+' · '+t('Même échelle, zéro inclus','Same scale, includes zero')+'</p></figure>';
}
