// @ts-nocheck
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const origin = process.env.PORTAL_E2E_URL || 'http://127.0.0.1:4181';
const base = origin + '/pgx/';
const inventory = JSON.parse(readFileSync('integration/pgx-static.json','utf8'));
const registry = JSON.parse(readFileSync('portal/pgx/vendor/ecosystem.json','utf8'));
const ready = page => expect(page.locator('#mirror-content h1')).toBeVisible();
const routes = Object.keys(inventory).filter(p=>p.endsWith('index.html')).map(p=>p.replace(/index\.html$/,''));
const burger = page => page.locator('.mirror-burger');
async function openPrefs(page) {
  if(await burger(page).isVisible() && await burger(page).getAttribute('aria-expanded')==='false') await burger(page).click();
}
async function closePrefs(page) {
  if(await burger(page).isVisible() && await burger(page).getAttribute('aria-expanded')==='true') await burger(page).click();
}
async function setLang(page,lang) {
  await openPrefs(page);
  await page.locator('[data-mirror-language="'+lang+'"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await closePrefs(page);
}
async function setTheme(page,theme) {
  await openPrefs(page);
  const control=page.locator('.mirror-theme');
  for(let i=0;i<3 && await control.getAttribute('data-theme-mode')!==theme;i++) await control.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
  await closePrefs(page);
}
async function direct(page,url) {
  await page.goto('about:blank');
  const response=await page.goto(url);
  expect(response,url).not.toBeNull();
  expect(response.status(),url).toBe(200);
  await ready(page);
}
test.beforeEach(async({page})=>{
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
});
test('PGx mirror: exact static responses, MIME and excluded paths',async({request})=>{
  expect(Object.keys(inventory)).toHaveLength(50);
  expect(routes).toHaveLength(17);
  for(const [file,hash] of Object.entries(inventory)){
    const response=await request.get(base+file);
    expect(response.status(),file).toBe(200);
    expect(createHash('sha256').update(await response.body()).digest('hex'),file).toBe(hash);
    const type=file.endsWith('.mjs')?/javascript/:file.endsWith('.json')?/application\/json/:file.endsWith('.css')?/text\/css/:/text\/html/;
    expect(response.headers()['content-type'],file).toMatch(type);
  }
  for(const name of ['docs/FIRST-EDITION.md','tests/browser.py','scripts/export-edition.py','candidate-manifest.json','pgx-v0.3-game-candidate.zip','pgx-v0.5-mechanistic-candidate.zip','pgx-v0.6-tools-candidate.zip','pgx-v0.7-phenotyping-candidate.zip','pgx-v0.8-consolidation-candidate.zip'])
    expect((await request.get(base+name)).status(),name).toBe(404);
});
for(const route of routes) test('PGx mirror route: '+(route||'home')+' FR/EN, three widths, both themes',async({page})=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const lang of ['fr','en']){
    await page.setViewportSize({width:1440,height:900});
    await direct(page,base+route+'?lang='+lang);
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://rberrah.github.io/pgx/'+route);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,nofollow');
    await expect(page.locator('[data-portal-analytics]')).toHaveCount(0);
    for(const width of [320,390,1440]){
      await page.setViewportSize({width,height:900});
      for(const theme of ['light','dark']){
        await setTheme(page,theme);
        const snapshot=await page.evaluate(()=>({
          w:innerWidth,scroll:document.documentElement.scrollWidth,
          h1:[...document.querySelectorAll('h1')].filter(e=>e.getClientRects().length).length,
          sections:[...document.querySelectorAll('main>section')].filter(e=>e.getClientRects().length).map(e=>e.id),
          ids:[...document.querySelectorAll('[id]')].map(e=>e.id).filter((x,i,a)=>a.indexOf(x)!==i)
        }));
        const section=route.startsWith('chapitres/')&&route!=='chapitres/'?'learn':
          ({'game/':'game','exercices/':'practice','laboratoires/':'explore','references/':'resources'})[route];
        expect(snapshot).toEqual({w:width,scroll:width,h1:1,sections:section?[section]:[],ids:[]});
        if(route==='outils/'){await expect(page.locator('#pgx-native-tools')).toHaveCount(1);await expect(page.locator('#pgx-native-tools #pgx-tool-view')).toBeVisible();await expect(page.locator('#tools')).toBeHidden();await expect(page.locator('#pgxv-a')).toBeVisible();}
        expect(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor)).toBe(theme==='light'?'rgb(251, 250, 248)':'rgb(20, 22, 26)');
        if(width===390&&theme==='dark'){
          await openPrefs(page);
          const group=page.locator('[data-mirror-group="connections"]');
          const summary=group.locator('summary');
          await summary.focus();await summary.press('Enter');
          await expect(group.locator('a')).toHaveCount(registry.length);
          for(const item of registry)await expect(group.locator('[data-mirror-link="'+item.key+'"]')).toHaveAttribute('href',item.url+(item.localized?'?lang='+lang:''));
          await group.locator('a').first().focus();await page.keyboard.press('Escape');
          await expect(group).not.toHaveAttribute('open','');
          await expect(summary).toBeFocused();
          await closePrefs(page);
        }
      }
    }
    if(!route){
      await expect(page.locator('.mirror-feature')).toHaveCount(2);
      await expect(page.locator('.mirror-track')).toHaveCount(9);
      await expect(page.locator('#metrics')).toHaveCount(0);
    }else if(route==='chapitres/'){
      await expect(page.locator('#metrics')).toHaveCount(0);
      await expect(page.locator('#mirror-courses .mirror-card')).toHaveCount(9);
      await page.locator('#chapter-search').fill('F03');
      await expect(page.locator('#mirror-courses .mirror-card')).toHaveCount(1);
      await page.locator('#chapter-search').fill('');
      await expect(page.locator('#mirror-courses .mirror-card')).toHaveCount(9);
    }else if(route.startsWith('chapitres/')){
      await expect(page.locator('.mirror-course-actions a')).toHaveCount(4);await expect(page.locator('.mirror-course-actions a').first()).toHaveAttribute('href',/#case-/);
    }
    const other=lang==='fr'?'en':'fr';await setLang(page,other);
    await page.reload();await ready(page);
    await expect(page.locator('html')).toHaveAttribute('lang',other);
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  }
  expect(errors).toEqual([]);
});
test('PGx mirror: old bookmarks, activity state and degraded storage',async({browser,page})=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const lang of ['fr','en'])for(const [old,path,anchor] of [
    ['tools','outils/','tool-legacy'],['passport-journey','exercices/','passport-journey'],
    ['assay-course','chapitres/methodes-controle-qualite/','assay-course'],
    ['seq-module','laboratoires/','seq-module'],['chapter-index','chapitres/','']
  ]){
    await page.goto('about:blank');await page.goto(base+'?lang='+lang+'#'+old);
    await expect(page).toHaveURL(base+path+'?lang='+lang+(anchor?'#'+anchor:''));
    await ready(page);await expect(page.locator('html')).toHaveAttribute('lang',lang);
    if(anchor==='tool-legacy')await expect(page.locator('#modifier')).toBeVisible();else if(anchor)await expect(page.locator('#'+anchor)).toBeVisible();
  }
  for(const [path,anchor] of [['exercices/','passport-journey'],['exercices/','passport-practice'],['laboratoires/','seq-module']]){
    await direct(page,base+path+'?lang=en');
    expect(await page.locator('.mirror-activity-catalog .mirror-card').count()).toBeGreaterThanOrEqual(10);
    await page.evaluate(a=>location.hash=a,anchor);
    await expect(page.locator('#'+anchor)).toBeVisible();
    await expect(page.locator('.mirror-activity-catalog .mirror-card')).toHaveCount(0);
  }
  await direct(page,base+'outils/?lang=en#tool-legacy');
  await page.locator('#modifier').fill('50');await setTheme(page,'dark');
  await page.locator('#tools a[href*="laboratoires/"]').first().click();
  await expect(page).toHaveURL(/\/laboratoires\//);
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.locator('#modifier2')).toHaveValue('50');
  await direct(page,base+'laboratoires/?lang=en#exposure-illustration');
  await expect(page.locator('#modifier2')).toBeVisible();await page.reload();
  await expect(page.locator('#modifier2')).toHaveValue('50');
  await page.locator('#explore a[href*="outils/"][href*="#tool-legacy"]').first().click();await expect(page).toHaveURL(/outils\/.*#tool-legacy$/);await expect(page.locator('#modifier')).toHaveValue('50');
  for(const mode of ['denied','corrupt']){
    const ctx=await browser.newContext();
    try{
      if(mode==='denied')await ctx.addInitScript(()=>{for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{get(){throw new DOMException('Denied','SecurityError')}})});
      else await ctx.addInitScript(()=>{if(!['http:','https:'].includes(location.protocol))return;localStorage.setItem('pharmacometrie-language','invalid');localStorage.setItem('pk-theme','invalid');sessionStorage.setItem('pgx-toy-state','invalid')});
      const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      await direct(p,base+'?lang=en');await expect(p.locator('html')).toHaveAttribute('lang','en');
      await setLang(p,'fr');await p.reload();await ready(p);await expect(p.locator('html')).toHaveAttribute('lang','fr');
    }finally{await ctx.close();}
  }
  expect(errors).toEqual([]);
});

