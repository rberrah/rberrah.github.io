import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ECOSYSTEM,ecosystemLinks} from '../../portal/aih/src/ecosystem.mjs';
assert.deepEqual(ECOSYSTEM,JSON.parse(readFileSync(new URL('../../portal/aih/vendor/explain-core/ecosystem.json',import.meta.url))));
assert.deepEqual(ECOSYSTEM.map(r=>r.key),['overview','pmx','omics','stats','omics2pk','pgx','aih','bm']);
for(const lang of ['fr','en']){const links=ecosystemLinks(lang);assert.equal(links.length,8);for(let i=0;i<links.length;i++){assert.equal(links[i].label,ECOSYSTEM[i][lang]);assert.equal(links[i].url,ECOSYSTEM[i].url+(ECOSYSTEM[i].localized?'?lang='+lang:''));}}
console.log('Registry parity, eight canonical destinations, FR/EN links: PASS');
