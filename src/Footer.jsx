import { Link, useLocation } from 'react-router-dom';
import { siteConfig } from './siteConfig';
import { trackContact } from './analytics';
import { productCats } from './Catalogue';
import { upshiftLogo, imgDims } from './assets';

export default function Footer({ onQuote, onPickCat }) {
  const onHome = useLocation().pathname === '/';
  const primaryPhone = siteConfig.phones[0];
  const secondaryPhone = siteConfig.phones[1];
  const upshiftDim = imgDims[upshiftLogo];

  const sectionLink = (hash, label) =>
    onHome ? <a href={'#' + hash}>{label}</a> : <Link to={'/#' + hash}>{label}</Link>;

  return (
    <footer id="contact">
      <div className="w">
        <h2 className="sr-only">Site links and contact information</h2>

        <div className="ft-grid">
          <nav aria-label="Products" className="ft-prod">
            <h3>Products</h3>
            <ul>
              {productCats.map((c) => (
                <li key={c}>
                  <a
                    href="#catalogue"
                    onClick={(e) => {
                      e.preventDefault();
                      onPickCat(c);
                    }}
                  >
                    {c}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Quick links">
            <h3>Quick links</h3>
            <ul>
              <li>
                <button type="button" onClick={onQuote}>
                  Request Bulk Quote
                </button>
              </li>
              <li>
                <a
                  href="#catalogue"
                  onClick={(e) => {
                    e.preventDefault();
                    onPickCat('All');
                  }}
                >
                  Full Catalogue
                </a>
              </li>
              <li>
                {sectionLink('popular', 'Popular Products')}
              </li>
            </ul>
          </nav>

          <nav aria-label="Company">
            <h3>Company</h3>
            <ul>
              <li>
                {sectionLink('about', 'About Us')}
              </li>
              <li>
                {sectionLink('industries', 'Who We Serve')}
              </li>
              <li>
                {sectionLink('reviews', 'Customer Reviews')}
              </li>
            </ul>
          </nav>

          <div className="ft-contact">
            <h3>Contact</h3>
            <address className="ft-addr">
              <ul>
                <li className="ft-crow">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5" />
                  </svg>
                  <span>{siteConfig.owner}</span>
                </li>
                <li className="ft-crow">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                  <div>
                    <span className="ft-alines">
                      {siteConfig.address.line1}
                      <br />
                      {siteConfig.address.line2}
                    </span>
                    <a
                      className="ft-dir"
                      href={siteConfig.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Get directions ↗
                    </a>
                  </div>
                </li>
                <li className="ft-crow">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
                  </svg>
                  <div className="ft-stack">
                    <a
                      href={`tel:${primaryPhone.e164}`}
                      onClick={() => trackContact('phone', 'footer_contact')}
                    >
                      +91 {primaryPhone.display}
                    </a>
                    <a
                      href={`tel:${secondaryPhone.e164}`}
                      onClick={() => trackContact('phone', 'footer_contact')}
                    >
                      +91 {secondaryPhone.display}
                    </a>
                  </div>
                </li>
                <li className="ft-crow">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                  <a
                    href={siteConfig.mailUrl}
                    onClick={() => trackContact('email', 'footer_contact')}
                  >
                    {siteConfig.email}
                  </a>
                </li>
                <li className="ft-crow">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9l-5.05.9" />
                    <path
                      fill="currentColor"
                      stroke="none"
                      d="M9.6 8.3c-.2-.4-.4-.4-.7-.4h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.3 0 1.4 1 2.7 1.2 2.9.1.2 2 3.1 4.9 4.2 2.4.9 2.9.8 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.1-1.4-.1-.1-.3-.2-.7-.4l-1.7-.8c-.2-.1-.4-.1-.6.1-.2.3-.7.9-.9 1-.2.2-.3.2-.6.1-.3-.2-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.7-1.6Z"
                    />
                  </svg>
                  <a
                    href={siteConfig.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackContact('whatsapp', 'footer_contact')}
                  >
                    Chat on WhatsApp
                  </a>
                </li>
              </ul>
            </address>
          </div>
        </div>

        <hr className="ft-rule" />

        <div className="ft-wordmark" aria-hidden="true">
          MS CARDS
        </div>

        <div className="ft-bot">
          <span>
            © {siteConfig.brandName} · Est. {siteConfig.foundingYear}, {siteConfig.address.locality} ·{' '}
            {siteConfig.brands[0]} &amp; {siteConfig.brands[1]}
          </span>
          <div className="up">
            <span>Designed &amp; Developed by</span>
            <img
              src={upshiftLogo}
              alt="UpShift"
              width={upshiftDim.w}
              height={upshiftDim.h}
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
