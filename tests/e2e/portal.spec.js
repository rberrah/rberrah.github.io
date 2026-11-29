// @ts-nocheck
import { test, expect } from '@playwright/test';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { getSiteOrigin } from '../../site.config.js';

const origin = process.env.PORTAL_E2E_URL || 'http://127.0.0.1:4181';
const pages = ['/', '/tools/', '/publications/', '/communications/', '/a-propos/', '/contact/', '/citer/', '/other-projects/'];
const communicationPages = [
  '/communications/netpk-peprsn-2026/',
  '/communications/missed-dose-iatdmct-sfpt-2026/',
  '/communications/autonomous-pharmacometrics-page-2026/',
  '/communications/fr/',
  '/communications/fr/netpk-peprsn-2026/',
  '/communications/fr/missed-dose-iatdmct-sfpt-2026/',
  '/communications/fr/autonomous-pharmacometrics-page-2026/'
];
const gamePages = ['/pharmacometrie/game/'];
const multiomicsPages = ['/multiomics/', '/multiomics/tool/', '/multiomics/learn/', '/multiomics/game/', '/multiomics/practice/', '/multiomics/demo/', '/multiomics/ecosystem/', '/multiomics/disciplines/', '/multiomics/resources/', '/multiomics/glossary/', '/multiomics/references/'];
const publicOrigin = getSiteOrigin();

test.beforeEach(async ({ page }) => {
  // Browser tests must never send synthetic visits or data to external services.
  await page.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
});

