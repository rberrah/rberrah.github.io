// @ts-nocheck
// PRIVATE HANDOFF: copy this spec into the coordinator's existing mounted suite.
// Do not replace the strict existing Bm tests or run against an older public version.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base=(process.env.PORTAL_E2E_URL||'http://127.0.0.1:4181')+'/biomarkers/';
const manifest=JSON.parse(readFileSync('integration/biomarkers-static.json','utf8'));
const expected={ 'src/troponin-ui.mjs':'051d32d2ab0c0c7aefb9f66dfe59df627b6a18546eb4e4b860ca3be353446a75', 'src/fit-validation-ui.mjs':'b1d681e476dbb9b13040cabe608fd4b8830ac7127c235316fa5e03234acb7fc9', 'src/learning.css':'aa659c8fb741ca99c90666f4d85a4c8815c3cfe7d56910b9e50fc060d740c931', 'game/index.html':'db18e7a1871011d2bbfa0a43df4a857afae397ea85a8d436154897327a20ea21','src/assay-ui.mjs':'5b9f9e51ea836437a0f73fbb7856ab0eda129d494eb44aae1f1b795f3afc2621','src/assay.mjs':'535265d7f3cf955242943f8766c056b983f9064a83ec23fc35b0fb8414874eaa','src/creatinine-discordance.mjs':'328b506b08ef0f89fac315e3a71aa97ebe5d050df5f7de60a1553bd19daf2efc', 'src/mechanism-identifiability.mjs':'735047f9c478411fa435e8d725789df939e4407f45ab9630988a4ed084d051cf','src/progress.mjs':'01ae3a1cb12700e5d99d77f28704cb9684533873996c76719f1dfdc519318422','src/reference-journey.mjs':'1e5763fee63f8807b401369b70b4115967c2c736a348d710e881efcb3234d2b2' };
test('Bm v1.2.2 exact mounted assets (no stale candidate)',async({request})=>{
 test.setTimeout(120000);
 expect(Object.keys(manifest)).toHaveLength(70);
 expect(Object.keys(manifest).filter(p=>p.endsWith('index.html'))).toHaveLength(22);
 for(const [p,h] of Object.entries(expected))expect(manifest[p],p).toBe(h);
 for(const [p,h] of Object.entries(manifest)){
  const r=await request.get(base+p);expect(r.status(),p).toBe(200);
  expect(createHash('sha256').update(await r.body()).digest('hex'),p).toBe(h);
 }
});
// Complete the mandatory fictional biological and kinetic challenge, with recoverable wrong answers.
async function completeBiologicalChallenges(root,{recover=false,reload=false}={}){
 const field=k=>root.locator('[data-case-field="'+k+'"]'),next=root.locator('[data-case-nav="1"]');
 await expect(next).toBeDisabled();
 await field('bioPrediction').selectOption('filtration');
 if(recover){await field('bioMeasurement').selectOption('repeat');await expect(next).toBeDisabled();await expect(root.locator('[data-creatinine-discordance-feedback]')).toContainText(/production ×2|generation ×2/);}
 await field('bioMeasurement').selectOption('independent-filtration');
 if(recover){await field('bioConclusion').selectOption('filtration');await expect(next).toBeDisabled();}
 await field('bioConclusion').selectOption('production');
 if(recover){await field('bioTransfer').selectOption('0.75');await expect(next).toBeDisabled();}
 await field('bioTransfer').selectOption('1.5');
 await expect(field('bioKineticForecast')).toHaveCount(0);
 if(recover){await field('bioKinetics').selectOption('steady');await expect(next).toBeDisabled();await expect(root.locator('[data-creatinine-kinetics-feedback]')).toContainText(/0[.,]667/);}
 await field('bioKinetics').selectOption('transient');
 if(recover){await field('bioKineticForecast').selectOption('2');await expect(next).toBeDisabled();await expect(root.locator('[data-creatinine-kinetics-forecast-feedback]')).toContainText(/un quart|a quarter/);
  if(reload){await root.page().reload();await expect(field('bioKineticForecast')).toHaveValue('2');await expect(next).toBeDisabled();}
 }
 await field('bioKineticForecast').selectOption('1.75');
 await expect(root.locator('[data-creatinine-kinetics] table')).toContainText(/1[.,]75/);
 await expect(root.locator('[data-creatinine-kinetic-equation]')).toContainText('C/C₀');
 const kinetics=root.locator('[data-creatinine-kinetics] .bm-cr-table-scroll');
 await expect(kinetics.locator('tbody tr').nth(2)).toContainText(/(?:Écart|Gap) 0[.,]25/);
 expect(await kinetics.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await kinetics.locator('tbody tr').nth(2).locator('td').evaluate(cell=>{const box=cell.getBoundingClientRect(),frame=cell.closest('.bm-cr-table-scroll').getBoundingClientRect();return box.left>=frame.left-1&&box.right<=frame.right+1&&box.width>0})).toBe(true);
 await expect(next).toBeEnabled();
}

