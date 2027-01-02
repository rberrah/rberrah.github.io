// @ts-nocheck
// AIH belongs to the assembled portal suite.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
const origin=process.env.PORTAL_E2E_URL || 'http://127.0.0.1:4181';
const base=origin+'/aih/';
const inventory=JSON.parse(readFileSync('integration/aih-static.json','utf8'));
const registry=JSON.parse(readFileSync('portal/aih/vendor/explain-core/ecosystem.json','utf8'));
const routes=Object.keys(inventory).filter(p=>p.endsWith('index.html')).map(p=>p.replace(/index\.html$/,''));
const sections={game:'game',chapitres:'learn',exercices:'practice',laboratoires:'explore',outils:'tools',actualites:'news',references:'resources'};
const pageName=route=>route==='game/interpretation/'?'game-interpret':route==='game/comparison/'?'game-comparison':route==='game/development/'?'game-development':sections[route.split('/')[0]]||'home';
const burger=page=>page.locator('[data-mirror-action="menu"]');
async function openPrefs(page){
 if(await burger(page).isVisible() && await burger(page).getAttribute('aria-expanded')!=='true')await burger(page).click();
}
async function closePrefs(page){
 if(await burger(page).isVisible() && await burger(page).getAttribute('aria-expanded')==='true')await burger(page).click();
}
async function setTheme(page,theme){
 await openPrefs(page);
 const button=page.locator('[data-mirror-action="theme"]');
 for(let i=0;i<3 && await button.getAttribute('data-theme-mode')!==theme;i++){
  await expect(button).toBeVisible();await button.click();
  if(await burger(page).isVisible())await expect(burger(page)).toHaveAttribute('aria-expanded','true');
 }
 await expect(button).toHaveAttribute('data-theme-mode',theme);
 await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
 await closePrefs(page);
}
async function setLang(page,lang){
 await openPrefs(page);
 await page.locator('[data-mirror-language="'+lang+'"]').click();
 if(await burger(page).isVisible())await expect(burger(page)).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('html')).toHaveAttribute('lang',lang);
 await closePrefs(page);
}
async function direct(page,route,lang){
 const response=await page.goto(base+route+'?lang='+lang);
 expect(response?.status(),route).toBe(200);
 await expect(page.locator('main')).toHaveAttribute('data-page',pageName(route));
 await expect(page.locator('main h1')).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('lang',lang);
}
async function shape(page,route,lang){
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://rberrah.github.io/aih/'+route);
 for(const l of ['fr','en','x-default'])await expect(page.locator('link[rel=alternate][hreflang="'+l+'"]')).toHaveAttribute('href','https://rberrah.github.io/aih/'+route+(l==='x-default'?'':'?lang='+l));
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,nofollow');
 await expect(page.locator('main h1')).toHaveCount(1);
 await expect(page.locator('main a[href^="#learn/"]')).toHaveCount(0);
 await expect(page.locator('[data-portal-analytics]')).toHaveCount(0);
 const dom=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return {overflow:document.documentElement.scrollWidth>innerWidth+1,duplicates:ids.filter((x,i)=>ids.indexOf(x)!==i)}});
 expect(dom,route+lang).toEqual({overflow:false,duplicates:[]});
 const bits=route.split('/').filter(Boolean);
 if(bits.length===2&&bits[0]==='chapitres'){
  await expect(page.locator('#'+bits[1])).toBeVisible();

 }
 if(bits.length===2&&['outils','laboratoires'].includes(bits[0])){
  if(bits[0]==='outils'&&!['clinical-prediction','neural-module'].includes(bits[1]))await expect(page.locator('main a[href="/aih/laboratoires/'+bits[1]+'/?lang='+lang+'"]')).toBeVisible();
  else await expect(page.locator('#'+(bits[1]==='clinical-prediction'?(bits[0]==='outils'?'prediction-audit':'results'):bits[1]))).toBeVisible();
 }
}
test('AIH exact runtime HTTP bytes and MIME',async({request})=>{
 test.setTimeout(120000);
 expect(Object.keys(inventory)).toHaveLength(119);
 expect(routes).toHaveLength(61);
 expect(registry.map(x=>x.key)).toEqual(['overview','pmx','omics','stats','omics2pk','pgx','aih','bm']);
 for(const [path,hash] of Object.entries(inventory)){
  const response=await request.get(base+path);
  expect(response.status(),path).toBe(200);
  expect(createHash('sha256').update(await response.body()).digest('hex'),path).toBe(hash);
  const mime=path.endsWith('.mjs')?/javascript/:path.endsWith('.json')?/application\/json/:path.endsWith('.css')?/text\/css/:path.endsWith('.txt')?/text\/plain/:/text\/html/;
  expect(response.headers()['content-type'],path).toMatch(mime);
 }
 for(const path of ['docs/MIRROR-RELEASE-EVIDENCE.md','docs/MIRROR-RUNTIME-MANIFEST.json','tests/mirror_served.py','scripts/build_public.py','vendor/explain-core/ECOSYSTEM_REVISION'])
  expect((await request.get(base+path)).status(),path).toBe(404);
});
for(const route of routes)test('AIH independent route '+(route||'home')+' FR/EN',async({page})=>{
 test.setTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:1440,height:900});
  await direct(page,route,lang);await setTheme(page,'light');await shape(page,route,lang);
  await page.setViewportSize({width:390,height:900});
  await setTheme(page,'dark');await shape(page,route,lang);
 }
 expect(errors).toEqual([]);
});
for(const width of [320,390,1440])test('AIH shell matrix width '+width,async({page})=>{
 test.setTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height:900});
 for(const lang of ['fr','en']){
  await direct(page,'',lang);
  for(const [theme,scheme] of [['light','light'],['dark','dark'],['system','light'],['system','dark']]){
   await page.emulateMedia({colorScheme:scheme});
   await setTheme(page,theme);await shape(page,'',lang);
   expect(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--ex-page').trim())).toBe(scheme==='dark'?'#14161a':'#fbfaf8');
   await expect(page.locator('.mirror-layer')).toHaveCount(4);await expect(page.locator('.mirror-track')).toHaveCount(21);
   await expect(page.locator('#beginner-title')).toBeVisible();await expect(page.locator('#resources-title')).toBeVisible();
   await openPrefs(page);
   const group=page.locator('[data-mirror-group="connections"]'),summary=group.locator('summary');
   await summary.focus();await summary.press('Enter');await expect(group.locator('a')).toHaveCount(8);
   for(const item of registry){
    const href=item.url+(item.localized?'?lang='+lang:'');
    await expect(group.locator('[data-mirror-link="'+item.key+'"]')).toHaveAttribute('href',href);
    await expect(page.locator('footer [data-ecosystem="'+item.key+'"]')).toHaveAttribute('href',href);
   }
   const small=await page.locator('.mirror-header a,.mirror-header button,.mirror-header summary').evaluateAll(a=>a.filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height>0).filter(e=>e.getBoundingClientRect().height<44).length);
   expect(small).toBe(0);
   await group.locator('a').first().focus();await page.keyboard.press('Escape');
   await expect(group).not.toHaveAttribute('open','');await expect(summary).toBeFocused();
   await closePrefs(page);
  }
 }
 expect(errors).toEqual([]);
});
test('AIH legacy links, interpretation state, CSV and storage fallbacks',async({page,browser})=>{
 test.setTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'?lang=en#learn/causal-module');
 await expect(page.locator('#causal-module')).toBeVisible();
 await expect(page.locator('main')).toHaveAttribute('data-page','learn');
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://rberrah.github.io/aih/chapitres/causal-module/');
 await direct(page,'game/interpretation/','en');
 await page.locator('#ij-scale').selectOption('3');
 const lesson=page.locator('#interpret-game a[href^="/aih/chapitres/"]').first();
 const href=await lesson.getAttribute('href');const id=href.split('/')[3];
 await lesson.click();await expect(page).toHaveURL(new URL(href,page.url()).href);
 // The redesigned route focuses its visible heading, not the enclosing article.
 const heading=page.locator('#'+id+' h1');
 await expect(heading).toBeVisible();await expect(heading).toBeFocused();
 await expect.poll(()=>heading.evaluate(h=>h.getBoundingClientRect().top>=document.querySelector('#shell-header').getBoundingClientRect().bottom-1),{message:'Focused chapter heading clears sticky shell'}).toBe(true);
 await page.locator('main a[href="/aih/game/interpretation/?lang=en"]').first().click();
 await expect(page.locator('#ij-scale')).toHaveValue('3');
 await page.goBack();await expect(page.locator('#'+id)).toBeVisible();
 await page.goForward();await expect(page.locator('#ij-scale')).toHaveValue('3');
 await direct(page,'outils/clinical-prediction/','en');
 await page.locator('#audit-text').fill('y,p\n0,1.2\n1,.3');await page.locator('#audit-run').click();
 await expect(page.locator('#audit-error')).not.toBeEmpty();
 await page.locator('#audit-example').click();await expect(page.locator('#audit-results svg.chart')).toHaveCount(3);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#audit-export').click()]);
 expect(download.suggestedFilename()).toBe('aih-audit.json');
 const report=JSON.parse(readFileSync(await download.path(),'utf8'));expect(report.n).toBe(4);expect(report.m.auc).toBe(.75);
 await setLang(page,'fr');await setTheme(page,'dark');await page.reload();
 await expect(page.locator('html')).toHaveAttribute('lang','fr');
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 for(const mode of ['corrupt','denied']){
  const ctx=await browser.newContext();
  try{
   if(mode==='corrupt')await ctx.addInitScript(()=>{if(!['http:','https:'].includes(location.protocol))return;localStorage.setItem('pharmacometrie-language','invalid');localStorage.setItem('pk-theme','invalid')});
   else await ctx.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError')}}));
   const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base);await expect(p.locator('main h1')).toBeVisible();
   await expect(p.locator('html')).toHaveAttribute('lang','fr');await expect(p.locator('html')).toHaveAttribute('data-theme','system');
   await setLang(p,'en');await setTheme(p,'dark');
   await expect(p.locator('main h1')).toBeVisible();
  }finally{await ctx.close();}
 }
 expect(errors).toEqual([]);
});

