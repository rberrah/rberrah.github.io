import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultCase,transition,advance,normalizeCase,resetCase,validStage,recordViewed,phenotypeReferenceWitness,phenotypeLowFmWitness,phenotypeLowFmClearanceRows,phenotypeDenominatorWitness,phenotypeUnknownFmRatio,phenotypeEffectiveFractionWitness,contextualExposure} from '../portal/pgx/case-game.mjs';

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-12,`${x} != ${y}`);
function stage4(method){
 let s=defaultCase('phenotype');
 const choose=(patch)=>{s=transition('phenotype',s,patch)};
 const next=()=>{s=advance('phenotype',s)};
 choose({method});next();choose({qc:'ratio-only'});next();
 choose({phenPrediction:'lower',...(method==='joint'?{phenExposure:'model'}:{})});next();
 next();assert.equal(s.step,4);
 choose({phenRecovery:'higher'});return s;
}
test('fractional clearance and reference arithmetic',()=>{
 const a=phenotypeReferenceWitness();near(a.geneticCL,.6);near(a.inhibitedCL,.4);
 near(a.normalRatio,2.5);near(a.withinRatio,1.5);
});
for(const method of ['joint','ratio'])test(`reference decision gates ${method}, records first choice, survives reload and revision`,()=>{
 let s=stage4(method);
 assert.equal(advance('phenotype',s).step,4);
 for(const wrong of ['swap','normal-only','genotype-only']){
  s=transition('phenotype',s,{phenReference:wrong});assert.equal(validStage('phenotype',4,s),false);
  assert.equal(advance('phenotype',s).step,4);
 }
 s=transition('phenotype',s,{phenReference:'both'});
 assert.equal(s.phenReferenceFirst,'swap');assert.equal(validStage('phenotype',4,s),false);
 for(const wrong of ['same','double']){
  s=transition('phenotype',s,{phenLowFm:wrong});
  assert.equal(advance('phenotype',s).step,4);
 }
 s=normalizeCase('phenotype',JSON.parse(JSON.stringify(s)));
 assert.equal(s.phenLowFm,'double');assert.equal(s.phenLowFmFirst,'same');
 s=transition('phenotype',s,{phenLowFm:'model'});
 assert.equal(s.phenLowFmFirst,'same');assert.equal(validStage('phenotype',4,s),false);
 for(const wrong of ['normal','other']){s=transition('phenotype',s,{phenDenominator:wrong});assert.equal(advance('phenotype',s).step,4);}
 s=normalizeCase('phenotype',JSON.parse(JSON.stringify(s)));assert.equal(s.phenDenominator,'other');assert.equal(s.phenDenominatorFirst,'normal');
 s=transition('phenotype',s,{phenDenominator:'self'});assert.equal(validStage('phenotype',4,s),false);
 for(const choice of ['point','universal']){s=transition('phenotype',s,{phenUnknownFm:choice});assert.equal(advance('phenotype',s).step,4);}
 s=normalizeCase('phenotype',JSON.parse(JSON.stringify(s)));assert.equal(s.phenUnknownFmFirst,'point');assert.equal(s.phenUnknownFm,'universal');
 s=transition('phenotype',s,{phenUnknownFm:'conditional'});assert.equal(validStage('phenotype',4,s),false);
 for(const wrong of ['normal','combined']){s=transition('phenotype',s,{phenEffectiveFm:wrong});assert.equal(advance('phenotype',s).step,4);}
 s=transition('phenotype',s,{phenEffectiveFm:'self'});assert.equal(s.phenEffectiveFmFirst,'normal');assert.equal(validStage('phenotype',4,s),false);
 for(const wrong of ['point','ci']){s=transition('phenotype',s,{phenContext:wrong});assert.equal(advance('phenotype',s).step,4);}
 s=normalizeCase('phenotype',JSON.parse(JSON.stringify(s)));assert.equal(s.phenContextFirst,'point');assert.equal(s.phenContext,'ci');
 s=transition('phenotype',s,{phenContext:'range'});assert.equal(validStage('phenotype',4,s),true);
 s=advance('phenotype',s);assert.equal(s.step,5);
 s=advance('phenotype',s);assert.equal(s.step,6);
 s=transition('phenotype',s,{phenVerdict:'compatible'});s=advance('phenotype',s);
 assert.equal(s.complete,true);
 s=normalizeCase('phenotype',JSON.parse(JSON.stringify(s)));
 assert.equal(s.complete,true);assert.equal(s.phenReferenceFirst,'swap');assert.equal(s.phenLowFmFirst,'same');assert.equal(s.phenDenominatorFirst,'normal');assert.equal(s.phenEffectiveFmFirst,'normal');assert.equal(s.phenContextFirst,'point');
 assert.equal(s.phenUnknownFmFirst,'point');const legacyFm={...s};delete legacyFm.phenUnknownFm;delete legacyFm.phenUnknownFmFirst;assert.equal(normalizeCase('phenotype',legacyFm).step,4);
 for(const key of ['phenEffectiveFm','phenContext']){const legacy={...s};delete legacy[key];delete legacy[key+'First'];assert.equal(normalizeCase('phenotype',legacy).step,4);}
 const legacyDen={...s};delete legacyDen.phenDenominator;delete legacyDen.phenDenominatorFirst;assert.equal(normalizeCase('phenotype',legacyDen).step,4);
 const legacyLow={...s};delete legacyLow.phenLowFm;delete legacyLow.phenLowFmFirst;
 assert.equal(normalizeCase('phenotype',legacyLow).step,4);
 const legacy={...s};delete legacy.phenReference;delete legacy.phenReferenceFirst;
 assert.equal(normalizeCase('phenotype',legacy).step,4);
 s=transition('phenotype',s,{phenReference:'normal-only'});
 assert.equal(s.step,4);assert.equal(s.complete,false);assert.equal(s.phenReferenceFirst,'swap');
 assert.equal(resetCase('phenotype',s).phenReferenceFirst,'pending');
 assert.equal(resetCase('phenotype',s).phenLowFmFirst,'pending');assert.equal(resetCase('phenotype',s).phenDenominatorFirst,'pending');assert.equal(resetCase('phenotype',s).phenUnknownFmFirst,'pending');
});
test('bilingual rendered transfer: no premature solution, option-specific correction and visible report',async()=>{
 let saved={phenotype:stage4('ratio')};
 globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(_,v)=>{saved=JSON.parse(v)}};
 const {mountConnectedCases}=await import('../portal/pgx/case-game.mjs?reference-render-test');
 const host={innerHTML:'',querySelectorAll(sel){
  if(sel==='[data-case-key]'){const selects=[...this.innerHTML.matchAll(/<select id="([^"]+)" data-case-key="([^"]+)"/g)].map(m=>{const el={id:m[1],dataset:{caseKey:m[2]},value:'',focus(){}};this[m[2]]=el;return el});const radios=[...this.innerHTML.matchAll(/<input type="radio" name="(?:phenUnknownFm|phenEffectiveFm|phenContext)" id="([^"]+)" data-case-key="([^"]+)" value="([^"]+)"/g)].map(m=>{const el={id:m[1],dataset:{caseKey:m[2]},value:m[3],focus(){}};this[m[2]+'-'+m[3]]=el;return el});return [...selects,...radios]}return [];
 },querySelector(sel){return this[sel]??(this[sel]={focus(){}})}};
 mountConnectedCases(host,'fr','case-phenotype');
 assert.match(host.innerHTML,/choisir la bonne référence/);assert.doesNotMatch(host.innerHTML,/CL pré =/);
 host.phenReference.value='swap';host.phenReference.onchange();
 assert.match(host.innerHTML,/Les rapports sont inversés/);assert.match(host.innerHTML,/CL pré =/);
 mountConnectedCases(host,'en','case-phenotype');
 assert.match(host.innerHTML,/The ratios are reversed/);
 host.phenReference.value='both';host.phenReference.onchange();
 assert.doesNotMatch(host.innerHTML,/data-low-fm-results/);assert.doesNotMatch(host.innerHTML,/data-low-fm-figure/);
 host.phenLowFm.value='double';host.phenLowFm.onchange();
 assert.match(host.innerHTML,/80% of normal CL comes from uninhibited pathways/);
 assert.match(host.innerHTML,/data-low-fm-results/);assert.match(host.innerHTML,/data-low-fm-figure/);assert.equal((host.innerHTML.match(/data-fm-row=/g)||[]).length,4);
 mountConnectedCases(host,'fr','case-phenotype');
 assert.match(host.innerHTML,/80 % de la CL normale provient de voies non inhibées/);
 host.phenLowFm.value='same';host.phenLowFm.onchange();
 assert.match(host.innerHTML,/recalculer la clairance totale/);
 host.phenLowFm.value='model';host.phenLowFm.onchange();
 assert.match(host.innerHTML,/5,9 % contre 50 %/);
 mountConnectedCases(host,'en','case-phenotype');
 assert.match(host.innerHTML,/5.9% versus 50%/);
 assert.doesNotMatch(host.innerHTML,/data-denominator-figure/);host.phenDenominator.value='normal';host.phenDenominator.onchange();assert.match(host.innerHTML,/combines the initial activity difference and inhibition/);assert.match(host.innerHTML,/data-denominator-figure/);
 mountConnectedCases(host,'fr','case-phenotype');assert.match(host.innerHTML,/ce contraste combine/);host.phenDenominator.value='other';host.phenDenominator.onchange();assert.match(host.innerHTML,/Son activité de départ diffère/);host.phenDenominator.value='self';host.phenDenominator.onchange();assert.match(host.innerHTML,/comparez la même personne à elle-même/);mountConnectedCases(host,'en','case-phenotype');
 assert.doesNotMatch(host.innerHTML,/data-unknown-fm-figure/);assert.equal((host.innerHTML.match(/type="radio" name="phenUnknownFm"/g)||[]).length,3);assert.match(host.innerHTML,/no finite upper bound without more information/);host['phenUnknownFm-point'].onchange();assert.match(host.innerHTML,/genotype and assumed activity cannot select that point/);assert.match(host.innerHTML,/data-unknown-fm-figure/);host['phenUnknownFm-universal'].onchange();assert.match(host.innerHTML,/no finite upper bound follows/);mountConnectedCases(host,'fr','case-phenotype');assert.match(host.innerHTML,/aucune borne supérieure finie/);host['phenUnknownFm-conditional'].onchange();mountConnectedCases(host,'en','case-phenotype');assert.match(host.innerHTML,/not a confidence interval/);
 assert.doesNotMatch(host.innerHTML,/data-effective-fm-figure/);host['phenEffectiveFm-normal'].onchange();assert.match(host.innerHTML,/Revise:/);assert.match(host.innerHTML,/data-effective-fm-figure/);
 host['phenEffectiveFm-combined'].onchange();assert.match(host.innerHTML,/combines both effects/);host['phenEffectiveFm-self'].onchange();
 assert.match(host.innerHTML,/0.40\/0.60 = 2\/3/);assert.doesNotMatch(host.innerHTML,/data-context-fm-figure/);
 host['phenContext-point'].onchange();assert.match(host.innerHTML,/assumes exactly i = 0.50/);host['phenContext-ci'].onchange();assert.match(host.innerHTML,/not from sampling/);
 mountConnectedCases(host,'fr','case-phenotype');assert.match(host.innerHTML,/non d’un échantillonnage/);host['phenContext-range'].onchange();
 mountConnectedCases(host,'en','case-phenotype');assert.match(host.innerHTML,/Calculated bounds:/);assert.match(host.innerHTML,/Calculated bounds: ×1\.2–×2(?:[.<]|\s)/);assert.equal(saved.phenotype.phenEffectiveFmFirst,'normal');assert.equal(saved.phenotype.phenContextFirst,'point');
 host['#case-next'].onclick();host['#case-next'].onclick();
 host.phenVerdict.value='compatible';host.phenVerdict.onchange();
 assert.match(host.innerHTML,/First choice: ×1\.5 versus normal;/);
 assert.match(host.innerHTML,/Final choice: ×2\.5 versus normal;/);
 assert.equal(saved.phenotype.phenReferenceFirst,'swap');
 assert.equal(saved.phenotype.phenLowFmFirst,'double');assert.equal(saved.phenotype.phenDenominatorFirst,'normal');assert.equal(saved.phenotype.phenUnknownFmFirst,'point');assert.match(host.innerHTML,/Why revise: ×1.5 assumes fm = 80%/);assert.match(host.innerHTML,/Why revise: You obtain ×2.5/);
 assert.match(host.innerHTML,/Why revise the first choice: Doubling AUC/);
 assert.match(host.innerHTML,/Final choice: ×1\.06/);
 delete globalThis.localStorage;
});

