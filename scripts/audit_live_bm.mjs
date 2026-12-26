// Run from the exact published portal checkout; requires its installed playwright and @axe-core/playwright.
// A failed scan/route is an execution failure; WCAG violations are reported as findings, not hidden.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const origin=(process.env.PUBLIC_SITE_ORIGIN||'https://rberrah.github.io').replace(/\/$/,'');
const output='quality-audit/biomarkers-visual';
await mkdir(output,{recursive:true});
const manifest=JSON.parse(await readFile('integration/biomarkers-static.json','utf8'));
const routes=Object.keys(manifest).filter(p=>p.endsWith('index.html')).map(p=>p.replace(/index\.html$/,''));
assert.equal(routes.length,22);
assert.equal(Object.keys(manifest).length,70);
assert.equal(manifest['src/creatinine-discordance.mjs'],'328b506b08ef0f89fac315e3a71aa97ebe5d050df5f7de60a1553bd19daf2efc');
assert.equal(manifest['src/mechanism-identifiability.mjs'],'735047f9c478411fa435e8d725789df939e4407f45ab9630988a4ed084d051cf');
const pairs=[
 ['',''],
 ['chapitres/','chapitres/'],
 ['chapitres/m01/','chapitres/clairance-volume-demi-vie/'],
 ['chapitres/m03/','chapitres/clairance-volume-demi-vie/'],
 ['game/','game/'],
 ['laboratoires/','laboratoires/']
];
const assets=[],errors=[],states=[],comparisons=[];
for(const [path,hash] of Object.entries(manifest)){
 try{
  const res=await fetch(origin+'/biomarkers/'+path,{signal:AbortSignal.timeout(20000),cache:'no-store'});
  const actual=createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex');
  const mime=res.headers.get('content-type')||'';
  const type=path.endsWith('.mjs')?/javascript/:path.endsWith('.css')?/text\/css/:path.endsWith('.json')?/application\/json/:/text\/html/;
  assert(res.ok&&type.test(mime)&&actual===hash,'HTTP/MIME/hash mismatch');
  assets.push({path,status:res.status,mime,sha256:actual});
 }catch(error){errors.push({path,error:String(error)})}
}
const cases=routes.flatMap(route=>['fr','en'].map(lang=>({route,lang,width:1440,theme:'light'})));
for(const [route] of pairs)for(const lang of ['fr','en'])for(const theme of ['light','dark'])cases.push({route,lang,width:390,theme});
for(const route of ['outils/accord/','outils/roc/','chapitres/m09/','game/troponine/'])for(const lang of ['fr','en'])for(const theme of ['light','dark'])cases.push({route,lang,width:390,theme});
// Add the actual manipulated Game states, not just the initial catalogue or step.
for(const [kind,route,fragment] of [['cr','game/','#assay-study'],['cr-independent','game/','#assay-interpret'],['fit','game/','#fit-study'],['fit-independent','game/','#fit-interpret'],['tro','game/troponine/','#troponin-guided'],['tro-independent','game/troponine/','#troponin-interpret']])
 for(const width of [320,390,1440])for(const lang of ['fr','en'])for(const theme of ['light','dark'])
  cases.push({route,lang,width,theme,kind,fragment});