const loc=(fr,en,lang)=>lang==='fr'?fr:en;
const opts=(root,prefix,k)=>root.locator('[data-'+prefix+'-field="'+k+'"]');
const step=(root,prefix)=>root.locator('[data-'+prefix+'-nav="1"]');
const errorsFor=page=>{const errors=[];page.on('pageerror',e=>errors.push(String(e)));return errors};
async function prepare(page,width,theme){
 await page.setViewportSize({width,height:900});
 await page.emulateMedia({colorScheme:theme});
 await page.addInitScript(t=>{try{localStorage.setItem('pk-theme',t)}catch{}},theme);
}
async function open(page,route,lang,hash=''){
 // Force a document navigation: changing only a fragment otherwise returns no response.
 await page.goto('about:blank');
 const r=await page.goto(base+route+'?lang='+lang+hash,{waitUntil:'load'});
 expect(r?.status()).toBe(200);
 await expect(page.locator('html')).toHaveAttribute('lang',lang);
 await expect(page.locator('main h1')).toHaveCount(1);
}
async function noOverflow(page){
 const layout=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
 expect(layout.scrollWidth,JSON.stringify(layout)).toBeLessThanOrEqual(layout.width);
}
async function download(page,button){
 const [d]=await Promise.all([page.waitForEvent('download'),button.click()]);
 expect(d.suggestedFilename()).toMatch(/^bm-.*\.json$/);
 return JSON.parse(readFileSync(await d.path(),'utf8'));
}
async function calculate(root,selector,bad,good,next){
 const form=root.locator(selector),input=form.locator('input'),submit=form.locator('button[type=submit]');
 await input.fill(bad);await submit.click();await expect(next).toBeDisabled();
 await input.fill(good);await submit.click();await expect(next).toBeEnabled();
}
async function chooseExperiment(page,root,selector,kind,lang,info){
 const panel=root.locator('.bm-identification'),select=root.locator(selector);
 if(!await select.isVisible())await panel.locator('summary').click();
 await expect(select).toBeVisible();
 await select.selectOption('repeat');
 await expect(panel.locator('summary')).toContainText(loc('Non discriminante','Not discriminating',lang));
 await expect(panel.locator('.bm-identification-band-case')).toHaveCount(2);
 for(const card of await panel.locator('.bm-identification-band-case').all())await expect(card).toContainText(loc('Plages superposées ou jointives','Overlapping or touching ranges',lang));
 if(kind==='tro'){
  await select.selectOption('controlled');
  await expect(panel.locator('summary')).toContainText(loc('Non discriminante','Not discriminating',lang));
 }
 await select.selectOption(info);
 await expect(panel.locator('summary')).toContainText(loc('Discriminante dans ce modèle','Discriminating in this model',lang));
 const cards=panel.locator('.bm-identification-band-case');
 await expect(cards.nth(0)).toContainText(loc('Plages disjointes','Disjoint ranges',lang));
 await expect(cards.nth(1)).toContainText(kind==='tro'?loc('Plages disjointes','Disjoint ranges',lang):loc('Plages superposées ou jointives','Overlapping or touching ranges',lang));
 await expect(panel.locator('.bm-identification-band')).toHaveCount(4);
 const bounded=await panel.locator('.bm-identification-band').evaluateAll(nodes=>nodes.every(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1&&r.width>0}));
 expect(bounded).toBe(true);
 await noOverflow(page);
 return panel;
}
function assertExperiment(report,kind,choice){
 const x=report.mechanisticInvestigation;
 expect(x.synthetic).toBe(true);expect(x.kind).toBe(kind);expect(x.choice).toBe(choice);
 expect(x.initial[0]).toBeCloseTo(x.initial[1],8);
 expect(x.status).toBe('discriminating-under-model');
 const expectedCritical={cr:1/9,fit:.17157287525381,tro:.57620569102221};
 expect(x.sensitivity.criticalRelativeError).toBeCloseTo(expectedCritical[kind],10);
 expect(x.sensitivity.scenarios.map(s=>s.disjoint)).toEqual([true,kind==='tro']);
}
async function clearExperiment(root,selector){
 const select=root.locator(selector);
 await select.selectOption('pending');
 await expect(select).toBeVisible();await expect(select).toBeFocused();
 await expect(root.locator('.bm-identification-band-case')).toHaveCount(0);
}
async function capture(panel,testInfo,name){
 const capturePath=testInfo.outputPath(name+'.png');
 await panel.screenshot({path:capturePath,animations:'disabled'});
 await testInfo.attach(name,{path:capturePath,contentType:'image/png'});
 const id=await panel.evaluate(e=>e.closest('#assay-case,#fit-case,[data-tro-game]')?.id||'');
 const scope=id?'#'+id+' .bm-identification':'[data-tro-game] .bm-identification';
 const scan=await new AxeBuilder({page:panel.page()}).include(scope).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();
 await testInfo.attach(name+'-axe',{body:JSON.stringify({violations:scan.violations,incomplete:scan.incomplete},null,2),contentType:'application/json'});
 expect(scan.violations,JSON.stringify(scan.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})))).toEqual([]);
}

