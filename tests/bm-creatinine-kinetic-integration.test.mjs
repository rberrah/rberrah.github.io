import test from 'node:test';
import assert from 'node:assert/strict';

test('guided assay actual event integration, persistence, report/export and legacy rewind',async()=>{
 const saved=new Map(), listeners={};let downloaded;
 const root={innerHTML:'',addEventListener:(type,fn)=>{listeners[type]=fn},querySelector:()=>({focus(){},setAttribute(){}})};
 const locale={lang:'fr'};
 globalThis.document={documentElement:locale,getElementById:id=>id==='assay-case'?root:null,createElement:()=>({click(){}})};
 globalThis.localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
 globalThis.MutationObserver=class{observe(){}};
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
 URL.createObjectURL=x=>{downloaded=x;return 'blob:test'};URL.revokeObjectURL=()=>{};
 const change=(field,value)=>listeners.change({target:{dataset:{caseField:field},value}});
 const click=(attribute,value)=>listeners.click({target:{closest:()=>({hasAttribute:k=>k===attribute,dataset:attribute==='data-case-nav'?{caseNav:value}:{}})}});
 const next=()=>click('data-case-nav','1'), key='bm-progress-v1:assay-case-v4',state=()=>JSON.parse(saved.get(key)).controls;
 try{
  await import('../portal/biomarkers/src/assay-ui.mjs?kinetic-guided-1');
  change('hypothesis','signal');change('experiment','controlled');change('prediction','same');click('data-case-run');change('mechanism','signal');
  change('bioPrediction','filtration');change('bioMeasurement','repeat');next();assert.equal(state().stage,'0');
  change('bioMeasurement','independent-filtration');change('bioConclusion','production');change('bioTransfer','1.5');
  change('bioKinetics','steady');next();assert.equal(state().stage,'0');assert.doesNotMatch(root.innerHTML,/data-case-field="bioKineticForecast"/);
  await import('../portal/biomarkers/src/assay-ui.mjs?kinetic-guided-2');
  assert.equal(state().bioKinetics,'steady');assert.match(root.innerHTML,/0[.,]667/);
  change('bioKinetics','transient');change('bioKineticForecast','2');next();assert.equal(state().stage,'0');
  locale.lang='en';await import('../portal/biomarkers/src/assay-ui.mjs?kinetic-guided-3');
  assert.match(root.innerHTML,/equilibrium limit/);assert.equal(state().bioKineticForecast,'2');
  change('bioKineticForecast','1.75');next();assert.equal(state().stage,'1');
  change('designChoice','complete');next();assert.equal(state().stage,'2');next();assert.equal(state().stage,'2');change('precisionPrediction','different');next();assert.equal(state().stage,'2');change('precisionTransfer','higher');next();assert.equal(state().stage,'3');click('data-case-worked');next();next();assert.equal(state().stage,'5');
  assert.match(root.innerHTML,/First forecast at two half-lives: ×2/);
  click('data-case-export');const report=JSON.parse(await downloaded.text()).guidedInvestigation.biologicalDiscordance;
  assert.equal(report.completed,true);assert.equal(report.kinetics.firstChoice,'steady');assert.equal(report.kinetics.forecast.firstChoice,'2');assert.equal(report.kinetics.forecast.choice,'1.75');
  const legacy=JSON.parse(saved.get(key));for(const p of ['bioKinetics','bioFirstKinetics','bioKineticForecast','bioFirstKineticForecast'])delete legacy.controls[p];saved.set(key,JSON.stringify(legacy));
  await import('../portal/biomarkers/src/assay-ui.mjs?kinetic-guided-4');assert.equal(state().stage,'0');assert.match(root.innerHTML,/data-case-field="bioKinetics"/);next();assert.equal(state().stage,'0');
 }finally{
  URL.createObjectURL=create;URL.revokeObjectURL=revoke;delete globalThis.document;delete globalThis.localStorage;delete globalThis.MutationObserver;
 }
});

