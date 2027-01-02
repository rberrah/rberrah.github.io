// @ts-nocheck
// Private handoff proposal for the coordinator's existing assembled portal suite.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const origin = process.env.PORTAL_E2E_URL || 'http://127.0.0.1:4181';
const base = origin + '/biomarkers/';
const inventory = JSON.parse(readFileSync('integration/biomarkers-static.json','utf8'));
const registry = JSON.parse(readFileSync('portal/biomarkers/vendor/explain-core/ecosystem.json','utf8'));
const paths = Object.keys(inventory).filter(p=>p.endsWith('index.html')).map(p=>p.slice(0,-'index.html'.length));
const ready = async(page,route,lang,hash='')=>{
  // A fragment-only navigation can return null; ensure a fresh document.
  await page.goto('about:blank');
  const response=await page.goto(base+route+'?lang='+lang+(hash?'#'+hash:''));
  expect(response).not.toBeNull();expect(response.status()).toBe(200);
  await expect(page.locator('.mirror-header')).toHaveCount(1);
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('[data-mirror-language='+lang+']')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('main h1')).toHaveCount(1);
};
// The v1.0 workspace intentionally exposes one panel at a time.
async function focusPanel(page,id){
 const group=page.locator('.bm-focus-nav a[href="#'+id+'"]');
 await expect(group).toHaveCount(1);await group.click();
 await expect(group).toHaveAttribute('aria-current','location');
 await expect(page.locator('#'+id)).toBeVisible();
}
const setTheme=async(page,mode,width)=>{
  if(width<=1100)await page.locator('[data-mirror-action=menu]').click();
  const t=page.locator('.mirror-theme');
  for(let i=0;i<3 && await t.getAttribute('data-theme-mode')!==mode;i++)await t.click();
  await expect(t).toHaveAttribute('data-theme-mode',mode);
  if(width<=1100)await page.keyboard.press('Escape');
};
test('Bm exact runtime, directory responses and exclusions',async({request})=>{
  test.setTimeout(90000);
  expect(Object.keys(inventory)).toHaveLength(70);expect(paths).toHaveLength(22);
  for(const [file,hash] of Object.entries(inventory)){
    const r=await request.get(base+file);
    expect(r.status(),file).toBe(200);
    expect(createHash('sha256').update(await r.body()).digest('hex'),file).toBe(hash);
    const type=file.endsWith('.mjs')?/javascript/:file.endsWith('.json')?/application\/json/:file.endsWith('.css')?/text\/css/:/text\/html/;
    expect(r.headers()['content-type'],file).toMatch(type);
  }
  for(const route of paths)for(const lang of ['fr','en']){
    const r=await request.get(base+route+'?lang='+lang);
    expect(r.status(),route).toBe(200);
    expect(createHash('sha256').update(await r.body()).digest('hex'),route).toBe(inventory[route+'index.html']);
  }
  for(const f of ['docs/MIRROR-MIGRATION.md','tests/mirror_served.py','data/pbc.csv','coordination/Bm.md','src/asah-data.mjs','src/hba-data.mjs'])expect((await request.get(base+f)).status(),f).toBe(404);
});
test('Bm every route, actual DOM and legacy anchor inventory',async({page})=>{
  test.setTimeout(120000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const observed={};
  for(const route of paths){
    for(const [lang,width] of [['fr',1440],['en',390]]){
      await page.setViewportSize({width,height:900});await ready(page,route,lang);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route).toBe(true);
      await expect(page.locator('[data-portal-analytics]')).toHaveCount(0);
      expect(await page.evaluate(()=>[...document.querySelectorAll('[data-fr][data-en]')].every(e=>e.textContent===e.dataset[document.documentElement.lang])),route).toBe(true);
      const dom=await page.evaluate(()=>({ids:[...document.querySelectorAll('[id]')].map(e=>e.id),links:[...document.querySelectorAll('a[href]')].map(e=>e.getAttribute('href'))}));
      expect(new Set(dom.ids).size,route).toBe(dom.ids.length);
      observed[lang+':'+route]=dom;
    }
  }
  for(const [key,dom] of Object.entries(observed)){
    const [lang,route]=key.split(':');
    for(const href of dom.links){
      if(href.startsWith('#'))expect(dom.ids,route+' '+href).toContain(href.slice(1));
      else if(href.startsWith('/biomarkers/')){
        const u=new URL(href,origin),dest=u.pathname.slice('/biomarkers/'.length);
        expect(observed[lang+':'+dest],href).toBeDefined();
        if(u.hash)expect(observed[lang+':'+dest].ids,href).toContain(u.hash.slice(1));
      }
    }
  }
  const ids=[...new Set(Object.values(observed).flatMap(d=>d.ids))];
  const mapping=await page.evaluate(async(ids)=>{
    const {anchors,routeFor}=await import('/biomarkers/src/mirror-routes.mjs');
    return {...anchors,...Object.fromEntries(ids.filter(id=>!Object.hasOwn(anchors,id)&&routeFor(id)!==null).map(id=>[id,routeFor(id)]))};
  },ids);
  expect(Object.keys(mapping).length).toBeGreaterThanOrEqual(201);
  for(const [id,route] of Object.entries(mapping))for(const lang of ['fr','en'])expect(observed[lang+':'+route].ids,id).toContain(id);
  for(const [anchor,route] of [['assay-interpret','game/'],['context-use','chapitres/m02/'],['metric-tool','outils/matrice/'],['decision','laboratoires/'],['learn-M01','chapitres/']]){
    await page.goto('about:blank');await page.goto(base+'?lang=en#'+anchor);
    await expect(page).toHaveURL(base+route+'?lang=en#'+anchor);await expect(page.locator('#'+anchor)).toBeVisible();
  }
  expect(errors).toEqual([]);
});
for(const route of ['','game/','chapitres/','outils/matrice/','laboratoires/','chapitres/m01/','chapitres/m03/','outils/accord/','outils/roc/','chapitres/m09/','game/troponine/'])for(const lang of ['fr','en'])for(const width of [320,390,1440]){
  test('Bm Mirror '+(route||'home')+' '+lang+' '+width,async({page})=>{
    test.setTimeout(60000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width,height:900});await ready(page,route,lang);
    for(const [mode,os] of [['light','light'],['dark','dark'],['system','light'],['system','dark']]){
      await page.emulateMedia({colorScheme:os});await setTheme(page,mode,width);
      const dark=mode==='dark'||mode==='system'&&os==='dark';
      expect(await page.evaluate(()=>['--ex-page','--ex-ink','--ex-accent'].map(k=>getComputedStyle(document.body).getPropertyValue(k).trim()))).toEqual(dark?['#14161a','#e8e6e1','#e8845c']:['#fbfaf8','#14171a','#a4441f']);
      await expectNoOverflow(page);
      if(width<=1100)await page.locator('[data-mirror-action=menu]').click();
      const summary=page.locator('[data-mirror-group=connections] summary');await summary.focus();await page.keyboard.press('Enter');
      const menu=page.locator('[data-mirror-group=connections] .mirror-goal-links');
      await expect(menu).toBeVisible();await expect(menu.locator('a')).toHaveCount(registry.length);
      for(const item of registry)await expect(menu.locator('[data-mirror-link='+item.key+']')).toHaveAttribute('href',item.url+(item.localized?'?lang='+lang:''));
      await page.keyboard.press('Tab');expect(await menu.locator('a').first().evaluate(e=>document.activeElement===e)).toBe(true);
      await page.keyboard.press('Escape');await expect(menu).not.toBeVisible();
      if(width<=1100)await page.keyboard.press('Escape');
    }
    expect(errors).toEqual([]);
  });
}
test('Bm native reload, same-tab state, independent reset and CSV',async({page})=>{
  test.setTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:1440,height:900});await ready(page,'exercices/','fr');await focusPanel(page,'assay-practice');
  await page.locator('#assay-reset').click();await page.locator('#assay-qc').selectOption('B3');await page.locator('#assay-limit').fill('5.5');
  await page.locator('[data-assay-q="0"] [data-assay-answer="true"]').click();
  await focusPanel(page,'simulation-practice');await page.locator('#start').click();await page.locator('#threshold').fill('0.4');await page.locator('#check').click();await page.locator('#dca-offset').fill('1.5');
  await page.locator('[data-mirror-language=en]').click();await setTheme(page,'dark',1440);await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','en');await expect(page.locator('.mirror-theme')).toHaveAttribute('data-theme-mode','dark');
  await focusPanel(page,'assay-practice');await expect(page.locator('#assay-progress')).toContainText('1/5');await expect(page.locator('#assay-qc')).toHaveValue('B3');await expect(page.locator('#assay-limit')).toHaveValue('5.5');
  await ready(page,'outils/roc/','en');await expect(page.locator('#threshold')).toHaveValue('0.4');
  await ready(page,'outils/decision/','en');await expect(page.locator('#dca-offset')).toHaveValue('1.5');
  for(const [route,selector,name,rows] of [['outils/roc/','#export','bm-synthetic-seed42.csv',1001],['outils/decision/','#dca-export','bm-decision-theoretical.csv',57]]){
    await ready(page,route,'en');
    if(route==='outils/roc/')await focusPanel(page,'explore');
    await expect(page.locator(selector)).toBeVisible();await expect(page.locator(selector)).toBeEnabled();
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);
    expect(download.suggestedFilename()).toBe(name);expect(readFileSync(await download.path(),'utf8').trimEnd().split(/\r?\n/)).toHaveLength(rows);
  }
  await ready(page,'outils/matrice/','en');await page.locator('#bm-count-tp').fill('14');await page.reload();await expect(page.locator('#bm-count-tp')).toHaveValue('90');
  await ready(page,'exercices/','en');await page.locator('#bm-ex-reset').click();await page.locator('[name=bm-ex-answer][value="1"]').check();await page.reload();await expect(page.locator('#bm-ex-progress')).toContainText('1/8');
  await ready(page,'exercices/','en');await focusPanel(page,'assay-practice');await page.locator('#assay-reset').click();await expect(page.locator('#assay-progress')).toContainText('0/5');
  await ready(page,'exercices/','en');await expect(page.locator('#bm-ex-progress')).toContainText('1/8');expect(errors).toEqual([]);
});