async function pilotStage(page,testInfo,route,lang,label){
 await shape(page,route,lang);
 const violations=(await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations;
 await testInfo.attach(label+'-axe',{body:JSON.stringify(violations,null,2),contentType:'application/json'});
 await testInfo.attach(label+'-screen',{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
 expect(violations,label).toEqual([]);
}
// Wisconsin investigation: retain the original registered test, now exercising real experiments.
async function wdNext(page,testInfo,label){
 const next=page.locator('#wd-next'),heading=page.locator('#wisconsin-game > h2');
 await next.focus();await next.press('Enter');
 await expect(heading).toBeFocused();
 await expect.poll(()=>heading.evaluate(h=>{
  const r=h.getBoundingClientRect(),header=document.querySelector('#shell-header').getBoundingClientRect();
  return r.top>=header.bottom-1&&r.bottom<=innerHeight+1;
 }),{message:'Focused Wisconsin heading must clear sticky shell'}).toBe(true);
 if(testInfo&&label)await page.screenshot({path:testInfo.outputPath(label+'-entry-viewport.png'),fullPage:false,animations:'disabled'});
}
async function wdTrial(page,family,forecast='low'){
 await page.locator('#wd-family').selectOption(family);
 await page.locator('#wd-modelPrediction').selectOption(forecast);
 await page.locator('#wd-fit').click();
}
async function wdProbe(page,probe){
 const detail=page.locator('#wisconsin-game details').filter({has:page.locator('#wd-probe')});
 if(!await detail.evaluate(e=>e.open))await detail.locator('summary').click();
 await page.locator('#wd-probe').selectOption(probe);
 await expect(page.locator('.aih-model-explanation')).toBeVisible();
}
async function wdTransfer(page,testInfo){
 const q=id=>page.locator('#wd-'+id);
 await expect(q('next')).toBeDisabled();await expect(q('transfer-result')).toHaveCount(0);
 // Deliberately submit a policy error, then recover with external evaluation.
 // For these existing journeys the frozen model has positive sensitivity and nonzero FPR.
 await q('transferForecast').selectOption('higher');await expect(q('transfer-result')).toBeVisible();
 await q('transferPolicy').selectOption('carry');await expect(q('next')).toBeDisabled();
 await q('transferPolicy').selectOption('retune');await expect(q('next')).toBeDisabled();
 // The actual contrast can be equal in a boundary case (perfect specificity).
 const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('aih-wisconsin-study-v1')));
 const r=(await import('../../portal/aih/src/wdbc-engine.mjs')).wdbcFinal(stored.family,stored.threshold),m=r.m;
 const ppv=p=>{const tp=p*m.sensitivity,fp=(1-p)*(1-m.specificity);return tp+fp?tp/(tp+fp):null;};
 const expected=ppv(.1)===null||ppv(.4)===null?'undefined':Math.abs(ppv(.1)-ppv(.4))<1e-12?'same':'lower';
 await q('transferForecast').selectOption(expected);await q('transferPolicy').selectOption('validate');await expect(q('next')).toBeDisabled();
 const expectedCal=Number.isFinite(r.cal.slope)?r.cal.slope>1?'larger':r.cal.slope<1?'smaller':'equal':'unavailable',wrongCal=expectedCal==='smaller'?'larger':'smaller';
 await expect(q('calibration-result')).toHaveCount(0);await q('calibrationForecast').selectOption(wrongCal);await expect(q('next')).toBeDisabled();
 await expect(q('calibration-result')).toBeVisible();
 const graphic=q('calibration-figure');
 await expect(graphic).toBeVisible();
 const bounds=await graphic.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,scale:Number(el.dataset.scaleMax),bars:[...el.querySelectorAll('[data-ratio-bar]')].map(b=>({id:b.dataset.ratioBar,percentage:parseFloat(b.style.width)}))}));
 expect(bounds.scroll).toBeLessThanOrEqual(bounds.width+1);
 // Chromium serializes inline CSS percentages to six significant digits (e.g. 66.6667%).
 // A 0.0001 percentage-point tolerance checks the computed length without requiring raw JS precision.
 expect(Math.abs(bounds.bars[0].percentage-200/bounds.scale)).toBeLessThanOrEqual(0.0001);
 if(Number.isFinite(r.cal.slope)&&Number.isFinite(2**r.cal.slope)){
  expect(bounds.bars[1].id).toBe('fitted');
  expect(Math.abs(bounds.bars[1].percentage-100*(2**r.cal.slope)/bounds.scale)).toBeLessThanOrEqual(0.0001);
 }

 await page.reload();await expect(q('calibrationForecast')).toHaveValue(wrongCal);await expect(q('next')).toBeDisabled();
 if(testInfo)await q('calibration-result').screenshot({path:testInfo.outputPath('calibration-incorrect.png'),animations:'disabled'});
 await q('calibrationForecast').selectOption(expectedCal);await expect(q('next')).toBeEnabled();
 if(testInfo)await q('calibration-result').screenshot({path:testInfo.outputPath('calibration-corrected.png'),animations:'disabled'});
 await page.reload();await expect(q('next')).toBeEnabled();await expect(q('transferForecast')).toHaveValue(expected);await expect(q('calibrationForecast')).toHaveValue(expectedCal);
 if(testInfo)await q('transfer-result').screenshot({path:testInfo.outputPath('transfer-result.png'),animations:'disabled'});
}
async function wdExports(page,family,threshold,replay){
 const [report]=await Promise.all([page.waitForEvent('download'),page.locator('#wd-export').click()]);
 expect(report.suggestedFilename()).toBe('aih-wisconsin-report.json');
 const json=JSON.parse(readFileSync(await report.path(),'utf8'));
 expect(json.family).toBe(family);expect(json.threshold).toBe(Number(threshold));expect(json.replay).toBe(replay);
 expect(json.caseRows).toEqual([{label:'A',sourceRowIndex:208},{label:'B',sourceRowIndex:105}]);
 expect(json.modelsCompared).toContain(family);
 expect(json.thresholdTrials).toContainEqual({family,threshold:Number(threshold)});
 expect(json.calibrationInterpretation.completed).toBe(true);
 expect(json.calibrationInterpretation.first).not.toBe(json.calibrationInterpretation.prediction);expect(json.calibrationInterpretation.fitted).toBeCloseTo(2**json.calibration.slope,10);
 expect(json.transfer.completed).toBe(true);expect(json.transfer.firstPrediction).toBe('higher');expect(json.transfer.policy).toBe('validate');expect(json.transfer.scenarios.map(v=>v.prevalence)).toEqual([.1,.4]);
 const [script]=await Promise.all([page.waitForEvent('download'),page.locator('#wd-code').click()]);
 expect(script.suggestedFilename()).toBe('aih-wisconsin-reproduction.mjs');
 const actual=JSON.parse(execFileSync(process.execPath,['--input-type=module','-'],{input:readFileSync(await script.path(),'utf8'),encoding:'utf8',timeout:30000}));
 expect(actual.family).toBe(json.family);expect(actual.threshold).toBe(json.threshold);expect(actual.n).toBe(json.metrics.n??115);
 // Keep the original strict metric/baseline comparisons and tight coefficient tolerance.
 expect(actual.metrics).toEqual(json.metrics);expect(actual.baseline).toEqual(json.baseline);
 if(family.startsWith('tree-'))expect(actual.tree).toEqual(json.tree);
 else for(const key of ['coefficients','centers','scales']){
  expect(actual[key]).toHaveLength(json[key].length);
  for(let i=0;i<json[key].length;i++){
   expect(Number.isFinite(actual[key][i])&&Number.isFinite(json[key][i]),key+' '+i).toBe(true);
   expect(Math.abs(actual[key][i]-json[key][i]),key+' '+i).toBeLessThanOrEqual(1e-12*Math.max(1,Math.abs(json[key][i])));
  }
 }
 return json;
}
async function wdStart(page,lang){
 await direct(page,'game/development/',lang);
 if(!await page.locator('#wisconsin-game').isVisible())await page.locator('#development-measured').click();
 await page.locator('#wd-reset').click();
}
async function wdExplore(page,lang,testInfo){
 const q=id=>page.locator('#wd-'+id);
 await q('casePrediction').selectOption('A');await wdNext(page,testInfo,'02-exploration');
 await expect(q('next')).toBeDisabled();await expect(q('axis')).toHaveCount(0);
 await q('edaPrediction').selectOption('texture');await q('axis').selectOption('2');
 await expect(q('next')).toBeEnabled();
}
async function wdLeak(page,lang,testInfo){
 const q=id=>page.locator('#wd-'+id);
 await wdNext(page,testInfo,'03-leak');
 expect(await page.locator('.aih-partition-labels strong').allInnerTexts()).toEqual(['341','113','115']);
 await expect(q('leak')).toHaveCount(0);await q('leakPrediction').selectOption('same');await q('leak').click();
 await expect(q('next')).toBeDisabled();await expect(page.locator('#wisconsin-game')).toContainText(lang==='fr'?'1,000':'1.000');
}
async function wdThreshold(page,threshold,testInfo){
 const q=id=>page.locator('#wd-'+id);
 await wdNext(page,testInfo,'05-threshold');await expect(q('threshold')).toHaveCount(0);await expect(q('next')).toBeDisabled();
 await q('thresholdPrediction').selectOption('less');await expect(q('next')).toBeDisabled();
 await q('threshold-run').click();
 await expect(q('next')).toBeDisabled();
 await expect(page.locator('#wisconsin-game')).toContainText(/Votre hypothèse prévoyait moins de FN|Your hypothesis predicted fewer FN/);
 const alternative=threshold==='0.7'?'0.3':'0.7';
 await q('threshold').selectOption(alternative);await q('threshold-run').click();
 await q('threshold').selectOption(threshold);await q('threshold-run').click();
 await expect(page.locator('#wisconsin-game .aih-wd-experiment .aih-wd-readout')).toHaveCount(2);
 await expect(q('next')).toBeEnabled();
}
test('AIH measured Wisconsin: recovery, alternate models, native reproduction',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [family,threshold,lang,width,replay] of [['three','0.7','fr',320,false],['radius','0.3','en',1440,true]]){
  await page.setViewportSize({width,height:900});await wdStart(page,lang);await setTheme(page,lang==='fr'?'dark':'light');
  await pilotStage(page,testInfo,'game/development/',lang,family+'-dossier');
  await wdExplore(page,lang);await pilotStage(page,testInfo,'game/development/',lang,family+'-exploration');
  await wdLeak(page,lang);await pilotStage(page,testInfo,'game/development/',lang,family+'-leak');
  await page.locator('#wd-leak').click();await wdNext(page);
  await expect(page.locator('#wd-probe')).toHaveCount(0);
  await wdTrial(page,family==='three'?'tree-5':'three','high');
  await expect(page.locator('#wd-next')).toBeDisabled();
  await wdTrial(page,family);await wdProbe(page,'300');
  await pilotStage(page,testInfo,'game/development/',lang,family+'-fit');
  await wdThreshold(page,threshold);
  await wdNext(page);await expect(page.locator('#wd-family')).toHaveCount(0);
  await pilotStage(page,testInfo,'game/development/',lang,family+'-test');
  await wdTransfer(page,testInfo);await wdNext(page);await page.reload();await expect(page.locator('#wd-conclusion')).toBeVisible();
  await pilotStage(page,testInfo,'game/development/',lang,family+'-report');
  await wdExports(page,family,threshold,replay);
 }
 expect(errors).toEqual([]);
});

