import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import HeroSliderCssBaseline from '../components/HeroSliderCssBaseline';
import heroLibraryImg from '../assets/images/hero-library.jpg';
import acHallImg from '../assets/images/ac-hall.jpg';
import qrDeskImg from '../assets/images/qr-desk.jpg';
import './home.css';

const HeroSliderMotion = lazy(() => import('../components/HeroSliderMotion'));

const TICKER_ITEMS = [
  'Seat 14 booked',
  'Receipt sent',
  'Check-in',
  'Due reminder on WhatsApp',
  'Locker assigned'
];

const MARQUEE_WORDS = ['SEATS', 'SHIFTS', 'QR', 'FEES', 'WHATSAPP', 'PROFIT'];

const PEHLE_ITEMS = [
  'Register mein naam aur seat kho jaana',
  'Shift overlap aur double seat booking',
  'Fee due date bhool jaana, revenue leak',
  'Locker key aur payment mode ka koi record nahi'
];

const AB_ITEMS = [
  'Har shift ki live seat matrix ek screen par',
  'Full-Day lock se zero double-booking',
  'Due date se 3 din pehle 1-tap WhatsApp reminder',
  'Digital receipt, locker aur P&L auto-updated'
];

const DEMO_SEATS = [
  { id: '01', status: 'occupied', label: 'Occupied' },
  { id: '02', status: 'available', label: 'Open' },
  { id: '03', status: 'due', label: 'Fee Due' },
  { id: '14', status: 'booking', label: 'Booking' }
];

const FEATURES = [
  {
    title: 'Shift-Wise Seat Matrix',
    desc: 'Morning, Afternoon, Evening, Night aur Full-Day slots ek saath dekhein. Full-Day seat book hote hi baaki shifts auto-lock ho jaati hain.',
    badge: { tone: 'emerald', label: 'Zero overlap' },
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    )
  },
  {
    title: '1-Tap WhatsApp Fee Reminders',
    desc: 'Jis member ki fee 3 din mein expire ho rahi hai ya overdue hai, usko seedha WhatsApp par pre-filled reminder bhejein.',
    badge: { tone: 'amber', label: 'Urgency alert', breathe: true },
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
    )
  },
  {
    title: 'QR Pass Check-In / Out',
    desc: 'Har student ko admission par Digital QR ID pass milta hai. Gate par scan karte hi check-in time aur shift verify ho jaati hai.',
    badge: { tone: 'emerald', label: 'Instant scan' },
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="6" height="6" rx="1" />
        <rect x="15" y="3" width="6" height="6" rx="1" />
        <rect x="3" y="15" width="6" height="6" rx="1" />
        <path d="M15 15h2v2h-2zM19 15h2v4h-4v-2" />
      </svg>
    )
  },
  {
    title: 'Lockers, Expenses & P&L',
    desc: 'Bijli, Wi-Fi, RO water, rent aur staff salary track karein. Mahine ke end mein asli net profit ek click mein dekhein.',
    badge: { tone: 'emerald', label: 'Clean hisaab' },
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    )
  },
  {
    title: 'Waitlist & Token Tracking',
    desc: 'Hall full hone par enquiry jaane mat dein. Waitlist token record karein aur seat khali hote hi turant allot karein.',
    badge: { tone: 'emerald', label: 'Zero lead loss' },
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    )
  },
  {
    title: 'Multi-Branch Control',
    desc: 'Civil Lines, Kakadeo ya Mukherjee Nagar — ek hi login se apne saare reading rooms ki occupancy aur collection monitor karein.',
    badge: { tone: 'emerald', label: 'Owner view' },
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 21h18M5 21V7l7-4 7 4v14" />
        <path d="M9 11h1M14 11h1M9 15h1M14 15h1" />
      </svg>
    )
  }
];

const FAQS = [
  {
    q: 'Kya reception par computer hona zaroori hai?',
    a: 'Nahi. StudyDesk Pro mobile-first hai. Aap ya aapka staff apne Android phone se bhi seat allot kar sakte hain, QR scan kar sakte hain, aur fee receipt bhej sakte hain.'
  },
  {
    q: 'Agar koi student Full-Day seat le, toh kya Morning/Afternoon mein double booking hogi?',
    a: 'Bilkul nahi. Full-Day booking karte hi system Morning, Afternoon aur Evening slots ko us seat ke liye automatic lock kar deta hai.'
  },
  {
    q: 'Setup karne mein kitna time lagta hai?',
    a: 'Demo call par hum aapke hall ke zones (Silent, AC, Discussion) aur shifts set karne mein madad karte hain. Aap usi din se admissions start kar sakte hain.'
  },
  {
    q: 'Pricing aur demo ke baare mein kaise pata chalega?',
    a: 'Abhi [PLACEHOLDER: Pricing plans — custom quote shared during free demo] hai. "Book free demo" par click karein, bina kisi card ya commitment ke.'
  }
];

