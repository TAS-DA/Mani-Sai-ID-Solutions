# MS ID Cards — Full-Stack Site

React 18 + Vite frontend (prerendered at build time) with an Express API (`server/index.js`) using JSON-file storage (`data/quotes.json`, zero database setup required).

> **TODO before production launch:** Set `SITE_URL` and `VITE_SITE_URL` to your confirmed live domain (for example `https://mscards.in`). Both default to `https://example.com` for local development only — production builds (`NODE_ENV=production`) and production server startup fail if the placeholder domain is still configured or if `SITE_URL` and `VITE_SITE_URL` do not match.

## Environment Variables

| Variable | Scope | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | Server | `3001` | HTTP port for Express (`server/index.js`). |
| `SITE_URL` | Server + Build | `https://example.com` | Canonical origin used for HTTPS/www 301 redirects, CSP, and SEO generation. |
| `VITE_SITE_URL` | Build (Client) | `https://example.com` | Canonical origin embedded into canonical `<link>`, Open Graph, `robots.txt`, `sitemap.xml`, and JSON-LD. Must match `SITE_URL`. |
| `ADMIN_TOKEN` | Server only | *(unset)* | Secret header token (`x-admin-token`) required for `GET /api/quotes`. **Never** prefix with `VITE_` or expose in client bundles. |
| `VITE_GA_ID` | Build (Client) | *(empty)* | Optional GA4 measurement ID (e.g. `G-XXXXXXXXXX`). Leave empty to disable Google Analytics completely. |
| `VITE_GSC_VERIFICATION` | Build (HTML) | *(empty)* | Optional Google Search Console verification token (`google-site-verification` meta tag). |
| `VITE_BING_VERIFICATION` | Build (HTML) | *(empty)* | Optional Bing Webmaster Tools verification token (`msvalidate.01` meta tag). |

## Run (Development)

```bash
npm install
cp .env.example .env
node server/index.js          # API on :3001 (set ADMIN_TOKEN in shell/env for GET /api/quotes)
npm run dev                   # Vite dev server on :5173 (proxies /api -> :3001)
```

## Build & Production

```bash
# Linux / macOS
NODE_ENV=production SITE_URL=https://yourdomain.com VITE_SITE_URL=https://yourdomain.com npm run build
NODE_ENV=production SITE_URL=https://yourdomain.com ADMIN_TOKEN=your-strong-secret npm start
```

```powershell
# Windows PowerShell
$env:NODE_ENV='production'; $env:SITE_URL='https://yourdomain.com'; $env:VITE_SITE_URL='https://yourdomain.com'; npm run build
$env:NODE_ENV='production'; $env:SITE_URL='https://yourdomain.com'; $env:ADMIN_TOKEN='your-strong-secret'; npm start
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run build` | Builds client bundle (`vite build`), generates `robots.txt` / `sitemap.xml` / JSON-LD / OG tags (`scripts/generate-seo.mjs`), and prerenders `#root` (`scripts/prerender.mjs`). |
| `npm run check:links` | Verifies internal anchors, asset files, `tel:`/`mailto:`, `rel="noopener"`, and absence of `http://` or `noindex`. Pass `-- --external` (or `node scripts/check-links.mjs --external`) to verify external URLs. |
| `npm run check:seo` | Validates `<title>`, meta description, heading hierarchy, canonical, OG/Twitter tags, JSON-LD `@graph`, `robots.txt`, `sitemap.xml`, icons/manifest, prerendered content, and zero leaked secrets. |
| `npm run test:regression` | Runs automated HTTP/API/security/caching/redirect regression checks against `server/index.js`. |
| `npm run lighthouse` | Runs 3 mobile Lighthouse passes against the built app and checks median Performance (`>=85`), SEO (`100`), Accessibility (`>=95`), and Best Practices (`>=95`). |
| `npm run generate:assets` | Re-generates optimized WebP assets, favicons, PWA manifest icons, and `public/og-image.png`. |

## Analytics & Consent

