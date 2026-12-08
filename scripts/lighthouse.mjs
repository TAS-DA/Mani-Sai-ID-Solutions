import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { createApp } from '../server/index.js';

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

const browserPath = findBrowser();
if (!browserPath) {
  console.error('No Chrome or Edge browser executable found for Lighthouse.');
  process.exit(1);
}

const app = createApp({ nodeEnv: 'development', siteUrl: 'https://example.com' });
const server = http.createServer(app);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();
const targetUrl = `http://127.0.0.1:${port}/`;

async function runAuditBatch() {
  const tmpProfile = path.join(process.cwd(), `.lh-ms-cards-${Date.now()}`);
  fs.mkdirSync(tmpProfile, { recursive: true });
  const chrome = await chromeLauncher.launch({
    chromePath: browserPath,
    userDataDir: tmpProfile,
    chromeFlags: [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--disable-features=msEdgeSignIn',
    ],
  });

  try {
    const out = [];
    for (let i = 1; i <= 3; i++) {
      const res = await lighthouse(targetUrl, {
        port: chrome.port,
        logLevel: 'error',
        output: 'json',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        formFactor: 'mobile',
        screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 3, disabled: false },
      });
      const c = res.lhr.categories;
      const a = res.lhr.audits;
      const row = {
        run: i,
        perf: Math.round(c.performance.score * 100),
        a11y: Math.round(c.accessibility.score * 100),
        bp: Math.round(c['best-practices'].score * 100),
        seo: Math.round(c.seo.score * 100),
        lcpMs: Math.round(a['largest-contentful-paint'].numericValue),
        cls: Number((a['cumulative-layout-shift'].numericValue || 0).toFixed(4)),
        tbtMs: Math.round(a['total-blocking-time'].numericValue),
      };
      out.push(row);
      if (i === 3) {
        const fails = Object.values(a)
          .filter((x) => x.score !== null && x.score < 1)
          .map((x) => ({ id: x.id, score: x.score, title: x.title, displayValue: x.displayValue }));
        const netItems = a['network-requests']?.details?.items || [];
        const mobileDownloadedVideo = netItems.some((item) => /hero\.mp4/i.test(item.url || ''));
        const consoleErrs = a['errors-in-console']?.details?.items || [];
        console.log('Mobile hero.mp4 downloaded:', mobileDownloadedVideo);
        console.log('Console/hydration errors:', consoleErrs.length);
        if (fails.length) console.log('Non-1.0 audits (run 3):', JSON.stringify(fails, null, 2));
        if (mobileDownloadedVideo) throw new Error('Mobile downloaded desktop-only hero.mp4!');
        if (consoleErrs.length > 0) throw new Error('Browser console errors detected: ' + JSON.stringify(consoleErrs));
      }
    }
    return out;
  } finally {
    await chrome.kill();
    await new Promise((r) => setTimeout(r, 400));
    try {
      fs.rmSync(tmpProfile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {}
  }
}

let runs;
try {
  try {
    runs = await runAuditBatch();
  } catch (err) {
    const msg = `${err?.message || ''} ${err?.protocolError || ''}`;
    if (/Target closed|Connection closed/i.test(msg)) {
      console.warn('Retrying Lighthouse batch after transient browser disconnect...');
      runs = await runAuditBatch();
    } else {
      throw err;
    }
  }
} finally {
  await new Promise((r) => server.close(r));
}

const med = {
  perf: median(runs.map((r) => r.perf)),
  a11y: median(runs.map((r) => r.a11y)),
  bp: median(runs.map((r) => r.bp)),
  seo: median(runs.map((r) => r.seo)),
  lcpMs: median(runs.map((r) => r.lcpMs)),
  cls: median(runs.map((r) => r.cls)),
  tbtMs: median(runs.map((r) => r.tbtMs)),
};

console.table(runs);
console.log('MEDIAN:', JSON.stringify(med));

if (med.perf < 85 || med.seo < 100 || med.a11y < 95 || med.bp < 95) {
  console.error('Lighthouse target not met (need Perf>=85, SEO=100, A11y>=95, BP>=95).');
  process.exit(1);
}
