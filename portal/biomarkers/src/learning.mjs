 // Initial conceptual candidate: fictional examples only.
export const chapters=[
  {
    "id": "M01",
    "fr": "FIT : du saignement à la validation clinique",
    "en": "FIT: from bleeding to clinical validation",
    "anchor": "fit-sample-lab",
    "study": "fit-study",
    "goal": [
      "Relier hémoglobine fécale, mesure, variabilité et validation diagnostique.",
      "Connect faecal haemoglobin, measurement, variation and diagnostic validation."
    ]
  },
  {
    "id": "M02",
    "fr": "Contexte d’utilisation",
    "en": "Context of use",
    "anchor": "context-use",
    "study": null,
    "goal": [
      "Distinguer risque, diagnostic, suivi, pronostic, prédiction, réponse et sécurité.",
      "Distinguish risk, diagnosis, monitoring, prognosis, prediction, response and safety."
    ]
  },
  {
    "id": "M03",
    "fr": "Créatinine : du mécanisme biologique à la décision",
    "en": "Creatinine: from biological mechanism to decision",
    "anchor": "validation",
    "study": "assay-study",
    "goal": [
      "Relier mécanismes de production et clairance, cinétique, dosage enzymatique et dossier de validation.",
      "Connect generation and clearance mechanisms, kinetics, enzymatic assay and validation assessment."
    ]
  },
  {
    "id": "M04",
    "fr": "Fidélité et accord",
    "en": "Precision and agreement",
    "anchor": "agreement",
    "study": null,
    "goal": [
      "Comparer CV, biais, ICC et limites d’accord sans confondre corrélation et concordance.",
      "Compare CV, bias, ICC and limits of agreement without confusing correlation with agreement."
    ]
  },
  {
    "id": "M05",
    "fr": "Pronostic ou prédiction ?",
    "en": "Prognostic or predictive?",
    "anchor": "interaction",
    "study": null,
    "goal": [
      "Distinguer le risque basal de la modification de l’effet thérapeutique. Préciser l’échelle de l’interaction.",
      "Separate baseline risk from treatment effect modification and specify the interaction scale."
    ]
  },
  {
    "id": "M06",
    "fr": "Suivi longitudinal",
    "en": "Longitudinal monitoring",
    "anchor": "longitudinal",
    "study": null,
    "goal": [
      "Tenir compte des mesures répétées, de la censure, de la temporalité et des données manquantes.",
      "Account for repeated measurements, censoring, timing and missingness."
    ]
  },
  {
    "id": "M07",
    "fr": "Signatures moléculaires",
    "en": "Molecular signatures",
    "anchor": "signature",
    "study": null,
    "goal": [
      "Distinguer signal, normalisation et dérive instrumentale ; éviter la fuite de données lors de la sélection.",
      "Distinguish signal, normalization and instrument drift; avoid leakage during feature selection."
    ]
  },
  {
    "id": "M08",
    "fr": "Utilité et décision",
    "en": "Utility and decision",
    "anchor": "decision",
    "study": null,
    "goal": [
      "Comparer bénéfice net, calibration et discrimination à un seuil cliniquement justifié.",
      "Compare net benefit, calibration and discrimination at a clinically justified threshold."
    ]
  }
];
export const lessons=[
  [
    "Se = VP/(VP+FN), Sp = VN/(VN+FP). VPP = VP/(VP+FP) dépend de la prévalence dans la population cible. L’AUC mesure le classement et non la calibration. Les IC à seuil fixé ne corrigent pas son optimisation sur les mêmes données.",
    "Sensitivity = TP/(TP+FN), specificity = TN/(TN+FP). PPV = TP/(TP+FP) depends on target-population prevalence. AUC measures ranking, not calibration. Fixed-cutoff CIs do not account for optimizing the cutoff on the same data."
  ],
  [
    "Le contexte d’utilisation précise population, mesure, objectif, moment et décision envisagée. Le même biomarqueur peut avoir plusieurs contextes. Une réponse biologique à un traitement ne démontre ni bénéfice clinique ni validité comme critère de substitution.",
    "Context of use specifies population, measurement, objective, timing and intended decision. A biomarker may have multiple contexts. Biological response to treatment establishes neither clinical benefit nor surrogate validity."
  ],
  [
    "Validité analytique : que mesure le test, avec quelle justesse, fidélité, plage et sélectivité ? Validité clinique : le résultat est-il lié à la cible dans la population prévue ? Utilité : améliore-t-il les décisions ou les résultats ? Qualification réglementaire et autorisation d’un dispositif ne sont pas interchangeables.",
    "Analytical validity: what does the assay measure, with what trueness, precision, range and selectivity? Clinical validity: does the result relate to the target in the intended population? Utility: does it improve decisions or outcomes? Regulatory qualification and device authorization are not interchangeable."
  ],
  [
    "CV = 100 × SD/moyenne ; il dépend du niveau de concentration et n’est pas défini à moyenne nulle. Bland–Altman : biais moyen et limites biais ± 1,96 SD des différences pour des paires indépendantes, sous hypothèses adaptées. Ce ne sont pas des IC. Pour les répétitions, modéliser la dépendance et préciser si l’on compare une mesure ou une moyenne.",
    "CV = 100 × SD/mean; depends on concentration level and is undefined at zero mean. Bland–Altman: mean bias and limits bias ± 1.96 SD of differences for independent pairs under suitable assumptions. These are not CIs. With replicates, model dependence and specify whether comparing single readings or averages."
  ],
  [
    "Un marqueur pronostique est associé au risque, indépendamment de la question de modification de l’effet d’un traitement. Pour un marqueur prédictif, comparer les effets par niveau du marqueur, avec interaction estimée et incertitude sur une échelle définie. Deux tests de significativité par sous-groupe ne testent pas une interaction.",
    "A prognostic marker is associated with risk, separately from whether treatment effects vary. For a predictive marker, compare treatment effects across marker levels, estimating interaction and uncertainty on a specified scale. Two subgroup significance tests do not test interaction."
  ],
  [
    "Fixer un temps repère et un horizon. N’utiliser que les données disponibles à ce repère. La censure avant l’horizon laisse l’issue inconnue ; l’IPCW suppose un modèle de censure approprié. Les visites et les sorties de suivi peuvent dépendre de la sévérité.",
    "Fix a landmark and horizon. Use only information available at the landmark. Censoring before the horizon leaves the outcome unknown; IPCW assumes an appropriate censoring model. Visits and dropout may depend on severity."
  ],
  [
    "La normalisation TIC divise chaque aire par la somme des aires : elle corrige un facteur global, pas une perte sélective. Apprendre prétraitement et sélection sur développement uniquement, geler avant validation indépendante ; garder les mesures d’un patient dans le même groupe de données.",
    "TIC normalization divides each area by total area: it corrects global scaling, not selective loss. Learn preprocessing and selection on development only, lock before independent validation, and keep measurements of each patient in the same split."
  ],
  [
    "NB = VP/N − FP/N × pt/(1−pt). Le seuil de décision représente un compromis entre bénéfices et conséquences indésirables. Comparer les stratégies au même seuil ; calibration, incertitude et coûts de mesure influencent l’interprétation. Une DCA favorable ne prouve pas seule un bénéfice clinique observé.",
    "NB = TP/N − FP/N × pt/(1−pt). The decision threshold represents a benefit–harm tradeoff. Compare strategies at the same threshold; calibration, uncertainty and assay costs affect interpretation. Favorable DCA alone does not establish observed clinical benefit."
  ]
];
export const studies=[
  {
    "id": "assay-study",
    "interpret": "assay-interpret",
    "title": [
      "Créatinine — validation analytique",
      "Creatinine — analytical validation"
    ],
    "detail": [
      "Résultats agrégés publiés · CV, justesse, dilution",
      "Published aggregate results · CV, trueness, dilution"
    ]
  },
  {
    "id": "synthetic-missions",
    "interpret": "interpret-results",
    "title": [
      "Seuil diagnostique — simulation",
      "Diagnostic cutoff — simulation"
    ],
    "detail": [
      "Population fictive · sensibilité et spécificité",
      "Fictional population · sensitivity and specificity"
    ]
  },
  {
    "id": "dca-game",
    "interpret": "interpret-decision",
    "title": [
      "Utilité clinique — simulation",
      "Clinical utility — simulation"
    ],
    "detail": [
      "Courbes théoriques · discrimination et calibration",
      "Theoretical curves · discrimination and calibration"
    ]
  }
];
export const exercises=[
  {
    "id": "M01",
    "kind": "fiction",
    "prompt": [
      "Un service de consultation évalue un nouveau test dans une cohorte fictive de 1 000 personnes. Le diagnostic de référence identifie 100 personnes atteintes. Le test détecte 90 d’entre elles et donne 90 résultats positifs parmi les 900 autres. Calculez la proportion de personnes atteintes correctement détectées.",
      "A clinic evaluates a new test in a fictional cohort of 1,000 people. The reference diagnosis identifies 100 affected individuals. The test detects 90 of them and returns positive results in 90 of the other 900. Calculate the proportion of affected individuals correctly detected."
    ],
    "options": [
      [
        "50 %",
        "50%"
      ],
      [
        "90 %",
        "90%"
      ],
      [
        "98,8 %",
        "98.8%"
      ]
    ],
    "correct": 1,
    "hint": [
      "Identifiez d’abord les 100 personnes atteintes : le dénominateur de la sensibilité n’est pas le nombre de tests positifs.",
      "Start with the 100 affected individuals: sensitivity does not use all positive tests as its denominator."
    ],
    "explain": [
      "La sensibilité est 90/100 = 90 %. La valeur prédictive positive (VPP) est 90/180 = 50 %. Ces deux proportions répondent à des questions différentes.",
      "Sensitivity is 90/100 = 90%. Positive predictive value (PPV) is 90/180 = 50%. The two proportions answer different questions."
    ],
    "link": "explore"
  },
  {
    "id": "M02",
    "kind": "concept",
    "prompt": [
      "Une équipe suit des patients dont la maladie est déjà diagnostiquée. Un marqueur mesuré à l’inclusion est associé à la mortalité à un an. L’étude ne compare pas de stratégies thérapeutiques. Quel type d’information cette association apporte-t-elle, sans établir à elle seule une validation complète ?",
      "A team follows patients with an established diagnosis. A baseline biomarker is associated with one-year mortality. The study does not compare treatment strategies. What type of information does this association provide, without establishing full validation?"
    ],
    "options": [
      [
        "Pronostique",
        "Prognostic"
      ],
      [
        "Diagnostic",
        "Diagnostic"
      ],
      [
        "Prédictif du bénéfice thérapeutique",
        "Predictive of treatment benefit"
      ]
    ],
    "correct": 0,
    "hint": [
      "Distinguez le risque futur du bénéfice différentiel d’un traitement.",
      "Distinguish future risk from differential treatment benefit."
    ],
    "explain": [
      "L’association apporte une information pronostique. Pour démontrer une modification d’effet thérapeutique, il faut comparer les traitements selon le marqueur, sur une échelle définie, avec un plan adapté.",
      "The association provides prognostic information. Demonstrating treatment effect modification requires a suitable treatment comparison by marker status on a specified scale."
    ],
    "link": "context-use"
  },
  {
    "id": "M03",
    "kind": "fiction",
    "prompt": [
      "Avant d’introduire un dosage, un laboratoire mesure à plusieurs reprises un contrôle fictif dont la valeur assignée est 200 unités arbitraires. La moyenne observée est 196. Calculez le biais relatif signé, puis distinguez cette propriété analytique de la validité clinique.",
      "Before introducing an assay, a laboratory repeatedly measures a fictional control with an assigned value of 200 arbitrary units. The observed mean is 196. Calculate signed relative bias, then distinguish this analytical property from clinical validity."
    ],
    "options": [
      [
        "+2 %",
        "+2%"
      ],
      [
        "−4 %",
        "−4%"
      ],
      [
        "−2 %",
        "−2%"
      ]
    ],
    "correct": 2,
    "hint": [
      "Utilisez (moyenne − cible)/cible × 100 ; conservez le signe.",
      "Use (mean − target)/target × 100; retain the sign."
    ],
    "explain": [
      "Le biais est −2 %. Le signe indique une sous-estimation moyenne. Un contrôle proche de sa cible renseigne sur la justesse à ce niveau, pas sur la dispersion, la validité clinique ou l’utilité.",
      "Bias is −2%. The sign indicates mean underestimation. A control close to its assigned value informs trueness at that level, not dispersion, clinical validity or utility."
    ],
    "link": "validation"
  },
  {
    "id": "M04",
    "kind": "fiction",
    "prompt": [
      "Vous comparez deux méthodes de dosage sur les mêmes prélèvements de 12 personnes fictives, avec trois mesures techniques par méthode et par personne. Pour estimer l’incertitude de la différence moyenne entre méthodes, quelle unité faut-il traiter comme indépendante ?",
      "You compare two assays on the same samples from 12 fictional individuals, with three technical readings per assay and individual. To estimate uncertainty in the mean difference between assays, which unit should be treated as independent?"
    ],
    "options": [
      [
        "36 mesures",
        "36 readings"
      ],
      [
        "12 personnes",
        "12 people"
      ],
      [
        "3 répétitions",
        "3 replicates"
      ]
    ],
    "correct": 1,
    "hint": [
      "Le plan est apparié ; les répétitions techniques ne créent pas de nouvelles personnes.",
      "The design is paired; technical replicates do not create new participants."
    ],
    "explain": [
      "Les 12 personnes sont les unités indépendantes. Calculez des différences appariées ou utilisez un modèle tenant compte de la répétition. Un rééchantillonnage naïf des 36 lignes peut sous-estimer l’incertitude.",
      "The 12 individuals are the independent units. Use paired differences or a model accounting for repeated measurements. Naively resampling 36 rows may underestimate uncertainty."
    ],
    "link": "agreement"
  },
  {
    "id": "M05",
    "kind": "fiction",
    "prompt": [
      "Dans un essai fictif, deux groupes sont définis par un biomarqueur basal. Le risque sous traitement témoin vaut 20 % dans le premier groupe et 40 % dans le second. Le traitement expérimental divise le risque par deux dans chacun. Sur l’échelle du rapport de risques, observe-t-on une modification d’effet ?",
      "In a fictional trial, two groups are defined by a baseline biomarker. Control risks are 20% and 40%, respectively. Experimental treatment halves risk in both groups. Is there effect modification on the risk-ratio scale?"
    ],
    "options": [
      [
        "Aucune sur l’échelle relative",
        "None on the relative scale"
      ],
      [
        "Interaction qualitative",
        "Qualitative interaction"
      ],
      [
        "Impossible à définir",
        "Cannot be defined"
      ]
    ],
    "correct": 0,
    "hint": [
      "Comparez RR = risque traité / risque témoin dans les deux groupes, puis distinguez l’échelle absolue.",
      "Compare RR = treated risk / control risk in each group, then distinguish the absolute scale."
    ],
    "explain": [
      "Les rapports de risques sont identiques (0,5). Les réductions absolues sont de 10 et 20 points : une interaction peut dépendre de l’échelle choisie. Ces valeurs fictives ne fournissent pas de test statistique.",
      "The risk ratios are identical (0.5). Absolute reductions are 10 and 20 percentage points: effect modification can depend on the chosen scale. These fictional values provide no statistical test."
    ],
    "link": "interaction"
  },
  {
    "id": "M06",
    "kind": "fiction",
    "prompt": [
      "Une étude pronostique fictive évalue la discrimination d’un biomarqueur pour le décès à 12 mois. Une personne est perdue de vue au sixième mois sans décès connu. Dans une ROC cumulative/dynamique à 12 mois, quel est son statut ?",
      "A fictional prognostic study assesses biomarker discrimination for death by 12 months. A participant is lost to follow-up at month six with no known death. What is the participant’s status for a cumulative/dynamic ROC at 12 months?"
    ],
    "options": [
      [
        "Témoin certain",
        "Known control"
      ],
      [
        "Cas de décès",
        "Death case"
      ],
      [
        "Censuré avant l’horizon",
        "Censored before horizon"
      ]
    ],
    "correct": 2,
    "hint": [
      "Il faudrait connaître son état au douzième mois pour la classer comme témoin certain.",
      "You would need the participant’s status at month twelve to classify them as a known control."
    ],
    "explain": [
      "La personne est censurée avant l’horizon ; son statut à 12 mois est inconnu. L’IPCW repose sur des hypothèses de censure et un modèle adapté. Ne codez pas automatiquement cette personne comme témoin.",
      "The participant is censored before the horizon; their 12-month outcome is unknown. IPCW relies on censoring assumptions and an appropriate model. Do not automatically classify this person as a control."
    ],
    "link": "longitudinal"
  },
  {
    "id": "M07",
    "kind": "fiction",
    "prompt": [
      "Lors d’une analyse métabolomique fictive, trois pics ont des aires initiales de 50, 30 et 20. Une interférence instrumentale réduit exclusivement le dernier pic de 80 %. Après normalisation par la somme des aires (TIC dans cet exemple simplifié), quelle part du signal total représente ce dernier pic ?",
      "In a fictional metabolomics analysis, three peaks initially have areas of 50, 30 and 20. Instrumental interference selectively reduces the last peak by 80%. After normalization by total peak area (TIC in this simplified example), what fraction of total signal is represented by that peak?"
    ],
    "options": [
      [
        "20 %",
        "20%"
      ],
      [
        "4,76 %",
        "4.76%"
      ],
      [
        "4 %",
        "4%"
      ]
    ],
    "correct": 1,
    "hint": [
      "Calculez l’aire restante, puis la nouvelle somme des trois aires.",
      "Calculate the remaining area, then the new sum of all three areas."
    ],
    "explain": [
      "Le dernier pic vaut 4 et le total 84, soit 4/84 = 4,76 %. La normalisation globale ne corrige pas une perte sélective de signal ; un contrôle qualité spécifique est nécessaire.",
      "The last peak is 4 and the total is 84, so 4/84 = 4.76%. Global normalization does not correct selective signal loss; targeted quality control is needed."
    ],
    "link": "signature"
  },
  {
    "id": "M08",
    "kind": "fiction",
    "prompt": [
      "Dans une cohorte fictive de 100 personnes, une stratégie guidée par un biomarqueur conduit à 20 vrais positifs et 40 faux positifs. Le seuil de décision est fixé à 20 % avant l’évaluation. Calculez le bénéfice net, exprimé en équivalents de vrais positifs pour 100 personnes.",
      "In a fictional cohort of 100 individuals, a biomarker-guided strategy yields 20 true positives and 40 false positives. The decision threshold is prespecified at 20%. Calculate net benefit, expressed as true-positive equivalents per 100 individuals."
    ],
    "options": [
      [
        "10",
        "10"
      ],
      [
        "20",
        "20"
      ],
      [
        "−20",
        "−20"
      ]
    ],
    "correct": 0,
    "hint": [
      "Le poids d’un faux positif est p/(1−p) = 0,25.",
      "The false-positive weight is p/(1−p) = 0.25."
    ],
    "explain": [
      "Le bénéfice net vaut 20 − 40×0,25 = 10 pour 100 personnes. Comparez au modèle de référence et aux stratégies intervenir chez tous ou personne au même seuil ; ce résultat isolé ne démontre pas l’utilité clinique.",
      "Net benefit is 20 − 40×0.25 = 10 per 100 individuals. Compare with the baseline model and all/none intervention at the same threshold; this result alone does not establish clinical utility."
    ],
    "link": "decision"
  }
];
export const presets=Object.freeze({fiction:Object.freeze({tp:90,fp:90,fn:10,tn:810})});
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000;
export function wilson(k,n){
 if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(k)||k<0||k>n)throw new RangeError('Invalid binomial counts');
 if(!n)return null;
 const p=k/n,z=1.959963984540054,a=z*z/n,center=(p+a/2)/(1+a),radius=z*Math.sqrt(p*(1-p)/n+a/(4*n))/(1+a);
 return [Math.max(0,center-radius),Math.min(1,center+radius)];
}
export function countMetrics({tp,fp,fn,tn}){
 if(![tp,fp,fn,tn].every(valid))throw new RangeError('Invalid counts');
 const ratio=(k,n)=>({k,n,value:n?k/n:null,ci:wilson(k,n)});
 return {n:tp+fp+fn+tn,se:ratio(tp,tp+fn),sp:ratio(tn,tn+fp),ppv:ratio(tp,tp+fp),npv:ratio(tn,tn+fn),prevalence:ratio(tp+fn,tp+fp+fn+tn)};
}
