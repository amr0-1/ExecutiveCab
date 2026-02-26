import { useState, useEffect } from 'react';
import './Home.css';

// ─── Brand mark — two-line geometric logotype ─────────────────────────────────
function LogotypeMark() {
  return (
    <div className="home-logotype" aria-hidden="true">
      <span className="home-logotype__rule" />
      <span className="home-logotype__wordmark">EXECUTIVE</span>
      <span className="home-logotype__sub">RIDE</span>
      <span className="home-logotype__rule" />
    </div>
  );
}

// ─── Public component ─────────────────────────────────────────────────────────
// Props:
//   onEnter  {() => void}  called when the user clicks "Request a Ride"
export default function Home({ onEnter }) {
  // Two-stage exit: 'idle' → 'exiting' → (parent unmounts us)
  const [exitState, setExitState] = useState('idle');  // 'idle' | 'exiting'
  const [visible,   setVisible]   = useState(false);   // drives entrance fade-in

  // Staggered entrance — mount first, then trigger opacity
  useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, []);

  function handleEnter() {
    setExitState('exiting');
    // Allow the CSS transition to complete before notifying the parent
    // 900 ms matches the home__exit-fade keyframe duration
    setTimeout(onEnter, 900);
  }

  return (
    <div
      className={`home${visible ? ' home--visible' : ''}${exitState === 'exiting' ? ' home--exiting' : ''}`}
      aria-label="Executive Ride — home screen"
    >
      {/* ── Ambient noise texture overlay ───────────────────────────────── */}
      <div className="home__grain" aria-hidden="true" />

      {/* ── Centre-stage content ─────────────────────────────────────────── */}
      <div className="home__stage">

        {/* Horizontal rule — top chamfer */}
        <div className="home__chamfer home__chamfer--top" aria-hidden="true" />

        {/* Logotype */}
        <LogotypeMark />

        {/* Tagline */}
        <p className="home__tagline" aria-label="Precision transport. Zero compromise.">
          Precision transport.&nbsp;
          <span className="home__tagline-em">Zero compromise.</span>
        </p>

        {/* Horizontal rule — bottom chamfer */}
        <div className="home__chamfer home__chamfer--bottom" aria-hidden="true" />

        {/* CTA */}
        <button
          className="home__cta"
          onClick={handleEnter}
          type="button"
          aria-label="Request a Ride and enter the app"
        >
          <span className="home__cta-text">Request&nbsp;a&nbsp;Ride</span>
          {/* Glint sweep on the button face */}
          <span className="home__cta-glint" aria-hidden="true" />
        </button>

        {/* Minimal version stamp */}
        <span className="home__version" aria-hidden="true">v3.0 · ULTRA</span>

      </div>
    </div>
  );
}
