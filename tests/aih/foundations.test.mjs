import assert from 'node:assert/strict';
import {FOUNDATION_IDS,foundationMarkup,subgroupPrecisionExample} from '../../portal/aih/src/foundations.mjs';
assert.equal(FOUNDATION_IDS.length,6);
assert.equal(foundationMarkup('unknown','fr'),null);
for(const id of FOUNDATION_IDS)for(const lang of ['fr','en']){const html=foundationMarkup(id,lang);assert.equal((html.match(/<h1>/g)||[]).length,1);assert.equal((html.match(/id="foundation-/g)||[]).length,id==='clinical-generalization'?5:4);assert.ok(html.includes('<figure'));assert.ok(html.includes('/aih/game/'));assert.ok(html.includes('doi.org'));assert.equal((html.match(/href="#foundation-/g)||[]).length,id==='clinical-generalization'?5:4);}

const rows=subgroupPrecisionExample();assert.deepEqual(rows.map(x=>[x.tp,x.events,x.sensitivity]),[[8,10,.8],[80,100,.8]]);
assert.ok(rows[0].ci[1]-rows[0].ci[0]>rows[1].ci[1]-rows[1].ci[0]);
for(const lang of ['fr','en']){const html=foundationMarkup('clinical-generalization',lang);assert.equal((html.match(/data-subgroup-precision-row=/g)||[]).length,2);assert.ok(html.includes('8/10'));assert.ok(html.includes('80/100'));assert.ok(html.includes('/aih/game/development/?lang='+lang));}
console.log('Foundation subgroup precision example and localized links passed');
