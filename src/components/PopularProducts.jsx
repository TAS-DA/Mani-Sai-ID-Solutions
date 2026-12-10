import { useEffect, useRef, useState } from "react";
import { productImg, productAlt } from "../assets";
import "./PopularProducts.css";

const fmt = (p) =>
  p.price == null ? null : "₹" + Number(p.price).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
const CheckIcon = () => (
  <svg className="chk-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path pathLength="1" d="M3 8.5l3.2 3.2L13 4.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function PopularProducts({ items, total, onAdd, addedAnim }) {
  const grid = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const check = () => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight + 80 && r.bottom > -80) {
        setSeen(true);
        return true;
      }
      return false;
    };
    if (check()) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting || check()) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0, rootMargin: "120px 0px" }
    );
    io.observe(el);
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", check);
    };
  }, []);

  return (
    <section id="popular" className="pp" aria-labelledby="pp-title">
      <div className="w">
        <div className="pp-head">
          <div className="pp-eyebrow">Popular products</div>
          <h2 id="pp-title">Start with the essentials</h2>
          <div className="pp-sub">
            <p>Four of our most-requested lines. Prices are per piece, from the legacy listing.</p>
            <a className="pp-link" href="#catalogue">
              Browse all {total} products <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <div className={"pp-grid" + (seen ? " in" : "")} ref={grid}>
          {items.map((p, i) => {
            const added = addedAnim?.id === p.id;
            const price = fmt(p);
            return (
              <article className="pp-card" key={p.id} style={{ transitionDelay: `${i * 70}ms` }}>
                <div className="pp-media">
                  <img
                    loading="lazy"
                    decoding="async"
                    src={productImg(p)}
                    width={623}
                    height={623}
                    alt={productAlt(p)}
                  />
                  <span className="pp-rank" aria-hidden="true">0{i + 1}</span>
                  <span className="pp-cat">{p.category}</span>
                </div>

                <div className="pp-body">
                  <h3>{p.name}</h3>
                  <div className="pp-price">
                    {price ? (
                      <>
                        <b>{price}</b>
                        <span>per piece</span>
                      </>
                    ) : (
                      <b className="pp-rq">Request quote</b>
                    )}
                  </div>
                  <button
                    key={added ? `${p.id}-${addedAnim.key}` : p.id}
                    type="button"
                    className={"pp-add" + (added ? " is-added" : "")}
                    onClick={() => onAdd(p.id)}
                    aria-label={`Add ${p.name} to quote`}
                  >
                    {added ? <CheckIcon /> : <PlusIcon />}
                    {added ? "Added to quote" : "Add to quote"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="pp-strip">
          <div>
            <b>Need something else?</b>
            <span>Explore all {total} products across ID cards, lanyards, holders, badges, raw materials and machines.</span>
          </div>
          <a href="#catalogue">View full catalogue <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>
  );
}
