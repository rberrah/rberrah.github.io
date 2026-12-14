import {mountConnectedCases} from './case-game.mjs';
import {mountJourneys,mountTools} from './workshop-ui.mjs';
import {mirrorHeader,mirrorHome,wireMirrorHeader} from './vendor/mirror.mjs';
import ecosystemRegistryMirror from './vendor/ecosystem.json' with {type:'json'};
// Editorial route layer. Scientific modules remain unchanged; each page exposes only its selected space.
export const mirrorChapters = [
 ['F01','genetique-transmission','Génétique et transmission','Genetics and inheritance','Variants, haplotypes, diplotypes, nombre de copies et phasage.','Variants, haplotypes, diplotypes, copy number and phasing.','inheritance-course','inheritance-game','inheritance-practice','inheritance-lab'],
 ['F02','methodes-controle-qualite','Méthodes et contrôle qualité','Methods and quality control','Génotypage, Sanger, NGS, limites analytiques et DPYD.','Genotyping, Sanger, NGS, analytical limits and DPYD.','assay-course','dpyd-game','foundations-practice','seq-module'],
 ['F03','omiques-fonction','Omiques et fonction','Omics and function','De la séquence à la protéine et à l’activité enzymatique.','From sequence to protein and enzyme activity.','omics-pgx-course','omics-pgx-game','omics-pgx-practice','omics-pgx-lab'],
 ['F04','pharmacogenes-transporteurs','Pharmacogènes et transporteurs','Pharmacogenes and transporters','Enzymes, transporteurs, exposition et réponse.','Enzymes, transporters, exposure and response.','gene-course','gene-game','gene-practice','gene-lab'],
 ['F05','phenoconversion-pk','Phénoconversion et PK','Phenoconversion and PK','Inhibition, induction et voies de clairance.','Inhibition, induction and clearance pathways.','phenoconversion-course','interaction-game','induction-practice','induction-module'],
 ['F06','consensus-professionnels','Consensus professionnels','Professional consensus','Recommandations, panels et réglementation.','Guidelines, panels and regulation.','consensus-course','consensus-game','consensus-practice','panel-lab'],
 ['F09','actionnabilite','Actionnabilité','Actionability','Validité, utilité et contexte de mise en œuvre.','Validity, utility and implementation context.','action-course','action-study-game','action-practice','action-lab'],
 ['F07','passeport-pgx','Passeport pharmacogénétique','Pharmacogenetic passport','Du test préemptif au suivi du contexte fonctionnel.','From preemptive testing to functional context follow-up.','passport-course','passport-journey','passport-practice','passport-module'],
 ['F08','phenotypage-applications','Phénotypage et applications','Phenotyping and applications','Identifiabilité, mesures longitudinales et TDM.','Identifiability, longitudinal measurements and TDM.','tdm-course','tdm-game','phenotype-practice','phenotype-module']
];
export const mirrorRoutes = {home:'',game:'game/',chapters:'chapitres/',practice:'exercices/',tools:'outils/',explore:'laboratoires/',resources:'references/',news:'actualites/',...Object.fromEntries(mirrorChapters.map(c=>[c[0],'chapitres/'+c[1]+'/']))};
export const mirrorSpaces=[['game','Game','Game','Apprendre en jouant','Learn by doing'],['chapters','Cours','Courses','Comprendre les mécanismes','Understand mechanisms'],['practice','Exercices','Exercises','Tester son raisonnement','Test your reasoning'],['tools','Outils','Tools','Utiliser les simulateurs','Use the simulators'],['explore','Illustrations','Illustrations','Manipuler les modèles','Explore the models']];
export const recommendedCourseOrder=['F01','F02','F03','F04','F05','F08','F06','F09','F07'];
const courseGoals={F01:[['Reconstruire les haplotypes et identifier une phase ambiguë.','Reconstruct haplotypes and identify ambiguous phase.'],['Distinguer nombre de copies et copies fonctionnelles.','Distinguish copy number and functional copies.']],F02:[['Lire une couverture, un no-call et une limite de méthode.','Read coverage, no-call and method limitations.'],['Savoir quand un résultat ne permet pas de conclure.','Recognize when a result cannot support a conclusion.']],F03:[['Relier les six niveaux sans les confondre.','Connect the six levels without conflating them.'],['Comparer des mécanismes donnant la même activité.','Compare mechanisms yielding the same activity.']],F04:[['Distinguer parent actif, prodrogue et métabolite.','Distinguish active parent, prodrug and metabolite.'],['Identifier les étapes de transport et de clairance.','Identify transport and clearance steps.']],F05:[['Expliquer l’inhibition et l’induction au cours du temps.','Explain inhibition and induction over time.'],['Séparer phénotype prédit et activité contextuelle.','Separate predicted phenotype and contextual activity.']],F08:[['Vérifier la comparabilité des sondes et prélèvements.','Check comparability of probes and sampling.'],['Reconnaître les mécanismes non identifiables.','Recognize non-identifiable mechanisms.']],F06:[['Identifier le rôle de PharmVar, CPIC, DPWG et ClinPGx.','Identify the roles of PharmVar, CPIC, DPWG and ClinPGx.'],['Lire la version et le périmètre d’une recommandation.','Read a recommendation’s version and scope.']],F09:[['Séparer validité analytique, association et utilité.','Separate analytical validity, association and utility.'],['Interpréter les dénominateurs et l’incertitude.','Interpret denominators and uncertainty.']],F07:[['Relier un résultat stable à un contexte clinique daté.','Connect a stable result to dated clinical context.'],['Repérer les conditions d’une réévaluation.','Identify conditions requiring reassessment.']]};
export const courseBridges=Object.freeze({
 F01:['mechanistic','tool-allele','Reconstruire les copies puis comparer les scores.','Reconstruct copies, then compare scores.'],
 F02:['mechanistic','geneva-single','Contrôler la qualité et l’horaire avant tout calcul.','Check quality and timing before calculation.'],
 F03:['mechanistic','tool-allele','Distinguer score génétique et activité simulée.','Distinguish genetic score from simulated activity.'],
 F04:['mechanistic','tool-allele','Explorer comment une activité modifie la clairance et l’exposition.','Explore how activity changes clearance and exposure.'],
 F05:['phenotype','tool-modifiers','Confronter les interactions possibles aux mesures longitudinales.','Compare possible interactions with longitudinal measurements.'],
 F08:['phenotype','tool-inverse','Tester les mécanismes compatibles avec la même observation.','Test mechanisms compatible with the same observation.'],
 F06:['prepare','tool-resources','Vérifier le périmètre et les sources avant d’interpréter une recommandation.','Check scope and sources before interpreting guidance.'],
 F09:['prepare','tool-resources','Distinguer association, utilité et sources d’aide à la décision.','Distinguish association, utility and decision-support sources.'],
 F07:['prepare','geneva-inflammation','Distinguer utilité du test préemptif et évolution fonctionnelle.','Distinguish utility of preemptive testing from functional change.']
});

