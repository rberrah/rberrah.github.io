import {creatinine} from './creatinine-biology.mjs';
import {sampleChain} from './fit-sample-chain.mjs';
import {kinetics} from './troponin.mjs';
// Fictional counter-experiments. Never modify published observations.
export const scenarios={
 cr:{reference:{},filtration:{filtration:50},interference:{loss:20},mixed:{filtration:50,loss:20}},
 fit:{reference:{delay:0,sampleCV:0,assayCV:0},transport:{delay:3,halfLife:2,sampleCV:0,assayCV:0},sampling:{delay:0,sampling:60,sampleCV:0,assayCV:0},variation:{delay:0,sampleCV:50,assayCV:8}},
 tro:{early:{delay:1,interval:3},late:{delay:8,interval:3},stable:{release:0,baseline:20}}
};
export const scenarioIds=kind=>Object.keys(scenarios[kind]??{});
export function mechanismEvidence(kind,id,options={}){
 if(!Object.hasOwn(scenarios[kind]??{},id))throw RangeError('unknown scenario');
 const p=scenarios[kind][id],meta={synthetic:true,kind,scenario:id};
 if(kind==='cr'){
 const r=creatinine({...p,time:24}),ref=creatinine({time:24});
 return {...meta,unit:'µmol/L',timeHours:24,reference:ref.point.biological,biological:r.point.biological,reported:r.point.measured,biologicalChange:r.point.biological-ref.point.biological,assayDifference:r.point.measured-r.point.biological,clearance:r.clearance};
 }
 if(kind==='fit'){
 const r=sampleChain({...p,hb:15,threshold:10});
 return {...meta,unit:'µg Hb/g',initial:15,sampled:r.sample,stored:r.stored,reported:r.median,conditionalPositive:r.positive,modelCutoff:10,delayDays:r.p.delay,sigma:r.sigma};
 }
 if(kind==='tro'){
 const recovery=options.recovery??70,ref=kinetics({...p,recovery:100}),alt=kinetics({...p,recovery});
 return {...meta,unit:'ng/L',recovery,reference:ref.second,alternative:alt.second,first:ref.first,biologicalChange:ref.second.biological-ref.first.biological,reportedChange:alt.delta,assayDifference:alt.second.measured-ref.second.measured};
 }
 throw RangeError('unknown kind');
}
const names={
 cr:{reference:['Référence stable','Stable reference'],filtration:['Filtration réduite','Reduced filtration'],interference:['Interférence seule','Interference only'],mixed:['Filtration et interférence','Filtration and interference']},
 fit:{reference:['Prélèvement sans perte','Loss-free sample'],transport:['Perte pendant le transport','Transport loss'],sampling:['Prélèvement incomplet','Incomplete sampling'],variation:['Variabilité de prélèvement','Sampling variation']},
 tro:{early:['Prélèvements précoces','Early samples'],late:['Prélèvements tardifs','Late samples'],stable:['Signal stable','Stable signal']}
};
const links={cr:'/biomarkers/chapitres/m03/#cr-kinetics',fit:'/biomarkers/chapitres/m01/#fit-sample-lab',tro:'/biomarkers/chapitres/m09/#tro-kinetics'};
export function preview(kind,l){
 const shapes={
 cr:'<path d="M22 30h60m-60 12h60m-60 12h60" stroke="var(--a)" stroke-width="8" stroke-linecap="round"/><path d="M97 42h30m-7-5 7 5-7 5" stroke="currentColor" fill="none"/><path d="M157 22c-25-3-31 34-10 42 17 6 25-8 12-17-7-7 14-17-2-25z" fill="var(--a)" fill-opacity=".2" stroke="var(--a)" stroke-width="2"/><path d="M178 42h30m-7-5 7 5-7 5" stroke="currentColor" fill="none"/><path d="M227 20v45h55V20m-55 27h55" stroke="var(--b)" fill="none" stroke-width="2"/><path d="M233 47h43v13h-43z" fill="var(--b)" opacity=".4"/>',
 fit:'<path d="M26 15c18 0 25 14 25 27s-11 20-25 20S1 53 1 42 8 15 26 15Z" transform="translate(15)" fill="var(--b)" opacity=".3"/><path d="M87 42h30m-7-5 7 5-7 5" stroke="currentColor" fill="none"/><rect x="134" y="13" width="31" height="58" rx="5" stroke="var(--a)" stroke-width="2" fill="none"/><path d="M138 47h23v18h-23z" fill="var(--a)" opacity=".4"/><path d="M181 42h30m-7-5 7 5-7 5" stroke="currentColor" fill="none"/><path d="M229 65V15m0 50h58M232 25Q252 50 284 57" fill="none" stroke="var(--b)" stroke-width="2.5"/><path d="M229 45h58" stroke="currentColor" stroke-dasharray="4 3"/>',
 tro:'<path d="M19 18v48m0 0h270" fill="none" stroke="currentColor"/><path d="M20 61C55 59 80 14 117 18S170 49 286 60" fill="none" stroke="var(--a)" stroke-width="3"/><path d="M20 64C55 63 80 28 117 32S170 55 286 63" fill="none" stroke="var(--b)" stroke-width="2.5" stroke-dasharray="6 4"/><path d="M82 15v52m95-52v52" stroke="currentColor" stroke-dasharray="2 3"/>'
 };
 const caption={cr:['Production → rein → dosage','Generation → kidney → assay'],fit:['Saignement → prélèvement → stabilité','Bleeding → sampling → stability'],tro:['Libération → prélèvements → signal mesuré','Release → samples → measured signal']}[kind];
 return '<figure class="bm-preview"><svg viewBox="0 0 300 82" aria-hidden="true" focusable="false">'+shapes[kind]+'</svg><figcaption><span data-fr="'+caption[0]+'" data-en="'+caption[1]+'">'+l(...caption)+'</span></figcaption></figure>';
}
function quantityPlot(kind,a,l,fmt){
 const values=kind==='cr'?[[l('Référence','Reference'),a.reference],[l('Biologique','Biological'),a.biological],[l('Rapportée','Reported'),a.reported]]:kind==='fit'?[[l('Initiale','Initial'),a.initial],[l('Prélevée','Sampled'),a.sampled],[l('Conservée','Stored'),a.stored],[l('Rapportée','Reported'),a.reported]]:[[l('P1 biologique','P1 biological'),a.first.biological],[l('P2 biologique','P2 biological'),a.reference.biological],[l('P2 autre dosage','P2 other assay'),a.alternative.measured]];
 const max=Math.ceil(Math.max(1,...values.map(v=>v[1]),kind==='fit'?10:0)*1.12/5)*5;
 const summary=values.map(([label,v])=>label+': '+fmt(v,1)+' '+a.unit).join('; ');
 return '<figure class="bm-bridge-plot"><div class="bm-quantity-chart" role="img" aria-label="'+summary+'">'+values.map(([label,v],i)=>'<div class="bm-quantity-row"><div class="bm-quantity-label"><span>'+label+'</span><strong>'+fmt(v,1)+' '+a.unit+'</strong></div><div class="bm-quantity-track"><span class="bm-quantity-fill'+(i===values.length-1?' bm-quantity-reported':'')+'" style="width:'+(100*v/max)+'%"></span>'+(kind==='fit'?'<span class="bm-quantity-cutoff" style="left:'+(100*10/max)+'%"></span>':'')+'</div></div>').join('')+'<div class="bm-quantity-axis"><span>0</span><span>'+fmt(max,0)+' '+a.unit+'</span></div></div><figcaption>'+l('Concentrations du scénario fictif ; toutes les barres partent de zéro.','Concentrations in the fictional scenario; all bars start at zero.')+' '+(kind==='fit'?l('Trait vertical : seuil illustratif 10 µg/g.','Vertical line: illustrative 10 µg/g cutoff.'):'')+'</figcaption></figure>';
}
export function mechanismPanel(kind,id,options,l,fmt,field=null){
 const a=mechanismEvidence(kind,id,options),n=(v,d=1)=>fmt(v,d);
 const selection=field?'<label class="bm-case-field">'+l('Scénario à comparer','Scenario to compare')+'<select '+field+'>'+scenarioIds(kind).map(k=>'<option value="'+k+'"'+(id===k?' selected':'')+'>'+l(...names[kind][k])+'</option>').join('')+'</select></label>':'<p><strong>'+l(...names[kind][id])+'</strong></p>';
 const row=(f,e,v,u=a.unit)=>'<tr><th scope="row">'+l(f,e)+'</th><td>'+n(v)+' '+u+'</td></tr>';
 let rows='',reading='';
 if(kind==='cr'){
 rows=row('Variation biologique à 24 h','Biological change at 24 h',a.biologicalChange)+row('Écart analytique','Assay difference',a.assayDifference)+row('Clairance totale fictive','Fictional total clearance',a.clearance,'L/h');
 reading=Math.abs(a.assayDifference)>1e-8?l('La différence biologique–rapportée exige un contrôle de mesure sur aliquotes comparables.','The biological–reported difference requires assay checks on comparable aliquots.'):l('Dans ce scénario, la mesure suit la biologie ; une variation de filtration ne se vérifie pas par deux réactifs seuls.','In this scenario measurement follows biology; filtration change cannot be established by two reagents alone.');
 if(Math.abs(a.biologicalChange)>1e-8&&Math.abs(a.assayDifference)>1e-8)reading+=' '+l('Les deux mécanismes peuvent se masquer : vérifier aussi la trajectoire biologique.','Both mechanisms may mask one another: examine the biological trajectory as well.');
 }else if(kind==='fit'){
 rows=row('Délai fictif','Fictional delay',a.delayDays,l('jours','days'))+row('Récupération médiane totale','Total median recovery',100*a.reported/a.initial,'%')+row('P(positif | Hb fixée), seuil fictif 10','P(positive | fixed Hb), fictional cutoff 10',100*a.conditionalPositive,'%');
 reading=a.sigma>0?l('Une même quantité initiale peut produire des mesures de part et d’autre du seuil ; contrôler la répétabilité du prélèvement.','The same initial amount may yield measurements on either side of the cutoff; check sampling repeatability.'):a.reported<10?l('La perte suffit ici à franchir le seuil sans changement de maladie ; vérifier prélèvement et conservation.','Loss alone crosses the cutoff here without disease change; check sampling and storage.'):l('Le signal reste au-dessus du seuil fictif ; cela ne confirme pas une maladie.','Signal remains above the fictional cutoff; this does not confirm disease.');
 }else{
 rows=row('Variation biologique P2 − P1','Biological change P2 − P1',a.biologicalChange)+row('Variation mesurée alternative','Alternative measured change',a.reportedChange)+row('Écart analytique à P2','Assay difference at P2',a.assayDifference);
 reading=(a.biologicalChange>1e-8?l('Signal montant :','Rising signal:'):a.biologicalChange< -1e-8?l('Signal descendant :','Falling signal:'):l('Signal stable :','Stable signal:'))+' '+l('le moment du prélèvement et la récupération influencent l’interprétation. Aucune classification clinique ne découle de ce modèle.','sample timing and recovery affect interpretation. This model does not establish a clinical classification.');
 }
 return '<section class="bm-evidence bm-bridge"><h4>'+l('Contre-expérience mécanistique fictive','Fictional mechanistic counter-experiment')+'</h4>'+selection+quantityPlot(kind,a,l,fmt)+'<table class="bm-case-table"><tbody>'+rows+'</tbody></table><p><strong>'+reading+'</strong></p><p>'+l('Simulation indépendante : aucun effectif, biais publié ou critère de jugement de l’étude ne change.','Independent simulation: no published count, bias or study endpoint changes.')+'</p><p><a href="'+links[kind]+'">'+l('Revoir le mécanisme dans le cours','Review mechanism in the course')+'</a></p></section>';
}