test('PGx guided exercises: 20 decisions, resume, free mode, old links, locale and no overflow',async({page})=>{
 test.setTimeout(180000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:390,height:900});await direct(page,base+'exercices/?lang='+lang);
  await expect(page.locator('.pgx-journey-card')).toHaveCount(6);
  for(const [id,answers] of Object.entries({variant:[1,2,0],enzyme:[1,0,2],conversion:[1,2,0],geneva:[1,2,0,0],inverse:[1,2,0],results:[1,2,0,1]})){
   await page.locator('.pgx-journey-card[href="#journey-'+id+'"]').click();
   await expect(page.locator('#pgx-stage')).toBeVisible();
   await page.locator('#pgx-reset').click();
   await expect(page.locator('[data-step="1"]')).toBeDisabled();
   await page.locator('#pgx-free').check();await expect(page.locator('[data-step="2"]')).toBeEnabled();await page.locator('#pgx-free').uncheck();
   for(let i=0;i<answers.length;i++){
    await expect(page.locator('[data-step="'+i+'"]')).toHaveAttribute('aria-current','step');
    await page.locator('input[name="pgx-answer"][value="'+((answers[i]+1)%3)+'"]').check();
    await page.locator('#pgx-check').click();await expect(page.locator('#pgx-next')).toBeDisabled();
    if(id==='enzyme'&&i===0)await page.locator('#pgxv-activity').fill('0');
    if(id==='enzyme'&&i===1){await page.locator('#pgxv-activity').fill('25');await page.locator('#pgxv-fm').fill('20');await page.locator('#pgxv-fm').fill('80');await expect(page.locator('.pgx-experiment-record')).toHaveAttribute('data-complete','true');await expect(page.locator('.pgx-experiment-record p')).toHaveCount(2)}
    if(id==='geneva'&&i===1)await page.locator('#pgxv-time').selectOption('2');
    if(id==='geneva'&&i===3){await page.locator('#pgxv-protocol').selectOption('gloor-2025');await page.locator('#pgxv-time').selectOption('2');await page.locator('#pgxv-refmatch').check();await expect(page.locator('.pgx-reference-track')).toBeVisible()}
    if(id==='inverse'&&i===1){await page.locator('#pgxv-lo').fill('0');await page.locator('#pgxv-lo').fill('100')}
    await page.locator('input[name="pgx-answer"][value="'+answers[i]+'"]').check();await page.locator('#pgx-check').click();
    await expect(page.locator('#pgx-next')).toBeEnabled();
    await expect(page.locator('.pgx-sidebar progress')).toHaveAttribute('value',String(i+1));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
    await page.locator('#pgx-next').click();
   }
   await expect(page.locator('#pgx-guided-practice .pgx-game-banner')).toBeVisible();
   await page.locator('#pgx-guided-practice a[href="#pgx-guided-practice"]').click();
   await expect(page.locator('.pgx-journey-card')).toHaveCount(6);
  }
  await page.reload();await expect(page.locator('#pgx-guided-practice progress')).toHaveAttribute('value','20');
 }
 await direct(page,base+'exercices/?lang=en#journey-enzyme');await page.locator('#pgx-reset').click();await page.locator('#pgxv-activity').fill('50');
 await setLang(page,'fr');await expect(page.locator('#pgxv-activity')).toHaveValue('50');
 await page.locator('input[name="pgx-answer"][value="1"]').check();await page.locator('#pgx-check').click();await expect(page.locator('#pgx-next')).toBeDisabled();await page.locator('#pgxv-activity').fill('0');await page.locator('#pgx-check').click();await page.reload();
 await expect(page.locator('[data-step="1"]')).toHaveAttribute('aria-current','step');
 await page.goto(base+'game/?lang=en#passport-journey');await expect(page).toHaveURL(base+'exercices/?lang=en#passport-journey');await expect(page.locator('#passport-journey')).toBeVisible();await expect(page.locator('#pgx-guided-practice')).toBeHidden();
 expect(errors).toEqual([]);
});
test('PGx workshops: verified allele math, modifiers, Geneva safeguards, P-gp AUC and inverse hypotheses',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:390,height:900});await direct(page,base+'outils/?lang='+lang);
  await page.locator('[data-tool="allele"]').click();await page.locator('#pgxv-a').selectOption('*1');await page.locator('#pgxv-b').selectOption('*10');
  await expect(page.locator('#pgxv-output')).toContainText(lang==='fr'?'1,25':'1.25');
  await page.locator('#pgxv-b').selectOption('*5');await page.locator('#pgxv-cb').selectOption('2');
  await expect(page.locator('#pgxv-output')).toContainText(lang==='fr'?'non prise en charge':'Unsupported');
  await page.locator('#pgxv-cb').selectOption('1');await page.locator('#pgxv-b').selectOption('*41');await expect(page.locator('#pgxv-output')).toContainText(lang==='fr'?'1,25':'1.25');
  await page.locator('[data-tool="modifiers"]').click();await page.locator('#pgxv-enzyme').selectOption('CYP2D6');await expect(page.locator('#pgxv-output')).toContainText('paroxetine');
  await page.locator('[data-tool="ratio"]').click();await page.locator('[data-geneva="single"]').click();await page.locator('#pgxv-enzyme').selectOption('CYP2D6');await page.locator('#pgxv-time').selectOption('3');
  await page.locator('#pgxv-parent').fill('4');await page.locator('#pgxv-met').fill('2');
  await expect(page.locator('#pgxv-output')).toContainText(lang==='fr'?'0,5':'0.5');
  await page.locator('#pgxv-time').selectOption('2');await expect(page.locator('#pgxv-output .pgx-warning')).toBeVisible();await page.locator('#pgxv-protocol').selectOption('gloor-2025');await page.locator('#pgxv-refmatch').check();await expect(page.locator('.pgx-reference-track')).toBeVisible();
  await page.locator('[data-geneva="pgp"]').click();await page.locator('#pgxp-c2').fill('1');await page.locator('#pgxp-c3').fill('2');await page.locator('#pgxp-c6').fill('4');await expect(page.locator('#pgxp-output')).toContainText(lang==='fr'?'10,5':'10.5');
  expect(await page.evaluate(()=>{let a=[...document.querySelectorAll('[id]')].map(e=>e.id);return a.length-new Set(a).size})).toBe(0);
  await page.locator('[data-tool="inverse"]').click();await page.locator('#pgxv-kind').selectOption('cl');await page.locator('#pgxv-lo').fill('0');const n=await page.locator('.pgx-interval-track .compatible').count();await page.locator('#pgxv-lo').fill('100');expect(await page.locator('.pgx-interval-track .compatible').count()).toBeLessThanOrEqual(n);
  await page.locator('#pgxv-kind').selectOption('activity');await expect(page.locator('#pgxv-activityObs')).toBeVisible();await expect(page.locator('#pgxv-obs')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 }
 expect(errors).toEqual([]);
});

test('PGx connected phenotype: alternative QC, model recovery, downstream analysis, report and resume',async({page},testInfo)=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:390,height:900});await direct(page,base+'game/?lang=fr#case-phenotype');
 await page.locator('#case-reset').click();await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-method')).toHaveValue('pending');await page.locator('#case-method').selectOption('joint');await page.locator('#case-next').click();await expect(page.locator('#case-next')).toBeDisabled();
 await expect(page.locator('#case-evidence table')).toHaveCount(0);await page.locator('#case-qc').selectOption('pool');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-next').click();
 await page.locator('#case-fm').selectOption('0.4');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenPrediction').selectOption('higher');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenExposure').selectOption('ratio');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenExposure').selectOption('clearance');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenExposure').selectOption('model');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-next').click();
 await expect(page.locator('#case-evidence')).toContainText('0,425');await expect(page.locator('#case-evidence')).toContainText('0,45');await expect(page.locator('#case-evidence')).toContainText('Bilan de clairance impossible');await expect(page.locator('#case-next')).toBeDisabled();
 await page.locator('[data-case-step="1"]').click();await page.locator('#case-qc').selectOption('ratio-only');await page.locator('#case-next').click();await page.locator('#case-fm').selectOption('0.8');await expect(page.locator('#case-phenExposure')).toHaveValue('pending');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenExposure').selectOption('model');await page.locator('#case-recovery').selectOption('0.9');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('4,2');await expect(page.locator('#case-evidence')).toContainText('D/CL moyenne n’est pas la moyenne de D/CL');
 await page.locator('[data-case-step="1"]').click();await page.locator('#case-qc').selectOption('visit');await expect(page.locator('[data-case-step="3"]')).toBeDisabled();
 await page.locator('#case-next').click();await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('4 L/h');
 await page.locator('#case-next').click();await page.locator('#case-altFm').selectOption('0.4');await expect(page.locator('#case-evidence')).toContainText('Incompatible');
 await setLang(page,'en');await expect(page.locator('#case-altFm')).toHaveValue('0.4');await expect(page.locator('#case-evidence')).toContainText('288 volunteers');await expect(page.locator('#case-evidence')).toContainText('487 patients');await page.locator('#case-phenRecovery').selectOption('higher');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenReference').selectOption('normal-only');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-reference-feedback]')).toContainText('normal AUC');await page.locator('#case-phenReference').selectOption('both');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-low-fm-results]')).toHaveCount(0);await page.locator('#case-phenLowFm').selectOption('double');await expect(page.locator('[data-low-fm-feedback]')).toContainText('uninhibited pathways');
 const graphic=page.locator('[data-low-fm-figure]');await expect(graphic).toBeVisible();await expect(graphic.locator('[data-fm-row]')).toHaveCount(4);
 const parts=await graphic.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,rows:[...el.querySelectorAll('[data-fm-row]')].map(r=>[r.dataset.fmRow,...[...r.querySelectorAll('[data-path]')].map(p=>parseFloat(p.style.width))])}));
 expect(parts.scroll).toBeLessThanOrEqual(parts.width+1);
 for(const [i,expected] of [[.8,'before',20,40],[.8,'after',20,20],[.2,'before',80,10],[.2,'after',80,5]].entries()){expect(parts.rows[i][0]).toBe(expected[0]+'-'+expected[1]);expect(parts.rows[i][1]).toBeCloseTo(expected[2],8);expect(parts.rows[i][2]).toBeCloseTo(expected[3],8);}
await setLang(page,'fr');await expect(page.locator('#case-phenLowFm')).toHaveValue('double');await expect(page.locator('[data-low-fm-feedback]')).toContainText('voies non inhibées');await setLang(page,'en');await expect(page.locator('#case-phenLowFm')).toHaveValue('double');await page.locator('#case-phenLowFm').selectOption('model');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-denominator-figure]')).toHaveCount(0);await page.locator('#case-phenDenominator').selectOption('normal');await expect(page.locator('[data-denominator-feedback]')).toContainText('combines the initial activity difference');await setLang(page,'fr');await expect(page.locator('#case-phenDenominator')).toHaveValue('normal');await expect(page.locator('[data-denominator-feedback]')).toContainText('ce contraste combine');await setLang(page,'en');await page.locator('#case-phenDenominator').selectOption('self');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-unknown-fm-figure]')).toHaveCount(0);await page.locator('#case-phenUnknownFm-point').check();await expect(page.locator('[data-unknown-fm-feedback]')).toContainText('cannot select that point');await page.locator('#case-phenUnknownFm-universal').check();await expect(page.locator('#case-next')).toBeDisabled();await setLang(page,'fr');await expect(page.locator('#case-phenUnknownFm-universal')).toBeChecked();await expect(page.locator('[data-unknown-fm-feedback]')).toContainText('aucune borne supérieure finie');await setLang(page,'en');await page.locator('#case-phenUnknownFm-conditional').check();await page.locator('#case-phenEffectiveFm-self').check();await page.locator('[data-context-fm-transfer] summary').click();await page.locator('#case-phenContext-range').check();await expect(page.locator('#case-next')).toBeEnabled();
 await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('9.2 L/h');await expect(page.locator('#case-evidence')).toContainText('specified before viewing day 28');await page.locator('#case-next').click();await page.locator('#case-phenVerdict').selectOption('proven');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenVerdict').selectOption('compatible');await page.locator('#case-next').click();await expect(page.locator('#case-status')).toContainText('Report complete');await expect(page.locator('#case-evidence')).toContainText('Exposure prediction: half-activity scenario');await expect(page.locator('#case-evidence')).toContainText('not a measurement');
 await page.reload();await expect(page.locator('#case-status')).toContainText('Report complete');await expect(page.locator('#case-evidence')).toContainText('Exposure prediction: half-activity scenario');
 await page.locator('[data-case-step="2"]').click();await page.locator('#case-fm').selectOption('0.9');await expect(page.locator('#case-phenExposure')).toHaveValue('pending');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-case-step="5"]')).toBeDisabled();await page.locator('#case-phenExposure').selectOption('model');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-next').click();await page.locator('#case-next').click();await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('post hoc revision after seeing day 28');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 await page.locator('#case-reset').click();await expect(page.locator('#case-evidence')).toContainText('Teaching replay');await page.locator('#case-method').selectOption('ratio');for(let i=0;i<7;i++){if(i===1)await page.locator('#case-qc').selectOption('ratio-only');if(i===2)await page.locator('#case-phenPrediction').selectOption('lower');if(i===4){await page.locator('#case-phenRecovery').selectOption('higher');await page.locator('#case-phenReference').selectOption('both');await page.locator('#case-phenLowFm').selectOption('model');await page.locator('#case-phenDenominator').selectOption('self');await page.locator('#case-phenUnknownFm-conditional').check();await page.locator('#case-phenEffectiveFm-self').check();await page.locator('[data-context-fm-transfer] summary').click();await page.locator('#case-phenContext-range').check();}if(i===6)await page.locator('#case-phenVerdict').selectOption('compatible');await page.locator('#case-next').click();}
 await expect(page.locator('#case-status')).toContainText('Report complete');await expect(page.locator('#case-evidence')).not.toContainText('Mean exposed CL');await expect(page.locator('#case-evidence')).toContainText('Day 28 / baseline ratio');await expect(page.locator('#case-evidence')).not.toContainText('Exposure prediction: half-activity scenario');await page.locator('#case-evidence').screenshot({path:testInfo.outputPath('phenotype-ratio-report.png')});
});

test('PGx connected PREPARE: aggregate population and estimand carry forward; design gate and report',async({page},testInfo)=>{
 await direct(page,base+'game/?lang=en#case-prepare');await page.locator('#case-reset').click();await page.locator('#case-next').click();
 await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-pop')).toHaveValue('pending');await page.locator('#case-pop').selectOption('all');await page.locator('#case-next').click();await page.locator('#case-effect').selectOption('rr');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-preparePrediction').selectOption('higher');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('628 / 2923');await expect(page.locator('#case-evidence')).toContainText('Risk ratio');await expect(page.locator('#case-evidence')).toContainText('does not mean a 30% reduction in risk');await page.locator('#case-evidence').screenshot({path:testInfo.outputPath('prepare-estimands.png')});
 await page.locator('#case-next').click();await page.locator('#case-design').selectOption('independent');await expect(page.locator('#case-evidence')).toContainText('Exploratory independence calculation');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-design').selectOption('cluster');await page.locator('#case-missing').selectOption('pgx');await expect(page.locator('#case-evidence')).toContainText('995 / 3290');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareMix').selectOption('weighted');await page.locator('#case-prepareJoint').selectOption('common');await page.locator('#case-next').click();
 await page.locator('#case-prepareTransport').selectOption('same');await page.locator('#case-baseline').selectOption('0.35');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareTransport').selectOption('larger');await page.locator('#case-prepareBenefit').selectOption('b');await page.locator('#case-prepareEvidence').selectOption('joint');await page.locator('#case-prepareLocal').selectOption('forecast');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareLocal').selectOption('zero');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareLocal').selectOption('abstain');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-next').click();await page.locator('#case-prepareVerdict').selectOption('universal');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareVerdict').selectOption('context');await page.locator('#case-next').click();await expect(page.locator('#case-status')).toContainText('Report complete');await expect(page.locator('#case-evidence')).toContainText('35 %');await expect(page.locator('#case-evidence')).toContainText('995 / 3290');
 await page.locator('[data-case-step="1"]').click();await page.locator('#case-pop').selectOption('actionable');await expect(page.locator('[data-case-step="6"]')).toBeDisabled();await page.locator('#case-next').click();await page.locator('#case-effect').selectOption('rd');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('152 / 725');await expect(page.locator('#case-evidence')).toContainText('-6.77');
});

