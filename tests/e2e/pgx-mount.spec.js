// @ts-nocheck
import { test, expect } from '@playwright/test';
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
  expect(Object.keys(inventory)).toHaveLength(46);
  expect(routes).toHaveLength(17);
  for(const [file,hash] of Object.entries(inventory)){
    const response=await request.get(base+file);
    expect(response.status(),file).toBe(200);
    expect(createHash('sha256').update(await response.body()).digest('hex'),file).toBe(hash);
    const type=file.endsWith('.mjs')?/javascript/:file.endsWith('.json')?/application\/json/:file.endsWith('.css')?/text\/css/:/text\/html/;
    expect(response.headers()['content-type'],file).toMatch(type);
  }
  for(const name of ['docs/FIRST-EDITION.md','tests/browser.py','scripts/export-edition.py','candidate-manifest.json','pgx-v0.2-mirror-candidate.zip'])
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
          ({'game/':'game','exercices/':'practice','outils/':'tools','laboratoires/':'explore','references/':'resources'})[route];
        expect(snapshot).toEqual({w:width,scroll:width,h1:1,sections:section?[section]:[],ids:[]});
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
      await expect(page.locator('.mirror-course-actions a')).toHaveCount(3);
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
    ['passport-journey','game/','passport-journey'],
    ['assay-course','chapitres/methodes-controle-qualite/','assay-course'],
    ['seq-module','laboratoires/','seq-module'],['chapter-index','chapitres/','']
  ]){
    await page.goto('about:blank');await page.goto(base+'?lang='+lang+'#'+old);
    await expect(page).toHaveURL(base+path+'?lang='+lang+(anchor?'#'+anchor:''));
    await ready(page);await expect(page.locator('html')).toHaveAttribute('lang',lang);
    if(anchor)await expect(page.locator('#'+anchor)).toBeVisible();
  }
  for(const [path,anchor] of [['game/','passport-journey'],['exercices/','passport-practice'],['laboratoires/','seq-module']]){
    await direct(page,base+path+'?lang=en');
    expect(await page.locator('.mirror-activity-catalog .mirror-card').count()).toBeGreaterThanOrEqual(10);
    await page.evaluate(a=>location.hash=a,anchor);
    await expect(page.locator('#'+anchor)).toBeVisible();
    await expect(page.locator('.mirror-activity-catalog .mirror-card')).toHaveCount(0);
  }
  await direct(page,base+'outils/?lang=en');
  await page.locator('#modifier').fill('50');await setTheme(page,'dark');
  await page.locator('#tools a[href*="laboratoires/"]').first().click();
  await expect(page).toHaveURL(/\/laboratoires\//);
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.locator('#modifier2')).toHaveValue('50');
  await direct(page,base+'laboratoires/?lang=en#exposure-illustration');
  await expect(page.locator('#modifier2')).toBeVisible();await page.reload();
  await expect(page.locator('#modifier2')).toHaveValue('50');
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