test('cumulative PREPARE local abstention blocks both unsupported predictions and preserves history',()=>{
 let s=defaultCase('prepare');
 const choose=(patch)=>{s=transition('prepare',s,patch)};
 const next=()=>{s=advance('prepare',s)};
 next();choose({pop:'actionable'});next();choose({preparePrediction:'lower'});next();next();
 choose({design:'cluster',prepareMix:'weighted',prepareJoint:'common'});next();assert.equal(s.step,5);
 choose({prepareTransport:'larger',prepareBenefit:'b',prepareEvidence:'joint'});
 for(const choice of ['forecast','zero','abstain']){
  choose({prepareLocal:choice});s.history=recordViewed('prepare',s);
  assert.equal(validStage('prepare',5,s),choice==='abstain');
 }
 assert.deepEqual(s.history.filter(x=>x.kind==='local').map(x=>x.choice),['forecast','zero','abstain']);
 next();choose({prepareVerdict:'context'});next();assert.equal(s.complete,true);
 s=normalizeCase('prepare',JSON.parse(JSON.stringify(s)));
 assert.equal(s.complete,true);assert.equal(s.phenReference,undefined);
 assert.deepEqual(s.history.filter(x=>x.kind==='local').map(x=>x.choice),['forecast','zero','abstain']);
 assert.equal(defaultCase('mechanistic').prepareLocal,undefined);
});

