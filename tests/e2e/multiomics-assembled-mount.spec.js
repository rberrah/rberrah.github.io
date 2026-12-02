import { test, expect } from '@playwright/test';

test('Canonical MultiOmics root mount coexists with portal and PMx', async ({ page }) => {
  for (const route of [
    '/', '/pharmacometrie/', '/multiomics/',
    '/multiomics/tool/', '/multiomics/learn/', '/multiomics/game/', '/multiomics/practice/', '/multiomics/demo/', '/multiomics/ecosystem/',
    '/multiomics/disciplines/', '/multiomics/resources/'
  ]) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), 'HTTP 200: ' + route).toBe(200);
    await expect(page.locator('body')).not.toBeEmpty();
  }
  await page.goto('/multiomics/tool/');
  await expect(page.getByTestId('multiomics-quick-demo')).toBeVisible();
  await page.goto('/multiomics/resources/');
  await expect(page.getByRole('heading', { name: /Retrouver les méthodes|Find methods/i })).toBeVisible();
  await page.goto('/multiomics/demo/');
  await expect(page.getByRole('heading', { name: /MultiOmics.*questionnaire.*sorties exactes|MultiOmics.*questionnaire.*exact outputs/i })).toBeVisible();
  await expect(page.getByTestId('guided-demo-exact-results')).toContainText('STAT1',{timeout:30000});
  await expect(page.getByTestId('guided-demo-methods')).toContainText('random-intercept-longitudinal-model');
  await expect(page.getByTestId('guided-demo-methods')).toContainText('lmerTest');
  await expect(page.getByTestId('guided-demo-interpretation')).toContainText(/Lire le contraste|Read the contrast/i);
  await expect(page.getByRole('heading',{name:/Interprétation scientifique du cas|Scientific interpretation of the case/i})).toBeVisible();
  await expect(page.getByRole('heading',{name:/Interprétation clinique \/ translationnelle|Clinical \/ translational interpretation/i})).toBeVisible();
  await expect(page.getByTestId('guided-demo-crossomics-explainer')).toContainText(/Exemple de sortie|Example output/i);
  await expect(page.getByTestId('guided-demo-crossomics-explainer')).toContainText(/Interprétation \/ utilité|Interpretation \/ utility/i);
  await expect(page.getByTestId('guided-demo-crossomics-small-n')).toContainText(/n=4 par groupe|n=4 per group/i);
  await expect(page.getByTestId('guided-demo-crossomics-small-n')).toContainText(/4! = 24/);
  await expect(page.getByTestId('guided-demo-crossomics-small-n')).toContainText(/±1/);
  await expect(page.getByTestId('guided-demo-crossomics-explainer')).toContainText(/ρcontrol|ρ contrôle|control ρ/i);
  await expect(page.getByTestId('guided-demo-crossomics-explainer')).toContainText(/Δρ/);
  await expect(page.getByTestId('guided-demo-crossomics-explainer')).toContainText(/n’est plus trié par \|Δρ\||not ranking by \|Δρ\|/i);
  await expect(page.getByTestId('guided-demo-crossomics-explainer')).toContainText(/non calculé|not computed/i);
  await expect(page.getByTestId('guided-demo-live-visualizations')).toBeVisible();
  await page.locator('.figure-switcher button').nth(2).click();
  await expect(page.getByTestId('multiomics-network-coverage')).toContainText(/variables métabolomiques appariées|metabolomics features mapped/i);
  await page.goto('/multiomics/ecosystem/');
  await expect(page.getByRole('heading', { name: /L’écosystème Explain|The Explain ecosystem/i })).toBeVisible();
});

