/**
 * Optional Google Analytics 4 loader & privacy-safe event tracking.
 * Loads only when VITE_GA_ID is set, after window load, and never transmits PII.
 */
const GA_ID = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env.VITE_GA_ID || '').trim() : '';

let initialized = false;
const sentLeadIds = new Set();
const lastContactAt = new Map();

function hasConsent() {
  if (typeof window === 'undefined') return false;
  return window.__MS_ANALYTICS_CONSENT__ !== false;
}

function gtag(...args) {
  if (typeof window === 'undefined' || !GA_ID || !hasConsent()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(args);
}

export function initAnalytics() {
  if (typeof window === 'undefined' || !GA_ID || initialized || !hasConsent()) return;
  initialized = true;

  const loadScript = () => {
    if (!hasConsent() || document.querySelector(`script[data-ga-id="${GA_ID}"]`)) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });

    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    s.dataset.gaId = GA_ID;
    document.head.appendChild(s);
  };

  if (document.readyState === 'complete') {
    setTimeout(loadScript, 0);
  } else {
    window.addEventListener('load', loadScript, { once: true });
  }
}

export function trackLead(quoteId, itemCount = 0) {
  if (!GA_ID || !hasConsent()) return;
  const key = String(quoteId || 'default');
  if (sentLeadIds.has(key)) return;
  sentLeadIds.add(key);
  gtag('event', 'generate_lead', {
    event_category: 'quote',
    item_count: Number(itemCount) || 0,
  });
}

const CONTACT_EVENTS = {
  whatsapp: 'contact_whatsapp',
  email: 'contact_email',
  phone: 'contact_phone',
};

export function trackContact(channel, location = 'site') {
  if (!GA_ID || !hasConsent()) return;
  const eventName = CONTACT_EVENTS[channel];
  if (!eventName) return;
  const now = Date.now();
  const key = `${eventName}:${location}`;
  if (now - (lastContactAt.get(key) || 0) < 1000) return;
  lastContactAt.set(key, now);
  gtag('event', eventName, {
    event_category: 'contact',
    contact_location: location,
  });
}
