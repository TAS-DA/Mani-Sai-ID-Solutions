export const formatDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const initial = (name) => (name || "?").trim()[0].toUpperCase();

/* groups used for the filter chips on the full reviews page */
export function groupOf(product) {
  const p = (product || "").toLowerCase();
  if (/printing/.test(p)) return "Printing";
  if (/lanyard/.test(p)) return "Lanyards";
  if (/machine/.test(p)) return "Machinery";
  if (/holder|clip|accessor|yoyo|yo-yo/.test(p)) return "Holders & accessories";
  if (/badge/.test(p)) return "Badges";
  if (/card|chip/.test(p)) return "ID & other cards";
  return "Other";
}

/**
 * Reviews for the home page. Never guesses sentiment:
 *  - rated reviews: only 4 stars or more
 *  - unrated reviews: only those WITHOUT written text (a text review with an unknown rating could be negative)
 * Prefers written reviews, then the newest, and tries to cover different product groups.
 */
export function getFeatured(reviews, n = 4) {
  const ok = reviews.filter((r) => (r.rating == null ? !r.text : r.rating >= 4));
  const ranked = [...ok].sort((a, b) => (b.text ? 1 : 0) - (a.text ? 1 : 0) || b.date.localeCompare(a.date));
  const picked = [], seen = new Set();
  for (const r of ranked) {
    const g = groupOf(r.product);
    if (!seen.has(g)) { seen.add(g); picked.push(r); }
    if (picked.length === n) break;
  }
  for (const r of ranked) { if (picked.length === n) break; if (!picked.includes(r)) picked.push(r); }
  return picked.sort((a, b) => b.date.localeCompare(a.date));
}
