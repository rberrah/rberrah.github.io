import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, stat, lstat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'dist');
assert((await stat(root).catch(() => null))?.isDirectory(), `Public artifact directory not found: ${root}`);

const allowedExtensions = new Set([
  '.cpp', '.css', '.csv', '.html', '.ico', '.ipynb', '.js', '.json', '.md', '.otf',
  '.pdf', '.png', '.pptx', '.r', '.rmd', '.svg', '.tsv', '.ttf', '.txt', '.webmanifest', '.webp',
  '.woff', '.woff2', '.xml'
]);
const approvedExtensionlessFiles = new Set([
  'pharmacometrie/.nojekyll',
  'pharmacometrie/slides/.gitkeep'
]);
const forbiddenName = /(^|\/)(?:\.env(?:\.|$)|.*(?:\.bak|\.backup|\.old|\.orig|\.swp|~)$|(?:tdm-)?patient(?:[-_.]|$)|tdm-report(?:[-_.]|$)|secrets?(?:[-_.]|$)|credentials?(?:[-_.]|$)|private[-_.]?key(?:[-_.]|$)|references?(?:[-_.]|$).*(?:\.pdf|\.docx)$)/i;
const forbiddenExtension = new Set(['.7z', '.doc', '.docm', '.docx', '.gz', '.rar', '.tar', '.tmp', '.zip']);
const approvedDocuments = [
  /^communications\/files\/[a-z0-9-]+\.(?:pdf|pptx)$/,
  /^pharmacometrie\/(?:downloads\/)?pharmacometrie-pratique\.pptx$/
];
const secretPatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/
];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    files.push(...(entry.isDirectory() ? await walk(absolute) : [absolute]));
  }
  return files;
}