// Measured correction only. Reference component PNG dimensions from exact
// 1bf520c0 artifact15819472260 (FR320 light, content width254px).
const compactReference={fitControl:6192,fitReport:6292,troSerial:5818,troReport:3884};
async function compactGeometry(root,testInfo,kind,state,width,lang,theme,{expanded=false,baseline=null,limit=null}={}){
 const page=root.page(),g=await root.evaluate(el=>{
  const r=el.getBoundingClientRect(),visible=n=>n.getClientRects().length&&n.checkVisibility();
  const overlaps=[...el.querySelectorAll('.bm-compact-numbers>div')].filter(visible).filter(n=>{const a=n.querySelector('dt').getBoundingClientRect(),b=n.querySelector('dd').getBoundingClientRect();return a.right>b.left+1||b.right>r.right+1}).length;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),choices=[...el.querySelectorAll('select')].filter(visible).map(n=>{const st=getComputedStyle(n);ctx.font=st.fontWeight+' '+st.fontSize+' '+st.fontFamily;const t=n.selectedOptions[0]?.textContent||'',available=n.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight)-24;return {field:n.dataset.fitField||n.dataset.troPilot||n.getAttribute('aria-label')||n.outerHTML.slice(0,90),text:t,needed:Math.ceil(ctx.measureText(t).width),available:Math.floor(available)}});
  return {height:Math.round(r.height),width:Math.round(r.width),viewport:innerWidth,overlaps,choices};
 });
 expect(g.overlaps).toBe(0);
 if(width<=390&&!expanded)for(const item of g.choices)expect(item.needed,JSON.stringify(item)).toBeLessThanOrEqual(item.available+8);
 const comparable=width===320&&lang==='fr'&&theme==='light';
 if(comparable&&baseline!==null){expect(g.width).toBe(254);if(limit!==null)expect(g.height,kind+' '+state).toBeLessThan(baseline*limit);}
 const evidence={kind,state,width,lang,theme,expanded,referenceHeight:comparable?baseline:null,ratio:comparable&&baseline?g.height/baseline:null,...g};
 console.log('BM_COMPACT_GEOMETRY '+JSON.stringify(evidence));await testInfo.attach(kind+'-'+state+'-geometry',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
 const heading=root.locator('h3').first();await heading.evaluate(n=>{n.focus({preventScroll:true});const h=document.querySelector('.mirror-header')?.getBoundingClientRect().bottom??0;n.style.scrollMarginTop=Math.ceil(h+12)+'px';n.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'})});
 const viewport=testInfo.outputPath(kind+'-'+state+'-top-viewport.png');await page.screenshot({path:viewport,fullPage:false,animations:'disabled'});await testInfo.attach(kind+'-'+state+'-top-viewport',{path:viewport,contentType:'image/png'});
 const component=testInfo.outputPath(kind+'-'+state+'-component.png');await root.screenshot({path:component,animations:'disabled'});await testInfo.attach(kind+'-'+state+'-component',{path:component,contentType:'image/png'});
 return evidence;
}
async function stageFocus(root){
 const h=root.locator('h3').first();await expect(h).toBeFocused();
 const geometry=await h.evaluate(n=>{const r=n.getBoundingClientRect(),header=document.querySelector('.mirror-header')?.getBoundingClientRect();return {top:r.top,bottom:r.bottom,header:header?.bottom??0,viewport:innerHeight}});
 expect(geometry.top).toBeGreaterThanOrEqual(geometry.header-1);expect(geometry.bottom).toBeLessThanOrEqual(geometry.viewport);
}
async function expandAll(root){
 const details=root.locator('details');
 await details.evaluateAll(nodes=>{for(const n of nodes)n.open=true});
}

for(const width of [320,390,1440])for(const lang of ['fr','en'])for(const theme of ['light','dark']){
 const suffix=width+' '+lang+' '+theme;
 const dec=v=>lang==='fr'?v.replace('.',','):v;
 test('Bm v1.2.2 creatinine investigation '+suffix,async({page},testInfo)=>{
  test.setTimeout(120000);const errors=errorsFor(page);await prepare(page,width,theme);
  await open(page,'game/',lang,'#assay-study');const root=page.locator('#assay-case'),next=step(root,'case'),field=k=>opts(root,'case',k);
  await root.locator('[data-case-reset]').click();await expect(field('cv')).toHaveCount(0);
  await field('hypothesis').selectOption('production');await field('experiment').selectOption('repeat');await field('prediction').selectOption('different');await root.locator('[data-case-run]').click();
  await expect(root.locator('[data-case-observation]')).toBeVisible();await expect(next).toBeDisabled();
  await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await root.locator('[data-case-run]').click();
  await expect(root.locator('.bm-identification-chart')).toContainText(loc('87,27','87.27',lang));
  const result=root.locator('[data-case-observation]').locator('..');
  await result.locator('details summary').click();await expect(result).toContainText(loc('Plages disjointes','Disjoint ranges',lang));await expect(result).toContainText(loc('Plages superposées ou jointives','Overlapping or touching ranges',lang));
  const bars=result.locator('.bm-quantity-fill');await expect(bars).toHaveCount(2);
  expect(await bars.evaluateAll(nodes=>nodes.every(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.width>0&&r.left>=p.left-1&&r.right<=p.right+1}))).toBe(true);
  await noOverflow(page);
  const capturePath=testInfo.outputPath('creatinine-bounded-error.png');await result.screenshot({path:capturePath,animations:'disabled'});await testInfo.attach('creatinine-bounded-error',{path:capturePath,contentType:'image/png'});
  const scan=await new AxeBuilder({page}).include('#assay-case').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();await testInfo.attach('creatinine-bounded-error-axe',{body:JSON.stringify({violations:scan.violations,incomplete:scan.incomplete},null,2),contentType:'application/json'});expect(scan.violations).toEqual([]);
  await field('mechanism').selectOption('signal');await completeBiologicalChallenges(root,{recover:true,reload:true});await next.click();await field('context').selectOption('interference');await field('designChoice').selectOption('complete');
  await next.click();
  await expect(root.locator('[data-precision-figure]')).toHaveCount(0);await field('precisionPrediction').selectOption('same');await expect(next).toBeDisabled();await expect(root.locator('[data-precision-figure="matched"]')).toBeVisible();await expect(root.locator('[data-precision-figure="open"]')).toHaveCount(0);await field('precisionPrediction').selectOption('different');
  await field('precisionTransfer').selectOption('lower');await expect(next).toBeDisabled();await expect(root.locator('[data-precision-figure="open"]')).toBeVisible();
  const panel=root.locator('[data-precision-panel]');await noOverflow(page);await expect(panel.locator('[data-precision-row]')).toHaveCount(4);
  const rows=await panel.locator('[data-precision-row]').evaluateAll(nodes=>nodes.map(el=>({sd:Number(el.dataset.sd),width:parseFloat(el.querySelector('[data-precision-bar]').style.width),inside:el.getBoundingClientRect().right<=el.closest('figure').getBoundingClientRect().right+1})));
  const expected=[1.0848,9.471052,1.333633,2.39308];for(let i=0;i<rows.length;i++){expect(rows[i].sd).toBeCloseTo(expected[i],8);expect(Math.abs(rows[i].width-10*expected[i])).toBeLessThan(.0001);expect(rows[i].inside).toBe(true);}
  await panel.screenshot({path:testInfo.outputPath('creatinine-precision-wrong.png'),animations:'disabled'});await field('precisionTransfer').selectOption('same');await expect(next).toBeDisabled();await page.reload();await expect(field('precisionTransfer')).toHaveValue('same');await expect(next).toBeDisabled();
  await field('precisionTransfer').selectOption('higher');await expect(next).toBeEnabled();await panel.screenshot({path:testInfo.outputPath('creatinine-precision-correct.png'),animations:'disabled'});await next.click();
  await calculate(root,'[data-case-calculation]','7.37e-2',dec('0.07'),next);
  await next.click();await next.click();await field('conclusion').selectOption('conditional');await field('plan').selectOption('paired');
  let r=await download(page,root.locator('[data-case-export]'));
  expect(r.guidedInvestigation.biologicalDiscordance.completed).toBe(true);expect(r.guidedInvestigation.biologicalDiscordance.kinetics.firstChoice).toBe('steady');expect(r.guidedInvestigation.biologicalDiscordance.kinetics.forecast.firstChoice).toBe('2');expect(r.guidedInvestigation.biologicalDiscordance.kinetics.forecast.choice).toBe('1.75');
  assertExperiment(r,'cr','controlled');expect(r.status).toBe('reasoned-teaching-assessment');expect(r.learning.precision).toMatchObject({first:'same',final:'different',transferFirst:'lower',transferFinal:'higher',complete:true});
  expect(r.syntheticMechanism.scenario).toBe('interference');expect(r.publishedAggregates.qc).toHaveLength(4);
  expect(r.results.contextualCandidates).not.toContain('matched');
  expect(r.guidedInvestigation.criteriaLocked).toBe(true);expect(r.guidedInvestigation.experiments.map(x=>x.result.status)).toEqual(['not-discriminating','discriminating-under-model']);
  await page.reload();await expect(root.locator('[data-case-export]')).toBeVisible();
  expect((await download(page,root.locator('[data-case-export]'))).guidedInvestigation).toEqual(r.guidedInvestigation);
  await open(page,'game/',lang,'#assay-interpret');const review=page.locator('#assay-review');
  await review.locator('[data-case-reset]').click();await opts(review,'case','biologicalScenario').selectOption('reference');
  await chooseExperiment(page,review,'[data-case-field="investigation"]','cr',lang,'controlled');
  await opts(review,'case','conclusion').selectOption('defer');await opts(review,'case','plan').selectOption('paired');
  r=await download(page,review.locator('[data-case-export]'));assertExperiment(r,'cr','controlled');expect(r.syntheticMechanism.scenario).toBe('reference');expect(r.mode).toBe('independent');
  // The independent panel still supports clearing the experiment, retaining original regression.
  await clearExperiment(review,'[data-case-field="investigation"]');
  r=await download(page,review.locator('[data-case-export]'));expect(r.mechanisticInvestigation.sensitivity).toBeNull();expect(r.status).toBe('reasoned-teaching-assessment');
  await noOverflow(page);expect(errors).toEqual([]);
 });
 test('Bm v1.2.2 FIT investigation '+suffix,async({page},testInfo)=>{
  test.setTimeout(120000);const errors=errorsFor(page);await prepare(page,width,theme);
  await open(page,'game/',lang,'#fit-study');const root=page.locator('#fit-case'),next=step(root,'fit'),field=k=>opts(root,'fit',k);
  const run=root.locator('[data-fit-run]'),back=root.locator('[data-fit-nav="-1"]');
  const snapshot=async(name,focus=false)=>{
   await noOverflow(page);
   const geometry=await root.evaluate(el=>{const rect=n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,left:r.left,right:r.right}};return {progress:rect(el.querySelector('.bm-fit-progress')),steps:[...el.querySelectorAll('.bm-fit-progress li')].map(rect),active:el.contains(document.activeElement)?rect(document.activeElement):null,header:rect(document.querySelector('.mirror-header')),viewport:innerHeight}});
   expect(geometry.progress.height).toBeLessThanOrEqual(80);expect(geometry.steps).toHaveLength(6);expect(Math.max(...geometry.steps.map(r=>r.top))-Math.min(...geometry.steps.map(r=>r.top))).toBeLessThanOrEqual(2);
   if(focus){expect(geometry.active).not.toBeNull();expect(geometry.active.top).toBeGreaterThanOrEqual(geometry.header.bottom-1);expect(geometry.active.bottom).toBeLessThanOrEqual(geometry.viewport);}
   const p=testInfo.outputPath(name+'-viewport.png');await page.screenshot({path:p,fullPage:false,animations:'disabled'});await testInfo.attach(name+'-viewport',{path:p,contentType:'image/png'});
   const q=testInfo.outputPath(name+'.png');await root.screenshot({path:q,animations:'disabled'});await testInfo.attach(name,{path:q,contentType:'image/png'});
   await testInfo.attach(name+'-geometry',{body:JSON.stringify(geometry),contentType:'application/json'});
   const scan=await new AxeBuilder({page}).include('#fit-case').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();expect(scan.violations).toEqual([]);
  };
  await root.locator('[data-fit-reset]').click();await expect(field('minSe')).toHaveCount(0);await expect(field('experiment')).toHaveCount(0);await expect(next).toBeDisabled();await snapshot('fit-01-opening',true);
  await field('hypothesis').selectOption('sampling');await field('experiment').selectOption('repeat');await expect(run).toBeDisabled();await field('prediction').selectOption('different');await expect(root.locator('[data-fit-observation]')).toHaveCount(0);await run.focus();await page.keyboard.press('Enter');
  await expect(root.locator('[data-fit-observation]')).toBeFocused();await expect(next).toBeDisabled();await expect(root).toContainText(loc('Votre prédiction est contredite','Your prediction is contradicted',lang));await snapshot('fit-02-repeat',true);
  await root.locator('.bm-fit-observation > details > summary').click();const repeat=root.locator('.bm-identification');for(const card of await repeat.locator('.bm-identification-band-case').all())await expect(card).toContainText(loc('Plages superposées ou jointives','Overlapping or touching ranges',lang));await expect(repeat.locator('.bm-identification-band')).toHaveCount(4);
  await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await run.click();
  await expect(root.locator('.bm-fit-observation > details')).not.toHaveAttribute('open','');await compactGeometry(root,testInfo,'fit','control-collapsed',width,lang,theme,{baseline:compactReference.fitControl,limit:.65});
  await root.locator('.bm-fit-observation > details > summary').click();
  const panel=root.locator('.bm-identification'),cards=panel.locator('.bm-identification-band-case');await expect(cards.nth(0)).toContainText(loc('Plages disjointes','Disjoint ranges',lang));await expect(cards.nth(1)).toContainText(loc('Plages superposées ou jointives','Overlapping or touching ranges',lang));await expect(panel.locator('.bm-identification-band')).toHaveCount(4);
  expect(await panel.locator('.bm-identification-band').evaluateAll(nodes=>nodes.every(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.width>0&&r.left>=p.left-1&&r.right<=p.right+1}))).toBe(true);
  await capture(panel,testInfo,'fit-bounded-error');await snapshot('fit-03-control');await expandAll(root.locator('.bm-fit-observation'));await compactGeometry(root,testInfo,'fit','control-expanded',width,lang,theme,{expanded:true,baseline:compactReference.fitControl,limit:1});await root.locator('.bm-fit-observation > details > summary').click();
  await field('measurement').selectOption('cancer');await expect(next).toBeDisabled();await field('measurement').selectOption('signal');await snapshot('fit-04-protocol');await next.click();await stageFocus(root);await expect(root).toContainText('10.1155/2024/4849620');
  await back.click();await expect(field('basis')).toBeDisabled();await next.click();await field('verification').selectOption('complete');await expect(next).toBeDisabled();await field('verification').selectOption('partial');await next.click();await calculate(root,'[data-fit-calculation]','9.167e1',dec('91.67'),next);await next.click();
  await field('candidate').selectOption('20');await snapshot('fit-05-thresholds');await next.click();await next.click();
  await field('conclusion').selectOption('conditional');await field('plan').selectOption('independent');
  const followupSnapshot=async(name,expected)=>{
   const choice=field('followup'),evidence=root.locator('[data-fit-decision-evidence]');
   await expect(choice).toBeFocused();await expect(choice).toHaveValue(expected);
   await expect(evidence).toContainText(loc('71,2 %','71.2%',lang));
   await expect(evidence).toContainText(loc('436/1 514 (28,8 %)','436/1,514 (28.8%)',lang));
   const measure=()=>choice.evaluate(el=>{
    const r=el.getBoundingClientRect(),label=el.closest('label'),lr=label.getBoundingClientRect(),h=document.querySelector('.mirror-header').getBoundingClientRect(),f=document.querySelector('#fit-case [data-fit-decision-evidence] p').getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return {top:r.top,bottom:r.bottom,labelTop:lr.top,labelBottom:lr.bottom,header:h.bottom,feedbackTop:f.top,feedbackBottom:f.bottom,viewport:innerHeight,hit:hit===el||el.contains(hit)};
   });
   await testInfo.attach(name+'-geometry-before-assertion',{body:JSON.stringify(await measure()),contentType:'application/json'});
   await expect.poll(async()=>{const g=await measure();return g.labelTop>=g.header-1&&g.top>=g.header-1&&g.labelBottom<=g.viewport&&g.bottom<=g.viewport&&g.hit&&g.feedbackTop<g.viewport-24;}).toBe(true);
   const geometry=await measure();
   await testInfo.attach(name+'-geometry',{body:JSON.stringify(geometry),contentType:'application/json'});
   const p=testInfo.outputPath(name+'-viewport.png');await page.screenshot({path:p,fullPage:false,animations:'disabled'});await testInfo.attach(name+'-viewport',{path:p,contentType:'image/png'});
  };
  const prediction=field('verificationPrediction'),figure=root.locator('[data-fit-verification-figure]');await expect(prediction).toHaveValue('pending');await expect(figure).toHaveCount(0);await prediction.selectOption('lower');await expect(root.locator('[data-fit-prediction-panel]')).toContainText(loc('À corriger','Revise',lang));await expect(figure).toBeVisible();await expect(figure).toContainText(loc('0,132 %','0.132 %',lang));await expect(figure).toContainText(loc('0,330 %','0.330 %',lang));const bars=await figure.locator('rect').evaluateAll(nodes=>nodes.map(el=>Number(el.getAttribute('width'))));expect(bars).toHaveLength(2);expect(bars[1]/bars[0]).toBeCloseTo(2.5,9);await figure.screenshot({path:testInfo.outputPath('fit-verification-prediction.png'),animations:'disabled',style:'.mirror-header { visibility: hidden !important; }'});await field('followup').selectOption('review');expect((await download(page,root.locator('[data-fit-export]'))).status).toBe('draft');await prediction.selectOption('higher');await expect(root.locator('[data-fit-prediction-panel]')).toContainText('Correct');await field('followup').focus();await field('followup').press('End');
  await followupSnapshot('fit-followup-rejected','close');
  let r=await download(page,root.locator('[data-fit-export]'));expect(r.status).toBe('draft');expect(r.followup.publishedPaths.diagnosed).toBe(2);
  await field('followup').focus();await field('followup').press('ArrowUp');
  await followupSnapshot('fit-followup-revised','review');r=await download(page,root.locator('[data-fit-export]'));
  assertExperiment(r,'fit','controlled');expect(r.status).toBe('reasoned-teaching-assessment');expect(r.guidedInvestigation.hypothesis).toBe('sampling');expect(r.guidedInvestigation.criteriaLocked).toBe(true);expect(r.guidedInvestigation.experiments.map(x=>x.result.status)).toEqual(['not-discriminating','discriminating-under-model']);
  expect(r.followup.verificationPrediction).toEqual({first:'lower',final:'higher',correct:true,synthetic:true});expect(r.observed.counts[0].tp).toBe(22);expect(r.observed.counts[0].fn).toBe(2);expect(r.observed.reviewed.threshold).toBe(20);
  await page.reload();await expect(prediction).toHaveValue('higher');await expect(figure).toBeVisible();expect((await download(page,root.locator('[data-fit-export]'))).followup.verificationPrediction).toEqual(r.followup.verificationPrediction);expect((await download(page,root.locator('[data-fit-export]'))).guidedInvestigation).toEqual(r.guidedInvestigation);await snapshot('fit-06-report');await expect(root.locator('.bm-compact-numbers')).toBeVisible();await expect(field('conclusion')).toBeVisible();await expect(field('followup')).toBeVisible();await expect(field('plan')).toBeVisible();await compactGeometry(root,testInfo,'fit','report-collapsed',width,lang,theme,{baseline:compactReference.fitReport,limit:.75});await expandAll(root);await compactGeometry(root,testInfo,'fit','report-expanded',width,lang,theme,{expanded:true,baseline:compactReference.fitReport});
  await root.locator('[data-fit-reset]').click();await field('hypothesis').selectOption('uncertain');await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await run.click();await field('measurement').selectOption('signal');await expect(next).toBeEnabled();await next.click();
  await open(page,'game/',lang,'#fit-interpret');const review=page.locator('#fit-review');
  await review.locator('[data-fit-reset]').click();await opts(review,'fit','biologicalScenario').selectOption('sampling');
  await chooseExperiment(page,review,'[data-fit-field="investigation"]','fit',lang,'controlled');
  r=await download(page,review.locator('[data-fit-export]'));expect(r.syntheticMechanism.scenario).toBe('sampling');
  await opts(review,'fit','biologicalScenario').selectOption('variation');
  await opts(review,'fit','candidate').selectOption('none');await opts(review,'fit','conclusion').selectOption('defer');await opts(review,'fit','plan').selectOption('independent');
  r=await download(page,review.locator('[data-fit-export]'));assertExperiment(r,'fit','controlled');expect(r.syntheticMechanism.scenario).toBe('variation');expect(r.mode).toBe('independent');
  await clearExperiment(review,'[data-fit-field="investigation"]');expect((await download(page,review.locator('[data-fit-export]'))).mechanisticInvestigation.sensitivity).toBeNull();
  await noOverflow(page);expect(errors).toEqual([]);
 });
 test('Bm v1.2.2 troponin investigation '+suffix,async({page},testInfo)=>{
  test.setTimeout(120000);const errors=errorsFor(page);await prepare(page,width,theme);
  await open(page,'game/troponine/',lang,'#troponin-guided');const root=page.locator('[data-tro-game]'),next=root.locator('[data-tro-next]');
  const answer=(r,v)=>r.locator('[data-tro-answer][value="'+v+'"]').check();
  const pilot=k=>root.locator('[data-tro-pilot="'+k+'"]'),run=root.locator('[data-tro-run]');
  const snapshot=async(name,focus=false)=>{
   await noOverflow(page);
   const geometry=await root.evaluate(el=>{const rect=n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,left:r.left,right:r.right}};return {progress:rect(el.querySelector('.bm-tro-progress')),steps:[...el.querySelectorAll('.bm-tro-progress li')].map(rect),active:el.contains(document.activeElement)?rect(document.activeElement):null,header:rect(document.querySelector('.mirror-header')),viewport:innerHeight}});
   expect(geometry.progress.height).toBeLessThanOrEqual(80);expect(geometry.steps).toHaveLength(5);expect(Math.max(...geometry.steps.map(r=>r.top))-Math.min(...geometry.steps.map(r=>r.top))).toBeLessThanOrEqual(2);
   if(focus){expect(geometry.active).not.toBeNull();expect(geometry.active.top).toBeGreaterThanOrEqual(geometry.header.bottom-1);expect(geometry.active.bottom).toBeLessThanOrEqual(geometry.viewport);}
   const p=testInfo.outputPath(name+'-viewport.png');await page.screenshot({path:p,fullPage:false,animations:'disabled'});await testInfo.attach(name+'-viewport',{path:p,contentType:'image/png'});
   const q=testInfo.outputPath(name+'.png');await root.screenshot({path:q,animations:'disabled'});await testInfo.attach(name,{path:q,contentType:'image/png'});
   await testInfo.attach(name+'-geometry',{body:JSON.stringify(geometry),contentType:'application/json'});
   const scan=await new AxeBuilder({page}).include('[data-tro-game]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();expect(scan.violations).toEqual([]);
  };
  await root.locator('[data-tro-clear]').click();await expect(pilot('choice')).toHaveCount(0);await expect(root.locator('[data-tro-answer]')).toHaveCount(0);await snapshot('tro-01-opening',true);
  await pilot('hypothesis').selectOption('early');await pilot('choice').selectOption('repeat');await expect(run).toBeDisabled();await pilot('prediction').selectOption('different');await expect(root.locator('[data-tro-observation]')).toHaveCount(0);await run.focus();await page.keyboard.press('Enter');
  await expect(root.locator('[data-tro-observation]')).toBeFocused();await expect(next).toBeDisabled();await snapshot('tro-02-repeat',true);
  await root.locator('.bm-tro-observation > details > summary').click();const repeat=root.locator('.bm-identification');await expect(repeat.locator('.bm-identification-band-case')).toHaveCount(2);for(const card of await repeat.locator('.bm-identification-band-case').all())await expect(card).toContainText(loc('Plages superposées ou jointives','Overlapping or touching ranges',lang));
  await pilot('choice').selectOption('controlled');await pilot('prediction').selectOption('same');await run.click();await expect(next).toBeDisabled();
  await pilot('choice').selectOption('serial');await pilot('prediction').selectOption('different');await run.click();await expect(root.locator('.bm-tro-observation > details')).not.toHaveAttribute('open','');await compactGeometry(root,testInfo,'tro','serial-collapsed',width,lang,theme,{baseline:compactReference.troSerial,limit:.65});await root.locator('.bm-tro-observation > details > summary').click();
  const panel=root.locator('.bm-identification'),cards=panel.locator('.bm-identification-band-case');await expect(cards).toHaveCount(2);for(const card of await cards.all())await expect(card).toContainText(loc('Plages disjointes','Disjoint ranges',lang));await expect(panel.locator('.bm-identification-band')).toHaveCount(4);
  expect(await panel.locator('.bm-identification-band').evaluateAll(nodes=>nodes.every(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.width>0&&r.left>=p.left-1&&r.right<=p.right+1}))).toBe(true);
  await capture(panel,testInfo,'troponin-bounded-error');await snapshot('tro-03-serial');await expandAll(root.locator('.bm-tro-observation'));await compactGeometry(root,testInfo,'tro','serial-expanded',width,lang,theme,{expanded:true,baseline:compactReference.troSerial,limit:1});await root.locator('.bm-tro-observation > details > summary').click();
  await answer(root,1);await expect(next).toBeDisabled();await answer(root,0);await next.click();await stageFocus(root);await root.locator('[data-tro-scenario]').selectOption('late');
  await root.locator('[data-tro-exp-select]').selectOption('50');await expect(root.locator('[data-tro-exp-record]')).toBeDisabled();
  const record=root.locator('[data-tro-exp-record]'),revise=root.locator('[data-tro-exp-revise]'),assayStatus=root.locator('.bm-tro-assay [role=status]');
  await pilot('assayPrediction').selectOption('higher');await record.click();await answer(root,1);await expect(next).toBeDisabled();
  await expect(assayStatus).toContainText(loc('écart positif','positive difference',lang));
  await page.reload();await expect(revise).toBeVisible();await expect(next).toBeDisabled();await snapshot('tro-04-assay-wrong');
  await revise.click();await expect(record).toBeDisabled();await pilot('assayPrediction').selectOption('same');await record.click();await expect(next).toBeDisabled();
  await expect(assayStatus).toContainText(loc('écart nul','zero difference',lang));await revise.click();await pilot('assayPrediction').selectOption('lower');await record.click();
  await expect(next).toBeEnabled();await snapshot('tro-04-assay');
  await answer(root,1);await next.click();await expect(root).not.toContainText(loc('OR ajusté publié','Published adjusted OR',lang));await answer(root,1);
  await calculate(root,'[data-tro-calc]','1.709e1',dec('17.09'),next);await next.click();await answer(root,0);
  await calculate(root,'[data-tro-calc]','2.12',dec('-2.12'),next);await snapshot('tro-05-effect');await next.click();
  await answer(root,1);await root.locator('[data-tro-plan]').selectOption('conditional');await next.click();
  let r=await download(page,root.locator('[data-tro-export]'));assertExperiment(r,'tro','serial');
  expect(r.syntheticExperiment.scenario).toBe('late');expect(r.syntheticExperiment.recovery).toBe(50);expect(r.syntheticExperiment.biologicalChange).toBeLessThan(0);
  expect(r.study.reclassified).toBe(1771);expect(r.validationPlan).toBe('conditional');expect(r.guidedInvestigation.experiments.map(x=>x.result.status)).toEqual(['not-discriminating','not-discriminating','discriminating-under-model']);expect(r.guidedInvestigation.assayPrediction).toBe('lower');expect(r.guidedInvestigation.firstAssayPrediction).toBe('higher');
  await page.reload();expect((await download(page,root.locator('[data-tro-export]'))).guidedInvestigation).toEqual(r.guidedInvestigation);await snapshot('tro-06-report');await expect(root.locator('.bm-compact-numbers').first()).toBeVisible();await expect(root.locator('[data-tro-plan]')).toBeVisible();await compactGeometry(root,testInfo,'tro','report-collapsed',width,lang,theme,{baseline:compactReference.troReport,limit:.75});await expandAll(root);await compactGeometry(root,testInfo,'tro','report-expanded',width,lang,theme,{expanded:true,baseline:compactReference.troReport});
  await root.locator('[data-tro-clear]').click();await pilot('hypothesis').selectOption('uncertain');await pilot('choice').selectOption('serial');await pilot('prediction').selectOption('different');await run.click();await answer(root,0);await next.click();await expect(pilot('assayPrediction')).toBeVisible();
  await open(page,'game/troponine/',lang,'#troponin-interpret');const review=page.locator('[data-tro-review]'),rn=review.locator('[data-tro-next]');
  await review.locator('[data-tro-clear]').click();await answer(review,1);await review.locator('[data-tro-worked]').click();await rn.click();
  await answer(review,0);await review.locator('[data-tro-worked]').click();await rn.click();
  await answer(review,1);await review.locator('[data-tro-plan]').selectOption('defer');await rn.click();
  await chooseExperiment(page,review,'[data-tro-investigation]','tro',lang,'serial');r=await download(page,review.locator('[data-tro-export]'));
  assertExperiment(r,'tro','serial');expect(r.syntheticExperiment).toBeNull();expect(r.validationPlan).toBe('defer');
  await clearExperiment(review,'[data-tro-investigation]');expect((await download(page,review.locator('[data-tro-export]'))).mechanisticInvestigation.sensitivity).toBeNull();
  await noOverflow(page);expect(errors).toEqual([]);
 });
}
const courseAnchors=['fit-sample-lab','bm-evidence-context','cr-kinetics','agreement','interaction','longitudinal','signature','decision','tro-kinetics'];
for(const lang of ['fr','en'])test('Bm v1.2.2 nine exact in-course destinations '+lang,async({page})=>{
 test.setTimeout(90000);await prepare(page,390,'light');const errors=errorsFor(page);
 for(let i=0;i<courseAnchors.length;i++){
  await open(page,'chapitres/',lang);
  const number=String(i+1).padStart(2,'0'),route='chapitres/m'+number+'/',hash=courseAnchors[i];
  const a=page.locator('#learn-M'+number+' a[href*="#'+hash+'"]');
  await expect(a).toHaveAttribute('href','/biomarkers/'+route+'?lang='+lang+'#'+hash);
  await a.click();await expect(page).toHaveURL(base+route+'?lang='+lang+'#'+hash);
  await expect(page.locator('#'+hash)).toBeVisible();await noOverflow(page);
 }
 await open(page,'chapitres/m08/',lang,'#decision');
 const exportLink=page.locator('a[href="/biomarkers/outils/decision/?lang='+lang+'#dca-tools"]');
 await expect(exportLink).toHaveCount(1);await exportLink.click();await expect(page.locator('#dca-tools')).toBeVisible();
 expect(errors).toEqual([]);
});
for(const width of [320,1440])test('Bm v1.2.2 keyboard destination and history '+width,async({page})=>{
 await prepare(page,width,'dark');await open(page,'game/','en');
 const link=page.locator('.bm-focus-nav a[href="#assay-study"]');
 await link.focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/#assay-study$/);
 await expect(page.locator('#assay-study')).toBeVisible();
 const target=page.locator('#assay-study :focus');await expect(target).toHaveCount(1);
 const pos=await target.evaluate(e=>({top:e.getBoundingClientRect().top,header:document.querySelector('.mirror-header').getBoundingClientRect().bottom}));
 expect(pos.top).toBeGreaterThanOrEqual(pos.header-1);
 await opts(page.locator('#assay-case'),'case','hypothesis').selectOption('production');
 await link.focus();await page.keyboard.press('Enter');await expect(page.locator('#assay-study :focus')).toHaveCount(1);
 const fit=page.locator('.bm-focus-nav a[href="#fit-study"]');await fit.focus();await page.keyboard.press('Enter');await expect(page.locator('#fit-study')).toBeVisible();
 await page.goBack();await expect(page.locator('#assay-study')).toBeVisible();await expect(opts(page.locator('#assay-case'),'case','hypothesis')).toHaveValue('production');
 await page.goForward();await expect(page.locator('#fit-study')).toBeVisible();await noOverflow(page);
});