// One applied checkpoint per course, independent of the connected Game state.
export const courseCheckpoints=Object.freeze({
 "F01": {
  "q": [
   "Un résultat CYP2D6 indique *2/*4 et trois copies totales, sans attribuer la duplication. Que peut-on conclure ?",
   "A CYP2D6 result reports *2/*4 and three total copies without assigning duplication. What can be concluded?"
  ],
  "correct": 1,
  "a": [
   [
    "Trois copies fonctionnelles",
    "Three functional copies",
    "Le nombre total de copies inclut des copies non fonctionnelles ; il ne donne pas le score d’activité.",
    "Total copy number includes nonfunctional copies; it does not determine activity score."
   ],
   [
    "Deux assignations compatibles à distinguer",
    "Two compatible assignments to distinguish",
    "Avec *2 normal et *4 sans fonction, *2×2/*4 et *2/*4×2 ont des scores différents ; il faut résoudre la duplication.",
    "With normal-function *2 and no-function *4, *2×2/*4 and *2/*4×2 have different scores; duplication must be resolved."
   ],
   [
    "Le phasage est inutile",
    "Phasing is unnecessary",
    "La phase et l’allèle dupliqué déterminent quelles copies contribuent à l’activité prédite.",
    "Phase and the duplicated allele determine which copies contribute to predicted activity."
   ]
  ]
 },
 "F02": {
  "q": [
   "Une région d’intérêt n’a pas une couverture suffisante et le laboratoire signale un no-call. Quelle interprétation est défendable ?",
   "A region has insufficient coverage and the laboratory reports a no-call. Which interpretation is defensible?"
  ],
  "correct": 2,
  "a": [
   [
    "Le variant est absent",
    "The variant is absent",
    "Un no-call n’établit pas l’absence du variant : la mesure est non concluante.",
    "A no-call does not establish absence of the variant: the measurement is inconclusive."
   ],
   [
    "Le variant est présent",
    "The variant is present",
    "Une couverture insuffisante ne fournit pas non plus de preuve positive de présence.",
    "Insufficient coverage does not provide positive evidence of presence either."
   ],
   [
    "Résultat indéterminé pour cette région",
    "Indeterminate result for this region",
    "Conserver l’incertitude et vérifier une méthode validée ou un nouveau prélèvement selon le contexte.",
    "Retain uncertainty and consider a validated method or a new sample as appropriate."
   ]
  ]
 },
 "F03": {
  "q": [
   "Deux échantillons ont une expression ARN CYP identique, mais une activité enzymatique différente. Pourquoi ?",
   "Two samples have identical CYP RNA expression but different enzyme activity. Why?"
  ],
  "correct": 0,
  "a": [
   [
    "Protéine, inhibition et activité spécifique peuvent différer",
    "Protein, inhibition and specific activity may differ",
    "L’ARN n’est qu’un niveau : quantité protéique, fonction et environnement enzymatique influencent aussi l’activité.",
    "RNA is only one level: protein abundance, function and enzyme environment also influence activity."
   ],
   [
    "L’ARN mesure directement la clairance",
    "RNA directly measures clearance",
    "La clairance est un résultat pharmacocinétique dépendant de voies multiples et de la physiologie.",
    "Clearance is a pharmacokinetic outcome dependent on multiple pathways and physiology."
   ],
   [
    "Les deux activités doivent être identiques",
    "Both activities must be identical",
    "Une expression identique n’impose ni traduction ni fonction enzymatique identiques.",
    "Equal expression does not require identical translation or enzyme function."
   ]
  ]
 },
 "F04": {
  "q": [
   "Une inhibition réduit la formation d’un métabolite actif à partir d’une prodrogue. Quel effet est certain dans ce modèle ?",
   "Inhibition reduces formation of an active metabolite from a prodrug. Which effect is certain in this model?"
  ],
  "correct": 1,
  "a": [
   [
    "La réponse clinique augmente toujours",
    "Clinical response always increases",
    "La concentration du parent et la réponse clinique ne suivent pas nécessairement la formation du métabolite actif.",
    "Parent concentration and clinical response do not necessarily track active-metabolite formation."
   ],
   [
    "La voie de formation est réduite",
    "The formation pathway is reduced",
    "La formation diminue par hypothèse ; l’exposition au métabolite dépend aussi de son élimination et des autres voies.",
    "Formation decreases by assumption; metabolite exposure also depends on its elimination and other pathways."
   ],
   [
    "Tous les transporteurs sont inhibés",
    "All transporters are inhibited",
    "Un effet sur une enzyme de formation ne démontre aucun effet sur les transporteurs.",
    "An effect on a formation enzyme does not establish effects on transporters."
   ]
  ]
 },
 "F05": {
  "q": [
   "Dans un modèle où 60 % de la clairance initiale dépend d’une voie, son activité est divisée par deux. Les autres voies restent constantes. Quelle est la clairance relative ?",
   "In a model where 60% of baseline clearance uses one pathway, its activity halves. Other pathways remain constant. What is relative clearance?"
  ],
  "correct": 2,
  "a": [
   [
    "0,50",
    "0.50",
    "Cela divise à tort toute la clairance par deux, y compris les voies non affectées.",
    "This incorrectly halves total clearance, including unaffected pathways."
   ],
   [
    "0,30",
    "0.30",
    "C’est la contribution résiduelle de la voie modifiée, sans les 40 % des autres voies.",
    "This is the residual contribution of the modified pathway, omitting the other 40%."
   ],
   [
    "0,70",
    "0.70",
    "0,60 × 0,50 + 0,40 = 0,70. Le résultat suppose des contributions additives et inchangées hors de cette voie.",
    "0.60 × 0.50 + 0.40 = 0.70. This assumes additive contributions and unchanged other pathways."
   ]
  ]
 },
 "F08": {
  "q": [
   "Une clairance totale de 8 L/h peut résulter de deux combinaisons différentes de voies. Que faut-il pour les distinguer ?",
   "A total clearance of 8 L/h may arise from two different pathway combinations. What is needed to distinguish them?"
  ],
  "correct": 1,
  "a": [
   [
    "Davantage de mesures identiques de la clairance totale",
    "More identical measurements of total clearance",
    "Elles peuvent préciser la clairance totale sans lever l’ambiguïté entre mécanismes.",
    "They may improve precision of total clearance without resolving mechanistic ambiguity."
   ],
   [
    "Une observation indépendante sensible différemment aux voies",
    "An independent observation differently sensitive to the pathways",
    "Une sonde sélective validée ou une autre observation informative peut aider, sous hypothèses explicites, à distinguer les contributions.",
    "A validated selective probe or another informative observation may help distinguish contributions under explicit assumptions."
   ],
   [
    "Une classification génétique certaine à partir de la clairance",
    "A certain genetic classification from clearance",
    "Une clairance totale seule n’identifie pas un génotype ; contexte, voies et mesures doivent être considérés.",
    "Total clearance alone does not identify genotype; context, pathways and measurements must be considered."
   ]
  ]
 },
 "F06": {
  "q": [
   "Une recommandation concerne un couple gène–médicament précis. Peut-on l’appliquer directement à un autre substrat de la même enzyme ?",
   "A recommendation concerns a particular gene–drug pair. Can it be applied directly to another substrate of the same enzyme?"
  ],
  "correct": 0,
  "a": [
   [
    "Non, vérifier le couple et le périmètre exacts",
    "No, check the exact pair and scope",
    "Les voies, preuves et conséquences cliniques peuvent différer ; vérifier source, version et population.",
    "Pathways, evidence and clinical consequences may differ; check source, version and population."
   ],
   [
    "Oui, l’enzyme est la même",
    "Yes, the enzyme is the same",
    "Un métabolisme partagé ne garantit pas la même fraction métabolisée, la même marge thérapeutique ou la même recommandation.",
    "Shared metabolism does not guarantee the same fraction metabolized, therapeutic margin or recommendation."
   ],
   [
    "Oui, si un variant est détecté",
    "Yes, if a variant is detected",
    "La validité analytique du variant ne suffit pas à démontrer l’actionnabilité de ce nouveau couple.",
    "Analytical validity of a variant does not establish actionability for the new pair."
   ]
  ]
 },
 "F09": {
  "q": [
   "Un test identifie correctement un variant associé à l’exposition. Cela démontre-t-il à lui seul l’utilité d’une stratégie de prescription ?",
   "A test accurately identifies a variant associated with exposure. Does this alone demonstrate utility of a prescribing strategy?"
  ],
  "correct": 2,
  "a": [
   [
    "Oui, le test est analytiquement valide",
    "Yes, the test is analytically valid",
    "La validité analytique porte sur la mesure ; elle n’établit pas le bénéfice de la décision qui suit.",
    "Analytical validity concerns measurement; it does not establish benefit from the subsequent decision."
   ],
   [
    "Oui, une association suffit",
    "Yes, association is sufficient",
    "Une association à l’exposition ne prouve pas une amélioration des résultats avec une stratégie guidée.",
    "Association with exposure does not prove improved outcomes under a guided strategy."
   ],
   [
    "Non, évaluer la stratégie dans son contexte",
    "No, evaluate the strategy in context",
    "L’utilité dépend de la décision, des comparateurs, des bénéfices, des risques et des preuves disponibles.",
    "Utility depends on the decision, comparators, benefits, harms and available evidence."
   ]
  ]
 },
 "F07": {
  "q": [
   "Un passeport contient un résultat génétique ancien et le patient commence un inhibiteur. Quelle information doit être réévaluée ?",
   "A passport contains an older genetic result and the patient starts an inhibitor. What information should be reassessed?"
  ],
  "correct": 1,
  "a": [
   [
    "Le génotype change nécessairement",
    "The genotype necessarily changes",
    "L’introduction d’un inhibiteur modifie potentiellement l’activité, non la séquence germinale.",
    "Starting an inhibitor may change activity, not the germline sequence."
   ],
   [
    "Le contexte fonctionnel et la portée de l’interprétation",
    "The functional context and scope of interpretation",
    "Dater le traitement, vérifier les interactions et la version de l’interprétation ; conserver le résultat génétique d’origine.",
    "Date the medication, check interactions and interpretation version; retain the original genetic result."
   ],
   [
    "Aucune : le passeport est définitif",
    "None: the passport is final",
    "Une information génétique durable ne fige ni les traitements ni les connaissances ni l’activité enzymatique.",
    "Lasting genetic information does not freeze treatment, knowledge or enzyme activity."
   ]
  ]
 }
});
const courseAnswers=Object.create(null);
export function courseCheckpointFeedback(id,locale,index){const q=courseCheckpoints[id];if(!q||!['fr','en'].includes(locale)||!Number.isInteger(index)||index<0||index>=q.a.length)throw Error('Invalid checkpoint answer');const l=locale==='fr'?0:1;return {correct:index===q.correct,text:q.a[index][l+2]};}
function mountCourseCheckpoint(parent,id,locale){const q=courseCheckpoints[id],l=locale==='fr'?0:1;const box=document.createElement('section');box.dataset.courseCheckpoint=id;box.className='pgx-course-plan';box.innerHTML=`<h2>${l?'Check your reasoning':'Vérifiez votre raisonnement'}</h2><p>${q.q[l]}</p><div role="group" aria-label="${l?'Choose an answer':'Choisir une réponse'}" style="display:grid;gap:8px">${q.a.map((a,i)=>`<button type="button" class="ex-action" data-course-answer="${i}" aria-pressed="false" style="min-height:44px;text-align:left;white-space:normal">${a[l]}</button>`).join('')}</div><p class="ex-feedback" role="status" aria-live="polite" data-course-feedback hidden></p><button type="button" data-course-reset class="ex-action">${l?'Reset this question':'Réinitialiser la question'}</button>`;parent.append(box);const buttons=[...box.querySelectorAll('[data-course-answer]')],feedback=box.querySelector('[data-course-feedback]');function sync(){const selected=courseAnswers[id];buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));feedback.hidden=selected===undefined;if(selected===undefined){feedback.textContent='';feedback.dataset.state='';return;}const f=courseCheckpointFeedback(id,locale,selected);feedback.dataset.state=f.correct?'correct':'retry';feedback.textContent=(f.correct?(l?'Correct. ':'Correct. '):(l?'Review. ':'À revoir. '))+f.text;}buttons.forEach((b,i)=>b.onclick=()=>{courseAnswers[id]=i;sync()});box.querySelector('[data-course-reset]').onclick=()=>{delete courseAnswers[id];sync();buttons[0].focus()};sync();}
const mirrorSections={game:'game',practice:'practice',tools:'tools',explore:'explore',resources:'resources',learn:'chapters','chapter-index':'chapters',hero:'home',map:'home'};
const mirrorCourseOwners={'foundations-module':'F01','inheritance-course':'F01','phase-module':'F01','assay-course':'F02','omics-pgx-course':'F03','gene-course':'F04','enzyme-module':'F04','tissue-course':'F04','phenoconversion-course':'F05','consensus-course':'F06','action-course':'F09','passport-course':'F07','tdm-course':'F08','basal-course':'F08'};
export function pgxRouteHref(page,locale,anchor='',depth=0){if(!Object.hasOwn(mirrorRoutes,page)||!['fr','en'].includes(locale)||![0,1,2].includes(depth))throw new Error('Invalid route');return ('../'.repeat(depth)||'./')+mirrorRoutes[page]+'?lang='+locale+(anchor?'#'+encodeURIComponent(anchor):'');}
const mEl=id=>document.getElementById(id);
const mText=(locale,fr,en)=>locale==='fr'?fr:en;
const mPage=()=>document.body.dataset.page||'fixture';
const mDepth=()=>Number(document.body.dataset.depth||0);
const mLocale=()=>document.documentElement.lang==='en'?'en':'fr';
const mHref=(page,anchor='')=>pgxRouteHref(page,mLocale(),anchor,mDepth());
const mIcon=()=>'<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const mLabel=(page,locale)=>{const s=mirrorSpaces.find(x=>x[0]===page);return s?s[locale==='fr'?1:2]:mText(locale,page==='resources'?'Ressources':page==='news'?'Actualités':'Accueil',page==='resources'?'Resources':page==='news'?'Updates':'Home')};
function mLink(page,label,anchor='',cls=''){return `<a class="${cls}" href="${mHref(page,anchor)}">${label}</a>`}
function mHeader(title,lede,kicker='PGx EXPLAIN'){return `<div class="mirror-page-head"><p class="eyebrow">${kicker}</p><h1>${title}</h1><p class="mirror-lede">${lede}</p></div>`;}
function mCard(title,desc,href,label,meta=''){return `<a class="mirror-card" href="${href}">${meta?`<span class="mirror-meta">${meta}</span>`:''}<h3>${title}</h3><p>${desc}</p><span class="mirror-card-link">${label} ${mIcon()}</span></a>`;}
function mCourseCards(locale,items){const fr=locale==='fr';return items.map(c=>mCard(c[fr?2:3],c[fr?4:5],mHref(c[0]),fr?'Ouvrir le cours':'Open course',c[0])).join('');}
function mHome(locale){const fr=locale==='fr';const tracks=[
 {label:['Fondements','Foundations'],title:['Du variant à la fonction','From variant to function'],ids:['F01','F02','F03']},
 {label:['Mécanismes','Mechanisms'],title:['Enzymes, transporteurs et exposition','Enzymes, transporters and exposure'],ids:['F04','F05','F08']},
 {label:['Applications et interprétation','Applications and interpretation'],title:['Du résultat à la décision','From results to decisions'],ids:['F06','F09','F07']}
 ].map(g=>({...g,items:g.ids.map(id=>{const c=mirrorChapters.find(x=>x[0]===id);return {id,title:[c[2],c[3]],description:[c[4],c[5]]};})}));
 return mirrorHome({base:'/pgx/',brand:'PGx',lang:locale,eyebrow:['PHARMACOGÉNÉTIQUE INTERACTIVE','INTERACTIVE PHARMACOGENETICS'],title:['Comprendre la','Understand'],highlight:['pharmacogénétique','pharmacogenetics'],suffix:['— de l’ADN à la réponse','— from DNA to response'],description:['Des variants et diplotypes aux enzymes, aux interactions, à l’exposition et à l’actionnabilité. Apprendre en manipulant des modèles et en interprétant des résultats publiés.','From variants and diplotypes to enzymes, interactions, exposure and actionability. Learn by manipulating models and interpreting published results.'],disclaimer:['Exemples pédagogiques, sans interprétation individuelle ni valeur de prescription.','Educational examples, not individual interpretation or prescribing advice.'],news:{date:'2026-11-30',title:['PGx Game : du laboratoire à la PK','PGx Game: from laboratory to PK']},game:{title:['Du laboratoire à la pharmacologie','From laboratory to pharmacology'],description:['Trois dossiers suivis : CYP2D6 du compte rendu aux concentrations, phénoconversion longitudinale et interprétation de PREPARE.','Three connected cases: CYP2D6 from report to concentrations, longitudinal phenoconversion and interpretation of PREPARE.']},tracks});
}
function mAdaptHome(shell,locale){const fr=locale==='fr';shell.querySelector('.mirror-news time').textContent=fr?'29 novembre 2026':'29 November 2026';for(const a of shell.querySelectorAll('.mirror-track')){const id=a.getAttribute('href').split('#').at(-1);if(mirrorChapters.some(c=>c[0]===id))a.href=mHref(id);}
 shell.querySelector('.mirror-cta').insertAdjacentHTML('beforeend',mLink('F01',fr?'Commencer par les bases':'Start with the essentials','','mirror-btn mirror-outline'));
 shell.querySelector('[data-mirror="game-feature"]').insertAdjacentHTML('afterend',`<section class="mirror-feature" data-mirror="beginner-feature"><div><p class="mirror-eyebrow">${fr?'COMMENCER ICI · LES BASES':'START HERE · ESSENTIALS'}</p><h2>${fr?'Du variant au phénotype':'From variant to phenotype'}</h2><p>${fr?'Commencez par la transmission, la lecture des résultats et les mécanismes biologiques.':'Start with inheritance, interpretation of results and biological mechanisms.'}</p></div>${mLink('F01',fr?'Découvrir le cours':'Open the course','','mirror-btn mirror-primary')}</section>`);
 shell.querySelector('[data-mirror="objectives"]').insertAdjacentHTML('afterend',`<div class="mirror-resource-band"><div><h2>${fr?'Références et ressources':'References and resources'}</h2><p>${fr?'Publications, recommandations et documentation. Les modèles fictifs sont distingués des données agrégées publiées.':'Papers, guidelines and documentation. Fictional models are distinguished from published aggregate data.'}</p></div>${mLink('resources',fr?'Voir les ressources':'View resources','','mirror-btn mirror-outline')}</div>`);
 shell.insertAdjacentHTML('beforeend',`<details class="mirror-outline-list"><summary>${fr?'Sommaire des neuf chapitres':'Outline of the nine chapters'}</summary><ol>${mirrorChapters.map(c=>`<li>${mLink(c[0],c[fr?2:3])}</li>`).join('')}</ol></details>`);
}
function mCatalog(locale){const fr=locale==='fr';return mHeader(fr?'Cours de pharmacogénétique':'Pharmacogenetics courses',fr?'Neuf cours dans une progression recommandée : fondements biologiques, mécanismes pharmacologiques, puis interprétation clinique. Chaque cours reste accessible indépendamment.':'Nine courses in a recommended sequence: biological foundations, pharmacological mechanisms, then clinical interpretation. Each course remains accessible independently.',fr?'COURS':'COURSES')+`<label class="mirror-search-label" for="chapter-search">${fr?'Rechercher un cours':'Search courses'}</label><input id="chapter-search" type="search" placeholder="${fr?'Gènes, méthodes, phénoconversion…':'Genes, methods, phenoconversion…'}"><p id="chapter-search-count" role="status"></p><div id="mirror-courses" class="mirror-grid">${mCourseCards(locale,recommendedCourseOrder.map(id=>mirrorChapters.find(c=>c[0]===id)))}</div>`;}
// Group the existing teaching fragments without copying or rewriting scientific statements.
function mWrap(parent,id,nodes){const box=document.createElement('div');box.id=id;box.className='mirror-content-block';parent.insertBefore(box,nodes[0]);nodes.forEach(n=>box.append(n));return box;}
function mGroupCourses(){const learn=mEl('learn'),foundation=mEl('foundations-module');if(!learn||!foundation||mEl('phenoconversion-course'))return;
 const f=[...foundation.children],start=f.findIndex(n=>n.id==='assay-course'),mid=f.findIndex(n=>n.id==='consensus-course'),end=f.findIndex(n=>n.id==='passport-course');if(start!==4||mid<start||end<mid)throw Error('Course fragment inventory changed');
 const courseNodes=[...learn.children];const first=courseNodes.indexOf(foundation)+1,last=courseNodes.findIndex(n=>n.id==='inheritance-course');mWrap(learn,'phenoconversion-course',courseNodes.slice(first,last));
 const tdm=mEl('tdm-course');const basal=tdm.previousElementSibling.previousElementSibling;mWrap(learn,'basal-course',[basal,basal.nextElementSibling]);
 for(const [a,b,id] of [[start,mid,'method-course-block'],[mid,end,'consensus-course-block'],[end,f.length,'passport-course-block']]){const wrap=mWrap(foundation,id,f.slice(a,b));learn.append(wrap);}
 const tdmP=tdm.nextElementSibling;const wrap=mWrap(learn,'tdm-course-block',[tdm,tdmP]);
 mirrorCourseOwners['method-course-block']='F02';mirrorCourseOwners['consensus-course-block']='F06';mirrorCourseOwners['passport-course-block']='F07';mirrorCourseOwners[wrap.id]='F08';
}
const mActivityBases={game:'interaction-game',practice:'basic-practice',explore:'exposure-illustration'};
function mGroupActivity(section){const parent=mEl(section),id=mActivityBases[section];if(!parent||!id||mEl(id))return;const nodes=[...parent.children],start=nodes.findIndex((n,i)=>i>1&&n.id&&n.tagName==='DIV'&& (n.classList.contains('notice')||['mission-extra','practice-extra'].includes(n.id)));if(start<0)throw Error('Activity inventory changed '+section);mWrap(parent,id,nodes.slice(1,start));nodes[0].hidden=true;}
function mOwner(id){if(/^(tool-(allele|modifiers|ratio|inverse|legacy|resources)|geneva-(single|pgp|auc|pgp-auc|inflammation))$/.test(id))return 'tools';if(['case-mechanistic','case-phenotype','case-prepare'].includes(id))return 'game';if(id.startsWith('journey-'))return 'practice';if(id==='pgx-guided-game'||id==='pgx-guided-practice')return 'practice';if(id==='main')return mPage();if(Object.hasOwn(mirrorSections,id))return mirrorSections[id];if(mirrorCourseOwners[id])return mirrorCourseOwners[id];const el=mEl(id);if(!el)return null;const chapter=el.closest('#learn');if(chapter){for(let n=el;n&&n!==chapter;n=n.parentElement){if(mirrorCourseOwners[n.id])return mirrorCourseOwners[n.id];}return 'chapters';}const root=el.closest('main > section');return root?mirrorSections[root.id]||null:null;}
function mRewrite(){if(mPage()==='fixture')return;for(const a of document.querySelectorAll('a[href^="#"]')){const id=a.getAttribute('href').slice(1);if(id==='main')continue;const owner=mOwner(id);if(!owner||owner===mPage())continue;if(id==='learn'&&a.closest('#interaction-game')){a.href=mHref('F05');continue;}if(id==='explore'&&a.closest('#tools')){a.href=mHref('explore','exposure-illustration');continue;}if(id==='tools'&&a.closest('#explore')){a.href=mHref('tools','tool-legacy');continue;}a.href=mHref(owner,Object.hasOwn(mirrorSections,id)?'':id);}}
function mPrepareExercises(){mGroupActivity('game');mGroupActivity('practice');for(const n of [...mEl('game').children])if(n.tagName==='DIV'&&n.id&&!['game-catalog','pgx-connected-game'].includes(n.id))mEl('practice').append(n);}
const practiceGoals={"inheritance-practice":["Distinguer diplotype, phase et nombre de copies avant d’interpréter un résultat.","Distinguish diplotype, phase and copy number before interpreting a result."],"foundations-practice":["Identifier les limites analytiques avant de conclure sur un variant.","Identify analytical limitations before drawing a conclusion about a variant."],"omics-pgx-practice":["Relier les niveaux moléculaires sans assimiler expression et activité.","Connect molecular levels without equating expression with activity."],"gene-practice":["Distinguer les effets des enzymes et des transporteurs sur l’exposition.","Distinguish enzyme and transporter effects on exposure."],"induction-practice":["Raisonner sur les modifications de clairance lors d’une interaction.","Reason about clearance changes during an interaction."],"consensus-practice":["Distinguer recommandation professionnelle et résultat analytique.","Distinguish professional guidance from an analytical result."],"action-practice":["Distinguer validité et utilité clinique d’un test.","Distinguish test validity from clinical utility."],"passport-practice":["Distinguer information génétique durable et contexte fonctionnel évolutif.","Distinguish lasting genetic information from changing functional context."],"phenotype-practice":["Comparer des expositions identiques et tester ce qu’une sonde peut identifier.","Compare identical exposures and test what a probe can identify."]};
function mActivitySelect(section,locale){const parent=mEl(section);if(section==='game'){const active=location.hash.slice(1),owner=mOwner(active);if(active&&owner==='practice'){location.replace(mHref('practice',active==='pgx-guided-game'?'':active));return;}let host=mEl('pgx-connected-game');if(!host){host=document.createElement('div');host.id='pgx-connected-game';parent.append(host);}for(const n of parent.children)n.hidden=n!==host;mountConnectedCases(host,locale,active);return;}mGroupActivity(section);const fr=locale==='fr',modules=[...parent.children].filter(n=>n.id&&n.tagName==='DIV'&&n.id!==section+'-catalog');let active=location.hash.slice(1);let chosen=modules.find(n=>n.id===active||n.contains(mEl(active)));for(const n of modules)n.hidden=Boolean(!chosen||n!==chosen);const base=mActivityBases[section];const title=n=>n.querySelector('h2,h3,h4')?.textContent||n.id;const catalog=document.createElement('div');catalog.id=section+'-catalog';catalog.className='mirror-activity-catalog';mEl(catalog.id)?.remove();catalog.innerHTML=chosen?`<p>${mLink(section,'← '+(fr?'Tous les '+(section==='game'?'parcours':section==='practice'?'exercices':'modules'):'All '+(section==='game'?'journeys':section==='practice'?'exercises':'modules')))}</p>`:`<div class="mirror-grid">${modules.map(n=>mCard(n.id===base?({game:fr?'Une interaction sans changement d’ADN':'An interaction without a DNA change',practice:fr?'Exercices fondamentaux':'Foundational practice',explore:fr?'Concentration et exposition':'Concentration and exposure'}[section]):title(n),(section==='practice'&&practiceGoals[n.id]?practiceGoals[n.id][fr?0:1]:fr?'Activité interactive et explications.':'Interactive activity and explanations.'),mHref(section,n.id),fr?'Ouvrir':'Open')).join('')}</div>`;parent.insertBefore(catalog,parent.firstChild);if(section==='practice'){let host=mEl('pgx-guided-practice');if(!host){host=document.createElement('div');host.id='pgx-guided-practice';mEl('mirror-content').append(host);}host.hidden=Boolean(chosen);if(!chosen){mountJourneys(host,locale,active);const guided=active.startsWith('journey-');catalog.hidden=guided;if(!guided){const details=document.createElement('details');details.className='pgx-legacy-catalog';const summary=document.createElement('summary');summary.textContent=fr?'Autres exercices indépendants':'Other independent exercises';details.append(summary,...catalog.childNodes);catalog.append(details);}}}}
let mUnwire, mOutside;
function mSetupSharedHeader(locale,{keepOpen=false,focus=''}={}){
 const host=mEl('mirror-header-host'),fr=locale==='fr';document.querySelector('header:not(.mirror-header)').hidden=true;mEl('skip').hidden=true;
 if(mUnwire)mUnwire();if(mOutside)document.removeEventListener('click',mOutside);
 host.innerHTML=mirrorHeader({base:'/pgx/',brand:'PGx',mark:'Pg',lang:locale,theme:mEl('theme').value,active:mPage().startsWith('F')||mPage()==='chapters'?'learn':mPage(),ecosystem:ecosystemRegistryMirror});
 host.querySelector('.mirror-skip').setAttribute('href','#main');host.querySelector('.mirror-logo').href=mHref('home');
 const burger=host.querySelector('.mirror-burger'),nav=host.querySelector('#mirror-nav');burger.setAttribute('aria-label',fr?'Menu de navigation':'Navigation menu');
 for(const a of nav.querySelectorAll('[data-mirror-link]')){const key=a.dataset.mirrorLink;if(a.getAttribute('href').startsWith('/pgx/'))a.href=mHref(key==='learn'?'chapters':key);if(key==='game')a.textContent='PGx Game';}
 const reopen=()=>{if(keepOpen){nav.classList.add('open');burger.setAttribute('aria-expanded','true');}if(focus)host.querySelector(focus)?.focus();};reopen();
 mUnwire=wireMirrorHeader(host,{onLanguage:next=>{if(next===mLocale())return;const wasOpen=burger.getAttribute('aria-expanded')==='true';const input=mEl('lang');input.value=next;input.dispatchEvent(new Event('change'));const n=mEl('mirror-header-host');if(wasOpen){n.querySelector('#mirror-nav').classList.add('open');n.querySelector('.mirror-burger').setAttribute('aria-expanded','true');}n.querySelector(`[data-mirror-language="${next}"]`)?.focus();},onTheme:next=>{const wasOpen=burger.getAttribute('aria-expanded')==='true';const select=mEl('theme');select.value=next;select.dispatchEvent(new Event('change'));mSetupSharedHeader(locale,{keepOpen:wasOpen,focus:'.mirror-theme'});}});
 mOutside=e=>{if(!e.composedPath().includes(host)){nav.querySelectorAll('details[open]').forEach(x=>x.open=false);nav.classList.remove('open');burger.setAttribute('aria-expanded','false');}};document.addEventListener('click',mOutside);
}
let mObserver, mReady=false;
export function mirrorBeginRender(){mReady=false;}
export function mirrorEditorialOnly(){return ['chapters','news'].includes(mPage())||mPage()==='home'&&['','#main'].includes(location.hash);}
export function mirrorAfterQuizzes(locale){if(mPage()==='fixture'||!mReady)return;if(['game','practice'].includes(mPage())){mPrepareExercises();mActivitySelect(mPage(),locale);}mRewrite();}
export function renderMirror(locale){const page=mPage();if(page==='fixture')return;const fr=locale==='fr';if(!mirrorEditorialOnly()){mGroupCourses();for(const section of ['game','practice','explore'])mGroupActivity(section);mPrepareExercises();}
 // The old root fragments are preserved by redirecting legacy bookmarks to the owning page.
 const hash=location.hash.slice(1);const owner=hash&&mOwner(hash);if(page==='home'&&owner&&owner!=='home'&&hash!=='main'){location.replace(mHref(owner,hash==='tools'?'tool-legacy':Object.hasOwn(mirrorSections,hash)?'':hash));return;}
 const shell=mEl('mirror-content');shell.hidden=false;for(const id of ['hero','map','chapter-index','game','learn','practice','tools','explore','resources'])mEl(id).hidden=true;
 mSetupSharedHeader(locale);
 if(page==='home'){shell.innerHTML=mHome(locale);mAdaptHome(shell,locale);}
 else if(page==='chapters'){shell.innerHTML=mCatalog(locale);const input=mEl('chapter-search');input.oninput=()=>{const q=input.value.trim().toLocaleLowerCase(locale);const matches=recommendedCourseOrder.map(id=>mirrorChapters.find(c=>c[0]===id)).filter(c=>[c[0],c[fr?2:3],c[fr?4:5]].join(' ').toLocaleLowerCase(locale).includes(q));mEl('mirror-courses').innerHTML=mCourseCards(locale,matches);mEl('chapter-search-count').textContent=matches.length+' '+(fr?'cours':'courses');};}
 else if(page.startsWith('F')){const c=mirrorChapters.find(x=>x[0]===page);if(!c)throw Error('Unknown chapter');shell.innerHTML=`<p class="mirror-breadcrumb">${mLink('home',fr?'Accueil':'Home')} / ${mLink('chapters',fr?'Cours':'Courses')} / ${c[0]}</p>`+mHeader(c[fr?2:3],c[fr?4:5],(fr?'COURS':'COURSE')+' · '+c[0])+`<div class="pgx-course-plan"><span class="mirror-meta">${fr?'PROGRESSION CONSEILLÉE':'RECOMMENDED PROGRESSION'} · ${recommendedCourseOrder.indexOf(page)+1}/9</span><h2>${fr?'À la fin de ce cours':'By the end of this course'}</h2><ul>${courseGoals[page].map(x=>`<li>${x[fr?0:1]}</li>`).join('')}</ul><div class="pgx-course-neighbours">${recommendedCourseOrder.indexOf(page)>0?mLink(recommendedCourseOrder[recommendedCourseOrder.indexOf(page)-1],fr?'← Cours précédent':'← Previous course'):'<span></span>'}${recommendedCourseOrder.indexOf(page)<8?mLink(recommendedCourseOrder[recommendedCourseOrder.indexOf(page)+1],fr?'Cours suivant →':'Next course →'):mLink('game',fr?'Mettre en pratique →':'Apply your knowledge →')}</div></div><div class="mirror-course-actions">${mLink('game',fr?'Parcours Game associé':'Related Game journey','case-'+courseBridges[page][0],'mirror-btn mirror-outline')}${mLink('practice',fr?'Exercice associé':'Related exercise',c[8],'mirror-btn mirror-outline')}${mLink('explore',fr?'Illustration associée':'Related illustration',c[9],'mirror-btn mirror-outline')}${mLink('tools',fr?'Outil associé':'Related tool',courseBridges[page][1],'mirror-btn mirror-outline')}</div><p class="pgx-note" data-course-bridge>${courseBridges[page][fr?2:3]}</p>`;const learn=mEl('learn');learn.hidden=false;learn.querySelector('[data-course-checkpoint]')?.remove();for(const n of learn.children)n.hidden=mirrorCourseOwners[n.id]!==page;mountCourseCheckpoint(learn,page,locale);}
 else if(page==='news')shell.innerHTML=mHeader(fr?'Actualités':'Updates',fr?'Historique éditorial de PGx Explain.':'PGx Explain editorial history.')+`<article class="mirror-news-entry"><time datetime="2026-11-30">${fr?'30 novembre 2026':'30 November 2026'}</time><h2>${fr?'Dossier CYP2D6 : du laboratoire à la PK':'CYP2D6 report: from laboratory to PK'}</h2><p>${fr?'Phase et copies, modèles d’inhibition, concentrations simulées et prédiction réservée.':'Phase and copies, inhibition models, simulated concentrations and held-out prediction.'}</p>${mLink('game',fr?'Ouvrir le dossier':'Open the case','case-mechanistic')}</article>`+`<article class="mirror-news-entry"><time datetime="2026-11-29">${fr?'29 novembre 2026':'29 November 2026'}</time><h2>${fr?'PGx Game et ateliers v0.3':'PGx Game and workshops v0.3'}</h2><p>${fr?'Deux dossiers suivis en 14 étapes, vingt activités reclassées en exercices, résultats publiés de phénotypage et quatre ateliers natifs. L’API ClinPGx n’est pas encore intégrée.':'Two connected cases in 14 stages, twenty activities reclassified as exercises, published phenotyping results and four native workshops. The ClinPGx API is not yet integrated.'}</p>${mLink('game',fr?'Découvrir le Game':'Discover the Game')} · ${mLink('tools',fr?'Découvrir les outils':'Discover the tools')}</article>`+`<article class="mirror-news-entry"><time datetime="2026-11-29">${fr?'29 novembre 2026':'29 November 2026'}</time><h2>${fr?'Première édition pédagogique':'First educational edition'}</h2><p>${fr?'Neuf chapitres, cinq espaces pédagogiques et des activités basées sur des simulations fictives et des études publiées. Les fréquences populationnelles, les cas longitudinaux cliniques et les loci complexes restent à approfondir. Relecture scientifique indépendante en attente.':'Nine chapters, five learning spaces and activities based on fictional simulations and published studies. Population frequencies, clinical longitudinal cases and complex loci remain to be developed. Independent scientific review pending.'}</p></article>`;
 else{const titles={game:fr?'PGx Game':'PGx Game',practice:fr?'Exercices':'Exercises',tools:fr?'Outils':'Tools',explore:fr?'Illustrations interactives':'Interactive illustrations',resources:fr?'Ressources et références':'Resources and references'};const intros={game:fr?'Trois enquêtes scientifiques continues : du compte rendu au modèle pharmacologique, puis au rapport.':'Three connected scientific investigations: from laboratory report to pharmacological model and report.',practice:fr?'Entraînez-vous par thème, indépendamment du Game.':'Practice by topic, independently of the Game.',tools:fr?'Quatre ateliers documentés pour explorer la génétique, les modificateurs, le phénotypage et la PK.':'Four documented workshops exploring genetics, modifiers, phenotyping and PK.',explore:fr?'Choisissez un modèle pour explorer les mécanismes et leurs limites.':'Choose a model to explore mechanisms and their limitations.',resources:fr?'Références scientifiques et liens vers les autres plateformes.':'Scientific references and links to the other platforms.'};shell.innerHTML=`<p class="mirror-breadcrumb">${mLink('home',fr?'Accueil':'Home')} / ${titles[page]}</p>`+mHeader(titles[page],intros[page]);mEl(page).hidden=false;if(mActivityBases[page])mActivitySelect(page,locale);if(page==='tools'){const host=document.createElement('div');host.id='pgx-native-tools';const legacy=mEl('tools');mEl('pgx-native-tools')?.remove();shell.append(host);let resources=false;for(const child of legacy.children){if(child.tagName==='H3')resources=true;if(resources)child.dataset.toolResource='true';}mountTools(host,locale,location.hash);}}
 document.title=(page==='home'?'PGx Explain':shell.querySelector('h1')?.textContent+' — PGx Explain');
 document.body.dataset.ready='true';document.querySelector('meta[name=description]').content=document.title;mReady=true;mRewrite();if(!mObserver){mObserver=new MutationObserver(()=>{mRewrite();});mObserver.observe(document.body,{childList:true,subtree:true});window.addEventListener('hashchange',()=>{if(mActivityBases[mPage()])mActivitySelect(mPage(),mLocale());if(mPage()==='tools'&&mEl('pgx-native-tools'))mountTools(mEl('pgx-native-tools'),mLocale(),location.hash);mRewrite();if(mPage()==='game'&&location.hash.startsWith('#case-'))mEl('pgx-connected-game')?.scrollIntoView();if(mPage()==='practice'&&location.hash.startsWith('#journey-'))mEl('pgx-guided-practice')?.scrollIntoView();const target=mEl(location.hash.slice(1));if(target&&!target.closest('[hidden]'))target.scrollIntoView();});}
}
export function mirrorShowExposure(){if(mPage()==='fixture'){location.hash='explore';mEl('plot-heading').focus();return;}location.href=mHref('explore','exposure-illustration');}
export function mirrorReadState(fallback){if(mPage()==='fixture')return fallback;try{const v=JSON.parse(sessionStorage.getItem('pgx-toy-state'));if(v&&[0,1,2,3].includes(v.score)&&Number.isFinite(v.modifier)&&v.modifier>=0&&v.modifier<=1&&Number.isFinite(v.fm)&&v.fm>=0&&v.fm<=.95)return {score:v.score,modifier:v.modifier,fm:v.fm};}catch{}return fallback;}
export function mirrorSaveState(state){if(mPage()!=='fixture')try{sessionStorage.setItem('pgx-toy-state',JSON.stringify(state));}catch{}}