test('portal metadata, navigation, internal links and images', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const route of pages) {
    const response = await page.goto(origin + route);
    expect(response.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', publicOrigin + route);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', publicOrigin + route);
    await expect(page.locator('.nav-links > a')).toHaveText(route === '/' ? ['Publications & Talks', 'About'] : ['Pharmacometrics', 'Tools & Projects', 'Publications & Talks', 'About']);
    await expect(page.locator('footer a[href="/other-projects/"]')).toHaveCount(1);
    if (route === '/') {
      await expect(page.getByTestId('portal-about-cv')).toHaveText('About & CV');
      await expect(page.getByTestId('portal-about-cv')).toHaveAttribute('href','/a-propos/');
      await expect(page.getByTestId('portal-tdm-guide-link'))
        .toHaveAttribute('href', '/pharmacometrie/cibles-tdm/?lang=en');
      await expect(page.getByTestId('home-pmx').getByRole('link', { name: 'Precision dosing', exact: true }))
        .toHaveAttribute('href', '/pharmacometrie/tdm/?lang=en');
      await expect(page.getByTestId('home-pmx').getByRole('link', { name: 'Open PMx Explain' }))
        .toHaveAttribute('href', '/pharmacometrie/?lang=en');
      await expect(page.locator('.pathways, .product-showcase')).toHaveCount(0);
      await expect(page.locator('section[aria-labelledby="projects-title"] .project-grid h3')).toHaveText(['MIPD Engine', 'Multiomics', 'TacDDI', 'MissedDose']);
      await expect(page.locator('.project-grid').getByRole('link', { name: 'Open MIPD Engine' }))
        .toHaveAttribute('href', '/pharmacometrie/tdm/?lang=en');
      await expect(page.locator('.project-grid').getByRole('link', { name: 'Open Multiomics' }))
        .toHaveAttribute('href', '/multiomics/tool/?lang=en');
      await expect(page.locator('.project-grid').getByRole('link',{name:'Open TacDDI'})).toHaveAttribute('href','https://tdmhub.shinyapps.io/TacDDI/');
      await expect(page.locator('.project-grid').getByRole('link',{name:'Open MissedDose'})).toHaveAttribute('href','https://tdmhub.shinyapps.io/MissedDoseApp/');
      await expect(page.getByTestId('home-identity')).toContainText('biology-informed PK models');
      await expect(page.getByTestId('home-identity')).toContainText('Bayesian precision dosing');
      await expect(page.getByRole('heading', { name: 'Research directions', exact:true })).toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'About', exact:true })).toHaveCount(0);
      const homeSchemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(JSON.parse);
      const pmxApplication = homeSchemas.find(schema => schema['@type'] === 'SoftwareApplication');
      expect(pmxApplication?.name).toBe('PMx Explain');
      expect(pmxApplication?.author?.['@id']).toBe(publicOrigin + '/#racym-berrah');
      expect(pmxApplication?.hasPart?.['@type']).toBe('SoftwareSourceCode');
      await expect(page.getByRole('heading', { name: 'Recent communications' })).toBeVisible();
      await expect(page.locator('.communication-highlight').getByRole('link', { name: /NetPK: fusing published/ }))
        .toHaveAttribute('href', '/communications/netpk-peprsn-2026/');
      await expect(page.locator('#conference-title')).toHaveCount(0);
    }
    await expect(page.locator('footer a[href="/pharmacometrie/confidentialite/"]')).toHaveCount(1);
    if (route === '/a-propos/') {
      await expect(page.locator('main')).not.toContainText('pharmacological digital twins');
      await expect(page.locator('main')).toContainText('Research in quantitative pharmacology and pharmacometrics');
    }
    if (route === '/tools/') {
      await expect(page.locator('#grad')).not.toContainText('specialist agent delegation');
      await expect(page.locator('#stats').getByRole('link', { name: 'Open Stat & Biologie' }))
        .toHaveAttribute('href', '/stats/');
      await expect(page.locator('#tacddi').getByRole('link', { name: 'Open TacDDI' }))
        .toHaveAttribute('href', 'https://tdmhub.shinyapps.io/TacDDI/');
      await expect(page.locator('#mipd').getByRole('link',{name:'Open standalone Shiny application'})).toHaveAttribute('href','https://tdmhub.shinyapps.io/MIPD_Engine/');
      await expect(page.locator('#misseddose').getByRole('link',{name:'Open MissedDose'})).toHaveAttribute('href','https://tdmhub.shinyapps.io/MissedDoseApp/');
      await expect(page.locator('#grad a')).toHaveCount(0);
      await expect(page.locator('#autonomous')).toContainText('under evaluation');
      const toolsGraph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
      expect(toolsGraph.map(x => x.name)).toEqual(['Multiomics', 'MIPD Engine']);
      await expect(page.locator('#stats')).toContainText('decision tree');
      await expect(page.locator('#stats')).toContainText('French');
      for (const app of toolsGraph) {
        expect(app.author['@id']).toBe(publicOrigin + '/#racym-berrah');
        expect(app.hasPart['@type']).toBe('SoftwareSourceCode');
      }
    }
    if (route === '/other-projects/') {
      await expect(page.getByRole('link', { name: 'Open Internat Pharma' })).toHaveAttribute('href', '/internat/');
      await expect(page.getByRole('link', { name: 'Open Stat & Biologie' })).toHaveAttribute('href', '/stats/');
    }
    const refs = await page.locator('a[href],img[src],script[src],link[rel="stylesheet"]').evaluateAll(nodes =>
      nodes.map(n => n.getAttribute('href') || n.getAttribute('src')));
    for (const href of refs) {
      const url = new URL(href, publicOrigin + route);
      if (url.origin !== publicOrigin || /^\/(internat|stats)(\/|$)/.test(url.pathname)) continue;
      // MultiOmics is mounted only after the portal + PMx artifact is assembled.
      // Its filesystem and browser acceptance are covered by multiomics-assembled-mount.spec.js.
      if (/^\/multiomics(\/|$)/.test(url.pathname)) continue;
      // Omics2PK has its own Pages deployment, qualified independently by the workflow.
      if (url.pathname === '/Omics2PK/') continue;
      const app = url.pathname.startsWith('/pharmacometrie/');
      const file = path.resolve(app ? 'build' : 'portal',
        '.' + (app ? url.pathname.slice('/pharmacometrie'.length) : url.pathname),
        url.pathname.endsWith('/') ? 'index.html' : '');
      await access(file);
      if (url.hash) {
        const html = await readFile(file, 'utf8');
        const exists = await page.evaluate(({ html, hash }) =>
          !!new DOMParser().parseFromString(html, 'text/html').getElementById(decodeURIComponent(hash.slice(1))),
          { html, hash: url.hash });
        expect(exists, href).toBe(true);
      }
    }
    for (const block of await page.locator('script[type="application/ld+json"]').allTextContents())
      expect(JSON.parse(block)['@context']).toBe('https://schema.org');
  }
  expect(errors).toEqual([]);
});

