import {test,expect} from '@playwright/test';
import {getSiteOrigin} from '../../site.config.js';
const origin=process.env.PORTAL_E2E_URL||'http://127.0.0.1:4181';
const publicOrigin=getSiteOrigin();
const destinations=['/ecosystem/','/pharmacometrie/','/multiomics/','/stats/','/Omics2PK/','/pgx/','/aih/','/biomarkers/'];
for(const lang of ['fr','en'])for(const width of [320,1440])test('central educational ecosystem '+lang+' '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.goto(origin+'/ecosystem/?lang='+lang);
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.getByTestId('ecosystem-page')).toBeVisible();
  await expect(page.getByTestId('ecosystem-platform-map').locator('article')).toHaveCount(7);
  const map=page.getByTestId('ecosystem-platform-map');
  await expect(map.locator('.ex-former-name')).toHaveText('· Stat & Biologie');
  await expect(map).toContainText(lang==='fr'?'Les cinq espaces pédagogiques et la navigation sont bilingues':'The five learning spaces and navigation are bilingual');
  await expect(map).toContainText(lang==='fr'?'les cours historiques restent en français':'historical courses remain in French');
  expect(await map.locator('[data-family]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.family,[...n.querySelectorAll('[data-platform]')].map(c=>c.dataset.platform)]))).toEqual([['methods',['stats','omics','aih']],['biology',['pgx','bm']],['quantitative',['pmx','omics2pk']]]);
  await expect(page.getByTestId('ecosystem-families').locator('a')).toHaveCount(3);
  await page.getByTestId('ecosystem-families').locator('a[href="#biology"]').click();
  await expect(page).toHaveURL(/#biology$/);
  for(const theme of ['light','dark','system']){
    await page.locator('#theme').selectOption(theme);
    if(theme!=='system')expect(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor)).toBe(theme==='light'?'rgb(251, 250, 248)':'rgb(20, 22, 26)');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
  const games=map.locator('.ex-game-link');
  await expect(games).toHaveCount(7);
  expect(await games.evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))).toEqual([
    '/stats/game/',
    '/multiomics/game/?lang='+lang,
    '/aih/game/?lang='+lang,
    '/pgx/game/?lang='+lang+'#case-phenotype',
    '/biomarkers/game/?lang='+lang,
    '/pharmacometrie/game/?path=interpretation&lang='+lang,
    '/Omics2PK/game/?lang='+lang
  ]);

  await expect(map.locator('[data-platform="omics"]')).toContainText('Nutrimouse');
  await expect(page.locator('.ex-connections a[href="/multiomics/practice/?lang='+lang+'#transversal"]')).toBeVisible();
  await expect(page.locator('.ex-connections a[href="/pharmacometrie/exercices/?lang='+lang+'#transversal"]')).toBeVisible();
  await expect(page.getByTestId('ecosystem-pgx')).toContainText(lang==='fr'?'édition initiale':'first edition');
  await expect(page.getByTestId('ecosystem-pgx').locator('a.primary')).toHaveAttribute('href','/pgx/?lang='+lang);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',publicOrigin+'/ecosystem/');
  await expect(page.getByTestId('ecosystem-page')).not.toContainText(/PhenoPass|NetPK|Pillar [ABCD]|Pilier [ABCD]|thesis programme|programme de thèse/i);
  const menu=page.getByTestId('portal-ecosystem-menu');
  await menu.locator('summary').click();
  expect(await menu.locator('a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))).toEqual(destinations.map(p=>p+(p==='/stats/'?'':'?lang='+lang)));
  await menu.locator('summary').click();
  await page.locator('[data-lang="'+(lang==='fr'?'en':'fr')+'"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang',lang==='fr'?'en':'fr');
  await expect(page).toHaveURL(/#biology$/);
  await expect(page.getByTestId('ecosystem-pgx').locator('.ex-game-link')).toHaveAttribute('href','/pgx/game/?lang='+(lang==='fr'?'en':'fr')+'#case-phenotype');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('retired ecosystem route redirects and no longer appears in PMx sitemap',async({page,request})=>{
  await page.goto(origin+'/pharmacometrie/ecosystem/');
  await expect(page).toHaveURL(new RegExp('/ecosystem/(?:\\?lang=(fr|en))?$'));
  await expect(page.getByTestId('ecosystem-page')).toBeVisible();
  const old=await request.get(origin+'/pharmacometrie/ecosystem/');
  const raw=await old.text();
  expect(raw).not.toMatch(/thesis-research-program|pillar-lane|thesisProjects/);
  expect(raw).toContain('noindex');
  const xml=await (await request.get(origin+'/pharmacometrie/sitemap.xml')).text();
  expect(xml).not.toContain('/pharmacometrie/ecosystem/</loc>');
  const portal=await (await request.get(origin+'/sitemap.xml')).text();
  expect(portal).toContain(publicOrigin+'/ecosystem/</loc>');
});

test('PMx menu uses the canonical public directory in both languages',async({page})=>{
  await page.goto(origin+'/pharmacometrie/?lang=en');
  const menu=page.getByTestId('goal-connections');
  await menu.locator('summary').click();
  const links=menu.locator('.goal-links a');
  expect(await links.evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))).toEqual(destinations.map(p=>publicOrigin+p+(p==='/stats/'?'':'?lang=en')));
  await page.locator('.language-toggle').getByRole('button',{name:'FR',exact:true}).click();
  expect(await links.evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))).toEqual(destinations.map(p=>publicOrigin+p+(p==='/stats/'?'':'?lang=fr')));
});
