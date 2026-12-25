// Explicitly synthetic steady-state teaching scenario; not a clinical estimator.
export function creatinineDecision(prediction, measurement, conclusion, locale='fr'){
 const en=locale==='en', t=(fr,eng)=>en?eng:fr;
 const valid=['production','filtration'].includes(prediction);
 const revealed=valid && measurement==='independent-filtration';
 const corrected=revealed && conclusion==='production';
 return {revealed,corrected,observation:revealed?{creatinineRatio:2,filtrationRatio:1,impliedProductionRatio:2}:null,
 feedback:!valid?t('Prédire avant de mesurer.','Predict before measuring.'):measurement==='pending'?t('Choisissez une mesure qui discrimine les deux hypothèses.','Choose a measurement that distinguishes the hypotheses.'):!revealed?t('Répéter la créatinine ne sépare pas production et filtration : une production ×2 ou une filtration ×0,5 prédisent toutes deux une concentration ×2. Choisir une mesure indépendante de filtration.','Repeating creatinine does not separate production and filtration: generation ×2 or filtration ×0.5 both predict concentration ×2. Choose an independent filtration measurement.'):!['production','filtration'].includes(conclusion)?t('Comparez la concentration et la filtration ; déduisez la variation de production dans le modèle à l’équilibre.','Compare concentration and filtration; infer the generation change in the steady-state model.'):!corrected?t('Simulation à l’équilibre : créatinine ×2, filtration ×1. Une filtration divisée par deux ne concorde pas avec cette observation. Réviser vers une production ×2.','Steady-state simulation: creatinine ×2, filtration ×1. Halving filtration conflicts with this observation. Revise to doubled production.'):t('Dans ce modèle simplifié, production ×2 et filtration stable expliquent le signal. Ce résultat fictif ne constitue pas un diagnostic.','In this simplified model, doubled production and unchanged filtration explain the signal. This fictional result is not a diagnosis.')};
}

export function creatinineTransfer(choice,locale='fr'){
 const en=locale==='en', t=(f,e)=>en?e:f;
 const concentrationRatio=2,filtrationRatio=.75,impliedProductionRatio=concentrationRatio*filtrationRatio;
 return {correct:choice===String(impliedProductionRatio),observation:{creatinineRatio:concentrationRatio,filtrationRatio,impliedProductionRatio},feedback:choice==='pending'||!choice?t('Calculez la production avant de conclure.','Calculate generation before concluding.'):choice==='2'?t('×2 suppose une filtration stable, mais elle vaut ×0,75. Multipliez 2 par 0,75.','×2 assumes unchanged filtration, but it is ×0.75. Multiply 2 by 0.75.'):choice==='0.75'?t('×0,75 est la filtration, pas la production. Multipliez par le rapport de concentration.','×0.75 is filtration, not generation. Multiply by the concentration ratio.'):choice==='1.5'?t('Correct : 2 × 0,75 = 1,5. Les deux mécanismes contribuent.','Correct: 2 × 0.75 = 1.5. Both mechanisms contribute.'):t('Révisez votre calcul.','Revise your calculation.')};
}