test('PREPARE prediction precedes constant-RR sensitivity output and local abstention history',async()=>{
 let p=defaultCase('prepare');const choose=patch=>p=transition('prepare',p,patch),next=()=>p=advance('prepare',p);
 next();choose({pop:'actionable'});next();choose({preparePrediction:'lower'});next();next();choose({design:'cluster',prepareMix:'weighted',prepareJoint:'common'});next();
 let saved={prepare:p};globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(_,v)=>{saved=JSON.parse(v)}};
 const {mountConnectedCases}=await import('../portal/pgx/case-game.mjs?prepare-transport-render');
 const host={innerHTML:'',querySelectorAll(sel){
  if(sel==='[data-case-key]'){const selects=[...this.innerHTML.matchAll(/<select id="([^"]+)" data-case-key="([^"]+)"/g)].map(m=>{const el={id:m[1],dataset:{caseKey:m[2]},value:'',focus(){}};this[m[2]]=el;return el});const radios=[...this.innerHTML.matchAll(/<input type="radio" name="phenUnknownFm" id="([^"]+)" data-case-key="([^"]+)" value="([^"]+)"/g)].map(m=>{const el={id:m[1],dataset:{caseKey:m[2]},value:m[3],focus(){}};this[m[2]+'-'+m[3]]=el;return el});return [...selects,...radios]}return [];
 },querySelector(sel){return this[sel]??(this[sel]={focus(){}})}};
 try{
  mountConnectedCases(host,'en','case-prepare');
  assert.doesNotMatch(host.innerHTML,/id="case-baseline"/);assert.doesNotMatch(host.innerHTML,/Simulated absolute difference/);
  host.prepareTransport.value='same';host.prepareTransport.onchange();
  assert.match(host.innerHTML,/id="case-baseline"/);assert.match(host.innerHTML,/Simulated absolute difference/);
  host.prepareLocal.value='forecast';host.prepareLocal.onchange();
  assert.match(host.innerHTML,/assumed, unmeasured RR/);
  host.prepareLocal.value='abstain';host.prepareLocal.onchange();
  assert.match(host.innerHTML,/not estimable: local RR unknown/);
 }finally{delete globalThis.localStorage}
});