for (const [name, width, height] of [['mobile', 390, 844], ['narrow', 320, 640], ['desktop', 1440, 1000], ['wide', 1920, 1080]]) {
  for (const theme of ['light', 'dark']) {
    test(name + ' / ' + theme + ': readable layout and screenshot', async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: theme });
      for (const route of pages) {
        await page.goto(origin + route);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route).toBe(true);
        const nav = await page.locator('.nav-links > a, .nav-links > details > summary').evaluateAll(nodes => nodes.map(n => {
          const r = n.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom };
        }));
        for (let i = 0; i < nav.length; i++) for (let j = i + 1; j < nav.length; j++)
          expect(nav[i].l < nav[j].r && nav[i].r > nav[j].l && nav[i].t < nav[j].b && nav[i].b > nav[j].t).toBe(false);
      }
      await page.goto(origin + '/');
      expect(await page.locator('#explain-title').evaluate(e => e.getBoundingClientRect().top)).toBeLessThan(height);
      const image = page.locator('.communication-highlight-preview img');
      await image.scrollIntoViewIfNeeded();
      // The retained communication preview is lazy-loaded; wait for actual image decoding.
      await expect.poll(() => image.evaluate(i => i.complete && i.naturalWidth > 500), {timeout: 8000}).toBe(true);
      await page.screenshot({ path: 'test-results/portal-' + name + '-' + theme + '.png', fullPage: true });
    });
  }
}