// PGx is a curated static mount, not a general exception for .mjs or other files.
const pgxExpected = JSON.parse(await readFile(new URL('../integration/pgx-static.json', import.meta.url), 'utf8'));
assert.equal(Object.keys(pgxExpected).length, 46, 'Unexpected PGx inventory size');
assert.ok(Object.values(pgxExpected).every(hash => /^[a-f0-9]{64}$/.test(hash)), 'Invalid PGx SHA256');
const pgxSeen = new Set();
const aihExpected = JSON.parse(await readFile(new URL('../integration/aih-static.json', import.meta.url), 'utf8'));
assert.equal(Object.keys(aihExpected).length, 110, 'Unexpected AIH inventory size');
assert.ok(Object.values(aihExpected).every(hash => /^[a-f0-9]{64}$/.test(hash)), 'Invalid AIH SHA256');
assert.ok(Object.keys(aihExpected).every(name => /^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:html|css|mjs|json|txt)$/.test(name) && !name.split('/').some(part=>/^(?:docs|tests?|scripts|coordination|data|raw|private|node_modules)$/i.test(part))), 'Invalid AIH path');
assert.equal(Object.keys(aihExpected).filter(name=>name.endsWith('index.html')).length,61,'Unexpected AIH route count');
const aihSeen = new Set();
// Bm is an independent, exact curated mount; no global .mjs exception.
const bmExpected = JSON.parse(await readFile(new URL('../integration/biomarkers-static.json', import.meta.url), 'utf8'));
assert.equal(Object.keys(bmExpected).length, 51, 'Unexpected Bm inventory size');
assert.ok(Object.values(bmExpected).every(hash => /^[a-f0-9]{64}$/.test(hash)), 'Invalid Bm SHA256');
assert.ok(Object.keys(bmExpected).every(name => /^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:html|css|mjs|json)$/.test(name) && !name.split('/').some(part=>/^(?:docs|tests?|scripts|coordination|data|raw|private|node_modules)$/i.test(part))), 'Invalid Bm path');
const bmSeen = new Set();
const failures = [];
const files = await walk(root);
for (const absolute of files) {
  const relative = path.relative(root, absolute).split(path.sep).join('/');
  const extension = path.extname(relative).toLowerCase();
  const pgx = relative.startsWith('pgx/');
  const pgxPath = pgx ? relative.slice(4) : '';
  const reviewedPgx = pgx && Object.hasOwn(pgxExpected, pgxPath);
  if (pgx) {
    pgxSeen.add(pgxPath);
    if (!reviewedPgx) failures.push(`${relative}: unexpected PGx runtime path`);
    else if (!(await lstat(absolute)).isFile()) failures.push(`${relative}: PGx runtime must be a regular file`);
    else if (createHash('sha256').update(await readFile(absolute)).digest('hex') !== pgxExpected[pgxPath]) failures.push(`${relative}: PGx runtime hash mismatch`);
  }
  const aih = relative.startsWith('aih/');
  const aihPath = aih ? relative.slice(4) : '';
  const reviewedAih = aih && Object.hasOwn(aihExpected, aihPath);
  if (aih) {
    aihSeen.add(aihPath);
    if (!reviewedAih) failures.push(`${relative}: unexpected AIH runtime path`);
    else if (!(await lstat(absolute)).isFile()) failures.push(`${relative}: AIH runtime must be a regular file`);
    else if (createHash('sha256').update(await readFile(absolute)).digest('hex') !== aihExpected[aihPath]) failures.push(`${relative}: AIH runtime hash mismatch`);
  }
  const bm = relative.startsWith('biomarkers/');
  const bmPath = bm ? relative.slice('biomarkers/'.length) : '';
  const reviewedBm = bm && Object.hasOwn(bmExpected, bmPath);
  if (bm) {
    bmSeen.add(bmPath);
    if (!reviewedBm) failures.push(`${relative}: unexpected Bm runtime path`);
    else if (!(await lstat(absolute)).isFile()) failures.push(`${relative}: Bm runtime must be a regular file`);
    else if (createHash('sha256').update(await readFile(absolute)).digest('hex') !== bmExpected[bmPath]) failures.push(`${relative}: Bm runtime hash mismatch`);
  }
  if ((!extension && !approvedExtensionlessFiles.has(relative)) ||
      (extension && !allowedExtensions.has(extension) && !((reviewedPgx || reviewedAih || reviewedBm) && extension === '.mjs')) ||
      forbiddenExtension.has(extension)) {
    failures.push(`${relative}: extension is not allowed in the public artifact`);
  }
  if (forbiddenName.test(relative)) failures.push(`${relative}: suspicious private or temporary filename`);
  if (['.pdf', '.pptx'].includes(extension) && !approvedDocuments.some((pattern) => pattern.test(relative))) {
    failures.push(`${relative}: public document is outside the explicit allowlist`);
  }
  if (['.html', '.js', '.mjs', '.json', '.md', '.r', '.rmd', '.txt', '.xml', '.css', '.svg'].includes(extension)) {
    const content = await readFile(absolute, 'utf8');
    for (const pattern of secretPatterns) if (pattern.test(content)) failures.push(`${relative}: high-confidence secret pattern detected`);
    // Block the retired programme component even when accidentally reintroduced via a stale branch or compiled chunk.
    if (/thesis-research-program|pillar-lane|thesisProjects|data-project=["']pillar-[abcd]/i.test(content))
      failures.push(`${relative}: retired private programme component in public artifact`);
  }
}

for (const name of Object.keys(pgxExpected)) if (!pgxSeen.has(name)) failures.push(`pgx/${name}: missing reviewed runtime file`);
for (const name of Object.keys(aihExpected)) if (!aihSeen.has(name)) failures.push(`aih/${name}: missing reviewed runtime file`);
for (const name of Object.keys(bmExpected)) if (!bmSeen.has(name)) failures.push(`biomarkers/${name}: missing reviewed runtime file`);
assert.equal(failures.length, 0, `Public artifact audit failed:\n${failures.join('\n')}`);
console.log(`Public artifact audit passed: ${files.length} files, no unexpected archive, private input, protected document or high-confidence secret.`);
