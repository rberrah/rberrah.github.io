import { readFile } from 'node:fs/promises';
import { verifyPublicFingerprint } from './mipd_public_fingerprint.mjs';

const source = JSON.parse(await readFile('integration/mipd-release.json', 'utf8'));
const requiredNames = ['Standalone MIPD qualification', 'Bibliographic DOI qualification'];
if (source.schema !== 'mipd-site-source.v1' ||
    source.repository !== 'rberrah/MIPD-Engine' ||
    !/^[0-9a-f]{40}$/.test(source.sha) ||
    source.publicUrl !== 'https://tdmhub.shinyapps.io/MIPD_Engine' ||
    JSON.stringify(source.requiredWorkflows) !== JSON.stringify(requiredNames)) {
  throw new Error('Unexpected MIPD source, moving ref, public target or workflow gate');
}

const deployment = source.publicDeployment;
if (!deployment ||
    deployment.status !== 'verified' ||
    deployment.verifiedSourceSha !== source.sha ||
    deployment.fingerprintUrl !== source.publicUrl + '/deployment-release.json' ||
    !/^\d+$/.test(String(deployment.bundleId))) {
  throw new Error('MIPD public deployment verification state is inconsistent with the pinned source');
}

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'pmx-mipd-qualified-release-gate',
  'X-GitHub-Api-Version': '2022-11-28'
};
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;

const url = 'https://api.github.com/repos/rberrah/MIPD-Engine/actions/runs?head_sha=' +
  encodeURIComponent(source.sha) + '&per_page=100';
const response = await fetch(url, { headers });
if (!response.ok) throw new Error('Cannot verify independent MIPD workflows: HTTP ' + response.status);
const data = await response.json();
if (!Array.isArray(data.workflow_runs) || data.total_count > 100) {
  throw new Error('Missing or incomplete GitHub Actions evidence for pinned MIPD SHA');
}
for (const name of requiredNames) {
  const runs = data.workflow_runs.filter((run) => run.name === name &&
    run.head_sha === source.sha && run.event === 'push');
  if (!runs.some((run) => run.status === 'completed' && run.conclusion === 'success')) {
    throw new Error('Release blocked: authentic push CI not successful for ' + name);
  }
  if (runs.some((run) => ['failure','cancelled','timed_out'].includes(run.conclusion))) {
    throw new Error('Release blocked: adverse CI for ' + name);
  }
  console.log('PASS independent MIPD workflow:', name);
}

// Wake a cold Shiny instance and require the complete immutable release fingerprint.
const expected = {
  schema: 'mipd-public-release.v1',
  target: 'tdmhub/MIPD_Engine',
  appId: '17776160',
  sourceSha: source.sha,
  modelCount: source.expectedModelCount,
  allowCustomModels: false,
  enablePmetrics: false
};
const fingerprint = await verifyPublicFingerprint({
  publicUrl: source.publicUrl,
  fingerprintUrl: deployment.fingerprintUrl,
  expected
});
console.log('PASS public MIPD immutable release fingerprint:', fingerprint.sourceSha, 'bundle', deployment.bundleId);

console.log('Pinned MIPD source, DOI audit and live deployment are qualified:', source.sha);
