import assert from 'node:assert/strict';
import {EDITION,EDITION_TOPICS,editionMarkup} from '../../portal/aih/src/edition.mjs';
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