test('PGx curriculum: seven-level mechanism, matched activity counterexamples and quantitative exercise',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:390,height:900});await direct(page,base+'chapitres/omiques-fonction/?lang='+lang);
  await expect(page.locator('.pgx-course-plan:not([data-course-checkpoint])')).toBeVisible();await expect(page.locator('#omics-pgx-course .pgx-chain-node')).toHaveCount(7);
  await direct(page,base+'laboratoires/?lang='+lang+'#omics-pgx-lab');
  await expect(page.locator('#omx-chain-output .pgx-chain-node')).toHaveCount(7);
  for(const k of ['expression','abundance','catalytic','inhibition','discordance']){
   await page.locator('#omx-preset').selectOption(k);await expect(page.locator('#omx-result')).toContainText('6 L/h');await expect(page.locator('#omx-result')).toContainText(lang==='fr'?'1,67':'1.67');
  }
  await page.locator('#omx-preset').selectOption('reference');await expect(page.locator('#omx-result')).toContainText('10 L/h');
  await direct(page,base+'exercices/?lang='+lang+'#omics-pgx-practice');
  await page.locator('#omx-exercise-auc').fill('1.2');await page.locator('#omx-exercise-mechanism').selectOption('context');await page.locator('#omx-exercise-check').click();await expect(page.locator('#omx-exercise-feedback')).toHaveAttribute('data-state','retry');
  await page.locator('#omx-exercise-auc').fill(lang==='fr'?'1,67':'1.67');await page.locator('#omx-exercise-mechanism').selectOption('ambiguous');await page.locator('#omx-exercise-check').click();await expect(page.locator('#omx-exercise-feedback')).toHaveAttribute('data-state','correct');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 }
});

// Curriculum: actual in-course and illustration interaction, FR and EN.
test('PGx curriculum: induction and functional phenotype examples',async({page})=>{
 await direct(page,base+'laboratoires/?lang=fr#induction-module');await expect(page.locator('#ind-milestones')).toContainText('renouvellement');await page.locator('#ind-fold').evaluate(el=>{el.value='2';el.dispatchEvent(new Event('input',{bubbles:true}));});await expect(page.locator('#ind-milestones')).not.toBeEmpty();
 await direct(page,base+'laboratoires/?lang=fr#phenotype-module');await page.locator('#phen-example-a').click();await page.locator('#phen-probe').check();await expect(page.locator('#phen-observed')).toContainText('1,667');await page.locator('#phen-example-b').click();await expect(page.locator('#phen-observed')).toContainText('1,25');await setLang(page,'en');await expect(page.locator('#phen-observed')).toContainText('1.25');
});

test('PGx curriculum: chromosome copies, parent-metabolite and renal mechanisms',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:390,height:900});await direct(page,base+'chapitres/genetique-transmission/?lang='+lang);
  await page.locator('#inh-chrom-first').click();await expect(page.locator('#inh-chrom-result')).toContainText('AS = 1 + 0 = 1');await page.locator('#inh-chrom-second').click();await expect(page.locator('#inh-chrom-result')).toContainText('AS = 2 + 0 = 2');
  await direct(page,base+'chapitres/pharmacogenes-transporteurs/?lang='+lang);await expect(page.locator('#enzyme-exposure-figure')).toBeVisible();await page.locator('#enzyme-fraction').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});await expect(page.locator('#enzyme-pk')).toContainText(lang==='fr'?'Non définie (0/0)':'Undefined (0/0)');await expect(page.locator('#enzyme-exposure-figure')).toContainText(lang==='fr'?'Métabolite présent':'Metabolite present');
  await page.locator('#tis-course-mechanism').selectOption('uptake');await expect(page.locator('#tis-course-values')).toContainText(lang==='fr'?'0,69':'0.69');await page.locator('#tis-course-mechanism').selectOption('efflux');await expect(page.locator('#tis-course-values')).toContainText(lang==='fr'?'2,41':'2.41');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
 }
});

test('PGx laboratory-to-PK dossier: ambiguity, QC, competing models and held-out recovery',async({page},testInfo)=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'game/?lang='+lang+'#case-mechanistic');await page.locator('#case-reset').click();
  await expect(page.locator('#case-evidence')).not.toContainText('*2×2/*4');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-buildA').selectOption('3');await page.locator('#case-buildB').selectOption('1');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-buildA').selectOption('2');await expect(page.locator('#case-evidence')).toContainText('*2×2/*4');await page.locator('#case-next').click();await page.locator('#case-assignment').selectOption('assume');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-assignment').selectOption('resolved');await page.locator('[data-case-step="0"]').click();await expect(page.locator('#case-evidence')).toContainText('*2×2/*4');await expect(page.locator('#case-evidence')).toContainText('*2/*4×2');await page.locator('#case-next').click();await expect(page.locator('#case-assignment')).toHaveValue('resolved');await page.locator('#case-qc').selectOption('pool');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-qc').selectOption('exclude');await page.locator('#case-next').click();
  await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prediction').selectOption('lower');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Votre prédiction diffère':'Your prediction differs');await page.locator('#case-prediction').selectOption('higher');await expect(page.locator('#case-evidence .pgx-chain-node')).toHaveCount(7);await page.locator('#case-half').selectOption('72');await page.locator('#case-half').selectOption('36');await page.locator('#case-next').click();await expect(page.locator('#case-evidence svg')).toHaveCount(2);await expect(page.locator('#case-evidence')).toContainText('AUC₀–₂₄');await page.locator('#case-next').click();await page.locator('#case-alternative').selectOption('turnover');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Même modèle sélectionné':'Same model selected');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-alternative').selectOption('none');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-recoveryPrediction').selectOption('lower');await page.locator('#case-recoveryQuant').selectOption('integral');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('H168');await page.locator('#case-next').click();await page.locator('#case-verdict').selectOption('uncertain');await page.locator('#case-evidence [data-case-key="evidence"]').selectOption('clinical');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-evidence [data-case-key="evidence"]').selectOption('separate');await page.locator('#case-next').click();await expect(page.locator('.pgx-sidebar progress')).toHaveAttribute('value','7');await page.reload();await expect(page.locator('.pgx-sidebar progress')).toHaveAttribute('value','7');await expect(page.locator('#case-evidence')).toContainText('PMx Explain');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Traçabilité des diagnostics':'Diagnostic traceability');await expect(page.locator('#case-evidence')).toContainText('H72');await page.locator('#case-evidence').screenshot({path:testInfo.outputPath('mechanistic-report-'+lang+'.png')});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
 }
});

test('PGx laboratory-to-PK dossier: retained uncertainty, responsive stages and locale persistence',async({page})=>{
 await page.setViewportSize({width:320,height:900});await direct(page,base+'game/?lang=fr#case-mechanistic');await page.locator('#case-reset').click();
 for(let stage=0;stage<7;stage++){
  await expect(page.locator('[data-case-step="'+stage+'"]')).toHaveAttribute('aria-current','step');
  const stageMap=page.locator('.pgx-sidebar nav');
  const stageNameAudit=await new AxeBuilder({page}).include('.pgx-sidebar nav').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();
  expect(stageNameAudit.violations).toEqual([]);
  expect(await stageMap.locator('[data-case-step]').evaluateAll(nodes=>nodes.every(node=>{
    const visible=[...node.querySelectorAll('span')].filter(s=>getComputedStyle(s).display!=='none').map(s=>s.textContent.trim()).join(' ');
    return node.getAttribute('aria-label')?.startsWith(visible);
  }))).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  if(stage===0){await page.locator('#case-buildA').selectOption('1');await page.locator('#case-buildB').selectOption('2');}
  if(stage===2){await page.locator('#case-prediction').selectOption('higher');await expect(page.locator('#case-evidence .pgx-chain-node')).toHaveCount(7);const before=await page.locator('#case-clearance-flux [data-case-flux]').first().getAttribute('data-cl');await page.locator('#case-mode').selectOption('instant');await expect(page.locator('#case-clearance-flux [data-case-flux]').first()).not.toHaveAttribute('data-cl',before);await expect(page.locator('#case-evidence')).toContainText('AUC₀–₂₄');await page.locator('#case-mode').selectOption('turnover');}
  if(stage===4){await page.locator('#case-recoveryPrediction').selectOption('lower');await page.locator('#case-recoveryQuant').selectOption('integral');}
  if(stage===6){await page.locator('#case-verdict').selectOption('uncertain');}
  if(stage===5){await setLang(page,'en');await expect(page.locator('[data-case-step="5"]')).toHaveAttribute('aria-current','step');await expect(page.locator('#case-evidence')).toContainText('Held-out H168');await setTheme(page,'dark');await expect(page.locator('[data-case-step="5"]')).toHaveAttribute('aria-current','step');}
  await page.locator('#case-next').click();
 }
 await expect(page.locator('#case-evidence')).toContainText('*2×2/*4');await expect(page.locator('#case-evidence')).toContainText('*2/*4×2');await expect(page.locator('.pgx-sidebar progress')).toHaveAttribute('value','7');
 await page.locator('[data-case-step="2"]').click();await page.locator('#case-fm').selectOption('0.65');await expect(page.locator('[data-case-step="5"]')).toBeDisabled();for(let i=2;i<4;i++)await page.locator('#case-next').click();await expect(page.locator('#case-recoveryQuant')).toHaveValue('pending');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-recoveryQuant').selectOption('integral');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('Post hoc analysis');
});

test('PGx tools: exclusive views and six-enzyme report',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'outils/?lang='+lang+'#tool-ratio');
  await expect(page.locator('#tools')).toBeHidden();await expect(page.locator('[data-report-result]')).toHaveCount(6);
  await page.locator('#geneva-example').click();await expect(page.locator('[data-report-result="CYP2D6"]')).toContainText(lang==='fr'?'Sous l’intervalle':'Below interval');
  await page.locator('[data-report-enzyme="CYP2D6"] [data-report-field="parent"]').fill('');await expect(page.locator('[data-report-result="CYP2D6"]')).toContainText(lang==='fr'?'Donnée manquante':'Missing data');
  await page.locator('#geneva-example').click();await page.locator('[data-report-enzyme="CYP2D6"] [data-report-field="reference"]').uncheck();await expect(page.locator('[data-report-result="CYP2D6"]')).toContainText(lang==='fr'?'Comparaison non établie':'Comparison not established');
  await page.locator('#geneva-report-mode').selectOption('ratio');await expect(page.locator('[data-report-enzyme="CYP2D6"] [data-report-field="parent"]')).toHaveCount(0);await page.locator('#geneva-example').click();await expect(page.locator('[data-report-result="CYP2D6"]')).toContainText(lang==='fr'?'Sous l’intervalle':'Below interval');await page.locator('[data-report-enzyme="CYP2D6"] [data-report-field="ratio"]').fill('BLQ');await expect(page.locator('[data-report-result="CYP2D6"]')).toContainText(lang==='fr'?'Valeur non quantifiable':'Non-quantifiable');await page.locator('#geneva-example').click();await page.locator('#geneva-report-protocol').selectOption('2016-single');await expect(page.locator('[data-report-result="CYP2D6"]')).toContainText(lang==='fr'?'Horaire incompatible':'Incompatible sampling time');
  await setLang(page,lang==='fr'?'en':'fr');await expect(page.locator('#pgx-native-tools')).toHaveCount(1);await expect(page.locator('[data-report-result]')).toHaveCount(6);await setLang(page,lang);await page.locator('[data-geneva="single"]').click();await expect(page.locator('#pgxv-parent')).toBeVisible();await expect(page.locator('#pgxp-c2')).toHaveCount(0);await expect(page.locator('[data-report-result]')).toHaveCount(0);
  await page.locator('[data-geneva="pgp"]').click();await expect(page.locator('#pgxp-c2')).toBeVisible();await expect(page.locator('#pgxv-parent')).toHaveCount(0);
  await page.locator('[data-tool="legacy"]').click();await expect(page.locator('#modifier')).toBeVisible();await page.reload();await expect(page.locator('#pgx-native-tools')).toHaveCount(1);await expect(page.locator('#modifier')).toBeVisible();await expect(page.locator('#pgxp-c2')).toHaveCount(0);
  await page.locator('[data-tool="resources"]').click();await expect(page.locator('#modifier')).toBeHidden();await expect(page.locator('#tools')).toBeVisible();await page.locator('[data-tool="allele"]').click();await expect(page.locator('#tools')).toBeHidden();await expect(page.locator('#pgxv-a')).toBeVisible();await page.locator('[data-tool="modifiers"]').click();await page.locator('#pgxv-enzyme').selectOption('CYP2D6');await page.locator('#pgxv-filter').fill('paroxétine');await expect(page.locator('#pgxv-output tbody tr')).toHaveCount(1);await page.locator('#pgxv-mechanism').selectOption('induction');await expect(page.locator('#pgxv-output tbody tr')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
 }
});