// Twelve independent contexts exercise the investigation with unmodified viewport screenshots.
// The older registered Wisconsin test remains above and the rest of the portal spec is unchanged.
for(const width of [320,390,1440])for(const lang of ['fr','en'])for(const theme of ['light','dark'])
test('AIH Wisconsin investigation '+width+' '+lang+' '+theme,async({page},testInfo)=>{
 test.setTimeout(300000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:theme});
 await wdStart(page,lang);await setTheme(page,theme);
 const q=id=>page.locator('#wd-'+id),g=page.locator('#wisconsin-game'),route='game/development/';
 const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('aih-wisconsin-study-v1')));
 async function evidence(id){
  await shape(page,route,lang);
  const violations=(await new AxeBuilder({page}).include('#wisconsin-game').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations;
  await testInfo.attach(id+'-axe',{body:JSON.stringify(violations,null,2),contentType:'application/json'});
  // Capture ordinary viewport before any element screenshot can scroll or stitch.
  await page.screenshot({path:testInfo.outputPath(id+'-viewport.png'),fullPage:false,animations:'disabled'});
  await g.screenshot({path:testInfo.outputPath(id+'-game.png'),animations:'disabled'});
  expect(violations,id).toEqual([]);
 }
 await expect(g.locator('h2')).toHaveText(lang==='fr'?'Votre mission':'Your mission');
 const source=g.locator('details').filter({has:page.locator('.aih-study-dossier')});
 await expect(source.locator('.aih-study-dossier')).toBeHidden();
 await source.locator('summary').focus();await source.locator('summary').press('Enter');
 await expect(source.locator('a')).toHaveCount(3);await expect(source.locator('.aih-study-dossier')).toBeVisible();
 await source.locator('summary').press('Enter');await expect(source.locator('.aih-study-dossier')).toBeHidden();
 expect(await g.locator('.aih-wd-initial .aih-wd-scroll').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await g.locator('h2').scrollIntoViewIfNeeded();await evidence('01-dossier');
 await wdExplore(page,lang,testInfo);await evidence('02-exploration');
 await wdLeak(page,lang,testInfo);await evidence('03-invalid-leak');
 await q('leak').click();await expect(q('next')).toBeEnabled();await wdNext(page,testInfo,'04-models');
 await expect(q('fit')).toBeDisabled();await expect(q('probe')).toHaveCount(0);
 await wdTrial(page,'radius','high');await expect(q('next')).toBeDisabled();
 const readout=g.locator('.aih-wd-experiment').first();
 const same=lang==='fr'?'19,586 %':'19.586 %';
 expect((await readout.innerText()).split(same).length-1).toBe(2);
 await evidence('04-radius');
 await wdTrial(page,'radius-texture','low');
 for(const p of (lang==='fr'?['32,100 %','10,026 %']:['32.100 %','10.026 %']))await expect(readout).toContainText(p);
 await wdTrial(page,'tree-5','high');await wdProbe(page,'56');await wdProbe(page,'302');
 await expect(g.locator('.aih-model-explanation svg')).toBeVisible();await evidence('05-cart');
 await wdTrial(page,'three');
 for(const p of (lang==='fr'?['49,799 %','85,711 %']:['49.799 %','85.711 %']))await expect(readout).toContainText(p);
 await expect(g.locator('.aih-brier-row')).toHaveCount(5);
 expect((await stored()).trialForecasts['tree-5']).toBe('high');
 await wdProbe(page,'56');await wdProbe(page,'302');await evidence('06-logit');
 const family=theme==='dark'?'tree-5':'three',threshold=family==='three'?'0.7':'0.3';
 await q('family').selectOption(family);await wdThreshold(page,threshold,testInfo);
 if(family==='three'){
  await expect(g.locator('.aih-wd-experiment')).toContainText('1 FN · 4 FP');
  await expect(g.locator('.aih-wd-experiment')).toContainText('7 FN · 1 FP');
 }
 await expect(g.getByText(lang==='fr'?'Test interne indépendant':'Independent internal test',{exact:true})).toHaveCount(0);
 await evidence('07-threshold');await page.reload();
 await expect(q('family')).toHaveValue(family);await expect(q('threshold')).toHaveValue(threshold);
 await expect(g.locator('.aih-wd-experiment .aih-wd-readout')).toHaveCount(2);
 await wdNext(page,testInfo,'06-test');
 await expect(q('family')).toHaveCount(0);await expect(q('threshold')).toHaveCount(0);await expect(q('prev')).toHaveCount(0);
 expect(await page.evaluate(()=>localStorage.getItem('aih-wisconsin-test-exposed-v1'))).toBe('1');
 await evidence('08-test');
 const errorDetail=g.locator('details').filter({has:page.locator('#wd-fp-pattern')});
 await errorDetail.locator('summary').click();await expect(g.locator('.aih-error-legend span')).toHaveCount(4);await evidence('09-errors');
 await wdTransfer(page,testInfo);await evidence('09-transfer');await wdNext(page,testInfo,'07-report');await q('conclusion').fill('Conclusion pédagogique / educational conclusion.');
 const json=await wdExports(page,family,threshold,false);
 expect(json.modelsCompared).toHaveLength(4);expect(json.thresholdTrials).toHaveLength(2);expect(json.casePrediction).toBe('A');
 expect(json.metrics.brier).toBeCloseTo(family==='three'?.04292247571209137:.05237640919087937,12);
 await evidence('10-report');await page.reload();
 await expect(q('conclusion')).toHaveValue('');await expect(q('family')).toHaveCount(0);
 await q('reset').click();await expect(g.locator('h2')).toBeFocused();await expect(g).toContainText(lang==='fr'?'Mode rejeu':'Replay mode');
 expect(await page.evaluate(()=>localStorage.getItem('aih-wisconsin-test-exposed-v1'))).toBe('1');
 expect(errors).toEqual([]);
});
test('AIH four mechanism lessons at 320px and 1440px',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [lang,width,theme] of [['fr',320,'dark'],['en',1440,'light']]){
  await page.setViewportSize({width,height:900});
  for(const id of ['regression-lab','neural-module','ensemble-module','calibration-audit']){
   const route='chapitres/'+id+'/';await direct(page,route,lang);await setTheme(page,theme);
   if(id==='regression-lab'){await page.locator('#opt-many').click();await expect(page.locator('#optimization-workbench svg')).toHaveCount(3);}
   if(id==='neural-module'){await page.locator('#nn-probe-y').selectOption('0');await page.locator('#nn-probe-unit').selectOption('1');await page.locator('[data-nn-step="1"]').click();await expect(page.locator('.aih-backprop')).toBeVisible();}
   if(id==='ensemble-module'){await page.locator('#tw-depth').selectOption('1');await page.locator('#tw-candidate').selectOption('1');await page.locator('#tw-tree').selectOption('1');await page.locator('#bw-rate').selectOption('0.2');await page.locator('#bw-next').click();await expect(page.locator('#bw-step')).toHaveValue('1');}
   if(id==='calibration-audit'){await page.locator('#cm-scale').selectOption('3');await page.locator('#cm-count').selectOption('20');await page.locator('#cm-selected').check();await expect(page.locator('#calibration-workbench svg')).toHaveCount(4);expect(await page.locator('#calibration-workbench circle[fill="#4382b0"]').first().evaluate(e=>getComputedStyle(e).fill)).toBe('rgb(67, 130, 176)');}
   await pilotStage(page,testInfo,route,lang,id+'-'+lang);
  }
 }
 expect(errors).toEqual([]);
});

