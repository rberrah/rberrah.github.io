import assert from 'node:assert/strict';
import {contextualExposure as f} from './contextual-exposure.mjs';
assert.deepEqual(f({fm:.8,g:.5,iMin:.25,iMax:1}),{status:'conditional',min:1,max:2});
assert.equal(f({fm:1,g:1,iMin:0,iMax:1}).status,'unbounded');
assert.throws(()=>f({fm:.8,g:.5,iMin:.8,iMax:.2}),RangeError);
assert.equal(f({fm:0,g:1,iMin:0,iMax:1}).max,1);
assert.deepEqual(f({fm:1,g:0,iMin:0,iMax:1}),{status:'undefined-baseline'});
assert.deepEqual(f({fm:1,g:1,iMin:0,iMax:0}),{status:'no-finite-exposure'});
assert.deepEqual(f({fm:1,g:1,iMin:0,iMax:.5}),{status:'unbounded',min:2});
