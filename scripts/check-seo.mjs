import fs from 'node:fs';
import path from 'node:path';
import { isPlaceholderUrl, normalizeSiteUrl } from '../src/siteConfig.js';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const isProd = process.env.NODE_ENV === 'production';

const checks = [];
let failed = 0;

function assertCheck(name, ok, detail) {
  checks.push({ check: name, status: ok ? 'PASS' : 'FAIL', detail });
  if (!ok) failed++;
}

const htmlPath = path.join(DIST, 'index.html');
assertCheck('dist/index.html exists', fs.existsSync(htmlPath), htmlPath);
if (!fs.existsSync(htmlPath)) {
  console.table(checks);
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, 'utf8');

// 1. Language, Title, Meta Description
assertCheck('html lang="en-IN"', /<html[^>]+lang="en-IN"/i.test(html), 'lang="en-IN"');
const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
const titleText = titleMatch ? titleMatch[1].replace(/&amp;/g, '&').trim() : '';
assertCheck(
  'Title length <= 60',
  titleText.length > 0 && titleText.length <= 60,
  `${titleText.length} chars`
);

const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
const descText = descMatch ? descMatch[1].replace(/&amp;/g, '&').trim() : '';
assertCheck(
  'Description length <= 155',
  descText.length > 0 && descText.length <= 155,
  `${descText.length} chars`
);

// 2. Headings: exactly one H1 and logical H1->H2->H3 hierarchy
const headings = [...html.matchAll(/<(h[1-6])\b/gi)].map((m) => Number(m[1][1]));
const h1Count = headings.filter((n) => n === 1).length;
let hierarchyOk = headings.length > 0 && headings[0] === 1;
for (let i = 1; i < headings.length; i++) {
  if (headings[i] - headings[i - 1] > 1) hierarchyOk = false;
}
assertCheck('Exactly one <h1>', h1Count === 1, `count=${h1Count}`);
assertCheck('Heading hierarchy (no skipped levels)', hierarchyOk, headings.map((n) => `h${n}`).join(','));

// 3. Canonical & Production domain validation
const canonMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
const canonUrl = canonMatch ? canonMatch[1] : '';
assertCheck('Canonical tag present', /^https:\/\/.+\/$/.test(canonUrl), canonUrl);
if (isProd) {
  assertCheck(
    'Production domain is not example.com',
    !isPlaceholderUrl(canonUrl),
    normalizeSiteUrl(canonUrl)
  );
}

// 4. Open Graph & Twitter tags
for (const prop of ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image', 'og:locale']) {
  const ok = new RegExp(`<meta\\s+property="${prop}"\\s+content="[^"]+"`, 'i').test(html);
  assertCheck(`Meta ${prop}`, ok, ok ? 'present' : 'missing');
}
for (const name of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
  const ok = new RegExp(`<meta\\s+name="${name}"\\s+content="[^"]+"`, 'i').test(html);
  assertCheck(`Meta ${name}`, ok, ok ? 'present' : 'missing');
}

// 5. JSON-LD validation
const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
let ldValid = false;
let ldGraphOk = false;
let ldClean = false;
if (ldMatch) {
  try {
    const parsed = JSON.parse(ldMatch[1]);
    ldValid = true;
    const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [];
    const hasOrg = graph.some((e) => Array.isArray(e['@type']) && e['@type'].includes('LocalBusiness'));
    const hasSite = graph.some((e) => e['@type'] === 'WebSite');
    const hasList = graph.some((e) => e['@type'] === 'ItemList' && e.numberOfItems === 42);
    ldGraphOk = hasOrg && hasSite && hasList;
    const raw = ldMatch[1];
    ldClean = !/(AggregateRating|"Review"|"@type":"Offer"|"price"|openingHours|geoCoordinates)/i.test(raw);
  } catch {}
}
assertCheck('JSON-LD parses', ldValid, ldValid ? 'valid JSON' : 'invalid/missing');
assertCheck('JSON-LD @graph entities', ldGraphOk, 'LocalBusiness + WebSite + ItemList(42)');
assertCheck('JSON-LD excludes unverified ratings/prices', ldClean, ldClean ? 'clean' : 'forbidden fields found');

// 6. Prerendered content check
assertCheck(
  'Prerendered #root has visible content',
  html.includes('Identity') && html.includes('College ID Card') && html.includes('Chikkadpally'),
  'headline + catalogue + address present'
);

// 7. robots.txt & sitemap.xml
const robotsPath = path.join(DIST, 'robots.txt');
const sitemapPath = path.join(DIST, 'sitemap.xml');
const robots = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, 'utf8') : '';
const sitemap = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : '';
assertCheck(
  'robots.txt valid',
  /User-agent:\s*\*/i.test(robots) && /Allow:\s*\//i.test(robots) && /Disallow:\s*\/api\//i.test(robots) && /Sitemap:\s*https:\/\//i.test(robots),
  'Allow /, Disallow /api/, Sitemap'
);
assertCheck(
  'sitemap.xml valid & excludes /healthz',
  /<loc>https:\/\/[^<]+<\/loc>/.test(sitemap) && /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sitemap) && !sitemap.includes('/healthz'),
  'valid XML'
);

// 8. Icons, OG image, manifest
const ogImgPath = path.join(DIST, 'og-image.png');
const ogSize = fs.existsSync(ogImgPath) ? fs.statSync(ogImgPath).size : 0;
assertCheck('og-image.png exists (<300 KB)', ogSize > 0 && ogSize < 300 * 1024, `${ogSize} bytes`);

const manifestPath = path.join(DIST, 'site.webmanifest');
let manifestOk = false;
if (fs.existsSync(manifestPath)) {
  try {
    const mf = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifestOk = mf.short_name === 'MS Cards' && Array.isArray(mf.icons) && mf.icons.length >= 3;
  } catch {}
}
assertCheck('site.webmanifest valid', manifestOk, 'MS Cards + 3 icons');

for (const iconFile of ['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
  const ok = fs.existsSync(path.join(DIST, iconFile));
  assertCheck(`Icon ${iconFile}`, ok, ok ? 'present' : 'missing');
}

// 9. No noindex, no http:// assets, no leaked secrets
const distFiles = fs.readdirSync(DIST, { recursive: true }).filter((f) => /\.(html|js|css|txt|xml|webmanifest)$/i.test(String(f)));
let noindexFound = false;
let httpAssetFound = false;
let secretFound = false;
for (const rel of distFiles) {
  const txt = fs.readFileSync(path.join(DIST, String(rel)), 'utf8');
  if (/noindex/i.test(txt)) noindexFound = true;
  if (/(href|src|content)="http:\/\//i.test(txt)) httpAssetFound = true;
  if (/ADMIN_TOKEN|change-me/.test(txt)) secretFound = true;
}
assertCheck('No noindex anywhere in dist/', !noindexFound, noindexFound ? 'FOUND' : 'clean');
assertCheck('No http:// URLs in dist/', !httpAssetFound, httpAssetFound ? 'FOUND' : 'clean');
assertCheck('No leaked secrets in dist/', !secretFound, secretFound ? 'FOUND' : 'clean');

console.table(checks);
if (failed > 0) {
  console.error(`SEO check failed (${failed} failing checks).`);
  process.exit(1);
}
console.log(`All ${checks.length} SEO checks passed.`);