test('connected-control redraw keeps focus below sticky header, clamped to document',async()=>{
 const {focusConnectedControl}=await import('../portal/pgx/case-game.mjs');
 let focused,scroll,rect={top:40,bottom:84};
 const node={focus:o=>{focused=o},getBoundingClientRect:()=>rect};
 const header={getBoundingClientRect:()=>({bottom:62}),position:'sticky'},notSticky={getBoundingClientRect:()=>({bottom:700}),position:'static'};
 globalThis.document={querySelectorAll:()=>[header,notSticky],documentElement:{scrollHeight:2200}};
 globalThis.window={innerHeight:900,scrollY:500,getComputedStyle:e=>({position:e.position}),scrollTo:o=>{scroll=o}};
 try{
  focusConnectedControl(node);assert.deepEqual(focused,{preventScroll:true});assert.equal(scroll.top,470);
  scroll=undefined;rect={top:100,bottom:150};focusConnectedControl(node);assert.equal(scroll,undefined);
  rect={top:2000,bottom:2044};focusConnectedControl(node);assert.equal(scroll.top,1300);
 }finally{delete globalThis.window;delete globalThis.document}
});

test('low-fm comparison derives both exposure ratios from total clearance',()=>{
 const a=phenotypeLowFmWitness();
 near(a.before,.9);near(a.after,.85);near(a.ratio,18/17);
 near(a.highBefore,.6);near(a.highAfter,.4);near(a.highRatio,1.5);
 assert.ok(a.ratio<a.highRatio);
});