test('Canonical /multiomics/ SvelteKit mount hydrates and computes from synthetic demo', async ({ page }) => {
  /** @type {string[]} */
  const jsErrors = [];
  page.on('pageerror', err => jsErrors.push(err.message));
  /** @type {string[]} */
  const failed = [];
  page.on('response', response => {
    if (response.url().startsWith('http://127.0.0.1:4183/') && response.status() >= 400)
      failed.push(response.url() + ': ' + response.status());
  });
  await page.goto('/multiomics/tool/');
  await page.waitForFunction(() => document.documentElement.dataset.pmxMultiomicsHydrated === 'true');
  const selectors = [
    'multiomics-quick-demo-rna',
    'multiomics-quick-demo-protein',
    'multiomics-quick-demo-metabolite'
  ];
  for (const selector of selectors) await expect(page.getByTestId(selector)).toBeVisible();
  await expect(page.getByTestId('multiomics-quick-demo')).toBeVisible();
  const positions = await Promise.all([...selectors.map(id => page.getByTestId(id)),
    page.getByTestId('multiomics-quick-demo')].map(x => x.boundingBox()));
  const [a, b, c, all] = positions;
  if (!a || !b || !c || !all) throw new Error('Missing one or more demo buttons');
  expect(Math.abs(a.y - b.y)).toBeLessThan(4);
  expect(Math.abs(b.y - c.y)).toBeLessThan(4);
  expect(all.y).toBeGreaterThan(a.y + a.height - 3);
  expect(all.width).toBeGreaterThan(a.width * 2.5);
  await page.getByTestId('multiomics-quick-demo-rna').click();
  await expect(page.getByTestId('multiomics-results')).toBeVisible({ timeout: 40_000 });
  expect(jsErrors).toEqual([]);
  expect(failed).toEqual([]);
});

test('Canonical MultiOmics URL is usable at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/multiomics/tool/');
  await page.waitForFunction(() => document.documentElement.dataset.pmxMultiomicsHydrated === 'true');
  const mini = page.getByTestId('multiomics-quick-demo-rna');
  const full = page.getByTestId('multiomics-quick-demo');
  await expect(mini).toBeVisible();
  await expect(full).toBeVisible();
  const a = await mini.boundingBox();
  const b = await full.boundingBox();
  if (!a || !b) throw new Error('Missing mobile quick-start control');
  expect(b.y).toBeGreaterThan(a.y + a.height - 3);
  expect(b.width).toBeGreaterThan(a.width * 2.5);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(12);
  await full.click();
  await expect(page.getByTestId('multiomics-results')).toBeVisible({ timeout: 40_000 });
});


test('Historical PMx MultiOmics URLs redirect to canonical routes and preserve query/hash', async ({ page }) => {
  for (const [from, to] of [
    ['/pharmacometrie/multiomics/', '/multiomics/'],
    ['/pharmacometrie/multiomics/tool/?lang=en#demo', '/multiomics/tool/?lang=en#demo'],
    ['/pharmacometrie/multiomics/learn/?lang=fr#methods', '/multiomics/learn/?lang=fr#methods']
  ]) {
    await page.goto(from);
    await expect(page).toHaveURL('http://127.0.0.1:4183' + to);
  }
});