// Complete the mandatory fictional biological and kinetic challenge, with recoverable wrong answers.
async function completeBiologicalChallenges(root,{recover=false,reload=false}={}){
 const field=k=>root.locator('[data-case-field="'+k+'"]'),next=root.locator('[data-case-nav="1"]');
 await expect(next).toBeDisabled();
 await field('bioPrediction').selectOption('filtration');
 if(recover){await field('bioMeasurement').selectOption('repeat');await expect(next).toBeDisabled();await expect(root.locator('[data-creatinine-discordance-feedback]')).toContainText(/production ×2|generation ×2/);}
 await field('bioMeasurement').selectOption('independent-filtration');
 if(recover){await field('bioConclusion').selectOption('filtration');await expect(next).toBeDisabled();}
 await field('bioConclusion').selectOption('production');
 if(recover){await field('bioTransfer').selectOption('0.75');await expect(next).toBeDisabled();}
 await field('bioTransfer').selectOption('1.5');
 await expect(field('bioKineticForecast')).toHaveCount(0);
 if(recover){await field('bioKinetics').selectOption('steady');await expect(next).toBeDisabled();await expect(root.locator('[data-creatinine-kinetics-feedback]')).toContainText(/0[.,]667/);}
 await field('bioKinetics').selectOption('transient');
 if(recover){await field('bioKineticForecast').selectOption('2');await expect(next).toBeDisabled();await expect(root.locator('[data-creatinine-kinetics-forecast-feedback]')).toContainText(/un quart|a quarter/);
  if(reload){await root.page().reload();await expect(field('bioKineticForecast')).toHaveValue('2');await expect(next).toBeDisabled();}
 }
 await field('bioKineticForecast').selectOption('1.75');
 await expect(root.locator('[data-creatinine-kinetics] table')).toContainText(/1[.,]75/);
 await expect(root.locator('[data-creatinine-kinetic-equation]')).toContainText('C/C₀');
 const kinetics=root.locator('[data-creatinine-kinetics] .bm-cr-table-scroll');
 await expect(kinetics.locator('tbody tr').nth(2)).toContainText(/(?:Écart|Gap) 0[.,]25/);
 expect(await kinetics.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await kinetics.locator('tbody tr').nth(2).locator('td').evaluate(cell=>{const box=cell.getBoundingClientRect(),frame=cell.closest('.bm-cr-table-scroll').getBoundingClientRect();return box.left>=frame.left-1&&box.right<=frame.right+1&&box.width>0})).toBe(true);
 await expect(next).toBeEnabled();
}

// Guided creatinine pilot: prediction precedes action; independent review unchanged.
async function runCreatinineControl(root,{wrong=false}={}){
 const field=k=>root.locator('[data-case-field="'+k+'"]'),run=root.locator('[data-case-run]'),next=root.locator('[data-case-nav="1"]');
 await expect(field('cv')).toHaveCount(0);await expect(next).toBeDisabled();
 await field('hypothesis').selectOption('uncertain');
 if(wrong){await field('experiment').selectOption('repeat');await expect(run).toBeDisabled();await field('prediction').selectOption('different');await run.click();await expect(next).toBeDisabled();}
 await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await run.click();
 await expect(root.locator('[data-case-observation]')).toBeVisible();
 if(wrong){await field('mechanism').selectOption('filtration');await expect(next).toBeDisabled();}
 await field('mechanism').selectOption('signal');await completeBiologicalChallenges(root,{recover:wrong});
}

for(const width of [320,1440]) test('Bm continuous creatinine case, recovery, independent review and state '+width, async({page})=>{
 test.setTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height:900});await ready(page,'game/','fr');
 const c=page.locator('#assay-case'),r=page.locator('#assay-review'),next=c.locator('[data-case-nav="1"]'),prev=c.locator('[data-case-nav="-1"]');
 await focusPanel(page,'assay-interpret');await r.locator('[data-case-reset]').click();await focusPanel(page,'assay-study');await c.locator('[data-case-reset]').click();await expect(r).toBeHidden();
 await expect(c.locator('.bm-case-progress')).toContainText('1/6');
 await runCreatinineControl(c,{wrong:true});await next.click();
 await c.locator('[data-case-field="factor"]').selectOption('8');
 await c.locator('[data-case-field="context"]').selectOption('interference');
 await c.locator('[data-case-field="designChoice"]').selectOption('correlation');await expect(next).toBeDisabled();await c.locator('[data-case-field="designChoice"]').selectOption('complete');await next.click();
 await expect(c.locator('.bm-case-progress')).toContainText('3/6');await expect(next).toBeDisabled();await c.locator('[data-case-field="precisionPrediction"]').selectOption('different');await expect(next).toBeDisabled();await c.locator('[data-case-field="precisionTransfer"]').selectOption('higher');await next.click();
 await expect(c.locator('.bm-case-progress')).toContainText('4/6');
 const f=c.locator('[data-case-calculation]');await f.locator('input[name=bias]').fill('1');await f.locator('button[type=submit]').click();
 await expect(next).toBeDisabled();await expect(f.locator('[data-case-feedback]')).toContainText('Vérifiez');
 await f.locator('input[name=bias]').fill('0,07');await f.locator('button[type=submit]').click();await expect(next).toBeEnabled();await next.click();
 await expect(c.locator('.bm-case-progress')).toContainText('5/6');await expect(c.locator('svg')).toHaveCount(1);await next.click();
 await expect(c.locator('.bm-case-progress')).toContainText('6/6');
 await expect(c).toContainText('Candidats répondant aux critères chiffrés : Ouvert');
 await c.locator('[data-case-field="conclusion"]').selectOption('unconditional');await expect(c).toContainText('Conclusion excessive');
 await c.locator('[data-case-field="conclusion"]').selectOption('conditional');await expect(c).toContainText('Conclusion cohérente');
 await focusPanel(page,'assay-interpret');await r.locator('[data-case-field="bias"]').selectOption('3');await expect(r).toContainText('Candidats répondant aux critères chiffrés : Aucun');await focusPanel(page,'assay-study');await expect(r).toBeHidden();
 await expect(c).toContainText('±6 % · ×8');
 if(width<=1100)await page.locator('[data-mirror-action=menu]').click();
 await page.locator('[data-mirror-language=en]').click();
 if(width<=1100)await page.keyboard.press('Escape');
 await setTheme(page,'dark',width);await page.reload();
 await expect(c.locator('.bm-case-progress')).toContainText('Step 6/6');
 await expect(c).toContainText('Candidates meeting numerical requirements: Open');
 await expect(r.locator('[data-case-field="bias"]')).toHaveValue('3');
 await expect(page.locator('.mirror-theme')).toHaveAttribute('data-theme-mode','dark');
 await expect(page.locator('#assay-case [data-case-field="conclusion"]')).toHaveValue('conditional');
 await expectNoOverflow(page);
 await c.locator('[data-case-reset]').click();await expect(c.locator('.bm-case-progress')).toContainText('Step 1/6');
 await expect(r.locator('[data-case-field="bias"]')).toHaveValue('3');
 await runCreatinineControl(c);await next.click();await c.locator('[data-case-field="designChoice"]').selectOption('complete');await next.click();await c.locator('[data-case-field="precisionPrediction"]').selectOption('different');await c.locator('[data-case-field="precisionTransfer"]').selectOption('higher');await next.click();await c.locator('[data-case-worked]').click();await next.click();
 await expect(c.locator('.bm-case-progress')).toContainText('Step 5/6');
 await ready(page,'game/','en','synthetic-missions');await expect(page).toHaveURL(base+'exercices/?lang=en#synthetic-missions');await expect(page.locator('#synthetic-missions')).toBeVisible();
 expect(errors).toEqual([]);
});