const browser=await chromium.launch({headless:true});
async function activeInvestigation(page,kind){
 let root,selector,choice;
 if(kind==='cr'){
  root=page.locator('#assay-case');await root.locator('[data-case-reset]').click();
  const field=k=>root.locator('[data-case-field="'+k+'"]');
  await field('hypothesis').selectOption('uncertain');await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await root.locator('[data-case-run]').click();
  const panel=root.locator('[data-case-observation]').locator('..');
  await panel.locator('details summary').click();
  const lang=await page.locator('html').getAttribute('lang');
  const text=await panel.innerText();
  assert(text.includes(lang==='fr'?'87,27':'87.27')&&text.includes(lang==='fr'?'Plages disjointes':'Disjoint ranges')&&text.includes(lang==='fr'?'Plages superposées ou jointives':'Overlapping or touching ranges'),'Missing guided calculated results or sensitivity');
  const bars=panel.locator('.bm-quantity-fill');assert.equal(await bars.count(),2);
  assert(await bars.evaluateAll(nodes=>nodes.every(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.width>0&&r.left>=p.left-1&&r.right<=p.right+1})),'Guided comparison bar outside scale');
  return root;
 }else if(kind==='cr-independent'){
  root=page.locator('#assay-review');await root.locator('[data-case-reset]').click();
  await root.locator('.bm-identification summary').click();
  selector='[data-case-field="investigation"]';choice='controlled';
 }else if(kind==='fit'){
  root=page.locator('#fit-case');await root.locator('[data-fit-reset]').click();
  const field=k=>root.locator('[data-fit-field="'+k+'"]');
  await field('hypothesis').selectOption('uncertain');await field('experiment').selectOption('controlled');await field('prediction').selectOption('different');await root.locator('[data-fit-run]').click();
  await root.locator('.bm-fit-observation > details > summary').click();
  const panel=root.locator('.bm-identification'),lang=await page.locator('html').getAttribute('lang');
  const text=await panel.innerText();assert(text.includes(lang==='fr'?'Plages disjointes':'Disjoint ranges')&&text.includes(lang==='fr'?'Plages superposées ou jointives':'Overlapping or touching ranges'),'Missing guided FIT bounded error');
  assert.equal(await panel.locator('.bm-identification-band').count(),4,'Missing four bounded-error bands');
  assert(await panel.locator('.bm-identification-band').evaluateAll(nodes=>nodes.every(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.width>0&&r.left>=p.left-1&&r.right<=p.right+1})),'Band outside scale');
  return root;
 }else if(kind==='fit-independent'){
  root=page.locator('#fit-review');await root.locator('[data-fit-reset]').click();
  selector='[data-fit-field="investigation"]';choice='controlled';
  if(!await root.locator(selector).isVisible())await root.locator('.bm-identification summary').click();
 }else if(kind==='tro'){
  root=page.locator('[data-tro-game]');await root.locator('[data-tro-clear]').click();
  const pilot=k=>root.locator('[data-tro-pilot="'+k+'"]');
  await pilot('hypothesis').selectOption('uncertain');await pilot('choice').selectOption('serial');await pilot('prediction').selectOption('different');await root.locator('[data-tro-run]').click();
  await root.locator('.bm-tro-observation > details > summary').click();
  const panel=root.locator('.bm-identification'),lang=await page.locator('html').getAttribute('lang');
  const cards=panel.locator('.bm-identification-band-case');assert.equal(await cards.count(),2);
  for(const card of await cards.all())assert((await card.innerText()).includes(lang==='fr'?'Plages disjointes':'Disjoint ranges'),'Serial bounded-error separation missing');
  assert.equal(await panel.locator('.bm-identification-band').count(),4,'Missing four bounded-error bands');
  assert(await panel.locator('.bm-identification-band').evaluateAll(nodes=>nodes.every(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.width>0&&r.left>=p.left-1&&r.right<=p.right+1})),'Band outside scale');
  return root;
 }else{
  root=page.locator('[data-tro-review]');await root.locator('[data-tro-clear]').click();
  const answer=v=>root.locator('[data-tro-answer][value="'+v+'"]').check(),next=root.locator('[data-tro-next]');
  await answer(1);await root.locator('[data-tro-worked]').click();await next.click();await answer(0);await root.locator('[data-tro-worked]').click();await next.click();
  await answer(1);await root.locator('[data-tro-plan]').selectOption('defer');await next.click();
  selector='[data-tro-investigation]';choice='serial';
  if(!await root.locator(selector).isVisible())await root.locator('.bm-identification summary').click();
 }
 const panel=root.locator('.bm-identification'),select=root.locator(selector);
 await select.waitFor({state:'visible'});
 await select.selectOption(choice);
 await panel.locator('.bm-identification-band-case').nth(1).waitFor({state:'visible'});
 assert.equal(await panel.locator('.bm-identification-band').count(),4,'Missing four bounded-error bands');
 assert(await panel.locator('.bm-identification-band').evaluateAll(nodes=>nodes.every(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.width>0&&r.left>=p.left-1&&r.right<=p.right+1})),'Band outside scale');
 return panel;
}

