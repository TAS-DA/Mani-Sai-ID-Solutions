import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import products from './data/products.json';
import { logo, upshiftLogo, imgDims } from './assets';
import { siteConfig } from './siteConfig';
import Catalogue from './Catalogue';
import QuoteDialog from './QuoteDialog';
import HeroSlider from './components/HeroSlider';
import ReviewsBento from './components/ReviewsBento';
import PopularProducts from './components/PopularProducts';
import ReviewsPage from './pages/ReviewsPage';
import Footer from './Footer';

const HangingCard = lazy(() => import('./components/HangingCard'));

const nav = [
  ['catalogue', 'Catalogue'],
  ['industries', 'Industries'],
  ['machinery', 'Machinery'],
  ['about', 'About'],
  ['reviews', 'Reviews'],
  ['contact', 'Contact'],
];
const seg = [
  ['Schools & colleges', 'Student ID cards, holders and lanyards, produced in bulk.'],
  ['Organisations', 'Corporate, hospital and event identity with custom printing.'],
  ['Printers', 'Raw materials, PVC sheets and machines for your own production.'],
  ['Distributors', 'Direct-from-manufacturer supply for repeat orders.'],
];
const steps = [
  ['Manufacturing', 'In-house production'],
  ['R&D', 'Product development'],
  ['Inspection', 'Quality testing'],
  ['Packaging', 'Warehousing'],
  ['Transport', 'Distribution by road'],
];
const cloud = ['ID cards', 'Lanyards', 'Card holders', 'Badges', 'Raw materials', 'Machinery'];
const featured = ['College ID Card', 'ID Card Lanyard', 'Crystal ID Card Holder', 'ID Card Fusing Machine'].map(
  (n) => products.find((p) => p.name === n)
);

