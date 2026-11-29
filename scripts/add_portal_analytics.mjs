import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { configureSiteOrigin } from './configure_site_origin.mjs';

const target = path.resolve(process.argv[2] || 'dist');
await mkdir(path.join(target, 'assets'), { recursive: true });
await configureSiteOrigin(target);
await cp('src/lib/analytics.js', path.join(target, 'assets/analytics.js'));

async function inject(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === 'pharmacometrie') continue;
    // PMx Game remains telemetry-free even after official publication under PMx Explain.
    // PGx remains telemetry-free and byte-identical.
    if (directory === target && entry.name === 'game') continue;
    if (directory === target && entry.name === 'pgx') continue;
    // AIH simulations also remain telemetry-free and byte-identical.
    if (directory === target && entry.name === 'aih') continue;
    if (directory === target && entry.name === 'biomarkers') continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) { await inject(file); continue; }
    if (entry.name !== 'index.html') continue; // No counter on redirects/404s.
    let html = await readFile(file, 'utf8');
    if (html.includes('http-equiv="refresh"') || html.includes('data-portal-analytics')) continue;
    const relative = path.relative(target, directory).split(path.sep).join('/');
    const route = relative ? `/${relative}/` : '/';
    const snippet = `<script type="module" data-portal-analytics>import { countPage } from '/assets/analytics.js'; countPage(${JSON.stringify(route)});</script>`;
    html = html.replace('</head>', `${snippet}\n</head>`);
    if (!html.includes('href="/pharmacometrie/confidentialite/"')) {
      html = html.replace('</footer>', '<p><a href="/pharmacometrie/confidentialite/">Privacy</a></p>\n</footer>');
    }
    await writeFile(file, html);
    console.log(`GoatCounter portal: ${route}`);
  }
}
await inject(target);
