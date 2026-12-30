# Course-to-Game bridge / Du cours au Game

FR — Le score d'activité CYP2D6 est sans dimension. Il ne constitue pas une mesure de vitesse catalytique. Pour prédire une exposition, il faut une calibration propre au substrat et au contexte.
EN — The CYP2D6 activity score is dimensionless. It is not a measured catalytic rate. Exposure prediction requires substrate- and context-specific calibration.

## Transfer decision / Décision de transfert

Fictional teaching assumptions / Hypothèses pédagogiques fictives: IV linear PK, dose 60 mg, reference CL 12 L/h, reference fm 0.8, assumed relative activity g=0.5 (not inferred from an activity score), residual inhibitor activity i=0.25–0.75.

CL other = 12 × (1 − 0.8) = 2.4 L/h.
CL CYP2D6 = 12 × 0.8 × g × i L/h.
AUC = 60 / CL total (mg·h/L).

FR — Avant inhibition, CL=7.2 L/h et AUC=8.33 mg·h/L. Après inhibition, CL=3.6–6 L/h et AUC=10–16.67 mg·h/L. Le rapport intra-individuel vaut 1.2–2. Ce sont des bornes conditionnelles, pas un intervalle de confiance.
EN — Before inhibition, CL=7.2 L/h and AUC=8.33 mg·h/L. After inhibition, CL=3.6–6 L/h and AUC=10–16.67 mg·h/L. The within-person ratio is 1.2–2. These are conditional bounds, not a confidence interval.

FR — Si seul le score génétique est connu, s'abstenir de chiffrer l'AUC. Revenir aux hypothèses de calibration, puis reprendre la décision d'incertitude du Game existant.
EN — If only the genetic score is known, abstain from quantifying AUC. Return to the calibration assumptions, then resume the existing Game uncertainty decision.

Integration proposal only: reuse #397 decision and state; no new simulator, no observed data, no dosing recommendation. Native route, keyboard, locale/reload and manifest checks required before release.
