import { useState } from 'react';
import products from './data/products.json';
import { logo, fus, catImg, catAlt, imgDims } from './assets';
import { siteConfig } from './siteConfig';
import Catalogue, { price } from './Catalogue';
import QuoteDialog from './QuoteDialog';
import HeroSwing from './components/HeroSwing';
import Footer from './Footer';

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
const reviews = [
  ['good support to purchase the product', 'Sasi, Chennai', 'Plastic Card Holder · Dec 2024'],
  ['supur quality and best price', 'Srinu, Hyderabad', 'ID Card Holder · Sep 2023'],
  ['they Offer Best price Good quality', 'Varha Mahalaxmi Naidu, Visakhapatnam', 'PVC ID Card · Dec 2021'],
  ['Great service', 'Akhil Sahay, Karimnagar', 'Dec 2021'],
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

  const add = (id) => setBasket((b) => (b.some((x) => x.id === id) ? b : [...b, { id, qty: 100 }]));
  const q = () => setOpen(true);
  const pickCat = (c) => {
    setCat(c);
    if (typeof document !== 'undefined') {
      document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const logoDim = imgDims[logo];
  const fusDim = imgDims[fus];

  return (
    <>
      <div className="top">
        Est. {siteConfig.foundingYear} · {siteConfig.address.locality} · Bulk production &amp; custom orders for
        schools, offices, events and resellers
      </div>
      <header>
        <div className="w">
          <a href="#top" aria-label={`${siteConfig.brandName} home`}>
            <img src={logo} alt={siteConfig.logoText} width={logoDim.w} height={logoDim.h} decoding="async" />
          </a>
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
            {nav.map(([h, l]) => (
              <a key={h} href={'#' + h}>
                {l}
              </a>
            ))}
          </nav>
          <button type="button" className="btn sm" onClick={q}>
            Quote basket ({basket.length})
          </button>
        </div>
      </header>
      <main id="top">
        <HeroSwing navSelector="header" />
        <div className="mq" aria-hidden="true">
          <div>
            {[...cloud, ...cloud].map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>
        </div>
        <section id="popular">
          <div className="w">
            <div className="hd">
              <div>
                <div className="eb">Popular products</div>
                <h2>Start with the essentials</h2>
              </div>
              <p>Four of our most-requested lines. Prices are per piece, from the legacy listing.</p>
            </div>
            <div className="feat">
              {featured.map((p) => {
                const src = catImg[p.category];
                const d = imgDims[src];
                return (
                  <article className="fc" key={p.id}>
                    <img
                      loading="lazy"
                      decoding="async"
                      src={src}
                      width={d.w}
                      height={d.h}
                      alt={catAlt[p.category] || p.category}
                    />
                    <div>
                      <small>{p.category}</small>
                      <h3>{p.name}</h3>
                      <div className="p">
                        {price(p)}
                        <small style={{ font: '400 12px Inter' }}> /pc</small>
                      </div>
                      <button
                        type="button"
                        className="btn sm y"
                        style={{ marginTop: 14 }}
                        onClick={() => add(p.id)}
                      >
                        Add to quote
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
        <Catalogue onAdd={add} cat={cat} setCat={setCat} />
        <section className="dk" id="industries">
          <div className="w">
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
        </section>
        <section id="machinery">
          <div className="w mach">
            <div className="pic">
              <img
                src={fus}
                width={fusDim.w}
                height={fusDim.h}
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
        <section id="reviews">
          <div className="w">
            <div className="eb">Customer voices</div>
            <h2 style={{ marginBottom: 40 }}>What buyers say</h2>
            <div className="rv">
              <div className="score">
                <b>4.2</b>
                <div className="d" style={{ fontSize: 13, marginTop: 8 }}>
                  out of 5 · 126 reviews
                </div>
                <p>Rating displayed on the legacy supplier listing; not independently verified.</p>
              </div>
              <div className="rg">
                {reviews.map(([t, n, s]) => (
                  <article key={n}>
                    {t}
                    <b>{n}</b>
                    <small>{s}</small>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer onQuote={q} onPickCat={pickCat} />
      <QuoteDialog open={open} onClose={() => setOpen(false)} basket={basket} setBasket={setBasket} />
    </>
  );
}