- Google Analytics 4 (`src/analytics.js`) **does not load** unless `VITE_GA_ID` is explicitly set at build time.
- When configured, `gtag.js` loads asynchronously **after** the `load` event with IP anonymization enabled (`anonymize_ip: true`).
- If you operate in a jurisdiction requiring prior cookie/analytics consent (e.g., GDPR / India DPDP compliance policies), set `window.__MS_ANALYTICS_CONSENT__ = false` until your consent banner obtains user opt-in, then invoke `initAnalytics()`.
- **Privacy safeguard:** Customer names, phone numbers, email addresses, and quote requirements are **never** sent to Google Analytics. Only anonymous `generate_lead` (after API HTTP `201`), `contact_whatsapp`, `contact_email`, and `contact_phone` events are tracked.

## Deployment Notes

- **Reverse proxy & HTTPS:** `server/index.js` sets `app.set('trust proxy', 1)` so `X-Forwarded-Proto` and `req.ip` work behind Nginx, Caddy, Cloudflare, or cloud load balancers. Canonical 301 redirects (`http→https`, `www↔non-www` matching `SITE_URL`, trailing/duplicate slash cleanup, `/index.html→/`) run in `NODE_ENV=production` when a non-placeholder `SITE_URL` is configured. `/healthz` (`GET /healthz`) is excluded from redirects for load-balancer health probes.
- **Unconfirmed business config:** All business contact details live in `src/siteConfig.js` for single-place updates. Product prices in `src/data/products.json` and the `4.2 / 126 reviews` summary are legacy unconfirmed data.
- **Persistence:** Enquiries are appended to `data/quotes.json`. For production traffic or ephemeral containers, mount persistent storage for `data/` or swap in SQLite/Postgres and configure automated backups.

## Before Launch Checklist

1. **Production domain confirmation:** Confirm the final live domain and set `SITE_URL` and `VITE_SITE_URL` to match identically.
2. **DNS configuration:** Point `A` / `AAAA` / `CNAME` records (both apex and `www`) to your production host.
3. **HTTPS certificate verification:** Verify valid TLS certificates for both apex and `www` and confirm `http://` redirects cleanly with HTTP `301` to the canonical `https://` origin.
4. **Business name & contact details confirmation:** Verify legal/display name, legacy name, Chikkadpally address, both phone numbers (`92465 91666`, `92914 99499`), WhatsApp number, and email (`msidcards@gmail.com`) in `src/siteConfig.js`.
5. **Product pricing verification:** Review and update all 42 legacy asking prices in `src/data/products.json` (and keep `server/products.json` synced).
6. **Customer review verification:** Verify or replace the legacy `4.2 / 126 reviews` text and buyer quotes in `src/App.jsx`.
7. **Google Search Console setup:** Add your domain property in Google Search Console and set `VITE_GSC_VERIFICATION` before building.
8. **Bing Webmaster Tools setup:** Add your site in Bing Webmaster Tools and set `VITE_BING_VERIFICATION` before building.
9. **Sitemap submission:** After deploying, submit `<SITE_URL>/sitemap.xml` in Google Search Console and Bing Webmaster Tools and verify `robots.txt` is reachable.
10. **Analytics & consent configuration:** Set `VITE_GA_ID` if GA4 tracking is desired and hook up any required consent banner to `window.__MS_ANALYTICS_CONSENT__`.
11. **Quote API security verification:** Set a strong random `ADMIN_TOKEN` on the server (never `change-me`, never `VITE_`-prefixed) and test `POST /api/quotes` + `GET /api/quotes` (`401` without token, `200` with token).
12. **Production environment variables:** Double-check `NODE_ENV=production`, `PORT`, `SITE_URL`, `VITE_SITE_URL`, and `ADMIN_TOKEN` in your hosting environment.
13. **Data persistence & backup strategy:** Mount a persistent volume for `data/quotes.json` (or migrate to a managed DB) and schedule regular backups.
14. **Mobile & desktop testing:** Test desktop (`hero.mp4` autoplay + Pause/Play control), mobile (no video download, menu drawer), catalogue search/filter, and quote dialog submission.
15. **Favicon & social sharing verification:** Test `og-image.png` and metadata in Meta Sharing Debugger / LinkedIn Post Inspector and check browser tabs/PWA install icons.
16. **Post-deployment Lighthouse audit:** Run Lighthouse mobile & desktop against the live HTTPS URL after DNS/CDN warm-up to verify real-deployment scores.
