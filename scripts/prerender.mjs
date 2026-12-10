import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const SSR_TEMP = path.join(ROOT, '.ssr-temp');

function fixAssetRefs(html, distAssetFiles) {
  const distAssetsDir = path.join(DIST, 'assets');
  return html.replace(/\/assets\/([A-Za-z0-9_.-]+)/g, (full, file) => {
    if (fs.existsSync(path.join(distAssetsDir, file))) return full;
    const m = file.match(/^(.+)-[A-Za-z0-9_-]+(\.[a-z0-9]+)$/i);
    if (m) {
      const match = distAssetFiles.find((f) => f.startsWith(m[1] + '-') && f.endsWith(m[2]));
      if (match) return `/assets/${match}`;
    }
    throw new Error(`Prerendered HTML references missing asset: ${full}`);
  });
}

try {
  await build({
    logLevel: 'silent',
    build: {
      ssr: 'src/entry-server.jsx',
      outDir: '.ssr-temp',
      emptyOutDir: true,
    },
  });

  const entryUrl = pathToFileURL(path.join(SSR_TEMP, 'entry-server.js')).href;
  const { render } = await import(entryUrl);
  const distAssetsDir = path.join(DIST, 'assets');
  const distAssetFiles = fs.existsSync(distAssetsDir) ? fs.readdirSync(distAssetsDir) : [];

  const htmlPath = path.join(DIST, 'index.html');
  const template = fs.readFileSync(htmlPath, 'utf8');
  if (!template.includes('<div id="root"></div>')) {
    throw new Error('Could not find <div id="root"></div> placeholder in dist/index.html');
  }

  // Prerender "/" -> dist/index.html
  const homeHtml = fixAssetRefs(render('/'), distAssetFiles);
  fs.writeFileSync(htmlPath, template.replace('<div id="root"></div>', `<div id="root">${homeHtml}</div>`));
  console.log(`Prerendered #root (${homeHtml.length} bytes of HTML injected into dist/index.html)`);

  // Prerender "/reviews" -> dist/reviews/index.html
  const reviewsHtml = fixAssetRefs(render('/reviews'), distAssetFiles);
  let reviewsDoc = template
    .replace('<div id="root"></div>', `<div id="root">${reviewsHtml}</div>`)
    .replace(/<title>[^<]*<\/title>/i, '<title>Customer Reviews | MSCARDS</title>')
    .replace(
      /(<meta\s+name="description"\s+content=")[^"]*(")/i,
      '$1Ratings and reviews from MSCARDS customers$2'
    );
  const reviewsDir = path.join(DIST, 'reviews');
  fs.mkdirSync(reviewsDir, { recursive: true });
  fs.writeFileSync(path.join(reviewsDir, 'index.html'), reviewsDoc);
  console.log(`Prerendered /reviews (${reviewsHtml.length} bytes of HTML written to dist/reviews/index.html)`);
} finally {
  fs.rmSync(SSR_TEMP, { recursive: true, force: true });
}
