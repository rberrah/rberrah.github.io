import assert from 'node:assert/strict';
import {FOUNDATION_IDS,foundationMarkup,subgroupPrecisionExample,prevalenceTransferExample,mountPrevalenceTransfer} from '../../portal/aih/src/foundations.mjs';
assert.equal(FOUNDATION_IDS.length,6);
assert.equal(foundationMarkup('unknown','fr'),null);
for(const id of FOUNDATION_IDS)for(const lang of ['fr','en']){const html=foundationMarkup(id,lang);assert.equal((html.match(/<h1>/g)||[]).length,1);assert.equal((html.match(/id="foundation-/g)||[]).length,['clinical-generalization','clinical-roc'].includes(id)?5:4);assert.ok(html.includes('<figure'));assert.ok(html.includes('/aih/game/'));assert.ok(html.includes('doi.org'));assert.equal((html.match(/href="#foundation-/g)||[]).length,['clinical-generalization','clinical-roc'].includes(id)?5:4);}

const rows=subgroupPrecisionExample();assert.deepEqual(rows.map(x=>[x.tp,x.events,x.sensitivity]),[[8,10,.8],[80,100,.8]]);
assert.ok(rows[0].ci[1]-rows[0].ci[0]>rows[1].ci[1]-rows[1].ci[0]);
for(const lang of ['fr','en']){const html=foundationMarkup('clinical-generalization',lang);assert.equal((html.match(/data-subgroup-precision-row=/g)||[]).length,2);assert.ok(html.includes('8/10'));assert.ok(html.includes('80/100'));assert.ok(html.includes('/aih/game/development/?lang='+lang));}
console.log('Foundation subgroup precision example and localized links passed');

const cohorts=prevalenceTransferExample();
assert.deepEqual(cohorts.map(g=>[g.n,g.events,g.tp,g.fp,g.fn,g.tn]),[[1000,100,80,90,20,810],[1000,400,320,60,80,540]]);
assert.deepEqual(cohorts.map(g=>[g.sensitivity,g.specificity]),[[.8,.9],[.8,.9]]);
assert.ok(Math.abs(cohorts[0].ppv-80/170)<1e-12);assert.ok(Math.abs(cohorts[1].ppv-320/380)<1e-12);
const mem=new Map();globalThis.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
function mock(){let handler;return {innerHTML:'',addEventListener:(k,fn)=>handler=fn,querySelector:()=>({focus(){}}),click(v){handler({target:{closest:()=>({dataset:{prevalenceChoice:v},hasAttribute:k=>k==='data-prevalence-reset'&&v==='reset'})}})}};}
let root=mock();mountPrevalenceTransfer(root,'fr');assert.doesNotMatch(root.innerHTML,/data-prevalence-figure/);root.click('same');assert.match(root.innerHTML,/À revoir/);assert.match(root.innerHTML,/data-prevalence-figure/);root.click('lower');assert.match(root.innerHTML,/faux positifs diminuent/);
root=mock();mountPrevalenceTransfer(root,'en');assert.match(root.innerHTML,/First choice: PPV stays the same/);root.click('higher');assert.match(root.innerHTML,/Correct:/);assert.match(root.innerHTML,/47.1% to 84.2%/);assert.match(root.innerHTML,/neither observed data nor clinical advice/);
root.click('reset');assert.doesNotMatch(root.innerHTML,/data-prevalence-figure/);assert.equal(JSON.parse(mem.get('aih-course-prevalence-v1')).first,'');
delete globalThis.localStorage;
console.log('Foundation prevalence prediction, feedback, arithmetic and bilingual persistence passed');
