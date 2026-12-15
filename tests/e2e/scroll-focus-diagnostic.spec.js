import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Diagnostic only: preserve the public axe checks and record when real scroll regions
// become keyboard accessible. Never turn a timing observation into a WCAG waiver.
async function geometry(page) {
  return page.evaluate(() => ({
    ready: document.readyState, language: document.documentElement.lang,
    fonts: document.fonts.status,
    regions: [...document.querySelectorAll('.prose pre,.prose .math-rendered,.prose .katex-display')].map((el,index)=>{
      const css=getComputedStyle(el);
      return { index, tag:el.tagName, className:el.className,
        section:el.closest('section')?.getAttribute('data-index')??null,
        width:el.clientWidth, scrollWidth:el.scrollWidth,
        height:el.clientHeight, scrollHeight:el.scrollHeight,
        overflowX:css.overflowX, overflowY:css.overflowY,
        tabindex:el.getAttribute('tabindex'), tabIndex:el.tabIndex,
        focusableChildren:[...el.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(child=>
          child.tabIndex>=0&&!child.matches(':disabled')&&!child.closest('[inert]')&&
          child.getClientRects().length>0&&getComputedStyle(child).visibility==='visible').length
      };
    })
  }));
}
async function scan(page){
  const result=await new AxeBuilder({page}).withRules(['scrollable-region-focusable']).analyze();
  return result.violations.flatMap(v=>v.nodes.map(n=>({target:n.target,summary:n.failureSummary})));
}
for(const slug of ['covariates-implementation','tdm','nonmem-modele-structural'])for(const lang of ['fr','en']){
  test(`Scroll focus lifecycle diagnostic: ${slug} ${lang}`,async({page},testInfo)=>{
    await page.setViewportSize({width:1440,height:1000});
    await page.emulateMedia({colorScheme:'light'});
    const response=await page.goto(`/chapitres/${slug}/?lang=${lang}`,{waitUntil:'domcontentloaded'});
    expect(response?.ok()).toBe(true);
    await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
    await expect(page.locator('h1').first()).toBeVisible();
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3000))]));
    const atPublicWait=await geometry(page);
    expect(atPublicWait.regions.length).toBeGreaterThan(0);
    const publicScan=await scan(page);
    const afterScan=await geometry(page);
    await page.waitForLoadState('load');
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
    const settled=await geometry(page);
    const settledScan=await scan(page);
    const evidence={slug,lang,atPublicWait,publicScan,afterScan,settled,settledScan};
    await testInfo.attach('scroll-focus-lifecycle.json',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
    console.log('SCROLL_FOCUS_DIAGNOSTIC '+JSON.stringify(evidence));
    // Findings are observations, not a passing accessibility verdict. The existing
    // public audit and all regular accessibility tests remain unchanged.
  });
}
