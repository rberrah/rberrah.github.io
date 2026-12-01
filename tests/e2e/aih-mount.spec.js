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
 await page.locator('#audit-example').click();await expect(page.locator('#audit-results svg')).toHaveCount(2);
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
test('AIH measured Wisconsin: recovery, alternate models, native reproduction',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [family,threshold,lang,width] of [['three','0.7','fr',320],['radius','0.3','en',1440]]){
  await page.setViewportSize({width,height:900});await direct(page,'game/development/',lang);await setTheme(page,lang==='fr'?'dark':'light');
  await page.locator('#wd-reset').click();await pilotStage(page,testInfo,'game/development/',lang,family+'-dossier');
  await page.locator('#wd-next').click();await expect(page.locator('#wd-next')).toBeDisabled();
  await page.locator('#wd-axis').selectOption('2');await pilotStage(page,testInfo,'game/development/',lang,family+'-exploration');
  await page.locator('#wd-next').click();await page.locator('#wd-leak').click();await expect(page.locator('#wd-next')).toBeDisabled();
  await pilotStage(page,testInfo,'game/development/',lang,family+'-leak');
  await page.locator('#wd-leak').click();await page.locator('#wd-next').click();await page.locator('#wd-family').selectOption(family);await page.locator('#wd-probe').selectOption('300');
  await pilotStage(page,testInfo,'game/development/',lang,family+'-fit');
  await page.locator('#wd-next').click();await page.locator('#wd-threshold').selectOption(threshold);await page.locator('#wd-next').click();await expect(page.locator('#wd-family')).toHaveCount(0);
  await pilotStage(page,testInfo,'game/development/',lang,family+'-test');
  await page.locator('#wd-next').click();await page.reload();await expect(page.locator('#wd-conclusion')).toBeVisible();
  await pilotStage(page,testInfo,'game/development/',lang,family+'-report');
  const [report]=await Promise.all([page.waitForEvent('download'),page.locator('#wd-export').click()]);
  const json=JSON.parse(readFileSync(await report.path(),'utf8'));expect(json.family).toBe(family);expect(json.threshold).toBe(Number(threshold));
  const [script]=await Promise.all([page.waitForEvent('download'),page.locator('#wd-code').click()]);
  const actual=JSON.parse(execFileSync(process.execPath,['--input-type=module','-'],{input:readFileSync(await script.path(),'utf8'),encoding:'utf8',timeout:30000}));
  expect(actual.family).toBe(json.family);expect(actual.threshold).toBe(json.threshold);expect(actual.n).toBe(json.metrics.n??115);
  expect(actual.metrics).toEqual(json.metrics);expect(actual.baseline).toEqual(json.baseline);
  // Node and Chromium may differ by a few ULPs in Math.exp during fitting.
  // Preserve strict shape, finite values and a tight relative/absolute numerical bound.
  for(const key of ['coefficients','centers','scales']){
   expect(actual[key]).toHaveLength(json[key].length);
   for(let i=0;i<json[key].length;i++){
    expect(Number.isFinite(actual[key][i])&&Number.isFinite(json[key][i]),key+' '+i).toBe(true);
    expect(Math.abs(actual[key][i]-json[key][i]),key+' '+i).toBeLessThanOrEqual(1e-12*Math.max(1,Math.abs(json[key][i])));
   }
  }
 }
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
 await page.locator('#dg-rate').selectOption('0.6');await page.locator('#dg-next').click();await expect(page.locator('#dg-next')).toBeDisabled();await page.locator('#dg-leak').click();
 await page.locator('#dg-next').click();await page.locator('#dg-family').selectOption('basic');await page.locator('#dg-next').click();await page.locator('#dg-reason').selectOption('availability');await page.locator('#dg-threshold').selectOption('0.7');
 await setLang(page,'fr');await expect(page.locator('#dg-family')).toHaveValue('basic');await page.locator('#dg-next').click();
 await expect(page.locator('#development-game').getByText('Rapport final',{exact:true})).toBeVisible();await expect(page.locator('#dg-family')).toHaveCount(0);
 await pilotStage(page,testInfo,'game/development/','fr','synthetic-final');await page.locator('#dg-reset').click();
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
