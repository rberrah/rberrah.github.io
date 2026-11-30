// Live registry drift is reported for every site. Central pages must be exact;
// consumers in a staged rollout are reported separately, never silently passed.
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const origin=(process.env.PUBLIC_SITE_ORIGIN||'https://rberrah.github.io').replace(/\/$/,'');
const registry=JSON.parse(await readFile('src/lib/content/ecosystem.json','utf8'));
const targets=[
 ['portal','/','[data-testid="portal-ecosystem-menu"]',true,['en']],
 ['overview','/ecosystem/','[data-testid="portal-ecosystem-menu"]',true,['fr','en']],
 ['pmx','/pharmacometrie/','[data-testid="goal-connections"]',true,['fr','en']],
 ['omics','/multiomics/','[data-testid="goal-disciplines"]',false,['fr','en']],
 ['stats','/stats/','[data-testid="goal-ecosystem"],[data-mirror-group="connections"]',false,['fr','en']],
 ['omics2pk','/Omics2PK/','[data-testid="goal-disciplines"]',false,['fr','en']],
 ['pgx','/pgx/','[data-mirror-group="connections"]',false,['fr','en']],
 ['aih','/aih/','[data-mirror-group="connections"]',false,['fr','en']],
 ['bm','/biomarkers/','[data-mirror-group="connections"]',false,['fr','en']]
];
const canonical=url=>new URL(url,origin).href;
const records=[];
const browser=await chromium.launch();
try{
 for(const [site,path,selector,strict,langs] of targets)for(const lang of langs){
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const expected=registry.map(item=>canonical(item.url.replace('https://rberrah.github.io',origin)+(item.localized?'?lang='+lang:'')));
  const result={site,lang,strict,expected,actual:[],missing:[],unexpected:[],ordered:false,language:null,error:null};
  try{
   await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   const page=await ctx.newPage();
   const res=await page.goto(origin+path+'?lang='+lang,{waitUntil:'domcontentloaded',timeout:30000});
   if(!res?.ok())throw Error('HTTP '+res?.status());
   await page.waitForFunction(({selector,lang})=>document.querySelector(selector)?.querySelectorAll('a[href]').length>0&&document.documentElement.lang===lang,{selector,lang},{timeout:12000});
   // Svelte may set html.lang before it reconciles the server-rendered anchors.
   // Observe the entire ordered localized registry within the same bounded readiness window.
   // A persistent mismatch remains drift (or failure for a strict central target).
   try {
    await page.waitForFunction(({selector,lang,expected})=>{
     const root=document.querySelector(selector);
     return document.documentElement.lang===lang&&!!root&&
      JSON.stringify([...root.querySelectorAll('a[href]')].map(a=>a.href))===JSON.stringify(expected);
    },{selector,lang,expected},{timeout:12000});
   }catch(e){if(e?.name!=='TimeoutError')throw e;}
   result.language=await page.locator('html').getAttribute('lang');
   result.actual=await page.locator(selector).first().locator('a[href]').evaluateAll(nodes=>nodes.map(a=>a.href));
   result.missing=expected.filter(x=>!result.actual.includes(x));
   result.unexpected=result.actual.filter(x=>!expected.includes(x));
   result.ordered=JSON.stringify(expected)===JSON.stringify(result.actual);
  }catch(e){result.error=String(e);result.missing=expected;}
  finally{await ctx.close();}
  records.push(result);
 }
}finally{await browser.close();}
const exact=records.filter(r=>r.ordered&&!r.error&&r.language===r.lang);
const failed=records.filter(r=>r.strict&&(!r.ordered||r.error||r.language!==r.lang));
const summary={checked:records.length,exact:exact.length,centralFailures:failed.map(r=>r.site+':'+r.lang),drift:records.filter(r=>!exact.includes(r)).map(r=>({site:r.site,lang:r.lang,missing:r.missing,unexpected:r.unexpected,error:r.error}))};
await mkdir('quality-audit',{recursive:true});await writeFile('quality-audit/ecosystem-registry.json',JSON.stringify({summary,records},null,2));
console.log('ECOSYSTEM_REGISTRY_SUMMARY '+JSON.stringify(summary));
if(failed.length)process.exitCode=1;