test('clearance visual partitions use the exact two-substrate witness',()=>{
 const rows=phenotypeLowFmClearanceRows();
 assert.equal(rows.length,4);
 for(const [i,[fm,state,other,cyp,total]] of [[.8,'before',.2,.4,.6],[.8,'after',.2,.2,.4],[.2,'before',.8,.1,.9],[.2,'after',.8,.05,.85]].entries()){
  const row=rows[i];near(row.fm,fm);assert.equal(row.state,state);near(row.other,other);near(row.cyp,cyp);near(row.total,total);near(row.other+row.cyp,row.total);
 }
});

test('attribution decomposes normal-reference exposure into baseline and within-person contrasts',()=>{const a=phenotypeDenominatorWitness();near(a.normal,2.5);near(a.self,1.5);near(a.other,5/3);near(a.genetic,5/3);near(a.genetic*a.self,a.normal);assert.ok(a.self<a.normal);});

test('unknown fm gives only conditional bounds and stronger inhibition changes the upper endpoint',()=>{
 for(const g of [.25,.5,1]) for(const i of [.01,.25,.5,1]){
  let last=1;
  for(let n=0;n<=100;n++){const r=phenotypeUnknownFmRatio(n/100,g,i);assert.ok(r>=last-1e-12&&r<=1/i+1e-12);last=r;}
  near(phenotypeUnknownFmRatio(0,g,i),1);near(phenotypeUnknownFmRatio(1,g,i),1/i);
 }
 near(phenotypeUnknownFmRatio(.5,.5,.5),1.2);near(phenotypeUnknownFmRatio(1,.5,.25),4);
 for(const args of [[-1],[1.1],[NaN],[.5,0],[.5,.5,0],[.5,.5,1.1]])assert.equal(phenotypeUnknownFmRatio(...args),null);
});

