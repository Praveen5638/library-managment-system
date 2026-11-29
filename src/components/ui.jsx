import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import { AlertTriangle, Check, CheckCircle2, Info, X, Copy } from 'lucide-react';

export const cls = (...parts) => parts.filter(Boolean).join(' ');

/* ————— buttons ————— */
export function Button({ children, variant = 'primary', size = 'md', className, icon, trailing, ...rest }) {
  return (
    <button className={cls('btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, className)} {...rest}>
      {icon}
      {children}
      {trailing}
    </button>
  );
}

/* ————— badges ————— */
export function Badge({ children, tone = 'slate', dot = false, className }) {
  return (
    <span className={cls('badge', `tone-${tone}`, className)}>
      {dot && <i className="badge-dot" />}
      {children}
    </span>
  );
}

/* ————— avatars ————— */
const AVATAR_TONES = ['indigo', 'emerald', 'amber', 'rose', 'sky', 'violet'];
export function Avatar({ name = '', photo, size = 38, className }) {
  const tone = useMemo(() => {
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 997;
    return AVATAR_TONES[h % AVATAR_TONES.length];
  }, [name]);
  const init = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || 'SD';
  return (
    <span className={cls('avatar', `tone-${tone}`, className)} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {photo ? <img src={photo} alt={name} /> : init}
    </span>
  );
}

/* ————— KPI stat ————— */
function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-IN'), duration = 850 }) {
  const [n, setN] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    let raf;
    const start = performance.now();
    const from = prev.current;
    const to = Number(value) || 0;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format(n)}</>;
}

export function Stat({ label, value, format, sub, icon, tone = 'indigo', delay = 0, pulse, foot, chip }) {
  return (
    <div className={cls('stat', `stat-${tone}`)} style={{ animationDelay: `${delay}ms` }}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {icon && <span className="stat-icon">{icon}</span>}
      </div>
      <div className="stat-value tabular-nums">
        {typeof value === 'number' ? <CountUp value={value} format={format} /> : value}
        {pulse && <i className="live-dot" aria-hidden="true" />}
      </div>
      <div className="stat-foot">
        {chip && <Badge tone={tone}>{chip}</Badge>}
        {sub && <span>{sub}</span>}
      </div>
      {foot && <div className="stat-extra">{foot}</div>}
    </div>
  );
}

/* ————— progress ————— */
export function Progress({ value = 0, tone = 'indigo', height = 8, label, right }) {
  return (
    <div className="progress-wrap">
      {(label || right) && (
        <div className="progress-head">
          <span>{label}</span>
          <span className="mono">{right}</span>
        </div>
      )}
      <div className={cls('progress', `progress-${tone}`)} style={{ height }}>
        <i style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}

export function Ring({ value = 0, size = 66, stroke = 7, tone = 'indigo', children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle className="ring-bg" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
        <circle
          className={cls('ring-fg', `tone-${tone}`)}
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (Math.min(100, Math.max(0, value)) / 100) * c}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-label">{children ?? `${Math.round(value)}%`}</span>
    </div>
  );
}