export function creatinineDiscordanceReport(state,locale='fr'){
 const r=creatinineDecision(state.bioPrediction,state.bioMeasurement,state.bioConclusion,locale);
 const transfer=creatinineTransfer(state.bioTransfer,locale);
 const transferCorrect=r.corrected&&transfer.correct;
 const kinetic=creatinineKinetics(state.bioKinetics,locale),forecast=creatinineKineticForecast(state.bioKineticForecast,locale);
 const interpretationCorrect=transferCorrect&&kinetic.correct,kineticsCompleted=interpretationCorrect&&forecast.correct;
 return {synthetic:true,assumptions:'cases 1 and 2 only: steady state; filtration is the only clearance; no secretion or analytical interference; ratios are hypothetical',prediction:state.bioPrediction,firstMeasurement:state.bioFirstMeasurement,measurement:state.bioMeasurement,firstConclusion:state.bioFirstConclusion,conclusion:state.bioConclusion,primaryCompleted:r.corrected,transferCompleted:transferCorrect,completed:kineticsCompleted,observation:r.observation,transfer:{firstChoice:state.bioFirstTransfer||'pending',choice:state.bioTransfer||'pending',correct:transferCorrect,observation:r.corrected&&['2','0.75','1.5'].includes(state.bioTransfer)?transfer.observation:null},kinetics:{assumptions:'initial steady state; constant generation and volume; clearance halves abruptly at time zero; time in new-system half-lives; no assay bias',firstChoice:state.bioFirstKinetics||'pending',choice:state.bioKinetics||'pending',correct:interpretationCorrect,observation:transferCorrect?{observedAtOneHalfLife:kinetic.observed,apparentEquilibriumClearance:kinetic.apparentClearance,trueClearance:kinetic.trueClearance,equilibriumConcentration:kinetic.equilibrium}:null,forecast:{firstChoice:state.bioFirstKineticForecast||'pending',choice:state.bioKineticForecast||'pending',correct:kineticsCompleted,trajectory:interpretationCorrect&&['1.5','1.75','2'].includes(state.bioKineticForecast)?forecast.trajectory:null}}};
}
export function creatinineDiscordancePanel(state,field,locale='fr'){
 const l=(f,e)=>locale==='en'?e:f,pending=['pending','Choisir…','Choose…'],r=creatinineDecision(state.bioPrediction,state.bioMeasurement,state.bioConclusion,locale);
 const mechanisms=[pending,['production','Production multipliée par deux','Generation doubled'],['filtration','Filtration divisée par deux','Filtration halved']];
 let html='<section class="bm-cr-observation" data-creatinine-discordance><h4>'+l('Contre-épreuve biologique : pourquoi la créatinine double-t-elle ?','Biological challenge: why does creatinine double?')+'</h4><p>'+l('Deux visites fictives à l’équilibre : concentration de créatinine ×2. Supposons absence d’erreur analytique et clairance égale à la filtration (sécrétion négligée). C = production / clairance. Les deux hypothèses sont compatibles avec la concentration seule.','Two fictional steady-state visits: creatinine concentration ×2. Assume no analytical error and clearance equal to filtration (secretion neglected). C = generation / clearance. Both hypotheses are compatible with concentration alone.')+'</p>'+field('bioPrediction',l('Hypothèse initiale (avant la mesure indépendante)','Initial hypothesis (before independent measurement)'),mechanisms,state.bioFirstMeasurement!=='pending');
 if(state.bioPrediction==='pending')return html+'</section>';
 html+=field('bioMeasurement',l('Quelle mesure permet de départager les hypothèses ?','Which measurement distinguishes the hypotheses?'),[pending,['repeat','Répéter la créatinine','Repeat creatinine'],['independent-filtration','Mesure indépendante de la filtration (fictive)','Independent filtration measurement (fictional)']]);
 if(r.revealed){
  html+='<div class="bm-cr-pair" role="status"><p><span>'+l('Créatinine','Creatinine')+'</span><strong>×'+r.observation.creatinineRatio+'</strong></p><p><span>'+l('Filtration','Filtration')+'</span><strong>×'+r.observation.filtrationRatio+'</strong></p></div>'+field('bioConclusion',l('Avec ces résultats, quelle hypothèse retenez-vous ?','Given these results, which hypothesis do you retain?'),mechanisms);
 }
 if(state.bioMeasurement!=='pending')html+='<p role="status" data-creatinine-discordance-feedback>'+r.feedback+'</p>';
 if(r.corrected){
  const transfer=creatinineTransfer(state.bioTransfer,locale);
  html+='<p>'+l('Production impliquée : ×2. Transfert fictif : concentration ×2, filtration ×0,75. Quelle production implique ce modèle ?','Implied generation: ×2. Fictional transfer: concentration ×2, filtration ×0.75. What generation does this model imply?')+'</p>'+field('bioTransfer',l('Rapport de production','Generation ratio'),[pending,['2','×2','×2'],['0.75','×0,75','×0.75'],['1.5','×1,5','×1.5']])+'<p role="status" data-creatinine-transfer-feedback>'+transfer.feedback+'</p>';
  if(transfer.correct)html+=creatinineKineticsPanel(state,field,locale);
 }

 return html+'</section>';
}

