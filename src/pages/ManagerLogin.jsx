import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { BrandMark } from '../components/illustrations';

function StudyRoomLoginScene() {
  return (
    <svg className="ml-scene-svg" viewBox="0 0 460 280" fill="none" aria-hidden="true">
      <defs>
        <pattern id="ml-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
        </pattern>
        <radialGradient id="ml-lamp-glow-1" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#818CF8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ml-lamp-glow-2" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="8" y="8" width="444" height="264" rx="18" fill="rgba(16, 23, 41, 0.72)" stroke="rgba(255,255,255,0.1)" strokeWidth="1.2" />
      <rect x="8" y="8" width="444" height="264" rx="18" fill="url(#ml-grid)" />

      {/* Subtle ambient light pools */}
      <circle cx="130" cy="105" r="76" fill="url(#ml-lamp-glow-1)" className="ml-glow-breathe" />
      <circle cx="330" cy="165" r="70" fill="url(#ml-lamp-glow-2)" className="ml-glow-breathe-slow" />

      {/* Center aisle */}
      <line x1="230" y1="32" x2="230" y2="248" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="4 4" />

      {/* Desk rows left (Silent Zone) */}
      {[0, 1, 2].map((r) => (
        <g key={`l-${r}`}>
          {[0, 1, 2].map((c) => {
            const x = 40 + c * 56;
            const y = 52 + r * 66;
            const occupied = (r + c) % 2 === 0;
            return (
              <g key={`ld-${r}-${c}`}>
                <rect
                  x={x}
                  y={y}
                  width="42"
                  height="26"
                  rx="6"
                  fill={occupied ? 'rgba(99, 102, 241, 0.22)' : 'rgba(52, 211, 153, 0.14)'}
                  stroke={occupied ? '#818CF8' : '#34D399'}
                  strokeWidth="1.3"
                />
                {/* Desk lamp motif */}
                <circle cx={x + 10} cy={y + 10} r="3" fill={occupied ? '#A5B4FC' : '#6EE7B7'} className={occupied ? '' : 'ml-dot-pulse'} />
                {/* Chair */}
                <rect x={x + 11} y={y + 32} width="20" height="7" rx="3.5" fill="rgba(255,255,255,0.16)" />
              </g>
            );
          })}
        </g>
      ))}

      {/* Desk rows right (AC Hall) */}
      {[0, 1, 2].map((r) => (
        <g key={`r-${r}`}>
          {[0, 1, 2].map((c) => {
            const x = 258 + c * 56;
            const y = 52 + r * 66;
            const state = r === 1 && c === 1 ? 'reserved' : (r * 3 + c) % 3 === 0 ? 'vacant' : 'occupied';
            const stroke = state === 'vacant' ? '#34D399' : state === 'reserved' ? '#FBBF24' : '#818CF8';
            const fill = state === 'vacant' ? 'rgba(52, 211, 153, 0.14)' : state === 'reserved' ? 'rgba(251, 191, 36, 0.16)' : 'rgba(99, 102, 241, 0.22)';
            return (
              <g key={`rd-${r}-${c}`}>
                <rect x={x} y={y} width="42" height="26" rx="6" fill={fill} stroke={stroke} strokeWidth="1.3" />
                <circle cx={x + 32} cy={y + 10} r="3" fill={stroke} className={state === 'vacant' ? 'ml-dot-pulse' : ''} />
                <rect x={x + 11} y={y + 32} width="20" height="7" rx="3.5" fill="rgba(255,255,255,0.16)" />
              </g>
            );
          })}
        </g>
      ))}

      <text x="40" y="34" fill="rgba(226,232,240,0.65)" fontSize="9.5" fontWeight="700" letterSpacing="0.1em">
        SILENT ZONE
      </text>
      <text x="258" y="34" fill="rgba(226,232,240,0.65)" fontSize="9.5" fontWeight="700" letterSpacing="0.1em">
        AC HALL · SHIFT OVERVIEW
      </text>
    </svg>
  );
}