// Handoff proposal: append to the existing assembled portal Bm spec after mounting FIT.


async function runFitControl(root,{wrong=false}={}){
 const field=k=>root.locator('[data-fit-field="'+k+'"]'),run=root.locator('[data-fit-run]'),next=root.locator('[data-fit-nav="1"]');
 await expect(field('minSe')).toHaveCount(0);await expect(next).toBeDisabled();
 await field('hypothesis').selectOption('uncertain');
 if(wrong){await field('experiment').selectOption('repeat');await expect(run).toBeDisabled();await field('prediction').selectOption('different');await run.click();await expect(next).toBeDisabled();}
 await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await run.click();
 await expect(root.locator('[data-fit-observation]')).toBeVisible();
 if(wrong){await field('measurement').selectOption('cancer');await expect(next).toBeDisabled();}
 await field('measurement').selectOption('signal');await expect(next).toBeEnabled();
}
for(const width of [320,1440])test('Bm FIT continuous measured case and independent interpretation '+width,async({page})=>{
 test.setTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height:900});await page.goto(base+'game/?lang=fr#fit-study');
 const c=page.locator('#fit-case'),r=page.locator('#fit-review'),next=c.locator('[data-fit-nav="1"]'),field=k=>c.locator('[data-fit-field="'+k+'"]');
 await focusPanel(page,'fit-interpret');await r.locator('[data-fit-reset]').click();await focusPanel(page,'fit-study');await c.locator('[data-fit-reset]').click();await expect(r).toBeHidden();await expect(c.locator('.bm-case-progress')).toContainText('1/6');
 await runFitControl(c,{wrong:true});await next.click();await field('verification').selectOption('complete');await expect(next).toBeDisabled();await field('verification').selectOption('partial');await expect(field('measurement')).toBeDisabled();await next.click();
 const f=c.locator('[data-fit-calculation]');await f.locator('input').fill('85');await f.locator('button[type=submit]').click();await expect(next).toBeDisabled();await f.locator('input').fill('91,7');await f.locator('button[type=submit]').click();await expect(next).toBeEnabled();await next.click();
 await field('candidate').selectOption('10');await expect(next).toBeDisabled();await field('candidate').selectOption('20');await expect(next).toBeEnabled();await field('inspect').selectOption('50');await expect(c).toContainText('Effectifs publiés au seuil 50');await next.click();
 await expect(c).toContainText('Seuil examiné : 20');await field('prevalence').selectOption('0.1');await expect(c).toContainText('Transport hypothétique');await next.click();await expect(c).toContainText('Sélection : 20');await field('conclusion').selectOption('approve');await expect(c).toContainText('Conclusion excessive');await field('conclusion').selectOption('conditional');await expect(c).toContainText('Conclusion défendable');
 await focusPanel(page,'fit-interpret');await r.locator('[data-fit-field="basis"]').selectOption('lower95');await r.locator('[data-fit-field="candidate"]').selectOption('none');await expect(r).toContainText('Seuils compatibles : aucun');await focusPanel(page,'fit-study');await expect(r).toBeHidden();await expect(c).toContainText('Sélection : 20');
 if(width<=1100)await page.locator('[data-mirror-action="menu"]').click();await page.locator('[data-mirror-language="en"]').click();if(width<=1100)await page.keyboard.press('Escape');
 if(width<=1100)await page.locator('[data-mirror-action="menu"]').click();const theme=page.locator('.mirror-theme');for(let i=0;i<3&&await theme.getAttribute('data-theme-mode')!=='dark';i++)await theme.click();if(width<=1100)await page.keyboard.press('Escape');await page.reload();
 await expect(c.locator('.bm-case-progress')).toContainText('Step 6/6');await expect(c).toContainText('Selection: 20');await expect(theme).toHaveAttribute('data-theme-mode','dark');await expect(r).toContainText('Compatible thresholds: none');await expectNoOverflow(page);
 await c.locator('[data-fit-reset]').click();await expect(c.locator('.bm-case-progress')).toContainText('Step 1/6');await expect(r).toContainText('Compatible thresholds: none');
 await runFitControl(c);await field('basis').selectOption('lower95');await next.click();await field('verification').selectOption('partial');await next.click();await c.locator('[data-fit-worked]').click();await next.click();await field('candidate').selectOption('none');await next.click();await next.click();
 await field('conclusion').selectOption('conditional');await expect(c).toContainText('No compatible threshold was selected');await field('conclusion').selectOption('defer');await expect(c).toContainText('Defensible conclusion');expect(errors).toEqual([]);
});

// Proposed assembled portal test, not yet executed in Chromium.


for(const width of [320,1440])test('Bm mechanism-led course, local paired tool and mechanistic Game gate '+width,async({page})=>{
 test.setTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width,height:900});
 await page.goto(base+'chapitres/m03/?lang=fr');await expect(page.locator('main h1')).toContainText('Créatinine');const lab=page.locator('[data-creatinine-lab]'),qc=page.locator('[data-creatinine-qc]');
 await lab.locator('[data-cr-preset="interference"]').click();await expect(lab).toContainText('69,8 µmol/L');await expect(lab).toContainText('87,3 µmol/L');await expect(lab).toContainText('La perte de signal diminue');
 await lab.locator('[data-cr-field="filtration"]').fill('50');await expect(lab).toContainText('variation biologique depuis la référence');await qc.locator('[data-qc-limit]').selectOption('1');await expect(qc).toContainText('assorti 0/4 · ouvert 3/4');await page.reload();await expect(lab.locator('[data-cr-field="filtration"]')).toHaveValue('50');await expect(qc.locator('[data-qc-limit]')).toHaveValue('1');
 await expectNoOverflow(page);
 await page.goto(base+'outils/accord/?lang=fr#creatinine-agreement-tool');const tool=page.locator('#creatinine-agreement-tool');await expect(tool.locator('[data-pair-field="unit"]')).toBeDisabled();
 await tool.locator('[data-pair-file]').setInputFiles({name:'fictional.csv',mimeType:'text/csv',buffer:Buffer.from('method_a,method_b\n10,12\n20,22\n30,32\n')});await expect(tool.locator('[data-pair-field="unit"]')).toBeEnabled();await expect(tool.locator('[data-pair-export]')).toBeDisabled();await tool.locator('[data-pair-field="unit"]').selectOption('umol');await expect(tool).toContainText('2,00 µmol/L');await expect(tool.locator('[data-pair-export]')).toBeEnabled();await expectNoOverflow(page);
 const download=page.waitForEvent('download');await tool.locator('[data-pair-export]').click();await expect((await download).suggestedFilename()).toBe('bm-creatinine-agreement.json');
 await tool.locator('[data-pair-file]').setInputFiles({name:'invalid.csv',mimeType:'text/csv',buffer:Buffer.from('id,a,b\n1,2,3')});await expect(tool.locator('[data-pair-field="unit"]')).toBeEnabled();await tool.locator('[data-pair-field="unit"]').selectOption('umol');await expect(tool).toContainText('Analyse indisponible');await expect(tool.locator('[data-pair-export]')).toBeDisabled();
 await page.goto(base+'game/?lang=fr#assay-study');const c=page.locator('#assay-case'),next=c.locator('[data-case-nav="1"]');await c.locator('[data-case-reset]').click();await runCreatinineControl(c,{wrong:true});await next.click();await expect(c.locator('.bm-case-progress')).toContainText('2/6');expect(errors).toEqual([]);
});

