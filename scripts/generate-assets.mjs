import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { siteConfig } from '../src/siteConfig.js';

const ROOT = process.cwd();
const SRC_ASSETS = path.join(ROOT, 'src/assets');
const PUBLIC = path.join(ROOT, 'public');

function buildIco(buffersAndSizes) {
  const count = buffersAndSizes.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  let offset = headerSize + count * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const dirs = [];
  const bodies = [];
  for (const { size, buf } of buffersAndSizes) {
    const dir = Buffer.alloc(dirEntrySize);
    dir.writeUInt8(size >= 256 ? 0 : size, 0);
    dir.writeUInt8(size >= 256 ? 0 : size, 1);
    dir.writeUInt8(0, 2);
    dir.writeUInt8(0, 3);
    dir.writeUInt16LE(1, 4);
    dir.writeUInt16LE(32, 6);
    dir.writeUInt32LE(buf.length, 8);
    dir.writeUInt32LE(offset, 12);
    offset += buf.length;
    dirs.push(dir);
    bodies.push(buf);
  }
  return Buffer.concat([header, ...dirs, ...bodies]);
}

async function optimizeSrcAssets() {
  // 1. Logo: convert high-res logo.png (1009x235) -> crisp 440x102 WebP (< 20 KB) + copy to public/logo.webp
  const logoPng = path.join(SRC_ASSETS, 'logo.png');
  const logoWebp = path.join(SRC_ASSETS, 'logo.webp');
  const logoSrc = fs.existsSync(logoPng) ? logoPng : logoWebp;
  if (fs.existsSync(logoSrc)) {
    const buf = await sharp(logoSrc)
      .resize(440, 102, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 92, alphaQuality: 100, effort: 6 })
      .toBuffer();
    fs.writeFileSync(logoWebp, buf);
    fs.writeFileSync(path.join(PUBLIC, 'logo.webp'), buf);
    if (fs.existsSync(logoPng)) fs.unlinkSync(logoPng);
    console.log(`logo.webp: ${buf.length} bytes (440x102)`);
  }

  // 2. Hero poster: convert hero.jpg -> hero.webp (720x720)
  const heroJpg = path.join(SRC_ASSETS, 'hero.jpg');
  const heroWebp = path.join(SRC_ASSETS, 'hero.webp');
  if (fs.existsSync(heroJpg)) {
    const buf = await sharp(heroJpg).webp({ quality: 82, effort: 6 }).toBuffer();
    fs.writeFileSync(heroWebp, buf);
    fs.unlinkSync(heroJpg);
    console.log(`hero.webp: ${buf.length} bytes (720x720)`);
  }

  // 3. Compress lanyard.webp (< 60 KB) and optimize other product WebPs without upscaling
  const webpTargets = [
    { file: 'lanyard.webp', quality: 76 },
    { file: 'dual.webp', quality: 80 },
    { file: 'holder.webp', quality: 80 },
    { file: 'fusing.webp', quality: 80 },
    { file: 'magnet.webp', quality: 80 },
  ];
  for (const { file, quality } of webpTargets) {
    const fp = path.join(SRC_ASSETS, file);
    if (!fs.existsSync(fp)) continue;
    const orig = fs.readFileSync(fp);
    const meta = await sharp(orig).metadata();
    const next = await sharp(orig).webp({ quality, effort: 6 }).toBuffer();
    if (next.length < orig.length) {
      fs.writeFileSync(fp, next);
      console.log(`${file}: ${orig.length} -> ${next.length} bytes (${meta.width}x${meta.height})`);
    } else {
      console.log(`${file}: kept ${orig.length} bytes (${meta.width}x${meta.height})`);
    }
  }
}

