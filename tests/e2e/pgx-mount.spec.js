// @ts-nocheck
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const origin = process.env.PORTAL_E2E_URL || 'http://127.0.0.1:4181';
const base = origin + '/pgx/';
const inventory = JSON.parse(readFileSync('integration/pgx-static.json', 'utf8'));
const registry = JSON.parse(readFileSync('portal/pgx/vendor/ecosystem.json', 'utf8'));
const ready = async page => await expect(page.locator('#metrics .metric')).toHaveCount(4);
test('PGx: exact static responses, MIME and excluded paths', async ({ request }) => {
  for (const [file, hash] of Object.entries(inventory)) {
    const response = await request.get(base + file);
    expect(response.status(), file).toBe(200);
    expect(createHash('sha256').update(await response.body()).digest('hex'), file).toBe(hash);
    const type = file.endsWith('.mjs') ? /javascript/ : file.endsWith('.json') ? /application\/json/ : file.endsWith('.css') ? /text\/css/ : /text\/html/;
    expect(response.headers()['content-type'], file).toMatch(type);
  }
  for (const name of ['docs/FIRST-EDITION.md','tests/browser.py','scripts/export-edition.py','candidate-manifest.json','pgx-v0.1-candidate.zip']) expect((await request.get(base+name)).status(), name).toBe(404);
});
test.beforeEach(async ({ page }) => {
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
});
for (const width of [320,390,1440]) for (const lang of ['fr','en']) {
  test('PGx UI: '+width+'px '+lang+' both themes', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewportSize({width,height:900});
    expect((await page.goto(base+'?lang='+lang+'#main')).status()).toBe(200);
    await ready(page);
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://rberrah.github.io/pgx/');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,nofollow');
    await expect(page.locator('#chapter-index .chapter-links a[aria-label]')).toHaveCount(36);
    await expect(page.locator('[data-portal-analytics]')).toHaveCount(0);
    for(const theme of ['light','dark']){
      await page.locator('#theme').selectOption(theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
      expect(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor)).toBe(theme==='light'?'rgb(251, 250, 248)':'rgb(20, 22, 26)');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      if(width<1051)await page.locator('#nav-toggle').click();
      await page.locator('#ecosystem-menu summary').focus();
      await page.locator('#ecosystem-menu summary').press('Enter');
      await expect(page.locator('#ecosystem-header-links a')).toHaveCount(registry.length);
      for(const item of registry)await expect(page.locator('#ecosystem-header-links [data-ecosystem="'+item.key+'"]')).toHaveAttribute('href',item.url+(item.localized?'?lang='+lang:''));
      await page.locator('#ecosystem-header-links a').first().focus();
      await page.keyboard.press('Escape');
      expect(await page.locator('#ecosystem-menu').getAttribute('open')).toBeNull();
      if(width<1051){await page.keyboard.press('Escape');await expect(page.locator('#nav-toggle')).toHaveAttribute('aria-expanded','false');}
      await page.locator('#modifier').fill('50');
      await expect(page.locator('#modifier2')).toHaveValue('50');
    }
    const other=lang==='fr'?'en':'fr';
    await page.locator('#lang').selectOption(other);
    await expect(page.locator('html')).toHaveAttribute('lang',other);
    await expect(page.locator('#modifier')).toHaveValue('50');
    await page.reload();await ready(page);
    await expect(page.locator('html')).toHaveAttribute('lang',other);
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
    expect(errors).toEqual([]);
  });
}
test('PGx deep links and storage failure remain safe',async({browser,page})=>{
  test.setTimeout(90000);
  const directErrors=[];
  page.on('pageerror',e=>directErrors.push(e.message));
  for(const lang of ['fr','en'])for(const anchor of ['game','learn','practice','tools','explore','chapter-index','tdm-game','passport-journey']){
    // A fragment-only navigation returns null in Playwright. Start from a
    // blank document to verify genuine direct entry and a new HTTP response.
    await page.goto('about:blank');
    const destination=base+'?lang='+lang+'#'+anchor;
    const response=await page.goto(destination);
    expect(response, destination).not.toBeNull();
    expect(response.status(), destination).toBe(200);
    await ready(page);await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page).toHaveURL(destination);
    await expect(page.locator('#'+anchor)).toBeVisible();
  }
  expect(directErrors).toEqual([]);
  for(const mode of ['denied','corrupt']){
    const ctx=await browser.newContext();
    try{
      if(mode==='denied')await ctx.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError')}}));
      else await ctx.addInitScript(()=>{localStorage.setItem('pharmacometrie-language','invalid');localStorage.setItem('pk-theme','invalid')});
      const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      await p.goto(base+'#learn');await ready(p);
      await expect(p.locator('html')).toHaveAttribute('lang','fr');
      await expect(p.locator('html')).toHaveAttribute('data-theme','system');
      await p.locator('#lang').selectOption('en');await p.reload();await ready(p);
      await expect(p.locator('html')).toHaveAttribute('lang','en');
      expect(errors).toEqual([]);
    }finally{await ctx.close();}
  }
});