test('AIH remaining guided journeys retain scientific choices and final locks',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await direct(page,'game/interpretation/','en');
 await page.locator('#ij-next').click();await page.locator('#ij-shift').selectOption('1');await page.locator('#ij-next').click();
 await page.locator('#ij-method').selectOption('full');await page.locator('#ij-threshold').selectOption('0.3');await setLang(page,'fr');
 await expect(page.locator('#ij-method')).toHaveValue('full');await page.locator('#ij-next').click();
 await expect(page.locator('#interpret-game').getByText('Rapport final',{exact:true})).toBeVisible();await expect(page.locator('#ij-method')).toHaveCount(0);
 await pilotStage(page,testInfo,'game/interpretation/','fr','interpretation-final');await page.locator('#ij-reset').click();
 await direct(page,'game/comparison/','en');await page.locator('#ens-next').click();
 await page.locator('#ens-threshold').press('Home');await page.locator('#ens-threshold').press('ArrowRight');await expect(page.locator('#ens-threshold')).toHaveValue('0.2');
 await page.locator('#ens-mode').selectOption('class');await expect(page.locator('#ensemble-module svg rect[fill="#9b451c"]')).toHaveCount(400);
 await page.locator('#ens-family').selectOption('oracle');await page.locator('#ens-family').selectOption('logistic-interaction');await page.locator('#ens-next').click();
 await page.locator('#ens-choice').selectOption('constant');await expect(page.locator('#ens-lock')).toBeDisabled();await page.locator('#ens-choice').selectOption('logistic-interaction');await page.locator('#ens-lock').click();
 await expect(page.locator('#ens-result')).toBeVisible();await pilotStage(page,testInfo,'game/comparison/','en','comparison-final');
 await page.locator('#ens-reset').click();await direct(page,'game/development/','en');await page.locator('#development-synthetic').click();
 await page.locator('#dg-rate').selectOption('0.6');await expect(page.locator('#dg-next')).toBeDisabled();
 await page.locator('#dg-missingPrediction').selectOption('0');await page.locator('#dg-next').click();await expect(page.locator('#dg-next')).toBeDisabled();
 await page.locator('#dg-leakPrediction').selectOption('higher');await page.locator('#dg-leak').click();await expect(page.locator('#dg-next')).toBeDisabled();
 await page.locator('#dg-leak').click();await page.locator('#dg-next').click();
 await page.locator('#dg-family').selectOption('mean');await page.locator('#dg-modelPrediction').selectOption('higher');await page.locator('#dg-fit').click();await expect(page.locator('#dg-next')).toBeDisabled();
 await page.locator('#dg-family').selectOption('basic');await page.locator('#dg-modelPrediction').selectOption('lower');await page.locator('#dg-fit').click();await page.locator('#dg-next').click();
 await page.locator('#dg-reason').selectOption('availability');await page.locator('#dg-thresholdPrediction').selectOption('less');await page.locator('#dg-threshold-run').click();await expect(page.locator('#dg-next')).toBeDisabled();
 await page.locator('#dg-threshold').selectOption('0.7');await page.locator('#dg-threshold-run').click();
 await setLang(page,'fr');await expect(page.locator('#dg-family')).toHaveValue('basic');await expect(page.locator('#dg-threshold')).toHaveValue('0.7');await page.locator('#dg-next').click();
 await expect(page.locator('#development-game').getByText('Rapport final',{exact:true})).toBeVisible();await expect(page.locator('#dg-family')).toHaveCount(0);
 await pilotStage(page,testInfo,'game/development/','fr','synthetic-final');await page.locator('#dg-reset').click();await expect(page.locator('#development-game')).toContainText('Mode rejeu');
 expect(errors).toEqual([]);
});


