import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createApp } from '../server/index.js';

const ROOT = process.cwd();
const QUOTES_FILE = path.join(ROOT, 'data/quotes.json');
const HAD_QUOTES = fs.existsSync(QUOTES_FILE);
const PREV_QUOTES = HAD_QUOTES ? fs.readFileSync(QUOTES_FILE, 'utf8') : null;
const TEST_ADMIN_TOKEN = 'test-admin-' + crypto.randomBytes(8).toString('hex');

process.env.ADMIN_TOKEN = TEST_ADMIN_TOKEN;

const results = [];
let failures = 0;

function check(name, ok, detail = '') {
  results.push({ test: name, status: ok ? 'PASS' : 'FAIL', detail });
  if (!ok) failures++;
}

async function startServer(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, base: `http://127.0.0.1:${addr.port}` });
    });
  });
}

try {
  // 1. Default app tests
  const app = createApp({ nodeEnv: 'development', siteUrl: 'https://example.com' });
  const { server, base } = await startServer(app);

  try {
    const home = await fetch(`${base}/`);
    const homeHtml = await home.text();
    check('GET / -> 200 & prerendered', home.status === 200 && homeHtml.includes('Identity') && homeHtml.includes('College ID Card'), `status=${home.status}`);
    check('GET / Cache-Control short', /max-age=0/i.test(home.headers.get('cache-control') || ''), home.headers.get('cache-control'));
    check('CSP header present', Boolean(home.headers.get('content-security-policy')), 'present');
    check('No X-Robots-Tag noindex', !/noindex/i.test(home.headers.get('x-robots-tag') || ''), 'clean');

    const nf = await fetch(`${base}/this-page-does-not-exist`);
    const nfBody = await nf.text();
    check('GET /unknown -> 404 HTML', nf.status === 404 && nfBody.includes('Page not found'), `status=${nf.status}`);

    const apiNf = await fetch(`${base}/api/unknown-endpoint`);
    const apiNfJson = await apiNf.json();
    check('GET /api/unknown -> 404 JSON', apiNf.status === 404 && apiNfJson.error === 'Not found', JSON.stringify(apiNfJson));

    const hz = await fetch(`${base}/healthz`);
    const hzJson = await hz.json();
    check('GET /healthz -> 200 JSON', hz.status === 200 && hzJson.status === 'ok', JSON.stringify(hzJson));

    const prods = await fetch(`${base}/api/products`);
    const prodsJson = await prods.json();
    check('GET /api/products -> 42 items', prods.status === 200 && prodsJson.length === 42, `count=${prodsJson.length}`);

    const filtered = await fetch(`${base}/api/products?category=Lanyards`);
    const filteredJson = await filtered.json();
    check('GET /api/products?category=Lanyards', filtered.status === 200 && filteredJson.length > 0 && filteredJson.every((p) => p.category === 'Lanyards'), `count=${filteredJson.length}`);

    // Quote API validation & auth
    const badQuote = await fetch(`${base}/api/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', contact: 'bad', requirements: '' }),
    });
    check('POST /api/quotes invalid -> 400', badQuote.status === 400, `status=${badQuote.status}`);

    const hpQuote = await fetch(`${base}/api/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bot', contact: '9876543210', requirements: 'test', website: 'http://spam.test' }),
    });
    check('POST /api/quotes honeypot -> 400', hpQuote.status === 400, `status=${hpQuote.status}`);

    const goodQuote = await fetch(`${base}/api/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Buyer', organisation: 'Test Org', contact: '9876543210', items: [{ id: 1, qty: 100 }] }),
    });
    const goodJson = await goodQuote.json();
    check('POST /api/quotes valid -> 201', goodQuote.status === 201 && goodJson.ok === true, `id=${goodJson.id}`);

    const unauth = await fetch(`${base}/api/quotes`);
    check('GET /api/quotes unauthenticated -> 401', unauth.status === 401, `status=${unauth.status}`);

    const auth = await fetch(`${base}/api/quotes`, { headers: { 'x-admin-token': TEST_ADMIN_TOKEN } });
    const authJson = await auth.json();
    check('GET /api/quotes with token -> 200', auth.status === 200 && Array.isArray(authJson) && authJson.length >= 1, `count=${authJson.length}`);

    // Hero video Range 206 + Cache-Control
    const vid = await fetch(`${base}/hero.mp4`, { headers: { Range: 'bytes=0-1023' } });
    await vid.arrayBuffer();
    check('GET /hero.mp4 Range -> 206', vid.status === 206 && Boolean(vid.headers.get('content-range')), vid.headers.get('content-range'));
    check('GET /hero.mp4 not immutable', !/immutable/i.test(vid.headers.get('cache-control') || ''), vid.headers.get('cache-control'));

    // Hashed asset immutable cache
    const assetMatch = homeHtml.match(/\/assets\/index-[^"]+\.js/);
    if (assetMatch) {
      const jsRes = await fetch(`${base}${assetMatch[0]}`);
      await jsRes.text();
      check('Hashed /assets/*.js immutable cache', /immutable/i.test(jsRes.headers.get('cache-control') || ''), jsRes.headers.get('cache-control'));
    } else {
      check('Hashed /assets/*.js immutable cache', false, 'Asset tag not found');
    }

    // /index.html -> / 301 redirect
    const idxRedir = await fetch(`${base}/index.html?x=1`, { redirect: 'manual' });
    check('GET /index.html?x=1 -> 301 /?x=1', idxRedir.status === 301 && idxRedir.headers.get('location') === '/?x=1', idxRedir.headers.get('location'));

    // SEO & manifest endpoints
    for (const p of ['/robots.txt', '/sitemap.xml', '/site.webmanifest', '/favicon.ico', '/og-image.png']) {
      const r = await fetch(`${base}${p}`);
      await r.arrayBuffer();
      check(`GET ${p} -> 200`, r.status === 200, `status=${r.status}`);
    }
  } finally {
    await new Promise((r) => server.close(r));
  }

  // 2. Production domain & redirect tests
  let threwOnPlaceholder = false;
  try {
    createApp({ nodeEnv: 'production', siteUrl: 'https://example.com' });
  } catch {
    threwOnPlaceholder = true;
  }
  check('Production rejects example.com', threwOnPlaceholder, 'threw as expected');

  const prodApp = createApp({ nodeEnv: 'production', siteUrl: 'https://mscards.in' });
  const prodSrv = await startServer(prodApp);
  try {
    const r1 = await fetch(`${prodSrv.base}/?foo=1`, {
      redirect: 'manual',
      headers: { Host: 'www.mscards.in', 'X-Forwarded-Proto': 'http' },
    });
    check('Prod http+www -> 301 https non-www', r1.status === 301 && r1.headers.get('location') === 'https://mscards.in/?foo=1', r1.headers.get('location'));

    const r2 = await fetch(`${prodSrv.base}/healthz`, {
      redirect: 'manual',
      headers: { Host: 'www.mscards.in', 'X-Forwarded-Proto': 'http' },
    });
    check('Prod /healthz excluded from redirect', r2.status === 200, `status=${r2.status}`);
  } finally {
    await new Promise((r) => prodSrv.server.close(r));
  }
} finally {
  // Restore original data/quotes.json state
  if (HAD_QUOTES) {
    fs.writeFileSync(QUOTES_FILE, PREV_QUOTES);
  } else if (fs.existsSync(QUOTES_FILE)) {
    fs.unlinkSync(QUOTES_FILE);
  }
}

console.table(results);
if (failures > 0) {
  console.error(`Regression tests failed (${failures} failure(s)).`);
  process.exit(1);
}
console.log(`All ${results.length} regression tests passed.`);