/** Bilingual report readout; all labels are from fixed choices, not user-provided HTML. */
export function creatinineDiscordanceSummary(state,locale='fr'){
 const l=(f,e)=>locale==='en'?e:f,fmt=x=>Number(x).toLocaleString(locale,{maximumFractionDigits:2}),b=creatinineDiscordanceReport(state,locale);
 const mechanism=k=>k==='production'?l('Production ×2','Generation ×2'):k==='filtration'?l('Filtration ×0,5','Filtration ×0.5'):l('Non renseigné','Not recorded');
 const measurement=k=>k==='repeat'?l('Répétition de créatinine','Repeat creatinine'):k==='independent-filtration'?l('Mesure indépendante de la filtration','Independent filtration measurement'):l('Non renseigné','Not recorded');
 const ratio=k=>['2','0.75','1.5'].includes(k)?'×'+fmt(k):l('Non renseigné','Not recorded');
 let html='<section class="bm-cr-observation" data-creatinine-discordance-report><h4>'+l('Rapport mécanistique — trois contre-épreuves fictives','Mechanistic report — three fictional challenges')+'</h4><p>'+l('Cas 1 et 2 : équilibre, clairance égale à la filtration, sans sécrétion ni biais analytique. Cas 3 : évolution temporelle. Les rapports ne sont pas des données patient.','Cases 1 and 2: steady state, clearance equals filtration, no secretion or analytical bias. Case 3: time course. Ratios are not patient data.')+'</p>';
 if(b.prediction==='production'||b.prediction==='filtration'){
  html+='<p>'+l('Hypothèse initiale : ','Initial hypothesis: ')+mechanism(b.prediction)+' · '+l('Première mesure : ','First measurement: ')+measurement(b.firstMeasurement)+'</p>';
 }
 if(!b.primaryCompleted)return html+'<p>'+l('Première contre-épreuve non terminée. Revenez à l’enquête pour la compléter.','First challenge incomplete. Return to the investigation to complete it.')+'</p></section>';
 html+='<h5>'+l('Cas 1 : filtration stable','Case 1: unchanged filtration')+'</h5><p>'+l('Créatinine ×2, filtration ×1 → production ×2. Première conclusion : ','Creatinine ×2, filtration ×1 → generation ×2. First conclusion: ')+mechanism(b.firstConclusion)+'. '+(b.firstMeasurement==='repeat'?l('La répétition seule n’identifiait pas le mécanisme.','Repeating creatinine alone did not identify the mechanism.'):l('Mesure discriminante retenue.','Discriminating measurement selected.'))+'</p>';
 if(!b.transferCompleted)return html+'<p>'+l('Le transfert avec deux mécanismes reste à terminer. Revenez à la première étape du dossier.','The two-mechanism transfer remains incomplete. Return to the first step of the assessment.')+'</p></section>';
 const o=b.transfer.observation;
 html+='<h5>'+l('Cas 2 : production et filtration varient','Case 2: generation and filtration both change')+'</h5><p>'+l('Créatinine ','Creatinine ')+'×'+fmt(o.creatinineRatio)+' · '+l('Filtration ','Filtration ')+'×'+fmt(o.filtrationRatio)+' → '+l('Production ','Generation ')+'×'+fmt(o.impliedProductionRatio)+'. '+l('Première estimation : ','First estimate: ')+ratio(b.transfer.firstChoice)+' ; '+l('Estimation retenue : ','Final estimate: ')+ratio(b.transfer.choice)+'.</p><p>'+l('C₂/C₁ × CL₂/CL₁ = 2 × 0,75 = 1,5. Les deux mécanismes contribuent dans ce modèle ; une concentration isolée ne permet pas de les séparer.','C₂/C₁ × CL₂/CL₁ = 2 × 0.75 = 1.5. Both mechanisms contribute in this model; an isolated concentration cannot distinguish them.')+'</p>';
 const k=b.kinetics;
 html+='<h5>'+l('Cas 3 : la concentration tarde à atteindre son équilibre','Case 3: concentration takes time to reach equilibrium')+'</h5>';
 if(!b.completed)return html+'<p>'+l('La contre-épreuve cinétique reste à terminer.','The kinetic challenge remains incomplete.')+'</p></section>';
 const interpret=k=>k==='steady'?l('Inférence à l’équilibre','Steady-state inference'):k==='transient'?l('Évolution transitoire','Transient evolution'):l('Non renseigné','Not recorded');
 const value=k=>['1.5','1.75','2'].includes(k)?'×'+fmt(k):l('Non renseigné','Not recorded');
 return html+'<p>'+l('Première interprétation : ','First interpretation: ')+interpret(k.firstChoice)+' ; '+l('Interprétation retenue : ','Final interpretation: ')+interpret(k.choice)+'. '+l('Après une nouvelle demi-vie : C/C₀ = 1,5 alors que CL/CL₀ = 0,5 ; supposer l’équilibre donnerait 0,667.','After one new half-life: C/C₀ = 1.5 although CL/CL₀ = 0.5; assuming steady state would give 0.667.')+'</p><p>'+l('Première prévision à deux demi-vies : ','First forecast at two half-lives: ')+value(k.forecast.firstChoice)+' ; '+l('Prévision retenue : ','Final forecast: ')+value(k.forecast.choice)+'. '+l('C/C₀ = 1,75, vers un plateau de 2. Le modèle suppose une production et un volume constants, une chute instantanée de clairance et un compartiment. Il ne permet pas de déduire une filtration réelle à partir de cette seule concentration.','C/C₀ = 1.75, approaching a plateau of 2. The model assumes constant generation and volume, an abrupt clearance decrease and one compartment. It does not estimate actual filtration from this single concentration.')+'</p></section>';
}