// Exact targets reported by the production WCAG 2.2 audit (run 46473417900).
for(const width of [320,390])test('AIH course return target mobile '+width,async({page},testInfo)=>{
 test.setTimeout(180000);await page.setViewportSize({width,height:900});
 for(const id of ['regression-lab','neural-module','ensemble-module','calibration-audit'])for(const lang of ['fr','en'])for(const theme of ['light','dark']){
  const route='chapitres/'+id+'/';await direct(page,route,lang);
  await expect.poll(()=>page.evaluate(()=>{const h=document.querySelector('main h1'),header=document.querySelector('#shell-header');return !!h&&!!header&&h.getBoundingClientRect().top>=header.getBoundingClientRect().bottom-1;}),{message:'Course heading clears sticky shell'}).toBe(true);
  await setTheme(page,theme);
  const link=page.locator('main > p > a[href="/aih/chapitres/?lang='+lang+'"]');
  await expect(link).toHaveCount(1);await expect(link).toBeVisible();
  const bounds=await link.boundingBox();expect(bounds?.height,id+' '+lang+' '+theme).toBeGreaterThanOrEqual(44);
  await expect(page.locator('.aih-learning-guide a').first()).toBeVisible();
  const axe=await new AxeBuilder({page}).include('main').withRules(['target-size']).analyze();
  await testInfo.attach(id+'-'+lang+'-'+theme+'-targets',{body:JSON.stringify(axe.violations,null,2),contentType:'application/json'});
  expect(axe.violations,id+' '+lang+' '+theme).toEqual([]);
 }
});


// Cumulative mechanism traces: real HTTP, interaction invariants, scoped accessibility.
for(const width of [320,390,1440])for(const lang of ['fr','en'])for(const theme of ['light','dark'])
test('AIH cumulative traces '+width+' '+lang+' '+theme,async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:theme});
 async function route(id){await direct(page,'chapitres/'+id+'/',lang);await setTheme(page,theme);}
 async function evidence(id,selector){
  await shape(page,'chapitres/'+id+'/',lang);
  const violations=(await new AxeBuilder({page}).include(selector).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations;
  await testInfo.attach(id+'-axe',{body:JSON.stringify(violations,null,2),contentType:'application/json'});
  await page.locator(selector).screenshot({path:testInfo.outputPath(id+'.png')});
  expect(violations,id).toEqual([]);
 }
 await route('regression-lab');
 await page.locator('#opt-many').click();
 const current=await page.locator('#optimization-workbench .metrics').first().textContent();
 const slider=page.locator('#opt-inspect');await slider.press('Home');
 await expect(slider).toHaveValue('0');await expect(page.locator('#optimization-workbench .metrics').first()).toHaveText(current);
 await expect(page.locator('#opt-replay .aih-trace-card')).toHaveCount(2);
 await evidence('regression-lab','#optimization-workbench');
 await page.locator('#opt-follow').click();await expect(slider).toHaveValue('25');
 await page.locator('#opt-reset').click();await expect(slider).toHaveValue('0');await expect(slider).toBeDisabled();
 await route('ensemble-module');await page.locator('#tw-depth').selectOption('1');
 const split=page.locator('.aih-split-explanation');await expect(split).toBeVisible();await expect(split.locator('.aih-split-children > div')).toHaveCount(2);
 const path=await page.locator('#tree-workbench svg').first().evaluate(e=>e.outerHTML);
 await page.locator('#tw-candidate').selectOption('1');expect(await page.locator('#tree-workbench svg').first().evaluate(e=>e.outerHTML)).toBe(path);
 await expect(split.locator('.aih-split-result strong')).toHaveCount(3);await evidence('ensemble-module','#tree-workbench');
 await route('neural-module');const weights=await page.locator('#nn-results > .scroll tbody').textContent();
 for(const phase of [0,1,2]){
  const button=page.locator('[data-nn-phase="'+phase+'"]');await button.click();await expect(button).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.aih-neural-chain .aih-trace-card')).toHaveCount(6);
  await expect(page.locator('#nn-results > .scroll tbody')).toHaveText(weights);
 }
 await page.locator('[data-nn-step="1"]').click();await expect(page.locator('#nn-results > .scroll tbody')).not.toHaveText(weights);
 await evidence('neural-module','#nn-results');
 await route('pmx-bridges');await page.locator('#at-stage').selectOption('2');await page.locator('#at-query').selectOption('0');
 expect(await page.locator('[data-at-weight]').allInnerTexts()).toEqual(['1','0','0','0']);await expect(page.locator('.aih-masked')).toHaveCount(3);
 await page.locator('#at-mask').selectOption('no');await expect(page.locator('.aih-masked')).toHaveCount(0);
 const old=await page.locator('[data-at-weight]').allInnerTexts();await page.locator('#at-valueGain').press('Home');expect(await page.locator('[data-at-weight]').allInnerTexts()).toEqual(old);
 await page.locator('#at-stage').selectOption('3');await expect(page.locator('[data-at-contribution]')).toHaveCount(4);await expect(page.locator('#at-summary')).toContainText('[0 ;');
 await evidence('pmx-bridges','#attention-trace');
 await route('calibration-audit');
 async function counts(){const result={};for(const k of ['bothNegative','bothPositive','toPositive','toNegative'])result[k]=Number(await page.locator('[data-cm-transition="'+k+'"]').innerText());return result;}
 let c=await counts();expect(Object.values(c).reduce((a,b)=>a+b,0)).toBe(600);expect(c.toNegative).toBe(0);expect(c.toPositive).toBe(0);
 await page.locator('#cm-decision-threshold').selectOption('0.2');c=await counts();expect(c.toNegative).toBe(99);expect(c.toPositive).toBe(0);
 await evidence('calibration-audit','#calibration-workbench');await page.locator('#cm-scale').selectOption('1');c=await counts();expect(c.toNegative).toBe(0);expect(c.toPositive).toBe(0);
 await expect(page.locator('#cm-decision-threshold')).toHaveValue('0.2');
 await route('importance-module');await page.locator('#im-feature').selectOption('1');await page.locator('#imp-rho').selectOption('1');await page.locator('#im-probe').press('End');
 await expect(page.locator('.aih-signal-row').first()).toContainText('μ = 3 · σ = 0');await expect(page.locator('.aih-signal-row').last()).toContainText('μ = 0 · σ = 1');
 let values=await page.locator('#im-inspected .aih-trace-card strong').allInnerTexts();expect(values[1]).not.toBe(values[2]);
 await page.keyboard.press('Home');await expect(page.locator('#im-inspected .aih-trace-card strong').last()).toHaveText(values[2]);
 await page.locator('#im-feature').selectOption('0');values=await page.locator('#im-inspected .aih-trace-card strong').allInnerTexts();expect(values[1]).toBe(values[2]);
 await evidence('importance-module','#im-inspected');expect(errors).toEqual([]);
});