test('effective subject-specific fraction decomposes additional inhibition without changing the normal reference',()=>{
 const w=phenotypeEffectiveFractionWitness();near(w.alternative,.2);near(w.normalCyp,.8);near(w.beforeCyp,.4);near(w.duringCyp,.2);near(w.effective,2/3);near(w.ratio,1.5);near(w.normalReferenceRatio,2.5);near(w.incorrectNormalFractionRatio,5/3);
 for(let n=0;n<=100;n++)for(const g of [.1,.5,1])for(const i of [.1,.25,.5,1]){
  const fm=n/100,a=phenotypeEffectiveFractionWitness(fm,g,i);near(a.ratio,1/(1-a.effective+a.effective*i));near(a.ratio,phenotypeUnknownFmRatio(fm,g,i));near(a.normalReferenceRatio,1/a.during);assert.ok(a.effective>=0&&a.effective<=1);
 }
 for(const args of [[-1],[1.1],[NaN],[.5,0],[.5,.5,0]])assert.equal(phenotypeEffectiveFractionWitness(...args),null);
 for(const method of ['joint','ratio']){
  let s=stage4(method);
  s=transition('phenotype',s,{phenEffectiveFm:'normal'});s=transition('phenotype',s,{phenEffectiveFm:'self'});
  s=normalizeCase('phenotype',JSON.parse(JSON.stringify(s)));assert.equal(s.phenEffectiveFmFirst,'normal');assert.equal(s.phenEffectiveFm,'self');
  assert.equal(normalizeCase('phenotype',{phenEffectiveFm:'bogus'}).phenEffectiveFm,'pending');
  assert.equal(defaultCase('phenotype').phenEffectiveFm,'pending');
 }
});

test('contextual activity interval preserves denominator and distinguishes zero-clearance cases',()=>{
 const f=contextualExposure,range=f({fm:.8,g:.5,iMin:.25,iMax:.75});
 assert.equal(range.status,'conditional');near(range.min,1.2);near(range.max,2);near(f({fm:.8,g:.5,iMin:0,iMax:1}).max,3);
 assert.deepEqual(f({fm:1,g:1,iMin:0,iMax:.5}),{status:'unbounded',min:2});
 assert.deepEqual(f({fm:1,g:0,iMin:0,iMax:1}),{status:'undefined-baseline'});
 assert.deepEqual(f({fm:1,g:1,iMin:0,iMax:0}),{status:'no-finite-exposure'});
 assert.deepEqual(f({fm:0,g:1,iMin:0,iMax:1}),{status:'conditional',min:1,max:1});
 assert.throws(()=>f({fm:.8,g:.5,iMin:.8,iMax:.2}),RangeError);
 for(let n=0;n<100;n++)for(const g of [.1,.5,1,2]){const fm=n/100,r=f({fm,g,iMin:0,iMax:1});near(r.min,1);near(r.max,(1-fm+fm*g)/(1-fm));}
 for(const method of ['joint','ratio']){let s=stage4(method);s=transition('phenotype',s,{phenContext:'ci'});s=transition('phenotype',s,{phenContext:'range'});s=normalizeCase('phenotype',JSON.parse(JSON.stringify(s)));assert.equal(s.phenContextFirst,'ci');assert.equal(s.phenContext,'range');assert.equal(defaultCase('phenotype').phenContext,'pending');}
});

test('mechanistic recovery retains first error across reload and invalidates on changed turnover',()=>{
 let s=defaultCase('mechanistic');s={...s,buildA:'1',buildB:'2',prediction:'higher',recoveryPrediction:'lower',step:4,unlocked:4};for(const wrong of ['baseline','frozen']){s=transition('mechanistic',s,{recoveryQuant:wrong});assert.equal(advance('mechanistic',s).step,4);}s=normalizeCase('mechanistic',JSON.parse(JSON.stringify(s)));assert.equal(s.recoveryQuantFirst,'baseline');assert.equal(s.recoveryQuant,'frozen');s=transition('mechanistic',s,{recoveryQuant:'integral'});assert.equal(s.recoveryQuantFirst,'baseline');assert.equal(advance('mechanistic',s).step,5);s=advance('mechanistic',s);s=transition('mechanistic',s,{half:72});assert.equal(s.recoveryQuant,'pending');assert.equal(s.recoveryQuantFirst,'pending');assert.equal(s.step,2);
});
