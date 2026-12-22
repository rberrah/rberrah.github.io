import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

for (const route of [
  '/?lang=en',
  '/chapitres/clairance-volume-demi-vie/?lang=en',
  '/laboratoires/?lang=en',
  '/pk/?lang=en',
  '/playground/?lang=en'
]) {
  test(`automated accessibility checks ${route}`, async ({ page }) => {
    await page.goto(route);
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const serious = result.violations
      .filter((violation) => ['critical', 'serious'].includes(violation.impact ?? ''))
      .map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join('; ')}`);
    expect(serious).toEqual([]);
  });
}

test('keyboard navigation and non-drag alternatives remain available', async ({ page }) => {
  await page.goto('/pk/?lang=en');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toBeVisible();
  await expect(page.locator('.canvas .node').first()).toHaveAttribute('tabindex', '0');
  await page.locator('.canvas .node').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('spinbutton', { name: 'Dose (mg)' })).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: 'Dose (mg)' })).toBeEditable();
});

test('ML comparison bars have permitted accessible image names', async ({page})=>{
  await page.goto('/ml/?lang=en');
  const bars=page.locator('.bar-line .track');
  await expect(bars.first()).toBeVisible();
  expect(await bars.count()).toBeGreaterThan(0);
  for(const bar of await bars.all()){
    await expect(bar).toHaveAttribute('role','img');
    await expect(bar).toHaveAttribute('aria-label',/\S/);
  }
  const audit=await new AxeBuilder({page}).withRules(['aria-prohibited-attr']).analyze();
  expect(audit.violations).toEqual([]);
});

test('glossary related-resource targets are at least 24px high',async({page})=>{
  await page.goto('/glossaire/?lang=en');
  const links=page.locator('.links a,.relations a');
  await expect(links.first()).toBeVisible();
  const targets=await links.evaluateAll(nodes=>nodes.map(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height}))); 
  expect(targets.every(({height})=>height>=24)).toBe(true);
  const related=await page.locator('.relations a').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().width));
  expect(related.every(width=>width>=24)).toBe(true);
});

test('overflow code blocks gain keyboard access without changing the source text',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/chapitres/nonmem-modele-structural/?lang=en');
  const pre=page.locator('.prose pre').first();
  await expect(pre).toBeVisible();
  await pre.evaluate(el=>{el.style.maxWidth='100px';el.style.width='100px';el.style.overflowX='auto';});
  await expect.poll(()=>pre.evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(true);
  await expect(pre).toHaveAttribute('tabindex','0');
  await pre.focus();
  await expect(pre).toBeFocused();
});

test('scroll access covers one-pixel and dynamic overflow without redundant stops', async ({page})=>{
  const source=await readFile(new URL('../../src/lib/utils/scrollKeyboardAccess.js',import.meta.url),'utf8');
  await page.setContent('<style>pre{width:100px;overflow:auto}span.wide{display:inline-block;width:101px}</style><main><pre id="one"><span class="wide">x</span></pre><pre id="short">short</pre><pre id="hidden"><span class="wide">x</span><button hidden>hidden</button></pre><pre id="authored" tabindex="0">short</pre><pre id="fallback-wide" tabindex="0" data-scroll-keyboard-fallback><span class="wide">x</span></pre><pre id="fallback-short" tabindex="0" data-scroll-keyboard-fallback>short</pre></main>');
  await page.addScriptTag({content:source.replace('export function','function')+'\nwindow.__scrollAccess=scrollKeyboardAccess(document.querySelector("main"),true);'});
  await expect(page.locator('#one')).toHaveAttribute('tabindex','0');
  await expect(page.locator('#hidden')).toHaveAttribute('tabindex','0');
  await expect(page.locator('#short')).not.toHaveAttribute('tabindex','0');
  await expect(page.locator('#fallback-wide')).toHaveAttribute('tabindex','0');
  await expect(page.locator('#fallback-short')).not.toHaveAttribute('tabindex','0');
  await expect(page.locator('[data-scroll-keyboard-fallback]')).toHaveCount(0);
  await page.locator('#short').evaluate(el=>{el.innerHTML='<span class="wide">x</span>';});
  await expect(page.locator('#short')).toHaveAttribute('tabindex','0');
  await page.locator('#short span').evaluate(el=>{el.style.width='10px';});
  await expect(page.locator('#short')).not.toHaveAttribute('tabindex','0');
  await page.locator('#hidden button').evaluate(el=>{el.hidden=false;});
  await expect(page.locator('#hidden')).not.toHaveAttribute('tabindex','0');
  await page.evaluate(()=>window.__scrollAccess.destroy());
  await expect(page.locator('#one')).not.toHaveAttribute('tabindex','0');
  await expect(page.locator('#authored')).toHaveAttribute('tabindex','0');
  await expect(page.locator('#fallback-wide')).not.toHaveAttribute('tabindex','0');
});
test('native range targets on PD and FIH have 24px minimum height',async({page})=>{
  for(const route of ['/chapitres/pd-direct/?lang=en','/chapitres/trials-fih/?lang=en']){
    await page.goto(route);
    const range=page.locator('input[type="range"]').first();
    await expect(range).toBeVisible();
    expect((await range.boundingBox())?.height).toBeGreaterThanOrEqual(24);
  }
});

// The green used for a PD curve is not necessarily readable as small text.
for (const slug of ['pd-tolerance', 'pd-survival']) {
  for (const theme of ['light', 'dark']) {
    test(`PD numeric readout contrast: ${slug}, ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.goto(`/chapitres/${slug}/?lang=en`);
      const values = page.locator('.viz-panel label.s strong');
      await expect(values.first()).toBeVisible();
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
      await expect.poll(() => values.evaluateAll(elements => elements.every(el => {
        const style = getComputedStyle(el);
        const hex = style.getPropertyValue('--accent-pd').trim();
        if (!/^#[0-9a-f]{6}$/i.test(hex)) return false;
        const channels = hex.slice(1).match(/../g).map(x => parseInt(x, 16));
        return style.color === `rgb(${channels.join(', ')})`;
      }))).toBe(true);
      const result = await new AxeBuilder({ page })
        .include('.viz-panel label.s strong').withRules(['color-contrast']).analyze();
      expect(result.violations).toEqual([]);
    });
  }
}