function StatusIcon({ status }) {
  if (status === 'available') {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  if (status === 'due') {
    return <span className="lp-breathe-dot" aria-hidden="true" />;
  }
  if (status === 'booking') {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4l2.5 1.5" />
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export default function Home() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  /* Justification for JS: CSS cannot pause infinite keyframe loops when scrolled off-screen or when tab is hidden;
     IntersectionObserver + visibilitychange toggle .is-offscreen so GPU/battery stays idle. */
  useEffect(() => {
    const targets = document.querySelectorAll('[data-loop-pause]');
    if (!targets.length) return undefined;

    const visSet = new Set();
    const sync = () => {
      const hidden = document.hidden;
      targets.forEach((el) => {
        el.classList.toggle('is-offscreen', hidden || !visSet.has(el));
      });
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) visSet.add(entry.target);
                else visSet.delete(entry.target);
              });
              sync();
            },
            { threshold: 0.05 }
          )
        : null;

    targets.forEach((el) => {
      visSet.add(el);
      io?.observe(el);
    });

    document.addEventListener('visibilitychange', sync);
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const openDemo = () => {
    setSubmitted(false);
    setDemoOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="sd-lp">
      {/* NAVBAR */}
      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <a href="#top" className="lp-brand">
            <span className="lp-brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <span>StudyDesk Pro</span>
          </a>

          <nav className="lp-nav-links" aria-label="Primary navigation">
            <a href="#pain">Kyun chahiye</a>
            <a href="#solution">Pehle vs Ab</a>
            <a href="#how-it-works">Kaise kaam karta hai</a>
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
            <Link to="/dashboard">Live Demo</Link>
          </nav>

          <div className="lp-nav-actions">
            <button type="button" className="lp-btn lp-btn-primary" onClick={openDemo}>
              Book free demo
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* SECTION 1: HOOK (HERO) */}
        <section className="lp-hero" data-loop-pause>
          <div className="lp-orb lp-orb-indigo" aria-hidden="true" />
          <div className="lp-orb lp-orb-emerald" aria-hidden="true" />

          <div className="lp-container lp-hero-grid">
            <div>
              <span className="lp-eyebrow lp-eyebrow-emerald">
                <span className="lp-chip-dot" aria-hidden="true" />
                <span>Prayagraj · Kota · Delhi Coaching Hubs</span>
              </span>
              <h1 className="lp-hero-title">
                <span className="lp-line-mask">
                  <span className="lp-line-inner">Register aur Excel chhodo.</span>
                </span>
                <span className="lp-line-mask">
                  <span className="lp-line-inner">
                    Har seat ka hisaab <span className="lp-hl-accent">ek screen par.</span>
                  </span>
                </span>
              </h1>
              <p className="lp-hero-sub">
                Study libraries aur reading rooms ke liye shift-wise seat matrix, QR attendance, aur
                WhatsApp fee reminders — mobile aur desktop dono par.
              </p>

              <div className="lp-cta-row">
                <button type="button" className="lp-btn lp-btn-primary lp-btn-lg lp-btn-shimmer" onClick={openDemo}>
                  Book free demo
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
                <Link to="/dashboard" className="lp-btn lp-btn-secondary lp-btn-lg">
                  Explore live app
                </Link>
              </div>

              <ul className="lp-trust-checks" aria-label="Key assurances">
                {['Free demo, no card', '2-minute setup', 'Mobile & desktop ready'].map((item, idx) => (
                  <li key={item} style={{ '--check-delay': `${idx * 200}ms` }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path className="lp-trust-draw" pathLength="1" d="M20 6L9 17l-5-5" />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* HERO SLIDER: CSS-only baseline fallback + lazy-loaded Framer Motion upgrade */}
            <Suspense fallback={<HeroSliderCssBaseline />}>
              <HeroSliderMotion />
            </Suspense>
          </div>
        </section>

        {/* A2. LIVE-ACTIVITY CHIP TICKER (Honest Social Proof — Demo) */}
        <section className="lp-ticker-wrap" aria-label="Live activity demo ticker" data-loop-pause>
          <div className="lp-ticker-head">
            <span className="lp-chip-dot" aria-hidden="true" />
            <span>LIVE ACTIVITY - DEMO</span>
          </div>
          <div className="lp-ticker-viewport">
            <div className="lp-ticker-track">
              {[0, 1].map((dup) => (
                <div key={dup} className="lp-ticker-group" aria-hidden={dup === 1}>
                  {TICKER_ITEMS.map((item) => (
                    <span key={`${dup}-${item}`} className="lp-chip">
                      <span className="lp-chip-dot" aria-hidden="true" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 2: PAIN — B1. LOSS AVERSION */}
        <section id="pain" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">Asli Nuksaan</span>
              <h2>Khali seat = paisa gira raha hai.</h2>
              <p>
                Paper register mein yeh pata hi nahi chalta ki kis shift mein kaunsi seat khali hai
                ya kis student ki fee 5 din pehle expire ho chuki hai.
              </p>
            </div>

            <div className="lp-loss-card lp-scroll-reveal" data-loop-pause>
              <div className="lp-loss-counter-wrap">
                <span className="lp-stage-sub">Estimated monthly leakage</span>
                <div className="lp-loss-amount" aria-label="Example 8,000 rupees per month" />
                <span className="lp-loss-caption">
                  Example: 10 seats × ₹800/month = ₹8,000/month (illustrative example)
                </span>
              </div>

              <div className="lp-falling-seats" aria-hidden="true">
                {['S-04', 'S-09', 'S-12', 'S-17', 'S-21'].map((seat) => (
                  <div key={seat} className="lp-dashed-seat">
                    <span>{seat}</span>
                    <span className="lp-rs-drop">Rs</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: SOLUTION — B2. CONTRAST (PEHLE vs AB) */}
        <section id="solution" className="lp-section lp-section-alt">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">Badlaav</span>
              <h2>Pehle register ka jhanjhat, ab 100% clarity.</h2>
            </div>

            <div className="lp-contrast-grid">
              <article className="lp-contrast-card lp-card-pehle lp-scroll-reveal">
                <span className="lp-contrast-tag">PEHLE</span>
                <h3>Manual Register &amp; Excel</h3>
                <ul className="lp-contrast-list">
                  {PEHLE_ITEMS.map((item) => (
                    <li key={item}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="lp-contrast-card lp-card-ab lp-scroll-reveal">
                <span className="lp-contrast-tag">AB</span>
                <h3>StudyDesk Pro</h3>
                <ul className="lp-contrast-list">
                  {AB_ITEMS.map((item) => (
                    <li key={item}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path className="lp-check-draw" pathLength="1" d="M20 6L9 17l-5-5" />
                      </svg>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 4: HOW IT WORKS — B3. GOAL-GRADIENT */}
        <section id="how-it-works" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">3-Step Flow</span>
              <h2>Admission se Check-in tak, sirf 2 minute.</h2>
            </div>

            <div className="lp-flow-wrap" data-loop-pause>
              <div className="lp-flow-track" aria-hidden="true">
                <div className="lp-flow-fill" />
              </div>

              <div className="lp-flow-steps">
                <article className="lp-flow-step">
                  <div className="lp-step-circle">01</div>
                  <h3>Member add</h3>
                  <p>Student ka naam, phone, exam, shift aur seat select karein.</p>
                  <div className="lp-step-graphic" aria-hidden="true">
                    <svg width="36" height="28" viewBox="0 0 36 28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="32" height="24" rx="4" />
                      <circle cx="11" cy="12" r="3.5" />
                      <path d="M6.5 21c1-2.5 3-3.5 4.5-3.5s3.5 1 4.5 3.5" />
                      <line x1="20" y1="10" x2="29" y2="10" />
                      <line x1="20" y1="15" x2="27" y2="15" />
                    </svg>
                    <span className="lp-mono" style={{ fontSize: '11px' }}>KYC + Seat</span>
                  </div>
                </article>
                <article className="lp-flow-step">
                  <div className="lp-step-circle">02</div>
                  <h3>QR pass</h3>
                  <p>Instant Digital ID card aur fee receipt WhatsApp par share karein.</p>
                  <div className="lp-step-graphic" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="7" height="7" rx="1" />
                      <rect x="14" y="3" width="7" height="7" rx="1" />
                      <rect x="3" y="14" width="7" height="7" rx="1" />
                      <path d="M14 14h3v3h-3zM19 14v5h-5" />
                    </svg>
                    <span className="lp-mono" style={{ fontSize: '11px' }}>Digital Pass</span>
                  </div>
                </article>
                <article className="lp-flow-step">
                  <div className="lp-step-circle">03</div>
                  <h3>Scan = Check-in</h3>
                  <p>Reception par QR scan hote hi attendance aur shift log ho jaati hai.</p>
                  <div className="lp-step-graphic" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="9" />
                      <polyline points="8.5 12.5 11 15 16 9.5" />
                    </svg>
                    <span className="lp-mono" style={{ fontSize: '11px', color: '#047857' }}>Verified</span>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* VISUAL GALLERY: REAL READING ROOMS & GRAPHICS */}
        <section id="zones" className="lp-section lp-section-alt">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">Asli Reading Rooms</span>
              <h2>Har zone aur reception desk ke liye bana hai.</h2>
              <p>Chahe Silent Zone ho, AC Hall ho ya reception QR standee — har floor ek dashboard se chalta hai.</p>
            </div>

            <div className="lp-gallery-grid">
              <article className="lp-gallery-card lp-scroll-reveal">
                <div className="lp-gallery-media">
                  <img
                    src={heroLibraryImg}
                    alt="Silent study zone with wooden partitions and individual desk lamps"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="lp-gallery-tag">
                    <span className="lp-chip-dot" aria-hidden="true" />
                    <span>Silent Zone</span>
                  </span>
                </div>
                <div className="lp-gallery-body">
                  <h3>Individual Study Cubicles</h3>
                  <p>Har desk ka seat number, power socket aur locker status live matrix mein dikhta hai.</p>
                  <div className="lp-gallery-graphic" aria-hidden="true">
                    <span>Desk Grid Preview</span>
                    <svg width="68" height="20" viewBox="0 0 68 20" fill="none">
                      <rect x="1" y="2" width="14" height="16" rx="3" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.5" />
                      <rect x="18" y="2" width="14" height="16" rx="3" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.5" />
                      <rect x="35" y="2" width="14" height="16" rx="3" fill="#EEF2FF" stroke="#4338CA" strokeWidth="1.5" />
                      <rect x="52" y="2" width="14" height="16" rx="3" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.5" />
                    </svg>
                  </div>
                </div>
              </article>

              <article className="lp-gallery-card lp-scroll-reveal">
                <div className="lp-gallery-media">
                  <img
                    src={acHallImg}
                    alt="Air-conditioned reading hall with ergonomic chairs and numbered study desks"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="lp-gallery-tag">
                    <span className="lp-chip-dot" aria-hidden="true" />
                    <span>AC Hall</span>
                  </span>
                </div>
                <div className="lp-gallery-body">
                  <h3>Shift-Wise AC Hall Slots</h3>
                  <p>Morning, Afternoon, Evening aur Full-Day shifts bina double-booking ke manage karein.</p>
                  <div className="lp-gallery-graphic" aria-hidden="true">
                    <span className="lp-mono">6AM – 10PM</span>
                    <svg width="76" height="14" viewBox="0 0 76 14" fill="none">
                      <rect x="0" y="4" width="22" height="6" rx="3" fill="#4338CA" />
                      <rect x="26" y="4" width="22" height="6" rx="3" fill="#10B981" />
                      <rect x="52" y="4" width="24" height="6" rx="3" fill="#A5B4FC" />
                    </svg>
                  </div>
                </div>
              </article>

              <article className="lp-gallery-card lp-scroll-reveal">
                <div className="lp-gallery-media">
                  <img
                    src={qrDeskImg}
                    alt="Student scanning a QR standee on a wooden library reception desk with a smartphone"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="lp-gallery-tag">
                    <span className="lp-chip-dot" aria-hidden="true" />
                    <span>Reception QR</span>
                  </span>
                </div>
                <div className="lp-gallery-body">
                  <h3>2-Second QR Check-In</h3>
                  <p>Gate par QR standee lagayein — student scan kare aur attendance automatic mark ho jaaye.</p>
                  <div className="lp-gallery-graphic" aria-hidden="true">
                    <span>Gate Scan Ready</span>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#4338CA" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
                      <line x1="6" y1="12" x2="18" y2="12" stroke="#10B981" strokeWidth="2" />
                    </svg>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* A3. GIANT OUTLINE-WORD MARQUEE */}
        <div className="lp-word-marquee" aria-hidden="true" data-loop-pause>
          <div className="lp-word-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="lp-word-group">
                {MARQUEE_WORDS.map((word, idx) => (
                  <span
                    key={`${dup}-${word}`}
                    className={`lp-word-item ${idx % 2 === 0 ? 'is-outline' : 'is-filled'}`}
                  >
                    {word}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 5: FEATURES */}
        <section id="features" className="lp-section lp-section-alt">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">Features</span>
              <h2>Har woh tool jo ek busy library owner ko chahiye.</h2>
            </div>

            <div className="lp-features-grid">
              {FEATURES.map((f) => (
                <article key={f.title} className="lp-feature-card lp-scroll-reveal">
                  <div className="lp-feature-icon">{f.icon}</div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                  <span className={`lp-status-pill is-${f.badge.tone}`}>
                    {f.badge.breathe ? (
                      <span className="lp-breathe-dot" aria-hidden="true" />
                    ) : (
                      <span className="lp-chip-dot" aria-hidden="true" />
                    )}
                    <span>{f.badge.label}</span>
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: PROOF (HONEST PLACEHOLDERS) */}
        <section id="proof" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">Early Rollout</span>
              <h2>Coaching hubs ke saath pilot testing.</h2>
              <p>Hum fake numbers ya nakli reviews nahi dikhate. Verified partner feedback yahan update hoga.</p>
            </div>

            <div className="lp-proof-grid">
              <div className="lp-proof-card">
                <span className="lp-placeholder-tag">[PLACEHOLDER: PARYAGRAJ PARTNER]</span>
                <p className="lp-stage-sub">[PLACEHOLDER: Library Name &amp; Seat Count — Civil Lines / Katra]</p>
              </div>
              <div className="lp-proof-card">
                <span className="lp-placeholder-tag">[PLACEHOLDER: KOTA PARTNER]</span>
                <p className="lp-stage-sub">[PLACEHOLDER: Owner Testimonial — awaiting verified pilot quote]</p>
              </div>
              <div className="lp-proof-card">
                <span className="lp-placeholder-tag">[PLACEHOLDER: DELHI PARTNER]</span>
                <p className="lp-stage-sub">[PLACEHOLDER: Pricing &amp; Case Study — Mukherjee Nagar / ORN]</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7: FAQ */}
        <section id="faq" className="lp-section lp-section-alt">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">FAQ</span>
              <h2>Aksar pooche jaane waale sawaal.</h2>
            </div>

            <div className="lp-faq-list">
              {FAQS.map((item) => (
                <details key={item.q} className="lp-faq-item">
                  <summary>
                    <span>{item.q}</span>
                    <svg className="lp-faq-plus" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </summary>
                  <div className="lp-faq-body">{item.a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 8: FINAL CTA */}
        <section id="cta-final" className="lp-section">
          <div className="lp-container">
            <div className="lp-final-cta">
              <div>
                <h2>Apni library ko register-free banayein.</h2>
                <p>15-minute live walkthrough mein dekhein ki StudyDesk Pro aapke hall ke shifts aur fees kaise handle karta hai.</p>
              </div>
              <div className="lp-cta-row" style={{ marginTop: 0 }}>
                <button type="button" className="lp-btn lp-btn-primary lp-btn-lg" onClick={openDemo}>
                  Book free demo
                </button>
                <span className="lp-risk-reducer">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Free demo, no card
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <span>StudyDesk Pro · Built for reading rooms in Prayagraj, Kota &amp; Delhi</span>
          <Link to="/dashboard">Open Manager Demo &rarr;</Link>
        </div>
      </footer>

      {demoOpen && (
        <div className="lp-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="demoModalTitle">
          <div className="lp-modal">
            <div className="lp-modal-head">
              <h3 id="demoModalTitle">Book free demo</h3>
              <button
                type="button"
                className="lp-modal-close"
                onClick={() => setDemoOpen(false)}
                aria-label="Close demo dialog"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {submitted ? (
              <div>
                <p>
                  Shukriya! Aapki demo request note ho gayi hai. Hum aapko jald call/WhatsApp karenge.
                </p>
                <div className="lp-cta-row">
                  <Link to="/dashboard" className="lp-btn lp-btn-primary">
                    Explore live demo now
                  </Link>
                  <button type="button" className="lp-btn lp-btn-secondary" onClick={() => setDemoOpen(false)}>
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form className="lp-form" onSubmit={handleSubmit}>
                <div className="lp-field">
                  <label htmlFor="ownerName">Owner / Manager Name</label>
                  <input id="ownerName" type="text" required placeholder="e.g., Rajesh Verma" />
                </div>
                <div className="lp-field">
                  <label htmlFor="ownerPhone">WhatsApp Number</label>
                  <input id="ownerPhone" type="tel" required placeholder="10-digit mobile number" />
                </div>
                <div className="lp-field">
                  <label htmlFor="hubCity">City / Hub</label>
                  <select id="hubCity" defaultValue="Prayagraj">
                    <option value="Prayagraj">Prayagraj</option>
                    <option value="Kota">Kota</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <button type="submit" className="lp-btn lp-btn-primary lp-btn-lg">
                  Confirm free demo
                </button>
                <span className="lp-risk-reducer">Free demo, no card</span>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
