import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ReviewCard from "./ReviewCard";
import { REVIEWS, REVIEW_SUMMARY } from "../data/reviews";
import { getFeatured } from "../lib/reviews";
import "./ReviewsBento.css";

const YEARS = new Date().getFullYear() - 2010;
const STATS = {
  years:  { tone: "red",    to: YEARS, suffix: "+", decimals: 0, label: "Manufacturing identity products in Hyderabad since 2010", caption: "Years of experience" },
  count:  { tone: "wine",   to: REVIEW_SUMMARY.count, suffix: "", decimals: 0, label: "Customer ratings and reviews collected on our testimonial page", caption: "Customer reviews" },
  rating: { tone: "butter", to: REVIEW_SUMMARY.average, suffix: "", decimals: 1, label: "Average rating given by our customers, out of 5", caption: "Average rating" },
};
/* grid order: wide + small, small x3, wide + small. Spans are out of 12 columns. */
const LAYOUT = [
  { k: "f0", span: 8 }, { k: "years", span: 4 },
  { k: "f1", span: 4 }, { k: "count", span: 4 }, { k: "f2", span: 4 },
  { k: "f3", span: 8 }, { k: "rating", span: 4 },
];
const TONES = ["red", "wine", "gold", "red"];

function useCountUp(to, run, decimals = 0, ms = 1500) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(to); return; }
    let raf, t0;
    const tick = (t) => {
      t0 = t0 ?? t; const p = Math.min(1, (t - t0) / ms);
      setV(to * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [run, to, ms]);
  return v.toFixed(decimals);
}

function Stat({ s, run }) {
  const n = useCountUp(s.to, run, s.decimals);
  return (
    <>
      <p className="rb-label">{s.label}</p>
      <div className="rb-big"><b>{n}{s.suffix}</b><span>{s.caption}</span></div>
    </>
  );
}

export default function ReviewsBento({ id = "reviews", allReviewsHref = "/reviews" }) {
  const grid = useRef(null);
  const [seen, setSeen] = useState(false);
  const featured = useMemo(() => getFeatured(REVIEWS, 4), []);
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

  let fi = 0;
  return (
    <section className="rb" id={id} aria-labelledby="rb-title">
      <div className="rb-head">
        <div className="rb-eyebrow">Reviews</div>
        <h2 id="rb-title">What Our Clients Say</h2>
      </div>
      <div className={"rb-grid" + (seen ? " in" : "")} ref={grid}>
        {LAYOUT.map((c, i) => {
          const common = { "--span": c.span, transitionDelay: `${i * 55}ms` };
          if (STATS[c.k]) {
            const s = STATS[c.k];
            return <article key={c.k} className={`rb-card rb-stat tone-${s.tone}`} style={common}><Stat s={s} run={seen} /></article>;
          }
          const r = featured[fi++]; if (!r) return null;
          return <ReviewCard key={c.k} r={r} tone={TONES[fi - 1]} className="rb-card" style={common} showDate={false} />;
        })}
      </div>
      <div className="rb-more">
        <Link className="rb-btn" to={allReviewsHref}>Explore more reviews <span aria-hidden="true">→</span></Link>
        <p>See every customer review, ratings and satisfaction scores.</p>
      </div>
    </section>
  );
}