// Validation chart colors remain unchanged; small numeric readouts use the theme ink.
for (const slug of ['valid-gof','valid-uncertainty']) for (const theme of ['light','dark']) {
  test(`Validation numeric readout contrast: ${slug}, ${theme}`, async ({page})=>{
    await page.setViewportSize({width:1440,height:900});
    await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
    await page.goto(`/chapitres/${slug}/?lang=en`);
    await page.evaluate(t=>{document.documentElement.dataset.theme=t;},theme);
    const values=page.locator('.viz-panel label.s strong');
    await expect(values.first()).toBeVisible();
    await expect.poll(()=>values.evaluateAll(elements=>elements.length>0&&elements.every(el=>{
      const style=getComputedStyle(el),hex=style.getPropertyValue('--text-primary').trim();
      if(!/^#[0-9a-f]{6}$/i.test(hex))return false;
      return style.color===`rgb(${hex.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')})`;
    }))).toBe(true);
    expect((await new AxeBuilder({page}).include('.viz-panel label.s strong').withRules(['color-contrast']).analyze()).violations).toEqual([]);
  });
}
for(const lang of ['fr','en'])for(const theme of ['light','dark']){
  test(`Worked example numeric readout contrast: ${lang}, ${theme}`,async({page})=>{
    await page.setViewportSize({width:1440,height:900});
    await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
    await page.goto(`/exemple/?lang=${lang}`);
    await page.evaluate(t=>{document.documentElement.dataset.theme=t;},theme);
    const values=page.locator('label.s strong');
    await expect(values.first()).toBeVisible();
    expect(await values.count()).toBeGreaterThanOrEqual(4);
    expect((await new AxeBuilder({page}).include('label.s strong').withRules(['color-contrast']).analyze()).violations).toEqual([]);
  });
}

// Selected covariate labels must override the generic readout span color.
for(const lang of ['fr','en'])for(const theme of ['light','dark']){
  test(`Variable importance selected-chip contrast: ${lang}, ${theme}`,async({page})=>{
    await page.setViewportSize({width:1440,height:900});
    await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
    await page.goto(`/chapitres/ai-featselect/?lang=${lang}`);
    await page.evaluate(t=>{document.documentElement.dataset.theme=t;},theme);
    const chips=page.getByTestId('variable-importance-lab').locator('.readout .chip');
    await expect(chips.first()).toBeVisible();
    await expect.poll(()=>chips.evaluateAll(elements=>elements.length>0&&elements.every(el=>{
      const style=getComputedStyle(el);
      let hex=style.getPropertyValue('--bg-tertiary').trim();
      // The production CSS minifier can shorten #ffffff to #fff.
      if(/^#[0-9a-f]{3}$/i.test(hex))hex='#'+hex.slice(1).split('').map(x=>x+x).join('');
      if(!/^#[0-9a-f]{6}$/i.test(hex))return false;
      const channels=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
      return style.color===`rgb(${channels.join(', ')})`;
    }))).toBe(true);
    expect((await new AxeBuilder({page}).include('[data-testid="variable-importance-lab"] .chip').withRules(['color-contrast']).analyze()).violations).toEqual([]);
  });
}

test('chapter overflow is keyboard scrollable after hydration', async ({page}) => {
  await page.setViewportSize({width:320,height:844});
  await page.goto('/chapitres/nonmem-modele-structural/?lang=en');
  const pre=page.locator('.prose pre').first();
  await expect(pre).toBeVisible();
  await pre.evaluate(el=>{el.style.width='100px';el.style.maxWidth='100px';el.style.overflowX='auto';});
  await expect(pre).toHaveAttribute('tabindex','0');
  await pre.focus();
  await expect(pre).toBeFocused();
  await pre.evaluate(el=>{el.scrollLeft=0;});
  await page.keyboard.press('ArrowRight');
  await expect.poll(()=>pre.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
  const audit=await new AxeBuilder({page}).include('.prose').withRules(['scrollable-region-focusable']).analyze();
  expect(audit.violations).toEqual([]);
});


// Reproduce natural regions from the public 2026-12-22 audit instead of
// forcing a narrow width on a synthetic code block. Log the early audit
// state and the settled state separately: a passing settled check does
// not erase an early public audit finding.
for (const slug of ['nlmixr2-avance', 'nlmixr2-variabilite', 'monolix-variabilite', 'tdm', 'mab-tmdd']) {
  test(`natural public overflow diagnostic: ${slug} FR desktop`, async ({page}) => {
    const selector='.prose pre, .prose .math-rendered, .prose .katex-display';
    const sample=()=>page.locator(selector).evaluateAll(elements=>elements.flatMap((el,i)=>{
      const s=getComputedStyle(el);
      const horizontal=/(auto|scroll)/.test(s.overflowX)&&el.scrollWidth>el.clientWidth;
      const vertical=/(auto|scroll)/.test(s.overflowY)&&el.scrollHeight>el.clientHeight;
      if(!horizontal&&!vertical)return [];
      const child=Array.from(el.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')).some(x=>
        x instanceof HTMLElement&&x.tabIndex>=0&&!x.matches(':disabled')&&!x.closest('[inert]')&&
        x.getClientRects().length>0&&getComputedStyle(x).visibility==='visible');
      return [{i,tag:el.tagName,cls:el.className,horizontal,vertical,tabIndex:el.tabIndex,
        width:el.clientWidth,scrollWidth:el.scrollWidth,height:el.clientHeight,scrollHeight:el.scrollHeight,
        accessible:el.tabIndex>=0||child}];
    }));
    const rule=()=>new AxeBuilder({page}).include('.prose').withRules(['scrollable-region-focusable']).analyze();
    await page.setViewportSize({width:1440,height:1000});
    await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
    await page.goto(`/chapitres/${slug}/?lang=fr`,{waitUntil:'domcontentloaded'});
    await expect(page.locator('html')).toHaveAttribute('lang','fr');
    await expect(page.getByTestId('chapter-title')).toBeVisible();
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3000))]));
    const early=await sample(), earlyAudit=await rule();
    console.log('NATURAL_OVERFLOW_EARLY '+JSON.stringify({slug,regions:early,axeTargets:earlyAudit.violations.flatMap(v=>v.nodes.map(n=>n.target))}));
    try{
      await expect.poll(async()=> (await sample()).filter(x=>!x.accessible),{timeout:10000}).toEqual([]);
      const lateAudit=await rule();
      expect(lateAudit.violations).toEqual([]);
      const current=await sample();
      if(slug.startsWith('nlmixr2')||slug.startsWith('monolix')){
        const natural=current.find(x=>x.tag==='PRE'&&x.horizontal&&x.tabIndex===0);
        expect(natural,'Natural overflowing PRE in the audited code chapter').toBeDefined();
        const pre=page.locator(selector).nth(natural.i);
        await pre.focus();await expect(pre).toBeFocused();
        const before=await pre.evaluate(el=>el.scrollLeft);
        await page.keyboard.press('ArrowRight');
        await expect.poll(()=>pre.evaluate(el=>el.scrollLeft)).toBeGreaterThan(before);
      }
    }finally{
      console.log('NATURAL_OVERFLOW_SETTLED '+JSON.stringify({slug,regions:await sample()}));
    }
  });
}

 
// A slow or unavailable application script must not strand the initial generated
// code or display-math content. This test exercises actual prerendered pages.
for(const [slug,selector] of [['nlmixr2-avance','.prose pre'],['mab-tmdd','.prose .katex-display']]){
 test(`prerendered scroll region keyboard access without hydration: ${slug}`,async({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.route('**/*',route=>route.request().resourceType()==='script'?route.abort():route.continue());
  await page.goto('/chapitres/'+slug+'/?lang=fr',{waitUntil:'domcontentloaded'});
  await page.locator('h1').first().waitFor({state:'visible'});
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3000))]));
  const regions=page.locator(selector);
  const index=await regions.evaluateAll(nodes=>nodes.findIndex(el=>/auto|scroll/.test(getComputedStyle(el).overflowX)&&el.scrollWidth>el.clientWidth));
  expect(index,'Naturally overflowing initial region, no artificial width').toBeGreaterThanOrEqual(0);
  const region=regions.nth(index);
  await expect(region).toHaveAttribute('data-scroll-keyboard-fallback','');
  await expect(region).toHaveAttribute('tabindex','0');
  await region.focus();await expect(region).toBeFocused();
  await region.evaluate(el=>{el.scrollLeft=0;});
  await page.keyboard.press('ArrowRight');
  await expect.poll(()=>region.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
 });
}
