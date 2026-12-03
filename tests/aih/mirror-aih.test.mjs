import assert from 'node:assert/strict';
import {AIH_LESSONS,AIH_TOOLS,AIH_LABS,aihPaths,aihRoute,aihHref,aihLegacy,aihHeader,aihHome,aihCatalogue,aihContextHref,aihLearningLinks} from '../../portal/aih/src/mirror-aih.mjs';
let n=0;
const check=(condition)=>{assert.ok(condition);n++};
const paths=aihPaths();
check(paths.length===61&&new Set(paths).size===61);
for(const lang of ['fr','en']){
 for(const p of paths)check(aihHref(aihRoute('/aih/'+p),lang)==='/aih/'+p+'?lang='+lang);
 for(const [id] of AIH_LESSONS){
  const href='/aih/chapitres/'+id+'/?lang='+lang;
  check(aihLegacy('#learn/'+id,lang)===href);
  check(aihHref(aihRoute('/aih/chapitres/','#'+id),lang)===href);
 }
 check(aihLegacy('#tools',lang)==='/aih/outils/clinical-prediction/?lang='+lang);
 check(aihLegacy('#explore',lang)==='/aih/laboratoires/clinical-prediction/?lang='+lang);
 check(aihLegacy('#game-interpret',lang)==='/aih/game/interpretation/?lang='+lang);
 check(aihLegacy('#game-comparison',lang)==='/aih/game/comparison/?lang='+lang);
 check(aihLegacy('#game-development',lang)==='/aih/game/development/?lang='+lang);
 check(aihLegacy('#main-content',lang)===null);
 check(aihLegacy('#learn/unknown',lang)===null);
 for(const theme of ['system','light','dark']){
  const h=aihHeader(lang,theme,'home');
  check(h.includes('data-mirror-language="'+lang+'" aria-pressed="true"'));
  check(h.includes('data-theme-mode="'+theme+'"'));
 }
 const home=aihHome(lang);
 check((home.match(/data-mirror="/g)||[]).length===4);
 check((home.match(/class="mirror-track"/g)||[]).length===21);
 check((home.match(/class="mirror-layer"/g)||[]).length===4);
 check(home.includes('id="beginner-title"')&&home.includes('id="resources-title"'));
 check(aihContextHref('#tools',lang,'neural-module')==='/aih/outils/neural-module/?lang='+lang);
 check(aihContextHref('#explore',lang,'regression-lab')==='/aih/laboratoires/regression-lab/?lang='+lang);
 check(aihContextHref('#unrelated',lang)===null);
 for(const [id] of AIH_LESSONS)check(home.includes('/aih/chapitres/'+id+'/?lang='+lang));
 for(const [page,ids] of [['learn',AIH_LESSONS],['tools',['clinical-prediction','neural-module']],['explore',AIH_LABS]])check((aihCatalogue(page,lang).match(/class="card card-link"/g)||[]).length===ids.length);
}
console.log(n+' AIH mirror structure assertions passed');

for(const lang of ['fr','en']){const labs=aihCatalogue('explore',lang),tools=aihCatalogue('tools',lang);check((labs.match(/class="eyebrow"/g)||[]).length===AIH_LABS.length*2);check(tools.includes(lang==='fr'?'Données importées localement':'Locally imported data'));check(tools.includes(lang==='fr'?'Simulation pédagogique':'Teaching simulation'));}

for(const lang of ['fr','en']){for(const [id] of AIH_LESSONS){const links=aihLearningLinks(id,lang);check(new Set(links.map(x=>x.href)).size===links.length);check(links.every(x=>x.href.endsWith('?lang='+lang)));check(links.every(x=>aihRoute(x.href.split('?')[0]).page!=='home'));}check(aihContextHref('#explore',lang,'attention-trace','pmx-bridges')==='/aih/laboratoires/pmx-bridges/?lang='+lang);check(aihLearningLinks('ensemble-module',lang).some(x=>x.href.includes('/game/comparison/')));check(aihLearningLinks('clinical-calibration',lang).some(x=>x.kind==='tool'));}

for(const lang of ['fr','en']){const html=aihCatalogue('learn',lang);const featured=html.split('<details')[0];check((featured.match(/class="aih-preview"/g)||[]).length===9);check(featured.includes('/aih/chapitres/validation-module/')&&featured.includes('/aih/chapitres/split-audit/'));check((featured.match(/class="aih-catalogue-group"/g)||[]).length===3);}
