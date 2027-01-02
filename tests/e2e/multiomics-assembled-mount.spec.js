import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** @param {import('@playwright/test').Page|import('@playwright/test').Locator} root @param {import('@playwright/test').Locator} next */
async function solveMountedAirwayInteraction(root,next){
  await expect(next).toBeDisabled();
  await root.getByTestId('airway-estimand-interaction').click();await expect(next).toBeDisabled();
  await root.getByTestId('airway-estimand-equal').click();await expect(next).toBeDisabled();
  await root.getByTestId('airway-estimand-common').click();await expect(next).toBeDisabled();
  const q=(/** @type {string} */ id)=>root.getByTestId('airway-transfer-'+id);
  await expect(q('result')).toHaveCount(0);
  await q('prediction-different').click();await expect(q('result')).toBeVisible();
  await expect(q('result').locator('tbody tr').nth(1).locator('td')).toHaveText(['3','-1','1','-4']);
  await expect(next).toBeDisabled();
  await q('prediction-equal-effects').click();await expect(next).toBeDisabled();
  await q('prediction-same').click();await expect(next).toBeDisabled();
  await q('plan-current').click();await expect(q('design').locator('strong')).toHaveText(['8','8','8','0']);await expect(next).toBeDisabled();
  await q('plan-technical').click();await expect(q('design').locator('strong')).toHaveText(['16','8','8','0']);await expect(next).toBeDisabled();
  await q('plan-biological').click();await expect(q('design').locator('strong')).toHaveText(['16','16','8','8']);
}