// Proposed assembled portal test, not yet executed in Chromium.


for(const width of [320,1440])test('FIT biology, observed evidence and distinct states '+width,async({page})=>{
 test.setTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width,height:900});await page.goto(base+'chapitres/m01/?lang=fr');
 const lab=page.locator('[data-fit-chain]'),obs=page.locator('[data-fit-observed]');await lab.locator('[data-fit-chain-preset="reference"]').click();await expect(lab).toContainText('15,0 µg/g');await lab.locator('[data-fit-chain-preset="storage"]').click();await expect(lab).toContainText('5,3 µg/g');await expect(obs).toContainText('515 / 2 029');await obs.locator('[data-fit-observed-threshold]').selectOption('20');await expect(obs).toContainText('341 / 2 029');await expect(obs).toContainText('-174 tests positifs');await page.reload();await expect(obs.locator('[data-fit-observed-threshold]')).toHaveValue('20');await expect(lab).toContainText('5,3 µg/g');
 await expectNoOverflow(page);
 await page.goto(base+'outils/roc/?lang=fr#fit-observed-tool');const tool=page.locator('[data-fit-observed]');await expect(tool.locator('[data-fit-observed-threshold]')).toHaveValue('10');await tool.locator('[data-fit-observed-threshold]').selectOption('50');await expect(tool).toContainText('208 / 2 029');const download=page.waitForEvent('download');await tool.locator('[data-fit-observed-export]').click();expect((await download).suggestedFilename()).toBe('bm-fit-observed.json');
 await page.goto(base+'game/?lang=fr#fit-study');const c=page.locator('#fit-case'),next=c.locator('[data-fit-nav="1"]');await c.locator('[data-fit-reset]').click();await runFitControl(c,{wrong:true});await next.click();await expect(next).toBeDisabled();await c.locator('[data-fit-field="verification"]').selectOption('partial');await expect(next).toBeEnabled();await next.click();await expect(c.locator('.bm-case-progress')).toContainText('3/6');expect(errors).toEqual([]);
});

// Proposed Playwright assessment export test, not yet run in native browser.



test('reasoned analytical and FIT dossiers, source counts and explicit draft status',async({page})=>{
 test.setTimeout(120000);await page.goto(base+'game/?lang=fr#assay-study');
 const a=page.locator('#assay-case'),f=page.locator('#fit-case');
 const field=(root,prefix,k)=>root.locator('[data-'+prefix+'-field="'+k+'"]');
 const next=(root,prefix)=>root.locator('[data-'+prefix+'-nav="1"]');
 async function download(root,prefix){const p=page.waitForEvent('download');await root.locator('[data-'+prefix+'-export]').click();const d=await p;return JSON.parse(readFileSync(await d.path(),'utf8'));}
 await a.locator('[data-case-reset]').click();await runCreatinineControl(a);await next(a,'case').click();await field(a,'case','factor').selectOption('8');await field(a,'case','context').selectOption('interference');await field(a,'case','designChoice').selectOption('complete');await next(a,'case').click();await expect(a.getByRole('img',{name:'CV totaux et exigence'})).toBeVisible();await field(a,'case','precisionPrediction').selectOption('same');await expect(next(a,'case')).toBeDisabled();await field(a,'case','precisionPrediction').selectOption('different');await field(a,'case','precisionTransfer').selectOption('lower');await expect(next(a,'case')).toBeDisabled();await field(a,'case','precisionTransfer').selectOption('higher');await next(a,'case').click();await a.locator('[data-case-worked]').click();await next(a,'case').click();await next(a,'case').click();await field(a,'case','conclusion').selectOption('conditional');await field(a,'case','plan').selectOption('correlation');await expect(a).toContainText('Dossier à compléter');await field(a,'case','plan').selectOption('paired');await expect(a).toContainText('Dossier pédagogique argumenté');let r=await download(a,'case');expect(r.status).toBe('reasoned-teaching-assessment');expect(r.criteria.factor).toBe('8');expect(r.learning.precision).toMatchObject({first:'same',final:'different',transferFirst:'lower',transferFinal:'higher',complete:true});expect(r.results.contextualCandidates).toEqual(['open']);await field(a,'case','conclusion').selectOption('unconditional');expect((await download(a,'case')).status).toBe('draft');
 await focusPanel(page,'fit-study');await f.locator('[data-fit-reset]').click();await runFitControl(f);await next(f,'fit').click();await field(f,'fit','verification').selectOption('partial');await next(f,'fit').click();await f.locator('[data-fit-worked]').click();await next(f,'fit').click();await expect(f.getByRole('img',{name:'Tests positifs et cancers connus manqués par seuil'})).toBeVisible();await field(f,'fit','candidate').selectOption('20');await field(f,'fit','inspect').selectOption('50');await next(f,'fit').click();await next(f,'fit').click();await field(f,'fit','conclusion').selectOption('conditional');await field(f,'fit','plan').selectOption('independent');await expect(f).toContainText('Dossier à compléter');expect((await download(f,'fit')).status).toBe('draft');await field(f,'fit','verificationPrediction').selectOption('higher');await field(f,'fit','followup').selectOption('review');await expect(f).toContainText('Dossier pédagogique argumenté');r=await download(f,'fit');expect(r.observed.selected).toBe(20);expect(r.observed.reviewed.positive).toBe(341);expect(r.hypothetical.n).toBe(1000);await field(f,'fit','conclusion').selectOption('approve');expect((await download(f,'fit')).status).toBe('draft');
});


// Preserve the strict viewport invariant and identify the offending elements on failure.
async function expectNoOverflow(page){
 const layout=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left< -1)}).slice(0,20).map(e=>({tag:e.tagName,id:e.id,class:String(e.className?.baseVal??e.className),width:Math.round(e.getBoundingClientRect().width),right:Math.round(e.getBoundingClientRect().right)}))}));
 expect(layout.scrollWidth,JSON.stringify(layout)).toBeLessThanOrEqual(layout.width);
}


