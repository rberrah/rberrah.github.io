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
