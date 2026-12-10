import { useState, useMemo } from 'react';
import products from './data/products.json';
import { productImg, productAlt } from './assets';

export const price = (p) => (p.price == null ? 'Request quote' : '₹' + p.price);
export const productCats = [...new Set(products.map((p) => p.category))];
const cats = ['All', ...productCats];

export default function Catalogue({ onAdd, cat, setCat, addedId, addedKey }) {
  const [s, setS] = useState('');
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
          <div className="chips" role="group" aria-label="Filter by category">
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
        </div>
        <p className="note">
          INR per piece. Historical asking prices — not confirmed current quotations.
        </p>
        <div className="g" aria-live="polite">
          {list.length ? (
            list.map((p) => {
              const src = productImg(p);
              return (
                <article className="card" key={p.id}>
                  <img
                    loading="lazy"
                    decoding="async"
                    src={src}
                    width={623}
                    height={623}
                    alt={productAlt(p)}
                  />
                  <div className="i">
                    <small>{p.category}</small>
                    <h3>{p.name}</h3>
                    <div className="pr">
                      {price(p)}
                      {p.price != null && <i> / piece</i>}
                    </div>
                    <button
                      key={addedId === p.id ? `${p.id}-${addedKey}` : p.id}
                      type="button"
                      className={`btn o sm${addedId === p.id ? ' btn-added' : ''}`}
                      onClick={() => onAdd(p.id)}
                    >
                      {addedId === p.id ? (
                        <>
                          <svg className="chk-ic" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                            <path pathLength="1" d="M3 8.5l3.2 3.2L13 4.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          Added to quote cart
                        </>
                      ) : (
                        'Add to quote'
                      )}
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