/* ————— segmented ————— */
export function Segmented({ options, value, onChange, className, size }) {
  return (
    <div className={cls('seg', size === 'sm' && 'seg-sm', className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          className={cls('seg-item', value === o.value && 'active')}
          onClick={() => onChange(o.value)}
          type="button"
        >
          {o.label}
          {typeof o.count === 'number' && <span className="seg-count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ————— modal / drawer ————— */
export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md', className }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={cls('modal', `modal-${size}`, className)} role="dialog" aria-modal="true">
        {(title || onClose) && (
          <div className="modal-head">
            <div>
              {title && <h3>{title}</h3>}
              {subtitle && <p>{subtitle}</p>}
            </div>
            {onClose && (
              <button className="icon-btn" onClick={onClose} aria-label="Close">
                <X size={18} />
              </button>
            )}
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Drawer({ open, onClose, title, subtitle, children, footer, width = 430 }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <aside className="drawer" style={{ maxWidth: width }} role="dialog" aria-modal="true">
        <div className="drawer-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="drawer-foot">{footer}</div>}
      </aside>
    </div>,
    document.body
  );
}

/* ————— toasts ————— */
const ToastCtx = createContext(() => {});
const TOAST_ICONS = {
  success: <CheckCircle2 size={18} />,
  error: <AlertTriangle size={18} />,
  info: <Info size={18} />
};

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setItems((x) => [...x.slice(-3), { id, message, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toaster" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cls('toast', `toast-${t.tone}`)}>
            <span className="toast-icon">{TOAST_ICONS[t.tone] || TOAST_ICONS.info}</span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ————— small inputs ————— */
export function Field({ label, hint, error, children, className }) {
  return (
    <label className={cls('field', className)}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export const Input = (props) => <input className={cls('input', props.className)} {...props} />;
export const Select = ({ children, ...props }) => (
  <select className={cls('select', props.className)} {...props}>
    {children}
  </select>
);
export const Textarea = (props) => <textarea className={cls('textarea', props.className)} rows={3} {...props} />;

export function SearchInput({ value, onChange, placeholder = 'Search…', className }) {
  return (
    <div className={cls('search', className)}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function Switch({ checked, onChange, label, id }) {
  return (
    <label className="switch-row" htmlFor={id}>
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        className={cls('switch', checked && 'on')}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
      {label && <span className="switch-label">{label}</span>}
    </label>
  );
}

export function CopyButton({ text, label = 'Copy', className, toastMessage = 'Copied to clipboard' }) {
  const toast = useToast();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      toast(toastMessage);
      setTimeout(() => setDone(false), 1800);
    } catch {
      toast('Clipboard blocked by your browser. Select and copy manually.', 'error');
    }
  };
  return (
    <Button variant="outline" size="sm" onClick={copy} className={className} icon={done ? <Check size={14} /> : <Copy size={14} />}>
      {done ? 'Copied' : label}
    </Button>
  );
}

/* ————— empty state ————— */
export function EmptyState({ illustration, title, text, action, compact }) {
  return (
    <div className={cls('empty', compact && 'empty-compact')}>
      {illustration && <div className="empty-art">{illustration}</div>}
      <h4>{title}</h4>
      {text && <p>{text}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

/* ————— stepper ————— */
export function Stepper({ steps, current }) {
  return (
    <div className="stepper">
      {steps.map((s, i) => {
        const n = i + 1;
        const state = n < current ? 'done' : n === current ? 'active' : '';
        return (
          <div key={s} className={cls('step', state)}>
            <span className="step-num">{n < current ? <Check size={13} /> : n}</span>
            <span className="step-label">{s}</span>
            {i < steps.length - 1 && <i className="step-line" />}
          </div>
        );
      })}
    </div>
  );
}

/* ————— mini bar chart ————— */
export function MiniBars({ data, height = 110, tone = 'indigo', format = (v) => v, showLabels = true }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="mini-bars" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="mini-bar-col" title={`${d.label}: ${format(d.value)}`}>
          <div className="mini-bar-track">
            <div className={cls('mini-bar', `tone-${tone}`)} style={{ height: `${Math.max(3, (d.value / max) * 100)}%` }} />
          </div>
          {showLabels && <span className="mini-bar-label">{d.label}</span>}
        </div>
      ))}
    </div>
  );
}

/* ————— confetti ————— */
export function burstConfetti() {
  const colors = ['#6366f1', '#4f46e5', '#10b981', '#fbbf24', '#f43f5e', '#22d3ee'];
  confetti({ particleCount: 110, spread: 75, origin: { y: 0.62 }, colors, scalar: 0.95, disableForReducedMotion: true });
  setTimeout(() => {
    confetti({ particleCount: 55, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors, disableForReducedMotion: true });
    confetti({ particleCount: 55, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors, disableForReducedMotion: true });
  }, 160);
}

/* ————— page header ————— */
export function PageHead({ title, subtitle, actions, chip }) {
  return (
    <div className="page-head">
      <div>
        <div className="page-head-row">
          <h2>{title}</h2>
          {chip}
        </div>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </div>
  );
}

/* ————— relative time ————— */
export function timeAgo(iso) {
  if (!iso) return '—';
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}