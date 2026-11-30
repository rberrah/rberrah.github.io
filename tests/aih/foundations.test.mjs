import assert from 'node:assert/strict';
import {FOUNDATION_IDS,foundationMarkup} from '../../portal/aih/src/foundations.mjs';
assert.equal(FOUNDATION_IDS.length,6);
assert.equal(foundationMarkup('unknown','fr'),null);
for(const id of FOUNDATION_IDS)for(const lang of ['fr','en']){const html=foundationMarkup(id,lang);assert.equal((html.match(/<h1>/g)||[]).length,1);assert.equal((html.match(/id="foundation-/g)||[]).length,4);assert.ok(html.includes('<figure'));assert.ok(html.includes('/aih/game/'));assert.ok(html.includes('doi.org'));assert.equal((html.match(/href="#foundation-/g)||[]).length,4);}
