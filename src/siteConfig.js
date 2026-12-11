/**
 * Central unconfirmed business & site configuration.
 * Keep all business contact details here (no secrets or API tokens).
 */
export const DEFAULT_SITE_URL = 'https://example.com';

export function normalizeSiteUrl(raw) {
  const s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return DEFAULT_SITE_URL;
  const withScheme = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    return u.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function isPlaceholderUrl(url) {
  try {
    const host = new URL(normalizeSiteUrl(url)).hostname.toLowerCase();
    return host === 'example.com' || host === 'www.example.com';
  } catch {
    return true;
  }
}

export const siteConfig = {
  brandName: 'MS ID Cards',
  shortName: 'MS Cards',
  logoText: 'MSCARDS',
  legacyName: 'Mani Sai ID Solutions',
  owner: 'Srinivasulu Namala',
  foundingYear: '2010',
  tagline: 'Identity. Made to scale.',
  title: 'MS ID Cards Hyderabad — Bulk ID Cards, Lanyards & Machines',
  description:
    'MS ID Cards, Hyderabad: bulk manufacturer of ID cards, lanyards, holders, badges, raw materials & machinery since 2010.',
  lang: 'en-IN',
  locale: 'en_IN',
  colors: {
    cherry: '#B5122B',
    butter: '#FFE49A',
    cream: '#FFF9EC',
    burgundy: '#73152A',
  },
  address: {
    street: '3rd Floor, Beside SBI Bank, Chikkadpally',
    locality: 'Hyderabad',
    region: 'Telangana',
    postalCode: '500020',
    country: 'IN',
    line1: '3rd Floor, Beside SBI Bank,',
    line2: 'Chikkadpally, Hyderabad 500020',
    full: '3rd Floor, Beside SBI Bank, Chikkadpally, Hyderabad 500020',
  },
  phones: [
    { display: '92465 91666', e164: '+919246591666' },
    { display: '92914 99499', e164: '+919291499499' },
  ],
  email: 'msidcards@gmail.com',
  whatsappNumber: '919246591666',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=3rd+Floor+Beside+SBI+Bank+Chikkadpally+Hyderabad+500020',
  mailUrl: 'mailto:msidcards@gmail.com?subject=Bulk%20ID%20Card%20Enquiry',
  whatsappUrl:
    'https://wa.me/919246591666?text=Hello%20MS%20ID%20Cards%2C%20I%20would%20like%20to%20enquire%20about%20a%20bulk%20order.',
  brands: ['Jayams', 'Sona'],
  routes: ['/', '/reviews'],
};
