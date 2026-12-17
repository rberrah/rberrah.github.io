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


// Controlled comparison: abort network scripts on a fresh navigation rather than
// infer hydration status from a timeout. Record actual sequential Tab focus, not
// merely a programmatic focus() call or the presence of a tabindex attribute.
async function tabProbe(page) {
  const selector='.prose pre,.prose .math-rendered,.prose .katex-display';
  const candidates=await page.evaluate(selector=>[...document.querySelectorAll(selector)]
    .map((el,index)=>({index,width:el.clientWidth,scrollWidth:el.scrollWidth,
      height:el.clientHeight,scrollHeight:el.scrollHeight,
      overflowX:getComputedStyle(el).overflowX,overflowY:getComputedStyle(el).overflowY}))
    .filter(x=>(/auto|scroll/.test(x.overflowX)&&x.scrollWidth>x.width)||
      (/auto|scroll/.test(x.overflowY)&&x.scrollHeight>x.height)),selector);
  const hits=[];
  const trace=[];
  for(let i=0;i<100;i++){
    await page.keyboard.press('Tab');
    const active=await page.evaluate(selector=>{
      const el=document.activeElement;
      return {index:[...document.querySelectorAll(selector)].indexOf(el),
        tag:el?.tagName??null,id:el?.id??null,tabindex:el?.getAttribute('tabindex')??null,
        scrollLeft:el?.scrollLeft??0,scrollTop:el?.scrollTop??0};
    },selector);
    trace.push(active);
    if(candidates.some(x=>x.index===active.index)&&!hits.some(x=>x.index===active.index)){
      const candidate=candidates.find(x=>x.index===active.index);
      const horizontal=/auto|scroll/.test(candidate.overflowX)&&candidate.scrollWidth>candidate.width;
      const key=horizontal?'ArrowRight':'ArrowDown';
      await page.keyboard.press(key);
      // Scroll animations can complete after the keyboard event.
      await page.waitForTimeout(180);
      const after=await page.evaluate(()=>({left:document.activeElement?.scrollLeft??0,
        top:document.activeElement?.scrollTop??0}));
      hits.push({index:active.index,tabStep:i+1,key,before:{left:active.scrollLeft,top:active.scrollTop},after});
    }
    if(candidates.length>0&&hits.length===candidates.length)break;
  }
  return {candidates,hits,trace,tabBudget:100};
}
for(const lang of ['fr','en']){
  test(`Scroll focus controlled script-blocked comparison: ${lang}`,async({browser},testInfo)=>{
    test.setTimeout(90_000);
    const baseURL=testInfo.project.use.baseURL;
    expect(baseURL).toBeTruthy();
    const results=[];
    for(const blockScripts of [true,false]){
      const context=await browser.newContext({baseURL,viewport:{width:1440,height:1000},
        colorScheme:'light',serviceWorkers:'block'});
      try {
        const page=await context.newPage();
        let blocked=0;
        if(blockScripts)await page.route('**/*',route=>{
          if(route.request().resourceType()==='script'){blocked++;return route.abort();}
          return route.continue();
        });
        const response=await page.goto(`/chapitres/covariates-implementation/?lang=${lang}`,{waitUntil:'load'});
        expect(response?.ok()).toBe(true);
        await expect(page.locator('h1').first()).toBeVisible();
        await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
        if(blockScripts)expect(blocked).toBeGreaterThan(0);
        else await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
        const initial=await geometry(page);
        expect(initial.regions.length).toBeGreaterThan(0);
        const tabs=await tabProbe(page);
        const axe=await scan(page);
        results.push({blockScripts,blocked,requestedLanguage:lang,
          actualLanguage:initial.language,initial,tabs,axe});
      }finally{await context.close();}
    }
    const evidence={requestedLanguage:lang,results,
      interpretation:'Script-blocked stress test, not a measured real-world hydration delay; unmatched locale and exhausted tab budget limit inference.'};
    await testInfo.attach('scroll-focus-script-blocked.json',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
    console.log('SCROLL_FOCUS_CONTROLLED '+JSON.stringify(evidence));
  });
}