/** Complete functional transfer only after the interaction/replication challenge. */
async function solveMountedAirwayFunction(root,next,review=false){
  const q=(/** @type {string} */ id)=>root.getByTestId('airway-function-'+id);
  await expect(root.getByTestId('airway-functional-transfer')).toBeVisible();
  await expect(next).toBeDisabled();
  await expect(q('contrast-treated-only')).toHaveCount(0);
  await q('protocol-rna').click();await expect(q('protocol-feedback')).toContainText(/transcri/);await expect(next).toBeDisabled();
  await q('protocol-protein').click();await expect(q('protocol-feedback')).toContainText(/causal/);await expect(next).toBeDisabled();
  await q('protocol-perturbation').click();
  await q('contrast-treated-only').click();await expect(q('contrast-feedback')).toContainText('+50');await expect(next).toBeDisabled();
  await q('contrast-reverse').click();await expect(q('contrast-feedback')).toContainText(/contraste.*positiv|contrast.*positive/);await expect(next).toBeDisabled();
  await q('contrast-interaction').click();await expect(q('contrast-feedback')).toContainText('+30');await expect(next).toBeDisabled();
  await q('interpretation-sole').click();await expect(q('interpretation-feedback')).toContainText('10');await expect(next).toBeDisabled();
  await q('interpretation-proof').click();await expect(next).toBeDisabled();
  await q('interpretation-contributes').click();await expect(q('interpretation-feedback')).toContainText('10');
  await expect(next)[review?'toBeEnabled':'toBeDisabled']();
  await q('protocol-rna').click();await expect(next).toBeDisabled();
  await expect(q('contrast-treated-only')).toHaveCount(0);
  await expect(q('interpretation-contributes')).toHaveCount(0);
  await q('protocol-perturbation').click();await expect(next).toBeDisabled();
  await q('contrast-interaction').click();await expect(next).toBeDisabled();
  await q('interpretation-contributes').click();await expect(next)[review?'toBeEnabled':'toBeDisabled']();
}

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
  await page.getByRole('button',{name:'Drug response',exact:true}).click();
  await next.click();
  await expect(next).toBeDisabled();
  await page.getByTestId('airway-inspect').click();
  const wrongSD=await page.getByTestId('airway-pair-sd').innerText();
  await page.getByTestId('airway-verify').click();
  await expect(page.getByTestId('airway-qc-result')).toContainText('2/4');
  await page.getByTestId('airway-map-0').selectOption('2');
  await page.getByTestId('airway-verify').click();
  await expect(page.getByTestId('airway-qc-result')).toContainText('1/4');
  await page.getByTestId('airway-register').click();
  await page.getByTestId('airway-map-0').selectOption('0');
  await page.getByTestId('airway-map-1').selectOption('1');
  await page.getByTestId('airway-verify').click();
  await expect(page.getByTestId('airway-qc-result')).toContainText('4/4');
  await expect(page.getByTestId('airway-pair-sd')).not.toHaveText(wrongSD);
  await expect(next).toBeDisabled();
  await page.getByTestId('airway-qc-mixed').click();
  await expect(page.getByTestId('airway-qc-feedback')).toContainText('4/4');
  await expect(next).toBeDisabled();
  await page.getByTestId('airway-qc-all-positive').click();
  await expect(next).toBeEnabled();
  await next.click();
  await page.getByTestId('airway-unpaired').click();
  await expect(next).toBeDisabled();
  const independent=await page.getByTestId('airway-descriptive-se').innerText();
  await page.getByTestId('airway-paired').click();
  await expect(page.getByTestId('airway-descriptive-se')).not.toHaveText(independent);
  await page.getByRole('button',{name:'No',exact:true}).click();
  await page.getByRole('button',{name:'Test',exact:true}).click();
  await expect(page.getByTestId('batch-difference')).toHaveText('2');
  await page.getByTestId('cross-batches').check();
  await expect(page.getByTestId('batch-difference')).toHaveText('0');
  await next.click();
  await page.getByTestId('airway-plan-q').selectOption({label:'0.01'});
  await page.getByTestId('airway-plan-effect').selectOption({label:'1'});
  await page.getByRole('button',{name:'More genes',exact:true}).click();
  await page.getByTestId('airway-lock').click();
  await expect(page.getByTestId('volcano-selected')).toHaveText('884');
  await page.getByTestId('volcano-q').selectOption({label:'0.05'});
  await expect(page.getByTestId('volcano-selected')).toHaveText('1,028');
  await next.click();
  await expect(page.getByTestId('airway-stage')).toHaveText('Sensitivity and limitations');
  await solveMountedAirwayInteraction(page,next);await solveMountedAirwayFunction(page,next);
  await page.getByTestId('airway-followup-cell').click();
  await expect(page.getByTestId('airway-followup-feedback')).toContainText('targets another question');
  await expect(next).toBeDisabled();
  await page.getByTestId('airway-followup-drug').click();
  await expect(page.getByTestId('airway-followup-feedback')).toContainText('directly addresses your uncertainty');
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page.getByTestId('airway-followup-report')).toContainText('Proposed experiment, not performed');
  await expect(page.getByTestId('airway-report-count')).toHaveText('884');
  await expect(page.getByTestId('airway-transfer-report')).toContainText('Initial choices revised');
  await expect(page.getByTestId('airway-function-report')).toContainText('+30');await expect(page.getByTestId('airway-function-report')).toContainText('First choices: Repeat the RNA assay · +50 · The candidate accounts for the entire response');
  await page.reload();
  await expect(page.getByTestId('airway-report-count')).toHaveText('884');
  await expect(page.getByTestId('airway-followup-report')).toContainText('Repeat the treated/control contrast on independent cultures');
  await expect(page.getByTestId('airway-transfer-report')).toContainText('Initial choices revised');
  await expect(page.getByTestId('airway-function-report')).toContainText('+30');await expect(page.getByTestId('airway-function-report')).toContainText('First choices: Repeat the RNA assay · +50 · The candidate accounts for the entire response');
  await page.getByTestId('language-toggle').getByRole('button',{name:'FR',exact:true}).click();
  await expect(page.getByTestId('airway-report-count')).toHaveText('884');
  await expect(page.getByTestId('airway-followup-report')).toContainText('Expérience proposée, non réalisée');
  await expect(page.getByTestId('airway-function-report')).toContainText('Premiers choix :');await expect(page.getByTestId('airway-function-report')).toContainText('+30');
  await page.getByRole('button',{name:'Recommencer',exact:true}).click();
  await expect(page.getByTestId('airway-stage')).toHaveText('Question et plan');
});
test('Airway interpretation is independently accessible and mobile',async({page})=>{
  await page.setViewportSize({width:320,height:720});
  await page.goto('/multiomics/game/?lang=en');
  await page.getByRole('button',{name:'Interpret results',exact:true}).click();
  await expect(page.getByTestId('airway-stage')).toHaveText('Analysis and results');
  await expect(page.getByTestId('airway-followup')).toHaveCount(0);
  await page.getByTestId('airway-plan-effect').selectOption({label:'2'});
  await page.getByRole('button',{name:'Fewer genes or the same',exact:true}).click();
  await page.getByTestId('airway-lock').click();
  await page.getByTestId('airway-next').click();
  await solveMountedAirwayInteraction(page,page.getByTestId('airway-next'));await solveMountedAirwayFunction(page,page.getByTestId('airway-next'),true);
  await page.getByTestId('airway-next').click();
  await expect(page.getByTestId('airway-report-count')).toHaveText('258');
  await expect(page.getByTestId('airway-transfer-report')).toContainText('Initial choices revised');
  await expect(page.getByTestId('airway-function-report')).toContainText('+30');await expect(page.getByTestId('airway-function-report')).toContainText('First choices: Repeat the RNA assay · +50 · The candidate accounts for the entire response');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('Nutrimouse connects measured pairs, frozen fit and held-out report',async({page},testInfo)=>{
 await page.goto('/multiomics/game/?lang=en');
 await page.getByRole('button',{name:'Full Nutrimouse study'}).click();
 const next=page.getByTestId('nutri-next');
 await expect(next).toBeDisabled();await page.getByRole('button',{name:'Added predictive information',exact:true}).click();await next.click();await expect(next).toBeDisabled();
 await page.getByTestId('nutri-position').click();await expect(page.getByTestId('nutri-join-matches')).toHaveText('0/30');await expect(next).toBeDisabled();const wrongR=await page.getByTestId('nutri-join-r').innerText();
 await page.getByTestId('nutri-id').click();await expect(page.getByTestId('nutri-join-matches')).toHaveText('30/30');await expect(page.getByTestId('nutri-join-r')).not.toHaveText(wrongR);
 await next.click();await page.getByTestId('nutri-leak').click();await expect(next).toBeDisabled();await expect(page.getByTestId('nutri-scale-n')).toHaveText('40');
 await page.getByTestId('nutri-split').click();await expect(page.getByTestId('nutri-scale-n')).toHaveText('30');await next.click();await expect(page.getByTestId('nutri-stage')).toHaveText('Fit on training');
 await expect(next).toBeDisabled();await expect(page.getByTestId('nutri-model')).toHaveCount(0);await page.getByTestId('nutri-predict-improve').click();await next.click();await expect(page.getByTestId('nutri-baseline')).toHaveText('0.497');await expect(page.getByTestId('nutri-model')).toHaveText('0.56');await expect(page.getByTestId('nutri-prediction-feedback')).toContainText('differs');await expect(page.getByTestId('nutri-rmse-baseline')).toHaveText('0.907');await expect(page.getByTestId('nutri-rmse-model')).toHaveText('0.785');
 await expect(page.getByTestId('nutri-loss-workspace')).toBeVisible();
 await expect(page.getByTestId('nutri-loss-delta')).toHaveText('0.063');await expect(page.locator('[data-loss-row]')).toHaveCount(10);
 await page.evaluate(()=>document.fonts.ready);
 await page.getByTestId('nutri-loss-workspace').screenshot({path:testInfo.outputPath('nutrimouse-mae-desktop.png'),animations:'disabled'});
 await page.getByTestId('nutri-loss-rmse').click();await expect(page.getByTestId('nutri-loss-delta')).toHaveText('-0.122');
 await expect(page.getByTestId('nutri-loss-workspace')).toContainText('mean bar value is ΔMSE, not ΔRMSE');
 await page.getByTestId('nutri-loss-workspace').screenshot({path:testInfo.outputPath('nutrimouse-rmse-desktop.png'),animations:'disabled'});
 await page.getByTestId('nutri-loss-mae').click();await expect(page.getByTestId('nutri-loss-delta')).toHaveText('0.063');
 await page.setViewportSize({width:320,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 await page.getByTestId('nutri-loss-workspace').screenshot({path:testInfo.outputPath('nutrimouse-mae-mobile.png'),animations:'disabled'});
 await expect(next).toBeDisabled();await expect(page.getByTestId('nutri-omit-range')).toHaveCount(0);await page.getByTestId('nutri-omit-reversal').click();await expect(next).toBeDisabled();await expect(page.getByTestId('nutri-omit-positive')).toHaveText('10/10');
 await page.getByTestId('nutri-omit-select').selectOption('40');await expect(page.getByTestId('nutri-omit-selected')).toContainText('0.01');
 await page.reload();await page.getByRole('button',{name:'Full Nutrimouse study'}).click();await expect(page.getByTestId('nutri-omit-reversal')).toHaveAttribute('aria-pressed','true');await expect(page.getByTestId('nutri-omit-select')).toHaveValue('40');
 await page.getByTestId('nutri-omit-stable').click();await page.getByTestId('nutri-omit-interpret-external').click();await expect(next).toBeDisabled();await expect(page.getByTestId('nutri-omit-interpret-feedback')).toContainText('previously examined holdout');
 await page.getByTestId('nutri-omit-interpret-local').click();await expect(next).toBeEnabled();await next.click();await expect(page.getByTestId('nutri-delta')).toHaveText('0.063');await expect(page.getByTestId('nutri-omit-report')).toContainText('reversal possible');
 // At 320px the shared language controls are inside the mobile menu.
 const menu=page.getByTestId('nav-toggle');await expect(menu).toBeVisible();
 if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();
 await expect(menu).toHaveAttribute('aria-expanded','true');
 await expect(page.getByTestId('language-toggle')).toBeVisible();
 await page.getByTestId('language-toggle').getByRole('button',{name:'FR',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('lang','fr');
 await expect(page.getByTestId('nutri-stage')).toHaveText('Rapport scientifique');
 await expect(page.getByTestId('nutri-report')).toContainText('révisé rétrospectivement');
 await page.getByTestId('nutri-report').screenshot({path:testInfo.outputPath('nutrimouse-report-fr-mobile.png'),animations:'disabled'});
 await page.reload();await page.getByRole('button',{name:'Étude Nutrimouse complète'}).click();await expect(page.getByTestId('nutri-stage')).toHaveText('Rapport scientifique');
});

/** @type {[number, string, string][]} */
const airwayEvidenceConfigs=[[320,'fr','dark'],[390,'en','light'],[1280,'en','dark'],[1280,'fr','light']];
for(const [width,lang,theme] of airwayEvidenceConfigs){
 test(`Airway interaction evidence ${width} ${lang} ${theme}`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.addInitScript(theme=>localStorage.setItem('pk-theme',theme),theme);
  await page.goto('/multiomics/game/?lang='+lang);
  const c=page.getByTestId('airway-case'),next=page.getByTestId('airway-next');
  const advance=async()=>{
   await expect(page.getByTestId('site-header')).toBeVisible();
   await next.click();const heading=page.getByTestId('airway-stage');await expect(heading).toBeFocused();
   await expect.poll(async()=>heading.evaluate(el=>{
    const rect=el.getBoundingClientRect(),header=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect();
    return rect.top>=Math.max(0,header?.bottom??0)-1&&rect.bottom<=window.innerHeight&&rect.top<window.innerHeight/2;
   })).toBe(true);
  };
  /** @param {string} name */
  const screenshot=async name=>{expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);await c.screenshot({path:`test-results/airway-pilot/${width}-${lang}-${theme}-${name}.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});};
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
  const map=c.getByTestId('airway-progress').locator('ol'),steps=map.locator('li');await expect(steps).toHaveCount(6);
  const names=lang==='fr'?['Question et plan','Contrôle des métadonnées','Choix du modèle','Analyse et résultats','Sensibilité et limites','Rapport scientifique']:['Question and design','Metadata audit','Model choice','Analysis and results','Sensitivity and limitations','Scientific report'];
  for(let i=0;i<6;i++){await expect(steps.nth(i).locator('.stage-label')).toBeVisible();await expect(steps.nth(i).locator('.stage-label')).toHaveText(names[i]);}
  await expect(map.locator('[aria-current=step]')).toHaveCount(1);await expect(steps.first()).toHaveAttribute('aria-current','step');
  await map.screenshot({path:`test-results/airway-pilot/${width}-${lang}-${theme}-mission-map.png`});
  await screenshot('01-mission');
  const missionHeight=await c.evaluate(e=>e.getBoundingClientRect().height);
  console.log(`Airway ${width} ${lang} ${theme} mission height ${missionHeight}`);
  if(width===320)expect(missionHeight).toBeLessThan(1600);
  const hypothesis=page.getByRole('button',{name:lang==='fr'?'Variation technique':'Technical variation',exact:true});
  await hypothesis.focus();await page.keyboard.press('Enter');await advance();
  await expect(page.getByTestId('airway-stage')).toBeFocused();
  // A focused heading is not sufficient: ensure it is actually visible below the sticky shell.
  await expect.poll(async()=>page.getByTestId('airway-stage').evaluate(el=>{
    const rect=el.getBoundingClientRect(), header=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect();
    return rect.top>=Math.max(0,header?.bottom??0)-1 && rect.bottom<=window.innerHeight && rect.top<window.innerHeight/2;
  })).toBe(true);
  await page.screenshot({path:`test-results/airway-pilot/${width}-${lang}-${theme}-viewport-metadata.png`});
  await page.getByTestId('airway-inspect').click();
  await screenshot('02-wrong-map');
  await page.getByTestId('airway-register').click();
  await page.getByTestId('airway-map-0').selectOption('0');
  await page.getByTestId('airway-verify').click();
  await expect(page.getByTestId('airway-qc-result')).toContainText('4/4');
  await expect(page.getByTestId('airway-qc-result')).not.toContainText(lang==='fr'?'un mauvais appariement peut sembler plus précis':'an incorrect assignment can appear more precise');
  await expect(c.getByTestId('airway-qc-feedback')).toBeHidden();
  await screenshot('03-correct-map');
  const mappingHeight=await c.evaluate(e=>e.getBoundingClientRect().height);
  console.log(`Airway ${width} ${lang} ${theme} corrected map height ${mappingHeight}`);
  await expect(next).toBeDisabled();
  await c.getByTestId('airway-qc-low-sd').click();await expect(next).toBeDisabled();
  await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'À réviser':'Revise your choice');
  await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'Un appariement incorrect peut donner une dispersion plus faible':'An incorrect assignment can yield lower spread');
  await screenshot('03a-qc-incorrect');
  await c.getByTestId('airway-qc-tracking').click();await expect(next).toBeEnabled();
  await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'Justifié':'Justified');
  await screenshot('03b-qc-decision');
  await page.reload();
  await expect(next).toBeEnabled();
  await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'Justifié':'Justified');
  await c.getByTestId('airway-qc-low-sd').click();
  await expect(next).toBeDisabled();
  await c.getByTestId('airway-qc-tracking').click();
  await expect(next).toBeEnabled();
  await advance();
  await page.getByTestId('airway-unpaired').click();await screenshot('04-model');
  await page.getByTestId('airway-paired').click();
  await c.getByRole('button',{name:lang==='fr'?'Non':'No',exact:true}).click();
  await c.getByRole('button',{name:lang==='fr'?'Tester':'Test',exact:true}).click();
  await screenshot('05-batch');await page.getByTestId('cross-batches').check();
  await advance();await screenshot('06-plan');
  await page.getByTestId('airway-plan-q').selectOption('0');
  await page.getByTestId('airway-plan-effect').selectOption('2');
  await c.getByRole('button',{name:lang==='fr'?'Plus de gènes':'More genes',exact:true}).click();
  await page.getByTestId('airway-lock').click();await screenshot('07-frozen');
  await advance();await solveMountedAirwayInteraction(c,next);await screenshot('08-sensitivity');await solveMountedAirwayFunction(c,next);await screenshot('08c-functional-transfer');
  await expect(next).toBeDisabled();
  await c.getByTestId('airway-followup-drug').click();
  await expect(next).toBeDisabled();
  await expect(c.getByTestId('airway-followup-feedback')).toContainText(lang==='fr'?'cible une autre question':'targets another question');
  await screenshot('08b-followup-alternative');
  const followup=c.getByTestId('airway-followup-technical');
  await followup.focus();await page.keyboard.press('Enter');
  await expect(next).toBeEnabled();
  await expect(c.getByTestId('airway-followup-feedback')).toContainText(lang==='fr'?'cible directement votre incertitude':'directly addresses your uncertainty');
  await advance();
  await expect(c.getByTestId('airway-followup-report')).toContainText(lang==='fr'?'Expérience proposée, non réalisée':'Proposed experiment, not performed');
  await expect(c.getByTestId('airway-function-report')).toContainText('+30');await expect(c.getByTestId('airway-function-report')).toContainText(lang==='fr'?'Premiers choix':'First choices');
  const report=c.getByTestId('airway-report'),rubric=report.getByTestId('airway-report-rubric');
  await expect(steps.last()).toHaveAttribute('aria-current','step');
  const discordance=report.getByTestId('airway-discordance-transfer'),pending=report.getByTestId('airway-synthesis-pending');
  const observed=report.getByTestId('airway-estimand-report');await expect(observed).toContainText(lang==='fr'?'Contraste commun ajusté':'Common contrast adjusted');
  await expect(pending).toBeVisible();await expect(report.locator('textarea')).toHaveCount(0);
  await discordance.getByRole('button',{name:lang==='fr'?'Rejeter le contraste ARN':'Discard the RNA contrast',exact:true}).click();
  await expect(discordance.getByRole('status')).toContainText(lang==='fr'?'les analytes sont distincts':'the analytes differ');await expect(pending).toBeVisible();
  await discordance.getByRole('button',{name:lang==='fr'?'Conclure à une absence de fonction':'Conclude absence of function',exact:true}).click();
  await expect(discordance.getByRole('status')).toContainText(lang==='fr'?'ne démontre pas une absence de fonction':'does not establish absence of function');await expect(report.locator('textarea')).toHaveCount(0);
  await discordance.screenshot({path:`test-results/airway-pilot/${width}-${lang}-${theme}-discordance-wrong.png`,animations:'disabled',style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  await page.reload();await expect(discordance.getByRole('button',{name:lang==='fr'?'Conclure à une absence de fonction':'Conclude absence of function',exact:true})).toHaveAttribute('aria-pressed','true');
  const revise=discordance.getByRole('button',{name:lang==='fr'?'Vérifier qualité, délai et appariement':'Check quality, timing and matching',exact:true});
  await revise.focus();await page.keyboard.press('Enter');await expect(revise).toHaveAttribute('aria-pressed','true');await expect(discordance.getByTestId('airway-discordance-revision')).toContainText(lang==='fr'?'oui':'yes');
  await expect(pending).toHaveCount(0);await expect(report.locator('textarea')).toBeVisible();
  await discordance.screenshot({path:`test-results/airway-pilot/${width}-${lang}-${theme}-discordance-correct.png`,animations:'disabled',style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  await report.locator('details summary').filter({hasText:lang==='fr'?'Comparer avec les éléments de référence':'Compare with reference interpretation'}).click();
  await expect(report).toContainText(lang==='fr'?'Rédigez d’abord':'Draft your interpretation first');
  await expect(rubric).toHaveCount(0);
  const draft=lang==='fr'?'Expression de CRISPLD2, pas de preuve clinique.':'CRISPLD2 expression, no clinical proof.';
  await report.locator('textarea').fill(draft);
  await expect(rubric).toBeVisible();await expect(rubric.locator('li')).toHaveCount(4);
  const labels=lang==='fr'?['Observation :','Interprétation :','Incertitude :','Validation :']:['Observation:','Interpretation:','Uncertainty:','Validation:'];
  for(let i=0;i<4;i++)await expect(rubric.locator('li').nth(i)).toContainText(labels[i]);
  await screenshot('09-report');await rubric.scrollIntoViewIfNeeded();
  await page.screenshot({path:`test-results/airway-pilot/${width}-${lang}-${theme}-viewport-rubric.png`,animations:'disabled'});
  await page.reload();await expect(report.locator('textarea')).toHaveValue(draft);await expect(revise).toHaveAttribute('aria-pressed','true');await expect(discordance.getByTestId('airway-discordance-revision')).toContainText(lang==='fr'?'oui':'yes');
  await report.locator('details summary').filter({hasText:lang==='fr'?'Comparer avec les éléments de référence':'Compare with reference interpretation'}).click();await expect(rubric).toBeVisible();
  await report.locator('textarea').fill('');await expect(rubric).toHaveCount(0);
 });
}

for(const [width,lang,theme] of airwayEvidenceConfigs){
 test(`Nutrimouse investigation evidence ${width} ${lang} ${theme}`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.addInitScript(theme=>localStorage.setItem('pk-theme',theme),theme);
  await page.goto('/multiomics/game/?lang='+lang);
  await page.getByRole('button',{name:lang==='fr'?'Étude Nutrimouse complète':'Full Nutrimouse study',exact:true}).click();
  const c=page.getByTestId('nutrimouse-case'),next=page.getByTestId('nutri-next'),stage=page.getByTestId('nutri-stage');
  /** @param {string} name */
  const capture=async name=>{
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
   console.log(`Nutrimouse ${width} ${lang} ${theme} ${name} height ${await c.evaluate(e=>e.getBoundingClientRect().height)}`);
   await c.screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-${name}.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  };
  /** @param {string} name */
  const advance=async name=>{
   await next.click();await expect(stage).toBeFocused();
   await expect.poll(async()=>stage.evaluate(el=>{
    const rect=el.getBoundingClientRect(),header=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect();
    return rect.top>=Math.max(0,header?.bottom??0)-1&&rect.bottom<=window.innerHeight&&rect.top<window.innerHeight/2;
   })).toBe(true);
   if(name==='join'||name==='report')await page.screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-viewport-${name}.png`});
  };
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
  await capture('01-mission');
  await expect(next).toBeDisabled();
  const hypothesis=c.getByRole('button',{name:lang==='fr'?'Association liée au régime ou au génotype':'Association driven by diet or genotype',exact:true});
  await hypothesis.focus();await page.keyboard.press('Enter');await advance('join');
  await page.getByTestId('nutri-position').click();await expect(page.getByTestId('nutri-join-matches')).toHaveText('0/30');
  await expect(next).toBeDisabled();await capture('02-wrong-join');
  await page.getByTestId('nutri-id').click();await expect(page.getByTestId('nutri-join-matches')).toHaveText('30/30');
  await capture('03-verified-join');await advance('split');
  await page.getByTestId('nutri-leak').click();await expect(page.getByTestId('nutri-scale-n')).toHaveText('40');await expect(next).toBeDisabled();
  await expect(page.getByTestId('nutri-model')).toHaveCount(0);await capture('04-global-scale');
  await page.getByTestId('nutri-split').click();await expect(page.getByTestId('nutri-scale-n')).toHaveText('30');await capture('05-train-scale');await advance('fit');
  await expect(next).toBeDisabled();await expect(page.getByTestId('nutri-model')).toHaveCount(0);
  await page.getByTestId(lang==='fr'?'nutri-predict-worse':'nutri-predict-improve').click();await capture('06-prediction');await advance('holdout');
  await expect(page.getByTestId('nutri-prediction-feedback')).toContainText(lang==='fr'?'correspond':'differs');
  await expect(page.getByTestId('nutri-loss-delta')).toHaveText(lang==='fr'?'0,063':'0.063');
  await capture('07-mae');await page.getByTestId('nutri-loss-rmse').click();
  await expect(page.getByTestId('nutri-loss-delta')).toHaveText(lang==='fr'?'-0,122':'-0.122');await capture('08-rmse');
  const predictions=c.getByTestId('nutri-individual-predictions');
  await predictions.locator(':scope > summary').click();
  if(width<=600){
   const rows=predictions.locator('.animal-record');
   await expect(rows).toHaveCount(10);await rows.first().locator('summary').click();
   await expect(rows.first().locator('dd')).toHaveCount(4);await expect(rows.first().locator('dd').first()).toBeVisible();
   expect(await rows.first().locator('dl>div').evaluateAll(elements=>elements.every(el=>{
    const dt=el.querySelector('dt')?.getBoundingClientRect(),dd=el.querySelector('dd')?.getBoundingClientRect();
    return !!dt&&!!dd&&dt.right<=dd.left+1;
   }))).toBe(true);
  }else await expect(predictions.locator('tbody tr')).toHaveCount(10);
  await capture('09-individual-predictions');
  await predictions.locator(':scope > summary').click();
  const losses=c.getByTestId('nutri-individual-losses');await losses.locator(':scope > summary').click();
  if(width<=600){
   await expect(losses.locator('.animal-record')).toHaveCount(10);
   await losses.locator('.animal-record').first().locator('summary').click();
   await expect(losses.locator('.animal-record').first().locator('dd').first()).toBeVisible();
  }else await expect(losses.locator('tbody tr')).toHaveCount(10);
  await capture('09b-individual-losses');await expect(next).toBeDisabled();await c.getByTestId('nutri-omit-reversal').click();await expect(next).toBeDisabled();await expect(c.getByTestId('nutri-omit-positive')).toHaveText('10/10');
  await c.getByTestId('nutri-omit-select').selectOption('36');await expect(c.getByTestId('nutri-omit-selected')).toContainText(lang==='fr'?'0,141':'0.141');
  await c.getByTestId('nutri-omit-select').selectOption('40');await expect(c.getByTestId('nutri-omit-selected')).toContainText(lang==='fr'?'0,01':'0.01');
  await c.getByTestId('nutri-omission').locator('details summary').click();await expect(c.locator('[data-omit-row]')).toHaveCount(10);
  await c.getByTestId('nutri-omission').screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-omission-wrong.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  await c.getByTestId('nutri-omit-stable').click();await c.getByTestId('nutri-omit-interpret-exclude').click();await expect(next).toBeDisabled();
  await c.getByTestId('nutri-omit-interpret-local').click();await expect(next).toBeEnabled();await c.getByTestId('nutri-omission').screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-omission-correct.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});await advance('report');
  await expect(c.getByTestId('nutri-omit-report')).toContainText(lang==='fr'?'exclusion après inspection':'exclusion after inspection');
  await c.locator('.report summary').click();await expect(c.locator('.report')).toContainText(lang==='fr'?'Rédigez d’abord':'Draft your conclusion first');
  await c.locator('textarea').fill(lang==='fr'?'La MAE augmente et la RMSE diminue. Il faut une cohorte indépendante.':'MAE increases, RMSE decreases. An independent cohort is needed.');
  await capture('10-report');
  const transfer=c.getByTestId('nutri-diet-transfer'),openTransfer=c.getByTestId('nutri-diet-details').locator('summary');
  await openTransfer.click();await transfer.getByTestId('nutri-diet-independent').click();
  await expect(transfer.getByTestId('nutri-diet-feedback')).toContainText(lang==='fr'?'rompent les paires':'break mouse-level pairing');
  await expect(transfer.getByTestId('nutri-diet-counts')).toHaveCount(0);
  await transfer.getByTestId('nutri-diet-reuse').click();await expect(transfer.getByTestId('nutri-diet-feedback')).toContainText('30/10');
  await transfer.getByTestId('nutri-diet-diet').click();await expect(transfer.getByTestId('nutri-diet-counts')).toContainText('32');await expect(transfer.getByTestId('nutri-diet-counts')).toContainText('8');
  const groups=transfer.locator('[data-diet-group]');await expect(groups).toHaveCount(5);await expect(transfer.locator('[data-mouse-dot]')).toHaveCount(40);await expect(transfer.locator('[data-fit="yes"]')).toHaveCount(0);
  await transfer.getByTestId('nutri-pre-all').click();await expect(transfer.getByTestId('nutri-pre-feedback')).toContainText('40');await expect(transfer.locator('[data-fit="yes"]')).toHaveCount(5);await expect(transfer.getByTestId('nutri-diet-report')).toHaveCount(0);
  await transfer.getByTestId('nutri-pre-test').click();await expect(transfer.getByTestId('nutri-pre-feedback')).toContainText('8');await expect(transfer.locator('[data-fit="yes"]')).toHaveCount(1);await expect(transfer.locator('[data-diet-group="5"]')).toHaveAttribute('data-fit','yes');await expect(transfer.getByTestId('nutri-diet-report')).toHaveCount(0);
  await transfer.screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-diet-wrong.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  await transfer.getByTestId('nutri-pre-train').click();await expect(transfer.locator('[data-fit="yes"]')).toHaveCount(4);await expect(transfer.locator('[data-diet-group="5"]')).toHaveAttribute('data-fit','no');const report=transfer.getByTestId('nutri-diet-report');await expect(report).toContainText(lang==='fr'?'Ajuster sur les 40 souris':'Fit on all 40 mice');
  await expect(report).toContainText(lang==='fr'?'Séparer les blocs indépendamment':'Split blocks independently');await expect(report).toContainText(lang==='fr'?'Aucun score prédictif calculé':'No predictive score computed');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
  await transfer.screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-diet-correct.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  await page.reload();
  await page.getByRole('button',{name:lang==='fr'?'Étude Nutrimouse complète':'Full Nutrimouse study',exact:true}).click();
  await expect(c.locator('textarea')).not.toHaveValue('');
  await openTransfer.click();await expect(report).toBeVisible();await expect(transfer.getByTestId('nutri-pre-train')).toHaveAttribute('aria-pressed','true');
  await transfer.getByTestId('nutri-diet-reuse').click();await expect(report).toHaveCount(0);await transfer.getByTestId('nutri-diet-diet').click();await expect(report).toHaveCount(0);
  await transfer.getByTestId('nutri-diet-reset').click();await expect(transfer.getByTestId('nutri-diet-counts')).toHaveCount(0);
  // Continue from the actual completed regression learner journey, without seeding integration state.
  await page.getByTestId('nutri-open-integration').click();
  const mult=page.getByTestId('nutri-integration'),heading=page.getByTestId('nutri-integration-stage');
  const advanceIntegration=async name=>{
   await page.getByTestId('nutri-integration-next').focus();
   await page.keyboard.press('Enter');
   await expect(heading).toBeFocused();
   await expect.poll(()=>heading.evaluate(el=>{
    const rect=el.getBoundingClientRect(),header=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect();
    return rect.top>=Math.max(0,header?.bottom??0)-1&&rect.bottom<=innerHeight+1;
   })).toBe(true);
   await page.screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-cumulative-${name}.png`,animations:'disabled'});
  };
  await expect(page.getByTestId('nutri-d-lock')).toBeDisabled();
  await page.getByTestId('nutri-d-predict-tie').click();
  await page.getByTestId('nutri-d-lock').click();
  await expect(page.getByTestId('nutri-integration-next')).toBeDisabled();
  for(const arm of ['rna','lipid','broken'])await page.getByTestId('nutri-d-arm-'+arm).click();
  await expect(page.getByTestId('nutri-d-feedback')).toContainText(lang==='fr'?'correspond':'matches');
  await advanceIntegration('mofa');
  await expect(page.getByTestId('nutri-m-lock')).toBeDisabled();
  await page.getByTestId('nutri-m-predict-persist').click();
  await page.getByTestId('nutri-m-lock').click();
  await page.getByTestId('nutri-m-arm-broken').click();
  await expect(page.getByTestId('nutri-m-feedback')).toContainText(lang==='fr'?'compatible':'agrees');
  await expect(page.getByTestId('nutri-integration-next')).toBeDisabled();
  await page.getByTestId('nutri-m-arm-scaled').click();
  await advanceIntegration('synthesis');
  await page.getByTestId('nutri-integration-conclusion').fill('No demonstrated robust synergy; independent cohort.');
  await mult.locator('details summary').click();
  await expect(mult).toContainText(lang==='fr'?'Aucun de ces résultats':'None demonstrates');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
  const violations=(await new AxeBuilder({page}).include('[data-testid="nutri-integration"]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations;
  expect(violations).toEqual([]);
 });
}

for(const [width,lang,theme] of airwayEvidenceConfigs){
 test(`Nutrimouse native multivariate replay ${width} ${lang} ${theme}`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.addInitScript(({theme})=>{localStorage.setItem('pk-theme',theme);localStorage.setItem('mo-nutrimouse-case-v2',JSON.stringify({step:5,hypothesis:'added',join:'id',split:'animal',prediction:'improve',omitPrediction:'stable',omitFirst:'stable',omitInterpretation:'local',omitInterpretationFirst:'local',conclusion:'MAE and RMSE disagree.'}));},{theme});
  await page.goto('/multiomics/game/?lang='+lang+'&case=nutrimouse');
  await page.getByTestId('nutri-open-integration').click();
  const c=page.getByTestId('nutri-integration');
  /** @param {string} name */
  const capture=async name=>{
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
   const violations=(await new AxeBuilder({page}).include('[data-testid="nutri-integration"]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze()).violations;
   expect(violations,name+' accessibility').toEqual([]);
   await page.getByTestId('nutri-integration-stage').scrollIntoViewIfNeeded();
   await page.screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-native-${name}-viewport.png`,animations:'disabled'});
   await c.screenshot({path:`test-results/nutrimouse-pilot/${width}-${lang}-${theme}-native-${name}.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  };
  await expect(page.getByTestId('nutri-d-ber')).toHaveCount(0);await capture('01-predict');
  await page.getByTestId('nutri-d-predict-gain').click();await page.getByTestId('nutri-d-lock').click();
  await page.getByTestId('nutri-d-arm-rna').click();await expect(page.getByTestId('nutri-d-ber')).toHaveText('5 %');
  await page.getByTestId('nutri-d-arm-lipid').click();await expect(page.getByTestId('nutri-integration-next')).toBeDisabled();
  await page.getByTestId('nutri-d-arm-broken').click();await expect(page.getByTestId('nutri-d-ber')).toHaveText('10 %');await expect(page.getByTestId('nutri-d-delta')).toHaveText('5 pp');
  await capture('02-ablation');await page.getByTestId('nutri-integration-next').click();
  await expect(page.getByTestId('nutri-m-geno')).toHaveCount(0);await capture('03-mofa-predict');
  await page.getByTestId('nutri-m-predict-vanish').click();await page.getByTestId('nutri-m-lock').click();
  await page.getByTestId('nutri-m-arm-broken').click();await expect(page.getByTestId('nutri-m-geno')).toHaveText(lang==='fr'?'55,68 %':'55.68 %');await capture('04-broken');
  await page.getByTestId('nutri-m-arm-scaled').click();await expect(page.getByTestId('nutri-m-geno')).toHaveText(lang==='fr'?'93,59 %':'93.59 %');await capture('05-scaled');
  await page.getByTestId('nutri-integration-next').click();await c.locator('details summary').click();await expect(c).toContainText(lang==='fr'?'Rédigez d’abord':'Draft your synthesis first');
  await page.getByTestId('nutri-integration-conclusion').fill('No robust synergy; independent cohort.');await capture('06-synthesis');
 });
}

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

// Mounted parity with the exact source Tools suite plus export evidence.
/** @type {Array<['fr'|'en', number]>} */
const objectiveConfigurations = [['fr',320],['en',390],['fr',1440],['en',1440]];
for(const [lang,width] of objectiveConfigurations){
 test('Mounted Omics tool question-specific guidance '+lang+' '+width,async({page},info)=>{
  await page.setViewportSize({width,height:900});
  /** @type {string[]} */
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const response=await page.goto('/multiomics/tool/?lang='+lang);expect(response?.ok()).toBe(true);
  await page.waitForFunction(()=>document.documentElement.dataset.pmxMultiomicsHydrated==='true');
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  const objective=page.getByLabel(lang==='fr'?'Objectif principal':'Main objective',{exact:true});
  const guidance=page.getByTestId('multiomics-objective-guidance');
  const phrases={
   fr:[['explore','ACP mono-omique','ne démontre ni différence statistique'],['groups','Contrastes adaptés','ne supprime pas la confusion'],['outcome','Association','ni un effet causal'],['time','Analyse longitudinale','ne sont pas indépendantes']],
   en:[['explore','Single-layer PCA','neither a statistical difference'],['groups','Contrasts appropriate','does not remove confounding'],['outcome','Association','or a causal effect'],['time','Design-aware longitudinal','are not independent']]
  };
  for(const [key,title,limit] of phrases[lang]){
   await objective.focus();await expect(objective).toBeFocused();
   await objective.selectOption(key);
   await expect(guidance).toBeVisible();
   await expect(guidance.locator('strong')).toContainText(title);
   await expect(guidance).toContainText(limit);
   await expect(guidance).toContainText(lang==='fr'?'la méthode réellement disponible dépend':'the available method depends');
   await expect(guidance).toHaveAttribute('aria-live','polite');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
   await guidance.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await page.screenshot({path:info.outputPath('objective-'+key+'.png'),animations:'disabled'});
  }
  const audit=await new AxeBuilder({page}).include('[data-testid=multiomics-objective-guidance]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(audit.violations.map(v=>v.id)).toEqual([]);
  await guidance.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('objective-guidance.png'),animations:'disabled'});
  expect(errors).toEqual([]);
 });
}

for(const [lang,width] of objectiveConfigurations){
 test('Mounted Omics export scope and privacy '+lang+' '+width,async({page},info)=>{
  await page.setViewportSize({width,height:900});
  /** @type {string[]} */
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('/multiomics/tool/?lang='+lang);
  await page.waitForFunction(()=>document.documentElement.dataset.pmxMultiomicsHydrated==='true');
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await page.getByTestId('multiomics-quick-demo-rna').click();
  await expect(page.getByTestId('multiomics-results')).toBeVisible({timeout:40000});
  const scope=page.getByTestId('multiomics-export-scope'),privacy=page.getByTestId('multiomics-export-privacy'),download=page.getByTestId('multiomics-research-bundle-download');
  await expect(scope).toContainText(lang==='fr'?'ne suffit pas à valider':'does not by itself validate');
  await expect(privacy).toContainText(lang==='fr'?'données individuelles et des identifiants':'individual data and identifiers');
  for(const [name,note] of [['scope',scope],['privacy',privacy]]){
   await expect(note).toBeVisible();
   await note.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   const box=await note.boundingBox();expect(box).not.toBeNull();
   expect(box.x).toBeGreaterThanOrEqual(-1);expect(box.x+box.width).toBeLessThanOrEqual(width+1);
   expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(901);
   const audit=await new AxeBuilder({page}).include('[data-testid=multiomics-export-'+name+']').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
   expect(audit.violations.map(v=>v.id)).toEqual([]);
   await page.screenshot({path:info.outputPath('export-'+name+'.png'),animations:'disabled'});
  }
  await download.focus();await expect(download).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
  expect(errors).toEqual([]);
 });
}

for(const [lang,width] of objectiveConfigurations){
 test('Linked standalone Omics2PK protocol correction and paired error recovery '+lang+' '+width,async({page},info)=>{
  await page.setViewportSize({width,height:900});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  // Omics2PK is independently deployed; the assembled portal only links to it.
  await page.goto('/multiomics/ecosystem/?lang='+lang);
  const origin='https://rberrah.github.io/Omics2PK/';
  const destination=origin+'?lang='+lang;
  await expect(page.getByTestId('ecosystem-links').locator('a[href="'+destination+'"]')).toBeVisible();
  const response=await page.goto(origin+'analyze/?lang='+lang+'#study-design');
  expect(response?.ok()).toBe(true);
  const tool=page.getByTestId('study-design-tool'),status=tool.locator('[data-design-status]'),actions=tool.locator('[data-design-actions]'),scenario=tool.locator('[data-design-scenario]');
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await tool.locator('[data-design-example]').click();
  await expect(scenario).toBeVisible();
  expect(await actions.locator('li').evaluateAll(els=>els.map(el=>el.dataset.designAction))).toEqual(['baseline','leakage','evaluation','alignment']);
  for(const id of ['baseline','leakage','evaluation'])await tool.locator('[data-design-answer='+id+']').selectOption('yes');
  await expect(status).toContainText(/Informations manquantes|Information is missing/);
  expect(await actions.locator('li').evaluateAll(els=>els.map(el=>el.dataset.designAction))).toEqual(['alignment']);
  for(const answer of await tool.locator('[data-design-answer]').all())await answer.selectOption('yes');
  await expect(status).toContainText(/ni validité du modèle ni gain prédictif|neither model validity nor predictive gain/);
  await status.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('protocol-corrected.png'),animations:'disabled'});
  expect((await new AxeBuilder({page}).include('[data-testid=study-design-tool]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations).toEqual([]);
  await tool.locator('[data-design-reset]').click();
  await expect(scenario).toBeHidden();
  await expect(actions.locator('li')).toHaveCount(6);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
  const practiceResponse=await page.goto(origin+'practice/?lang='+lang);
  expect(practiceResponse?.ok()).toBe(true);
  const section=page.locator('[data-practice-case="paired-gain"]'),input=section.locator('[data-paired-answer]'),check=section.locator('[data-paired-check]');
  await expect(check).toBeEnabled();
  expect(await section.locator('table.paired-errors tbody tr').evaluateAll(rows=>rows.map(r=>[Number(r.dataset.pairClinical),Number(r.dataset.pairAugmented)]))).toEqual([[8,3],[2,5],[6,4],[4,6]]);
  await input.fill('0.5');await check.click();
  await expect(section.locator('[data-paired-result=sign]')).toBeVisible();
  await input.fill('−0,5');await input.press('Enter');
  await expect(section.locator('[data-paired-result=correct]')).toBeVisible();
  await section.locator('[data-practice-choice=universal]').click();
  await expect(section.locator('[data-practice-feedback=universal]')).toContainText(/personnes B et D|participants B and D/);
  await section.locator('[data-practice-choice=bounded]').focus();await page.keyboard.press('Enter');
  await expect(section.locator('[data-practice-feedback=bounded]')).toContainText(/−0,5 unité fictive|−0.5 fictional units/);
  await section.locator('[data-practice-feedback=bounded]').scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('paired-recovery.png'),animations:'disabled'});
  expect((await new AxeBuilder({page}).include('[data-practice-case=paired-gain]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2)).toBe(true);
  await section.locator('[data-practice-reset]').click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  expect(errors).toEqual([]);
 });
}


for(const lang of ['fr','en'])test('Airway cell QC choice and downstream recovery '+lang,async({page})=>{
 await page.setViewportSize({width:lang==='fr'?320:390,height:900});
 await page.goto('/multiomics/game/?lang='+lang);
 const c=page.getByTestId('airway-case'),next=c.getByTestId('airway-next');
 await c.getByRole('button',{name:lang==='fr'?'Différences entre lignées':'Differences between cell lines',exact:true}).click();
 await next.click();
 const context=c.getByTestId('airway-qc-context');await expect(context).toHaveCount(0);
 await c.getByTestId('airway-inspect').click();
 await expect(context).toContainText(lang==='fr'?'comparer les amplitudes entre lignées':'comparing magnitudes across cell lines');
 await expect(c.getByTestId('airway-qc-feedback')).toHaveCount(0);
 await context.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await expect.poll(()=>context.evaluate(el=>{const r=el.getBoundingClientRect(),h=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect();return r.top>=Math.max(0,h?.bottom??0)-1&&r.bottom<=innerHeight&&r.left>=-1&&r.right<=innerWidth+1;})).toBe(true);
 await page.screenshot({path:`test-results/airway-pilot/cell-${lang}-qc-context-viewport.png`,animations:'disabled'});
 await c.getByTestId('airway-map-0').selectOption('0');await c.getByTestId('airway-verify').click();
 await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toBeHidden();
 await c.getByTestId('airway-qc-interaction').focus();
 await expect(c.getByTestId('airway-qc-interaction')).toBeFocused();
 await page.keyboard.press('Enter');await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'saturé':'saturated');
 await c.screenshot({path:`test-results/airway-pilot/cell-${lang}-qc-incorrect.png`,animations:'disabled'});
 await c.getByTestId('airway-qc-vary').click();await expect(next).toBeEnabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'Justifié':'Justified');
 await c.screenshot({path:`test-results/airway-pilot/cell-${lang}-qc-corrected.png`,animations:'disabled'});
 await page.reload();await expect(next).toBeEnabled();
 await c.getByTestId('airway-qc-interaction').click();await expect(next).toBeDisabled();
 await page.reload();await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'saturé':'saturated');
 await c.getByTestId('airway-qc-vary').click();await expect(next).toBeEnabled();await next.click();
 await c.getByTestId('airway-paired').click();await expect(next).toBeEnabled();
 await c.getByTestId('airway-back').click();
 await c.getByTestId('airway-map-0').selectOption('1');await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-decision')).toHaveCount(0);
 await c.getByTestId('airway-map-0').selectOption('0');await c.getByTestId('airway-verify').click();
 await expect(next).toBeDisabled();await c.getByTestId('airway-qc-vary').click();await next.click();
 await expect(next).toBeDisabled();
 await c.getByTestId('airway-reset').click();await expect(next).toBeDisabled();
});

for(const lang of ['fr','en'])test('Airway drug QC recovery and hypothesis invalidation '+lang,async({page})=>{
 await page.setViewportSize({width:lang==='fr'?320:390,height:900});
 await page.goto('/multiomics/game/?lang='+lang);
 const c=page.getByTestId('airway-case'),next=c.getByTestId('airway-next');
 await c.getByRole('button',{name:lang==='fr'?'Réponse au médicament':'Drug response',exact:true}).click();
 await next.click();
 const context=c.getByTestId('airway-qc-context');await expect(context).toHaveCount(0);
 await c.getByTestId('airway-inspect').click();
 await expect(context).toContainText(lang==='fr'?'interpréter le sens des écarts':'interpreting the direction of differences');
 await expect(c.getByTestId('airway-qc-feedback')).toHaveCount(0);
 await context.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await expect.poll(()=>context.evaluate(el=>{const r=el.getBoundingClientRect(),h=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect();return r.top>=Math.max(0,h?.bottom??0)-1&&r.bottom<=innerHeight&&r.left>=-1&&r.right<=innerWidth+1;})).toBe(true);
 await page.screenshot({path:`test-results/airway-pilot/drug-${lang}-qc-context-viewport.png`,animations:'disabled'});
 await c.getByTestId('airway-map-0').selectOption('0');await c.getByTestId('airway-verify').click();
 await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toBeHidden();
 await c.getByTestId('airway-qc-mixed').focus();
 await expect(c.getByTestId('airway-qc-mixed')).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(c.getByTestId('airway-qc-feedback')).toContainText('4/4');
 await expect(next).toBeDisabled();
 await c.screenshot({path:`test-results/airway-pilot/drug-${lang}-qc-incorrect.png`,animations:'disabled'});
 await c.getByTestId('airway-qc-all-positive').click();await expect(next).toBeEnabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'Justifié':'Justified');
 await c.screenshot({path:`test-results/airway-pilot/drug-${lang}-qc-corrected.png`,animations:'disabled'});
 await page.reload();await expect(next).toBeEnabled();
 await c.getByTestId('airway-qc-mixed').click();await expect(next).toBeDisabled();
 await page.reload();await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText('4/4');
 await c.getByTestId('airway-qc-all-positive').click();await expect(next).toBeEnabled();
 await next.click();await c.getByTestId('airway-paired').click();
 await c.getByTestId('airway-back').click();await c.getByTestId('airway-back').click();
 await c.getByRole('button',{name:lang==='fr'?'Différences entre lignées':'Differences between cell lines',exact:true}).click();
 await next.click();
 await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-all-positive')).toHaveCount(0);
 await expect(c.getByTestId('airway-qc-feedback')).toBeHidden();
 await expect(c.getByTestId('airway-report-count')).toHaveCount(0);
 await c.getByTestId('airway-reset').click();await expect(next).toBeDisabled();
});


for(const lang of ['fr','en'])test('Airway technical QC persists and resets '+lang,async({page})=>{
 await page.setViewportSize({width:lang==='fr'?320:390,height:900});
 await page.goto('/multiomics/game/?lang='+lang);
 const c=page.getByTestId('airway-case'),next=c.getByTestId('airway-next');
 const choose=async()=>{
  await c.getByRole('button',{name:lang==='fr'?'Variation technique':'Technical variation',exact:true}).click();
  await next.click();await c.getByTestId('airway-inspect').click();
  await c.getByTestId('airway-register').click();
  await c.getByTestId('airway-map-0').selectOption('0');
  await c.getByTestId('airway-verify').click();
 };
 await choose();
 await expect(next).toBeDisabled();
 await c.getByTestId('airway-qc-low-sd').click();
 await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'À réviser':'Revise your choice');
 await c.getByTestId('airway-qc-tracking').click();
 await expect(next).toBeEnabled();
 await page.reload();await expect(next).toBeEnabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'Justifié':'Justified');
 await c.getByTestId('airway-qc-low-sd').focus();
 await page.keyboard.press('Enter');await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'À réviser':'Revise your choice');
 await c.getByTestId('airway-qc-tracking').click();await expect(next).toBeEnabled();
 await c.getByTestId('airway-map-0').selectOption('1');
 await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-decision')).toHaveCount(0);
 await c.getByTestId('airway-map-0').selectOption('0');
 await c.getByTestId('airway-verify').click();await expect(next).toBeDisabled();
 await c.getByTestId('airway-qc-tracking').click();await expect(next).toBeEnabled();
 await c.getByTestId('airway-reset').click();await expect(next).toBeDisabled();
 await choose();await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toBeHidden();
 await c.getByTestId('airway-qc-tracking').click();await expect(next).toBeEnabled();
 await c.getByTestId('airway-qc-low-sd').click();await expect(next).toBeDisabled();
 await page.reload();await expect(next).toBeDisabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'À réviser':'Revise your choice');
 await c.getByTestId('airway-qc-tracking').click();await expect(next).toBeEnabled();
 await page.reload();await expect(next).toBeEnabled();
 await expect(c.getByTestId('airway-qc-feedback')).toContainText(lang==='fr'?'Justifié':'Justified');
});


// Exact #157 bilingual metadata and questionnaire mounted regression; do not infer
// language parity from a correct heading or from direct-entry routes alone.
for(const [locale,width] of [['fr',320],['en',1280]])test('Mounted MultiOmics metadata language round trip '+locale,async({page},info)=>{
 await page.setViewportSize({width,height:900});
 const other=locale==='fr'?'en':'fr';
 async function toggle(lang){
  const menu=page.getByTestId('nav-toggle');
  if(await menu.isVisible()&&await menu.getAttribute('aria-expanded')!=='true')await menu.click();
  await page.getByTestId('language-toggle').getByRole('button',{name:lang.toUpperCase(),exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  if(await menu.isVisible()&&await menu.getAttribute('aria-expanded')==='true')await menu.click();
 }
 const expectNoOverflow=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 await page.goto('/multiomics/tool/?lang='+locale);
 const dict=page.locator('details.dictionary');await dict.locator('summary').click();
 const rule=['Même valeur uniquement lorsque les analyses proviennent du même prélèvement.','Same value only when assays come from the same specimen.'];
 async function verifyDict(lang){
  await expect(dict).toContainText(rule[lang==='fr'?0:1]);await expect(dict).not.toContainText(rule[lang==='fr'?1:0]);
  await expect(dict).toContainText(lang==='fr'?'Elles ne constituent ni deux participants indépendants ni deux temps':'They are neither two independent participants nor two time points');
  await expectNoOverflow();
 }
 await verifyDict(locale);await toggle(other);await verifyDict(other);
 await dict.screenshot({path:info.outputPath('metadata-'+other+'.png'),animations:'disabled',style:'[data-testid="site-header"] { visibility: hidden !important; }'});
 await toggle(locale);await verifyDict(locale);
 await page.goto('/multiomics/demo/?lang='+locale);
 const questionnaire=page.getByTestId('guided-demo-questionnaire');
 await questionnaire.locator('xpath=ancestor::details[1]').locator('summary').click();
 const values=await questionnaire.locator('tbody code').allTextContents();expect(values).toHaveLength(16);
 async function verifyDemo(lang){
  await expect(questionnaire).toContainText(lang==='fr'?'Même prélèvement entre omiques ?':'Same specimen across omics?');
  await expect(questionnaire).not.toContainText(lang==='fr'?'Same specimen across omics?':'Même prélèvement entre omiques ?');
  expect(await questionnaire.locator('tbody code').allTextContents()).toEqual(values);
  await expectNoOverflow();
 }
 await verifyDemo(locale);await toggle(other);await verifyDemo(other);
 await questionnaire.screenshot({path:info.outputPath('questionnaire-'+other+'.png'),animations:'disabled',style:'[data-testid="site-header"] { visibility: hidden !important; }'});
 await toggle(locale);await verifyDemo(locale);
});

for(const [width,lang,theme] of airwayEvidenceConfigs){
 test(`Airway matrix practice ${width} ${lang} ${theme}`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.addInitScript(theme=>localStorage.setItem('pk-theme',theme),theme);
  await page.goto('/multiomics/practice/?lang='+lang);
  const c=page.locator('#airway-design-rank'), answer=c.getByTestId('airway-rank-answer'), check=c.getByTestId('airway-rank-check'), matrix=c.getByTestId('airway-rank-matrix');
  await c.locator('input[value="interaction"]').check();
  await answer.fill('x');await check.click();await expect(c.getByTestId('airway-rank-invalid')).toBeVisible();await expect(matrix).toHaveCount(0);
  await answer.fill('0');await check.click();await expect(matrix).toHaveAttribute('data-rank','8');await expect(matrix).toHaveAttribute('data-df','0');
  await expect(matrix.locator('tbody tr')).toHaveCount(8);await expect(matrix.locator('tbody tr').last().locator('td')).toHaveText(['1','0','0','1','1','0','0','1']);
  await expect(c.getByTestId('airway-rank-report')).toHaveCount(0);
  expect(await matrix.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await matrix.screenshot({path:`test-results/airway-pilot/${width}-${lang}-${theme}-practice-matrix-interaction.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  await c.locator('input[value="unpaired"]').check();await answer.fill('6');await check.click();await expect(matrix).toHaveAttribute('data-df','6');
  await c.locator('input[value="paired"]').check();await answer.fill('5');await check.click();await expect(c.getByTestId('airway-rank-report')).toHaveCount(0);await expect(matrix).toHaveAttribute('data-rank','5');
  await answer.fill('3');await check.click();await expect(c.getByTestId('airway-rank-report')).toContainText('~ subject_id * condition, df = 0');await expect(c.getByTestId('airway-rank-report')).toContainText('~ subject_id + condition, df = 3');
  await matrix.screenshot({path:`test-results/airway-pilot/${width}-${lang}-${theme}-practice-matrix-paired.png`,style:'[data-testid="site-header"] { visibility: hidden !important; }'});
  await page.reload();await expect(c.getByTestId('airway-rank-report')).toContainText('~ subject_id * condition, df = 0');
  await page.goto('/multiomics/practice/?lang='+(lang==='fr'?'en':'fr'));await expect(c.getByTestId('airway-rank-report')).toContainText('~ subject_id * condition, df = 0');
  await c.getByTestId('airway-rank-reset').click();await expect(matrix).toHaveCount(0);await expect(c.getByTestId('airway-rank-report')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
 });
}

for(const [width,lang,theme] of [[320,'fr','light'],[390,'en','dark'],[1440,'fr','dark'],[1440,'en','light']])test('Mounted Airway normalization: prediction, reversal, persistence and localization '+width+' '+lang+' '+theme,async({page},info)=>{
 await page.setViewportSize({width,height:900});
 await page.addInitScript(mode=>localStorage.setItem('pk-theme',mode),theme);
 await page.goto('/multiomics/practice/?lang='+lang+'#airway-normalization');
 const c=page.locator('#airway-normalization'),scenarios=[0,1,2].map(i=>c.getByTestId('norm-scenario-'+i));
 const choice=(i,key,locale=lang)=>scenarios[i].getByRole('button',{name:({fr:{higher:'Supérieur',lower:'Inférieur',stable:'Égal'},en:{higher:'Higher',lower:'Lower',stable:'Equal'}})[locale][key],exact:true});
 const status=i=>scenarios[i].getByRole('status');
 await c.getByRole('button',{name:lang==='fr'?'Réinitialiser la normalisation':'Reset normalization'}).click();await expect(c.locator('figure')).toHaveCount(0);
 await choice(0,'higher').click();await expect(status(0)).toContainText(lang==='fr'?'À corriger':'Revise');await choice(0,'stable').click();
 await choice(1,'higher').click();await expect(status(1)).toContainText(lang==='fr'?'À corriger':'Revise');
 const plot=scenarios[1].getByTestId('norm-figure-1');
 await expect(plot.locator('.norm-difference')).toHaveText([/\+100/,/-50$/]);
 expect(await plot.locator('.norm-bar').evaluateAll(nodes=>nodes.map(el=>el.style.width))).toEqual(['50%','100%','50%','25%']);
 await choice(1,'lower').click();await choice(2,'higher').click();await expect(c.getByRole('status').last()).toContainText('3/3');
 await page.reload();await expect(choice(1,'lower')).toHaveAttribute('aria-pressed','true');await expect(c.getByRole('status').last()).toContainText('3/3');
 await expect(scenarios[1]).toContainText(lang==='fr'?/Première réponse\s*:\s*Supérieur/:/First prediction\s*:\s*Higher/);
 // Center within the viewport area below the actual sticky header rather than the whole viewport.
 await expect.poll(()=>plot.evaluate(el=>{
  const r=el.getBoundingClientRect(),header=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect();
  const top=Math.max(0,header?.bottom??0),available=innerHeight-top;
  if(r.height>available+1)return false; // do not pass an oversized/clipped chart
  const desired=top+(available-r.height)/2;
  if(Math.abs(r.top-desired)>2)window.scrollBy({top:r.top-desired,behavior:'instant'});
  const after=el.getBoundingClientRect(),h=document.querySelector('[data-testid="site-header"]')?.getBoundingClientRect();
  return after.top>=Math.max(0,h?.bottom??0)-1&&after.bottom<=innerHeight+1&&after.left>=-1&&after.right<=innerWidth+1;
 })).toBe(true);
 await page.screenshot({path:info.outputPath('normalization-reversal-viewport.png'),animations:'disabled'});
 await plot.screenshot({path:info.outputPath('normalization-reversal-figure.png'),animations:'disabled'});
 const m=page.getByTestId('nav-toggle'),other=lang==='fr'?'en':'fr';
 if(await m.isVisible()&&await m.getAttribute('aria-expanded')!=='true')await m.click();
 await page.getByTestId('language-toggle').getByRole('button',{name:other.toUpperCase(),exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('lang',other);
 if(await m.isVisible()&&await m.getAttribute('aria-expanded')==='true')await m.click();
 await expect(choice(1,'lower',other)).toHaveAttribute('aria-pressed','true');await expect(c.getByRole('status').last()).toContainText('3/3');
 await expect(scenarios[1]).toContainText(other==='fr'?'Le facteur de taille dépasse le rapport brut':'The size factor exceeds the raw ratio');
 await c.getByRole('button',{name:other==='fr'?'Réinitialiser la normalisation':'Reset normalization'}).click();await expect(c.locator('figure')).toHaveCount(0);await expect(c.getByRole('status').last()).toContainText('0/3');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

// Transfer the reasoning across the same three learning contexts without losing locale.
for(const lang of ['fr','en'])test('Mounted Airway normalization contextual transfer '+lang,async({page},info)=>{
 await page.setViewportSize({width:lang==='fr'?320:390,height:900});
 await page.goto('/multiomics/game/?lang='+lang);
 const gameLink=page.getByRole('link',{name:lang==='fr'?'Prédire puis vérifier la normalisation':'Predict and check normalization',exact:true});
 await expect(gameLink).toHaveAttribute('href',new RegExp('\\?lang='+lang+'#airway-normalization$'));
 await expect(gameLink.locator('..')).toContainText(lang==='fr'?'comptages fictifs':'fictional counts');
 await gameLink.click();await expect(page.locator('#airway-normalization')).toBeVisible();await expect(page.locator('html')).toHaveAttribute('lang',lang);
 const pair=page.getByRole('link',{name:lang==='fr'?'Vérifier le plan apparié et ses degrés de liberté':'Check the paired design and its degrees of freedom',exact:true});
 await expect(pair).toHaveAttribute('href','#airway-design-rank');await pair.click();await expect(page).toHaveURL(/#airway-design-rank$/);await expect(page.locator('#airway-design-rank')).toBeVisible();
 await page.goto('/multiomics/learn/?lang='+lang);
 const lesson=page.locator('details.lesson').filter({has:page.getByText('DESeq2 / edgeR-QL',{exact:true})});
 await lesson.locator('summary').click();
 const courseLink=lesson.getByRole('link',{name:lang==='fr'?'Prédire et vérifier les comptages ajustés':'Predict and check adjusted counts',exact:true});
 await expect(courseLink).toHaveAttribute('href',new RegExp('\\?lang='+lang+'#airway-normalization$'));await expect(lesson).toContainText(lang==='fr'?'sans ajustement DESeq2':'without fitting DESeq2');
 await lesson.screenshot({path:info.outputPath('normalization-course-link.png'),animations:'disabled',style:'[data-testid="site-header"] { visibility: hidden !important; }'});
 await courseLink.click();await expect(page).toHaveURL(/#airway-normalization$/);await expect(page.locator('html')).toHaveAttribute('lang',lang);await expect(page.locator('#airway-normalization')).toBeVisible();
});

// Exact source exercises and locale-switch contracts, repeated on assembled portal.
for(const [width,lang] of [[320,'fr'],[390,'en'],[1280,'fr'],[1280,'en']])test('Mounted BH recovery and persistence '+width+' '+lang,async({page})=>{
 await page.setViewportSize({width:Number(width),height:900});
 await page.goto('/multiomics/practice/?lang='+lang+'#airway-multiplicity');
 const section=page.locator('#airway-multiplicity');
 const button=/** @param {number} n */ (n)=>section.getByRole('button',{name:String(n),exact:true});
 await expect(button(3)).toBeEnabled();
 await button(3).focus();
 await page.keyboard.press('Enter');
 await expect(button(3)).toHaveAttribute('aria-pressed','true');
 await expect(section.getByRole('status')).toContainText(lang==='fr'?'ignore la multiplicité':'ignores multiplicity');
 await button(1).focus();
 await page.keyboard.press('Space');
 await expect(section.getByRole('status')).toContainText('Correct');
 await page.reload();
 await expect(button(1)).toHaveAttribute('aria-pressed','true');
 await expect(section).toContainText(lang==='fr'?/Première réponse\s*:\s*3/:/First answer\s*:\s*3/);
 const fig=section.locator('figure');
 await expect(fig.locator('.norm-bar.adjusted')).toHaveCount(4);
 expect(await fig.locator('.norm-bar.adjusted').evaluateAll(nodes=>nodes.map(el=>Math.round(parseFloat(el.style.width)*100)/100))).toEqual([6.25,12.5,18.75,25]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await fig.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await page.screenshot({path:'test-results/airway-pilot/bh-viewport-'+lang+'-'+width+'.png',animations:'disabled'});
 await fig.screenshot({path:'test-results/airway-pilot/bh-figure-'+lang+'-'+width+'.png',animations:'disabled',style:'[data-testid="site-header"] { visibility: hidden !important; }'});
 await section.getByRole('button',{name:lang==='fr'?'Réinitialiser':'Reset',exact:true}).click();
 await expect(section.locator('figure')).toHaveCount(0);
 await page.reload();
 await expect(section.locator('figure')).toHaveCount(0);
});


test('Mounted metadata dictionary stays in the selected language across both switches', async ({ page }) => {
  await page.goto('/multiomics/tool/?lang=fr');
  const dictionary = page.locator('details.dictionary');
  const toggle = page.getByTestId('language-toggle');
  await expect(dictionary).toContainText('Même valeur uniquement lorsque les analyses proviennent du même prélèvement.');
  await expect(dictionary).toContainText('Elles ne constituent ni deux participants indépendants ni deux temps');
  await toggle.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(dictionary).toContainText('Same value only when assays come from the same specimen.');
  await expect(dictionary).toContainText('Required for longitudinal designs.');
  await expect(dictionary).toContainText('They are neither two independent participants nor two time points');
  await expect(dictionary).not.toContainText('Même valeur uniquement');
  await expect(dictionary).not.toContainText('Nécessaire pour les études longitudinales');
  await toggle.getByRole('button', { name: 'FR', exact: true }).click();
  await expect(dictionary).toContainText('Même valeur uniquement');
  await expect(dictionary).not.toContainText('Required for longitudinal designs.');
});

test('Mounted demo questionnaire language changes without changing the engine values', async ({ page }) => {
  await page.goto('/multiomics/demo/?lang=fr');
  const rows = page.getByTestId('guided-demo-questionnaire');
  const toggle = page.getByTestId('language-toggle');
  await expect(rows).toContainText('Même prélèvement entre omiques ?');
  const codes = await rows.locator('tbody code').allTextContents();
  expect(codes.length).toBe(16);
  await toggle.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(rows).toContainText('Same specimen across omics?');
  await expect(rows).toContainText('Change over time');
  await expect(rows).not.toContainText('Évolution dans le temps');
  expect(await rows.locator('tbody code').allTextContents()).toEqual(codes);
  await toggle.getByRole('button', { name: 'FR', exact: true }).click();
  await expect(rows).toContainText('Évolution dans le temps');
  await expect(rows).not.toContainText('Same specimen across omics?');
  expect(await rows.locator('tbody code').allTextContents()).toEqual(codes);
});

test('Mounted scientific explanations, visual captions and reference scopes switch without changing codes', async ({page})=>{
  await page.goto('/multiomics/demo/?lang=fr');
  const methods=page.getByTestId('guided-demo-methods'), toggle=page.getByTestId('language-toggle');
  await expect(methods).toContainText('Effet exploratoire GLS itératif à intercept aléatoire UNIQUEMENT');
  await expect(methods).toContainText('Variables d’interaction longitudinale les mieux classées');
  const codes=await methods.locator('code').allTextContents();
  expect(codes.length).toBeGreaterThan(0);
  await expect(methods).not.toContainText('Exploratory iterative random-intercept GLS effect ONLY');
  const boundary=page.locator('details.interpretation-boundary');
  await expect(boundary).toBeVisible({timeout:10000});
  await boundary.locator('summary').click({timeout:10000});
  await expect(boundary).toContainText('Aucun flux métabolique n’est estimé');
  await toggle.getByRole('button',{name:'EN',exact:true}).click();
  await expect(methods).toContainText('Exploratory iterative random-intercept GLS effect ONLY');
  await expect(methods).toContainText('top ranked longitudinal interaction features');
  await expect(methods).not.toContainText('Effet exploratoire GLS itératif');
  await expect(boundary).toContainText('No metabolic flux is estimated');
  expect(await methods.locator('code').allTextContents()).toEqual(codes);
  await toggle.getByRole('button',{name:'FR',exact:true}).click();
  await expect(methods).toContainText('Effet exploratoire GLS itératif');
  expect(await methods.locator('code').allTextContents()).toEqual(codes);
  await page.goto('/multiomics/references/?lang=fr');
  await expect(page.locator('.references')).toContainText('Provenance et correspondances des voies');
  await toggle.getByRole('button',{name:'EN',exact:true}).click();
  await expect(page.locator('.references')).toContainText('Pathway provenance and mappings');
  await page.goto('/multiomics/tool/?lang=fr');
  const methodology=page.getByTestId('multiomics-methodology');
  await expect(methodology).toBeVisible();
  await methodology.locator(':scope > summary').click();
  const validated=page.locator('details.aliases').filter({hasText:'Suite de validation publique du moteur déterministe'});
  await expect(validated).toBeVisible({timeout:10000});
  await validated.locator('summary').click({timeout:10000});
  await expect(validated.getByText('60 sujets dans l’union des couches',{exact:false})).toBeVisible();
  await toggle.getByRole('button',{name:'EN',exact:true}).click();
  const english=page.locator('details.aliases').filter({hasText:'Public validation suite used to test the deterministic engine'});
  await expect(english.getByText('60 subjects across the union of layers',{exact:false})).toBeVisible();
  await expect(english).not.toContainText('60 sujets dans l’union des couches');
});

// Exact source transfer exercise repeated on the assembled canonical mount.
for(const [width,lang] of [[320,'fr'],[390,'en'],[1280,'fr'],[1280,'en']])test('Mounted Airway incomplete pair '+width+' '+lang,async({page})=>{
 await page.setViewportSize({width:Number(width),height:900});
 await page.goto('/multiomics/practice/?lang='+lang+'#airway-incomplete-pair');
 const section=page.locator('#airway-incomplete-pair');
 const matrix=section.getByTestId('airway-incomplete-matrix');
 await expect(matrix.locator('tbody tr')).toHaveCount(4);
 await expect(matrix.locator('.pair-present')).toHaveCount(7);
 await expect(matrix.locator('.pair-missing')).toHaveText(lang==='fr'?'Manquante':'Missing');
 const choices=section.locator('fieldset button');
 await expect(choices).toHaveCount(3);
 await expect(choices.nth(0)).toBeEnabled();
 await choices.nth(0).focus();
 await page.keyboard.press('Enter');
 await expect(section.getByRole('status')).toContainText(lang==='fr'?'Trois paires':'Three complete pairs');
 await choices.nth(2).click();
 await expect(section.getByRole('status')).toContainText(lang==='fr'?'Le rang reste 5':'Rank remains 5');
 await choices.nth(1).focus();
 await page.keyboard.press('Space');
 await expect(section.getByRole('status')).toContainText('7 − 5 = 2');
 await page.reload();
 await expect(choices.nth(1)).toHaveAttribute('aria-pressed','true');
 await expect(section).toContainText(lang==='fr'?'Première réponse: 1':'First answer: 1');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await matrix.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 await page.screenshot({path:'test-results/airway-pilot/transfer-matrix-viewport-'+lang+'-'+width+'.png',animations:'disabled'});
 await section.screenshot({path:'test-results/airway-pilot/transfer-'+lang+'-'+width+'.png',animations:'disabled',style:'[data-testid="site-header"] { visibility: hidden !important; }'});
 await section.getByRole('button',{name:lang==='fr'?'Réinitialiser':'Reset',exact:true}).click();
 await page.reload();
 await expect(section.getByRole('status')).toHaveCount(0);
 await expect(choices.nth(1)).toHaveAttribute('aria-pressed','false');
});

for(const [width,lang] of [[320,'fr'],[390,'en'],[1280,'fr'],[1280,'en']])test('Mounted Airway filtering versus refitting '+width+' '+lang,async({page})=>{
 await page.setViewportSize({width:Number(width),height:900});
 await page.goto('/multiomics/practice/?lang='+lang+'#airway-multiplicity');
 const bh=page.locator('#airway-multiplicity');
 await bh.getByRole('button',{name:'3',exact:true}).click();
 await expect(bh.getByTestId('airway-bh-game-transfer')).toBeHidden();
 await bh.getByRole('button',{name:'1',exact:true}).click();
 await expect(bh.getByTestId('airway-bh-game-transfer')).toBeVisible();
 await bh.getByTestId('airway-bh-game-transfer').click();
 await expect(page).toHaveURL(/case=review/);
 await page.getByTestId('airway-plan-effect').selectOption({label:'2'});
 await page.getByRole('button',{name:lang==='fr'?'Moins de gènes ou autant':'Fewer genes or the same',exact:true}).click();
 await page.getByTestId('airway-lock').click();
 const marker=page.getByTestId('airway-marker-transfer');
 await expect(marker.getByTestId('airway-marker-compare')).toHaveCount(0);
 await marker.getByTestId('airway-marker-keep').click();
 await expect(marker.getByTestId('airway-marker-feedback')).toContainText(lang==='fr'?'ne dispense pas':'does not waive');
 await marker.getByTestId('airway-marker-refit').click();
 await expect(marker.getByTestId('airway-marker-feedback')).toContainText(lang==='fr'?'ne réajuste pas':'does not refit');
 await marker.getByTestId('airway-marker-exclude').focus();
 await page.keyboard.press('Space');
 await expect(marker.getByTestId('airway-marker-feedback')).toContainText(lang==='fr'?'Exact : les deux conditions':'Correct: both conditions');
 await expect(marker.getByTestId('airway-marker-compare')).toContainText(lang==='fr'?'2,63':'2.63');
 await page.reload();
 await expect(marker.getByTestId('airway-marker-exclude')).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await marker.screenshot({path:'test-results/airway-pilot/marker-transfer-'+lang+'-'+width+'.png',animations:'disabled',style:'[data-testid="site-header"] { visibility: hidden !important; }'});
});
