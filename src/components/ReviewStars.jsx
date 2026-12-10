import "./ReviewCard.css";

/** value can be fractional (4.2). Renders nothing if value is missing. */
export default function ReviewStars({ value, size = 18 }) {
  if (!value) return null;
  const pct = (Math.max(0, Math.min(5, value)) / 5) * 100;
  return (
    <span className="rs" style={{ fontSize: size }} role="img" aria-label={`${value} out of 5 stars`}>
      <span className="rs-bg" aria-hidden="true">★★★★★</span>
      <span className="rs-fg" aria-hidden="true" style={{ width: pct + "%" }}>★★★★★</span>
    </span>
  );
}
