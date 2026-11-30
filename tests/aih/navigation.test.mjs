import assert from 'node:assert/strict';
import {ecosystemMenu,portalLink,explicitLanguageUrl} from '../../portal/aih/src/navigation.mjs';
import {ecosystemLinks} from '../../portal/aih/src/ecosystem.mjs';
let count=0;
for(const lang of ['fr','en']){
 const html=ecosystemMenu(lang),links=ecosystemLinks(lang);
 assert.deepEqual([...html.matchAll(/data-ecosystem="([^"]+)" href="([^"]+)">([^<]+)<\/a>/g)].map(m=>({key:m[1],url:m[2],label:m[3]})),links);count++;
 assert.equal([...html.matchAll(/<li>/g)].length,8);count++;
 assert.ok(html.includes('<summary>'+(lang==='fr'?'Écosystème':'Ecosystem')+'</summary>'));count++;
 assert.ok(portalLink(lang).includes('href="https://rberrah.github.io/"'));count++;
 assert.equal(explicitLanguageUrl('https://rberrah.github.io/AIH-Explain/?lang=en&demo=1#learn/causal-module',lang),'https://rberrah.github.io/AIH-Explain/?lang='+lang+'&demo=1#learn/causal-module');count++;
}
assert.throws(()=>explicitLanguageUrl('https://example.com/','de'));count++;
console.log(count+' navigation checks passed');
