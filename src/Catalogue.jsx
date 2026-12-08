import { useState, useMemo } from 'react';
import products from './data/products.json';
import { catImg, catAlt, imgDims } from './assets';

export const price = (p) => (p.price == null ? 'Request quote' : '₹' + p.price);
export const productCats = [...new Set(products.map((p) => p.category))];
const cats = ['All', ...productCats];

export default function Catalogue({ onAdd, cat, setCat }) {
  const [s, setS] = useState('');
  const [added, setAdded] = useState(null);
  const list = useMemo(
    () =>
      products.filter(
        (p) =>
          (cat === 'All' || p.category === cat) &&
          p.name.toLowerCase().includes(s.toLowerCase())
      ),
    [cat, s]
  );

  return (
    <section id="catalogue" style={{ background: '#fff', borderBlock: '1px solid var(--ln)' }}>
      <div className="w">
        <div className="hd">
          <div>
            <div className="eb">Full catalogue</div>
            <h2>Everything identity</h2>
          </div>
          <p>Add items to your quote basket and send one bulk enquiry.</p>
        </div>
        <div className="tl">
          <input
            type="search"
            value={s}
            onChange={(e) => setS(e.target.value)}
            placeholder="Search products…"
            aria-label="Search products"
          />
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={c === cat}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <p className="note">
          INR per piece. Historical asking prices — not confirmed current quotations. Images are illustrative.
        </p>
        <div className="g" aria-live="polite">
          {list.length ? (
            list.map((p) => {
              const src = catImg[p.category];
              const d = imgDims[src];
              return (
                <article className="card" key={p.id}>
                  <img
                    loading="lazy"
                    decoding="async"
                    src={src}
                    width={d.w}
                    height={d.h}
                    alt={catAlt[p.category] || p.category}
                  />
                  <div className="i">
                    <small>{p.category}</small>
                    <h3>{p.name}</h3>
                    <div className="pr">
                      {price(p)}
                      {p.price != null && <i> / piece</i>}
                    </div>
                    <button
                      type="button"
                      className="btn o sm"
                      onClick={() => {
                        onAdd(p.id);
                        setAdded(p.id);
                      }}
                    >
                      {added === p.id ? 'Added ✓' : 'Add to quote'}
                    </button>
                  </div>
                </article>
              );
            })
          ) : (
            <p>No products match your search.</p>
          )}
        </div>
      </div>
    </section>
  );
}
