import ReviewStars from "./ReviewStars";
import { formatDate, initial } from "../lib/reviews";
import "./ReviewCard.css";

export default function ReviewCard({ r, tone = "red", className = "", style, showDate = true }) {
  const sub = r.product && r.place ? `${r.product} · ${r.place}` : r.product || r.place;
  return (
    <article className={`rc tone-${tone} ${className}`} style={style}>
      {(r.rating || showDate) && (
        <div className="rc-top">
          {r.rating ? <ReviewStars value={r.rating} /> : <span className="rc-chip">Customer review</span>}
          {showDate && <time dateTime={r.date}>{formatDate(r.date)}</time>}
        </div>
      )}
      {r.text && <p className="rc-quote">{r.text}</p>}
      {r.reply && showDate && (
        <div className="rc-reply">
          <span>Reply from MSCARDS · {formatDate(r.reply.date)}</span>
          <p>{r.reply.text}</p>
        </div>
      )}
      <footer className="rc-who">
        <span className="rc-av" aria-hidden="true">{initial(r.name)}</span>
        <span>
          <strong>{r.name}</strong>
          {sub && <em>{sub}</em>}
        </span>
      </footer>
    </article>
  );
}
