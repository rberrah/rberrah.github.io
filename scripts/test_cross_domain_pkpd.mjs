import assert from 'node:assert/strict';
import fs from 'node:fs';
import {calculateSignatureExposure,crossDomainLessons} from '../src/lib/cross-domains/omics-pkpd-lessons.js';
import {crossDomainReviews} from '../src/lib/cross-domains/omics-pkpd-reviews.js';
import {refById} from '../src/lib/content/references.js';
import {crossDomainReviewHash} from './review_hash.mjs';

const ref=calculateSignatureExposure({signature:0,beta:.25});
assert.equal(ref.apparentClearanceLPerHour,25);
assert.equal(ref.aucNgHourPerMl,200);
assert.equal(ref.aucRatioToReference,1);
assert.equal(ref.educationalOnly,true);
const increased=calculateSignatureExposure({signature:2,beta:.25});
const decreased=calculateSignatureExposure({signature:-2,beta:.25});
assert.ok(increased.apparentClearanceLPerHour>ref.apparentClearanceLPerHour);
assert.ok(increased.aucNgHourPerMl<ref.aucNgHourPerMl);
assert.ok(decreased.aucNgHourPerMl>ref.aucNgHourPerMl);
assert.ok(Math.abs(increased.aucRatioToReference-Math.exp(-.5))<1e-12);
assert.ok(Math.abs(increased.apparentClearanceRatioToReference*increased.aucRatioToReference-1)<1e-12);
assert.ok(Math.abs(calculateSignatureExposure({signature:2,beta:0}).aucNgHourPerMl-200)<1e-12);
for(const args of [{signature:NaN,beta:.2},{signature:4,beta:.2},
  {signature:0,beta:-2},{signature:0,beta:0,doseMg:0},
  {signature:0,beta:0,apparentClearanceLPerHour:0}]){
  assert.throws(()=>calculateSignatureExposure(args));
}
assert.equal(crossDomainLessons.length,4);
assert.equal(new Set(crossDomainLessons.map(x=>x.id)).size,4);
const lessonOrder=crossDomainLessons.map(x=>x.id);
assert.deepEqual(lessonOrder,['match','covariate','pd','mechanistic']);
for(const lesson of crossDomainLessons){
  for(const lang of ['fr','en']){
    assert.ok(lesson.title[lang].length>10);
    assert.equal(lesson.steps[lang].length,3);
    assert.ok(lesson.takeaway[lang].length>15);
    const quiz=lesson.quiz[lang];
    assert.equal(quiz.a.length,3);
    assert.ok(quiz.correct>=0 && quiz.correct<3);
    assert.ok(quiz.why.length>15);
    const review=crossDomainReviews[lesson.id]?.[lang];
    assert.ok(review,`Missing ${lang} review record for ${lesson.id}`);
    assert.ok(['pending','current'].includes(review.status));
    assert.equal(review.content_hash,crossDomainReviewHash(lesson,lang),`Stale ${lang} content hash for ${lesson.id}`);
    if(review.status==='current'){
      assert.ok(review.reviewed_on && ['author','internal','external'].includes(review.review_type));
      assert.equal(review.reviewed_hash,review.content_hash);
    }else{
      assert.equal(review.reviewed_on,'');
      assert.equal(review.review_type,'');
      assert.equal(review.reviewed_hash,'');
    }
  }
  assert.ok(lesson.sources.length>=2,`${lesson.id} needs at least two scientific sources`);
  for(const source of lesson.sources){
    assert.ok(refById[source.id],`Unknown central reference ${source.id}`);
    assert.equal(source.url,refById[source.id].url);
    assert.equal(new URL(source.url).protocol,'https:');
    assert.ok(source.citation.length>20);
    assert.ok(source.note.fr.length>15 && source.note.en.length>15);
  }
  // Core pharmacometrics chapters have numeric filename prefixes (e.g.
  // 05_variabilite-iiv-iov.md) while their published route uses frontmatter
  // slug. Resolve by slug rather than assuming a filename convention.
  const chapters=fs.readdirSync('src/content/chapters')
    .filter(name=>name.endsWith('.md')&&!name.startsWith('_'))
    .map(name=>fs.readFileSync('src/content/chapters/'+name,'utf8'));
  for(const link of lesson.links){
    const routeExists=chapters.some(raw=>{
      const match=/^slug:\s*["']?([A-Za-z0-9-]+)["']?\s*$/m.exec(raw);
      return match?.[1]===link.slug;
    });
    assert.ok(routeExists,'Unresolved actual PKPD reference lesson: '+link.slug);
  }
}
const route=fs.readFileSync('src/routes/domaines/+page.svelte','utf8');
const nav=fs.readFileSync('src/routes/+layout.svelte','utf8');
assert.ok(route.includes('SITE_ORIGIN')&&route.includes('/multiomics/tool/'));
assert.ok(route.includes('educationalOnly')===false);
assert.ok(route.includes('data-testid="cross-domain-auc"'));
assert.ok(route.includes('role="status"'));
assert.ok(route.includes('Sources & further reading'));
assert.ok(nav.includes("key: 'cross-domains'"));
assert.ok(nav.includes("label: $language === 'en' ? 'Ecosystem' : 'Écosystème'"));
const registry=JSON.parse(fs.readFileSync('src/lib/content/ecosystem.json','utf8'));
assert.deepEqual(registry.map(item=>item.key),['overview','pmx','omics','stats','omics2pk','pgx','aih','bm']);
assert.equal(registry[0].url,'https://rberrah.github.io/ecosystem/');
assert.ok(nav.includes("keys: ecosystem.map(item=>item.key==='overview'?'ecosystem':item.key==='omics'?'multiomics':item.key)"));
assert.equal(new Set(registry.map(item=>item.url)).size,registry.length);
assert.ok(registry.every(item=>item.fr&&item.en&&typeof item.localized==='boolean'));
assert.ok(nav.includes("keys: ['game', 'course', 'example', 'exercises', 'cross-domains']"));
console.log('CROSS-DOMAIN OMICS-PKPD COURSES: scientific calculator, curricula, references and nav contracts PASS');