function safeRedirectTarget(search) {
  const params = new URLSearchParams(search);
  const next = params.get('redirect');
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/manager/login') || next.startsWith('/portal')) {
    return '/';
  }
  return next;
}

export default function ManagerLogin() {
  const { user, loading, serverError, isManager, login, changePassword, forgotPassword, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const emailRef = useRef(null);

  const [view, setView] = useState('login'); // 'login' | 'forgot' | 'change-password'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotInfo, setForgotInfo] = useState('');

  // Mandatory first-login password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);

  const redirectTo = safeRedirectTarget(location.search);

  useEffect(() => {
    if (loading) return;
    if (user && isManager) {
      if (user.mustChangePassword) {
        setView('change-password');
      } else {
        navigate(redirectTo, { replace: true });
      }
    }
  }, [user, isManager, loading, navigate, redirectTo]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && view === 'forgot') {
        setView('login');
        setError('');
        setForgotInfo('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your manager email.');
      emailRef.current?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login({ email: cleanEmail, password, remember });
      setPassword('');
      if (loggedIn.mustChangePassword) {
        setView('change-password');
      } else {
        setSuccessMsg('Signed in. Opening workspace…');
        setTimeout(() => navigate(redirectTo, { replace: true }), 220);
      }
    } catch (err) {
      if (err.message?.includes('Failed to fetch') || err.status >= 500) {
        setError('Authentication server unavailable. Please ensure the auth server is running and try again.');
      } else {
        setError(err.message || 'Email or password is incorrect.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setForgotInfo('');

    const clean = forgotEmail.trim();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Please enter a valid manager email.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPassword({ email: clean });
      setForgotInfo(res.message);
    } catch {
      setError('Unable to reach recovery service. Contact your library administrator.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFirstPasswordChange = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (newPassword.length < 10 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError('Password must be at least 10 characters with an uppercase letter and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await changePassword({ currentPassword: '', newPassword });
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg('Password updated. Opening manager dashboard…');
      setTimeout(() => navigate(redirectTo, { replace: true }), 240);
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ml-shell">
      <div className="ml-frame">
        {/* Left Visual Narrative Panel */}
        <section className="ml-left" aria-label="StudyDesk Pro workspace overview">
          <div className="ml-brand">
            <BrandMark size={36} />
            <div>
              <strong>StudyDesk Pro</strong>
              <span>Library &amp; Reading Room OS</span>
            </div>
          </div>

          <div className="ml-narrative">
            <h1>A better way to manage every study hour.</h1>
            <p>Your library operations, attendance and member experience — in one workspace.</p>
            <div className="ml-chips">
              <span>Seat planning</span>
              <span>Attendance</span>
              <span>Fee management</span>
            </div>
          </div>

          <StudyRoomLoginScene />
        </section>

        {/* Right Login Form Panel */}
        <section className="ml-right" aria-label="Manager authentication">
          <div className="ml-mobile-brand">
            <BrandMark size={30} />
            <strong>StudyDesk Pro</strong>
          </div>

          <div className="ml-form-box">
            {view === 'login' && (
              <>
                <span className="ml-eyebrow">MANAGER WORKSPACE</span>
                <h2>Welcome back</h2>
                <p className="ml-sub">Sign in to manage your library.</p>

                {serverError && !error && (
                  <div className="ml-alert is-warn" role="status">
                    <AlertCircle size={16} />
                    <span>{serverError} Run <code>npm run auth</code> alongside Vite for local sign-in.</span>
                  </div>
                )}

                {error && (
                  <div className="ml-alert is-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="ml-alert is-success" role="status">
                    <CheckCircle2 size={16} />
                    <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} noValidate className="ml-form">
                  <div className="ml-field">
                    <label htmlFor="mgr-email">Manager email</label>
                    <input
                      ref={emailRef}
                      id="mgr-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="name@library.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>

                  <div className="ml-field">
                    <div className="ml-label-row">
                      <label htmlFor="mgr-password">Password</label>
                      <button
                        type="button"
                        className="ml-text-link"
                        onClick={() => {
                          setForgotEmail(email.trim());
                          setError('');
                          setForgotInfo('');
                          setView('forgot');
                        }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="ml-pass-wrap">
                      <input
                        id="mgr-password"
                        type={showPass ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={submitting}
                        required
                      />
                      <button
                        type="button"
                        className="ml-eye-btn"
                        onClick={() => setShowPass((s) => !s)}
                        aria-label={showPass ? 'Hide password' : 'Show password'}
                      >
                        {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>

                  <label className="ml-remember">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      disabled={submitting}
                    />
                    <span>Keep me signed in on this desk</span>
                  </label>

                  <button type="submit" className="ml-submit-btn" disabled={submitting}>
                    {submitting ? (
                      <>
                        <span className="ml-spinner" aria-hidden="true" />
                        <span>Signing in…</span>
                      </>
                    ) : (
                      <span>Sign In</span>
                    )}
                  </button>
                </form>

                <p className="ml-footer-note">
                  <ShieldCheck size={14} />
                  <span>Secure access for authorised library managers.</span>
                </p>
              </>
            )}

            {view === 'forgot' && (
              <>
                <button
                  type="button"
                  className="ml-back-link"
                  onClick={() => {
                    setView('login');
                    setError('');
                    setForgotInfo('');
                  }}
                >
                  <ArrowLeft size={14} /> Back to sign in
                </button>
                <span className="ml-eyebrow">ACCOUNT RECOVERY</span>
                <h2>Reset manager password</h2>
                <p className="ml-sub">Enter your manager email to check recovery options.</p>

                {error && (
                  <div className="ml-alert is-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                {forgotInfo && (
                  <div className="ml-alert is-info" role="status">
                    <KeyRound size={16} />
                    <span>{forgotInfo}</span>
                  </div>
                )}

                <form onSubmit={handleForgot} noValidate className="ml-form">
                  <div className="ml-field">
                    <label htmlFor="forgot-email">Manager email</label>
                    <input
                      id="forgot-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="name@library.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                  <button type="submit" className="ml-submit-btn" disabled={submitting}>
                    {submitting ? 'Checking…' : 'Request Recovery Guidance'}
                  </button>
                </form>
              </>
            )}

            {view === 'change-password' && (
              <>
                <span className="ml-eyebrow">FIRST-LOGIN SECURITY</span>
                <h2>Set your new password</h2>
                <p className="ml-sub">
                  You signed in with an initial bootstrap password. Set a private password before accessing the dashboard.
                </p>

                {error && (
                  <div className="ml-alert is-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="ml-alert is-success" role="status">
                    <CheckCircle2 size={16} />
                    <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleFirstPasswordChange} noValidate className="ml-form">
                  <div className="ml-field">
                    <label htmlFor="new-pass">New password</label>
                    <div className="ml-pass-wrap">
                      <input
                        id="new-pass"
                        type={showNewPass ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Min 10 chars, 1 uppercase, 1 number"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        disabled={submitting}
                        required
                      />
                      <button
                        type="button"
                        className="ml-eye-btn"
                        onClick={() => setShowNewPass((s) => !s)}
                        aria-label={showNewPass ? 'Hide password' : 'Show password'}
                      >
                        {showNewPass ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </div>

                  <div className="ml-field">
                    <label htmlFor="confirm-pass">Confirm new password</label>
                    <input
                      id="confirm-pass"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>

                  <button type="submit" className="ml-submit-btn" disabled={submitting}>
                    <Lock size={15} />
                    <span>{submitting ? 'Updating…' : 'Update Password & Continue'}</span>
                  </button>
                  <button
                    type="button"
                    className="ml-text-link"
                    style={{ justifySelf: 'center', marginTop: 4 }}
                    onClick={logout}
                  >
                    Sign out
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
