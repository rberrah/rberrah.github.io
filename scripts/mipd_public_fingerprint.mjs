// A cold Shiny instance may temporarily return an HTML loading page even at
// the fingerprint URL. Only an exact JSON fingerprint can pass qualification.
const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const delays = [3000, 6000, 12000, 18000, 24000];

export async function verifyPublicFingerprint({ publicUrl, fingerprintUrl, expected }, {
  fetcher = fetch, sleep = defaultSleep, now = Date.now, log = console.log
} = {}) {
  const end = now() + 150000;
  let lastError;
  async function fetchPublic(url, accept) {
    const remaining = end - now();
    if (remaining <= 0) throw new Error('Public MIPD startup deadline exceeded');
    const res = await fetcher(url, {
      headers: { Accept: accept, 'User-Agent': 'pmx-mipd-public-release-gate' },
      signal: AbortSignal.timeout(Math.min(30000, remaining))
    });
    if (!res.ok) throw new Error('Cannot verify public MIPD release: HTTP ' + res.status + ' at ' + url);
    return res.text();
  }
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    let fingerprint;
    try {
      const html = await fetchPublic(publicUrl + '/?lang=en', 'text/html');
      if (!/<html\b/i.test(html) || !/(shiny|shinyapps)/i.test(html)) {
        throw new Error('Public MIPD URL did not return a recognizable Shiny application');
      }
      const body = await fetchPublic(fingerprintUrl, 'application/json');
      if (/^\s*</.test(body)) {
        throw new Error('Public MIPD fingerprint returned HTML instead of JSON (possible cold start)');
      }
      try {
        fingerprint = JSON.parse(body);
      } catch {
        throw new Error('Public MIPD fingerprint is not valid JSON');
      }
    } catch (error) {
      lastError = error;
      log('MIPD public fingerprint attempt ' + (attempt + 1) + ': ' + error.message);
      if (attempt === delays.length || now() >= end) break;
      await sleep(Math.min(delays[attempt], Math.max(0, end - now())));
      continue;
    }
    // A readable but wrong release is not a startup success, and is never ignored.
    if (!fingerprint || typeof fingerprint !== 'object' || Array.isArray(fingerprint)) {
      throw new Error('Public MIPD fingerprint must be a JSON object');
    }
    for (const [key, value] of Object.entries(expected)) {
      if (fingerprint[key] !== value) {
        throw new Error(`Public MIPD fingerprint mismatch for ${key}: expected ${JSON.stringify(value)}, received ${JSON.stringify(fingerprint[key])}`);
      }
    }
    if (now() >= end) throw new Error('Public MIPD startup deadline exceeded');
    return fingerprint;
  }
  if (now() >= end) throw new Error('Public MIPD startup deadline exceeded: ' + (lastError?.message ?? 'no fingerprint'));
  throw new Error('Public MIPD fingerprint not verified within bounded startup retries: ' + (lastError?.message ?? 'no fingerprint'));
}
