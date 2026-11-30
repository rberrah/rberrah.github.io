import {mirrorHeader,mirrorHome,mirrorHref,MIRROR_ROUTES,wireMirrorHeader} from '../vendor/explain-core/mirror.mjs';
import {ECOSYSTEM} from './ecosystem.mjs';
export const AIH_BASE='/aih/';
export const AIH_LESSONS=[
 ['clinical-target','Définir la cible','Define the target'],['clinical-fit','Régression logistique','Logistic regression'],['clinical-split','Partitionner les données','Data splitting'],['clinical-roc','Discrimination et ROC','Discrimination and ROC'],['clinical-calibration','Calibration','Calibration'],['clinical-generalization','Généralisation','Generalization'],['regression-lab','Optimisation et régularisation','Optimization and regularization'],['selection-module','Sélection de modèle','Model selection'],['ensemble-module','Arbres et ensembles','Trees and ensembles'],['validation-module','Validation avancée','Advanced validation'],['calibration-audit','Audit de calibration','Calibration audit'],['split-audit','Validation temporelle et données manquantes','Temporal validation and missing data'],['pmx-bridges','SVM et attention','SVM and attention'],['neural-module','Réseaux neuronaux','Neural networks'],['interpretation-course','Interpréter les résultats','Interpret results'],['importance-module','Interprétabilité','Interpretability'],['causal-module','Inférence causale','Causal inference'],['causal-paths','Colliders et médiation','Colliders and mediation'],['symbolic-module','Régression symbolique','Symbolic regression'],['unsupervised-module','PCA et clustering','PCA and clustering'],['rmt-module','Théorie des matrices aléatoires','Random matrix theory']
];
const lessons=new Map(AIH_LESSONS.map(([id,fr,en])=>[id,[fr,en]]));
const loc=(pair,lang)=>pair[lang==='en'?1:0];
const navPages=Object.keys(MIRROR_ROUTES);
export const AIH_TOOLS=['clinical-prediction','selection-module','ensemble-module','calibration-audit','split-audit','pmx-bridges','neural-module','importance-module','causal-module','causal-paths','symbolic-module','unsupervised-module','rmt-module'];
export const AIH_LABS=[...AIH_TOOLS,'repeated-lab','regression-lab','validation-module'];
export function aihRoute(path,hash=''){
 const old=hash.replace(/^#/,'').split('/');if(old.length===1&&['tools','explore'].includes(old[0]))return {page:old[0],section:'clinical-prediction'};if(old.length===1&&[...navPages,'game-interpret','game-comparison','game-development'].includes(old[0]))return {page:old[0],section:null};
 if(old.length===2&&old[0]==='learn'&&lessons.has(old[1]))return {page:'learn',section:old[1]};
 const rest=path.startsWith(AIH_BASE)?path.slice(AIH_BASE.length).replace(/\/$/,''):null;
 if(rest===null)return {page:'home',section:null};
 if(rest==='game/interpretation')return {page:'game-interpret',section:null};
 if(rest==='game/comparison')return {page:'game-comparison',section:null};
 if(rest==='game/development')return {page:'game-development',section:null};
 const [first,section,...extra]=rest.split('/');
 const page=navPages.find(k=>MIRROR_ROUTES[k].replace(/\/$/,'')===first);
 if(!page||extra.length)return {page:'home',section:null};
 if(page==='learn'&&lessons.has(section))return {page,section};
 if(page==='learn'&&!section&&old.length===1&&lessons.has(old[0]))return {page,section:old[0]};
 if((page==='tools'&&AIH_TOOLS.includes(section))||(page==='explore'&&AIH_LABS.includes(section)))return {page,section};
 return section?{page:'home',section:null}:{page,section:null};
}
export function aihHref(route,lang){
 if(!['fr','en'].includes(lang))throw Error('Invalid language');
 if(route.page==='game-interpret')return AIH_BASE+'game/interpretation/?lang='+lang;
 if(route.page==='game-comparison')return AIH_BASE+'game/comparison/?lang='+lang;
 if(route.page==='game-development')return AIH_BASE+'game/development/?lang='+lang;
 if(route.section){if(!((route.page==='learn'&&lessons.has(route.section))||(route.page==='tools'&&AIH_TOOLS.includes(route.section))||(route.page==='explore'&&AIH_LABS.includes(route.section))))throw Error('Invalid section');return AIH_BASE+MIRROR_ROUTES[route.page]+route.section+'/?lang='+lang}
 return mirrorHref(AIH_BASE,route.page,lang);
}
export function aihLegacy(hash,lang){const r=aihRoute(AIH_BASE,hash);return hash==='#home'||r.page!=='home'?aihHref(r,lang):null}
export function aihPaths(){return [...navPages.map(k=>MIRROR_ROUTES[k]),'game/interpretation/','game/comparison/','game/development/',...AIH_LESSONS.map(([id])=>'chapitres/'+id+'/'),...AIH_TOOLS.map(id=>'outils/'+id+'/'),...AIH_LABS.map(id=>'laboratoires/'+id+'/')]}
export function aihTitle(id,lang){return loc(lessons.get(id)??(id==='repeated-lab'?['Patients répétés','Repeated patients']:['Prédiction clinique','Clinical prediction']),lang)}
const groups=[
 [['Apprendre','Learn'],['Fondations de la prédiction','Prediction foundations'],AIH_LESSONS.slice(0,7).map(x=>x[0])],
 [['Modéliser','Model'],['Construire les modèles','Build models'],['selection-module','ensemble-module','pmx-bridges','neural-module','symbolic-module','unsupervised-module']],
 [['Appliquer','Apply'],['Évaluer et interpréter','Evaluate and interpret'],['validation-module','split-audit','interpretation-course','importance-module','causal-module','causal-paths']],
 [['Consulter','Reference'],['Méthodes de référence','Reference methods'],['calibration-audit','rmt-module']]
];
const tracks=groups.map(([label,title,ids])=>({label,title,items:ids.map(id=>({id,title:lessons.get(id),description:['Cours et expérience associée','Lesson and related experiment']}))}));
export function aihHeader(lang,theme,active){return mirrorHeader({base:AIH_BASE,brand:'AIH',mark:'Ai',lang,theme,active:['game-interpret','game-comparison','game-development'].includes(active)?'game':active,ecosystem:ECOSYSTEM})}
export {wireMirrorHeader};
export function aihHome(lang){const html=mirrorHome({base:AIH_BASE,brand:'AIH',lang,eyebrow:['INTELLIGENCE ARTIFICIELLE EN SANTÉ','ARTIFICIAL INTELLIGENCE IN HEALTH'],title:['Comprendre','Understand'],highlight:['l’IA en santé','AI in health'],suffix:['une décision à la fois','one decision at a time'],description:['De la prédiction clinique à la découverte scientifique : comprendre les modèles, leurs erreurs et leurs limites.','From clinical prediction to scientific discovery: understand models, their errors and their limitations.'],disclaimer:['Usage pédagogique, données simulées ou étude publique explicitement identifiée. Aucune recommandation clinique.','Educational use, simulated data or explicitly identified public study. No clinical recommendations.'],news:{date:'2026-11-29',title:['Première édition pédagogique','First educational edition']},game:{title:['Développer et auditer un modèle : du dossier aux diagnostics','Develop and audit a model: from dossier to diagnostics'],description:['Dossier Wisconsin sur données publiques et parcours simulés, avec décisions et validation.','Wisconsin public-data dossier and simulated journeys, with decisions and validation.']},tracks}).replace(/href="\/aih\/chapitres\/\?lang=(fr|en)#([a-z0-9-]+)"/g,(_,l,id)=>'href="'+aihHref({page:'learn',section:id},l)+'"');
 const beginner='<section class="mirror-feature" aria-labelledby="beginner-title"><div><p class="mirror-eyebrow">'+loc(['COMMENCER ICI','START HERE'],lang)+'</p><h2 id="beginner-title">'+loc(['Découvrir les fondations','Start with the foundations'],lang)+'</h2><p>'+loc(['Commencez par définir la cible, puis apprenez à ajuster, séparer et évaluer un modèle.','Start by defining the target, then learn to fit, split and evaluate a model.'],lang)+'</p></div><a class="mirror-btn mirror-primary" href="'+aihHref({page:'learn',section:'clinical-target'},lang)+'">'+loc(['Commencer le cours','Start the lesson'],lang)+'</a></section>';
 const resources='<section class="mirror-feature" aria-labelledby="resources-title"><div><p class="mirror-eyebrow">'+loc(['RESSOURCES PÉDAGOGIQUES','LEARNING RESOURCES'],lang)+'</p><h2 id="resources-title">'+loc(['Références et limites','References and limitations'],lang)+'</h2><p>'+loc(['Retrouvez les recommandations de reporting et des ressources indépendantes pour approfondir les méthodes.','Find reporting guidance and independent resources to deepen your understanding.'],lang)+'</p></div><a class="mirror-btn" href="'+aihHref({page:'resources'},lang)+'">'+loc(['Consulter les références','Browse references'],lang)+'</a></section>';
 return html.replace('<section class="mirror-objectives"',beginner+'<section class="mirror-objectives"').replace('<section class="mirror-map"',resources+'<section class="mirror-map"');
}
export function aihCatalogue(page,lang){
 const fr=lang==='fr',ids=page==='learn'?AIH_LESSONS.map(x=>x[0]):page==='tools'?['clinical-prediction','neural-module']:AIH_LABS;
 if(page==='learn'){
 const featured=['regression-lab','neural-module','ensemble-module','calibration-audit'],foundations=['clinical-target','clinical-fit','clinical-split','clinical-roc','clinical-calibration','clinical-generalization'];
 const details={'calibration-audit':['Comparer mécanisme, calibration observée et incertitude sur des cohortes indépendantes.','Compare mechanism, observed calibration and uncertainty on independent cohorts.'],'ensemble-module':['Inspecter chaque coupure, les feuilles, le bootstrap et la moyenne des arbres.','Inspect each split, leaves, bootstrap and tree averaging.'],'regression-lab':['Suivre les gradients, les coefficients, la perte et l’optimum ridge.','Follow gradients, coefficients, loss and the ridge optimum.'],'neural-module':['Inspecter une propagation avant et chaque étape de la rétropropagation.','Inspect a forward pass and every backpropagation step.'],'clinical-target':['Définir population, temps zéro, issue et horizon.','Define population, time zero, outcome and horizon.'],'clinical-fit':['Comprendre le logit et les interactions.','Understand logits and interactions.'],'clinical-split':['Séparer les unités avant tout apprentissage.','Split units before any fitting.'],'clinical-roc':['Relier classement, seuil et matrice de confusion.','Connect ranking, threshold and confusion matrix.'],'clinical-calibration':['Comprendre les risques absolus et leur correction.','Understand absolute risks and their correction.'],'clinical-generalization':['Transporter un modèle et évaluer son utilité.','Transport a model and assess utility.']};
 const cards=arr=>'<div class="grid">'+arr.map(id=>'<a class="card card-link" href="'+aihHref({page,section:id},lang)+'"><h2>'+aihTitle(id,lang)+'</h2>'+(details[id]?'<p>'+loc(details[id],lang)+'</p>':'')+'<strong>'+(fr?'Ouvrir':'Open')+'</strong></a>').join('')+'</div>';
 return '<p class="mirror-eyebrow">AIH EXPLAIN</p><h1>'+loc(['Cours','Courses'],lang)+'</h1><p class="lead">'+loc(['Comprendre le mécanisme, le manipuler, puis appliquer la méthode.','Understand the mechanism, manipulate it, then apply the method.'],lang)+'</p><section><h2>'+loc(['Parcours de refonte prioritaires','Priority redesign lessons'],lang)+'</h2>'+cards(featured)+'</section><section><h2>'+loc(['Fondations de la prédiction','Prediction foundations'],lang)+'</h2>'+cards(foundations)+'</section><details class="aih-legacy-catalogue"><summary>'+loc(['Autres chapitres du prototype — à approfondir','Other prototype chapters — awaiting deeper treatment'],lang)+'</summary>'+cards(ids.filter(id=>!featured.includes(id)&&!foundations.includes(id)))+'</details>';
 }
 const titles={learn:['Catalogue des cours','Course catalogue'],tools:['Outils d’analyse','Analysis tools'],explore:['Laboratoires interactifs','Interactive laboratories']};
 return '<p class="mirror-eyebrow">AIH EXPLAIN</p><h1>'+loc(titles[page],lang)+'</h1><p class="lead">'+(fr?'Choisissez une activité indépendante.':'Choose an independent activity.')+'</p><div class="grid">'+ids.map((id,i)=>'<a class="card card-link" href="'+aihHref({page,section:id},lang)+'"><p class="eyebrow">'+String(i+1).padStart(2,'0')+'</p><h2>'+(page==='tools'&&id==='clinical-prediction'?loc(['Audit de prédictions CSV','CSV prediction audit'],lang):aihTitle(id,lang))+'</h2>'+(page==='tools'?'<p>'+loc(id==='clinical-prediction'?['Importer des probabilités et issues, calculer ROC, calibration et Brier, exporter le rapport.','Import probabilities and outcomes, compute ROC, calibration and Brier, export a report.']:['Entraîner un réseau, inspecter les gradients, les activations et les frontières de décision.','Train a network, inspect gradients, activations and decision boundaries.'],lang)+'</p>':'')+'<strong>'+(fr?'Ouvrir':'Open')+' →</strong></a>').join('')+'</div>';
}
export function aihNews(lang){return '<p class="mirror-eyebrow">AIH EXPLAIN</p><h1>'+loc(['Actualités','What’s new'],lang)+'</h1><article class="card"><time datetime="2026-11-29">2026-11-29</time><h2>'+loc(['Première édition pédagogique','First educational edition'],lang)+'</h2><p>'+loc(['Refonte en cours : optimisation, rétropropagation et dossier diagnostique sur données publiques identifiées. Les autres chapitres restent des prototypes.','Redesign underway: optimization, backpropagation and a diagnostic dossier using identified public data. Other chapters remain prototypes.'],lang)+'</p></article>'}

// Canonicalize old internal links without altering ordinary in-page anchors.
export function aihContextHref(hash,lang,section=null){
 if(hash==='#tools'||hash==='#explore'){const page=hash.slice(1),ids=page==='tools'?AIH_TOOLS:AIH_LABS;if(ids.includes(section))return aihHref({page,section},lang);}
 return aihLegacy(hash,lang);
}
