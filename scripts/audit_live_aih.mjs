// Run from the exact published portal checkout; requires its installed playwright and @axe-core/playwright.
// A failed scan/route is an execution failure; WCAG violations are reported as findings, not hidden.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const origin=(process.env.PUBLIC_SITE_ORIGIN||'https://rberrah.github.io').replace(/\/$/,'');
const output='quality-audit/aih-visual';
await mkdir(output,{recursive:true});
const manifest=JSON.parse(await readFile('integration/aih-static.json','utf8'));
const routes=Object.keys(manifest).filter(p=>p.endsWith('index.html')).map(p=>p.replace(/index\.html$/,''));
assert.equal(routes.length,61);
assert.equal(Object.keys(manifest).length,110);
const pairs=[
 ['',''],
 ['chapitres/','chapitres/'],
 ['chapitres/clinical-calibration/','chapitres/clairance-volume-demi-vie/'],
 ['game/','game/'],
 ['laboratoires/','laboratoires/'],
 ['game/interpretation/','game/'],
 ['game/comparison/','game/'],
 ['game/development/','game/']
];
const assets=[],errors=[],states=[],comparisons=[];
for(const [path,hash] of Object.entries(manifest)){
 try{
  const res=await fetch(origin+'/aih/'+path,{signal:AbortSignal.timeout(20000),cache:'no-store'});
  const actual=createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex');
  const mime=res.headers.get('content-type')||'';
  const type=path.endsWith('.mjs')?/javascript/:path.endsWith('.css')?/text\/css/:path.endsWith('.json')?/application\/json/:path.endsWith('.txt')?/text\/plain/:/text\/html/;
  assert(res.ok&&type.test(mime)&&actual===hash,'HTTP/MIME/hash mismatch');
  assets.push({path,status:res.status,mime,sha256:actual});
 }catch(error){errors.push({path,error:String(error)})}
}
const cases=routes.flatMap(route=>['fr','en'].map(lang=>({route,lang,width:1440,theme:'light'})));
for(const [route] of pairs)for(const lang of ['fr','en'])for(const theme of ['light','dark'])cases.push({route,lang,width:390,theme});
for(const route of ['game/interpretation/','game/comparison/','game/development/'])for(const lang of ['fr','en'])cases.push({route,lang,width:390,theme:lang==='fr'?'light':'dark',stage:'final'});
const browser=await chromium.launch({headless:true});
async function followFinal(page,route){
 const click=id=>page.locator('#'+id).click(), select=(id,v)=>page.locator('#'+id).selectOption(v);
 if(route==='game/comparison/'){
  await click('ens-next');
  await select('ens-family','oracle');
  await select('ens-family','logistic-interaction');
  await click('ens-next');await select('ens-choice','logistic-interaction');await click('ens-lock');
  assert(await page.locator('#ens-result').isVisible(),'Comparison final report not revealed');
  assert.equal(await page.locator('#ens-choice').isVisible(),false,'Comparison protocol remains editable');
 }else if(route==='game/interpretation/'){
  await click('ij-next');await click('ij-next');await select('ij-method','full');await click('ij-next');
  assert(await page.locator('#interpret-game table').count()>=3,'Interpretation final tables missing');
  assert.equal(await page.locator('#ij-method').count(),0,'Interpretation protocol remains editable');
 }else if(route==='game/development/'){
  await click('dg-next');await click('dg-leak');await click('dg-next');await click('dg-next');await click('dg-next');
  assert.equal(await page.locator('#development-game svg').count(),2,'Development final plots missing');
  assert.equal(await page.locator('#dg-family').count(),0,'Development protocol remains editable');
 }else throw Error('Unknown journey '+route);
}
const pick=async (site,c,scan,filename)=>{
 const ctx=await browser.newContext({viewport:{width:c.width,height:900},colorScheme:c.theme});
 const external=new Set(),pageErrors=[];
 try{
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.add(u.origin);return r.abort()}return r.continue()});
  await ctx.addInitScript(theme=>{try{localStorage.setItem('skipgc','t');localStorage.setItem('pk-theme',theme)}catch{}},c.theme);
  const page=await ctx.newPage();page.on('pageerror',e=>pageErrors.push(e.message));
  const path=site==='aih'?'/aih/'+c.route:'/pharmacometrie/'+c.route;
  const url=origin+path+'?lang='+c.lang;
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  assert(response?.ok(),'HTTP failure '+url);
  const h=page.locator(site==='aih'?'#main-content h1:visible':'h1:visible').first();
  await h.waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(lang=>document.documentElement.lang===lang,c.lang);
  if(site==='aih'&&c.stage==='final')await followFinal(page,c.route);
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3000))]));
  const data=await page.evaluate(site=>{
   const style=e=>{if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return {background:s.backgroundColor,color:s.color,font:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,borderRadius:s.borderRadius,width:Math.round(r.width),height:Math.round(r.height)}};
   const visible=e=>e.getClientRects().length>0;
   const title=site==='aih'?document.querySelector('#main-content h1'):[...document.querySelectorAll('h1')].find(visible);
   const header=document.querySelector(site==='aih'?'.mirror-header':'[data-testid="site-header"]')??document.querySelector('header');
   return {title:document.title,lang:document.documentElement.lang,theme:document.documentElement.dataset.theme,body:style(document.body),header:style(header),h1:style(title),main:style([...document.querySelectorAll('main')].find(visible)??document.querySelector('.hero')),visibleH1:[...document.querySelectorAll('h1')].filter(visible).length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),canonical:document.querySelector('link[rel=canonical]')?.href,nav:header?[...header.querySelectorAll('summary, [aria-label]')].filter(visible).map(e=>e.getAttribute('aria-label')||e.textContent.trim()).slice(0,20):[]};
  },site);
  assert.equal(data.lang,c.lang);
  assert.equal(data.overflow,0,'Horizontal overflow');
  if(site==='aih'){assert.equal(data.visibleH1,1);assert.equal(data.canonical,origin+'/aih/'+c.route)}
  assert.equal(pageErrors.length,0,pageErrors.join('; '));
  let violations=[],incomplete=[];
  if(scan){const a=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();
   violations=a.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary}))}));
   incomplete=a.incomplete.map(v=>({id:v.id,nodes:v.nodes.length}));
  }
  if(filename)await page.screenshot({path:output+'/'+filename+'.png',animations:'disabled',fullPage:false});
  return {site,...c,url,computed:data,violations,incomplete,external:[...external],pageErrors,screenshot:filename?filename+'.png':null};
 }finally{await ctx.close()}
};
try{
 for(const c of cases){
  try{const id=(c.route||'home').replaceAll('/','-').replace(/-$/,'')+'-'+c.lang+'-'+c.width+'-'+c.theme+(c.stage?'-'+c.stage:'');
   const pair=pairs.find(x=>x[0]===c.route);
   const screenshot=!c.stage&&!!pair&&(c.width===1440&&c.lang==='fr'&&c.theme==='light'||c.width===390&&c.lang==='en'&&c.theme==='dark');
   const aih=await pick('aih',c,true,screenshot||c.stage==='final'?'aih-'+id:null);states.push(aih);
   if(screenshot){const pmx=await pick('pmx',{...c,route:pair[1]},false,'pmx-'+id);
    comparisons.push({aih:aih.screenshot,pmx:pmx.screenshot,route:c.route,reference:pair[1],lang:c.lang,width:c.width,theme:c.theme,aihComputed:aih.computed,pmxComputed:pmx.computed,backgroundMatch:aih.computed.body.background===pmx.computed.body.background,textColorMatch:aih.computed.body.color===pmx.computed.body.color});
   }
   console.log('AIH_AUDIT_STATE '+JSON.stringify({route:c.route,lang:c.lang,width:c.width,theme:c.theme,stage:c.stage||'initial',violations:aih.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))}));
  }catch(error){errors.push({...c,error:String(error)})}
 }
}finally{await browser.close()}
const summary={origin,assetChecks:assets.length,expectedAssets:Object.keys(manifest).length,expectedStates:cases.length,scannedStates:states.length,statesWithViolations:states.filter(x=>x.violations.length).length,comparisonPairs:comparisons.length,errors,notes:['Automated axe findings are not full WCAG certification. Screenshots require human visual review. Third-party requests were blocked and logged; no analytics were allowed. The assembled AIH Playwright gate covers all 61 routes and every journey step; six live final states additionally test the deployed interactive flows.']};
await writeFile(output+'/results.json',JSON.stringify({summary,assets,states,comparisons},null,2));
console.log('AIH_AUDIT_SUMMARY '+JSON.stringify(summary));
if(errors.length||assets.length!==Object.keys(manifest).length||states.length!==cases.length)process.exitCode=1;