test('Canonical MultiOmics navbar is ACTUALLY PMx dropdown UI with mO logo', async ({ page }) => {
  await page.goto('/multiomics/?lang=en');
  const header=page.getByTestId('site-header');
  await expect(header.locator('.mark')).toHaveText('mO');
  await expect(header.getByTestId('logo-link')).toHaveAttribute('href', '/multiomics/');
  for(const [id,en,fr] of [
    ['learn','Learn','Apprendre'],
    ['explore','Explore','Explorer'],
    ['analyze','Analyze','Analyser'],
    ['disciplines','Ecosystem','Écosystème'],
    ['resources','Resources','Ressources']
  ]) {
    const menu=header.getByTestId('goal-'+id);
    await expect(menu.locator('summary')).toHaveCount(1);
    await expect(menu.locator('summary')).toContainText(new RegExp(en+'|'+fr,'i'));
    await expect(menu).not.toHaveAttribute('open','');
  }
  await header.getByTestId('goal-learn').locator('summary').click();
  const learnMenu=header.getByTestId('goal-learn');
  expect(await learnMenu.locator('.goal-links a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-testid')))).toEqual(['nav-game','nav-learn','nav-practice']);
  await expect(learnMenu.getByTestId('nav-learn')).toHaveAttribute('href','/multiomics/learn/');
  await header.getByTestId('goal-explore').locator('summary').click();
  await expect(header.getByTestId('goal-explore').getByTestId('nav-demo')).toBeVisible();
  await expect(header.getByTestId('nav-demo')).toHaveAttribute('href','/multiomics/demo/');
  await header.getByTestId('goal-analyze').locator('summary').click();
  await expect(header.getByTestId('nav-tool')).toHaveAttribute('href','/multiomics/tool/');
  await expect(header.getByTestId('goal-analyze').locator('.goal-links a')).toHaveCount(1);
  await header.getByTestId('goal-disciplines').locator('summary').click();
  const destinations=['https://rberrah.github.io/ecosystem/?lang=en','https://rberrah.github.io/pharmacometrie/?lang=en','https://rberrah.github.io/multiomics/?lang=en','https://rberrah.github.io/stats/','https://rberrah.github.io/Omics2PK/?lang=en','https://rberrah.github.io/pgx/?lang=en','https://rberrah.github.io/aih/?lang=en','https://rberrah.github.io/biomarkers/?lang=en'];
  expect(await header.getByTestId('goal-disciplines').locator('.goal-links a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))).toEqual(destinations);
  await header.getByTestId('goal-resources').locator('summary').click();
  await expect(header.getByTestId('goal-disciplines')).not.toHaveAttribute('open','');
  await expect(header.getByTestId('nav-glossary')).toHaveAttribute('href','/multiomics/glossary/');
  await expect(header.getByTestId('nav-references')).toHaveAttribute('href','/multiomics/references/');
  await expect(header.getByTestId('nav-main-site')).toHaveAttribute('href','https://rberrah.github.io/');
  await page.keyboard.press('Escape');
  await expect(header.getByTestId('goal-resources')).not.toHaveAttribute('open','');
  await expect(header.getByTestId('goal-resources').locator('summary')).toBeFocused();

  await page.goto('/multiomics/ecosystem/?lang=fr');
  expect(await page.getByTestId('ecosystem-links').locator('a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))).toEqual(destinations.map(url=>url.replace('lang=en','lang=fr')));
  await expect(page.getByRole('link', { name: 'Voir l’écosystème' })).toHaveAttribute('href','https://rberrah.github.io/ecosystem/?lang=fr');
  await expect(page.getByRole('heading', { name:'Une application des omiques : Omics2PK' })).toBeVisible();
  await expect(page.getByRole('link', { name:'Cours Omics → PK/PD' })).toHaveAttribute('href','https://rberrah.github.io/pharmacometrie/domaines/?lang=fr');
  await page.goto('/multiomics/resources/');
  const mainSiteLink = page.getByTestId('resource-main-site');
  await expect(mainSiteLink).toHaveAttribute('href','https://rberrah.github.io/');
  await expect(mainSiteLink).toHaveAttribute('data-sveltekit-reload','');
  await mainSiteLink.click();
  await expect(page).toHaveURL('https://rberrah.github.io/');
  await expect(page.getByRole('heading',{name:/Racym Berrah/})).toBeVisible();
  await page.goto('/multiomics/glossary/');
  await expect(page.getByRole('heading',{name:/Glossaire des omiques|Omics glossary/})).toBeVisible();
  await page.goto('/multiomics/references/');
  await expect(page.getByRole('heading',{name:/Références scientifiques|Scientific references/})).toBeVisible();
  await expect(header.getByTestId('language-toggle')).toBeVisible();
  await expect(header.getByTestId('theme-toggle')).toBeVisible();
});

test('Assembled 320px navbar dropdowns preserve theme/locale and clean navigation',async({page})=>{
  await page.setViewportSize({width:320,height:720});
  await page.addInitScript(()=>{
    localStorage.setItem('pk-theme','dark');
    localStorage.setItem('pharmacometrie-language','en');
  });
  await page.goto('/multiomics/');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  const toggle=page.getByTestId('nav-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await page.getByTestId('goal-resources').locator('summary').click();
  await expect(page.getByTestId('nav-references')).toBeVisible();
  await page.getByTestId('nav-glossary').click();
  await expect(page).toHaveURL(/\/multiomics\/glossary\/$/);
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await toggle.click();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(12);
});

// The mounted artifact must be the same native application, not a PMx placeholder.
test('Assembled learning pages preserve data and language at 320px', async ({page}) => {
  await page.setViewportSize({width:320,height:720});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const response=await page.goto('/multiomics/practice/?lang=en');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading',{name:'Practice',exact:true})).toBeVisible();
  await expect(page.getByTestId('public-study-airway')).toBeVisible();
  await page.getByTestId('public-q-threshold').selectOption({label:'0.01'});
  await expect(page.getByTestId('public-discovery-count')).toContainText('2,940');
  await page.getByRole('button',{name:/Nutrimouse/}).click();
  await page.getByTestId('public-mouse-subset').selectOption('heldout');
  await expect(page.getByTestId('public-mouse-count')).toHaveText('10');
  const toggle=page.getByTestId('nav-toggle');
  await toggle.click();
  await page.getByTestId('language-toggle').getByRole('button',{name:'FR',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('lang','fr');
  await expect(page.getByTestId('public-mouse-count')).toHaveText('10');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
  await page.goto('/multiomics/practice/?lang=en');
  await expect(page.getByRole('heading',{name:'Practice',exact:true})).toBeVisible();
  await page.locator('main details').first().locator('summary').click();
  await expect(page.locator('main details').first()).toContainText('Four, not eight.');
  expect(errors).toEqual([]);
});

test('Assembled guided interpretation exercise uses real volcano and explicit batch simulation',async({page})=>{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto('/multiomics/practice/?lang=en');
  await page.getByRole('button',{name:/^Interpretation/}).click();
  await expect(page.getByTestId('mission-brief')).toContainText('Read a threshold');
  await page.getByTestId('public-q-threshold').selectOption({label:'0.01'});
  await page.getByRole('button',{name:'Fewer discoveries, without refitting'}).click();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page.getByTestId('airway-volcano')).toBeVisible();
  await page.getByTestId('volcano-effect').selectOption({label:'1'});
  await page.getByTestId('volcano-q').selectOption({label:'0.01'});
  await expect(page.getByTestId('volcano-selected')).toHaveText('884');
  await page.getByRole('button',{name:'In this contrast, estimated expression is higher under dexamethasone'}).click();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page.getByTestId('game-batch-lab')).toBeVisible();
  await expect(page.getByTestId('batch-difference')).toHaveText('2');
  await page.getByTestId('cross-batches').check();
  await expect(page.getByTestId('batch-difference')).toHaveText('0');
  await page.getByTestId('language-toggle').getByRole('button',{name:'FR',exact:true}).click();
  await expect(page.getByTestId('cross-batches')).toBeChecked();
  await expect(page.getByTestId('batch-identifiability')).toContainText('Comparaisons intra-lot possibles');
  expect(errors).toEqual([]);
});

// Native connected-case regressions, mounted at the canonical public URL.
test('Airway case carries thresholds and blocks invalid QC/model',async({page})=>{
  await page.goto('/multiomics/game/?lang=en');
  const next=page.getByTestId('airway-next');
  await next.click();
  await expect(next).toBeDisabled();
  await page.getByTestId('airway-repair').click();
  await next.click();
  await page.getByTestId('airway-unpaired').click();
  await expect(next).toBeDisabled();
  await page.getByTestId('airway-paired').click();
  await next.click();
  await page.getByTestId('volcano-q').selectOption({label:'0.01'});
  await page.getByTestId('volcano-effect').selectOption({label:'1'});
  await expect(page.getByTestId('volcano-selected')).toHaveText('884');
  await next.click();
  await expect(page.getByTestId('airway-stage')).toHaveText('Sensitivity and limitations');
  await next.click();
  await expect(page.getByTestId('airway-report-count')).toHaveText('884');
  await page.reload();
  await expect(page.getByTestId('airway-report-count')).toHaveText('884');
  await page.getByTestId('language-toggle').getByRole('button',{name:'FR',exact:true}).click();
  await expect(page.getByTestId('airway-report-count')).toHaveText('884');
  await page.getByRole('button',{name:'Recommencer',exact:true}).click();
  await expect(page.getByTestId('airway-stage')).toHaveText('Question et plan');
});
test('Airway interpretation is independently accessible and mobile',async({page})=>{
  await page.setViewportSize({width:320,height:720});
  await page.goto('/multiomics/game/?lang=en');
  await page.getByRole('button',{name:'Interpret results',exact:true}).click();
  await expect(page.getByTestId('airway-stage')).toHaveText('Analysis and results');
  await page.getByTestId('volcano-effect').selectOption({label:'2'});
  await page.getByTestId('airway-next').click();
  await page.getByTestId('airway-next').click();
  await expect(page.getByTestId('airway-report-count')).toHaveText('258');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('Nutrimouse connects measured pairs, frozen fit and held-out report',async({page},testInfo)=>{
 await page.goto('/multiomics/game/?lang=en');
 await page.getByRole('button',{name:'Full Nutrimouse study'}).click();
 const next=page.getByTestId('nutri-next');
 await next.click();await expect(next).toBeDisabled();
 await page.locator('[data-testid="nutrimouse-case"] input[type="checkbox"]').check();
 await next.click();await page.getByTestId('nutri-leak').click();await expect(next).toBeDisabled();
 await page.getByTestId('nutri-split').click();await next.click();await expect(page.getByTestId('nutri-stage')).toHaveText('Fit on training');
 await next.click();await expect(page.getByTestId('nutri-baseline')).toHaveText('0.497');await expect(page.getByTestId('nutri-model')).toHaveText('0.56');await expect(page.getByTestId('nutri-rmse-baseline')).toHaveText('0.907');await expect(page.getByTestId('nutri-rmse-model')).toHaveText('0.785');
 await expect(page.getByTestId('nutri-loss-workspace')).toBeVisible();
 await expect(page.getByTestId('nutri-loss-delta')).toHaveText('0.063');
 await expect(page.locator('[data-loss-row]')).toHaveCount(10);
 await page.evaluate(()=>document.fonts.ready);
 await page.getByTestId('nutri-loss-workspace').screenshot({path:testInfo.outputPath('nutrimouse-mae-desktop.png'),animations:'disabled'});
 await page.getByTestId('nutri-loss-rmse').click();
 await expect(page.getByTestId('nutri-loss-delta')).toHaveText('-0.122');
 await expect(page.getByTestId('nutri-loss-workspace')).toContainText('mean bar value is ΔMSE, not ΔRMSE');
 await page.getByTestId('nutri-loss-workspace').screenshot({path:testInfo.outputPath('nutrimouse-rmse-desktop.png'),animations:'disabled'});
 await page.getByTestId('nutri-loss-mae').click();
 await expect(page.getByTestId('nutri-loss-delta')).toHaveText('0.063');
 await page.setViewportSize({width:320,height:900});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 await page.getByTestId('nutri-loss-workspace').screenshot({path:testInfo.outputPath('nutrimouse-mae-mobile.png'),animations:'disabled'});
 await next.click();await expect(page.getByTestId('nutri-delta')).toHaveText('0.063');
 const menu=page.getByTestId('nav-toggle');await expect(menu).toBeVisible();
 if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();
 await expect(menu).toHaveAttribute('aria-expanded','true');
 await page.getByTestId('language-toggle').getByRole('button',{name:'FR',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('lang','fr');
 await expect(page.getByTestId('nutri-report')).toContainText('révisé rétrospectivement');
 await page.getByTestId('nutri-report').screenshot({path:testInfo.outputPath('nutrimouse-report-fr-mobile.png'),animations:'disabled'});
 await expect(page.getByTestId('nutri-stage')).toHaveText('Rapport scientifique');
 await page.reload();await page.getByRole('button',{name:'Étude Nutrimouse complète'}).click();await expect(page.getByTestId('nutri-stage')).toHaveText('Rapport scientifique');
});

for(const lang of ['fr','en'])test('Shared learning decisions and mirror navigation '+lang,async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/multiomics/practice/?lang='+lang+'#transversal');
 const learn=page.getByTestId('goal-learn');await learn.locator('summary').click();
 expect(await learn.locator('.goal-links a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-testid')))).toEqual(['nav-game','nav-learn','nav-practice']);
 await page.getByTestId('goal-explore').locator('summary').click();await expect(page.getByTestId('nav-demo')).toBeVisible();
 await page.getByTestId('goal-disciplines').locator('summary').click();await expect(page.getByTestId('nav-pgx')).toHaveAttribute('href','https://rberrah.github.io/pgx/?lang='+lang);
 await expect(page.getByTestId('nav-aih')).toHaveAttribute('href','https://rberrah.github.io/aih/?lang='+lang);
 await expect(page.getByTestId('nav-bm')).toHaveAttribute('href','https://rberrah.github.io/biomarkers/?lang='+lang);
 await page.keyboard.press('Escape');
 const block=page.getByTestId('transversal-interpretation');await expect(block).toBeVisible();
 for(const [id,index] of [['unit',1],['confounding',2],['validation',0]])await page.getByTestId('transversal-'+id).locator('input').nth(Number(index)).check();
 await expect(page.getByTestId('transversal-progress')).toContainText('3/3');
 await page.getByTestId('language-toggle').getByRole('button',{name:lang==='fr'?'EN':'FR',exact:true}).click();
 await expect(page.getByTestId('transversal-progress')).toContainText('3/3');
 await expect(block.locator('h2')).toContainText(lang==='fr'?'From omics to PK':'Des omiques à la PK');
 await block.getByRole('button',{name:/Restart|Recommencer/}).click();await expect(page.getByTestId('transversal-progress')).toContainText('0/3');
 await page.setViewportSize({width:320,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
