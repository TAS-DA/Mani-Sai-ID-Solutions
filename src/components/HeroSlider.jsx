import { useCallback, useEffect, useRef, useState } from "react";
import "./HeroSlider.css";

/* The 4 banners, in this order. Files live in /public (served from the site root). */
const SLIDES = [
  {
    src: "/hero-1-custom-identity.webp",
    alt: "Custom Identity Solutions for Every Organization: PVC ID cards, lanyards, ID card holders, button badges, magnetic badges and blank PVC cards",
  },
  {
    src: "/hero-2-precision-machinery.webp",
    alt: "Precision Machinery, Powerful Production: PVC fusing, card punching and badge making machines",
  },
  {
    src: "/hero-3-quality-materials.webp",
    alt: "Quality Begins With the Right Materials: PVC sheets, lamination sheets, badge components, hooks and clips, yo-yo badges and lanyard materials",
  },
  {
    src: "/hero-4-built-for-bulk.webp",
    alt: "Built for Bulk, Made for Your Brand: school ID cards, corporate ID cards, event passes, bulk lanyards, card holders and customized badges",
  },
];
const INTERVAL = 6000;   // ms each slide stays
const SLIDE_MS = 750;    // slide animation time (keep in sync with the CSS)

export default function HeroSlider() {
  const n = SLIDES.length;
  const track = [SLIDES[n - 1], ...SLIDES, SLIDES[0]];       // clones at both ends = seamless loop
  const [pos, setPos] = useState(1);                          // position inside `track`
  const [anim, setAnim] = useState(true);
  const [hover, setHover] = useState(false);
  const [hidden, setHidden] = useState(false);
  const busy = useRef(false);
  const startX = useRef(null);
  const paused = hover || hidden;

  useEffect(() => {
    const v = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", v);
    return () => document.removeEventListener("visibilitychange", v);
  }, []);

  const go = useCallback((d) => {
    if (busy.current) return;
    busy.current = true;
    setAnim(true);
    setPos((p) => p + d);
  }, []);

  // after sliding onto a clone, jump (without animation) to the matching real slide
  useEffect(() => {
    const t = setTimeout(() => {
      if (pos === n + 1) {
        setAnim(false);
        setPos(1);
      } else if (pos === 0) {
        setAnim(false);
        setPos(n);
      }
      busy.current = false;
    }, SLIDE_MS + 30);
    return () => clearTimeout(t);
  }, [pos, n]);

  // autoplay every 6 seconds
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(t);
  }, [pos, paused, go]);

  const onKey = (e) => {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };
  const down = (e) => {
    if (e.pointerType !== "mouse") startX.current = e.clientX;
  };
  const up = (e) => {
    if (startX.current == null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  return (
    <section
      className="hsl"
      aria-roledescription="carousel"
      aria-label="MSCARDS featured products"
    >
      <h1 className="hsl-sr">
        MSCARDS: ID cards, lanyards, card holders, badges, raw materials and machinery manufacturer in Hyderabad
      </h1>

      <div
        className="hsl-view"
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={down}
        onPointerUp={up}
        onPointerCancel={() => (startX.current = null)}
      >
        <div
          className={"hsl-track" + (anim ? "" : " off")}
          style={{ transform: `translate3d(${-pos * 100}%,0,0)` }}
        >
          {track.map((s, i) => {
            const real = i >= 1 && i <= n;
            return (
              <div
                className="hsl-slide"
                key={i}
                role={real ? "group" : undefined}
                aria-roledescription={real ? "slide" : undefined}
                aria-label={real ? `${i} of ${n}` : undefined}
                aria-hidden={real ? undefined : true}
              >
                <img
                  className="hsl-img"
                  src={s.src}
                  alt={real ? s.alt : ""}
                  draggable="false"
                  loading={i <= 2 ? "eager" : "lazy"}
                  fetchpriority={i === 1 ? "high" : undefined}
                  decoding="async"
                />
              </div>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className="hsl-arrow hsl-prev"
        aria-label="Previous slide"
        onClick={() => go(-1)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
      >
        ‹
      </button>
      <button
        type="button"
        className="hsl-arrow hsl-next"
        aria-label="Next slide"
        onClick={() => go(1)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
      >
        ›
      </button>
    </section>
  );
}