test('Bm troponin full dossier: calculation guards, controlled assay and defensible validation plan',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:320,height:900});await ready(page,'game/troponine/','fr');
 const root=page.locator('[data-tro-game]'),next=root.locator('[data-tro-next]');
 const answer=v=>root.locator('[data-tro-answer][value="'+v+'"]').check();
 await root.locator('[data-tro-clear]').click();
 const pilot=k=>root.locator('[data-tro-pilot="'+k+'"]'),run=root.locator('[data-tro-run]');await expect(next).toBeDisabled();await pilot('hypothesis').selectOption('uncertain');await pilot('choice').selectOption('serial');await pilot('prediction').selectOption('different');await run.click();
 await answer(1);await expect(next).toBeDisabled();await answer(0);await next.click();
 await expect(next).toBeDisabled();
 await root.locator('[data-tro-exp-select]').selectOption('90');await expect(root.locator('[data-tro-exp-record]')).toBeDisabled();await pilot('assayPrediction').selectOption('lower');await root.locator('[data-tro-exp-record]').click();await expect(next).toBeDisabled();await answer(1);await expect(next).toBeEnabled();await next.click();
 await answer(1);await expect(next).toBeDisabled();
 await root.locator('[data-tro-calc] input').fill('0x11');await root.locator('[data-tro-calc] button').click();await expect(next).toBeDisabled();
 await root.locator('[data-tro-calc] input').fill('17,09');await root.locator('[data-tro-calc] button').click();await expect(next).toBeEnabled();await next.click();
 await answer(0);await root.locator('[data-tro-calc] input').fill('2,12');await root.locator('[data-tro-calc] button').click();await expect(next).toBeDisabled();
 await root.locator('[data-tro-calc] input').fill('-2,12');await root.locator('[data-tro-calc] button').click();await next.click();
 await answer(1);await root.locator('[data-tro-plan]').selectOption('unrestricted');await expect(next).toBeDisabled();
 await root.locator('[data-tro-plan]').selectOption('conditional');await next.click();
 const pending=page.waitForEvent('download');await root.locator('[data-tro-export]').click();const dl=await pending;const report=JSON.parse(readFileSync(await dl.path(),'utf8'));
 expect(report.validationPlan).toBe('conditional');expect(report.calculations).toEqual({reclassification:'correct',riskDifference:'correct'});expect(report.syntheticExperiment.recovery).toBe(90);
 expect(report.syntheticExperiment.reference.biological).toBe(report.syntheticExperiment.alternative.biological);
 expect(report.syntheticExperiment.alternative.measured).toBeLessThan(report.syntheticExperiment.reference.measured);
 await page.reload();await expect(root.locator('[data-tro-export]')).toBeVisible();await expectNoOverflow(page);
});
for(const width of [320,1440])test('Bm troponin workbench presets and persisted custom settings '+width,async({page})=>{
 await page.setViewportSize({width,height:900});await ready(page,'chapitres/m09/','en');
 const lab=page.locator('[data-tro-lab]').first();
 await lab.locator('[data-tro-preset="falling"]').click();await expect(lab.locator('[data-tro-field="delay"]')).toHaveValue('8');
 await expect(lab.locator('[data-tro-preset="falling"]')).toHaveAttribute('aria-pressed','true');
 await lab.locator('[data-tro-field="delay"]').fill('9');await expect(lab.locator('[data-tro-scenario]')).toHaveText('Custom settings');
 if(width===320){await lab.locator('[data-tro-jump]').click();await expect(lab.locator('[data-tro-plot]')).toBeFocused();}
 await page.reload();await expect(lab.locator('[data-tro-field="delay"]')).toHaveValue('9');await expectNoOverflow(page);
});
test('Bm local paired assay import requires explicit original units and preserves scale-specific limits',async({page})=>{
 await page.setViewportSize({width:390,height:900});await ready(page,'outils/accord/','en');
 const unit=page.locator('[data-pair-field="unit"]'),exp=page.locator('[data-pair-export]'),scale=page.locator('[data-pair-field="scale"]'),bias=page.locator('[data-pair-field="biasLimit"]');
 await page.locator('[data-pair-file]').setInputFiles({name:'fictional.csv',mimeType:'text/csv',buffer:Buffer.from('method_a,method_b\\n1,1.1\\n2,2.1\\n3,3.1\\n'.replaceAll('\\n','\n'))});
 await expect(unit).toBeEnabled();await expect(unit).toHaveValue('pending');await expect(exp).toBeDisabled();
 await unit.selectOption('mgdl');await expect(exp).toBeEnabled();
 await bias.fill('8');await bias.blur();await scale.selectOption('ratio');await bias.fill('12');await bias.blur();await scale.selectOption('absolute');await expect(bias).toHaveValue('8');
 const pending=page.waitForEvent('download');await exp.click();const dl=await pending;const r=JSON.parse(readFileSync(await dl.path(),'utf8'));expect(r.originalFileUnit).toBe('mg/dL');
 await page.locator('[data-pair-clear]').click();await expect(exp).toBeDisabled();await expectNoOverflow(page);
});

// Choice-specific reasoning and decision interpretation on the actual mounted pages.
for(const [lang,width] of [['fr',320],['en',390],['fr',1440],['en',1440]])test('Bm decision practice and readout '+lang+' '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});await ready(page,'exercices/',lang);await focusPanel(page,'practice');
 const practice=page.locator('#dca-practice'),correct=[1,0,2];await expect(practice.locator('[data-dca-answer]')).toHaveCount(9);
 for(let i=0;i<3;i++){
  const feedback=practice.locator('[data-dca-feedback="'+i+'"]');await expect(feedback).toBeHidden();const rationales=[];
  for(let j=0;j<3;j++){const button=practice.locator('[data-dca-answer="'+i+':'+j+'"]');await button.click();await expect(button).toHaveAttribute('aria-pressed','true');await expect(feedback).toBeVisible();await expect(feedback).toHaveAttribute('data-state',j===correct[i]?'correct':'retry');rationales.push(await feedback.innerText());}
  expect(new Set(rationales).size).toBe(3);await feedback.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('decision-practice-'+i+'.png'),animations:'disabled'});
 }
 await practice.locator('#dca-practice-reset').click();await expect(practice.locator('[aria-pressed=true]')).toHaveCount(0);await expect(practice.locator('[data-dca-feedback]:visible')).toHaveCount(0);await expect(practice.locator('[data-dca-answer]').first()).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
 await ready(page,'outils/decision/',lang);const reading=page.locator('#dca-interpretation');await expect(reading).toContainText(lang==='fr'?'bénéfice net théorique maximal':'highest theoretical net benefit');await page.locator('#dca-threshold').fill('40');await expect(reading).toContainText('40 %');await page.locator('#dca-noextra').click();await expect(reading).toContainText(lang==='fr'?'0,00':'0.00');await expect(reading).toContainText(lang==='fr'?'aucune intervention réelle':'does not recommend any real intervention');await reading.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('decision-readout.png'),animations:'disabled'});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
});

// The interpretation ranks the same two-decimal values visible in the table.
for(const [lang,width] of [['fr',320],['en',390]])test('Bm displayed net-benefit ranking '+lang,async({page},info)=>{
 await page.setViewportSize({width,height:900});await ready(page,'outils/decision/',lang);
 const summary=page.locator('#dca-interpretation'),rows=page.locator('#dca-table tr');
 await page.locator('#dca-reset').click();
 async function verify(){
  await expect(rows).toHaveCount(4);
  const table=await rows.evaluateAll(rr=>rr.map(r=>({name:r.querySelector('th').textContent.trim(),nb:Number(r.lastElementChild.textContent.replace(',','.'))})));
  expect(table.every(x=>Number.isFinite(x.nb))).toBe(true);
  const max=Math.max(...table.map(x=>x.nb));
  const leaders=table.filter(x=>x.nb===max).map(x=>x.name).join(' / ');
  await expect(summary).toContainText( leaders+'.');
 }
 await verify();
 for(const [k,v] of [['prevalence','10'],['threshold','36'],['base','0'],['extra','0'],['offset','-3']])await page.locator('#dca-'+k).fill(v);
 await expect(rows.nth(2).locator('td').last()).toHaveText(lang==='fr'?'-40,63':'-40.63');
 await verify();
 await page.locator('#dca-threshold').fill('20');await verify();
 await page.locator('#dca-shift').click();await verify();
 await summary.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('displayed-net-benefit.png'),animations:'disabled'});
});


