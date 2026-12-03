import {creatinine} from './creatinine-biology.mjs';
import {sampleChain} from './fit-sample-chain.mjs';
import {kinetics} from './troponin.mjs';

// Original deterministic counterexamples to identification from one measurement.
// These are separate fictional experiments, never estimates of study participants.
const labels={
 cr:{hypotheses:[['Production diminuée','Reduced generation'],['Perte du signal analytique','Assay signal loss']],initial:['Mesure à 24 h','Reading at 24 h'],repeat:['Répéter le même dosage sur le même prélèvement','Repeat the same assay on the same sample'],controlled:['Comparer un dosage de référence sans perte sur la même aliquote','Compare an ideal loss-free reference assay on the same aliquot'],control:['Dosage idéal, même aliquote','Ideal assay, same aliquot']},
 fit:{hypotheses:[['Échantillonnage incomplet, conservation sans perte','Incomplete sampling, loss-free storage'],['Dégradation pendant le transport','Transport degradation']],initial:['Mesure à réception','Reading at receipt'],repeat:['Répéter le dosage du même échantillon à réception','Repeat the assay of the same received sample'],controlled:['Prévoir deux aliquotes dès le prélèvement : immédiate et conservée','Plan two aliquots at collection: immediate and stored'],control:['Aliquote dosée immédiatement','Immediately measured aliquot']},
 tro:{hypotheses:[['Libération plus faible, prélèvements précoces','Lower release, early sampling'],['Libération plus forte, prélèvements tardifs','Higher release, late sampling']],initial:['Deuxième prélèvement P2','Second sample P2'],repeat:['Répéter le dosage de P2','Repeat the P2 assay'],controlled:['Comparer deux dosages idéaux de P2','Compare two ideal assays at P2'],serial:['Retrouver P1, trois heures avant P2','Retrieve P1, three hours before P2'],control:['Deuxième dosage idéal de P2','Second ideal P2 assay'],prior:['Premier prélèvement P1','First sample P1']}
};
export function investigationChoices(kind){
 if(!Object.hasOwn(labels,kind))throw RangeError('unknown experiment');
 return kind==='tro'?['pending','repeat','controlled','serial']:['pending','repeat','controlled'];
}
// Deterministic bounded perturbation, not a probability model, CV or confidence interval.
// For positive point predictions a <= b, disjoint bands require a*(1+e) < b*(1-e).
export function separationBounds(observations,relativeError){
 if(!Array.isArray(observations)||observations.length!==2||observations.some(x=>!Number.isFinite(x)||x<=0)||!Number.isFinite(relativeError)||relativeError<0||relativeError>=1)throw RangeError('invalid sensitivity bounds');
 const intervals=observations.map(v=>[v*(1-relativeError),v*(1+relativeError)]);
 const gap=Math.max(intervals[0][0],intervals[1][0])-Math.min(intervals[0][1],intervals[1][1]);
 const tolerance=1e-10*Math.max(...observations);
 return {relativeError,intervals,gap,disjoint:gap>tolerance};
}
export function investigationSensitivity(observations){
 if(observations===null)return null;
 const scenarios=[.05,.20].map(e=>separationBounds(observations,e));
 return {kind:'hypothetical-bounded-relative-error',criticalRelativeError:Math.abs(observations[0]-observations[1])/(observations[0]+observations[1]),scenarios,limits:'Assumed symmetric deterministic relative bounds, not a CV, uncertainty interval, performance requirement or measured assay characteristic. Equality/touching counts as overlap.'};
}
export function investigation(kind,choice='pending'){
 if(!investigationChoices(kind).includes(choice))throw RangeError('unknown investigation');
 let a,b,initial,repeat,control,prior,parameters,unit;
 if(kind==='cr'){
  const interference=creatinine({loss:20,time:24}),ref=creatinine({time:24});
  // Closed-form production multiplier that matches the biased result at 24 h.
  const fraction=(interference.point.measured/ref.point.biological-Math.exp(-ref.clearance*24/ref.p.volume))/(1-Math.exp(-ref.clearance*24/ref.p.volume));
  const generation=creatinine({production:100*fraction,time:24});
  a=generation;b=interference;unit='µmol/L';
  initial=[a.point.measured,b.point.measured];repeat=[...initial];control=[a.point.biological,b.point.biological];
  parameters={A:a.p,B:b.p};
 }else if(kind==='fit'){
  const fixed={hb:15,sampleCV:0,assayCV:0,recovery:100,threshold:10,halfLife:4};
  const degradation=sampleChain({...fixed,delay:2,sampling:100});
  const sampling=sampleChain({...fixed,delay:0,sampling:100*degradation.remaining});
  a=sampling;b=degradation;unit='µg Hb/g';
  initial=[a.median,b.median];repeat=[...initial];
  control=[sampleChain({...a.p,delay:0}).median,sampleChain({...b.p,delay:0}).median];
  parameters={A:a.p,B:b.p};
 }else{
  const late=kinetics({delay:8,interval:3,release:30}),earlyUnit=kinetics({delay:1,interval:3,release:1});
  const early=kinetics({delay:1,interval:3,release:(late.second.biological-earlyUnit.p.baseline)/(earlyUnit.second.biological-earlyUnit.p.baseline)});
  a=early;b=late;unit='ng/L';initial=[a.second.measured,b.second.measured];repeat=[...initial];control=[...initial];prior=[a.first.measured,b.first.measured];
  parameters={A:a.p,B:b.p};
 }
 const observations=choice==='repeat'?repeat:choice==='controlled'?control:choice==='serial'?prior:null;
 const difference=observations?observations[1]-observations[0]:null;
 const status=observations===null?'not-run':Math.abs(difference)>1e-8?'discriminating-under-model':'not-discriminating';
 return {version:'bm-identifiability-1',synthetic:true,kind,choice,unit,initial,observations,difference,status,parameters,sensitivity:investigationSensitivity(observations),limits:'Deterministic specified hypotheses and hypothetical bounded-error sensitivity only; no fitted measurement noise, patient classification or effect on published study results.'};
}
function comparisonGraph(x,l,fmt){
 if(!x.observations)return '';
 const max=Math.ceil(Math.max(...x.initial,...x.observations,1)*1.1/5)*5;
 return '<figure class="bm-identification-chart"><figcaption>'+l('Résultat complémentaire : même échelle pour A et B','Additional result: common scale for A and B')+'</figcaption><div role="img" aria-label="'+l('Hypothèse A : ','Hypothesis A: ')+fmt(x.observations[0],2)+' '+x.unit+' ; '+l('Hypothèse B : ','Hypothesis B: ')+fmt(x.observations[1],2)+' '+x.unit+'">'+x.observations.map((v,i)=>'<div class="bm-quantity-row"><div class="bm-quantity-label"><span>'+['A','B'][i]+'</span><strong>'+fmt(v,2)+' '+x.unit+'</strong></div><div class="bm-quantity-track"><span class="bm-quantity-fill'+(i?' bm-quantity-reported':'')+'" style="width:'+(100*v/max)+'%"></span></div></div>').join('')+'<div class="bm-quantity-axis"><span>0</span><span>'+fmt(max,0)+' '+x.unit+'</span></div></div></figure>';
}
function sensitivityPanel(x,l,fmt){
 const s=x.sensitivity;if(!s)return '';
 const max=Math.ceil(Math.max(...s.scenarios.flatMap(r=>r.intervals.flat()),1)*1.1/5)*5;
 const pct=v=>fmt(v*100,1)+' %';
 const name=(i)=>l('Hypothèse ','Hypothesis ')+['A','B'][i];
 const output=s.scenarios.map(r=>{
  const summary=r.intervals.map(([a,b],i)=>name(i)+': '+fmt(a,2)+' – '+fmt(b,2)+' '+x.unit).join('; ');
  return '<div class="bm-identification-band-case"><h5>'+l('Erreur relative bornée à ±','Relative error bounded at ±')+pct(r.relativeError)+'</h5><div role="img" aria-label="'+summary+'">'+r.intervals.map(([a,b],i)=>'<div class="bm-quantity-row"><div class="bm-quantity-label"><span>'+name(i)+'</span><strong>'+fmt(a,2)+' – '+fmt(b,2)+' '+x.unit+'</strong></div><div class="bm-quantity-track"><span class="bm-identification-band'+(i?' bm-identification-band-b':'')+'" style="left:'+(100*a/max)+'%;width:'+(100*(b-a)/max)+'%"></span></div></div>').join('')+'<div class="bm-quantity-axis"><span>0</span><span>'+fmt(max,0)+' '+x.unit+'</span></div></div><p><strong>'+(r.disjoint?l('Plages disjointes','Disjoint ranges'):l('Plages superposées ou jointives','Overlapping or touching ranges'))+'</strong></p></div>';
 }).join('');
 const critical=s.criticalRelativeError<1e-10?l('Aucune borne ne sépare ces prédictions identiques.','No error bound separates these identical predictions.'):l('Borne relative critique (contact des plages) : ','Critical relative bound (ranges touch): ')+pct(s.criticalRelativeError)+'. '+l('Au-delà, une valeur peut être compatible avec les deux hypothèses.','Above it, one value can be compatible with both hypotheses.');
 return '<section class="bm-identification-sensitivity"><h4>'+l('La séparation résiste-t-elle à une erreur de mesure ?','Does separation withstand measurement error?')+'</h4><p>'+l('Supposons que chaque valeur puisse varier dans la plage déterministe y × (1 ± e). Les bornes de 5 % et 20 % sont fictives et identiques pour les deux hypothèses. Ce ne sont ni des CV, ni des IC, ni des exigences cliniques.','Assume each value may vary within the deterministic range y × (1 ± e). The 5% and 20% bounds are fictional and identical for both hypotheses. These are not CVs, CIs or clinical requirements.')+'</p><div class="bm-identification-band-grid">'+output+'</div><p>'+critical+'</p></section>';
}
export function investigationPanel(kind,choice,l,fmt,field,{early=false}={}){
 const x=investigation(kind,choice),names=labels[kind],n=v=>fmt(v,2);
 const status={ 'not-run':l('Non réalisée','Not performed'),'not-discriminating':l('Non discriminante','Not discriminating'),'discriminating-under-model':l('Discriminante dans ce modèle','Discriminating in this model')}[x.status];
 const description=kind==='cr'?l('Deux hypothèses donnent la même créatinine rapportée à 24 h, avec une concentration biologique différente.','Two hypotheses yield the same reported creatinine at 24 h, with different biological concentrations.'):kind==='fit'?l('Une même Hb initiale de 15 µg/g donne la même mesure avec un prélèvement incomplet sans perte de conservation (délai effectif nul), ou un prélèvement complet suivi d’une dégradation. Les aliquotes doivent être prévues dès le départ.','The same initial Hb of 15 µg/g yields the same reading with incomplete sampling and loss-free storage (zero effective delay), or complete sampling followed by degradation. Split aliquots must be planned at collection.'):l('Deux libérations différentes donnent le même P2 mais les prélèvements ne correspondent pas à la même phase de cinétique.','Two different release episodes yield the same P2, but the samples correspond to different kinetic phases.');
 const row=(name,vals)=>'<tr><th scope="row">'+name+'</th><td>'+n(vals[0])+'</td><td>'+n(vals[1])+'</td></tr>';
 const options=investigationChoices(kind).map(k=>'<option value="'+k+'"'+(choice===k?' selected':'')+'>'+(k==='pending'?l('Choisir une expérience','Choose an experiment'):l(...names[k]))+'</option>').join('');
 const observationLabel=choice==='repeat'?l('Répétition idéale','Ideal repeat'):choice==='controlled'?l(...names.control):choice==='serial'?l(...names.prior):'';
 const interpretation=x.status==='not-run'?l('Choisissez une expérience : seul le résultat initial est disponible.','Choose an experiment: only the initial result is available.'):x.status==='not-discriminating'?l('Les deux hypothèses prédisent encore la même valeur. Répéter une mesure non informative ne suffit pas à identifier le mécanisme.','Both hypotheses still predict the same value. Repeating an uninformative measurement cannot identify the mechanism.'):kind==='cr'?l('Dans ce modèle, la comparaison sur la même aliquote sépare perte du signal et baisse de production. Elle ne démontre pas à elle seule une modification de filtration.','In this model, the same-aliquot comparison separates signal loss and reduced generation. It does not by itself establish a change in filtration.'):kind==='fit'?l('La comparaison des aliquotes immédiate et conservée isole ici la perte pendant la conservation. Elle ne récupère pas le signal perdu dans un échantillon déjà transporté.','Comparing immediate and stored aliquots isolates storage loss here. It cannot recover signal already lost in a transported sample.'):l('Les deux trajectoires se distinguent à P1 et présentent des variations opposées vers P2. Le sens de variation ne suffit pas à établir l’étiologie d’une lésion.','The trajectories differ at P1 and change in opposite directions toward P2. Direction of change alone does not establish injury etiology.');
 return '<details class="bm-identification"'+(early||choice!=='pending'?' open':'')+'><summary>'+l('Expérience : un résultat, deux mécanismes','Experiment: one result, two mechanisms')+' · '+status+'</summary><p>'+description+'</p><div class="bm-identification-hypotheses"><p><strong>A</strong> — '+l(...names.hypotheses[0])+'</p><p><strong>B</strong> — '+l(...names.hypotheses[1])+'</p></div><label class="bm-case-field">'+l('Expérience complémentaire','Additional experiment')+'<select '+field+'>'+options+'</select></label><table class="bm-case-table"><caption>'+l('Résultats fictifs déterministes','Deterministic fictional results')+' ('+x.unit+')</caption><thead><tr><th scope="col">'+l('Mesure','Measurement')+'</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody>'+row(l(...names.initial),x.initial)+(x.observations?row(observationLabel,x.observations):'')+'</tbody></table>'+comparisonGraph(x,l,fmt)+'<p role="status"><strong>'+status+'.</strong> '+interpretation+'</p>'+sensitivityPanel(x,l,fmt)+'<p class="bm-identification-limit">'+l('Deux hypothèses imposées, sans bruit estimé. Les plages ci-dessus testent seulement la sensibilité à une erreur bornée supposée ; elles ne garantissent pas une identification en pratique. Le statut de cette expérience complémentaire est distinct de celui du dossier d’étude publié.','Two specified hypotheses without estimated noise. The ranges above only test sensitivity to an assumed bounded error; they do not guarantee identification in practice. The status of this additional experiment is separate from that of the published study assessment.')+'</p></details>';
}