test('PGx published phenotype interpretation: matrix, plasma AUC and Pgp boundaries',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'outils/?lang='+lang+'#tool-ratio');await page.locator('#geneva-example').click();await expect(page.locator('[data-report-result="CYP2D6"]')).toContainText('PM / IM');await page.locator('#geneva-report-matrix').selectOption('vams');await expect(page.locator('[data-report-result="CYP2D6"]')).not.toContainText('PM / IM');
  await page.locator('[data-geneva="auc"]').click();await page.locator('#published-enzyme').selectOption('CYP2D6');await page.locator('#published-confirm').check();await page.locator('#published-value').fill('2');await expect(page.locator('#pgxv-output')).toContainText(lang==='fr'?'IM potentiel':'Potential IM');await page.locator('#published-value').fill('3.4');await expect(page.locator('#pgxv-output')).toContainText('IM/EM');await page.locator('#published-value').fill('40');await expect(page.locator('#pgxv-output')).toContainText(lang==='fr'?'Activité haute':'High activity');await page.locator('#published-value').fill('0.01');await expect(page.locator('#pgxv-output')).toContainText(lang==='fr'?'Activité basse':'Low activity');
  await page.locator('[data-geneva="pgp-auc"]').click();await page.locator('#published-confirm').check();await page.locator('#published-value').fill('240');await expect(page.locator('#pgxv-output')).toContainText(lang==='fr'?'réduite':'Reduced');await expect(page.locator('#pgxp-c2')).toHaveCount(0);
  await page.locator('[data-geneva="inflammation"]').click();await page.locator('#lenoir-enzyme').selectOption('CYP2D6');await expect(page.locator('#pgxv-output > .pgx-metrics')).toBeVisible();await expect(page.locator('#pgxv-output details .pgx-metrics')).toHaveCount(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
 }
});

test('PGx Geneva S2: overlapping profiles, missing classes and source guards',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'outils/?lang='+lang+'#tool-ratio');await page.locator('#geneva-report-mode').selectOption('ratio');await page.locator('#geneva-report-protocol').selectOption('lenoir-2021');await page.locator('#geneva-example').click();
  const c=page.locator('[data-report-result="CYP2D6"]');await expect(c.locator('[data-s2-status="one-band"]')).toBeVisible();
  await page.locator('[data-report-enzyme="CYP2D6"] [data-report-field="ratio"]').fill('0,65');await expect(c).toContainText('IM / NM');await page.locator('[data-report-enzyme="CYP2D6"] [data-report-field="ratio"]').fill('10');await expect(c.locator('[data-s2-status="no-band"]')).toBeVisible();
  await page.locator('#geneva-report-matrix').selectOption('vams');await expect(c.locator('[data-s2-status]')).toHaveCount(0);await expect(page.locator('#geneva-comparable')).toBeDisabled();await expect(page.locator('[data-report-enzyme="CYP2D6"] [data-report-field="match"]')).not.toBeChecked();await page.locator('#geneva-example').click();await page.locator('#geneva-report-protocol').selectOption('gloor-2025');await expect(c.locator('[data-s2-status]')).toHaveCount(0);
  await page.locator('[data-geneva="inflammation"]').click();await page.locator('#lenoir-enzyme').selectOption('CYP2D6');await page.locator('#pgxv-output details summary').click();await expect(page.locator('#pgxv-output details')).toContainText('15/28');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
 }
});

test('PGx Geneva: single-ratio confirmation cannot transfer between contexts',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'outils/?lang='+lang+'#geneva-single');
  await page.locator('#pgxv-protocol').selectOption('gloor-2025');await page.locator('#pgxv-time').selectOption('2');await page.locator('#pgxv-refmatch').check();await expect(page.locator('.pgx-reference-track')).toBeVisible();
  await page.locator('#pgxv-enzyme').selectOption('CYP2C19');await expect(page.locator('#pgxv-refmatch')).not.toBeChecked();await expect(page.locator('.pgx-reference-track')).toHaveCount(0);
  await page.locator('#pgxv-refmatch').check();await page.locator('#pgxv-match').uncheck();await expect(page.locator('#pgxv-refmatch')).not.toBeChecked();await expect(page.locator('#pgxv-refmatch')).toBeDisabled();
  await page.locator('#pgxv-match').check();await expect(page.locator('#pgxv-refmatch')).not.toBeChecked();
  await page.locator('#pgxv-protocol').selectOption('2016-single');await expect(page.locator('#pgxv-refmatch')).toBeDisabled();
  await page.locator('[data-geneva="report"]').click();await page.locator('#geneva-example').click();await page.locator('#geneva-report-protocol').selectOption('lenoir-2021');await expect(page.locator('[data-report-enzyme="CYP2D6"] [data-report-field="match"]')).not.toBeChecked();
  await page.locator('#geneva-example').click();await setLang(page,lang==='fr'?'en':'fr');await expect(page.locator('#geneva-report-protocol')).toHaveValue('lenoir-2021');await expect(page.locator('#pgx-native-tools')).toHaveCount(1);await expect(page.locator('#tools')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
 }
});

test('PGx molecular dynamics: temporal lag, mechanistic consequences and responsive state',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'chapitres/omiques-fonction/?lang='+lang);
  await page.locator('#dyn-signal').selectOption('inhibition');await page.locator('[data-dyn-hour="24"]').click();
  await expect(page.locator('[data-dyn-level="3"]')).toHaveAttribute('data-value','0.50000000');await expect(page.locator('[data-dyn-level="5"]')).toHaveAttribute('data-value','1.00000000');
  await page.locator('[data-dyn-hour="72"]').click();await expect(page.locator('[data-dyn-level="3"]')).toHaveAttribute('data-value','1.00000000');
  expect(Number(await page.locator('[data-dyn-level="5"]').getAttribute('data-value'))).toBeGreaterThan(1);
  await page.locator('#dyn-signal').selectOption('mixed');await page.locator('#dyn-half').selectOption('48');await setLang(page,lang==='fr'?'en':'fr');await expect(page.locator('#dyn-hour')).toHaveValue('72');await expect(page.locator('#dyn-half')).toHaveValue('48');await setTheme(page,'dark');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);await expect(page.locator('#dyn-output .pgx-dynamics-plot')).toHaveCount(2);
  await page.locator('#dyn-hour').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('#dyn-hour')).toHaveValue('73');await page.locator('#dyn-reset').click();await expect(page.locator('#dyn-hour')).toHaveValue('48');await expect(page.locator('#dyn-reset')).toBeFocused();
 }
});

test('PGx parent-metabolite kinetics: mass balance, active moiety and locale state',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'chapitres/pharmacogenes-transporteurs/?lang='+lang);
  await page.locator('#enzyme-activity').fill('50');await page.locator('#enzyme-fraction').fill('80');await page.locator('#kin-hour').fill('8');await page.locator('#kin-active').selectOption('parent');
  const val=async key=>Number(await page.locator('[data-kin-effect="'+key+'"]').getAttribute('data-value'));
  expect(await val('scenario')).toBeGreaterThan(await val('reference'));await page.locator('#kin-active').selectOption('metabolite');expect(await val('scenario')).toBeLessThan(await val('reference'));
  const mass=await page.locator('[data-kin-mass]').evaluateAll(xs=>xs.reduce((n,x)=>n+Number(x.dataset.value),0));expect(mass).toBeCloseTo(1,8);
  await page.locator('#kin-hour').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('#kin-hour')).toHaveValue('9');await setLang(page,lang==='fr'?'en':'fr');await expect(page.locator('#kin-hour')).toHaveValue('9');await expect(page.locator('#kin-active')).toHaveValue('metabolite');await setTheme(page,'dark');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);await expect(page.locator('#kin-plot svg')).toHaveCount(1);
 }
});

test('PGx functional evidence: equal initial rates, extra assay and persistence',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'chapitres/omiques-fonction/?lang='+lang);
  const rate=async key=>Number(await page.locator('[data-func-hypothesis="'+key+'"]').getAttribute('data-rate'));
  await page.locator('#func-reset').click();expect(await rate('abundance')).toBe(.25);expect(await rate('competitive')).toBe(.25);
  await page.locator('#func-substrate').fill('8');expect(await rate('competitive')).toBeGreaterThan(await rate('abundance'));expect(await rate('abundance')).toBe(await rate('catalysis'));
  await page.locator('#func-protein').selectOption('yes');await expect(page.locator('#func-output table thead th')).toHaveCount(3);
  await page.locator('#func-substrate').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('#func-substrate')).toHaveValue('8.25');
  await setLang(page,lang==='fr'?'en':'fr');await expect(page.locator('#func-substrate')).toHaveValue('8.25');await expect(page.locator('#func-protein')).toHaveValue('yes');
  await setTheme(page,'dark');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.locator('#func-reset').click();await expect(page.locator('#func-reset')).toBeFocused();
 }
});

test('PGx CN report: balanced hybrids, no-call, outside catalogue and locale persistence',async({page})=>{
 for(const lang of ['fr','en']){
  await page.setViewportSize({width:320,height:900});await direct(page,base+'chapitres/methodes-controle-qualite/?lang='+lang);
  await page.locator('#cn-scenario').selectOption('0');await page.locator('#cn-reset').click();
  for(let i=1;i<4;i++)await page.locator('#cn-target-'+i).selectOption('observed');
  await expect(page.locator('[data-cn-count]')).toHaveAttribute('data-cn-count','3');await expect(page.locator('[data-cn-id="13"]')).toBeVisible();
  for(const [state,count] of [['positive','1'],['negative','2'],['no-call','3']]){await page.locator('#cn-xl10').selectOption(state);await expect(page.locator('[data-cn-count]')).toHaveAttribute('data-cn-count',count);await expect(page.locator('[data-cn-before]')).toHaveAttribute('data-cn-before','3');}
  await page.locator('#cn-target-3').selectOption('no-call');await expect(page.locator('[data-cn-count]')).toHaveAttribute('data-cn-count','5');
  await setLang(page,lang==='fr'?'en':'fr');await expect(page.locator('#cn-target-3')).toHaveValue('no-call');await expect(page.locator('#cn-xl10')).toHaveValue('no-call');
  await page.locator('#cn-scenario').selectOption('6');await expect(page.locator('#cn-xl10')).toHaveValue('untested');await expect(page.locator('[data-cn-status]')).toHaveAttribute('data-cn-status','outside-table');
  await page.locator('#cn-target-0').selectOption('no-call');await expect(page.locator('[data-cn-status]')).toHaveAttribute('data-cn-status','no-evidence');
  await page.locator('#cn-reset').click();await expect(page.locator('#cn-reset')).toBeFocused();
  await setTheme(page,'dark');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
 }
});