export default function App() {
  const [basket, setBasket] = useState([]);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [cat, setCat] = useState('All');
  const [mounted, setMounted] = useState(false);
  const [addedAnim, setAddedAnim] = useState(null);
  const [basketBump, setBasketBump] = useState(false);
  const addTimer = useRef(null);
  const bumpTimer = useRef(null);
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const onHome = pathname === '/';

  useEffect(() => {
    setMounted(true);
    return () => {
      if (addTimer.current) clearTimeout(addTimer.current);
      if (bumpTimer.current) clearTimeout(bumpTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    }, 30);
    return () => clearTimeout(t);
  }, [pathname, hash]);

  const add = (id) => {
    const already = basket.some((x) => x.id === id);
    const nextCount = already ? basket.length : basket.length + 1;
    if (!already) setBasket((b) => [...b, { id, qty: 100 }]);
    const prod = products.find((p) => p.id === id);
    setAddedAnim({
      id,
      name: prod?.name || 'Product',
      count: nextCount,
      already,
      key: Date.now() + Math.random(),
    });
    setBasketBump(false);
    requestAnimationFrame(() => setBasketBump(true));
    if (addTimer.current) clearTimeout(addTimer.current);
    if (bumpTimer.current) clearTimeout(bumpTimer.current);
    addTimer.current = setTimeout(() => setAddedAnim(null), 2600);
    bumpTimer.current = setTimeout(() => setBasketBump(false), 650);
  };
  const q = () => {
    setAddedAnim(null);
    setOpen(true);
  };
  const pickCat = (c) => {
    setCat(c);
    if (!onHome) {
      navigate('/#catalogue');
    } else if (typeof document !== 'undefined') {
      document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const logoDim = imgDims[logo];
  const upshiftDim = imgDims[upshiftLogo];

  return (
    <>
      <div className="top">
        <div className="w top-in">
          <span>
            Est. {siteConfig.foundingYear} · {siteConfig.address.locality} · Bulk production &amp; custom orders for
            schools, offices, events and resellers
          </span>
          <span className="up top-up">
            <span>Designed &amp; Developed by</span>
            <img
              src={upshiftLogo}
              alt="UpShift"
              width={upshiftDim.w}
              height={upshiftDim.h}
              loading="eager"
              decoding="async"
            />
          </span>
        </div>
      </div>
      <header>
        <div className="w">
          {onHome ? (
            <a href="#top" aria-label={`${siteConfig.brandName} home`}>
              <img src={logo} alt={siteConfig.logoText} width={logoDim.w} height={logoDim.h} decoding="async" />
            </a>
          ) : (
            <Link to="/" aria-label={`${siteConfig.brandName} home`}>
              <img src={logo} alt={siteConfig.logoText} width={logoDim.w} height={logoDim.h} decoding="async" />
            </Link>
          )}
          <button
            type="button"
            className="menu"
            aria-expanded={menu}
            aria-controls="nav"
            onClick={() => setMenu(!menu)}
          >
            Menu
          </button>
          <nav
            id="nav"
            aria-label="Primary"
            className={menu ? 'open' : ''}
            onClick={() => setMenu(false)}
          >
            {nav.map(([h, l]) =>
              onHome || h === 'contact' ? (
                <a key={h} href={'#' + h}>
                  {l}
                </a>
              ) : (
                <Link key={h} to={'/#' + h}>
                  {l}
                </Link>
              )
            )}
          </nav>
          <button
            type="button"
            className={`btn sm${basketBump ? ' basket-bump' : ''}`}
            onClick={q}
          >
            Quote basket ({basket.length})
          </button>
        </div>
      </header>
      <Routes>
        <Route
          path="/"
          element={
            <main id="top">
        <HeroSlider />
        <div className="mq" aria-hidden="true">
          <div>
            {[...cloud, ...cloud, ...cloud, ...cloud].map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>
        </div>
        <PopularProducts items={featured} total={products.length} onAdd={add} addedAnim={addedAnim} />
        <Catalogue onAdd={add} cat={cat} setCat={setCat} addedId={addedAnim?.id} addedKey={addedAnim?.key} />
        <section className="dk" id="industries" style={{ position: 'relative', overflow: 'hidden' }}>
          <div className="w" style={{ position: 'relative', zIndex: 1 }}>
            <div className="eb">Who we serve</div>
            <h2 style={{ marginBottom: 40 }}>
              Made for every
              <br />
              identity need
            </h2>
            <div className="seg">
              {seg.map(([h, p], i) => (
                <article key={h}>
                  <b>0{i + 1}</b>
                  <h3>{h}</h3>
                  <p>{p}</p>
                </article>
              ))}
            </div>
          </div>
          {mounted && (
            <Suspense fallback={null}>
              <HangingCard anchorFrac={0.74} />
            </Suspense>
          )}
        </section>
        <ReviewsBento />
        <section id="machinery">
          <div className="w mach">
            <div className="pic">
              <img
                src="/Products-img/machinery/id-card-fusing-machine.webp"
                width={623}
                height={623}
                alt="ID card fusing machine with digital displays"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div>
              <div className="eb">Raw materials &amp; machinery</div>
              <h2>Produce your own cards</h2>
              <p style={{ marginTop: 20 }}>
                Fusing machines, lanyard printing machines, punching and badge machines, PVC sheets and
                button-badge materials.
              </p>
              <div className="sp">
                <div>
                  <b>100</b>cards per batch*
                </div>
                <div>
                  <b>30–40</b>minutes*
                </div>
                <div>
                  <b>75 kg</b>net weight*
                </div>
              </div>
              <p className="note">*Fusing machine poster specs; confirm per model at quotation.</p>
              <button type="button" className="btn" onClick={q}>
                Ask about machines →
              </button>
            </div>
          </div>
        </section>
        <section className="dk" id="about">
          <div className="w">
            <div className="eb">How we work</div>
            <h2>
              From raw material
              <br />
              to finished card
            </h2>
            <div className="pt">
              {steps.map(([h, p], i) => (
                <div key={h}>
                  <i>{i + 1}</i>
                  <h3>{h}</h3>
                  <p>{p}</p>
                </div>
              ))}
            </div>
            <p style={{ maxWidth: '68ch', marginTop: 56, opacity: 0.9 }}>
              Established in {siteConfig.foundingYear} in {siteConfig.address.locality} (legacy name{' '}
              {siteConfig.legacyName}), {siteConfig.brandName} manufactures and supplies identity products
              with bulk production and customisation. We deal in the {siteConfig.brands[0]} and{' '}
              {siteConfig.brands[1]} brands.
            </p>
          </div>
        </section>
      </main>
          }
        />
        <Route path="/reviews" element={<ReviewsPage />} />
      </Routes>
      <Footer onQuote={q} onPickCat={pickCat} />
      <QuoteDialog open={open} onClose={() => setOpen(false)} basket={basket} setBasket={setBasket} />
      {addedAnim && (
        <div key={addedAnim.key} className="qtoast" role="status" aria-live="polite">
          <span className="qtoast-ic" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path pathLength="1" d="M4 9.5l3.3 3.3L14 5.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="qtoast-txt">
            <b>{addedAnim.already ? 'Already in quote cart' : 'Added to quote cart'}</b>
            <span>
              {addedAnim.name} · {addedAnim.count} {addedAnim.count === 1 ? 'item' : 'items'}
            </span>
          </div>
          <button type="button" className="qtoast-go" onClick={q}>
            View quote →
          </button>
          <span className="qtoast-bar" aria-hidden="true" />
        </div>
      )}
    </>
  );
}
