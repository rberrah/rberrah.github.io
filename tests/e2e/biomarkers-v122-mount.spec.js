// @ts-nocheck
// PRIVATE HANDOFF: copy this spec into the coordinator's existing mounted suite.
// Do not replace the strict existing Bm tests or run against an older public version.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base=(process.env.PORTAL_E2E_URL||'http://127.0.0.1:4181')+'/biomarkers/';
const manifest=JSON.parse(readFileSync('integration/biomarkers-static.json','utf8'));
const expected={ 'src/mechanism-identifiability.mjs':'735047f9c478411fa435e8d725789df939e4407f45ab9630988a4ed084d051cf','src/progress.mjs':'01ae3a1cb12700e5d99d77f28704cb9684533873996c76719f1dfdc519318422','src/reference-journey.mjs':'1e5763fee63f8807b401369b70b4115967c2c736a348d710e881efcb3234d2b2' };
test('Bm v1.2.2 exact mounted assets (no stale candidate)',async({request})=>{
 test.setTimeout(120000);
 expect(Object.keys(manifest)).toHaveLength(69);
 expect(Object.keys(manifest).filter(p=>p.endsWith('index.html'))).toHaveLength(22);
 for(const [p,h] of Object.entries(expected))expect(manifest[p],p).toBe(h);
 for(const [p,h] of Object.entries(manifest)){
  const r=await request.get(base+p);expect(r.status(),p).toBe(200);
  expect(createHash('sha256').update(await r.body()).digest('hex'),p).toBe(h);
 }
});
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
for(const width of [320,390,1440])for(const lang of ['fr','en'])for(const theme of ['light','dark']){
 const suffix=width+' '+lang+' '+theme;
 const dec=v=>lang==='fr'?v.replace('.',','):v;
 test('Bm v1.2.2 creatinine investigation '+suffix,async({page},testInfo)=>{
  test.setTimeout(120000);const errors=errorsFor(page);await prepare(page,width,theme);
  await open(page,'game/',lang,'#assay-study');const root=page.locator('#assay-case'),next=step(root,'case'),field=k=>opts(root,'case',k);
  await root.locator('[data-case-reset]').click();await field('biologicalScenario').selectOption('mixed');
  await field('mechanism').selectOption('signal');await field('context').selectOption('interference');
  await next.click();await field('design').selectOption('complete');
  const panel=await chooseExperiment(page,root,'[data-case-field="investigation"]','cr',lang,'controlled');
  await capture(panel,testInfo,'creatinine-bounded-error');
  await next.click();await next.click();
  await calculate(root,'[data-case-calculation]','7.37e-2',dec('0.07'),next);
  await next.click();await next.click();await field('conclusion').selectOption('conditional');await field('plan').selectOption('paired');
  let r=await download(page,root.locator('[data-case-export]'));
  assertExperiment(r,'cr','controlled');expect(r.status).toBe('reasoned-teaching-assessment');
  expect(r.syntheticMechanism.scenario).toBe('mixed');expect(r.publishedAggregates.qc).toHaveLength(4);
  expect(r.results.contextualCandidates).not.toContain('matched');
  await page.reload();await expect(field('investigation')).toHaveValue('controlled');
  await clearExperiment(root,'[data-case-field="investigation"]');
  r=await download(page,root.locator('[data-case-export]'));expect(r.mechanisticInvestigation.sensitivity).toBeNull();expect(r.status).toBe('reasoned-teaching-assessment');
  await open(page,'game/',lang,'#assay-interpret');const review=page.locator('#assay-review');
  await review.locator('[data-case-reset]').click();await opts(review,'case','biologicalScenario').selectOption('reference');
  await chooseExperiment(page,review,'[data-case-field="investigation"]','cr',lang,'controlled');
  await opts(review,'case','conclusion').selectOption('defer');await opts(review,'case','plan').selectOption('paired');
  r=await download(page,review.locator('[data-case-export]'));assertExperiment(r,'cr','controlled');expect(r.syntheticMechanism.scenario).toBe('reference');expect(r.mode).toBe('independent');
  await noOverflow(page);expect(errors).toEqual([]);
 });
 test('Bm v1.2.2 FIT investigation '+suffix,async({page},testInfo)=>{
  test.setTimeout(120000);const errors=errorsFor(page);await prepare(page,width,theme);
  await open(page,'game/',lang,'#fit-study');const root=page.locator('#fit-case'),next=step(root,'fit'),field=k=>opts(root,'fit',k);
  await root.locator('[data-fit-reset]').click();await next.click();await field('biologicalScenario').selectOption('sampling');
  await field('measurement').selectOption('signal');await field('verification').selectOption('partial');
  const panel=await chooseExperiment(page,root,'[data-fit-field="investigation"]','fit',lang,'controlled');await capture(panel,testInfo,'fit-bounded-error');
  await next.click();await calculate(root,'[data-fit-calculation]','9.167e1',dec('91.67'),next);await next.click();
  await field('candidate').selectOption('20');await next.click();await next.click();
  await field('conclusion').selectOption('conditional');await field('plan').selectOption('independent');await field('followup').selectOption('close');
  let r=await download(page,root.locator('[data-fit-export]'));expect(r.status).toBe('draft');expect(r.followup.publishedPaths.diagnosed).toBe(2);
  await field('followup').selectOption('review');r=await download(page,root.locator('[data-fit-export]'));
  assertExperiment(r,'fit','controlled');expect(r.status).toBe('reasoned-teaching-assessment');expect(r.syntheticMechanism.scenario).toBe('sampling');
  expect(r.observed.counts[0].tp).toBe(22);expect(r.observed.counts[0].fn).toBe(2);expect(r.observed.reviewed.threshold).toBe(20);
  await page.reload();await expect(field('investigation')).toHaveValue('controlled');
  await clearExperiment(root,'[data-fit-field="investigation"]');
  expect((await download(page,root.locator('[data-fit-export]'))).mechanisticInvestigation.sensitivity).toBeNull();
  await open(page,'game/',lang,'#fit-interpret');const review=page.locator('#fit-review');
  await review.locator('[data-fit-reset]').click();await opts(review,'fit','biologicalScenario').selectOption('variation');
  await chooseExperiment(page,review,'[data-fit-field="investigation"]','fit',lang,'controlled');
  await opts(review,'fit','candidate').selectOption('none');await opts(review,'fit','conclusion').selectOption('defer');await opts(review,'fit','plan').selectOption('independent');
  r=await download(page,review.locator('[data-fit-export]'));assertExperiment(r,'fit','controlled');expect(r.syntheticMechanism.scenario).toBe('variation');expect(r.mode).toBe('independent');
  await noOverflow(page);expect(errors).toEqual([]);
 });
 test('Bm v1.2.2 troponin investigation '+suffix,async({page},testInfo)=>{
  test.setTimeout(120000);const errors=errorsFor(page);await prepare(page,width,theme);
  await open(page,'game/troponine/',lang,'#troponin-guided');const root=page.locator('[data-tro-game]'),next=root.locator('[data-tro-next]');
  const answer=(r,v)=>r.locator('[data-tro-answer][value="'+v+'"]').check();
  await root.locator('[data-tro-clear]').click();await root.locator('[data-tro-scenario]').selectOption('late');
  await answer(root,0);await next.click();
  await root.locator('[data-tro-exp-select]').selectOption('50');await root.locator('[data-tro-exp-record]').click();
  const panel=await chooseExperiment(page,root,'[data-tro-investigation]','tro',lang,'serial');await capture(panel,testInfo,'troponin-bounded-error');
  await answer(root,1);await next.click();await answer(root,1);
  await calculate(root,'[data-tro-calc]','1.709e1',dec('17.09'),next);await next.click();await answer(root,0);
  await calculate(root,'[data-tro-calc]','2.12',dec('-2.12'),next);await next.click();
  await answer(root,1);await root.locator('[data-tro-plan]').selectOption('conditional');await next.click();
  let r=await download(page,root.locator('[data-tro-export]'));assertExperiment(r,'tro','serial');
  expect(r.syntheticExperiment.scenario).toBe('late');expect(r.syntheticExperiment.recovery).toBe(50);expect(r.syntheticExperiment.biologicalChange).toBeLessThan(0);
  expect(r.study.reclassified).toBe(1771);expect(r.validationPlan).toBe('conditional');
  await page.reload();await expect(root.locator('[data-tro-investigation]')).toHaveValue('serial');await clearExperiment(root,'[data-tro-investigation]');
  expect((await download(page,root.locator('[data-tro-export]'))).mechanisticInvestigation.sensitivity).toBeNull();
  await open(page,'game/troponine/',lang,'#troponin-interpret');const review=page.locator('[data-tro-review]'),rn=review.locator('[data-tro-next]');
  await review.locator('[data-tro-clear]').click();await answer(review,1);await review.locator('[data-tro-worked]').click();await rn.click();
  await answer(review,0);await review.locator('[data-tro-worked]').click();await rn.click();
  await answer(review,1);await review.locator('[data-tro-plan]').selectOption('defer');await rn.click();
  await chooseExperiment(page,review,'[data-tro-investigation]','tro',lang,'serial');r=await download(page,review.locator('[data-tro-export]'));
  assertExperiment(r,'tro','serial');expect(r.syntheticExperiment).toBeNull();expect(r.validationPlan).toBe('defer');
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
 await opts(page.locator('#assay-case'),'case','biologicalScenario').selectOption('mixed');
 await link.focus();await page.keyboard.press('Enter');await expect(page.locator('#assay-study :focus')).toHaveCount(1);
 const fit=page.locator('.bm-focus-nav a[href="#fit-study"]');await fit.focus();await page.keyboard.press('Enter');await expect(page.locator('#fit-study')).toBeVisible();
 await page.goBack();await expect(page.locator('#assay-study')).toBeVisible();await expect(opts(page.locator('#assay-case'),'case','biologicalScenario')).toHaveValue('mixed');
 await page.goForward();await expect(page.locator('#fit-study')).toBeVisible();await noOverflow(page);
});