// Actual assembled-candidate visual and accessibility evidence; no simulated shell.
test('PGx molecular dynamics visual acceptance evidence',async({page},testInfo)=>{
 test.setTimeout(120000);
 for(const [lang,width,theme] of [['fr',320,'light'],['en',390,'dark'],['fr',1440,'dark'],['en',1440,'light']]){
  await page.setViewportSize({width,height:900});await direct(page,base+'chapitres/omiques-fonction/?lang='+lang);await setTheme(page,theme);
  await page.locator('#dyn-signal').selectOption('mixed');await page.locator('[data-dyn-hour="72"]').click();
  await expect(page.locator('#dyn-hour')).toHaveValue('72');await expect(page.locator('#dyn-output .pgx-dynamics-plot')).toHaveCount(2);
  await expect(page.locator('html')).toHaveAttribute('lang',lang);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  await page.evaluate(()=>document.fonts.ready);await page.locator('#dyn-output').scrollIntoViewIfNeeded();
  await page.screenshot({path:testInfo.outputPath(lang+'-'+width+'-'+theme+'-viewport.png'),animations:'disabled'});
  await page.locator('#dyn-output').screenshot({path:testInfo.outputPath(lang+'-'+width+'-'+theme+'-results.png'),animations:'disabled'});
  const axe=await new AxeBuilder({page}).include('#mirror-content').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(axe.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))).toEqual([]);
 }
});

// Candidate gate: exercise a deliberately inadmissible strategy before recovery is revealed.
for(const lang of ['fr','en'])for(const width of [320,390,1440])for(const theme of ['light','dark'])test('PGx CYP2D6 exploration and correction '+lang+' '+width+' '+theme,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});await direct(page,base+'game/?lang='+lang+'#case-mechanistic');await setTheme(page,theme);await page.locator('#case-reset').click();
 await expect(page.locator('.pgx-campaign-mechanistic')).toHaveCount(1);await expect(page.locator('[data-case-step="0"]')).toHaveAttribute('aria-label',/^1\. /);if(width<=390){const nav=await page.locator('.pgx-sidebar').boundingBox();expect(nav.height).toBeLessThan(300);const sizes=await page.locator('[data-case-step]').evaluateAll(nodes=>nodes.map(n=>[n.getBoundingClientRect().width,n.getBoundingClientRect().height]));expect(sizes.every(([w,h])=>w>=44&&h>=44)).toBe(true);}
 await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:testInfo.outputPath('opening-viewport.png'),animations:'disabled'});await expect(page.locator('#case-evidence')).not.toContainText('*2×2/*4');await page.locator('#case-buildA').focus();await page.keyboard.press('End');await expect(page.locator('#case-buildA')).toHaveValue('3');await page.locator('#case-buildB').selectOption('1');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-buildA').selectOption('2');
 await page.locator('#case-heading').scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath('reconstruction.png'),animations:'disabled'});await page.locator('#case-next').click();
 await page.locator('#case-assignment').selectOption('assumeOther');await page.locator('#case-qc').selectOption('pool');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-next').click();await page.locator('#case-prediction').selectOption('higher');await page.locator('#case-next').click();
 await expect(page.locator('#case-exploration')).toContainText(lang==='fr'?'AS 2 : 0,00034 mg/L':'AS 2 : 0.00034 mg/L');await expect(page.locator('#case-exploration')).toContainText('n=3');await expect(page.locator('#case-exploration')).toContainText('n=2');await expect(page.locator('#case-evidence svg circle[stroke-dasharray="2 2"]')).toHaveCount(1);await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-case-step="5"]')).toBeDisabled();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 await page.locator('#case-exploration').scrollIntoViewIfNeeded();await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.screenshot({path:testInfo.outputPath('invalid-strategy.png'),animations:'disabled'});
 await page.locator('[data-case-step="1"]').click();await page.locator('#case-assignment').selectOption('unresolved');await page.locator('#case-qc').selectOption('exclude');await page.locator('#case-next').click();await page.locator('#case-next').click();await expect(page.locator('#case-exploration')).toHaveCount(0);await expect(page.locator('#case-evidence svg circle[stroke-dasharray="2 2"]')).toHaveCount(0);await expect(page.locator('#case-next')).toBeEnabled();
 await page.locator('#case-next').click();await page.locator('#case-recoveryPrediction').selectOption('lower');
 const recoveryFigure=page.locator('[data-recovery-figure]');await expect(recoveryFigure).toHaveCount(0);await page.locator('#case-recoveryQuant').selectOption('baseline');await expect(page.locator('#case-next')).toBeDisabled();await expect(recoveryFigure.locator('[data-recovery-row]')).toHaveCount(3);
 const plotted=await recoveryFigure.locator('[data-recovery-row]').evaluateAll(rows=>rows.map(r=>({value:Number(r.dataset.predicted),width:parseFloat(r.querySelector('[data-recovery-bar]').style.width),inside:r.getBoundingClientRect().right<=r.closest('figure').getBoundingClientRect().right+1})));
 expect(plotted[0].value).toBeLessThan(plotted[2].value);expect(plotted[2].value).toBeLessThan(plotted[1].value);
 for(const row of plotted){expect(Math.abs(row.width-100*row.value/plotted[1].value)).toBeLessThan(.0001);expect(row.inside).toBe(true);}
 await recoveryFigure.screenshot({path:testInfo.outputPath('recovery-wrong.png'),animations:'disabled'});await page.locator('#case-recoveryQuant').selectOption('frozen');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-recoveryQuant').selectOption('integral');await expect(page.locator('#case-next')).toBeEnabled();await recoveryFigure.screenshot({path:testInfo.outputPath('recovery-correct.png'),animations:'disabled'});
 await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Hypothèses fixées avant révélation':'Assumptions fixed before reveal');await page.locator('#case-heading').scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath('holdout.png'),animations:'disabled'});await page.locator('#case-next').click();await page.locator('#case-verdict').selectOption('primary');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-verdict').selectOption('alternative');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-verdict').selectOption('uncertain');await page.locator('#case-next').click();await expect(page.locator('.pgx-sidebar progress')).toHaveAttribute('value','7');await expect(page.locator('#case-evidence table')).toHaveCount(0);await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'0,00023':'0.00023');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'0,0647':'0.0647');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 await expect(page.locator('.pgx-mechanism-report-detail[open]')).toHaveCount(0);await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.locator('#case-evidence').screenshot({path:testInfo.outputPath('compact-report.png'),animations:'disabled'});for(const detail of await page.locator('.pgx-mechanism-report-detail > summary').all()){await detail.focus();await page.keyboard.press('Enter');}await expect(page.locator('.pgx-mechanism-report-detail[open]')).toHaveCount(2);
 const badReadouts=await page.locator('.pgx-mechanism-record dd').evaluateAll(nodes=>nodes.filter(n=>{const r=n.getBoundingClientRect(),card=n.closest('.pgx-mechanism-record').getBoundingClientRect(),cs=getComputedStyle(n);return r.right>card.right+1||r.left<card.left-1||n.scrollWidth>n.clientWidth+1||r.height>parseFloat(cs.lineHeight)*1.5}).map(n=>n.textContent));
 expect(badReadouts).toEqual([]);const overlaps=await page.locator('.pgx-mechanism-record dl>div').evaluateAll(nodes=>nodes.filter(n=>{const a=n.querySelector('dt').getBoundingClientRect(),b=n.querySelector('dd').getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1}).map(n=>n.textContent));expect(overlaps).toEqual([]);await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.locator('#case-evidence').screenshot({path:testInfo.outputPath('expanded-report.png'),animations:'disabled'});
});

test('PGx CYP2D6: reset and reload preserve exposure to held-out evidence',async({page})=>{
 await page.setViewportSize({width:390,height:900});await direct(page,base+'game/?lang=fr#case-mechanistic');await page.locator('#case-reset').click();
 async function goToHoldout(){await page.locator('#case-buildA').selectOption('2');await page.locator('#case-buildB').selectOption('1');await page.locator('#case-next').click();await page.locator('#case-next').click();await page.locator('#case-prediction').selectOption('higher');await page.locator('#case-next').click();await page.locator('#case-next').click();await page.locator('#case-recoveryPrediction').selectOption('lower');await page.locator('#case-recoveryQuant').selectOption('integral');await page.locator('#case-next').click();}
 await goToHoldout();await expect(page.locator('#case-evidence')).toContainText('Hypothèses fixées avant révélation');await page.locator('#case-reset').click();await expect(page.locator('#case-evidence')).toContainText('Rejeu pédagogique');await page.reload();await ready(page);await expect(page.locator('#case-evidence')).toContainText('Rejeu pédagogique');await setLang(page,'en');await expect(page.locator('#case-evidence')).toContainText('Teaching replay');await goToHoldout();await expect(page.locator('#case-evidence')).toContainText('Post hoc analysis');await expect(page.locator('#case-evidence')).not.toContainText('Assumptions fixed before reveal');
});

