import {firstPass,turnover} from './disposition.mjs';
// Independent fictional exercises; no new model or patient-level input.
const missionAnswers={},practiceAnswers={};
export function missionCases(){
 const fp=firstPass({extraction:.8,hepatic:.25,gut:.25,escape:.5});
 const stopped=turnover(48,{half:24,rate:.08,stop:48});
 const later=turnover(72,{half:24,rate:.08,stop:48});
 return {fp,stopped,later};
}
export function renderMissions(lang){
 const t=(fr,en)=>lang==='fr'?fr:en,fmt=x=>x.toLocaleString(lang,{maximumFractionDigits:2});
 const {fp,stopped,later}=missionCases();
 const game=[
  {q:t('Même apport, forte extraction (80 %) et activité hépatique et intestinale à 25 %. Quelle voie présente la plus forte hausse relative d’AUC ?','Same input, high extraction (80%), hepatic and gut activity at 25%. Which route has the greater relative AUC increase?'),a:['IV',t('Orale','Oral'),t('Identique','Identical')],ok:1,why:t('La clairance et le premier passage changent.','Clearance and first pass change.')+` IV ×${fmt(fp.ivRatio)} ; ${t('orale','oral')} ×${fmt(fp.oralRatio)}.`},
  {q:t('Après 48 h d’inactivation fictive, l’inhibiteur disparaît instantanément. Le pool enzymatique est-il immédiatement restauré ?','After 48 h of fictional inactivation, the inhibitor disappears instantly. Is the enzyme pool immediately restored?'),a:[t('Oui','Yes'),t('Non','No')],ok:1,why:t('Le renouvellement enzymatique prend du temps.','Enzyme turnover takes time.')+` ${fmt(stopped*100)} % → ${fmt(later*100)} % ${t('après 24 h','after 24 h')}.`}
 ];
 const practice=[
  {q:t('Dans le modèle exclusivement hépatique, si l’activité hépatique est divisée par deux et Fg reste fixe, que devient l’AUC orale relative ?','In the hepatic-only model, if hepatic activity is halved and Fg stays fixed, what is the relative oral AUC?'),a:['×0.5','×1','×2'],ok:2,why:t('Fh/CLh = 1/(fu,b × CLint) ; le débit s’annule dans ce modèle.','Fh/CLh = 1/(fu,b × CLint); flow cancels in this model.')},
  {q:t('Après une demi-vie de renouvellement sans inactivation, quelle fraction du déficit enzymatique initial subsiste ?','After one turnover half-life with no inactivation, what fraction of the initial enzyme deficit remains?'),a:['0 %','50 %','100 %'],ok:1,why:t('Le déficit, et non l’activité totale, décroît exponentiellement.','The deficit, not total activity, decays exponentially.')},
  {q:t('Un rapport d’AUC sanguine suffit-il à déduire une exposition hépatique ?','Is a blood AUC ratio sufficient to infer liver exposure?'),a:[t('Oui','Yes'),t('Non','No')],ok:1,why:t('Les transporteurs et les voies alternatives peuvent dissocier ces deux expositions.','Transporters and alternative pathways can uncouple these exposures.')}
 ];
 for(const [id,items,answers,title] of [['mission-extra',game,missionAnswers,t('Mission 2 : voie d’administration et temps','Mission 2: administration route and time')],['practice-extra',practice,practiceAnswers,t('Exercices avancés','Advanced practice')]]){
  const root=document.getElementById(id);if(!root)continue;
  root.innerHTML=`<h3>${title}</h3><p>${t('Cas et paramètres fictifs ; aucune recommandation clinique.','Fictional cases and parameters; no clinical recommendations.')}</p>`+items.map((q,i)=>`<h4>${q.q}</h4><div class="choices" role="group" aria-label="${q.q}">${q.a.map((a,j)=>`<button type="button" class="ex-action" data-mq="${i}" data-ma="${j}" aria-pressed="false">${a}</button>`).join('')}</div><p class="ex-feedback" data-mf="${i}" role="status"></p>`).join('')+`<p data-mprogress role="status"></p><button type="button" class="ex-action" data-mreset>${t('Recommencer ce bloc','Reset this block')}</button> <a href="#disposition-module">${t('Explorer les mécanismes','Explore the mechanisms')}</a>`;
  const syncMission=()=>{items.forEach((q,i)=>{const a=answers[i],f=root.querySelector(`[data-mf="${i}"]`);f.dataset.state=a===undefined?'':a===q.ok?'correct':'retry';f.textContent=a===undefined?'':(a===q.ok?t('Correct.','Correct.'):t('À revoir.','Review.'))+' '+q.why;root.querySelectorAll(`[data-mq="${i}"]`).forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ma)===a)))});root.querySelector('[data-mprogress]').textContent=t('Progression : ','Progress: ')+items.filter((q,i)=>answers[i]===q.ok).length+'/'+items.length};
  root.querySelectorAll('[data-mq]').forEach(b=>b.onclick=()=>{answers[b.dataset.mq]=Number(b.dataset.ma);syncMission()});root.querySelector('[data-mreset]').onclick=()=>{Object.keys(answers).forEach(k=>delete answers[k]);syncMission()};syncMission();
 }
}
