import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ReviewCard from "../components/ReviewCard";
import ReviewStars from "../components/ReviewStars";
import { REVIEWS, REVIEW_SUMMARY as S } from "../data/reviews";
import { groupOf } from "../lib/reviews";
import { siteConfig } from "../siteConfig";
import "./ReviewsPage.css";

const PAGE = 12;
const TONES = ["red", "wine", "gold"];

function Ring({ label, pct, run }) {
  const R = 34, C = 2 * Math.PI * R;
  return (
    <div className="rp-ring">
      <svg viewBox="0 0 80 80" role="img" aria-label={`${label} ${pct}%`}>
        <circle cx="40" cy="40" r={R} className="rp-ring-bg" />
        <circle cx="40" cy="40" r={R} className="rp-ring-fg" strokeDasharray={C}
          strokeDashoffset={run ? C * (1 - pct / 100) : C} transform="rotate(-90 40 40)" />
        <text x="40" y="45" textAnchor="middle">{pct}%</text>
      </svg>
      <span>{label}</span>
    </div>
  );
}

export default function ReviewsPage({ homeHref = "/", quoteHref = "/#catalogue" }) {
  const [sort, setSort] = useState("new");
  const [group, setGroup] = useState("All");
  const [shown, setShown] = useState(PAGE);
  const [run, setRun] = useState(false);
  const hasRatings = REVIEWS.some((r) => r.rating);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Customer Reviews | MSCARDS";
    let meta = document.querySelector('meta[name="description"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    const prevDesc = meta.getAttribute("content") ?? siteConfig.description;
    meta.setAttribute("content", "Ratings and reviews from MSCARDS customers");
    window.scrollTo(0, 0);
    const t = setTimeout(() => setRun(true), 150);
    return () => {
      clearTimeout(t);
      document.title = prevTitle || siteConfig.title;
      if (created) meta.remove();
      else meta.setAttribute("content", prevDesc);
    };
  }, []);

  const groups = useMemo(() => ["All", ...Array.from(new Set(REVIEWS.map((r) => groupOf(r.product))))], []);
  const list = useMemo(() => {
    const l = REVIEWS.filter((r) => group === "All" || groupOf(r.product) === group);
    const by = {
      new: (a, b) => b.date.localeCompare(a.date),
      old: (a, b) => a.date.localeCompare(b.date),
      high: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.date.localeCompare(a.date),
      low: (a, b) => (a.rating ?? 9) - (b.rating ?? 9) || b.date.localeCompare(a.date),
    }[sort];
    return [...l].sort(by);
  }, [sort, group]);

  return (
    <main className="rp">
      <header className="rp-head">
        <Link className="rp-back" to={homeHref}>← Back to home</Link>
        <div className="rp-eyebrow">Reviews</div>
        <h1>Customer Reviews</h1>
        <p>Ratings and reviews from customers who ordered from us.</p>
      </header>

      <section className="rp-sum" aria-label="Ratings summary">
        <div className="rp-avg">
          <div className="rp-avg-n"><b>{S.average}</b><span>/ 5</span></div>
          <ReviewStars value={S.average} size={30} />
          <p>{S.count} reviews</p>
        </div>
        <ul className="rp-bars" aria-label="Rating distribution">
          {S.distribution.map((d) => (
            <li key={d.stars}>
              <span>{d.stars} Star</span>
              <i><b style={{ width: run ? d.pct + "%" : 0 }} /></i>
              <em>{d.pct}%</em>
            </li>
          ))}
        </ul>
        <div className="rp-sat">
          <h2>User Satisfaction</h2>
          <div className="rp-rings">{S.satisfaction.map((s) => <Ring key={s.label} run={run} {...s} />)}</div>
        </div>
      </section>

      <section className="rp-list" aria-label="All reviews">
        <div className="rp-tools">
          <div className="rp-chips" role="group" aria-label="Filter by product type">
            {groups.map((g) => (
              <button key={g} type="button" className={"rp-chip" + (g === group ? " on" : "")} aria-pressed={g === group}
                onClick={() => { setGroup(g); setShown(PAGE); }}>{g}</button>
            ))}
          </div>
          <label className="rp-sort">Sort by
            <select value={sort} onChange={(e) => { setSort(e.target.value); setShown(PAGE); }}>
              <option value="new">Newest first</option>
              <option value="old">Oldest first</option>
              {hasRatings && <option value="high">Highest rated</option>}
              {hasRatings && <option value="low">Lowest rated</option>}
            </select>
          </label>
        </div>
        <p className="rp-count" aria-live="polite">Showing {Math.min(shown, list.length)} of {list.length} reviews</p>

        <div className="rp-grid">
          {list.slice(0, shown).map((r, i) => <ReviewCard key={r.id} r={r} tone={TONES[i % 3]} />)}
        </div>
        {shown < list.length && (
          <div className="rp-morewrap"><button type="button" className="rp-more" onClick={() => setShown((n) => n + PAGE)}>Show more reviews</button></div>
        )}
      </section>

      <section className="rp-cta">
        <h2>Ready to order?</h2>
        <p>ID cards, lanyards, holders, badges, raw materials and machines, direct from the manufacturer.</p>
        <Link to={quoteHref}>Browse the catalogue →</Link>
      </section>
    </main>
  );
}
