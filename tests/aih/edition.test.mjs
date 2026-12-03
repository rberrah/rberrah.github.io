import assert from 'node:assert/strict';
import {EDITION,EDITION_TOPICS,editionMarkup,pairedMeasureGeometry,pairedMeasureMarkup} from '../../portal/aih/src/edition.mjs';
let count=0;
assert.equal(EDITION,'0.1');count++;
assert.equal(EDITION_TOPICS.length,10);count++;
assert.equal(new Set(EDITION_TOPICS.map(row=>row[0])).size,10);count++;
for(const lang of ['fr','en']){
 const html=editionMarkup(lang);
 assert.deepEqual([...html.matchAll(/href="#learn\/([^"]+)"/g)].map(m=>m[1]),EDITION_TOPICS.map(row=>row[0]));count++;
 assert.ok(EDITION_TOPICS.every(row=>html.includes(row[lang==='fr'?1:2])));count++;
 assert.ok(html.includes('href="#game-interpret"'));count++;
 assert.ok(html.includes('href="#game-development"')&&html.includes('href="#game-comparison"'));count++;
 assert.ok(html.includes('href="./NOTICE.txt"'));count++;
 assert.ok(html.includes(lang==='fr'?'Aucun usage clinique':'No clinical use'));count++;
 assert.ok(html.includes(lang==='fr'?'À développer':'Deferred:'));count++;
}
console.log(count+' first-edition checks passed');

for(const [a,b,unit] of [[0,0,false],[-2,3,false],[-5,-2,false],[.4,.6,true],[1,1,true],[1e-8,2e-8,false]]){const g=pairedMeasureGeometry(a,b,unit);assert.ok(g.lo<=Math.min(a,b,0)&&g.hi>=Math.max(a,b,unit?1:0));assert.ok([g.zero,g.before,g.after].every(x=>x>=0&&x<=100));assert.ok(Math.abs((g.after-g.before)*(g.hi-g.lo)/100-(b-a))<1e-10);count+=3;for(const lang of ['fr','en']){const html=pairedMeasureMarkup('Metric',a,b,lang,unit);assert.ok(html.includes('aih-measure-pair')&&!html.includes('NaN'));count++;}}
assert.equal(pairedMeasureGeometry(null,2),null);assert.equal(pairedMeasureGeometry(Infinity,2),null);count+=2;
console.log(count+' edition and comparison chart assertions passed');

assert.equal(pairedMeasureGeometry(1e308,1e308).after,100);assert.ok(pairedMeasureMarkup('<unsafe>',null,0,'en').includes('&lt;unsafe&gt;'));count+=2;
