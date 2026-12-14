import {simulationState} from './simulation-state.mjs';
import {decision,decisionCurve,decisionCSV,decisionDefaults} from './decision.mjs';
const root=document.getElementById('decision'),$=k=>document.getElementById('dca-'+k),t=(fr,en,tag='p')=>`<${tag} data-fr="${fr}" data-en="${en}">${fr}</${tag}>`;
const fields=[['prevalence','Prévalence (%)','Prevalence (%)',5,50,5],['base','Signal clinique (séparation)','Clinical signal (separation)',0,2,.1],['extra','Signal additionnel (séparation)','Additional signal (separation)',0,2,.1],['offset','Décalage des log-odds du modèle enrichi','Added-model log-odds offset',-3,3,.1],['threshold','Seuil de probabilité (%)','Probability threshold (%)',5,60,1]];
if(root)root.innerHTML=t('M08 — De la performance à l’utilité','M08 — From performance to utility','h2')+t('Population fictive : une décision binaire d’intervention, un événement défavorable. Comparer un modèle clinique, le même modèle enrichi d’un signal indépendant, intervenir chez tous ou chez personne. Les risques théoriques sont connus ; aucun modèle n’est ajusté.','Fictional population: a binary intervention decision, an adverse outcome. Compare a clinical model, the same model with an independent additional signal, intervention for all or for none. Theoretical risks are known; no model is fitted.')+`<div class="workspace"><div class="controls">${fields.map(([k,fr,en,min,max,step])=>`<label class="range" for="dca-${k}">${t(fr,en,'span')}<output id="dca-${k}-value" for="dca-${k}"></output><input type="range" id="dca-${k}" min="${min}" max="${max}" step="${step}" value="${decisionDefaults[k]}"></label>`).join('')}<button id="dca-noextra">${t('Aucun signal ajouté','No added signal','span')}</button><button id="dca-shift">${t('Mauvaise calibration','Miscalibration','span')}</button><button id="dca-reset">${t('Réinitialiser','Reset','span')}</button></div><figure><svg id="dca-plot" role="img" viewBox="0 0 450 270"></svg><figcaption>${t('Bénéfice net attendu pour 100 personnes, selon le seuil. Courbes théoriques, sans incertitude d’échantillonnage.','Expected net benefit per 100 people, by threshold. Theoretical curves, without sampling uncertainty.','span')}</figcaption></figure></div><p>${t('Trait plein vert : clinique ; tirets orange : enrichi ; pointillés : tous ; ligne horizontale : personne.','Solid teal: clinical; dashed orange: added; dotted: all; horizontal line: none.','span')}</p><div class="metrics" id="dca-metrics"></div><p id="dca-interpretation" class="bm-evidence" role="status" aria-live="polite"></p><table><thead><tr>${t('Stratégie','Strategy','th')}${t('VP / 100','TP / 100','th')}${t('FP / 100','FP / 100','th')}${t('BN / 100','NB / 100','th')}</tr></thead><tbody id="dca-table"></tbody></table>`+t('Le seuil est un compromis bénéfice–risque, pas le seuil maximisant l’AUC ou l’indice de Youden. Bénéfice net = VP/N − FP/N × pt/(1−pt). Le bénéfice net est exprimé en équivalents de vrais positifs, pas en nombre de vies sauvées.','The threshold represents a benefit–harm trade-off, not an AUC or Youden optimum. Net benefit = TP/N − FP/N × pt/(1−pt). Net benefit is expressed in true-positive equivalents, not lives saved.')+t('Le coût ou le risque propre à la mesure supplémentaire n’est pas inclus. Le choix du seuil doit être justifié cliniquement avant l’évaluation ; une courbe de décision ne démontre pas à elle seule une amélioration réelle des résultats des patients.','The additional assay’s own cost or harm is not included. Thresholds should be clinically justified before evaluation; a decision curve alone does not demonstrate improved patient outcomes.')+`<p><a href="https://doi.org/10.1177/0272989X06295361">Vickers &amp; Elkin (2006)</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6261531/">${t('Guide d’interprétation','Interpretation guide','span')}</a> · <a href="/biomarkers/exercices/#dca-practice">${t('Exercices','Practice','span')}</a> · <a href="/biomarkers/outils/decision/#dca-tools">${t('Exporter','Export','span')}</a></p>`;
const game=document.getElementById('dca-game');if(game)game.innerHTML=t('Mission M08 — Une meilleure AUC suffit-elle ?','Mission M08 — Is higher AUC sufficient?','h3')+t('Dans le scénario fictif, le modèle enrichi conserve son AUC mais surestime le risque après un décalage de calibration. Quelle conclusion faut-il tirer ?','In this fictional scenario, the added model retains its AUC but overestimates risk after a calibration shift. What is the conclusion?')+`<button id="dca-game-wrong">${t('Il est nécessairement utile','It is necessarily useful','span')}</button> <button id="dca-game-right">${t('Comparer le bénéfice net au seuil pertinent','Compare net benefit at a relevant threshold','span')}</button><p id="dca-game-feedback" class="ex-feedback" role="status" aria-live="polite"></p>`;
const decisionPracticeQuestions=[
 {
  "fr": "À un seuil de 20 %, combien de faux positifs compensent un vrai positif ?",
  "en": "At a 20% threshold, how many false positives offset one true positive?",
  "correct": 1,
  "options": [
   [
    "Un",
    "One",
    "Un faux positif pèse 0,25 vrai positif : il ne compense donc pas à lui seul un vrai positif.",
    "One false positive has weight 0.25, so it does not offset a true positive on its own."
   ],
   [
    "Quatre",
    "Four",
    "Le poids est 0,20/0,80 = 0,25 ; quatre faux positifs compensent un vrai positif.",
    "The weight is 0.20/0.80 = 0.25; four false positives offset one true positive."
   ],
   [
    "Cinq",
    "Five",
    "Cinq provient de 1/0,20 ; le poids pertinent est le rapport seuil/(1 − seuil).",
    "Five comes from 1/0.20; the relevant weight is threshold/(1 − threshold)."
   ]
  ]
 },
 {
  "fr": "Une AUC plus élevée peut-elle coexister avec un bénéfice net plus faible ?",
  "en": "Can higher AUC coexist with lower net benefit?",
  "correct": 0,
  "options": [
   [
    "Oui, au seuil de décision retenu",
    "Yes, at the selected decision threshold",
    "Le classement peut s'améliorer alors que des risques mal calibrés entraînent trop d'interventions au seuil retenu.",
    "Ranking can improve while miscalibrated risks lead to too many interventions at the selected threshold."
   ],
   [
    "Non, une meilleure AUC garantit un gain",
    "No, higher AUC guarantees a gain",
    "L’AUC résume la discrimination sur tous les seuils ; elle ne garantit pas le bénéfice net à un seuil particulier.",
    "AUC summarizes discrimination across thresholds; it does not guarantee net benefit at a particular threshold."
   ],
   [
    "Non, les deux indicateurs sont équivalents",
    "No, both metrics are equivalent",
    "Le bénéfice net pondère les vrais et faux positifs selon le seuil, contrairement à l’AUC.",
    "Net benefit weights true and false positives by the threshold, unlike AUC."
   ]
  ]
 },
 {
  "fr": "Une bonne discrimination établit-elle l’utilité clinique ?",
  "en": "Does good discrimination establish clinical utility?",
  "correct": 2,
  "options": [
   [
    "Oui, si l’AUC dépasse 0,8",
    "Yes, if AUC exceeds 0.8",
    "Aucun seuil universel d’AUC ne prouve que les décisions améliorent les résultats cliniques.",
    "No universal AUC cutoff establishes that decisions improve clinical outcomes."
   ],
   [
    "Oui, si le seuil maximise Youden",
    "Yes, if the threshold maximizes Youden",
    "Youden pondère sensibilité et spécificité à égalité ; il ne traduit pas forcément le compromis clinique bénéfice–risque.",
    "Youden weights sensitivity and specificity equally; it need not reflect the clinical benefit–harm trade-off."
   ],
   [
    "Non, il faut évaluer la stratégie",
    "No, the strategy must be evaluated",
    "Définir l’usage, les seuils, les comparateurs et les coûts ou risques ; valider indépendamment la stratégie et son impact réel.",
    "Define intended use, thresholds, comparators and costs or harms; independently evaluate the strategy and its real impact."
   ]
  ]
 }
];
const practiceAnswers=Array(decisionPracticeQuestions.length).fill(null);
const practice=document.getElementById('dca-practice');if(practice)practice.innerHTML=t('M08 — Trois exercices','M08 — Three exercises','h3')+[
 ['À un seuil de 20 %, combien de faux positifs compensent un vrai positif ?','At a 20% threshold, how many false positives offset one true positive?','Quatre : le poids d’un faux positif est 0,20/0,80 = 0,25.','Four: a false-positive weight is 0.20/0.80 = 0.25.'],
 ['Une AUC plus élevée peut-elle coexister avec un bénéfice net plus faible ?','Can higher AUC coexist with lower net benefit?','Oui. Une mauvaise calibration peut déplacer les décisions au seuil clinique sans changer le classement des risques.','Yes. Miscalibration can shift decisions at the clinical threshold without changing risk ranking.'],
 ['Une bonne discrimination établit-elle l’utilité clinique ?','Does good discrimination establish clinical utility?','Non. Il faut définir une décision, un contexte d’usage, des seuils pertinents et une évaluation indépendante de la stratégie.','No. Define a decision, intended use, relevant thresholds and independently evaluate the strategy.']
].map(([fr,en,a,b],i)=>{const q=decisionPracticeQuestions[i];return `<article class="bm-evidence" data-dca-question="${i}"><h4 id="dca-q-${i}">${t(q.fr,q.en,'span')}</h4><div role="group" aria-labelledby="dca-q-${i}">${q.options.map(([fr,en],j)=>`<button type="button" data-dca-answer="${i}:${j}" aria-pressed="false" style="white-space:normal;min-height:44px;margin:4px 4px 4px 0">${t(fr,en,'span')}</button>`).join('')}</div><p data-dca-feedback="${i}" class="ex-feedback" role="status" aria-live="polite" hidden></p><details>${t('Réponse détaillée','Worked answer','summary')}${t(a,b)}</details></article>`}).join('')+`<button type="button" id="dca-practice-reset">${t('Réinitialiser les trois exercices','Reset all three exercises','span')}</button>`;
const tools=document.getElementById('dca-tools');if(tools)tools.innerHTML=t('M08 — Exporter les courbes de décision','M08 — Export decision curves','h3')+t('CSV des 56 seuils et des bénéfices nets attendus, avec les paramètres actuels. Aucune donnée individuelle.','CSV of 56 thresholds and expected net benefits, with current parameters. No individual data.')+`<button id="dca-export">${t('Exporter CSV théorique','Export theoretical CSV','span')}</button> <a href="/biomarkers/chapitres/m08/#decision">${t('Régler les paramètres dans le cours M08','Adjust parameters in lesson M08','span')}</a>`;
const memory=simulationState('decision',decisionDefaults,{prevalence:[5,50],base:[0,2],extra:[0,2],offset:[-3,3],threshold:[5,60]},{answer:null});
let p=memory.p,answer=memory.flags.answer;
const lang=()=>document.documentElement.lang==='en'?'en':'fr',tr=(a,b)=>lang()==='fr'?a:b,fmt=(v,n=1)=>v.toLocaleString(lang(),{minimumFractionDigits:n,maximumFractionDigits:n});
const names=[['baseline','Clinique','Clinical'],['added','Enrichi','Added'],['all','Tous','All'],['none','Personne','None']];
// Rank at the exact precision used by the displayed table, including negative half ties.
const nbFormatOptions={minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false};
const displayedNB=(nb,locale)=> (100*nb).toLocaleString(locale,nbFormatOptions);
function utilitySummary(m,p){
 const delta=100*(m.added.nb-m.baseline.nb);
 const rounded=Object.fromEntries(names.map(([k])=>[k,Number(displayedNB(m[k].nb,'en-US'))]));
 const best=Math.max(...Object.values(rounded));
 return {delta,leaders:names.filter(([k])=>rounded[k]===best).map(([k])=>k)};
}
function renderPractice(){
 if(!practice)return;
 decisionPracticeQuestions.forEach((q,i)=>{
  const selected=practiceAnswers[i],output=practice.querySelector('[data-dca-feedback="'+i+'"]');
  practice.querySelectorAll('[data-dca-answer^="'+i+':"]').forEach((button,j)=>button.setAttribute('aria-pressed',String(j===selected)));
  output.hidden=selected===null;
  output.textContent=selected===null?'':tr(q.options[selected][2],q.options[selected][3])+(selected===q.correct?'':tr(' Bonne réponse : ',' Correct answer: ')+tr(q.options[q.correct][2],q.options[q.correct][3]));
  output.dataset.state=selected===null?'':selected===q.correct?'correct':'retry';
 });
}
if(practice){
 practice.querySelectorAll('[data-dca-answer]').forEach(button=>button.onclick=()=>{const [i,j]=button.dataset.dcaAnswer.split(':').map(Number);practiceAnswers[i]=j;renderPractice()});
 $('practice-reset').onclick=()=>{practiceAnswers.fill(null);renderPractice();practice.querySelector('[data-dca-answer]').focus()};
}
function render(){if(root||game)memory.save(p,{answer});if(root){const m=decision(p),curve=decisionCurve(p),summary=utilitySummary(m,p);
 const leaders=summary.leaders.map(k=>{const row=names.find(n=>n[0]===k);return tr(row[1],row[2])}).join(' / ');
 $('interpretation').textContent=tr('Au seuil de ','At a threshold of ')+fmt(p.threshold,0)+' % : '+tr('différence de bénéfice net enrichi − clinique = ','added − clinical net benefit difference = ')+fmt(summary.delta,2)+tr(' pour 100. Stratégie(s) au bénéfice net théorique maximal à la précision affichée : ',' per 100. Strategy or strategies with highest theoretical net benefit at displayed precision: ')+leaders+'. '+tr('Ce résultat est conditionnel aux hypothèses et ne recommande aucune intervention réelle.','This result is conditional on the assumptions and does not recommend any real intervention.');
for(const [k] of fields){$(k).value=p[k];$(k+'-value').textContent=fmt(p[k],['base','extra','offset'].includes(k)?1:0)}
 const vals=curve.flatMap(r=>names.map(([k])=>100*r[k].nb));const lo=Math.min(0,...vals)-2,hi=Math.max(0,...vals)+2,x=v=>55+(v-5)/55*375,y=v=>225-(v-lo)/(hi-lo)*190;
 let s='<path d="M55 35 V225 H430" stroke="currentColor" fill="none"/>';for(const v of [5,10,20,30,40,50,60])s+=`<text x="${x(v)}" y="243" text-anchor="middle">${v}%</text>`;for(let i=0;i<5;i++){const v=lo+(hi-lo)*i/4;s+=`<line x1="55" x2="430" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".1"/><text x="48" y="${y(v)+4}" text-anchor="end">${fmt(v,0)}</text>`}
 const styles=[['baseline','var(--a)',''],['added','var(--b)','7 3'],['all','var(--muted)','2 4'],['none','currentColor','']];for(const [k,color,dash] of styles)s+=`<polyline points="${curve.map(r=>`${x(r.threshold)},${y(100*r[k].nb)}`).join(' ')}" stroke="${color}" fill="none" stroke-width="2" stroke-dasharray="${dash}"/>`;s+=`<line x1="${x(p.threshold)}" x2="${x(p.threshold)}" y1="35" y2="225" stroke="currentColor" stroke-dasharray="3 3"/>`;for(const [k,color] of styles.slice(0,2))s+=`<circle cx="${x(p.threshold)}" cy="${y(100*m[k].nb)}" r="4" stroke="currentColor" fill="${color}"/>`;s+=`<text x="240" y="263" text-anchor="middle">${tr('Seuil de probabilité','Probability threshold')}</text>`;$( 'plot').innerHTML=s;$('plot').setAttribute('aria-label',tr('Courbes de décision des quatre stratégies et seuil actuel','Decision curves of four strategies and current threshold'));
 $('table').innerHTML=names.map(([k,fr,en])=>`<tr><th scope="row">${tr(fr,en)}</th><td>${fmt(m[k].tp*100)}</td><td>${fmt(m[k].fp*100)}</td><td>${displayedNB(m[k].nb,lang())}</td></tr>`).join('');$('metrics').innerHTML=[['AUC clinique','Clinical AUC',fmt(m.baseline.auc,3)],['AUC enrichie','Added AUC',fmt(m.added.auc,3)],['Δ BN / 100 (enrichi − clinique)','Δ NB / 100 (added − clinical)',fmt(100*(m.added.nb-m.baseline.nb),2)],['Poids FP','FP weight',fmt(m.weight,2)]].map(([fr,en,v])=>`<div class="metric">${tr(fr,en)}<strong>${v}</strong></div>`).join('');
 }const feedback=$('game-feedback');if(!feedback)return;feedback.textContent=answer===null?'':answer?tr('Correct : le classement des risques ne suffit pas à évaluer une décision.','Correct: risk ranking is insufficient to evaluate a decision.'):tr('À revoir : la calibration change les décisions sans modifier l’AUC.','Try again: calibration changes decisions without changing AUC.');feedback.dataset.state=answer===null?'':answer?'correct':'retry';}
if(root)for(const [k] of fields)$(k).oninput=()=>{p[k]=Number($(k).value);render()};if($('noextra'))$('noextra').onclick=()=>{p={...decisionDefaults,extra:0};render()};if($('shift'))$('shift').onclick=()=>{p={...decisionDefaults,offset:3};render()};if($('reset'))$('reset').onclick=()=>{p={...decisionDefaults};render()};if($('game-right'))$('game-right').onclick=()=>{answer=true;render()};if($('game-wrong'))$('game-wrong').onclick=()=>{answer=false;render()};if($('export'))$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([decisionCSV(p)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='bm-decision-theoretical.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
function translate(){for(const el of [root,game,practice,tools].filter(Boolean))el.querySelectorAll('[data-fr][data-en]').forEach(e=>e.textContent=e.dataset[lang()]);render();renderPractice()}new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});translate();