// M08 compact comparison: preserve real row headers, complete values and
// readable single-line strategy names at narrow mobile widths.
for(const [lang,width] of [['fr',320],['en',390]])test('Bm M08 readable mobile comparison '+lang,async({page},info)=>{
 await page.setViewportSize({width,height:900});await ready(page,'outils/decision/',lang);
 const table=page.locator('#decision table'),rows=table.locator('tbody tr');
 await expect(rows).toHaveCount(4);await expect(rows.locator('th[scope=row]')).toHaveCount(4);
 async function check(){
  await expect(table).toBeVisible();
  const geometry=await table.evaluate(el=>{
   const bounds=el.getBoundingClientRect();
   return {left:bounds.left,right:bounds.right,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
    cells:[...el.querySelectorAll('tbody th,tbody td')].map(cell=>{
     const range=document.createRange();range.selectNodeContents(cell);
     const rects=[...range.getClientRects()].filter(r=>r.width>0);
     const box=cell.getBoundingClientRect();
     return {text:cell.textContent.trim(),lines:new Set(rects.map(r=>Math.round(r.top))).size,
      fits:rects.every(r=>r.left>=box.left-1&&r.right<=box.right+1),fontSize:parseFloat(getComputedStyle(cell).fontSize)};
    })};
  });
  expect(geometry.left).toBeGreaterThanOrEqual(-1);expect(geometry.right).toBeLessThanOrEqual(width+1);
  expect(geometry.scrollWidth).toBeLessThanOrEqual(width+1);expect(geometry.cells).toHaveLength(16);
  for(const cell of geometry.cells){expect(cell.lines,cell.text).toBe(1);expect(cell.fits,cell.text).toBe(true);expect(cell.fontSize).toBeGreaterThanOrEqual(14);}
 }
 await check();
 for(const [k,v] of [['prevalence','5'],['threshold','60'],['base','0'],['extra','0'],['offset','-3']])await page.locator('#dca-'+k).fill(v);
 await check();
 await table.scrollIntoViewIfNeeded();await table.screenshot({path:info.outputPath('decision-mobile-table.png'),animations:'disabled'});
});

for(const [lang,width] of [['fr',320],['en',390],['fr',1440],['en',1440]])test('Bm measured panel navigation '+lang+' '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});await ready(page,'game/',lang);
 const heading= id=>page.locator('#'+id+' > h2');
 async function check(id,focus){
  const h=heading(id);await expect(h).toBeVisible();
  if(focus)await expect(h).toBeFocused();
  await expect.poll(async()=>h.evaluate(el=>{
   const r=el.getBoundingClientRect(),header=document.querySelector('.mirror-header')?.getBoundingClientRect();
   return Boolean(header&&r.top>=Math.max(0,header.bottom)-1&&r.bottom<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1);
  })).toBe(true);
 }
 await focusPanel(page,'assay-study');await check('assay-study',true);
 await focusPanel(page,'fit-study');await check('fit-study',true);
 await page.screenshot({path:info.outputPath('decision-fit-panel-navigation.png'),animations:'disabled'});
 await focusPanel(page,'fit-study');await check('fit-study',true); // same fragment
 await page.goBack();await check('assay-study',false);
 await page.goForward();await check('fit-study',false);
 if(width<600){
  // Exercise an enlarged real sticky shell rather than assuming a static scroll margin.
  await page.addStyleTag({content:'.mirror-header {min-height:145px!important;padding-block:32px!important}'});
  await focusPanel(page,'assay-study');await check('assay-study',true);
  await focusPanel(page,'fit-study');await check('fit-study',true);
  await page.screenshot({path:info.outputPath('decision-fit-panel-expanded-header.png'),animations:'disabled'});
 }
});


// FIT follow-up is an explicit decision, not an implicitly accepted default.
for(const [lang,width] of [['fr',320],['en',390]])test('Bm FIT follow-up wrong choice, persisted correction and export '+lang,async({page},info)=>{
 test.setTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height:900});await ready(page,'game/',lang,'fit-study');
 const c=page.locator('#fit-case'),next=c.locator('[data-fit-nav="1"]'),field=k=>c.locator('[data-fit-field="'+k+'"]');
 const evidence=c.locator('[data-fit-decision-evidence]');
 const status=c.locator('.bm-report');
 async function download(){const p=page.waitForEvent('download');await c.locator('[data-fit-export]').click();const d=await p;return JSON.parse(readFileSync(await d.path(),'utf8'));}
 await c.locator('[data-fit-reset]').click();await runFitControl(c);await next.click();
 await field('verification').selectOption('partial');await next.click();await c.locator('[data-fit-worked]').click();await next.click();
 await field('candidate').selectOption('20');await next.click();await next.click();
 await field('conclusion').selectOption('conditional');await field('plan').selectOption('independent');
 await field('verificationPrediction').selectOption('higher');await expect(field('followup')).toHaveValue('pending');await expect(status).toContainText(lang==='fr'?'Dossier à compléter':'Assessment incomplete');expect((await download()).status).toBe('draft');
 await field('followup').selectOption('close');await expect(evidence).toContainText(lang==='fr'?'Clôture refusée':'Closure rejected');
 await expect(evidence).toContainText(lang==='fr'?'71,2 %':'71.2%');await expect(evidence).toContainText(lang==='fr'?'436/1 514 (28,8 %)':'436/1,514 (28.8%)');await expect(evidence).toContainText(lang==='fr'?'même fenêtre de suivi':'follow-up window');await expect(evidence).toContainText(lang==='fr'?'ne constitue pas une estimation garantie du risque individuel':'not a guaranteed estimate of individual risk');
 await expect(status).toContainText(lang==='fr'?'Dossier à compléter':'Assessment incomplete');let report=await download();expect(report.status).toBe('draft');expect(report.followup.choice).toBe('close');
 await evidence.screenshot({path:info.outputPath('decision-fit-followup-wrong.png')});
 await page.reload();await expect(field('followup')).toHaveValue('close');await expect(evidence).toContainText(lang==='fr'?'Clôture refusée':'Closure rejected');
 await field('followup').focus();await page.keyboard.press('ArrowUp');await page.keyboard.press('Enter');await expect(field('followup')).toHaveValue('review');
 await expect(evidence).toContainText(lang==='fr'?'ne démontre pas un bénéfice clinique':'does not demonstrate clinical benefit');await expect(evidence).toContainText(lang==='fr'?'436/1 514 (28,8 %)':'436/1,514 (28.8%)');await expect(evidence).not.toContainText(lang==='fr'?'Clôture refusée':'Closure rejected');await expect(status).toContainText(lang==='fr'?'Dossier pédagogique argumenté':'Reasoned teaching assessment');
 report=await download();expect(report.status).toBe('reasoned-teaching-assessment');expect(report.followup.choice).toBe('review');expect(report.observed.selected).toBe(20);
 await evidence.screenshot({path:info.outputPath('decision-fit-followup-corrected.png')});
 await page.reload();await expect(field('followup')).toHaveValue('review');await expect(status).toContainText(lang==='fr'?'Dossier pédagogique argumenté':'Reasoned teaching assessment');
 await field('followup').selectOption('close');expect((await download()).status).toBe('draft');await expectNoOverflow(page);
 await c.locator('[data-fit-reset]').click();await expect(c.locator('.bm-case-progress')).toContainText('1/6');await expect(field('followup')).toHaveCount(0);expect(errors).toEqual([]);
});


