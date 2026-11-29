 // Initial conceptual candidate: fictional examples only.
export const chapters=[
  {
    "id": "M01",
    "fr": "Seuils et performances",
    "en": "Thresholds and performance",
    "anchor": "explore",
    "study": null,
    "goal": [
      "Calculer Se, Sp, VPP, VPN et lire la ROC. Choisir un seuil selon les conséquences des erreurs.",
      "Calculate sensitivity, specificity, PPV and NPV, read ROC, and choose a threshold based on error consequences."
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
    "fr": "Validation et niveaux de preuve",
    "en": "Validation and evidence levels",
    "anchor": "validation",
    "study": "assay-study",
    "goal": [
      "Séparer plausibilité biologique, validité analytique, clinique et utilité.",
      "Separate biological plausibility, analytical and clinical validity, and utility."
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
      "Exemple fictif : 90 VP, 90 FP, 10 FN et 810 VN. Quelle est la sensibilité ?",
      "Fictional example: 90 TP, 90 FP, 10 FN and 810 TN. What is sensitivity?"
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
      "Conditionnez sur la présence de la condition.",
      "Condition on the presence of the condition."
    ],
    "explain": [
      "90/(90+10) = 90 %. La VPP est 90/180 = 50 %.",
      "90/(90+10) = 90%. PPV is 90/180 = 50%."
    ],
    "link": "explore"
  },
  {
    "id": "M02",
    "kind": "concept",
    "prompt": [
      "Chez des patients déjà malades, un marqueur est associé au décès futur. Quel contexte est démontré par cette association ?",
      "In patients with established disease a marker is associated with future death. Which context does this association support?"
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
      "La maladie est déjà présente.",
      "Disease is already present."
    ],
    "explain": [
      "Un risque futur relève du pronostic. Pour démontrer une modification d’effet thérapeutique, il faut une comparaison de traitements adaptée.",
      "Future risk is prognostic. A suitable treatment comparison is needed to establish treatment effect modification."
    ],
    "link": "context-use"
  },
  {
    "id": "M03",
    "kind": "fiction",
    "prompt": [
      "Contrôle fictif : cible 200 u.a., moyenne 196 u.a. Quel est le biais relatif ?",
      "Fictional control: target 200 a.u., mean 196 a.u. What is relative bias?"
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
      "Divisez l’écart par la cible.",
      "Divide the difference by the target."
    ],
    "explain": [
      "100 × (196−200)/200 = −2 %. Cette justesse ne suffit pas à démontrer la validité clinique.",
      "100 × (196−200)/200 = −2%. Trueness does not establish clinical validity."
    ],
    "link": "validation"
  },
  {
    "id": "M04",
    "kind": "fiction",
    "prompt": [
      "Douze personnes fictives ont trois mesures chacune par méthode. Quelle est l’unité indépendante pour comparer les moyennes ?",
      "Twelve fictional people have three readings each per method. What is the independent unit for comparing means?"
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
      "Les répétitions proviennent des mêmes personnes.",
      "Replicates come from the same individuals."
    ],
    "explain": [
      "Les 12 personnes sont les unités indépendantes. Rééchantillonner naïvement les 36 lignes peut sous-estimer l’incertitude.",
      "The 12 people are the independent units. Naively resampling the 36 rows may underestimate uncertainty."
    ],
    "link": "agreement"
  },
  {
    "id": "M05",
    "kind": "fiction",
    "prompt": [
      "Risques témoins 20 % et 40 %, RR traitement 0,5 dans les deux groupes. Quelle interaction sur l’échelle du RR ?",
      "Control risks 20% and 40%, treatment RR 0.5 in both groups. What is the interaction on the RR scale?"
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
      "Comparez les deux rapports de risques.",
      "Compare the two risk ratios."
    ],
    "explain": [
      "RR1/RR0 = 1. Les réductions absolues sont néanmoins de 10 et 20 points : l’interaction dépend de l’échelle.",
      "RR1/RR0 = 1. Absolute reductions are 10 and 20 percentage points: interaction depends on the scale."
    ],
    "link": "interaction"
  },
  {
    "id": "M06",
    "kind": "fiction",
    "prompt": [
      "Dans un scénario fictif, le suivi d’une personne est interrompu avant l’horizon pronostique, sans décès observé. Comment classer cette personne dans une ROC cumulative/dynamique de décès ?",
      "In a fictional scenario, a person's follow-up ends before the prognostic horizon without observed death. How classify this person in a cumulative/dynamic death ROC?"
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
      "L’absence de décès observé ne signifie pas un suivi complet.",
      "No observed death does not imply complete follow-up."
    ],
    "explain": [
      "L’issue est inconnue à l’horizon. L’IPCW suppose une censure indépendante selon le modèle utilisé.",
      "Outcome at the horizon is unknown. IPCW assumes independent censoring under the model used."
    ],
    "link": "longitudinal"
  },
  {
    "id": "M07",
    "kind": "fiction",
    "prompt": [
      "Un spectre fictif a des aires 50, 30, 20. Le dernier pic perd 80 % de signal. Quelle fraction représente-t-il après normalisation TIC ?",
      "A fictional spectrum has areas 50, 30, 20. The last peak loses 80% of its signal. What is its fraction after TIC normalization?"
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
      "Le total après perte vaut 84.",
      "The total after loss is 84."
    ],
    "explain": [
      "4/(50+30+4) = 4,76 %. La normalisation globale ne restaure pas une perte sélective.",
      "4/(50+30+4) = 4.76%. Global normalization cannot restore selective loss."
    ],
    "link": "signature"
  },
  {
    "id": "M08",
    "kind": "fiction",
    "prompt": [
      "Sur 100 personnes fictives, VP=20, FP=40, seuil de décision 20 %. Quel bénéfice net pour 100 ?",
      "In 100 fictional people, TP=20, FP=40, decision threshold 20%. What is net benefit per 100?"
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
      "Le poids d’un FP vaut 0,2/0,8.",
      "A false positive has weight 0.2/0.8."
    ],
    "explain": [
      "NB/100 personnes = 20 − 40×0,25 = 10. Comparez au modèle de référence et aux stratégies tous/aucun au même seuil.",
      "Net benefit per 100 people = 20 − 40×0.25 = 10. Compare with the baseline model and all/none strategies at the same threshold."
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