// Synthetic investigation: measured Wisconsin and all other registrations remain unchanged.
for(const width of [320,390,1440])for(const lang of ['fr','en'])for(const theme of ['light','dark'])
test('AIH synthetic investigation '+width+' '+lang+' '+theme,async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:theme});await direct(page,'game/development/',lang);await setTheme(page,theme);
 await page.locator('#development-synthetic').click();
 const g=page.locator('#development-game'),q=id=>page.locator('#dg-'+id),route='game/development/';
 const heading=g.locator('h2');await q('reset').click();
 const rate=width===320?.6:width===390?.3:0,family=theme==='dark'?'indicator':'median';
 async function capture(id){
  await shape(page,route,lang);
  const wrapped=await g.evaluate(x=>[...x.querySelectorAll('td,th[scope=row]')].filter(e=>e.getClientRects().length&&/^[−+\-]?\d+(?:[.,\u202f\u00a0 ]\d+)*$/.test(e.textContent.trim())).map(e=>{
   const range=document.createRange();range.selectNodeContents(e);const rects=[...range.getClientRects()],cell=e.getBoundingClientRect();
   return {text:e.textContent,lines:new Set(rects.map(r=>Math.round(r.top))).size,clip:rects.some(r=>r.right>cell.right+1||r.left<cell.left-1)};
  }).filter(e=>e.lines>1||e.clip));
  expect(wrapped,id+' complete readable numerical values').toEqual([]);
  const violations=(await new AxeBuilder({page}).include('#development-game').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations;
  await testInfo.attach(id+'-axe',{body:JSON.stringify(violations,null,2),contentType:'application/json'});
  await page.screenshot({path:testInfo.outputPath(id+'-viewport.png'),fullPage:false,animations:'disabled'});
  await g.screenshot({path:testInfo.outputPath(id+'-game.png'),animations:'disabled'});
  expect(violations,id).toEqual([]);
 }
 async function next(id){
  await q('next').focus();await q('next').press('Enter');await expect(heading).toBeFocused();
  await expect.poll(()=>heading.evaluate(h=>{const r=h.getBoundingClientRect(),shell=document.querySelector('#shell-header').getBoundingClientRect();return r.top>=shell.bottom-1&&r.bottom<=innerHeight+1;})).toBe(true);
  await page.screenshot({path:testInfo.outputPath(id+'-entry.png'),fullPage:false,animations:'disabled'});
 }
 await expect(q('next')).toBeDisabled();await q('rate').selectOption(String(rate));
 await capture('01-mission');
 await q('missingPrediction').selectOption('0');await next('02-data');await expect(q('leak')).toBeDisabled();await capture('02-audit');
 await q('leakPrediction').selectOption('higher');await q('leak').click();await expect(q('next')).toBeDisabled();await capture('03-invalid-leak');
 await q('leak').click();await next('04-models');await expect(q('fit')).toBeDisabled();
 await expect(g.getByText(lang==='fr'?'Vos expériences sur la même validation':'Your experiments on the same validation',{exact:true})).toHaveCount(0);
 await q('family').selectOption('basic');await q('modelPrediction').selectOption('higher');await q('fit').click();await expect(q('next')).toBeDisabled();
 await capture('04-basic');
 await q('family').selectOption(family);await q('modelPrediction').selectOption('lower');await q('fit').click();
 const detail=g.locator('details').filter({has:page.locator('caption').filter({hasText:lang==='fr'?'Contributions au logit':'Contributions to logit'})});
 await expect(detail).toHaveCount(1);await detail.locator('summary').click();await expect(detail.locator('table')).toBeVisible();
 await capture('05-trace');await next('06-threshold');await expect(q('family').locator('option')).toHaveCount(2);
 await q('thresholdPrediction').selectOption('less');await q('threshold-run').click();await expect(q('next')).toBeDisabled();
 await q('threshold').selectOption('0.7');await q('threshold-run').click();await expect(q('next')).toBeEnabled();
 await q('threshold').selectOption('0.5');await expect(q('next')).toBeDisabled();await q('threshold').selectOption('0.7');
 await capture('06-threshold');await next('07-report');
 await expect(q('family')).toHaveCount(0);await expect(q('threshold')).toHaveCount(0);await expect(q('prev')).toHaveCount(0);
 await expect(q('subgroup-figure')).toHaveCount(0);await q('subgroup-global').click();await expect(q('subgroup-feedback')).toContainText(lang==='fr'?'métrique globale agrège':'overall metric combines');await q('subgroup-gap').click();await expect(q('subgroup-feedback')).toContainText(lang==='fr'?'preuve d’iniquité':'proof of unfairness');
 await q('subgroup-denominator').focus();await page.keyboard.press('Space');await expect(q('subgroup-denominator')).toHaveAttribute('aria-pressed','true');await expect(q('subgroup-feedback')).toContainText(lang==='fr'?'nombre d’événements':'number of events');await expect(q('subgroup-figure').locator('[data-dg-sensitivity]')).toHaveCount(2);await expect(q('subgroup-figure').locator('[data-dg-axis]')).toContainText('100');await expect(q('subgroup-decision').locator('a[href*="foundation-subgroup"]')).toBeVisible();
 await q('subgroup-decision').screenshot({path:testInfo.outputPath('07-subgroup-decision.png'),animations:'disabled',style:'#shell-header{visibility:hidden!important}'});
 await expect(q('conclusion')).toBeVisible();await q('conclusion').fill('Synthetic teaching conclusion.');
 const [download]=await Promise.all([page.waitForEvent('download'),q('export').click()]);
 expect(download.suggestedFilename()).toBe('aih-synthetic-development-report.json');
 const json=JSON.parse(readFileSync(await download.path(),'utf8'));
 expect(json.provenance).toBe('synthetic teaching simulation');expect(json.protocol.rate).toBe(rate);expect(json.protocol.family).toBe(family);expect(json.protocol.threshold).toBe(.7);expect(json.replay).toBe(false);expect(json.conclusion).toBe('Synthetic teaching conclusion.');
 expect(json.modelForecasts).toEqual({basic:'higher',[family]:'lower'});expect(json.thresholdTrials[family]).toEqual([.3,.7]);
 const {developmentFinal,subgroupSensitivity}=await import('../../portal/aih/src/development-game.mjs');const expected=developmentFinal(json.protocol);
 expect(json.subgroupInterpretation).toEqual({first:'global',current:'denominator'});expect(json.subgroupSensitivity).toEqual(subgroupSensitivity(expected.groups));
 const intervals=await q('subgroup-figure').locator('[data-dg-group]').evaluateAll(nodes=>nodes.map(el=>[+el.dataset.dgGroup,+el.dataset.lo,+el.dataset.hi]));
 expect(intervals).toEqual(json.subgroupSensitivity.filter(g=>g.ci).map(g=>[g.group,...g.ci]));
 for(const [actual,reference] of [[json.metrics,expected.m],[json.baseline,expected.baseline],[json.conditionalPairedBrierCI,expected.ci]])for(const key of Object.keys(reference)){
  if(typeof reference[key]==='number')expect(actual[key],key).toBeCloseTo(reference[key],10);
  else expect(actual[key],key).toEqual(reference[key]);
 }
 expect(json.coefficients).toHaveLength(expected.coefficients.length);
 for(let i=0;i<json.coefficients.length;i++)expect(json.coefficients[i]).toBeCloseTo(expected.coefficients[i],10);
 await capture('07-report');
 const diagnostics=g.locator('details').filter({has:page.locator('svg')});
 await expect(diagnostics).toHaveCount(1);await diagnostics.locator('summary').click();await expect(diagnostics.locator('svg')).toHaveCount(2);await capture('08-diagnostics');
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('aih-synthetic-development-test-exposed-v1'))).toBe('1');
 await q('reset').click();await expect(g).toContainText(lang==='fr'?'Mode rejeu':'Replay mode');
 await page.reload();if(!await g.isVisible())await page.locator('#development-synthetic').click();
 await expect(g).toContainText(lang==='fr'?'Mode rejeu':'Replay mode');expect(errors).toEqual([]);
});


