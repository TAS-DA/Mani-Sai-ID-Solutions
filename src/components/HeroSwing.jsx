import { useEffect, useRef } from "react";
import "./HeroSwing.css";

export default function HeroSwing({
  navSelector = "nav",
  name = ["YOUR", "NAME"],
  photoSrc = "",
}) {
  const wrap = useRef(null);
  const pivot = useRef(null);
  const card = useRef(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = document.querySelector(navSelector);
    const el = wrap.current;

    const setNav = () => {
      if (nav) el.style.setProperty("--nav-h", nav.offsetHeight + "px");
    };
    setNav();
    const ro = nav && "ResizeObserver" in window ? new ResizeObserver(setNav) : null;
    if (ro) ro.observe(nav);
    window.addEventListener("resize", setNav);

    let th = 0, w = 0, rot = 0, mx = 0, t = 0, ly = window.scrollY, raf;

    const onMove = (e) => {
      const n = e.clientX / window.innerWidth - 0.5;
      w += (n - mx) * 0.09;
      mx = n;
    };
    window.addEventListener("pointermove", onMove);

    const tick = () => {
      t += 0.016;
      const sy = window.scrollY;
      w += (sy - ly) * 0.0005; ly = sy;                       // scroll pushes the swing
      w += -0.012 * th + (reduce ? 0 : Math.sin(t * 0.9) * 0.0004); // pendulum + idle sway
      w *= 0.985; th += w;
      th = Math.max(-0.6, Math.min(0.6, th));

      const navH = nav ? nav.offsetHeight : 0;
      const r = el.getBoundingClientRect();
      const total = Math.max(1, r.height - (window.innerHeight - navH));
      const p = Math.min(1, Math.max(0, (navH - r.top) / total));
      rot += (p * 720 - rot) * 0.08;                          // two full turns, ends on the front

      pivot.current.style.transform = `rotate(${th}rad)`;
      card.current.style.transform = `rotateY(${rot + mx * 16}deg) rotateX(${-w * 30}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", setNav);
      if (ro) ro.disconnect();
    };
  }, [navSelector]);

  return (
    <div className="hs-wrap" ref={wrap}>
      <div className="hs-pin">
        <h1 className="hs-h1">Identity</h1>
        <p className="hs-sub">Manufactured in bulk, direct from the maker.</p>

        <div className="hs-pv" ref={pivot}>
          <div className="hs-strap"><span>MSCARDS · MSCARDS · MSCARDS · MSCARDS</span></div>
          <div className="hs-clip" />
          <div className="hs-persp">
            <div className="hs-card" ref={card}>
              <div className="hs-face hs-front">
                <small>MSCARDS</small>
                <b>{name[0]}<br />{name[1]}</b>
                <div className="hs-ph">{photoSrc && <img src={photoSrc} alt="" />}</div>
                <div className="hs-bar" />
              </div>
              <div className="hs-face hs-back">MSCARDS</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