const pick=async (site,c,scan,filename)=>{
 const ctx=await browser.newContext({viewport:{width:c.width,height:900},colorScheme:c.theme});
 const external=new Set(),pageErrors=[];
 try{
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.add(u.origin);return r.abort()}return r.continue()});
  await ctx.addInitScript(theme=>{try{localStorage.setItem('skipgc','t');localStorage.setItem('pk-theme',theme)}catch{}},c.theme);
  const page=await ctx.newPage();page.on('pageerror',e=>pageErrors.push(e.message));
  const path=site==='biomarkers'?'/biomarkers/'+c.route:'/pharmacometrie/'+c.route;
  const url=origin+path+'?lang='+c.lang+(site==='biomarkers'?(c.fragment||''):'');
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  assert(response?.ok(),'HTTP failure '+url);
  const h=page.locator(site==='biomarkers'?'#main-content h1:visible':'h1:visible').first();
  await h.waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(lang=>document.documentElement.lang===lang,c.lang);
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3000))]));
  const panel=site==='biomarkers'&&c.kind?await activeInvestigation(page,c.kind):null;
  const data=await page.evaluate(site=>{
   const style=e=>{if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return {background:s.backgroundColor,color:s.color,font:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,borderRadius:s.borderRadius,width:Math.round(r.width),height:Math.round(r.height)}};
   const visible=e=>e.getClientRects().length>0;
   const title=site==='biomarkers'?document.querySelector('#main-content h1'):[...document.querySelectorAll('h1')].find(visible);
   const header=document.querySelector(site==='biomarkers'?'.mirror-header':'[data-testid="site-header"]')??document.querySelector('header');
   return {title:document.title,lang:document.documentElement.lang,theme:document.documentElement.dataset.theme,body:style(document.body),header:style(header),h1:style(title),main:style([...document.querySelectorAll('main')].find(visible)??document.querySelector('.hero')),visibleH1:[...document.querySelectorAll('h1')].filter(visible).length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),canonical:document.querySelector('link[rel=canonical]')?.href,nav:header?[...header.querySelectorAll('summary, [aria-label]')].filter(visible).map(e=>e.getAttribute('aria-label')||e.textContent.trim()).slice(0,20):[]};
  },site);
  assert.equal(data.lang,c.lang);
  assert.equal(data.overflow,0,'Horizontal overflow');
  if(site==='biomarkers'){assert.equal(data.visibleH1,1);assert.equal(data.canonical,origin+'/biomarkers/'+c.route)}
  assert.equal(pageErrors.length,0,pageErrors.join('; '));
  let violations=[],incomplete=[];
  if(scan){const a=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22a','wcag22aa']).analyze();
   violations=a.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary}))}));
   incomplete=a.incomplete.map(v=>({id:v.id,nodes:v.nodes.length}));
  }
  if(filename){if(panel)await panel.screenshot({path:output+'/'+filename+'.png',animations:'disabled'});else await page.screenshot({path:output+'/'+filename+'.png',animations:'disabled',fullPage:false})}
  return {site,...c,url,computed:data,violations,incomplete,external:[...external],pageErrors,screenshot:filename?filename+'.png':null};
 }finally{await ctx.close()}
};
try{
 for(const c of cases){
  try{const id=(c.route||'home').replaceAll('/','-').replace(/-$/,'')+'-'+c.lang+'-'+c.width+'-'+c.theme+(c.kind?'-investigation-'+c.kind:'');
   const pair=pairs.find(x=>x[0]===c.route);
   const screenshot=!c.kind&&!!pair&&(c.width===1440&&c.lang==='fr'&&c.theme==='light'||c.width===390&&c.lang==='en'&&c.theme==='dark');
   const biomarkers=await pick('biomarkers',c,true,(screenshot||c.kind)?'biomarkers-'+id:null);states.push(biomarkers);
   if(screenshot){const pmx=await pick('pmx',{...c,route:pair[1]},false,'pmx-'+id);
    comparisons.push({biomarkers:biomarkers.screenshot,pmx:pmx.screenshot,route:c.route,reference:pair[1],lang:c.lang,width:c.width,theme:c.theme,biomarkersComputed:biomarkers.computed,pmxComputed:pmx.computed,backgroundMatch:biomarkers.computed.body.background===pmx.computed.body.background,textColorMatch:biomarkers.computed.body.color===pmx.computed.body.color});
   }
   console.log('BM_AUDIT_STATE '+JSON.stringify({route:c.route,lang:c.lang,width:c.width,theme:c.theme,violations:biomarkers.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))}));
  }catch(error){errors.push({...c,error:String(error)})}
 }
}finally{await browser.close()}
const summary={origin,assetChecks:assets.length,expectedAssets:Object.keys(manifest).length,expectedStates:cases.length,scannedStates:states.length,statesWithViolations:states.filter(x=>x.violations.length).length,comparisonPairs:comparisons.length,investigationStates:states.filter(x=>x.kind).length,investigationStatesWithViolations:states.filter(x=>x.kind&&x.violations.length).length,errors,notes:['Automated axe findings are not full WCAG certification. Screenshots require human visual review. Third-party requests were blocked and logged; no analytics were allowed. Run the existing full Bm Playwright regression separately for responsive UI states, legacy bookmarks, full dossiers and session storage.']};
await writeFile(output+'/results.json',JSON.stringify({summary,assets,states,comparisons},null,2));
console.log('BM_AUDIT_SUMMARY '+JSON.stringify(summary));
if(errors.length||assets.length!==Object.keys(manifest).length||states.length!==cases.length||states.filter(x=>x.kind).length!==72||states.some(x=>x.kind&&x.violations.length))process.exitCode=1;