// Preserve free lab exploration while testing the optional challenge and local history.
for(const [width,lang] of [[320,'fr'],[320,'en'],[390,'en'],[1440,'fr'],[1440,'en']])test('Bm creatinine optional prediction mode '+lang+' '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});await page.goto(base+'chapitres/m03/?lang='+lang);
 const lab=page.locator('[data-creatinine-lab]'),plots=lab.locator('.bm-biology-charts'),prediction=lab.locator('[data-cr-prediction]');
 await expect(plots).toBeVisible();await lab.locator('[data-cr-preset="interference"]').click();await expect(plots).toBeVisible();
 await lab.locator('[data-cr-mode="predict"]').click();await expect(plots).toHaveCount(0);await prediction.selectOption('higher');
 await expect(lab).toContainText(lang==='fr'?'écart positif':'positive difference');await expect(plots).toHaveCount(0);
 await page.reload();await expect(prediction).toHaveValue('higher');await expect(plots).toHaveCount(0);
 await prediction.selectOption('same');await expect(lab).toContainText(lang==='fr'?'écart absolu':'|difference|');await expect(plots).toHaveCount(0);
 await prediction.selectOption('lower');await expect(plots).toBeVisible();
 await expect(lab).toContainText(lang==='fr'?'Prédiction initiale : Supérieur':'Initial prediction: Higher');
 await expect(lab).toContainText(lang==='fr'?'Prédiction finale : Inférieur':'Final prediction: Lower');await expectNoOverflow(page);
 await lab.screenshot({path:info.outputPath('decision-creatinine-lab.png'),animations:'disabled'});
 await page.reload();await expect(plots).toBeVisible();await expect(prediction).toHaveValue('lower');
 await lab.locator('[data-cr-mode="explore"]').click();await expect(plots).toBeVisible();await expect(prediction).toHaveCount(0);
 await lab.locator('[data-cr-mode="predict"]').click();await expect(prediction).toHaveValue('');await expect(plots).toHaveCount(0);
 await lab.locator('[data-cr-mode="explore"]').click();await expect(plots).toBeVisible();
 const transfer=lab.locator('[data-cr-clearance-transfer]'),pick=v=>transfer.locator('[data-cr-clearance-choice][value="'+v+'"]'),figure=transfer.locator('[data-cr-clearance-figure]'),feedback=transfer.locator('[data-cr-clearance-feedback]');
 await expect(figure).toHaveCount(0);await pick('repeat').check();await expect(feedback).toContainText(lang==='fr'?'pas sa cause':'not its cause');
 await pick('later').check();await expect(feedback).toContainText(lang==='fr'?'les deux trajectoires se superposent':'both trajectories overlap');
 await transfer.screenshot({path:info.outputPath('decision-creatinine-clearance-wrong.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 await page.reload();await expect(pick('later')).toBeChecked();await pick('independent').focus();await page.keyboard.press('Space');await expect(pick('independent')).toBeChecked();
 await expect(feedback).toContainText(lang==='fr'?'mesure indépendante idéale':'ideal independent filtration measurement');
 await expect(transfer.locator('[data-cr-clearance-history]')).toContainText(lang==='fr'?'Premier choix : Répéter':'First choice: Repeat');
 const bars=await figure.locator('[data-clearance-part]').evaluateAll(nodes=>nodes.map(el=>parseFloat(el.style.width)));expect(bars).toHaveLength(4);for(let i=0;i<4;i++)expect(Math.abs(bars[i]-[100*5.4/6.6,100*.6/6.6,100*6/6.6,0][i])).toBeLessThanOrEqual(.000051); // six-significant-digit CSS serialization, model values tested separately
 const kinetics=transfer.locator('[data-cr-clearance-kinetics]');await expect(kinetics).toBeVisible();const curves=await kinetics.locator('polyline').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('points')));expect(curves).toHaveLength(2);expect(curves[0]).toBe(curves[1]);await kinetics.screenshot({path:info.outputPath('decision-creatinine-clearance-kinetics.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 await expectNoOverflow(page);await figure.screenshot({path:info.outputPath('decision-creatinine-clearance-figure.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 await pick('independent').scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('decision-creatinine-clearance-viewport.png'),animations:'disabled'});
 const precision=transfer.locator('[data-cr-precision]'),choice=v=>precision.locator('[data-cr-precision-choice][value="'+v+'"]'),fig=precision.locator('[data-cr-precision-figure]'),result=precision.locator('[data-cr-precision-feedback]');
 await expect(fig).toHaveCount(0);await choice('a').check();await expect(result).toContainText(lang==='fr'?'À revoir':'Revise');await choice('b').check();await expect(result).toContainText(lang==='fr'?'À revoir':'Revise');
 await choice('both').focus();await page.keyboard.press('Space');await expect(choice('both')).toBeChecked();await expect(result).toContainText(lang==='fr'?'Exact : 5,7':'Correct: 5.7');await expect(result).toContainText(lang==='fr'?'Les intervalles se chevauchent':'The intervals overlap');
 expect(await fig.locator('[data-cr-precision-interval]').evaluateAll(nodes=>nodes.map(el=>[+el.dataset.lo,+el.dataset.hi]))).toEqual([[5,5.8],[5.6,6.4]]);
 await expect(fig).toContainText(lang==='fr'?'A : 5,0–5,8 L/h ; B : 5,6–6,4 L/h. Pointillé : 5,7 L/h. Échelle tronquée : 4,8–6,6 L/h.':'A: 5.0–5.8 L/h; B: 5.6–6.4 L/h. Dashed line: 5.7 L/h. Truncated scale: 4.8–6.6 L/h.');
 expect(await fig.locator('p').evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(14);

 await expectNoOverflow(page);await precision.screenshot({path:info.outputPath('decision-creatinine-precision.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 const narrow=precision.locator('[data-cr-narrow]'),nchoice=v=>narrow.locator('[data-cr-narrow-choice][value="'+v+'"]'),nfig=narrow.locator('[data-cr-narrow-figure]'),nresult=narrow.locator('[data-cr-narrow-feedback]');
 await expect(nfig).toHaveCount(0);await nchoice('a').check();await expect(nresult).toContainText(lang==='fr'?'au-delà de 5,6':'above 5.6');await nchoice('b').check();await expect(nresult).toContainText(lang==='fr'?'en dessous de 5,8':'below 5.8');await nchoice('neither').focus();await page.keyboard.press('Space');await expect(nchoice('neither')).toBeChecked();await expect(nresult).toContainText(lang==='fr'?'Exact : 5,7':'Correct: 5.7');
 expect(await nfig.locator('[data-cr-narrow-interval]').evaluateAll(nodes=>nodes.map(el=>[+el.dataset.lo,+el.dataset.hi]))).toEqual([[5.2,5.6],[5.8,6.2]]);
 await expectNoOverflow(page);await narrow.screenshot({path:info.outputPath('decision-creatinine-narrow.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});


 const kineticDelay=page.locator('[data-cr-kinetic-delay]'),kp=v=>kineticDelay.locator('[data-cr-kinetic-choice][value="'+v+'"]'),kf=kineticDelay.locator('figure');
 await expect(kineticDelay).toBeVisible();await expect(kf).toHaveCount(0);await kp('instant').check();await expect(kineticDelay.locator('[role=status]')).toContainText(lang==='fr'?'La clairance change immédiatement':'Clearance changes immediately');await kp('unchanged').check();await expect(kineticDelay.locator('[role=status]')).toContainText(lang==='fr'?'Le délai ne signifie pas':'Delay does not mean');
 await kp('gradual').focus();await page.keyboard.press('Space');await expect(kp('gradual')).toBeChecked();await expect(kineticDelay.locator('[role=status]')).toContainText(lang==='fr'?'Correct : le bilan de masse':'Correct: mass balance');await expect(kf).toContainText('72 h');
 await expectNoOverflow(page);await kineticDelay.screenshot({path:info.outputPath('decision-creatinine-kinetic.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 const rcvPanel=lab.locator('[data-cr-variability]'),rcvPick=v=>rcvPanel.locator('[data-cr-variability-choice][value="'+v+'"]'),rcvFigure=rcvPanel.locator('figure');
 await expect(rcvPanel).toBeVisible();await expect(rcvFigure).toHaveCount(0);
 await rcvPick('all').check();await expect(rcvPanel.locator('[role=status]')).toContainText(lang==='fr'?'variabilité biologique':'biological or analytical variation');
 await rcvPick('none').check();await expect(rcvPanel.locator('[role=status]')).toContainText(lang==='fr'?'pas un diagnostic':'not a diagnosis');
 await rcvPick('last').focus();await page.keyboard.press('Space');await expect(rcvPick('last')).toBeChecked();
 await expect(rcvPanel.locator('[role=status]')).toContainText(lang==='fr'?'Correct : +20 %':'Correct: +20%');
 await expect(rcvFigure).toContainText('96 µmol/L');await expect(rcvFigure).toContainText('0–110 µmol/L');
 await expectNoOverflow(page);await rcvPanel.screenshot({path:info.outputPath('decision-creatinine-rcv.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 await page.reload();await expect(rcvPick('last')).toBeChecked();await expect(rcvPanel).toContainText(lang==='fr'?'Premier choix : Toute hausse':'First choice: Any rise');
 await rcvPanel.locator('[data-cr-variability-reset]').click();await expect(rcvFigure).toHaveCount(0);
 await page.reload();await expect(rcvPanel.locator('[data-cr-variability-choice]:checked')).toHaveCount(0);
 const productionPanel=lab.locator('[data-cr-production]'),prodPick=v=>productionPanel.locator('[data-cr-production-choice][value="'+v+'"]'),prodFigure=productionPanel.locator('figure');
 await expect(productionPanel).toBeVisible();await expect(prodFigure).toHaveCount(0);
 await prodPick('yes').check();await expect(productionPanel.locator('[role=status]')).toContainText(lang==='fr'?'rapport production/clairance':'generation/clearance ratio');
 await prodPick('no').focus();await page.keyboard.press('Space');await expect(prodPick('no')).toBeChecked();
 await expect(productionPanel.locator('[role=status]')).toContainText(lang==='fr'?'diminution proportionnelle':'proportional reductions');
 await expect(prodFigure.locator('svg[role=img]')).toBeVisible();await expect(prodFigure.locator('polyline')).toHaveCount(2);
 const trajectory=await prodFigure.locator('tbody tr').evaluateAll(rows=>rows.map(tr=>[...tr.children].map(c=>Number(c.textContent.replace(',','.')))));
 expect(trajectory).toHaveLength(4);for(const [t,a,b,c] of trajectory){expect(a).toBe(b);expect(Math.abs(a-576/6.6)).toBeLessThanOrEqual(.051);expect(Math.abs(c-(576/3.3+(576/6.6-576/3.3)*Math.exp(-3.3*t/42)))).toBeLessThanOrEqual(.051);}
 const table=prodFigure.locator('[data-cr-production-table]');
 const tableFits=async()=>{const layout=await table.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,cells:[...el.querySelectorAll('th,td')].map(c=>{const r=document.createRange();r.selectNodeContents(c);const boxes=[...r.getClientRects()],cell=c.getBoundingClientRect();return {lines:boxes.length,contained:boxes.every(b=>b.left>=cell.left-1&&b.right<=cell.right+1),nowrap:getComputedStyle(c).whiteSpace==='nowrap',font:parseFloat(getComputedStyle(c).fontSize)};})}));expect(layout.scroll).toBeLessThanOrEqual(layout.width+1);expect(layout.cells).toHaveLength(20);for(const cell of layout.cells){expect(cell.lines).toBe(1);expect(cell.contained).toBeTruthy();expect(cell.nowrap).toBeTruthy();expect(cell.font).toBeGreaterThanOrEqual(13);}};
 await tableFits();await table.screenshot({path:info.outputPath('decision-creatinine-production-table.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 await expectNoOverflow(page);await productionPanel.screenshot({path:info.outputPath('decision-creatinine-production.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 await page.reload();await expect(prodPick('no')).toBeChecked();await expect(productionPanel).toContainText(lang==='fr'?'Premier choix : Oui':'First choice: Yes');

 await page.reload();await expect(choice('both')).toBeChecked();await expect(nchoice('neither')).toBeChecked();await expect(kp('gradual')).toBeChecked();await expect(kineticDelay).toContainText(lang==='fr'?'Premier choix : Doublement immédiat':'First choice: Immediate doubling');await expect(nresult).toContainText(lang==='fr'?'Premier choix : Le scénario A':'First choice: Scenario A');await expect(result).toContainText(lang==='fr'?'Premier choix : Le scénario A':'First choice: Scenario A');
 const other=lang==='fr'?'en':'fr';if(width<=1100)await page.locator('[data-mirror-action="menu"]').click();await page.locator('[data-mirror-language="'+other+'"]').click();if(width<=1100)await page.keyboard.press('Escape');
 await expect(page.locator('html')).toHaveAttribute('lang',other);await expect(choice('both')).toBeChecked();await expect(nchoice('neither')).toBeChecked();await expect(nresult).toContainText(other==='fr'?'Exact : 5,7':'Correct: 5.7');await expect(result).toContainText(other==='fr'?'Exact : 5,7':'Correct: 5.7');
 await expect(prodPick('no')).toBeChecked();await expect(productionPanel).toContainText(other==='fr'?'Premier choix : Oui':'First choice: Yes');await tableFits();await productionPanel.locator('[data-cr-production-reset]').click();await expect(prodFigure).toHaveCount(0);
 await expect(kp('gradual')).toBeChecked();await expect(kineticDelay).toContainText(other==='fr'?'Premier choix : Doublement immédiat':'First choice: Immediate doubling');await kineticDelay.locator('[data-cr-kinetic-reset]').click();await expect(kf).toHaveCount(0);
 await pick('later').check();await expect(precision).toHaveCount(0);await pick('independent').check();await expect(fig).toHaveCount(0);
 await transfer.locator('[data-cr-clearance-reset]').click();await page.reload();await expect(transfer.locator('[data-cr-clearance-choice]:checked')).toHaveCount(0);await expect(figure).toHaveCount(0);
});

 // M04: predict before reveal, reason about one threshold crossing, preserve first choice and locale.
for(const [width,lang] of [[320,'fr'],[390,'en'],[1440,'fr'],[1440,'en']])test('Bm M04 calibration threshold transfer '+lang+' '+width,async({page},info)=>{
 await page.setViewportSize({width,height:900});await ready(page,'chapitres/m04/',lang,'agreement-decision');
 const root=page.locator('#agreement-decision'),result=root.locator('#m04-result'),status=root.locator('#m04-status'),pick=v=>root.locator('input[name=m04-choice][value="'+v+'"]');
 await expect(root).toBeVisible();await expect(result).toBeHidden();await root.locator('#m04-save').click();await expect(result).toBeHidden();
 await pick(0).focus();await page.keyboard.press('Space');await root.locator('#m04-save').click();
 await expect(status).toContainText(lang==='fr'?'La corrélation ne supprime pas le biais':'Correlation does not remove bias');await expect(result).toBeVisible();await expect(result).toHaveAttribute('open','');
 await root.locator('#m04-status').scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('decision-m04-wrong-viewport.png'),animations:'disabled'});
 await pick(3).check();await root.locator('#m04-save').click();await expect(status).toContainText(lang==='fr'?'ne fait pas franchir le seuil à tous':'does not move every sample across the threshold');
 await page.reload();await expect(pick(3)).toBeChecked();await expect(result).toHaveAttribute('open','');await expect(status).toContainText('0 / 3');
 await pick(1).focus();await page.keyboard.press('Space');await root.locator('#m04-save').click();await expect(status).toContainText('0 / 1');await expect(status).toContainText(lang==='fr'?'seul 100 → 115':'only 100 → 115');
 await expect(result.locator('tbody tr')).toHaveCount(3);await expect(result.locator('tbody tr').nth(1)).toContainText('<110 → ≥110');
 expect(await result.locator('svg rect').evaluateAll(nodes=>nodes.map(el=>Number(el.getAttribute('width'))))).toEqual([50,65,100,115,150,165]);
 await expect(result.locator('svg line[stroke-dasharray]')).toHaveAttribute('x1','155');
 await expectNoOverflow(page);await result.locator('figure').screenshot({path:info.outputPath('decision-m04-threshold-figure.png'),animations:'disabled',style:'.mirror-header,header{visibility:hidden!important}'});
 await result.locator('figure').scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('decision-m04-figure-viewport.png'),animations:'disabled'});
 const other=lang==='fr'?'en':'fr';if(width<=1100)await page.locator('[data-mirror-action="menu"]').click();await page.locator('[data-mirror-language="'+other+'"]').click();if(width<=1100)await page.keyboard.press('Escape');
 await expect(page.locator('html')).toHaveAttribute('lang',other);await expect(status).toContainText(other==='fr'?'Initiale / actuelle : 0 / 1':'First / current: 0 / 1');await expect(result).toBeVisible();
 await root.locator('#m04-reset').click();await expect(result).toBeHidden();await page.reload();await expect(result).toBeHidden();await expect(root.locator('input:checked')).toHaveCount(0);
});
