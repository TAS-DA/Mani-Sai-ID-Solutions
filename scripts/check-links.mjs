import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const CHECK_EXTERNAL = process.argv.includes('--external');

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html not found. Run npm run build first.');
  process.exit(1);
}

const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const html404 = fs.existsSync(path.join(DIST, '404.html'))
  ? fs.readFileSync(path.join(DIST, '404.html'), 'utf8')
  : '';

const rows = [];
let failures = 0;

function record(category, target, status, detail = '') {
  const ok = status === 'PASS' || status === 'WARN';
  if (!ok) failures++;
  rows.push({ category, target, status, detail });
}

// 1. Collect all IDs in dist/index.html
const ids = new Set();
for (const m of html.matchAll(/\bid="([^"]+)"/g)) ids.add(m[1]);

// 2. Check all href, src attributes in index.html & 404.html
const externalUrls = new Set();
const allDocs = [
  { name: 'dist/index.html', content: html },
  ...(html404 ? [{ name: 'dist/404.html', content: html404 }] : []),
];

for (const doc of allDocs) {
  // Check <a ...> tags
  for (const m of doc.content.matchAll(/<a\b([^>]*)>/gi)) {
    const attrs = m[1];
    const hrefMatch = attrs.match(/\bhref="([^"]*)"/i);
    if (!hrefMatch) continue;
    const href = hrefMatch[1].replace(/&amp;/g, '&');

    if (href.startsWith('#')) {
      const targetId = href.slice(1);
      if (doc.name === 'dist/index.html') {
        if (ids.has(targetId)) record('Anchor', href, 'PASS');
        else record('Anchor', href, 'FAIL', `Missing id="${targetId}"`);
      }
    } else if (href.startsWith('tel:')) {
      const valid = /^tel:\+?[0-9][0-9 -]{6,}$/.test(href);
      record('Tel', href, valid ? 'PASS' : 'FAIL', valid ? '' : 'Malformed tel: URI');
    } else if (href.startsWith('mailto:')) {
      const valid = /^mailto:[^@\s?]+@[^@\s?]+\.[^@\s?]+(\?.*)?$/.test(href);
      record('Mailto', href.slice(0, 48), valid ? 'PASS' : 'FAIL', valid ? '' : 'Malformed mailto: URI');
    } else if (href.startsWith('http://')) {
      record('Protocol', href, 'FAIL', 'Insecure http:// link found');
    } else if (href.startsWith('https://')) {
      const relMatch = attrs.match(/\brel="([^"]*)"/i);
      const hasNoopener = relMatch && /\bnoopener\b/i.test(relMatch[1]);
      record('External rel', href.slice(0, 56), hasNoopener ? 'PASS' : 'FAIL', hasNoopener ? '' : 'Missing rel="noopener"');
      externalUrls.add(href);
    } else if (href.startsWith('/')) {
      const cleanPath = href.split('#')[0].split('?')[0];
      if (cleanPath === '/' || cleanPath === '') {
        record('Route', href, 'PASS');
      } else {
        const exists = fs.existsSync(path.join(DIST, cleanPath.slice(1)));
        record('Internal link', href, exists ? 'PASS' : 'FAIL', exists ? '' : 'File missing in dist/');
      }
    }
  }

  // Check asset references (<img src>, <script src>, <link href>, <video src/poster>)
  for (const m of doc.content.matchAll(/\b(?:src|poster)="([^"]+)"/gi)) {
    const src = m[1];
    if (src.startsWith('data:')) continue;
    if (src.startsWith('http://')) {
      record('Asset', src, 'FAIL', `Insecure http:// in ${doc.name}`);
      continue;
    }
    if (src.startsWith('/')) {
      const exists = fs.existsSync(path.join(DIST, src.slice(1)));
      record('Asset', src, exists ? 'PASS' : 'FAIL', exists ? '' : `Missing in dist/ (${doc.name})`);
    }
  }

  for (const m of doc.content.matchAll(/<link\b[^>]*\bhref="([^"]+)"[^>]*>/gi)) {
    const href = m[1];
    if (href.startsWith('http://')) {
      record('Link tag', href, 'FAIL', `Insecure http:// in ${doc.name}`);
    } else if (href.startsWith('/')) {
      const exists = fs.existsSync(path.join(DIST, href.slice(1)));
      record('Link asset', href, exists ? 'PASS' : 'FAIL', exists ? '' : `Missing in dist/ (${doc.name})`);
    }
  }
}

// 3. Ensure noindex is absent across dist/
for (const file of ['index.html', '404.html', 'robots.txt']) {
  const fp = path.join(DIST, file);
  if (!fs.existsSync(fp)) continue;
  const content = fs.readFileSync(fp, 'utf8');
  if (/noindex/i.test(content)) {
    record('Indexability', file, 'FAIL', 'Found "noindex" in dist/');
  } else {
    record('Indexability', file, 'PASS', 'No noindex');
  }
}

// 4. Optional --external check with 6s timeout
if (CHECK_EXTERNAL) {
  for (const url of externalUrls) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MS-ID-Cards-LinkCheck/1.0)' },
      });
      clearTimeout(t);
      if (res.status >= 200 && res.status < 400) {
        record('External HTTP', url.slice(0, 56), 'PASS', `HTTP ${res.status}`);
      } else if (res.status === 403 || res.status === 429) {
        record('External HTTP', url.slice(0, 56), 'WARN', `HTTP ${res.status} (bot-blocked/rate-limited)`);
      } else {
        record('External HTTP', url.slice(0, 56), 'FAIL', `HTTP ${res.status}`);
      }
    } catch (err) {
      const code = err?.cause?.code || err?.name || 'ERR';
      if (code === 'AbortError') {
        record('External HTTP', url.slice(0, 56), 'WARN', 'Timeout (>6s)');
      } else {
        record('External HTTP', url.slice(0, 56), 'FAIL', String(code));
      }
    }
  }
}

console.table(rows);
if (failures > 0) {
  console.error(`Link check failed with ${failures} error(s).`);
  process.exit(1);
}
console.log(`All link checks passed (${rows.length} checks).`);