// Add the pilot's first-minute, keyboard, protocol-lock and direct-success walkthroughs.
for(const width of [320,390,1440])for(const lang of ['fr','en'])for(const theme of ['light','dark']){
 test('creatinine investigation-first '+width+' '+lang+' '+theme,async({page},info)=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:theme});
  await page.addInitScript(t=>localStorage.setItem('pk-theme',t),theme);
  await page.goto(base+'game/?lang='+lang+'#assay-study');
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  const root=page.locator('#assay-case'),field=k=>root.locator('[data-case-field="'+k+'"]'),next=root.locator('[data-case-nav="1"]'),back=root.locator('[data-case-nav="-1"]'),run=root.locator('[data-case-run]');
  const checkLayout=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const capture=async name=>{
   await checkLayout();
   const geometry=await root.evaluate(el=>{
    const rect=node=>{const r=node.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height,width:r.width}};
    const active=document.activeElement,header=document.querySelector('.mirror-header');
    return {stage:rect(el.querySelector('.bm-cr-progress')),root:rect(el),steps:[...el.querySelectorAll('.bm-cr-steps li')].map(rect),active:active&&el.contains(active)?rect(active):null,header:header?rect(header):null,viewport:innerHeight,summary:[...el.querySelectorAll('.bm-cr-summary dl>div')].map(row=>({label:rect(row.querySelector('dt')),value:rect(row.querySelector('dd'))}))};
   });
   expect(geometry.stage.height).toBeLessThanOrEqual(80);
   expect(geometry.steps).toHaveLength(6);
   expect(Math.max(...geometry.steps.map(r=>r.top))-Math.min(...geometry.steps.map(r=>r.top))).toBeLessThanOrEqual(2);
   for(const pair of geometry.summary){expect(pair.label.right).toBeLessThanOrEqual(pair.value.left+1);expect(pair.value.width).toBeGreaterThan(0);}
   if(['01-opening','02-repeat'].includes(name)){expect(geometry.active).not.toBeNull();expect(geometry.active.top).toBeGreaterThanOrEqual((geometry.header?.bottom??0)-1);expect(geometry.active.bottom).toBeLessThanOrEqual(geometry.viewport);}
   const viewport=info.outputPath(name+'-viewport.png');
   await page.screenshot({path:viewport,animations:'disabled',fullPage:false});await info.attach(name+'-viewport',{path:viewport,contentType:'image/png'});
   await info.attach(name+'-geometry',{body:JSON.stringify(geometry,null,2),contentType:'application/json'});
   const path=info.outputPath(name+'.png');await root.screenshot({path,animations:'disabled'});await info.attach(name,{path,contentType:'image/png'});
   const scan=await new AxeBuilder({page}).include('#assay-case').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();expect(scan.violations).toEqual([]);
  };
  await root.locator('[data-case-reset]').click();await expect(field('cv')).toHaveCount(0);await expect(field('experiment')).toHaveCount(0);await expect(next).toBeDisabled();await capture('01-opening');
  await field('hypothesis').selectOption('production');await field('experiment').selectOption('repeat');await expect(run).toBeDisabled();await field('prediction').selectOption('different');await expect(root.locator('.bm-identification-chart')).toHaveCount(0);
  await run.focus();await page.keyboard.press('Enter');await expect(root.locator('[data-case-observation]')).toBeFocused();await expect(next).toBeDisabled();await expect(root.locator('.bm-identification-chart')).toContainText(lang==='fr'?'69,82':'69.82');await capture('02-repeat');
  await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await run.click();await expect(root.locator('.bm-identification-chart')).toContainText(lang==='fr'?'87,27':'87.27');await root.locator('details summary').click();await capture('03-control');
  await field('mechanism').selectOption('filtration');await expect(next).toBeDisabled();await field('mechanism').selectOption('signal');await completeBiologicalChallenges(root,{recover:true});await capture('03b-biological-kinetics');await next.click();await field('context').selectOption('interference');await field('designChoice').selectOption('correlation');await expect(next).toBeDisabled();await field('designChoice').selectOption('complete');await capture('04-protocol');await next.click();
  await expect(root).toContainText('He et al.');await capture('05-published-evidence');
  const qcDetails=root.locator('details').filter({has:page.getByText(lang==='fr'?'Voir les valeurs publiées par contrôle':'View published values by control',{exact:true})});await expect(qcDetails).not.toHaveAttribute('open','');await qcDetails.locator('summary').click();await expect(qcDetails.locator('table')).toBeVisible();await checkLayout();
  const tableRegion=qcDetails.locator('.bm-cr-table-scroll');await expect(tableRegion).toHaveAttribute('tabindex','0');await tableRegion.focus();await expect(tableRegion).toBeFocused();
  if(width<=390){const scroll=await tableRegion.evaluate(el=>({content:el.scrollWidth,client:el.clientWidth}));expect(scroll.content).toBeGreaterThan(scroll.client);await page.keyboard.press('ArrowRight');}
  await field('precisionPrediction').selectOption('different');await field('precisionTransfer').selectOption('higher');await back.click();await expect(field('cv')).toBeDisabled();await next.click();await next.click();
  const form=root.locator('[data-case-calculation]');await form.locator('input').fill('7.37e-2');await form.locator('button[type=submit]').click();await expect(next).toBeDisabled();await form.locator('input').fill(lang==='fr'?'0,07':'0.07');await form.locator('button[type=submit]').click();await expect(next).toBeEnabled();await next.click();await next.click();await field('conclusion').selectOption('conditional');await field('plan').selectOption('paired');
  const [d]=await Promise.all([page.waitForEvent('download'),root.locator('[data-case-export]').click()]);const r=JSON.parse(readFileSync(await d.path(),'utf8'));
  expect(r.guidedInvestigation.biologicalDiscordance.completed).toBe(true);expect(r.guidedInvestigation.biologicalDiscordance.kinetics.firstChoice).toBe('steady');expect(r.guidedInvestigation.biologicalDiscordance.kinetics.forecast.firstChoice).toBe('2');expect(r.guidedInvestigation.biologicalDiscordance.kinetics.forecast.choice).toBe('1.75');
  expect(r.status).toBe('reasoned-teaching-assessment');expect(r.guidedInvestigation.criteriaLocked).toBe(true);expect(r.guidedInvestigation.experiments.map(x=>x.result.status)).toEqual(['not-discriminating','discriminating-under-model']);expect(r.publishedAggregates.qc).toHaveLength(4);expect(r.results.contextualCandidates).not.toContain('matched');
  await page.reload();await expect(root.locator('[data-case-export]')).toBeVisible();await capture('06-report');
  await expect(root.locator('.bm-cr-summary section')).toHaveCount(2);
  const optional=root.locator('.bm-cr-disclosure').filter({has:page.getByText(lang==='fr'?'Analyse de sensibilité (exploratoire)':'Sensitivity analysis (exploratory)',{exact:true})});await expect(optional).not.toHaveAttribute('open','');await optional.locator('summary').click();await expect(optional.locator('table')).toBeVisible();await checkLayout();
  await root.locator('[data-case-reset]').click();await field('hypothesis').selectOption('uncertain');await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await run.click();await field('mechanism').selectOption('signal');await completeBiologicalChallenges(root);await next.click();await checkLayout();expect(errors).toEqual([]);
 });
}


