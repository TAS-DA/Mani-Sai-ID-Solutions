import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteConfig, normalizeSiteUrl, isPlaceholderUrl } from '../src/siteConfig.js';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dir, '..');
const DATA_FILE = path.join(ROOT, 'data/quotes.json');
const DIST = path.join(ROOT, 'dist');
const products = JSON.parse(fs.readFileSync(path.join(__dir, 'products.json'), 'utf8'));

const RATE_WINDOW_MS = 3600 * 1000;
const RATE_MAX = 10;
const RECOGNIZED_ROUTES = new Set(siteConfig.routes.map((r) => r.toLowerCase()));

function sanitizeText(val, maxLen) {
  return String(val ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function safeTokenEqual(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided), 'utf8');
  const b = Buffer.from(String(expected), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createApp(options = {}) {
  const isProd = (options.nodeEnv ?? process.env.NODE_ENV) === 'production';
  const rawSiteUrl = options.siteUrl ?? process.env.SITE_URL ?? '';
  const siteUrl = normalizeSiteUrl(rawSiteUrl);
  const placeholderDomain = isPlaceholderUrl(siteUrl);

  if (isProd && placeholderDomain && process.env.ALLOW_PLACEHOLDER_ORIGIN !== '1') {
    throw new Error(
      'Refusing to start in production with placeholder SITE_URL (https://example.com). Set SITE_URL to your live domain.'
    );
  }

  const gaEnabled = Boolean((options.gaId ?? process.env.VITE_GA_ID ?? process.env.GA_ID ?? '').trim());
  const targetOriginUrl = new URL(siteUrl);
  const useHttpsUpgrade = isProd && !placeholderDomain && targetOriginUrl.protocol === 'https:';

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(compression());

  const scriptSrc = ["'self'", "'wasm-unsafe-eval'"];
  const imgSrc = ["'self'", 'data:'];
  const connectSrc = ["'self'"];
  if (gaEnabled) {
    scriptSrc.push('https://www.googletagmanager.com');
    imgSrc.push('https://www.google-analytics.com', 'https://www.googletagmanager.com');
    connectSrc.push(
      'https://www.google-analytics.com',
      'https://analytics.google.com',
      'https://region1.google-analytics.com'
    );
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc,
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc,
          mediaSrc: ["'self'"],
          connectSrc,
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'self'"],
          upgradeInsecureRequests: useHttpsUpgrade ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
      hsts: useHttpsUpgrade ? { maxAge: 31536000, includeSubDomains: true } : false,
    })
  );

  // Healthcheck endpoint: excluded from canonical redirects and never indexed as a page
  app.get('/healthz', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      uptime: Math.round(process.uptime()),
      time: new Date().toISOString(),
    });
  });

  // Always redirect /index.html -> / (301), preserving query string
  app.use((req, res, next) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && req.path.toLowerCase() === '/index.html') {
      const qIdx = req.originalUrl.indexOf('?');
      const qs = qIdx >= 0 ? req.originalUrl.slice(qIdx) : '';
      return res.redirect(301, '/' + qs);
    }
    return next();
  });

  // Production canonical redirects (http->https, www<->non-www, duplicate/trailing slashes, recognized route lowercase)
  if (isProd && !placeholderDomain) {
    const targetProto = targetOriginUrl.protocol.replace(':', '');
    const targetHost = targetOriginUrl.host.toLowerCase();
    const targetHostNoWww = targetHost.replace(/^www\./, '');

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      if (req.path === '/healthz' || req.path.startsWith('/api/') || req.path.startsWith('/assets/')) {
        return next();
      }

      const qIdx = req.originalUrl.indexOf('?');
      const qs = qIdx >= 0 ? req.originalUrl.slice(qIdx) : '';
      const rawPath = qIdx >= 0 ? req.originalUrl.slice(0, qIdx) : req.originalUrl;

      let nextPath = rawPath.replace(/\/{2,}/g, '/');
      if (nextPath.length > 1 && nextPath.endsWith('/')) {
        nextPath = nextPath.slice(0, -1);
      }
      if (RECOGNIZED_ROUTES.has(nextPath.toLowerCase())) {
        nextPath = nextPath.toLowerCase();
      }

      const reqProto = (req.protocol || 'http').toLowerCase();
      const reqHost = String(req.get('host') || '').toLowerCase();
      const reqHostNoWww = reqHost.replace(/^www\./, '');
      const hostNeedsCanonical = reqHost && reqHostNoWww === targetHostNoWww && reqHost !== targetHost;

      if (reqProto !== targetProto || hostNeedsCanonical || nextPath !== rawPath) {
        const destOrigin = hostNeedsCanonical || reqProto !== targetProto ? targetOriginUrl.origin : '';
        return res.redirect(301, `${destOrigin}${nextPath}${qs}`);
      }
      return next();
    });
  }

  app.use('/api', cors());
  app.use('/api', express.json({ limit: '25kb' }));

  // Handle malformed or oversized JSON cleanly without leaking stack traces
  app.use('/api', (err, _req, res, next) => {
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload is too large.' });
    }
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    return next(err);
  });

  const loadQuotes = () => {
    if (!fs.existsSync(DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  };

  const hits = new Map();

  app.get('/api/products', (req, res) => {
    const { category, q: s = '' } = req.query;
    const query = String(s).toLowerCase();
    res.json(
      products.filter(
        (p) => (!category || p.category === category) && p.name.toLowerCase().includes(query)
      )
    );
  });

  app.post('/api/quotes', (req, res) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    for (const [k, times] of hits.entries()) {
      const fresh = times.filter((t) => now - t < RATE_WINDOW_MS);
      if (fresh.length) hits.set(k, fresh);
      else hits.delete(k);
    }

    const recent = hits.get(ip) || [];
    if (recent.length >= RATE_MAX) {
      const retrySec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - recent[0])) / 1000));
      res.set('Retry-After', String(retrySec));
      return res.status(429).json({ error: 'Too many requests. Try again later.' });
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Invalid request body.' });
    }

    // Basic honeypot spam protection
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return res.status(400).json({ error: 'Invalid submission.' });
    }

    const name = sanitizeText(body.name, 100);
    const organisation = sanitizeText(body.organisation, 120);
    const contact = sanitizeText(body.contact, 120);
    const requirements = String(body.requirements ?? '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
      .trim()
      .slice(0, 1500);

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact);
    const digits = contact.replace(/\D/g, '');
    const isPhone = digits.length >= 10 && digits.length <= 15;

    if (name.length < 2 || !(isEmail || isPhone)) {
      return res.status(400).json({ error: 'Name (2+ chars) and a valid phone or email are required.' });
    }

    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 60) : [];
    const cleanItems = [];
    for (const item of rawItems) {
      if (!item || typeof item !== 'object') continue;
      const p = products.find((x) => x.id === Number(item.id));
      if (!p) continue;
      const qtyNum = Number(item.qty);
      const qty = Number.isFinite(qtyNum) ? Math.max(1, Math.min(1000000, Math.round(qtyNum))) : 1;
      cleanItems.push({ id: p.id, name: p.name, qty });
    }

    if (!cleanItems.length && !requirements) {
      return res.status(400).json({ error: 'Add at least one item or describe your requirements.' });
    }

    const rec = {
      id: Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex'),
      createdAt: new Date().toISOString(),
      name,
      organisation,
      contact,
      requirements,
      items: cleanItems,
    };

    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify([...loadQuotes(), rec], null, 1));
    hits.set(ip, [...recent, now]);
    return res.status(201).json({ ok: true, id: rec.id });
  });

  app.get('/api/quotes', (req, res) => {
    const expected = process.env.ADMIN_TOKEN || '';
    const provided = req.get('x-admin-token') || '';
    if (!safeTokenEqual(provided, expected)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    return res.json(loadQuotes().reverse());
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (fs.existsSync(DIST)) {
    app.use(
      '/assets',
      express.static(path.join(DIST, 'assets'), {
        maxAge: '365d',
        immutable: true,
        fallthrough: false,
      })
    );
    app.use('/assets', (_req, res) => {
      res.status(404).set('Cache-Control', 'no-store').send('Not found');
    });

    app.use(
      express.static(DIST, {
        index: false,
        acceptRanges: true,
        setHeaders(res, filePath) {
          const base = path.basename(filePath);
          if (base === 'hero.mp4') {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          } else if (base === '404.html' || base === 'index.html') {
            res.setHeader('Cache-Control', 'no-store');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );

    app.get('/', (_req, res) => {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.sendFile(path.join(DIST, 'index.html'));
    });

    app.get('/reviews', (_req, res) => {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      const revHtml = path.join(DIST, 'reviews', 'index.html');
      if (fs.existsSync(revHtml)) return res.sendFile(revHtml);
      return res.sendFile(path.join(DIST, 'index.html'));
    });

    app.use((_req, res) => {
      const notFoundPage = path.join(DIST, '404.html');
      res.status(404).setHeader('Cache-Control', 'no-store');
      if (fs.existsSync(notFoundPage)) return res.sendFile(notFoundPage);
      return res.send('404 Not Found');
    });
  }

  // Global error handler — never expose stack traces
  app.use((_err, req, res, _next) => {
    if (req.path.startsWith('/api/')) {
      return res.status(500).json({ error: 'Internal server error' });
    }
    return res.status(500).set('Cache-Control', 'no-store').send('Internal server error');
  });

  return app;
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  const app = createApp();
  const port = Number(process.env.PORT) || 3001;
  app.listen(port, () => console.log(`MS ID Cards server running on port ${port}`));
}