for(const [width,lang,theme] of [[320,'fr','dark'],[390,'en','light'],[1440,'fr','light'],[1440,'en','dark']]){
 test('AIH question-led prediction audit '+lang+' '+width+' '+theme,async({page},info)=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.setViewportSize({width,height:900});
  await direct(page,'outils/',lang);await setTheme(page,theme);
  const auditLink=page.locator('main a[href="/aih/outils/clinical-prediction/?lang='+lang+'"]');
  await expect(auditLink).toHaveCount(1);await expect(auditLink).toContainText(lang==='fr'?'Comment évaluer mes prédictions ?':'How can I evaluate my predictions?');
  await auditLink.focus();await auditLink.press('Enter');
  const root=page.locator('#prediction-audit'),report=root.locator('#audit-results');
  await expect(root).toBeVisible();
  await root.locator('#audit-text').fill('y,p\n0,.1\n0,.2');
  await root.locator('#audit-run').click();
  await expect(report).toContainText(lang==='fr'?'Courbe ROC indisponible':'ROC curve unavailable');
  await expect(report.locator('svg.chart')).toHaveCount(2);await expect(report.locator('[data-incremental-benefit]')).toHaveCount(0);await expect(report.locator('[data-paired-decision-panel]')).toHaveCount(0);
  const guide=report.locator('[data-audit-guide]');
  await expect(guide).not.toHaveAttribute('open','');
  await guide.locator('summary').focus();await guide.locator('summary').press('Enter');
  await expect(guide).toContainText(lang==='fr'?'aucun événement observé':'no observed events');
  await expect(guide).toContainText(lang==='fr'?'surestimation en moyenne':'overestimation on average');
  await expect(guide.locator('ul')).toBeVisible();
  const capture=async name=>{await guide.scrollIntoViewIfNeeded();const p=info.outputPath(name+'.png');await page.screenshot({path:p,animations:'disabled'});await info.attach(name,{path:p,contentType:'image/png'});};
  await capture('one-class-guidance');
  const violations=(await new AxeBuilder({page}).include('#prediction-audit').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations;
  expect(violations.map(v=>v.id)).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await root.locator('#audit-example').click();await expect(report.locator('svg.chart')).toHaveCount(3);
  const curve=report.locator('[data-decision-curve]'),range=report.locator('#audit-decision-range'),incremental=report.locator('[data-incremental-benefit]');await expect(incremental.locator('[data-incremental-point]')).toHaveCount(19);await expect(incremental.locator('[data-incremental-selected]')).toHaveCount(1);expect(Number(await incremental.locator('[data-incremental-selected]').getAttribute('data-delta'))).toBeCloseTo(3/28,12);await expect(curve.locator('[data-decision-series]')).toHaveCount(4);await expect(curve.locator('[data-decision-selected]')).toHaveCount(1);
  const incrementalLayout=async()=>{const result=await incremental.evaluate(el=>{const r=el.getBoundingClientRect(),labels=[...el.querySelectorAll('[data-incremental-label],[data-incremental-value],[data-incremental-axis] > span')];return {overflow:el.scrollWidth-el.clientWidth,labels:labels.map(n=>{const range=document.createRange();range.selectNodeContents(n);const boxes=[...range.getClientRects()];return {text:n.textContent,lines:new Set(boxes.map(b=>Math.round(b.top))).size,inside:boxes.every(b=>b.left>=r.left-1&&b.right<=r.right+1)}})}});expect(result.overflow).toBeLessThanOrEqual(1);for(const label of result.labels){expect(label.lines,label.text).toBe(1);expect(label.inside,label.text).toBe(true);}};await incrementalLayout();await range.selectOption('upper');await expect(incremental.locator('[data-incremental-point]')).toHaveCount(10);await incrementalLayout();await expect(incremental.locator('[data-incremental-selected]')).toHaveCount(0);await expect(curve.locator('[data-decision-selected]')).toHaveCount(0);await expect(curve).toContainText(lang==='fr'?'hors de la fenêtre affichée':'outside the visible window');await range.selectOption('lower');await expect(curve.locator('[data-decision-selected]')).toHaveCount(1);await incrementalLayout();
  const points=await curve.locator('[data-decision-series]').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('points').split(' ').length));expect(points).toEqual([10,10,10,10]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await expect(incremental.locator('[data-incremental-point]')).toHaveCount(10);await incremental.locator('[data-incremental-selected]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await expect.poll(()=>incremental.locator('[data-incremental-selected]').evaluate(el=>{const r=el.getBoundingClientRect(),h=[...document.querySelectorAll('header')].filter(e=>['sticky','fixed'].includes(getComputedStyle(e).position));return r.top>=Math.max(0,...h.map(e=>e.getBoundingClientRect().bottom))-1&&r.bottom<=innerHeight+1;})).toBe(true);await page.screenshot({path:info.outputPath('incremental-benefit-viewport.png'),animations:'disabled'});await incremental.screenshot({path:info.outputPath('incremental-benefit-lower.png'),animations:'disabled',style:'.mirror-header {visibility:hidden!important}'});await curve.screenshot({path:info.outputPath('decision-curve-lower.png'),animations:'disabled'});await range.selectOption('all');await curve.screenshot({path:info.outputPath('decision-curve-full.png'),animations:'disabled'});await range.selectOption('lower');
  const pair=report.locator('[data-paired-decision-panel]');
  await expect(pair.locator('[data-paired-changed]')).toHaveAttribute('data-paired-changed','1');
  const slider=root.locator('#audit-threshold');
  await slider.evaluate(el=>{el.value='.5';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await expect(pair.locator('[data-paired-changed]')).toHaveAttribute('data-paired-changed','2');
  await expect(pair.locator('[data-paired-limit]')).toContainText(lang==='fr'?'les contributions s’annulent':'contributions cancel');
  await expect(pair.locator('[data-paired-contributions]')).toBeVisible();
  expect(await pair.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  const skip=page.locator('.mirror-skip');
  await expect(skip).not.toBeFocused();
  expect(await skip.evaluate(el=>getComputedStyle(el).clipPath)).toBe('inset(50%)');
  await pair.locator('[data-paired-changed]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.screenshot({path:info.outputPath('paired-decision-viewport.png'),animations:'disabled'});
  await pair.screenshot({path:info.outputPath('paired-decision-cancellation.png'),animations:'disabled',style:'.mirror-header {visibility:hidden!important}'});
  await skip.focus();
  await expect(skip).toBeFocused();
  expect(await skip.evaluate(el=>getComputedStyle(el).clipPath)).toBe('none');
  await skip.press('Tab');
  await expect(skip).not.toBeFocused();
  expect(await skip.evaluate(el=>getComputedStyle(el).clipPath)).toBe('inset(50%)');
  await slider.evaluate(el=>{el.value='.3';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await expect(pair.locator('[data-paired-changed]')).toHaveAttribute('data-paired-changed','1');
  await guide.locator('summary').click();
  await expect(guide).toContainText(lang==='fr'?'pas une preuve d’équivalence':'not evidence of equivalence');
  await capture('paired-reference-guidance');
  await setLang(page,lang==='fr'?'en':'fr');
  await expect(root.locator('#audit-text')).toHaveValue('y,p,p_ref\n1,.8,.5\n0,.2,.5\n1,.4,.5\n0,.6,.5');await expect(range).toHaveValue('lower');await expect(incremental.locator('[data-incremental-point]')).toHaveCount(10);await expect(curve.locator('[data-decision-series]')).toHaveCount(4);await expect(pair).toContainText(lang==='fr'?'Which decisions change at the selected threshold?':'Quelles décisions changent au seuil fixé ?');
  await guide.locator('summary').click();
  await expect(guide).toContainText(lang==='fr'?'not evidence of equivalence':'pas une preuve d’équivalence');
  const [download]=await Promise.all([page.waitForEvent('download'),root.locator('#audit-export').click()]);
  const json=JSON.parse(readFileSync(await download.path(),'utf8'));
  expect(json.m.auc).toBe(.75);expect(json.m.brier).toBeCloseTo(.2,12);
  expect(json.schema).toBe('aih-prediction-audit.v1');
  expect(json.metadata.language).toBe(lang==='fr'?'en':'fr');
  expect(json.metadata.inputProvenance).toBe('not_verified');
  expect(json.metadata.clinicalUse).toBe(false);expect(json.metadata.rawRowsIncluded).toBe(false);
  expect(json.metadata.pairedBootstrap).toMatchObject({draws:500,seed:721,unit:'independent row'});expect(json.decisionCurve).toHaveLength(19);expect(json.decisionCurve.find(p=>p.threshold===.3).model).toBeCloseTo(11/28,12);expect(json.metadata.decisionCurve.selectedThresholdOptimized).toBe(false);expect(json.pairedDecisions.changed).toBe(1);expect(json.pairedDecisions.deltaNet).toBeCloseTo(3/28,12);
  expect(json.metadata.interpretation.join(' ')).toContain(lang==='fr'?'not evidence of equivalence':'pas une preuve d’équivalence');
  expect(json).not.toHaveProperty('y');expect(json).not.toHaveProperty('p');expect(json).not.toHaveProperty('roc');
  await expect(root.getByTestId('audit-export-scope')).toContainText(lang==='fr'?'without individual rows':'sans lignes individuelles');
  await root.locator('#audit-clear').click();await expect(report).toBeEmpty();
  expect(errors).toEqual([]);
 });
}

for(const [width,lang] of [[320,'fr'],[390,'en'],[1440,'fr'],[1440,'en']])test('AIH course subgroup precision '+width+' '+lang,async({page},info)=>{
 await page.setViewportSize({width:Number(width),height:900});await direct(page,'chapitres/clinical-generalization/',lang);
 const section=page.locator('[data-subgroup-precision]'),details=section.locator('[data-subgroup-worked]');
 await expect(details).not.toHaveAttribute('open','');await details.locator('summary').focus();await page.keyboard.press('Enter');await expect(details).toHaveAttribute('open','');
 const rows=await details.locator('[data-subgroup-precision-row]').evaluateAll(nodes=>nodes.map(e=>[+e.dataset.tp,+e.dataset.events,+e.dataset.lo,+e.dataset.hi]));
 expect(rows.map(r=>r.slice(0,2))).toEqual([[8,10],[80,100]]);expect(rows[0][3]-rows[0][2]).toBeGreaterThan(rows[1][3]-rows[1][2]);
 await expect(details).toContainText(lang==='fr'?'ne démontrent ni équivalence':'establish neither equivalence');await expect(section.locator('a')).toHaveAttribute('href','/aih/game/development/?lang='+lang);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await section.screenshot({path:info.outputPath('course-subgroup-precision-'+lang+'-'+width+'.png'),animations:'disabled',style:'#shell-header{visibility:hidden!important}'});
});

for(const [width,lang] of [[320,'fr'],[390,'en'],[1440,'fr'],[1440,'en']])test('AIH discrimination course prevalence transfer '+width+' '+lang,async({page},info)=>{
 await page.setViewportSize({width:Number(width),height:900});await direct(page,'chapitres/clinical-roc/',lang);
 const section=page.locator('[data-prevalence-transfer]'),pick=v=>section.locator('[data-prevalence-choice="'+v+'"]'),fig=section.locator('[data-prevalence-figure]');
 await page.locator('a[href="#foundation-prevalence"]').click();await expect(section).toBeFocused();
 await expect(fig).toHaveCount(0);await pick('same').click();await expect(section.getByRole('status')).toContainText(lang==='fr'?'pas à la prédiction positive':'not on a positive prediction');
 await pick('lower').click();await expect(section.getByRole('status')).toContainText(lang==='fr'?'faux positifs diminuent':'false positives decrease');
 await pick('higher').focus();await page.keyboard.press('Space');await expect(pick('higher')).toHaveAttribute('aria-pressed','true');await expect(section.getByRole('status')).toContainText(lang==='fr'?'Exact':'Correct');
 const rows=await fig.locator('[data-prevalence-row]').evaluateAll(nodes=>nodes.map(e=>[+e.dataset.tp,+e.dataset.fp,+e.dataset.fn,+e.dataset.tn,+e.dataset.ppv]));
 expect(rows.map(r=>r.slice(0,4))).toEqual([[80,90,20,810],[320,60,80,540]]);expect(rows[0][4]).toBeCloseTo(80/170,12);expect(rows[1][4]).toBeCloseTo(320/380,12);
 await expect(section).toContainText(lang==='fr'?'47,1 % à 84,2 %':'47.1% to 84.2%');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await section.screenshot({path:info.outputPath('course-prevalence-'+lang+'-'+width+'.png'),animations:'disabled',style:'#shell-header{visibility:hidden!important}'});
 await page.reload();await expect(pick('higher')).toHaveAttribute('aria-pressed','true');await expect(section).toContainText(lang==='fr'?'Premier choix : La VPP reste identique':'First choice: PPV stays the same');
 const other=lang==='fr'?'en':'fr';await setLang(page,other);await expect(pick('higher')).toHaveAttribute('aria-pressed','true');await expect(section).toContainText(other==='fr'?'Premier choix : La VPP reste identique':'First choice: PPV stays the same');
 await section.locator('[data-prevalence-reset]').click();await expect(fig).toHaveCount(0);await expect(pick('same')).toBeFocused();
});
