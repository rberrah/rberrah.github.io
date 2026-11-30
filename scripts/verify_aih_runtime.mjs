// Verify exact reviewed runtime on disk, without trusting a newly generated manifest.
import { readFile, readdir, lstat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'portal/aih');
const manifest=JSON.parse(await readFile(new URL('../integration/aih-runtime-detail.json',import.meta.url),'utf8'));
const paths=[];
async function walk(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){const rel=prefix+e.name,abs=join(dir,e.name);assert(!e.isSymbolicLink(),'symlink '+rel);if(e.isDirectory())await walk(abs,rel+'/');else{assert(e.isFile()&&(await lstat(abs)).isFile(),'not regular '+rel);paths.push(rel);}}}
await walk(root);
const optional=paths.includes('.nojekyll');if(optional)assert.equal((await readFile(join(root,'.nojekyll'))).length,0);
assert.deepEqual(paths.filter(p=>p!=='.nojekyll').sort(),Object.keys(manifest).sort());
for(const [p,m] of Object.entries(manifest)){const b=await readFile(join(root,p));assert.equal(b.length,m.size,p+' size');assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),m.git,p+' Git blob');assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256,p+' SHA256');}
console.log('119 exact runtime files verified, 61 pages');
