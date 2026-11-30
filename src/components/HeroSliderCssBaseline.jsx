import { HeroSlideContent, SLIDES_META } from './HeroSlides';

export function HeroFloatingCards() {
  return (
    <>
      <div className="lp-float-card lp-float-a" aria-hidden="true">
        <div className="lp-qr-tile lp-qr-mini">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="6" height="6" rx="1" />
            <rect x="15" y="3" width="6" height="6" rx="1" />
            <rect x="3" y="15" width="6" height="6" rx="1" />
            <path d="M15 15h2v2h-2zM19 15h2v4h-4v-2" />
          </svg>
          <span className="lp-qr-laser" />
          <span className="lp-qr-ring" />
        </div>
        <div>
          <strong style={{ display: 'block', fontSize: '12px' }}>QR Gate Scan</strong>
          <span style={{ fontSize: '11px', color: '#475569' }}>2s check-in</span>
        </div>
      </div>

      <div className="lp-float-card lp-float-b" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
        <span>WhatsApp due reminder</span>
      </div>
    </>
  );
}

/**
 * 2A. Pure CSS-Only Baseline (0 JS required for 20s 4-slide cycle + Pause toggle)
 * Also serves as the instant Suspense fallback while Framer Motion lazy-loads.
 */
export default function HeroSliderCssBaseline() {
  return (
    <section
      className="lp-slider-shell lp-css-baseline"
      aria-roledescription="carousel"
      aria-label="Product preview"
    >
      <input type="checkbox" id="pz" className="lp-pz-checkbox" aria-label="Pause or play product preview" />

      <div className="lp-stage-wrap">
        <HeroFloatingCards />

        <div className="lp-stage">
          {SLIDES_META.map((slide, idx) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${SLIDES_META.length}`}
              className={`lp-css-slide lp-delay-${idx}`}
            >
              <HeroSlideContent slideIndex={idx} />
            </div>
          ))}
        </div>
      </div>

      <div className="lp-caption-row" aria-live="off">
        {SLIDES_META.map((slide, idx) => (
          <p key={slide.id} className={`lp-css-caption lp-delay-${idx}`}>
            {slide.caption}
          </p>
        ))}
      </div>

      <div className="lp-slider-controls">
        <div className="lp-dots-row" aria-hidden="true">
          {SLIDES_META.map((slide, idx) => (
            <span key={slide.id} className="lp-dot-btn">
              <span className={`lp-dot-pill lp-css-dot lp-delay-${idx}`} />
            </span>
          ))}
        </div>

        <label htmlFor="pz" className="lp-pause-btn" tabIndex={0}>
          <span className="lp-pause-lbl">Pause</span>
          <span className="lp-play-lbl">Play</span>
        </label>
      </div>
    </section>
  );
}