for(const lang of ['fr','en'])for(const width of [320,390,1440])for(const theme of ['light','dark'])test('PGx phenotype investigation '+lang+' '+width+' '+theme,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});await direct(page,base+'game/?lang='+lang+'#case-phenotype');await setTheme(page,theme);await page.locator('#case-reset').click();
 await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:testInfo.outputPath('phenotype-opening.png'),animations:'disabled'});await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-method')).toHaveValue('pending');await page.locator('#case-method').selectOption('joint');await page.locator('#case-next').click();await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-evidence table')).toHaveCount(0);await page.locator('#case-qc').selectOption('pool');await page.locator('#case-next').click();await page.locator('#case-fm').selectOption('0.4');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenPrediction').selectOption('higher');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenExposure').selectOption('ratio');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Les autres voies restent actives':'Other pathways remain active');await page.locator('#case-phenExposure').selectOption('clearance');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Une baisse de clairance augmente l’AUC':'Lower clearance increases AUC');await page.locator('#case-evidence').screenshot({path:testInfo.outputPath('phenotype-exposure-wrong.png'),animations:'disabled'});await page.locator('#case-phenExposure').selectOption('model');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-next').click();
 await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'0,425':'0.425');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'0,45':'0.45');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-case-step="5"]')).toBeDisabled();await page.locator('#case-heading').scrollIntoViewIfNeeded();await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.screenshot({path:testInfo.outputPath('phenotype-wrong-strategy.png'),animations:'disabled'});
 await page.locator('[data-case-step="1"]').click();await page.locator('#case-qc').selectOption('ratio-only');await page.locator('#case-next').click();await page.locator('#case-fm').selectOption('0.8');await expect(page.locator('#case-phenExposure')).toHaveValue('pending');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenExposure').selectOption('model');await page.locator('#case-recovery').selectOption('0.9');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'4,2 L/h':'4.2 L/h');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('Spearman');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenRecovery').selectOption('higher');await expect(page.locator('#case-next')).toBeDisabled();const genetic=page.locator('[data-genetic-baseline]');await expect(genetic).toHaveCount(0);await page.locator('#case-phenReference').selectOption('swap');await expect(page.locator('#case-next')).toBeDisabled();await expect(genetic).toBeVisible();await expect(genetic).toContainText(lang==='fr'?'Même inhibition, activité initiale différente':'Same inhibition, different initial activity');await expect(genetic).toContainText(lang==='fr'?'×1,67':'×1.67');await expect(genetic).toContainText(lang==='fr'?'×1,5':'×1.5');const bars=await genetic.locator('div[aria-hidden="true"] > div').evaluateAll(nodes=>nodes.map(el=>parseFloat(el.style.width)));expect(bars).toHaveLength(4);for(let i=0;i<4;i++)expect(bars[i]).toBeCloseTo([100,60,60,40][i],8);expect(await genetic.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);await expect(page.locator('[data-reference-feedback]')).toContainText(lang==='fr'?'Les rapports sont inversés':'The ratios are reversed');await expect(page.locator('#case-phenReference')).toBeFocused();await expect.poll(()=>page.locator('#case-phenReference').evaluate(el=>{const r=el.getBoundingClientRect(),headers=[...document.querySelectorAll('.mirror-header, .explain-shell header, body > header')].filter(e=>['sticky','fixed'].includes(getComputedStyle(e).position));return r.top>=Math.max(0,...headers.map(e=>e.getBoundingClientRect().bottom))-1&&r.bottom<=innerHeight+1;})).toBe(true);await page.screenshot({path:testInfo.outputPath('phenotype-reference-viewport.png'),animations:'disabled'});const geneticTail=genetic.locator('p, figcaption').last();await expect(geneticTail).toBeVisible();await geneticTail.scrollIntoViewIfNeeded();await expect.poll(()=>geneticTail.evaluate(el=>{const r=el.getBoundingClientRect();if(r.bottom>innerHeight+1||r.top<0)return false;for(let p=el.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(['hidden','clip','auto','scroll'].includes(s.overflowY)){const b=p.getBoundingClientRect();if(r.bottom>b.bottom+1||r.top<b.top-1)return false;}}return true;})).toBe(true);await page.screenshot({path:testInfo.outputPath('phenotype-genetic-tail-viewport.png'),animations:'disabled'});await genetic.screenshot({path:testInfo.outputPath('phenotype-genetic-baseline.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});await page.locator('[data-reference-transfer]').screenshot({path:testInfo.outputPath('phenotype-reference-wrong.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});await page.reload();await expect(page.locator('#case-phenReference')).toHaveValue('swap');await expect(genetic).toBeVisible();await page.locator('#case-phenReference').selectOption('both');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-low-fm-results]')).toHaveCount(0);await page.locator('#case-phenLowFm').selectOption('same');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-low-fm-feedback]')).toContainText(lang==='fr'?'recalculer la clairance totale':'recalculate total clearance');await expect(page.locator('[data-low-fm-results]')).toContainText(lang==='fr'?'1,06':'1.06');await page.reload();await expect(page.locator('#case-phenLowFm')).toHaveValue('same');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenLowFm').selectOption('model');await expect(page.locator('[data-low-fm-feedback]')).toContainText(lang==='fr'?'5,9 % contre 50 %':'5.9% versus 50%');await expect(page.locator('[data-low-fm-figure]')).toBeVisible();expect(await page.locator('[data-low-fm-figure]').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);await page.locator('[data-low-fm-figure]').screenshot({path:testInfo.outputPath('phenotype-low-fm-figure.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});await page.locator('[data-low-fm-transfer]').screenshot({path:testInfo.outputPath('phenotype-low-fm-transfer.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-denominator-figure]')).toHaveCount(0);await page.locator('#case-phenDenominator').selectOption('normal');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-denominator-feedback]')).toContainText(lang==='fr'?'ce contraste combine':'this contrast combines');await page.reload();await expect(page.locator('#case-phenDenominator')).toHaveValue('normal');await page.locator('#case-phenDenominator').selectOption('other');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-denominator-feedback]')).toContainText(lang==='fr'?'activité de départ diffère':'starting activity differs');await page.locator('#case-phenDenominator').selectOption('self');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-unknown-fm-figure]')).toHaveCount(0);const choiceGroup=page.locator('#case-phenUnknownFm');await expect(choiceGroup.getByRole('radio')).toHaveCount(3);await expect(choiceGroup).toContainText(lang==='fr'?'sans information supplémentaire':'without more information');expect(await choiceGroup.evaluate(el=>[...el.querySelectorAll('label span')].every(span=>span.scrollWidth<=span.clientWidth+1&&getComputedStyle(span).whiteSpace==='normal'))).toBe(true);await choiceGroup.locator('legend').scrollIntoViewIfNeeded();await choiceGroup.screenshot({path:testInfo.outputPath('phenotype-unknown-fm-choices.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});await page.locator('#case-phenUnknownFm-point').focus();await page.keyboard.press('Space');await expect(page.locator('#case-phenUnknownFm-point')).toBeChecked();await expect(page.locator('#case-phenUnknownFm-point')).toBeFocused();await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('[data-unknown-fm-feedback]')).toContainText(lang==='fr'?'ne permettent pas de choisir ce point':'cannot select that point');await page.locator('#case-phenUnknownFm-universal').check();await expect(page.locator('[data-unknown-fm-feedback]')).toContainText(lang==='fr'?'aucune borne supérieure finie':'no finite upper bound');await page.reload();await expect(page.locator('#case-phenUnknownFm-universal')).toBeChecked();await expect(page.locator('#case-next')).toBeDisabled();const uncertainty=page.locator('[data-unknown-fm-figure]');await expect(uncertainty).toBeVisible();const uncertaintyBars=await uncertainty.locator('[data-unknown-fm-bar]').evaluateAll(nodes=>nodes.map(el=>parseFloat(el.style.width)));expect(uncertaintyBars).toHaveLength(6);for(let i=0;i<6;i++)expect(Math.abs(uncertaintyBars[i]-[25,25,30,100/3,50,100][i])).toBeLessThanOrEqual(0.000051);await page.locator('#case-phenUnknownFm-conditional').focus();await page.keyboard.press('Space');await expect(page.locator('#case-phenUnknownFm-conditional')).toBeChecked();await expect(page.locator('#case-phenUnknownFm-conditional')).toBeFocused();await expect(page.locator('[data-unknown-fm-feedback]')).toContainText(lang==='fr'?'pas d’un intervalle de confiance':'not a confidence interval');expect(await uncertainty.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);await uncertainty.screenshot({path:testInfo.outputPath('phenotype-unknown-fm-figure.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});await page.locator('[data-unknown-fm-transfer]').screenshot({path:testInfo.outputPath('phenotype-unknown-fm-transfer.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});await page.locator('#case-phenUnknownFm').scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath('phenotype-unknown-fm-viewport.png'),animations:'disabled'});await expect(page.locator('[data-denominator-figure]')).toBeVisible();await page.locator('[data-denominator-figure]').screenshot({path:testInfo.outputPath('phenotype-denominator-figure.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});await expect(page.locator('#case-next')).toBeDisabled();const effective=page.locator('[data-effective-fm-transfer]'),efig=effective.locator('[data-effective-fm-figure]'),efeed=effective.locator('[data-effective-fm-feedback]');
  await expect(effective).toBeVisible();await expect(efig).toHaveCount(0);await expect(page.locator('#case-next')).toBeDisabled();
  await page.locator('#case-phenEffectiveFm-normal').focus();await page.keyboard.press('Space');await expect(efeed).toContainText(lang==='fr'?'surestime':'overestimates');
  await page.locator('#case-phenEffectiveFm-combined').check();await expect(efeed).toContainText(lang==='fr'?'combine les deux effets':'combines both effects');
  await page.locator('#case-phenEffectiveFm-self').focus();await page.keyboard.press('Space');await expect(efeed).toContainText(lang==='fr'?'0,60/0,40 = 1,50':'0.60/0.40 = 1.50');
  const components=await efig.locator('[data-effective-fm-row]').evaluateAll(rows=>rows.map(r=>[r.dataset.effectiveFmRow,Math.round(Number(r.dataset.cyp)*100),Math.round(Number(r.dataset.alternative)*100)]));expect(components).toEqual([['normal',80,20],['before',40,20],['during',20,20]]);
  await page.reload();await expect(page.locator('#case-phenEffectiveFm-self')).toBeChecked();
  const otherEffectiveLang=lang==='fr'?'en':'fr';await setLang(page,otherEffectiveLang);await expect(efeed).toContainText(otherEffectiveLang==='fr'?'Exact':'Correct');await setLang(page,lang);await expect(page.locator('#case-phenEffectiveFm-self')).toBeChecked();
  expect(await effective.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await effective.screenshot({path:testInfo.outputPath('phenotype-effective-fm.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});
  const context=page.locator('[data-context-fm-transfer]'),contextFig=context.locator('[data-context-fm-figure]'),contextFeedback=context.locator('[data-context-fm-feedback]');
  await expect(context).not.toHaveAttribute('open','');await context.locator('summary').click();await expect(contextFig).toHaveCount(0);
  await page.locator('#case-phenContext-point').focus();await page.keyboard.press('Space');await expect(contextFeedback).toContainText(lang==='fr'?'suppose exactement':'assumes exactly');
  await page.locator('#case-phenContext-ci').check();await expect(contextFeedback).toContainText(lang==='fr'?'non d’un échantillonnage':'not from sampling');
  await page.locator('#case-phenContext-range').focus();await page.keyboard.press('Space');await expect(contextFeedback).toContainText(lang==='fr'?'Exact':'Correct');
  await expect(page.locator('#case-next')).toBeEnabled();const rv=await contextFig.locator('[data-context-i]').evaluateAll(rows=>rows.map(r=>[Number(r.dataset.contextI),Math.round(Number(r.dataset.contextRatio)*100)/100]));expect(rv).toEqual([[.25,2],[.5,1.5],[.75,1.2],[0,3]]);
  await page.reload();await expect(page.locator('#case-phenContext-range')).toBeChecked();
  await setLang(page,otherEffectiveLang);await expect(contextFeedback).toContainText(otherEffectiveLang==='fr'?'Exact':'Correct');await setLang(page,lang);
  expect(await context.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await context.screenshot({path:testInfo.outputPath('phenotype-context-fm.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});

  await page.locator('[data-reference-transfer]').screenshot({path:testInfo.outputPath('phenotype-reference-correct.png'),animations:'disabled',style:'.mirror-header, .explain-shell header, body > header { visibility: hidden !important; }'});await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'9,2 L/h':'9.2 L/h');await page.locator('#case-heading').scrollIntoViewIfNeeded();await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.screenshot({path:testInfo.outputPath('phenotype-holdout.png'),animations:'disabled'});
 await page.locator('#case-next').click();await page.locator('#case-phenVerdict').selectOption('proven');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-phenVerdict').selectOption('compatible');await page.locator('#case-next').click();await expect(page.locator('.pgx-sidebar progress')).toHaveAttribute('value','7');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Prédiction d’exposition : scénario à activité divisée par deux':'Exposure prediction: half-activity scenario');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'une hypothèse, non une mesure':'an assumption, not a measurement');await expect(page.locator('[data-reference-transfer]')).toContainText(lang==='fr'?'Choix initial : ×1,5':'First choice: ×1.5');await expect(page.locator('[data-effective-fm-transfer]')).toContainText(lang==='fr'?'Premier choix : fm effective = 80 %':'First choice: Effective fm = 80%');await expect(page.locator('[data-effective-fm-transfer]')).toContainText(lang==='fr'?'Choix final : fm effective = 66,7 %':'Final choice: Effective fm = 66.7%');await expect(page.locator('[data-context-fm-transfer]')).toContainText(lang==='fr'?'Premier choix : Annoncer uniquement ×1,50':'First choice: Report only ×1.50');await expect(page.locator('[data-context-fm-transfer]')).toContainText(lang==='fr'?'Choix final : Intervalle conditionnel':'Final choice: Conditional range');await expect(page.locator('[data-reference-transfer]')).toContainText(lang==='fr'?'Choix final : ×2,5':'Final choice: ×2.5');await expect(page.locator('[data-low-fm-transfer]')).toContainText(lang==='fr'?'Premier choix : ×1,5':'First choice: ×1.5');await expect(page.locator('[data-low-fm-transfer]')).toContainText(lang==='fr'?'Choix final : ×1,06':'Final choice: ×1.06');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.locator('#case-evidence').screenshot({path:testInfo.outputPath('phenotype-report.png'),animations:'disabled'});
});

for(const lang of ['fr','en'])for(const width of [320,390,1440])for(const theme of ['light','dark'])test('PGx PREPARE investigation '+lang+' '+width+' '+theme,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});await direct(page,base+'game/?lang='+lang+'#case-prepare');await setTheme(page,theme);await page.locator('#case-reset').click();await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:testInfo.outputPath('prepare-opening.png'),animations:'disabled'});await page.locator('#case-next').click();await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-pop')).toHaveValue('pending');await page.locator('#case-pop').selectOption('all');await expect(page.locator('#case-evidence')).not.toContainText('628 / 2923');await page.locator('#case-next').click();await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-preparePrediction').selectOption('higher');await page.locator('#case-effect').selectOption('rr');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('628 / 2923');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'La direction diffère':'The direction differs');await page.locator('#case-next').click();await page.locator('#case-design').selectOption('independent');await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Calcul exploratoire sous indépendance':'Exploratory independence calculation');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-heading').scrollIntoViewIfNeeded();await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.screenshot({path:testInfo.outputPath('prepare-naive-ci.png'),animations:'disabled'});await page.locator('#case-design').selectOption('cluster');await page.locator('#case-missing').selectOption('pgx');await expect(page.locator('#case-evidence')).toContainText('995 / 3290');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareMix').selectOption('weighted');await page.locator('#case-prepareJoint').selectOption('common');await page.locator('#case-next').click();await expect(page.locator('#case-baseline')).toHaveCount(0);await page.locator('#case-prepareTransport').selectOption('same');await page.locator('#case-baseline').selectOption('0.35');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareTransport').selectOption('larger');await page.locator('#case-prepareBenefit').selectOption('b');await page.locator('#case-prepareEvidence').selectOption('joint');await page.locator('#case-prepareLocal').selectOption('forecast');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareLocal').selectOption('zero');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareLocal').selectOption('abstain');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-heading').scrollIntoViewIfNeeded();await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.screenshot({path:testInfo.outputPath('prepare-transport.png'),animations:'disabled'});await page.locator('#case-prepareLocal').selectOption('forecast');await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-prepareLocal')).toBeFocused();await expect.poll(()=>page.locator('#case-prepareLocal').evaluate(el=>{const r=el.getBoundingClientRect(),headers=[...document.querySelectorAll('.mirror-header, .explain-shell header, body > header')].filter(e=>['sticky','fixed'].includes(getComputedStyle(e).position));return r.top>=Math.max(0,...headers.map(e=>e.getBoundingClientRect().bottom))-1&&r.bottom<=innerHeight+1;})).toBe(true);await page.screenshot({path:testInfo.outputPath('prepare-local-viewport.png'),animations:'disabled'});await page.reload();await expect(page.locator('#case-prepareLocal')).toHaveValue('forecast');await expect(page.locator('[data-case-history]')).toContainText(lang==='fr'?'RR supposé, non mesuré':'assumed, unmeasured RR');await page.locator('#case-prepareLocal').selectOption('abstain');await page.locator('#case-next').click();await page.locator('#case-prepareVerdict').selectOption('universal');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareVerdict').selectOption('context');await page.locator('#case-next').click();await expect(page.locator('.pgx-sidebar progress')).toHaveAttribute('value','7');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);await expect((await new AxeBuilder({page}).include('#case-evidence').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);await page.locator('#case-evidence').screenshot({path:testInfo.outputPath('prepare-report.png'),animations:'disabled'});await page.locator('#case-reset').click();await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'Rejeu des résultats publiés':'Replay of published results');
});

