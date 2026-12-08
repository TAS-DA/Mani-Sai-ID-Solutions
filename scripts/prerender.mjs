import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const SSR_TEMP = path.join(ROOT, '.ssr-temp');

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
  let appHtml = render();

  // Verify every /assets/... reference in SSR HTML exists in dist/assets/
  const distAssetsDir = path.join(DIST, 'assets');
  const distAssetFiles = fs.existsSync(distAssetsDir) ? fs.readdirSync(distAssetsDir) : [];

  appHtml = appHtml.replace(/\/assets\/([A-Za-z0-9_.-]+)/g, (full, file) => {
    if (fs.existsSync(path.join(distAssetsDir, file))) return full;
    const m = file.match(/^(.+)-[A-Za-z0-9_-]+(\.[a-z0-9]+)$/i);
    if (m) {
      const match = distAssetFiles.find((f) => f.startsWith(m[1] + '-') && f.endsWith(m[2]));
      if (match) return `/assets/${match}`;
    }
    throw new Error(`Prerendered HTML references missing asset: ${full}`);
  });

  const htmlPath = path.join(DIST, 'index.html');
  let html = fs.readFileSync(htmlPath, 'utf8');
  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Could not find <div id="root"></div> placeholder in dist/index.html');
  }
  html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
  fs.writeFileSync(htmlPath, html);

  console.log(`Prerendered #root (${appHtml.length} bytes of HTML injected into dist/index.html)`);
} finally {
  fs.rmSync(SSR_TEMP, { recursive: true, force: true });
}
