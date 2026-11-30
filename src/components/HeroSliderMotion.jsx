import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HeroFloatingCards } from './HeroSliderCssBaseline';
import { HeroSlideContent, SLIDES_META } from './HeroSlides';

const SLIDE_DURATION = 5000;

const slideVariants = {
  enter: (dir) => ({
    opacity: 0,
    x: 28 * dir,
    scale: 0.98
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1
  },
  exit: (dir) => ({
    opacity: 0,
    x: -28 * dir,
    scale: 0.98
  })
};

/**
 * 2B. Interactive Upgrade (React + Framer Motion, lazy-loaded)
 */
export default function HeroSliderMotion() {
  const [[index, direction], setSlide] = useState([0, 1]);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusedWithin, setFocusedWithin] = useState(false);
  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [offscreen, setOffscreen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [manualNav, setManualNav] = useState(false);
  const [progress, setProgress] = useState(0);

  const shellRef = useRef(null);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const el = shellRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setOffscreen(entry.intersectionRatio < 0.3),
      { threshold: [0, 0.3, 1] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const isPaused =
    reducedMotion || userPaused || hovered || focusedWithin || tabHidden || offscreen;

  const goTo = useCallback(
    (nextIndex, explicitDir) => {
      const wrapped = (nextIndex + SLIDES_META.length) % SLIDES_META.length;
      const dir = explicitDir ?? (wrapped >= index ? 1 : -1);
      elapsedRef.current = 0;
      lastTickRef.current = null;
      setProgress(0);
      setManualNav(true);
      setSlide([wrapped, dir]);
    },
    [index]
  );

  const stepSlide = useCallback(
    (delta) => {
      const wrapped = (index + delta + SLIDES_META.length) % SLIDES_META.length;
      elapsedRef.current = 0;
      lastTickRef.current = null;
      setProgress(0);
      setSlide([wrapped, delta]);
    },
    [index]
  );

  // requestAnimationFrame 5000ms autoplay timer driving 0..1 progress dot fill
  useEffect(() => {
    if (isPaused) {
      lastTickRef.current = null;
      return undefined;
    }

    let rafId;
    const tick = (now) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const dt = now - lastTickRef.current;
      lastTickRef.current = now;
      elapsedRef.current += dt;

      if (elapsedRef.current >= SLIDE_DURATION) {
        elapsedRef.current = 0;
        setProgress(0);
        setManualNav(false);
        setSlide(([prev]) => [(prev + 1) % SLIDES_META.length, 1]);
      } else {
        setProgress(elapsedRef.current / SLIDE_DURATION);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setManualNav(true);
      stepSlide(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setManualNav(true);
      stepSlide(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goTo(0, -1);
    } else if (e.key === 'End') {
      e.preventDefault();
      goTo(SLIDES_META.length - 1, 1);
    }
  };

  const handleDragEnd = (_e, info) => {
    if (reducedMotion) return;
    if (info.offset.x < -80 || info.velocity.x < -500) {
      setManualNav(true);
      stepSlide(1);
    } else if (info.offset.x > 80 || info.velocity.x > 500) {
      setManualNav(true);
      stepSlide(-1);
    }
  };

  const activeSlide = reducedMotion && !manualNav ? 0 : index;

  return (
    <section
      ref={shellRef}
      className={`lp-slider-shell${isPaused ? ' is-paused' : ''}`}
      aria-roledescription="carousel"
      aria-label="Product preview"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocusedWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocusedWithin(false);
      }}
    >
      <div className="lp-stage-wrap">
        <HeroFloatingCards />

        <div
          className="lp-stage"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label="Product preview slides. Use left and right arrow keys to navigate."
        >
          <AnimatePresence mode="popLayout" custom={direction} initial={false}>
            <motion.div
              key={SLIDES_META[activeSlide].id}
              custom={direction}
              variants={reducedMotion ? undefined : slideVariants}
              initial={reducedMotion ? false : 'enter'}
              animate="center"
              exit={reducedMotion ? undefined : 'exit'}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }
              }
              drag={reducedMotion ? false : 'x'}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={handleDragEnd}
              role="group"
              aria-roledescription="slide"
              aria-label={`${activeSlide + 1} of ${SLIDES_META.length}`}
              className="lp-motion-slide"
            >
              <HeroSlideContent slideIndex={activeSlide} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="lp-caption-row" aria-live={isPaused || manualNav ? 'polite' : 'off'}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={SLIDES_META[activeSlide].id}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: reducedMotion ? 0 : 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            className="lp-motion-caption"
          >
            {SLIDES_META[activeSlide].caption}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="lp-slider-controls">
        <div className="lp-dots-row" role="tablist" aria-label="Choose a preview slide">
          {SLIDES_META.map((slide, idx) => {
            const isActive = idx === activeSlide;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Slide ${idx + 1} of ${SLIDES_META.length}: ${slide.caption}`}
                className="lp-dot-btn"
                onClick={() => goTo(idx)}
              >
                <span className={`lp-dot-pill${isActive ? ' is-active' : ''}`}>
                  {isActive && (
                    <span
                      className="lp-dot-fill"
                      style={{
                        transform: `scaleX(${reducedMotion ? 1 : progress})`
                      }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="lp-pause-btn"
          aria-pressed={userPaused}
          aria-label={userPaused ? 'Play product preview' : 'Pause product preview'}
          onClick={() => {
            setManualNav(true);
            setUserPaused((p) => !p);
          }}
        >
          {userPaused ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          )}
          <span>{userPaused ? 'Play' : 'Pause'}</span>
        </button>
      </div>
    </section>
  );
}
