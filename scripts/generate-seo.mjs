import fs from 'node:fs';
import path from 'node:path';
import { siteConfig, normalizeSiteUrl, isPlaceholderUrl, DEFAULT_SITE_URL } from '../src/siteConfig.js';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const PUBLIC = path.join(ROOT, 'public');

function readDotEnv() {
  const envPath = path.join(ROOT, '.env');
  const out = {};
  if (!fs.existsSync(envPath)) return out;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq < 1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    out[k] = v;
  }
  return out;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const dotEnv = readDotEnv();
const env = { ...dotEnv, ...process.env };
const isProd = env.NODE_ENV === 'production';

const rawSiteUrl = env.SITE_URL || '';
const rawViteSiteUrl = env.VITE_SITE_URL || '';
const normServer = rawSiteUrl ? normalizeSiteUrl(rawSiteUrl) : null;
const normVite = rawViteSiteUrl ? normalizeSiteUrl(rawViteSiteUrl) : null;

if (normServer && normVite && normServer !== normVite) {
  console.error(`ERROR: SITE_URL (${normServer}) and VITE_SITE_URL (${normVite}) conflict.`);
  process.exit(1);
}

const origin = normVite || normServer || DEFAULT_SITE_URL;

if (isProd && isPlaceholderUrl(origin)) {
  console.error('ERROR: Production build cannot use placeholder domain https://example.com. Set SITE_URL / VITE_SITE_URL.');
  process.exit(1);
}

const canonicalUrl = `${origin}/`;
const buildDate = new Date().toISOString().slice(0, 10);

// 1. Generate robots.txt
const robotsTxt = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /api/',
  '',
  `Sitemap: ${origin}/sitemap.xml`,
  '',
].join('\n');

fs.writeFileSync(path.join(PUBLIC, 'robots.txt'), robotsTxt);
if (fs.existsSync(DIST)) fs.writeFileSync(path.join(DIST, 'robots.txt'), robotsTxt);

// 2. Generate sitemap.xml (live indexable public routes only; /healthz & /404.html excluded)
const urlEntries = siteConfig.routes.map((route) => {
  const loc = route === '/' ? `${origin}/` : `${origin}${route}`;
  return [
    '  <url>',
    `    <loc>${escapeHtml(loc)}</loc>`,
    `    <lastmod>${buildDate}</lastmod>`,
    '    <changefreq>weekly</changefreq>',
    '    <priority>1.0</priority>',
    '  </url>',
  ].join('\n');
});

const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urlEntries,
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(path.join(PUBLIC, 'sitemap.xml'), sitemapXml);
if (fs.existsSync(DIST)) fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml);

// 3. Build JSON-LD @graph (Organization+LocalBusiness, WebSite, ItemList of product NAMES only)
const products = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/products.json'), 'utf8'));

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Organization', 'LocalBusiness'],
      '@id': `${origin}/#business`,
      name: siteConfig.brandName,
      alternateName: siteConfig.legacyName,
      url: canonicalUrl,
      logo: `${origin}/logo.webp`,
      image: `${origin}/og-image.png`,
      description: siteConfig.description,
      telephone: siteConfig.phones.map((p) => p.e164),
      email: siteConfig.email,
      foundingDate: siteConfig.foundingYear,
      address: {
        '@type': 'PostalAddress',
        streetAddress: siteConfig.address.street,
        addressLocality: siteConfig.address.locality,
        addressRegion: siteConfig.address.region,
        postalCode: siteConfig.address.postalCode,
        addressCountry: siteConfig.address.country,
      },
      areaServed: 'IN',
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      url: canonicalUrl,
      name: siteConfig.brandName,
      description: siteConfig.description,
      inLanguage: siteConfig.lang,
      publisher: { '@id': `${origin}/#business` },
    },
    {
      '@type': 'ItemList',
      '@id': `${origin}/#products`,
      name: `${siteConfig.brandName} Product Catalogue`,
      numberOfItems: products.length,
      itemListElement: products.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: p.name,
      })),
    },
  ],
};

const jsonLdText = JSON.stringify(jsonLd);
JSON.parse(jsonLdText); // validate JSON syntax

// 4. Build SEO + OG + Twitter + Verification meta tags
const metaTags = [
  `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:site_name" content="${escapeHtml(siteConfig.brandName)}">`,
  `<meta property="og:title" content="${escapeHtml(siteConfig.title)}">`,
  `<meta property="og:description" content="${escapeHtml(siteConfig.description)}">`,
  `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
  `<meta property="og:image" content="${escapeHtml(`${origin}/og-image.png`)}">`,
  `<meta property="og:image:width" content="1200">`,
  `<meta property="og:image:height" content="630">`,
  `<meta property="og:locale" content="${escapeHtml(siteConfig.locale)}">`,
  `<meta name="twitter:card" content="summary_large_image">`,
  `<meta name="twitter:title" content="${escapeHtml(siteConfig.title)}">`,
  `<meta name="twitter:description" content="${escapeHtml(siteConfig.description)}">`,
  `<meta name="twitter:image" content="${escapeHtml(`${origin}/og-image.png`)}">`,
];

if (env.VITE_GSC_VERIFICATION?.trim()) {
  metaTags.push(`<meta name="google-site-verification" content="${escapeHtml(env.VITE_GSC_VERIFICATION.trim())}">`);
}
if (env.VITE_BING_VERIFICATION?.trim()) {
  metaTags.push(`<meta name="msvalidate.01" content="${escapeHtml(env.VITE_BING_VERIFICATION.trim())}">`);
}

// 5. Inject into dist/index.html
const distHtmlPath = path.join(DIST, 'index.html');
if (fs.existsSync(distHtmlPath)) {
  let html = fs.readFileSync(distHtmlPath, 'utf8');
  html = html.replace('<!--SEO_HEAD-->', metaTags.join('\n  '));
  html = html.replace('<!--JSON_LD-->', `<script type="application/ld+json">${jsonLdText}</script>`);
  fs.writeFileSync(distHtmlPath, html);
}

console.log(`SEO generated for ${origin} (robots.txt, sitemap.xml, JSON-LD @graph with ${products.length} items)`);