/** Fictional one-compartment kinetics, constant generation and volume. */
export function creatinineKinetics(choice,locale='fr'){
 const l=(f,e)=>locale==='en'?e:f;
 const observed=1.5, equilibrium=2, apparentClearance=1/observed;
 return {correct:choice==='transient',observed,equilibrium,apparentClearance,trueClearance:.5,
 feedback:choice==='steady'?l('À tort : 1/1,5 = 0,667 suppose un équilibre. Après une demi-vie du nouveau système, C/C₀ = 2 − 1/2 = 1,5 malgré une clairance ×0,5. Révisez.','Incorrect: 1/1.5 = 0.667 assumes equilibrium. After one half-life of the new system, C/C₀ = 2 − 1/2 = 1.5 despite clearance ×0.5. Revise.'):choice==='transient'?l('Correct : la concentration évolue encore vers ×2 ; le rapport instantané ne donne pas la clairance. Simulation fictive, pas un estimateur clinique.','Correct: concentration is still approaching ×2; the instantaneous ratio does not give clearance. Fictional simulation, not a clinical estimator.'):l('Choisissez une interprétation avant de conclure.','Choose an interpretation before concluding.')};
}


/** Time u is expressed in half-lives of the post-change system. */
export function creatinineKineticForecast(choice,locale='fr'){
 const l=(f,e)=>locale==='en'?e:f;
 const trajectory=[0,1,2,3].map(halfLives=>({halfLives,concentrationRatio:2-2**(-halfLives)}));
 return {correct:choice==='1.75',trajectory,feedback:choice==='1.5'?l('×1,5 est la valeur à une demi-vie, pas deux. L’écart restant au plateau est divisé par deux à chaque demi-vie.','×1.5 is the value at one half-life, not two. The remaining distance to the plateau halves each half-life.'):choice==='2'?l('×2 est la limite à l’équilibre ; à deux demi-vies, un quart de l’écart initial persiste.','×2 is the equilibrium limit; at two half-lives, a quarter of the initial gap remains.'):choice==='1.75'?l('Correct : 2 − (2 − 1,5)/2 = 1,75. La concentration approche le plateau sans l’atteindre instantanément.','Correct: 2 − (2 − 1.5)/2 = 1.75. Concentration approaches the plateau rather than reaching it instantly.'):l('Prédisez le rapport avant d’afficher la trajectoire.','Predict the ratio before displaying the trajectory.')};
}
function creatinineKineticsPanel(state,field,locale){
 const l=(f,e)=>locale==='en'?e:f,fmt=x=>Number(x).toLocaleString(locale,{maximumFractionDigits:3}),pending=['pending','Choisir…','Choose…'];
 const k=creatinineKinetics(state.bioKinetics,locale),f=creatinineKineticForecast(state.bioKineticForecast,locale);
 let html='<div data-creatinine-kinetics><h5>'+l('Contre-épreuve 3 — le temps change l’interprétation','Challenge 3 — timing changes interpretation')+'</h5><p>'+l('Nouveau scénario fictif : à partir d’un équilibre initial, la clairance est divisée par deux brusquement, avec une production et un volume constants. Une demi-vie du nouveau système plus tard, la concentration vaut ×1,5.','New fictional scenario: starting at steady state, clearance abruptly halves with constant generation and volume. One half-life of the new system later, concentration is ×1.5.')+'</p>'+field('bioKinetics',l('Pourquoi la concentration ne vaut-elle pas ×2 ?','Why is concentration not ×2?'),[pending,['steady','L’équilibre implique CL ×0,667','Steady state implies CL ×0.667'],['transient','Le système n’est pas à l’équilibre','The system is not at steady state']]);
 if(state.bioKinetics&&state.bioKinetics!=='pending')html+='<p role="status" data-creatinine-kinetics-feedback>'+k.feedback+'</p>';
 if(k.correct){
  html+='<p>'+l('À chaque nouvelle demi-vie, l’écart au nouveau plateau (×2) est divisé par deux. La production n’a pas changé.','At each new half-life, the gap to the new plateau (×2) halves. Generation has not changed.')+'</p>'+field('bioKineticForecast',l('Quelle concentration relative prévoyez-vous après deux nouvelles demi-vies ?','What relative concentration do you predict after two new half-lives?'),[pending,['1.5','×1,5','×1.5'],['1.75','×1,75','×1.75'],['2','×2','×2']]);
  if(state.bioKineticForecast&&state.bioKineticForecast!=='pending'){
   html+='<p role="status" data-creatinine-kinetics-forecast-feedback>'+f.feedback+'</p><p data-creatinine-kinetic-equation>'+l('Temps u en nouvelles demi-vies :','Time u in new-system half-lives:')+' C/C₀ = 2 − 2<sup>−u</sup>. '+l('L’écart au plateau vaut 2 − C/C₀.','The remaining gap to the plateau is 2 − C/C₀.')+'</p><div class="bm-cr-table-scroll" role="region" tabindex="0" aria-label="'+l('Trajectoire simulée','Simulated trajectory')+'"><table class="bm-case-table"><thead><tr><th scope="col">'+l('Nouvelles demi-vies','New half-lives')+'</th><th scope="col">C/C₀</th></tr></thead><tbody>'+f.trajectory.map(p=>'<tr><th scope="row">'+p.halfLives+'</th><td><strong>'+fmt(p.concentrationRatio)+'</strong><small class="bm-cr-gap">'+l('Écart','Gap')+' '+fmt(2-p.concentrationRatio)+'</small></td></tr>').join('')+'<tr><th scope="row">'+l('Équilibre','Equilibrium')+'</th><td><strong>2</strong><small class="bm-cr-gap">'+l('Écart','Gap')+' 0</small></td></tr></tbody></table></div>';
  }
 }
 return html+'</div>';
}