export const fitNegativePaths=Object.freeze({diagnosed:2,cutoff:10,paths:['persistent symptoms prompted investigation despite negative FIT','worsening symptoms led to later reassessment and investigation'],source:'Ball et al. (2024), section 3.4 and Table 5, doi:10.1155/2024/4849620'});
export function fitFollowup(choice,l,editable=true){
 const choices={review:['Prévoir réévaluation et suivi des négatifs','Plan reassessment and negative-test follow-up'],close:['Clore le suivi sur le seul résultat négatif','End follow-up solely on a negative test']};
 return '<section class="bm-evidence bm-bridge"><h4>'+l('Deux trajectoires observées après un FIT négatif','Two observed pathways after negative FIT')+'</h4><p>'+l('Dans l’étude de Ball, deux cancers ont été diagnostiqués après un FIT inférieur à 10 µg/g : un après investigation motivée par des symptômes persistants, l’autre après une nouvelle consultation pour aggravation. Les données ne permettent pas d’attribuer ces résultats à une perte préanalytique.','In Ball’s study, two cancers were diagnosed after FIT below 10 µg/g: one after investigation for persistent symptoms, the other after reassessment for worsening symptoms. The data cannot attribute these results to preanalytical loss.')+'</p>'+(editable?'<label class="bm-case-field">'+l('Plan du comité fictif pour les résultats négatifs','Fictional committee plan for negative results')+'<select data-fit-field="followup">'+Object.entries(choices).map(([k,v])=>'<option value="'+k+'"'+(choice===k?' selected':'')+'>'+l(...v)+'</option>').join('')+'</select></label>':'')+'<p role="status">'+(choice==='close'?l('Plan incomplet : la fermeture du suivi sur le seul test ne tient pas compte des deux trajectoires. Le dossier reste un brouillon.','Incomplete plan: closing follow-up based on the test alone ignores both pathways. The assessment remains a draft.'):l('Le plan doit prévoir les modalités de réévaluation, de suivi et de vérification indépendante des résultats négatifs.','The plan should specify reassessment, follow-up and independent verification of negative results.'))+'</p><p><a href="https://doi.org/10.1155/2024/4849620">Ball et al. (2024), §3.4</a></p></section>';
}