test('keyboard navigation, persisted theme and system fallback', async ({ page }) => {
  await page.goto(origin + '/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  await page.locator('#theme').selectOption('dark');
  await page.goto(origin + '/tools/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#theme').selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.locator('#theme').selectOption('system');
  expect(await page.evaluate(() => localStorage.getItem('pk-theme'))).toBeNull();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
});

test('semantic publication metadata agrees with visible DOI citations', async ({ page }) => {
  await page.goto(origin + '/publications/');
  await expect(page.locator('#publications .publication')).toHaveCount(4);
  await expect(page.locator('#correspondence .publication')).toHaveCount(1);
  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
  for (const article of graph.filter(x => x['@type'] === 'ScholarlyArticle'))
    await expect(page.locator('.publication h3 a[href="' + article.url + '"]')).toHaveText(article.headline);
  await expect(page.locator('#albumin')).toContainText('contributed equally');
  await expect(page.locator('.publication .authors strong')).toHaveText(Array(5).fill('Berrah R'));
  await expect(page.locator('body')).not.toContainText('Manuscript under review');
});

test('legacy routes, aliases, 404 and sitemap', async ({ page, request }) => {
  for (const [from, to] of [['/research/', '/publications/'], ['/recherche/', '/publications/'], ['/demos/', '/tools/'],
    ['/pk/?lang=en#example', '/pharmacometrie/pk/?lang=en#example'],
    ['/playground/?lang=en', '/pharmacometrie/playground/?lang=en']]) {
    await page.goto(origin + from);
    await expect(page).toHaveURL(origin + to);
  }
  // MultiOmics is mounted into the final Pages artifact from its standalone repository.
  // Stats is also independently deployed at /stats/ and is therefore not a local
  // portal-preview filesystem dependency. Both links remain checked above.
  expect((await page.goto(origin + '/does-not-exist/')).status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  const xml = await (await request.get(origin + '/sitemap.xml')).text();
  const urls = await page.evaluate(xml => [...new DOMParser().parseFromString(xml, 'application/xml').querySelectorAll('loc')].map(n => n.textContent), xml);
  expect(urls.sort()).toEqual([...pages, '/ecosystem/', ...communicationPages, ...gamePages, ...multiomicsPages].map(p => publicOrigin + p).sort());
  for (const route of ['/pharmacometrie/', '/pharmacometrie/tdm/', '/pharmacometrie/pk/'])
    expect((await request.get(origin + route)).status()).toBe(200);
  const response = await request.get(origin + '/internat/', { maxRedirects: 0 });
  expect(response.status()).toBe(302);
  expect(response.headers().location).toBe(publicOrigin + '/internat/');
});

test('research details open with keyboard, retain sources and support direct links', async ({ page }) => {
  await page.goto(origin + '/publications/');
  const details = page.locator('details.research-detail');
  await expect(details).toHaveCount(9);
  await expect(page.locator('details.research-detail[open]')).toHaveCount(0);
  for (const detail of await details.all()) {
    const summary = detail.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(detail).toHaveAttribute('open', '');
    await expect(detail.locator('.detail-body')).toBeVisible();
    await expect(detail.locator('.detail-source')).toBeVisible();
    await page.keyboard.press('Space');
    await expect(detail).not.toHaveAttribute('open');
  }
  await page.goto(origin + '/publications/#tacddi-details');
  await expect(page.locator('#tacddi-details')).toHaveAttribute('open', '');
  await expect(page.locator('#tacddi-details')).toContainText('394 trough');
  await expect(page.locator('#tacddi-details h4').filter({ hasText: /^Abstract$/ })).toHaveCount(1);
  await expect(page.locator('.research-status')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Manuscript abstract');
  await page.goto(origin + '/publications/#missed-dose-details');
  await expect(page.locator('#missed-dose-details')).toHaveAttribute('open', '');
  await expect(page.locator('#missed-dose-details')).toContainText('97.7%');
  await expect(page.locator('#missed-dose-details h4').filter({ hasText: /^Abstract$/ })).toHaveCount(1);
  await expect(page.locator('#missed-dose-details')).toContainText('not 11 distinct active substances');
  await page.goto(origin + '/publications/#page-2025-details');
  await page.locator('#page-2025-details').getByRole('link', { name: 'Better Dosing Through Better Error' }).click();
  await expect(page.locator('#residual-error-details')).toHaveAttribute('open', '');
  const abstract = 'https://www.page-meeting.org/Abstracts/impact-of-residual-error-handling-on-model-informed-precision-dosing-and-auc-calculation-a-case-study-with-tacrolimus/';
  await expect(page.locator('a[href="' + abstract + '"]').filter({ hasText: 'Conference abstract' })).toHaveCount(1);
  await expect(page.getByText('Conference record', { exact: false })).toHaveCount(0);
  await expect(page.locator('a[href$=".pptx"],a[href$=".docx"],a[href$=".zip"],iframe,video')).toHaveCount(0);
});

test('communication library filters and opens the NetPK poster', async ({ page }) => {
  await page.goto(origin + '/communications/');
  await expect(page.locator('[data-communication]')).toHaveCount(3);
  await expect(page.locator('[data-communication]:visible')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: /NetPK: fusing published/ })).toBeVisible();
  await expect(page.getByText('Presented', { exact: true })).toHaveCount(3);

  await page.getByRole('button', { name: 'Posters', exact: true }).click();
  await expect(page.locator('[data-communication]:visible')).toHaveCount(2);
  await page.getByRole('button', { name: 'Oral presentations', exact: true }).click();
  await expect(page.locator('[data-communication]:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'All', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-communication]:visible')).toHaveCount(3);

  await page.getByRole('link', { name: /NetPK: fusing published/ }).first().click();
  await expect(page).toHaveURL(origin + '/communications/netpk-peprsn-2026/');
  await expect(page.locator('h1')).toContainText('NetPK');
  await expect(page.getByRole('link', { name: 'PDF', exact: true })).toHaveAttribute('href', /\.pdf$/);
  await expect(page.getByRole('link', { name: 'Slides / PPTX', exact: true })).toHaveAttribute('href', /\.pptx$/);
  await expect(page.locator('.communication-hero img')).toHaveAttribute('alt', /Preview of NetPK/);
  await expect(page.locator('.communication-detail > header')).toContainText('Presentation: 14 October 2026 · Event: 13–15 October 2026');
  const netpkJsonLd = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(netpkJsonLd.datePublished).toBe('2026-10-14');
  expect(netpkJsonLd.dateCreated).toBeUndefined();
  expect(netpkJsonLd.isPartOf).toMatchObject({ '@type': 'Event', startDate: '2026-10-13', endDate: '2026-10-15' });
  await page.goto(origin + '/communications/fr/netpk-peprsn-2026/');
  await expect(page.locator('.communication-detail > header')).toContainText('Présentation : 14 octobre 2026 · Événement : 13–15 octobre 2026');
  await expect(page.locator('body')).not.toContainText('Poster Residual.pptx');
});

test('talk and poster titles open their available detail records', async ({ page }) => {
  await page.goto(origin + '/publications/');
  await expect(page.getByRole('link', { name: /NetPK: fusing published/ })).toHaveAttribute('href', '/communications/netpk-peprsn-2026/');
  await expect(page.getByRole('link', { name: /Beyond.*Skip or Take/ }).first()).toHaveAttribute('href', '#missed-dose-details');
  await expect(page.getByRole('link', { name: /Toward autonomous pharmacometrics/ }).first()).toHaveAttribute('href', '#page-2026-details');
  await expect(page.getByRole('link', { name: /TacDDI: A precision dosing tool/ })).toHaveAttribute('href', '#tacddi-details');
  await expect(page.getByRole('link', { name: /Impact of Residual Error Handling.*Case Study with Tacrolimus/ })).toHaveAttribute('href', '#page-2025-details');
  await page.getByRole('link', { name: /Beyond.*Skip or Take/ }).first().click();
  await expect(page.locator('#missed-dose-details')).toHaveAttribute('open', '');
});

test('French communication interface retains original scientific titles', async ({ page }) => {
  await page.goto(origin + '/communications/fr/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('h1')).toHaveText('Communications scientifiques');
  await expect(page.locator('.site-header')).toContainText('Pharmacométrie');
  await expect(page.locator('.site-header')).toContainText('Publications & communications');
  await expect(page.locator('footer.site')).toContainText('Autres projets');
  await expect(page.locator('[data-communication][data-type="poster"] .status.presented').first()).toHaveText('Présenté');
  await expect(page.getByRole('button', { name: 'Toutes', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Toward autonomous pharmacometrics/ })).toBeVisible();
});

for (const width of [320, 1440]) {
  test('expanded abstracts fit at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(origin + '/publications/');
    for (const theme of ['light', 'dark']) {
      await page.locator('#theme').selectOption(theme);
      for (const summary of await page.locator('.research-detail > summary').all()) {
        const detail = summary.locator('..');
        if (!await detail.evaluate(node => node.open)) await summary.click();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      for (const body of await page.locator('.detail-body').all()) {
        await expect(body).toBeVisible();
        const bounds = await body.boundingBox();
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
      }
      await page.locator('#tacddi-details > summary').evaluate(node => node.scrollIntoView({ block: 'start' }));
      await page.screenshot({ path: 'test-results/publication-detail-' + width + '-' + theme + '.png' });
    }
  });
}

test('research abstracts remain readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(origin + '/publications/');
    for (const detail of await page.locator('.research-detail').all()) {
      await detail.locator('summary').click();
      await expect(detail.locator('.detail-body')).toBeVisible();
    }
  } finally { await context.close(); }
});