/* Cumulative Tools catalogue: keyboard access to each specific existing tool.
   Direct navigation reveals the requested panel without imposing a Game sequence. */
for(const [width,lang,theme] of [[320,'fr','dark'],[390,'en','light'],[1440,'fr','light'],[1440,'en','dark']]){
 test('Bm question-led Tools catalogue '+lang+' '+width+' '+theme,async({page},info)=>{
  test.setTimeout(120000);
  const errors=errorsFor(page);await prepare(page,width,theme);
  const routes=[['matrice/','metric-tool'],['roc/','explore'],['roc/','fit-observed-tool'],['accord/','creatinine-agreement-tool'],['accord/','agreement'],['decision/','dca-tools']];
  await open(page,'outils/',lang);
  const grid=page.locator('#tools .bm-learning-grid');
  await expect(grid.locator('article')).toHaveCount(6);
  await expect(grid.locator('article h3')).toHaveCount(6);
  await expect(page.locator('#tools h2').first()).toHaveText(loc('Quel est votre besoin ?','What do you need?',lang));
  const audit=await new AxeBuilder({page}).include('#tools').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
  await noOverflow(page);
  const geometry=await grid.locator('article').evaluateAll(cards=>cards.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,scroll:el.scrollWidth,client:el.clientWidth}}));
  expect(geometry.every(g=>g.left>=-1&&g.right<=width+1&&g.width>0&&g.scroll<=g.client+2)).toBe(true);
  const capture=async name=>{const p=info.outputPath(name+'.png');await page.screenshot({path:p,animations:'disabled'});await info.attach(name,{path:p,contentType:'image/png'});};
  await capture('tools-catalogue');
  for(const [route,id] of routes){
   await open(page,'outils/',lang);
   const link=grid.locator('a[href="/biomarkers/outils/'+route+'?lang='+lang+'#'+id+'"]');
   await expect(link).toHaveCount(1);await link.focus();await expect(link).toBeFocused();
   await link.press('Enter');await expect(page).toHaveURL(base+'outils/'+route+'?lang='+lang+'#'+id);
   await expect(page.locator('html')).toHaveAttribute('lang',lang);
   await expect(page.locator('#'+id)).toBeVisible();
   const panelNav=page.locator('.bm-focus-nav a[href="#'+id+'"]');
   if(['explore','fit-observed-tool','creatinine-agreement-tool','agreement'].includes(id)){
    await expect(panelNav).toHaveAttribute('aria-current','location');
    // Deliberate in-page navigation focuses a heading; initial cross-page load does not steal focus.
    await panelNav.focus();await panelNav.press('Enter');
    await expect.poll(()=>page.locator('#'+id).evaluate(el=>el.contains(document.activeElement))).toBe(true);
   }
   await noOverflow(page);
   if(id==='explore'||id==='creatinine-agreement-tool')await capture('tools-'+id);
  }
  expect(errors).toEqual([]);
 });
}
