import assert from 'node:assert/strict';
import { verifyPublicFingerprint } from './mipd_public_fingerprint.mjs';

const expected = { schema:'mipd-public-release.v1', target:'tdmhub/MIPD_Engine', appId:'17776160',
  sourceSha:'354dbe969fe018ce87fd9b741d81e9f2c67d513a', modelCount:46, allowCustomModels:false, enablePmetrics:false };
const args = { publicUrl:'https://example.invalid/MIPD_Engine', fingerprintUrl:'https://example.invalid/MIPD_Engine/deployment-release.json', expected };
const warm = '<html>Shiny application</html>';
const loading = '<!doctype html><html>Please Wait</html>';
const valid = JSON.stringify(expected);
const response = (body,status=200) => ({ok:status===200,status,text:async()=>body});

function fixture(sequence,{step=0}={}) {
  let clock=0, calls=[], waits=[], logs=[];
  const opts={now:()=>clock, sleep:async ms=>{waits.push(ms);clock+=ms;}, log:x=>logs.push(x),
    fetcher:async(url,init)=>{calls.push(url);assert.ok(init.signal);clock+=step;
      const item=sequence.shift();if(item===undefined)throw Error('unexpected network request');
      if(item instanceof Error)throw item;return typeof item==='string'?response(item):item;}};
  return {run:()=>verifyPublicFingerprint(args,opts),calls,waits,logs};
}
let f=fixture([warm,valid]); assert.deepEqual(await f.run(),expected);assert.equal(f.calls.length,2);
f=fixture([warm,loading,warm,loading,warm,valid]);assert.deepEqual(await f.run(),expected);
assert.deepEqual(f.waits,[3000,6000]);assert.ok(f.logs.every(x=>x.includes('HTML instead of JSON')));
f=fixture([warm,'not JSON',warm,valid]);assert.deepEqual(await f.run(),expected);assert.match(f.logs[0],/not valid JSON/);
f=fixture([response('Unavailable',503),warm,valid]);assert.deepEqual(await f.run(),expected);assert.match(f.logs[0],/HTTP 503/);
f=fixture([new Error('network timeout'),warm,valid]);assert.deepEqual(await f.run(),expected);assert.match(f.logs[0],/network timeout/);
for (const [key,value] of Object.entries({sourceSha:'0'.repeat(40),modelCount:45,allowCustomModels:true,enablePmetrics:true,appId:'wrong',schema:'wrong',target:'wrong'})) {
  f=fixture([warm,JSON.stringify({...expected,[key]:value}),warm,valid]);
  await assert.rejects(f.run(),new RegExp('mismatch for '+key));assert.equal(f.calls.length,2);assert.equal(f.waits.length,0);
}
f=fixture([warm,JSON.stringify({sourceSha:expected.sourceSha}),warm,valid]);await assert.rejects(f.run(),/mismatch for schema/);assert.equal(f.calls.length,2);
for (const invalid of ['null','[]','"text"']) {
  f=fixture([warm,invalid,warm,valid]);await assert.rejects(f.run(),/must be a JSON object/);assert.equal(f.calls.length,2);
}
f=fixture(Array.from({length:6},()=>[warm,loading]).flat());await assert.rejects(f.run(),/not verified within bounded startup retries/);
assert.equal(f.calls.length,12);assert.deepEqual(f.waits,[3000,6000,12000,18000,24000]);
f=fixture([warm,loading,warm,loading,warm,valid],{step:40000});await assert.rejects(f.run(),/deadline exceeded/);assert.ok(f.calls.length<=4);
f=fixture([warm,valid],{step:80000});await assert.rejects(f.run(),/deadline exceeded/);
console.log('PASS MIPD fingerprint: warm, cold start, malformed JSON, transient HTTP/network, all seven mismatches, missing field, nonobject JSON, bounded attempts/deadline');