test('essential navigation works without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(origin + '/');
  const tools = page.getByTestId('portal-tools-menu');
  await tools.locator('summary').click();
  await expect(tools).toHaveAttribute('open','');
  await tools.getByRole('link', { name: 'All tools & projects', exact:true }).click();
  await expect(page.locator('h1')).toHaveText('Tools & Projects');
  await expect(page.locator('.theme-control')).toBeHidden();
  await context.close();
});

test('academic homepage separates research and platforms with accessible mobile ordering', async ({ page }) => {
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(origin+'/');
  const identity=page.getByTestId('home-identity'), pmx=page.getByTestId('home-pmx');
  const personal=page.getByTestId('home-personal'), apps=page.getByTestId('home-apps');
  const a=await identity.boundingBox(), b=await pmx.boundingBox(), c=await personal.boundingBox(), d=await apps.boundingBox();
  expect(a.x+a.width).toBeLessThan(b.x);
  expect(c.x+c.width).toBeLessThan(d.x);
  expect(Math.abs(c.y-d.y)).toBeLessThan(2);
  await expect(personal.locator(':scope > section')).toHaveCount(2);
  await expect(identity.getByTestId('portal-about-cv')).toHaveAttribute('href','/a-propos/');
  await expect(personal.getByRole('heading',{name:'Selected work'})).toBeVisible();
  await expect(personal.getByRole('heading',{name:'Recent communications'})).toBeVisible();
  await expect(apps.locator(':scope > section')).toHaveCount(1);
  await expect(apps.getByRole('heading',{name:'More tools & projects'})).toBeVisible();
  await expect(apps.getByRole('heading',{name:'Explore PMx Explain'})).toHaveCount(0);
  await expect(pmx.getByRole('link',{name:/All platforms/})).toHaveAttribute('href','#platforms');
  await expect(apps.getByRole('link',{name:/Stat & Biologie/})).toHaveAttribute('href','/stats/');
  await expect(apps.getByRole('link',{name:/Omics2PK/})).toHaveAttribute('href','https://rberrah.github.io/Omics2PK/');
  await page.setViewportSize({width:320,height:640});
  const mobileA=await identity.boundingBox(), mobileB=await pmx.boundingBox();
  expect(mobileA.y+mobileA.height).toBeLessThanOrEqual(mobileB.y+1);
  expect(await page.locator('#explain-title').evaluate(e=>e.getBoundingClientRect().top)).toBeLessThan(640);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

for(const width of [320,1440]) test('home ecosystem disclosure at '+width, async ({page}) => {
  await page.setViewportSize({width,height:800});
  await page.goto(origin+'/');
  const menu=page.getByTestId('portal-ecosystem-menu');
  const toggle=menu.locator('summary');
  await expect(toggle).toHaveText('Ecosystem');
  await expect(menu).not.toHaveAttribute('open','');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('open','');
  for(const [name,href] of [
    ['Ecosystem overview','/ecosystem/?lang=en'],
    ['PMx Explain','/pharmacometrie/?lang=en'],
    ['Omics Explain','/multiomics/?lang=en'],
    ['Stat & Biologie','/stats/'],
    ['Omics2PK','https://rberrah.github.io/Omics2PK/?lang=en'],
    ['PGx Explain','/pgx/?lang=en'],
    ['AIH Explain','/aih/?lang=en'],
    ['Bm Explain','/biomarkers/?lang=en']
  ]) await expect(menu.getByRole('link',{name:new RegExp('^'+name)})).toHaveAttribute('href',href);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
  await expect(menu.getByRole('link',{name:/^MIPD Engine/})).toHaveCount(0);
  const tools=page.getByTestId('portal-tools-menu');
  await tools.locator('summary').click();
  await expect(menu).not.toHaveAttribute('open','');
  await expect(tools).toHaveAttribute('open','');
  for(const [name,href] of [
    ['All tools & projects','/tools/'],
    ['MIPD Engine','/pharmacometrie/tdm/?lang=en'],
    ['MultiOmics','/multiomics/tool/?lang=en'],
    ['TacDDI','https://tdmhub.shinyapps.io/TacDDI/'],
    ['MissedDose','https://tdmhub.shinyapps.io/MissedDoseApp/']
  ]) await expect(tools.getByRole('link',{name:new RegExp('^'+name)})).toHaveAttribute('href',href);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
  await toggle.click();
  await expect(tools).not.toHaveAttribute('open','');
  await expect(menu).toHaveAttribute('open','');
  await menu.getByRole('link',{name:/^PMx Explain/}).focus();
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open','');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.locator('#identity').click();
  await expect(menu).not.toHaveAttribute('open','');
  await toggle.click();
  await menu.getByRole('link',{name:/^PMx Explain/}).click();
  await expect(page).toHaveURL(/\/pharmacometrie\/\?lang=en$/);
});