test('PGx investigation migration: legacy outcomes retain exposure and require recertification',async({page})=>{
 await page.setViewportSize({width:390,height:900});await direct(page,base+'game/?lang=en#case-prepare');
 await page.evaluate(()=>localStorage.setItem('pgx-connected-v1',JSON.stringify({prepare:{step:6,unlocked:6,pop:'all',effect:'rr',design:'cluster',missing:'pgx',baseline:.35,complete:true},phenotype:{step:6,unlocked:6,method:'joint',qc:'ratio-only',fm:.8,altFm:.5,recovery:1,revealed:true,complete:true}})));
 await page.reload();await ready(page);await expect(page.locator('[data-case-step="1"]')).toHaveAttribute('aria-current','step');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-pop').selectOption('all');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('Replay of published results');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-preparePrediction').selectOption('lower');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('628 / 2923');await page.reload();await ready(page);await page.locator('#case-reset').click();await expect(page.locator('#case-evidence')).toContainText('Replay of published results');
 await direct(page,base+'game/?lang=en#case-phenotype');await expect(page.locator('[data-case-step="0"]')).toHaveAttribute('aria-current','step');await expect(page.locator('#case-evidence')).toContainText('Teaching replay');await expect(page.locator('#case-next')).toBeDisabled();
});

for(const lang of ['fr','en'])for(const width of [320,390,1440])for(const theme of ['light','dark'])test('PGx Tools precision, independent state and inverse degeneracy '+lang+' '+width+' '+theme,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});await direct(page,base+'outils/?lang='+lang+'#geneva-single');await setTheme(page,theme);
 await page.locator('#pgxv-protocol').selectOption('2016-single');await page.locator('#pgxv-enzyme').selectOption('CYP2D6');await page.locator('#pgxv-time').selectOption('3');await page.locator('#pgxv-parent').fill('1000');await page.locator('#pgxv-met').fill('0.01');await expect(page.locator('#pgxv-output')).toContainText('1E-5');await page.locator('#pgxv-output').screenshot({path:testInfo.outputPath('small-single-ratio.png')});
 await page.locator('#pgxv-met').fill('0');await expect(page.locator('#pgxv-output .pgx-metric strong')).toHaveText('0');await page.locator('#pgxv-met').fill('0.01');
 await page.locator('[data-geneva="inflammation"]').click();await page.locator('#lenoir-enzyme').selectOption('CYP2C19');await expect(page.locator('#pgxv-output')).toContainText('5/9');await setLang(page,lang==='fr'?'en':'fr');await expect(page.locator('#lenoir-enzyme')).toHaveValue('CYP2C19');await setLang(page,lang);await page.locator('#pgx-tool-reset').click();await expect(page.locator('#lenoir-enzyme')).toHaveValue('CYP3A');
 await page.locator('[data-geneva="single"]').click();await expect(page.locator('#pgxv-parent')).toHaveValue('1000');await expect(page.locator('#pgxv-met')).toHaveValue('0.01');await expect(page.locator('#pgxv-output')).toContainText('1E-5');
 await page.locator('[data-tool="inverse"]').click();await page.locator('#pgxv-kind').selectOption('cl');await page.locator('#pgxv-fm').fill('0');await page.locator('#pgxv-tol').fill('0');await page.locator('#pgxv-obs').fill('10');await expect(page.locator('[data-inverse-no-information]')).toBeVisible();await expect(page.locator('.pgx-interval-track .compatible')).toHaveCount(13);await page.locator('#pgxv-obs').fill('6');await expect(page.locator('.pgx-interval-track .compatible')).toHaveCount(0);await page.locator('#pgxv-output').scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath('inverse-zero-fm.png'),animations:'disabled'});await page.locator('#pgxv-kind').selectOption('activity');await expect(page.locator('[data-inverse-no-information]')).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);await expect((await new AxeBuilder({page}).include('#pgx-tool-view').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);
});


// Choice-specific semantic feedback, not merely a visible feedback element.
for(const lang of ['fr','en'])for(const width of [320,1440])test('PGx case-specific explanatory feedback '+lang+' '+width,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});
 const check=async(k,v,fr,en)=>{await page.locator('#case-'+(k==='evidence'?'scope':k)).selectOption(v);await expect(page.locator('[data-case-feedback="'+k+'"]')).toContainText(lang==='fr'?fr:en);};
 await direct(page,base+'game/?lang='+lang+'#case-mechanistic');await page.locator('#case-reset').click();
 await check('buildA','3','signature *4','detected *4 signature');await check('buildA','0','signature *2','detected *2 signature');await check('buildA','2','deux signatures','both signatures');
 await check('buildB','1','deux signatures','both signatures');await page.locator('#case-next').click();
 await check('assignment','assume','surestimer','overestimate');await check('assignment','assumeOther','sous-estimer','underestimate');await check('assignment','unresolved','deux possibilités','Retaining both');
 await check('qc','pool','résidu artificiel','artificial residual');await check('qc','exclude','même instant','same instant');
 await page.screenshot({path:testInfo.outputPath('mechanistic-feedback.png'),animations:'disabled'});
 await direct(page,base+'game/?lang='+lang+'#case-phenotype');await page.locator('#case-reset').click();await expect(page.locator('#case-next')).toBeDisabled();await expect(page.locator('#case-method')).toHaveValue('pending');await page.locator('#case-method').selectOption('joint');await page.locator('#case-next').click();await expect(page.locator('#case-next')).toBeDisabled();
 await check('qc','pool','confondre horaire et activité','confound timing with activity');await check('qc','visit','perd ici une CL','discards an independently measured CL');await check('qc','ratio-only','limite la perte','limits information loss');
 await page.screenshot({path:testInfo.outputPath('phenotype-feedback.png'),animations:'disabled'});
 await direct(page,base+'game/?lang='+lang+'#case-prepare');await page.locator('#case-reset').click();await page.locator('#case-next').click();await check('pop','all','question secondaire','secondary question');
 await page.locator('#case-next').click();await page.locator('#case-preparePrediction').selectOption('higher');await check('effect','rr','probabilités','probabilities');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText(lang==='fr'?'proportion événements/dénominateur':'event count divided by its denominator');
 await page.locator('#case-next').click();await check('design','independent','grappes et périodes','clusters and crossover periods');await expect(page.locator('#case-next')).toBeDisabled();await check('design','cluster','analyse publiée','published analysis');await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-prepareMix').selectOption('weighted');await page.locator('#case-prepareJoint').selectOption('common');await expect(page.locator('#case-next')).toBeEnabled();
 await page.locator('#case-next').click();await check('prepareTransport','same','proportionnelle au risque initial','proportional to baseline risk');await check('prepareTransport','smaller','multiplie aussi','also multiplies');await check('prepareTransport','larger','transportabilité','transportability');await page.locator('#case-prepareBenefit').selectOption('b');await page.locator('#case-prepareEvidence').selectOption('joint');await page.locator('#case-prepareLocal').selectOption('abstain');
 await page.locator('#case-next').click();await check('prepareVerdict','universal','bénéfice individuel','individual or universal benefit');await check('prepareVerdict','mechanism','activité enzymatique mesurée','measured enzyme activity');await check('prepareVerdict','context','contexte étudié','studied context');await expect(page.locator('#case-next')).toBeEnabled();
 await page.screenshot({path:testInfo.outputPath('prepare-feedback.png'),animations:'disabled'});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
});

// Regression for actual live desktop label-content-name-mismatch in all three dossiers.
for(const dossier of ['mechanistic','phenotype','prepare'])for(const [lang,width] of [['fr',1440],['en',390]])test('PGx accessible stage map '+dossier+' '+lang+' '+width,async({page},testInfo)=>{
 await page.setViewportSize({width,height:900});await direct(page,base+'game/?lang='+lang+'#case-'+dossier);await page.locator('#case-reset').click();
 const map=page.locator('.pgx-sidebar nav'),steps=map.locator('[data-case-step]');
 async function verifyMap(){
  await expect(steps).toHaveCount(7);
  expect(await steps.evaluateAll(nodes=>nodes.every(node=>{
   const visible=[...node.querySelectorAll('span')].filter(s=>getComputedStyle(s).display!=='none').map(s=>s.textContent.trim()).join(' ');
   return node.getAttribute('aria-label')?.startsWith(visible);
  }))).toBe(true);
  expect((await new AxeBuilder({page}).include('.pgx-sidebar nav').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations).toEqual([]);
 }
 await verifyMap();
 if(dossier==='mechanistic'){await page.locator('#case-buildA').selectOption('1');await page.locator('#case-buildB').selectOption('2');}
 if(dossier==='phenotype'){await expect(page.locator('#case-next')).toBeDisabled();await page.locator('#case-method').selectOption('joint');}
 await page.locator('#case-next').click();await expect(steps.nth(1)).toHaveAttribute('aria-current','step');
 await expect(steps.first()).toHaveAttribute('aria-label',lang==='fr'?/Étape validée 1$/:/Completed stage 1$/);
 await verifyMap();await page.screenshot({path:testInfo.outputPath('accessible-stage-map.png'),animations:'disabled'});
});

// All nine applied course checkpoints on the current mounted portal.
for(const [id,slug,key,tool,practice] of [["F01","genetique-transmission",1,"tool-allele","inheritance-practice"],["F02","methodes-controle-qualite",2,"geneva-single","foundations-practice"],["F03","omiques-fonction",0,"tool-allele","omics-pgx-practice"],["F04","pharmacogenes-transporteurs",1,"tool-allele","gene-practice"],["F05","phenoconversion-pk",2,"tool-modifiers","induction-practice"],["F06","consensus-professionnels",0,"tool-resources","consensus-practice"],["F09","actionnabilite",2,"tool-resources","action-practice"],["F07","passeport-pgx",1,"geneva-inflammation","passport-practice"],["F08","phenotypage-applications",1,"tool-inverse","phenotype-practice"]])test('PGx course checkpoint '+id,async({page},info)=>{
 test.setTimeout(120000);
 for(const lang of ['fr','en'])for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});await direct(page,base+'chapitres/'+slug+'/?lang='+lang);
  const box=page.locator('[data-course-checkpoint="'+id+'"]'),buttons=box.locator('[data-course-answer]'),feedback=box.locator('[data-course-feedback]');await expect(box).toBeVisible();await expect(buttons).toHaveCount(3);await expect(feedback).toBeHidden();
  const answers=[];for(let i=0;i<3;i++){const b=buttons.nth(i);await b.click();await expect(b).toHaveAttribute('aria-pressed','true');await expect(feedback).toHaveAttribute('data-state',i===key?'correct':'retry');await expect(feedback).toBeVisible();answers.push(await feedback.innerText());expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);}
  expect(new Set(answers).size).toBe(3);await buttons.nth(key).click();await box.screenshot({path:info.outputPath('course-'+id+'-'+lang+'-'+width+'.png')});await box.locator('[data-course-reset]').click();await expect(feedback).toBeHidden();await expect(buttons.first()).toBeFocused();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  await expect(page.locator('.mirror-course-actions a').nth(1)).toHaveAttribute('href',new RegExp('#'+practice+'$'));await expect(page.locator('.mirror-course-actions a').nth(3)).toHaveAttribute('href',new RegExp('#'+tool+'$'));
  if(width===390){const a=await new AxeBuilder({page}).include('[data-course-checkpoint]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();expect(a.violations).toEqual([]);await page.locator('.mirror-course-actions a').nth(3).click();await expect(page).toHaveURL(new RegExp('/outils/.*#'+tool+'$'));await expect(page.locator('#pgx-native-tools')).toBeVisible();}
 }
});
test('PGx F08 staged independent probe calculation and conclusion',async({page},info)=>{
 for(const lang of ['fr','en'])for(const width of [320,1440]){await page.setViewportSize({width,height:900});await direct(page,base+'exercices/?lang='+lang+'#phenotype-practice');await page.locator('#phen-practice-reset').click();await expect(page.locator('#phen-practice-probe')).toBeHidden();await page.locator('[data-phen-a="0"]').click();await expect(page.locator('#phen-practice-probe')).toBeHidden();await page.locator('[data-phen-a="1"]').click();await expect(page.locator('#phen-practice-probe')).toBeVisible();await page.locator('[data-phen-probe="0"]').click();await expect(page.locator('#phen-practice-limit')).toBeHidden();await expect(page.locator('#phen-probe-feedback')).toContainText(lang==='fr'?'autre équation':'different clearance');await page.locator('[data-phen-probe="1"]').click();await expect(page.locator('#phen-practice-limit')).toBeVisible();await page.locator('[data-phen-limit="0"]').click();await expect(page.locator('#phen-practice-progress')).toContainText('2/3');await page.locator('[data-phen-limit="1"]').click();await expect(page.locator('#phen-practice-progress')).toContainText('3/3');await page.locator('#phenotype-practice').screenshot({path:info.outputPath('phenotype-practice-'+lang+'-'+width+'.png')});await page.locator('#phen-practice-reset').click();await expect(page.locator('#phen-practice-progress')).toContainText('0/3');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);}
});