async function generateIconsAndManifest() {
  const srcIcon = path.join(PUBLIC, 'favicon.png');
  if (!fs.existsSync(srcIcon)) throw new Error('Missing public/favicon.png source icon');
  const iconBuf = fs.readFileSync(srcIcon);

  const fav16 = await sharp(iconBuf).resize(16, 16).png({ compressionLevel: 9 }).toBuffer();
  const fav32 = await sharp(iconBuf).resize(32, 32).png({ compressionLevel: 9 }).toBuffer();
  const fav48 = await sharp(iconBuf).resize(48, 48).png({ compressionLevel: 9 }).toBuffer();
  const icon192 = await sharp(iconBuf).resize(192, 192).png({ compressionLevel: 9 }).toBuffer();
  const icon512 = await sharp(iconBuf).resize(512, 512).png({ compressionLevel: 9 }).toBuffer();

  // Apple touch icon (180x180, cream #FFF9EC background)
  const appleLogo = await sharp(iconBuf).resize(140, 140).png().toBuffer();
  const apple = await sharp({
    create: { width: 180, height: 180, channels: 4, background: siteConfig.colors.cream },
  })
    .composite([{ input: appleLogo, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  // Maskable icon (512x512, cream #FFF9EC background, safe inner zone ~66%)
  const maskLogo = await sharp(iconBuf).resize(336, 336).png().toBuffer();
  const maskable = await sharp({
    create: { width: 512, height: 512, channels: 4, background: siteConfig.colors.cream },
  })
    .composite([{ input: maskLogo, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  fs.writeFileSync(path.join(PUBLIC, 'favicon-16x16.png'), fav16);
  fs.writeFileSync(path.join(PUBLIC, 'favicon-32x32.png'), fav32);
  fs.writeFileSync(path.join(PUBLIC, 'apple-touch-icon.png'), apple);
  fs.writeFileSync(path.join(PUBLIC, 'icon-192.png'), icon192);
  fs.writeFileSync(path.join(PUBLIC, 'icon-512.png'), icon512);
  fs.writeFileSync(path.join(PUBLIC, 'icon-maskable-512.png'), maskable);
  fs.writeFileSync(
    path.join(PUBLIC, 'favicon.ico'),
    buildIco([
      { size: 16, buf: fav16 },
      { size: 32, buf: fav32 },
      { size: 48, buf: fav48 },
    ])
  );

  const stale48 = path.join(PUBLIC, 'favicon-48.png');
  if (fs.existsSync(stale48)) fs.unlinkSync(stale48);

  const manifest = {
    name: siteConfig.brandName,
    short_name: siteConfig.shortName,
    description: siteConfig.description,
    start_url: '/',
    display: 'standalone',
    theme_color: siteConfig.colors.cherry,
    background_color: siteConfig.colors.cream,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  fs.writeFileSync(path.join(PUBLIC, 'site.webmanifest'), JSON.stringify(manifest, null, 2));
  console.log('Generated icons + site.webmanifest in public/');
}

async function generateOgImage() {
  const logoPath = path.join(SRC_ASSETS, 'logo.webp');
  const logoBuf = await sharp(logoPath).resize(340, null, { fit: 'inside' }).png().toBuffer();

  const svg = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#FFF9EC"/>
  <rect x="0" y="0" width="1200" height="18" fill="#B5122B"/>
  <rect x="0" y="612" width="1200" height="18" fill="#73152A"/>
  <rect x="76" y="196" width="640" height="86" rx="8" fill="#FFE49A" transform="rotate(-1.2 396 239)"/>
  <text x="80" y="266" font-family="Arial Black, Segoe UI, sans-serif" font-weight="900" font-size="76" fill="#B5122B" letter-spacing="-1">IDENTITY.</text>
  <text x="84" y="366" font-family="Arial Black, Segoe UI, sans-serif" font-weight="900" font-size="72" fill="#73152A" letter-spacing="-1">MADE TO SCALE.</text>
  <text x="80" y="446" font-family="Segoe UI, Arial, sans-serif" font-weight="600" font-size="28" fill="#73152A">ID cards · lanyards · holders · badges · machinery · Hyderabad</text>
  <rect x="80" y="492" width="430" height="52" rx="26" fill="#B5122B"/>
  <text x="295" y="526" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-weight="700" font-size="22" fill="#FFF9EC">Est. 2010 · Direct from Manufacturer</text>
</svg>`);

  const out = await sharp(svg)
    .composite([{ input: logoBuf, top: 68, left: 80 }])
    .png({ compressionLevel: 9, palette: true, quality: 90 })
    .toBuffer();

  const ogPath = path.join(PUBLIC, 'og-image.png');
  fs.writeFileSync(ogPath, out);
  console.log(`og-image.png: ${out.length} bytes (1200x630)`);
}

await optimizeSrcAssets();
await generateIconsAndManifest();
await generateOgImage();
