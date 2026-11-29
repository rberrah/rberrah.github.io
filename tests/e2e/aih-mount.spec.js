// @ts-nocheck
// AIH belongs to the assembled portal suite.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { readFileSync } from 'node:fs';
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
 for(let i=0;i<3 && await button.getAttribute('data-theme-mode')!==theme;i++)await button.click();
 await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
 await closePrefs(page);
}
async function setLang(page,lang){
 await openPrefs(page);
 await page.locator('[data-mirror-language="'+lang+'"]').click();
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
  await expect(page.locator('main > .card')).toHaveCount(1);
 }
 if(bits.length===2&&['outils','laboratoires'].includes(bits[0]))await expect(page.locator('#'+(bits[1]==='clinical-prediction'?'results':bits[1]))).toBeVisible();
}
test('AIH exact runtime HTTP bytes and MIME',async({request})=>{
 test.setTimeout(120000);
 expect(Object.keys(inventory)).toHaveLength(110);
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
 await lesson.click();await expect(page.locator('#'+id)).toBeFocused();
 await page.locator('main a[href="/aih/game/interpretation/?lang=en"]').first().click();
 await expect(page.locator('#ij-scale')).toHaveValue('3');
 await page.goBack();await expect(page.locator('#'+id)).toBeVisible();
 await page.goForward();await expect(page.locator('#ij-scale')).toHaveValue('3');
 await direct(page,'outils/clinical-prediction/','en');
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download-csv').click()]);
 expect(download.suggestedFilename()).toBe('aih-synthetic-predictions.csv');
 const rows=readFileSync(await download.path(),'utf8').trimEnd().split('\n').map(l=>l.split(','));
 expect(rows).toHaveLength(601);expect(rows[0].slice(0,3)).toEqual(['synthetic_id','observed_event','predicted_probability']);
 expect(rows.every(r=>r.length===rows[0].length)).toBe(true);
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

test('AIH guided cases: full progression and recovery',async({page})=>{
 test.setTimeout(300000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:900});
 const output='test-results/aih-guided';
 mkdirSync(output,{recursive:true});
 async function stage(name){
  const route=new URL(page.url()).pathname.slice('/aih/'.length);
  const lang=await page.locator('html').getAttribute('lang');
  await shape(page,route,lang);
  const result=await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();
  const findings=result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary}))}));
  writeFileSync(output+'/'+name+'.json',JSON.stringify(findings,null,2));
  await page.screenshot({path:output+'/'+name+'.png',fullPage:true,animations:'disabled'});
  expect(findings,name+' WCAG automated findings').toEqual([]);
 }
 await direct(page,'game/','en');
 await stage('catalog-en-mobile');
 await expect(page.locator('main .question')).toHaveCount(0);
 await expect(page.locator('main a[href="/aih/game/development/?lang=en"]')).toBeVisible();
 await direct(page,'game/comparison/','en');
 await expect(page.locator('#ensemble-module svg')).not.toBeVisible();
 await stage('comparison-protocol-en');
 await page.locator('#ens-next').click();
 await page.locator('#ens-threshold').press('Home');
 await page.locator('#ens-threshold').press('ArrowRight');
 await expect(page.locator('#ens-threshold')).toHaveValue('0.2');
 await expect(page.locator('#ens-summary')).toContainText('400/400');
 await page.locator('#ens-mode').selectOption('class');
 await expect(page.locator('#ensemble-module svg rect[fill="#9b451c"]')).toHaveCount(400);
 await stage('comparison-additive-en');
 await page.locator('#ens-family').selectOption('oracle');
 await expect(page.locator('#ensemble-module svg rect[fill="#9bcce4"]').first()).toBeVisible();
 await stage('comparison-oracle-en');
 await page.locator('#ens-family').selectOption('logistic-interaction');
 await page.locator('#ens-next').click();
 await page.locator('#ens-choice').selectOption('constant');
 await expect(page.locator('#ens-lock')).toBeDisabled();
 await expect(page.locator('#ens-result')).not.toBeVisible();
 await stage('comparison-selection-recovery-en');
 await page.locator('#ens-choice').selectOption('logistic-interaction');
 await page.locator('#ens-lock').click();
 await expect(page.locator('#ens-result')).toContainText('Your locked choice');
 await setLang(page,'fr');await setTheme(page,'dark');
 await expect(page.locator('#ens-result')).toContainText('Votre choix figé');
 await stage('comparison-final-fr-dark');
 await page.locator('#ens-reset').click();
 await expect(page.locator('#ens-result')).not.toBeVisible();
 await direct(page,'game/interpretation/','en');
 await page.locator('#ij-scale').selectOption('3');await stage('interpretation-internal-en');await page.locator('#ij-next').click();
 await page.locator('#ij-shift').selectOption('-1');await stage('interpretation-shift-en');await page.locator('#ij-next').click();
 await page.locator('#ij-method').selectOption('full');await page.locator('#ij-threshold').selectOption('0.7');
 await setLang(page,'fr');await expect(page.locator('#ij-method')).toHaveValue('full');
 await stage('interpretation-update-fr');
 await page.locator('#ij-next').click();
 await expect(page.locator('#interpret-game')).toContainText('Rapport final');
 await expect(page.locator('#ij-method')).toHaveCount(0);
 await stage('interpretation-final-fr');
 await page.locator('#ij-reset').click();
 await expect(page.locator('#ij-scale')).toHaveValue('2');
 await direct(page,'game/development/','en');
 await page.locator('#dg-rate').selectOption('0.6');await stage('development-protocol-en');await page.locator('#dg-next').click();
 await expect(page.locator('#dg-next')).toBeDisabled();
 await page.locator('#dg-leak').click();
 await expect(page.locator('#development-game')).toContainText('ineligible');
 await stage('development-leakage-en');
 await page.locator('#dg-next').click();await page.locator('#dg-family').selectOption('basic');
 await stage('development-comparison-en');
 await page.locator('#dg-next').click();await page.locator('#dg-reason').selectOption('availability');await page.locator('#dg-threshold').selectOption('0.7');
 await setLang(page,'fr');await expect(page.locator('#dg-family')).toHaveValue('basic');await expect(page.locator('#dg-threshold')).toHaveValue('0.7');
 await stage('development-lock-fr');
 await page.locator('#dg-next').click();
 await expect(page.locator('#development-game')).toContainText('Rapport final');
 await expect(page.locator('#development-game svg')).toHaveCount(2);
 await expect(page.locator('#dg-family')).toHaveCount(0);
 await setTheme(page,'light');await expect(page.locator('#development-game')).toContainText('Rapport final');
 await stage('development-final-fr-light');
 await expect(page.locator('main h1')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.locator('#dg-reset').click();await expect(page.locator('#dg-rate')).toHaveValue('0.3');
 expect(errors).toEqual([]);
});