test('PGx explicit analysis choices persist, including the primary PREPARE population',async({page})=>{
 await direct(page,base+'game/?lang=en#case-prepare');await page.locator('#case-reset').click();await page.locator('#case-next').click();
 await expect(page.locator('#case-pop')).toHaveValue('pending');await expect(page.locator('#case-next')).toBeDisabled();
 await page.locator('#case-pop').selectOption('actionable');await expect(page.locator('#case-next')).toBeEnabled();await page.reload();await ready(page);
 await expect(page.locator('#case-pop')).toHaveValue('actionable');await expect(page.locator('#case-next')).toBeEnabled();await page.locator('#case-next').click();
 await page.locator('#case-preparePrediction').selectOption('lower');await page.locator('#case-next').click();await expect(page.locator('#case-evidence')).toContainText('152 / 725');
 await page.locator('#case-reset').click();await page.locator('#case-next').click();await expect(page.locator('#case-pop')).toHaveValue('pending');await expect(page.locator('#case-next')).toBeDisabled();
});

for(const [lang,width] of [['fr',320],['en',390],['fr',1440],['en',1440]])test('PGx displayed decision history and recovery '+lang+' '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});
 const history=page.locator('[data-case-history]'),rows=history.locator('li'),next=page.locator('#case-next');
 const choose=(key,value)=>page.locator('#case-'+key).selectOption(value);
 await direct(page,base+'game/?lang='+lang+'#case-phenotype');await page.locator('#case-reset').click();
 await expect(history).toHaveCount(0);await choose('method','joint');await next.click();await choose('qc','pool');await next.click();
 await choose('fm','0.4');await choose('phenPrediction','higher');await choose('phenExposure','model');await expect(history).toHaveCount(0);await next.click();
 await expect(next).toBeDisabled();await expect(rows).toHaveCount(1);await expect(rows.first()).toContainText(lang==='fr'?'Horaires mélangés':'Mixed times');await expect(rows.first()).toContainText(lang==='fr'?'incompatible':'incompatible');
 await expect(history).not.toContainText(lang==='fr'?'CL réservée':'Held-out CL');
 await page.locator('[data-case-step="1"]').click();await choose('qc','ratio-only');await expect(rows).toHaveCount(1);await next.click();await choose('fm','0.8');await expect(page.locator('#case-phenExposure')).toHaveValue('pending');await expect(next).toBeDisabled();await choose('phenExposure','model');await next.click();
 await expect(rows).toHaveCount(2);await expect(rows.last()).toContainText(lang==='fr'?'Ratio J14 exclu':'Day 14 ratio excluded');await expect(next).toBeEnabled();
 await page.reload();await ready(page);await expect(rows).toHaveCount(2);await expect(history).not.toContainText(lang==='fr'?'CL réservée':'Held-out CL');
 await history.screenshot({path:info.outputPath('phenotype-displayed-history.png'),animations:'disabled'});
 await page.locator('#case-reset').click();await expect(history).toHaveCount(0);
 await direct(page,base+'game/?lang='+lang+'#case-prepare');await page.locator('#case-reset').click();await next.click();await choose('pop','all');await next.click();await choose('effect','rr');await choose('preparePrediction','higher');await next.click();
 await expect(history).toHaveCount(0);await next.click();await expect(rows).toHaveCount(1);
 await choose('design','independent');await expect(next).toBeDisabled();await choose('missing','pgx');await expect(rows).toHaveCount(2);await expect(rows.last()).toContainText('995/3290');
 await choose('design','cluster');await expect(next).toBeDisabled();await choose('prepareMix','weighted');await choose('prepareJoint','common');await expect(next).toBeEnabled();await expect(rows).toHaveCount(4);await history.screenshot({path:info.outputPath('prepare-displayed-history.png'),animations:'disabled'});
 await page.reload();await ready(page);await expect(rows).toHaveCount(4);
 await page.locator('[data-case-step="1"]').click();await choose('pop','actionable');await expect(rows).toHaveCount(4);await next.click();await next.click();await next.click();
 await expect(rows).toHaveCount(4);await expect(history).toContainText(lang==='fr'?'distincts des effectifs observés et du sous-groupe actionnable':'distinct from observed counts and the actionable subgroup');
 await page.locator('#case-reset').click();await expect(history).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
});


for(const [lang,width] of [['fr',320],['en',390]])test('PGx PREPARE case-mix choices and invalidated report '+lang,async({page},info)=>{
 await page.setViewportSize({width,height:900});await direct(page,base+'game/?lang='+lang+'#case-prepare');await page.locator('#case-reset').click();
 const next=page.locator('#case-next'),evidence=page.locator('#case-evidence'),history=page.locator('[data-case-history]'),field=k=>page.locator('#case-'+k);
 const choose=(k,v)=>field(k).selectOption(v);
 await next.click();await choose('pop','all');await next.click();await choose('preparePrediction','lower');await next.click();await next.click();
 await choose('design','cluster');await expect(next).toBeDisabled();await choose('prepareMix','adjusted');await expect(evidence).toContainText(lang==='fr'?'pas un ajustement du case-mix':'not case-mix adjustment');
 await choose('prepareJoint','actionability');await expect(evidence).toContainText(lang==='fr'?'pas à ces profils fictifs':'not these fictional profiles');await expect(next).toBeDisabled();
 await history.screenshot({path:info.outputPath('prepare-casemix-wrong.png'),animations:'disabled'});
 await page.reload();await ready(page);await expect(field('prepareMix')).toHaveValue('adjusted');await expect(field('prepareJoint')).toHaveValue('actionability');
 // Real keyboard correction from the restored incorrect selections.
 await field('prepareMix').focus();await page.keyboard.press('ArrowUp');await expect(field('prepareMix')).toHaveValue('weighted');await expect(field('prepareMix')).toBeFocused();await expect(next).toBeDisabled();
 await field('prepareJoint').focus();await page.keyboard.press('ArrowUp');await expect(field('prepareJoint')).toHaveValue('common');await expect(field('prepareJoint')).toBeFocused();await expect(next).toBeEnabled();
 await expect(history).toContainText(lang==='fr'?'RD pondérée de référence':'Reference weighted RD');await expect(history).toContainText(lang==='fr'?'Profils entièrement fictifs':'Entirely fictional profiles');
 await expect(history.locator('p').filter({hasText:'P — PREPARE'})).toHaveCount(1);await expect(history.locator('p').filter({hasText:lang==='fr'?'F — Profils entièrement fictifs':'F — Entirely fictional profiles'})).toHaveCount(1);
 const rows=history.locator('li');await expect(rows).toHaveCount(5);await expect(rows.nth(0)).toContainText('628/3290');
 await expect(rows.nth(1)).toContainText(lang==='fr'?'ajustement non justifié':'unsupported adjustment');await expect(rows.nth(2)).toContainText(lang==='fr'?'actionnabilité hors contexte':'irrelevant actionability');await expect(rows.nth(3)).toContainText(lang==='fr'?'pondéré':'weighted');await expect(rows.nth(4)).toContainText(lang==='fr'?'poids communs':'common weights');
 await expect(history).toContainText(lang==='fr'?'pas d’ajustement par médicament, centre ou période':'not adjusted for drug, centre or period');
 await expect(history).toContainText(lang==='fr'?'pondération descriptive, pas un nouveau dénominateur observé':'descriptive weighting, not a new observed denominator');
 await expect(history).toContainText(lang==='fr'?'aucune correction de PREPARE':'no PREPARE correction');
 await expect(history).toContainText(lang==='fr'?'dénominateurs communs de sensibilité, distincts des effectifs observés':'common sensitivity denominators, distinct from observed counts');
 const geometry=await history.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}));
 const priorHeight=lang==='fr'?1491.828125:1093.015625;
 console.log('PGX_COMPACT_HISTORY '+JSON.stringify({lang,width,...geometry,priorHeight,reduction:priorHeight-geometry.height}));
 expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth+1);
 expect(geometry.height,'Compact prose must reduce actual history height at the same viewport and decision state').toBeLessThan(priorHeight);
 await history.screenshot({path:info.outputPath('prepare-casemix-corrected.png'),animations:'disabled'});
 await next.focus();await page.keyboard.press('Enter');await expect(field('prepareTransport')).toBeVisible();await choose('prepareTransport','larger');await choose('prepareBenefit','b');await choose('prepareEvidence','joint');await choose('prepareLocal','abstain');await next.click();await choose('prepareVerdict','context');await next.click();await expect(page.locator('.pgx-sidebar progress')).toHaveAttribute('value','7');
 await expect(evidence).toContainText(lang==='fr'?'Synthèse du case-mix':'Case-mix synthesis');await expect(evidence).toContainText(lang==='fr'?'aucune estimation ajustée de PREPARE':'no adjusted PREPARE estimate');
 await page.locator('[data-case-step="4"]').click();await choose('prepareMix','crude');await expect(next).toBeDisabled();await expect(page.locator('[data-case-step="6"]')).toBeDisabled();
 await choose('prepareMix','weighted');await next.click();await expect(field('prepareTransport')).toHaveValue('pending');await expect(next).toBeDisabled();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 await page.locator('#case-reset').click();await expect(history).toHaveCount(0);
});

test('PGx F05: calibrated exposure transfer is visible and links to the passport case',async({page},info)=>{
 for(const lang of ['fr','en'])for(const width of [320,1440]){
  await page.setViewportSize({width,height:900});await direct(page,base+'chapitres/phenoconversion-pk/?lang='+lang);
  const title=page.locator('#pgx-score-exposure-transfer'),link=page.locator('#pgx-score-passport-transfer');
  await expect(title).toBeVisible();await expect(title).toContainText(lang==='fr'?'exposition conditionnelle':'conditional exposure');
  await expect(title.locator('xpath=following-sibling::p[1]')).toContainText('AUC = dose / CL');
  await expect(link).toBeVisible();await expect(link).toHaveAttribute('href',/exercices\/.*#passport-journey$/);
  await link.scrollIntoViewIfNeeded();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  await page.locator('#phenoconversion-course').screenshot({path:info.outputPath('course-score-exposure-'+lang+'-'+width+'.png')});
  await link.click();await expect(page).toHaveURL(/exercices\/.*#passport-journey$/);await expect(page.locator('#passport-journey')).toBeVisible();
 }
});
