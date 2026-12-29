// Run from the exact published portal checkout; requires its installed playwright and @axe-core/playwright.
// A failed scan/route is an execution failure; WCAG violations are reported as findings, not hidden.
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const origin=(process.env.PUBLIC_SITE_ORIGIN||'https://rberrah.github.io').replace(/\/$/,'');
const output='quality-audit/pgx-visual';
await mkdir(output,{recursive:true});
const manifest=JSON.parse(await readFile('integration/pgx-static.json','utf8'));
const routes=Object.keys(manifest).filter(p=>p.endsWith('index.html')).map(p=>p.replace(/index\.html$/,''));
assert.equal(routes.length,17);
const pairs=[
 ['',''],
 ['chapitres/','chapitres/'],
 ['chapitres/phenoconversion-pk/','chapitres/clairance-volume-demi-vie/'],
 ['game/','game/'],
 ['laboratoires/','laboratoires/']
];
const assets=[],errors=[],states=[],comparisons=[];
for(const [path,hash] of Object.entries(manifest)){
 try{
  const res=await fetch(origin+'/pgx/'+path,{signal:AbortSignal.timeout(20000),cache:'no-store'});
  const actual=createHash('sha256').update(Buffer.from(await res.arrayBuffer())).digest('hex');
  const mime=res.headers.get('content-type')||'';
  const type=path.endsWith('.mjs')?/javascript/:path.endsWith('.css')?/text\/css/:path.endsWith('.json')?/application\/json/:/text\/html/;
  assert(res.ok&&type.test(mime)&&actual===hash,'HTTP/MIME/hash mismatch');
  assets.push({path,status:res.status,mime,sha256:actual});
 }catch(error){errors.push({path,error:String(error)})}
}
const cases=routes.flatMap(route=>['fr','en'].map(lang=>({route,lang,width:1440,theme:'light'})));
for(const [route] of pairs)for(const lang of ['fr','en'])for(const theme of ['light','dark'])cases.push({route,lang,width:390,theme});
// Connected-case and native workshop states: both locales, complementary viewport/theme pairs.
if(Object.hasOwn(manifest,'case-game.mjs')){
 for(const lang of ['fr','en']){
  const width=lang==='fr'?1440:390,theme=lang==='fr'?'light':'dark';
  for(const dossier of ['mechanistic','phenotype','prepare'])for(let stage=0;stage<7;stage++)cases.push({route:'game/',lang,width,theme,dossier,stage});
  for(const tool of ['allele','modifiers','ratio','inverse','geneva-single','geneva-pgp','geneva-auc','geneva-pgp-auc','geneva-inflammation','ratio-s2','inflammation-lloret'])cases.push({route:'outils/',lang,width,theme,tool});
 }
}
// Curriculum-specific anchors, actual visible figures in complementary language/theme/width states.
for(const lang of ['fr','en']){
 const width=lang==='fr'?1440:390,theme=lang==='fr'?'light':'dark';
 for(const [route,anchor,target] of [
 ['chapitres/genetique-transmission/','','#inh-chrom-figure'],
 ['chapitres/omiques-fonction/','','#omics-pgx-course .pgx-chain-node'],
 ['chapitres/omiques-fonction/','','#omx-dynamics #dyn-output'],
 ['chapitres/omiques-fonction/','','#omx-functional #func-output'],
 ['chapitres/methodes-controle-qualite/','','#cn-output'],
 ['chapitres/pharmacogenes-transporteurs/','','#enzyme-exposure-figure'],
 ['chapitres/pharmacogenes-transporteurs/','','#kin-values'],
 ['chapitres/pharmacogenes-transporteurs/','','#tis-course-diagram'],
 ['laboratoires/','induction-module','#ind-milestones'],
 ['laboratoires/','phenotype-module','#phen-chart']
 ])cases.push({route,lang,width,theme,anchor,target});
}
const browser=await chromium.launch({headless:true});
const pick=async (site,c,scan,filename)=>{
 const ctx=await browser.newContext({viewport:{width:c.width,height:900},colorScheme:c.theme});
 const external=new Set(),pageErrors=[];
 try{
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.add(u.origin);return r.abort()}return r.continue()});
  await ctx.addInitScript(theme=>{try{localStorage.setItem('skipgc','t');localStorage.setItem('pk-theme',theme)}catch{}},c.theme);
  const page=await ctx.newPage();page.on('pageerror',e=>pageErrors.push(e.message));
  const path=site==='pgx'?'/pgx/'+c.route:'/pharmacometrie/'+c.route;
  const url=origin+path+'?lang='+c.lang+(site==='pgx'?(c.dossier?'#case-'+c.dossier:c.anchor?'#'+c.anchor:''):'');
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  assert(response?.ok(),'HTTP failure '+url);
  const h=page.locator(site==='pgx'?'#mirror-content h1:visible':'h1:visible').first();
  await h.waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(lang=>document.documentElement.lang===lang,c.lang);
  if(site==='pgx'&&c.dossier){
   await page.locator('#case-heading').waitFor({state:'visible'});
   await page.locator('#case-reset').click();
   async function prepareStage(i){
    if(c.dossier==='prepare'){if(i===1)await page.locator('#case-pop').selectOption('actionable');if(i===2)await page.locator('#case-preparePrediction').selectOption('lower');if(i===4){await page.locator('#case-prepareMix').selectOption('weighted');await page.locator('#case-prepareJoint').selectOption('common');}if(i===5){await page.locator('#case-prepareTransport').selectOption('larger');await page.locator('#case-prepareBenefit').selectOption('b');await page.locator('#case-prepareEvidence').selectOption('joint');await page.locator('#case-prepareLocal').selectOption('forecast');assert.equal(await page.locator('#case-next').isDisabled(),true,'Wrong prepareLocal must block progression');await page.reload({waitUntil:'domcontentloaded'});await page.locator('#case-prepareLocal').waitFor({state:'visible'});assert.equal(await page.locator('#case-prepareLocal').inputValue(),'forecast');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.locator('#case-prepareLocal').selectOption('abstain');assert.equal(await page.locator('#case-next').isEnabled(),true);}if(i===6)await page.locator('#case-prepareVerdict').selectOption('context');return;}
    if(c.dossier==='phenotype'){if(i===0)await page.locator('#case-method').selectOption('joint');if(i===1)await page.locator('#case-qc').selectOption('ratio-only');if(i===2){await page.locator('#case-phenPrediction').selectOption('lower');await page.locator('#case-phenExposure').selectOption('model');}if(i===4){await page.locator('#case-phenRecovery').selectOption('higher');await page.locator('#case-phenReference').selectOption('swap');assert.equal(await page.locator('#case-next').isDisabled(),true,'Wrong phenReference must block progression');await page.reload({waitUntil:'domcontentloaded'});await page.locator('#case-phenReference').waitFor({state:'visible'});assert.equal(await page.locator('#case-phenReference').inputValue(),'swap');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.locator('#case-phenReference').selectOption('both');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.locator('#case-phenLowFm').selectOption('double');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.reload({waitUntil:'domcontentloaded'});await page.locator('#case-phenLowFm').waitFor({state:'visible'});assert.equal(await page.locator('#case-phenLowFm').inputValue(),'double');await page.locator('#case-phenLowFm').selectOption('model');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.locator('#case-phenDenominator').selectOption('normal');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.locator('#case-phenDenominator').selectOption('self');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.locator('#case-phenUnknownFm').selectOption('point');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.locator('#case-phenUnknownFm').selectOption('universal');assert.equal(await page.locator('#case-next').isDisabled(),true);await page.locator('#case-phenUnknownFm').selectOption('conditional');assert.equal(await page.locator('#case-next').isEnabled(),true);}if(i===6)await page.locator('#case-phenVerdict').selectOption('compatible');return;}if(c.dossier!=='mechanistic')return;
    if(i===0){await page.locator('#case-buildA').selectOption('2');await page.locator('#case-buildB').selectOption('1');}
    if(i===2)await page.locator('#case-prediction').selectOption('higher');
    if(i===4){
     await page.locator('#case-recoveryPrediction').selectOption('lower');
     const quant=page.locator('#case-recoveryQuant'),next=page.locator('#case-next');
     assert.equal(await next.isDisabled(),true,'Recovery quantitative decision must precede progression');
     await quant.selectOption('baseline');assert.equal(await next.isDisabled(),true,'Immediate baseline is not the dynamic integral');
     await page.reload({waitUntil:'domcontentloaded'});await quant.waitFor({state:'visible'});
     assert.equal(await quant.inputValue(),'baseline');assert.equal(await next.isDisabled(),true);
     await quant.selectOption('integral');assert.equal(await next.isEnabled(),true);
     assert.equal(await page.locator('[data-recovery-figure] [data-recovery-row]').count(),3);
    }
    if(i===6)await page.locator('#case-verdict').selectOption('uncertain');
   }
   for(let i=0;i<c.stage;i++){await prepareStage(i);await page.locator('#case-next').click();}
   if(c.stage>0)await prepareStage(c.stage);
   assert.equal(await page.locator('[data-case-step="'+c.stage+'"]').getAttribute('aria-current'),'step');
   if(c.stage===6){await page.locator('#case-next').click();assert.equal(await page.locator('.pgx-sidebar progress').getAttribute('value'),'7')}
   if(filename)await page.locator('#case-heading').scrollIntoViewIfNeeded();
  }
  if(site==='pgx'&&c.tool){
   const tool=c.tool==='ratio-s2'?'ratio':c.tool==='inflammation-lloret'?'geneva-inflammation':c.tool;
   if(tool.startsWith('geneva-')){await page.locator('[data-tool="ratio"]').click();await page.locator('[data-geneva="'+tool.slice(7)+'"]').click();}else await page.locator('[data-tool="'+tool+'"]').click();
   assert.equal(await page.locator(tool.startsWith('geneva-')?'[data-geneva="'+tool.slice(7)+'"]':'[data-tool="'+tool+'"]').getAttribute('aria-pressed'),'true');
   if(c.tool==='ratio-s2'){await page.locator('#geneva-report-mode').selectOption('ratio');await page.locator('#geneva-report-protocol').selectOption('lenoir-2021');await page.locator('#geneva-example').click();await page.locator('[data-report-result="CYP2D6"] [data-s2-status="one-band"]').waitFor({state:'visible'});}
   if(c.tool==='inflammation-lloret'){await page.locator('#lenoir-enzyme').selectOption('CYP2D6');await page.locator('#pgxv-output details summary').click();await page.locator('#pgxv-output details table').waitFor({state:'visible'});}
   await page.locator(c.tool==='geneva-pgp'?'#pgxp-output':'#pgxv-output').waitFor({state:'visible'});
   if(filename)await page.locator('#pgx-native-tools').scrollIntoViewIfNeeded();
  }
  if(site==='pgx'&&c.target){if(c.target==='#cn-output'){await page.locator('#cn-scenario').selectOption('0');for(let i=1;i<4;i++)await page.locator('#cn-target-'+i).selectOption('observed');assert.equal(await page.locator('[data-cn-count]').getAttribute('data-cn-count'),'3');for(const [v,n] of [['positive','1'],['negative','2'],['no-call','3']]){await page.locator('#cn-xl10').selectOption(v);assert.equal(await page.locator('[data-cn-count]').getAttribute('data-cn-count'),n);}}const target=page.locator(c.target).first();await target.waitFor({state:'visible'});if(filename)await target.scrollIntoViewIfNeeded();}
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,3000))]));
  const data=await page.evaluate(site=>{
   const style=e=>{if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return {background:s.backgroundColor,color:s.color,font:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,borderRadius:s.borderRadius,width:Math.round(r.width),height:Math.round(r.height)}};
   const visible=e=>e.getClientRects().length>0;
   const title=site==='pgx'?document.querySelector('#mirror-content h1'):[...document.querySelectorAll('h1')].find(visible);
   const header=document.querySelector(site==='pgx'?'.mirror-header':'[data-testid="site-header"]')??document.querySelector('header');
   return {title:document.title,lang:document.documentElement.lang,theme:document.documentElement.dataset.theme,body:style(document.body),header:style(header),h1:style(title),main:style([...document.querySelectorAll('main')].find(visible)??document.querySelector('.hero')),visibleH1:[...document.querySelectorAll('h1')].filter(visible).length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),canonical:document.querySelector('link[rel=canonical]')?.href,nav:header?[...header.querySelectorAll('summary, [aria-label]')].filter(visible).map(e=>e.getAttribute('aria-label')||e.textContent.trim()).slice(0,20):[]};
  },site);
  assert.equal(data.lang,c.lang);
  assert.equal(data.overflow,0,'Horizontal overflow');
  if(site==='pgx'){assert.equal(data.visibleH1,1);assert.equal(data.canonical,origin+'/pgx/'+c.route)}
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
  try{const id=(c.route||'home').replaceAll('/','-').replace(/-$/,'')+'-'+c.lang+'-'+c.width+'-'+c.theme;
   const pair=!c.dossier&&!c.tool&&!c.target?pairs.find(x=>x[0]===c.route):null;
   const screenshot=!!pair&&(c.width===1440&&c.lang==='fr'&&c.theme==='light'||c.width===390&&c.lang==='en'&&c.theme==='dark');
   const scenario=c.dossier?'case-'+c.dossier+'-'+c.stage:c.tool?'tool-'+c.tool:c.target?'curriculum-'+c.target.replace(/[^a-z0-9]+/gi,'-'):null;
   const scenarioScreenshot=!!c.target||!!c.tool||!!c.dossier&&[2,3,5,6].includes(c.stage);
   const pgx=await pick('pgx',c,true,screenshot?'pgx-'+id:scenarioScreenshot?'pgx-'+scenario+'-'+id:null);states.push(pgx);
   if(screenshot){const pmx=await pick('pmx',{...c,route:pair[1]},false,'pmx-'+id);
    comparisons.push({pgx:pgx.screenshot,pmx:pmx.screenshot,route:c.route,reference:pair[1],lang:c.lang,width:c.width,theme:c.theme,pgxComputed:pgx.computed,pmxComputed:pmx.computed,backgroundMatch:pgx.computed.body.background===pmx.computed.body.background,textColorMatch:pgx.computed.body.color===pmx.computed.body.color});
   }
   console.log('PGX_AUDIT_STATE '+JSON.stringify({route:c.route,dossier:c.dossier,stage:c.stage,tool:c.tool,lang:c.lang,width:c.width,theme:c.theme,violations:pgx.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))}));
  }catch(error){errors.push({...c,error:String(error)})}
 }
}finally{await browser.close()}
const summary={origin,assetChecks:assets.length,expectedAssets:Object.keys(manifest).length,expectedStates:cases.length,scannedStates:states.length,statesWithViolations:states.filter(x=>x.violations.length).length,comparisonPairs:comparisons.length,connectedCaseStates:states.filter(x=>x.dossier).length,workshopStates:states.filter(x=>x.tool).length,curriculumStates:states.filter(x=>x.target).length,errors,notes:['Automated axe findings are not full WCAG certification. Screenshots require human visual review. Third-party requests were blocked and logged; no analytics were allowed. Run the existing full PGx Playwright regression separately for 204 UI states, legacy bookmarks and session storage.']};
await writeFile(output+'/results.json',JSON.stringify({summary,assets,states,comparisons},null,2));
console.log('PGX_AUDIT_SUMMARY '+JSON.stringify(summary));
if(errors.length||assets.length!==Object.keys(manifest).length||states.length!==cases.length)process.exitCode=1;
