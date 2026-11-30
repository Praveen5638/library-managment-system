import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  ChevronDown,
  Download,
  LayoutDashboard,
  Lock,
  LogIn,
  Map,
  Menu,
  Moon,
  QrCode,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  UserPlus,
  Wallet,
  X,
  Clock
} from 'lucide-react';
import { useApp } from '../lib/store';
import { useAuth } from '../lib/auth';
import { NAV_ITEMS, ROLE_META } from '../lib/constants';
import { csvRowsForMembers, downloadCSV, feeState, formatINR } from '../lib/utils';
import { Avatar, Badge, Button, Modal, useToast } from './ui';
import { BrandMark } from './illustrations';

const ICONS = {
  dashboard: LayoutDashboard,
  map: Map,
  userPlus: UserPlus,
  qr: QrCode,
  wallet: Wallet,
  locker: Lock,
  clock: Clock,
  building: Building2,
  settings: Settings
};

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/seats': 'Seat Map',
  '/onboarding': 'New Admission',
  '/attendance': 'QR Attendance',
  '/fees': 'Fees & Receipts',
  '/operations': 'Lockers & P&L',
  '/waitlist': 'Waitlist',
  '/admin': 'Multi-Branch Admin',
  '/settings': 'Settings & API'
};

export function ThemeToggle() {
  const { state, dispatch } = useApp();
  const dark = state.theme === 'dark';
  return (
    <button
      className="icon-btn theme-toggle"
      onClick={() => dispatch({ type: 'SET_THEME', theme: dark ? 'light' : 'dark' })}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
    >
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

export function BranchSwitcher() {
  const { state, branch, dispatch } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const toast = useToast();

  useEffect(() => {
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div className="branch-switch" ref={ref}>
      <button className="branch-switch-btn" onClick={() => setOpen((o) => !o)} type="button">
        <span className="branch-avatar">{branch?.name?.slice(0, 1) || 'S'}</span>
        <span className="branch-switch-text">
          <strong>{branch?.name || 'Select branch'}</strong>
          <span>{branch?.city} · {state.members.filter((m) => m.branchId === branch?.id).length} members</span>
        </span>
        <ChevronDown size={15} className={open ? 'rot' : ''} />
      </button>
      {open && (
        <div className="branch-menu">
          <div className="branch-menu-head">Switch branch</div>
          {state.branches.map((b) => (
            <button
              key={b.id}
              className={b.id === branch?.id ? 'active' : ''}
              onClick={() => {
                dispatch({ type: 'SET_BRANCH', branchId: b.id });
                setOpen(false);
                toast(`Switched to ${b.name}`);
              }}
            >
              <span className="branch-avatar sm">{b.name.slice(0, 1)}</span>
              <span>
                <strong>{b.name}</strong>
                <span>{b.city}</span>
              </span>
              {b.id === branch?.id && <Badge tone="indigo">Active</Badge>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Sidebar({ onNavigate }) {
  const { state, branch, branchMembers, dispatch } = useApp();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [resetOpen, setResetOpen] = useState(false);
  const dues = branchMembers.filter((m) => feeState(m) !== 'paid').length;

  const exportMembers = () => {
    downloadCSV(
      `studydesk-members-${branch.id}.csv`,
      ['Member ID', 'Name', 'Father', 'Phone', 'Exam', 'ID Type', 'ID Last 4', 'Branch', 'Seat', 'Zone', 'Shift', 'Monthly Fee', 'Plan (months)', 'Locker', 'Status', 'Since', 'Valid Till'],
      csvRowsForMembers(branchMembers, state.branches)
    );
    toast('Members CSV downloaded');
  };

  const doReset = () => {
    dispatch({ type: 'RESET_DATA' });
    setResetOpen(false);
    toast('Demo data restored', 'info');
  };

  const itemBadge = (key) => (key === 'dues' && dues ? dues : null);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <BrandMark size={38} />
        <div>
          <strong>StudyDesk Pro</strong>
          <span>Library &amp; Reading Room OS</span>
        </div>
      </div>

      <BranchSwitcher />

      <nav className="side-nav">
        {NAV_ITEMS.map((group) => (
          <div className="nav-group" key={group.group}>
            <span className="nav-group-label">{group.group}</span>
            {group.items.map((item) => {
              const Icon = ICONS[item.icon];
              const badge = itemBadge(item.badge);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}
                  onClick={onNavigate}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                  {badge ? <span className="nav-pill">{badge}</span> : null}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <button className="portal-cta" onClick={() => navigate('/portal')} type="button">
        <span className="portal-cta-icon">
          <LogIn size={16} />
        </span>
        <span>
          <strong>Student Portal</strong>
          <span>OTP login · pass · tickets</span>
        </span>
        <ArrowUpRight size={15} />
      </button>

      <div className="sidebar-footer">
        <div className="sidebar-tools">
          <button className="btn-ghost-sm" onClick={exportMembers}>
            <Download size={13} /> Export
          </button>
          <button className="btn-ghost-sm" onClick={() => setResetOpen(true)}>
            <RotateCcw size={13} /> Reset demo
          </button>
          <button
            className="btn-ghost-sm"
            onClick={async () => {
              await logout();
              navigate('/manager/login', { replace: true });
            }}
          >
            Sign out
          </button>
        </div>
        <div className="manager-chip">
          <Avatar name="Desk Manager" size={32} />
          <div>
            <strong>{ROLE_META[state.role]?.label || 'Manager'}</strong>
            <span className="save-state"><i /> Auto-saved locally</span>
          </div>
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        subtitle="All local changes (members, payments, attendance) will be replaced with the seeded demo dataset."
        footer={
          <div className="row-actions end">
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={doReset}>Reset everything</Button>
          </div>
        }
      >
        <p className="muted">
          Tip: export a JSON backup from Settings before resetting if you want to keep the current state.
        </p>
      </Modal>
    </aside>
  );
}

function Topbar({ onMenu }) {
  const { state, branch, dispatch } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const page = PAGE_TITLES[location.pathname] || 'StudyDesk';
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const onRole = (role) => {
    dispatch({ type: 'SET_ROLE', role });
    if (role === 'student') navigate('/portal');
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn mobile-only" onClick={onMenu} aria-label="Open menu">
          <Menu size={19} />
        </button>
        <div className="crumb">
          <span>{branch?.name}</span>
          <i>/</i>
          <strong>{page}</strong>
        </div>
        <span className="top-date">{today}</span>
      </div>
      <div className="topbar-right">
        <div className="live-chip" title="Local persistence is on">
          <i className="live-dot" /> Live
        </div>
        <select className="role-select" value={state.role} onChange={(e) => onRole(e.target.value)} aria-label="Switch role">
          <option value="manager">Manager</option>
          <option value="admin">Super Admin</option>
          <option value="student">Student Portal</option>
        </select>
        <ThemeToggle />
        <Button variant="primary" size="sm" icon={<Sparkles size={14} />} onClick={() => navigate('/onboarding')} className="top-cta">
          New Admission
        </Button>
        <Avatar name="Prayagraj Scholars" size={34} className="top-avatar" />
      </div>
    </header>
  );
}

export function ManagerShell() {
  const { state } = useApp();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (state.role === 'student') navigate('/portal');
  }, [state.role, navigate]);

  return (
    <div className="app">
      <div className={`sidebar-wrap${menuOpen ? ' open' : ''}`}>
        <Sidebar onNavigate={() => setMenuOpen(false)} />
        {menuOpen && <button className="nav-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      </div>
      <div className="main">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="content">
          <Outlet />
        </main>
        <footer className="app-foot">
          <span>StudyDesk Pro v3.0 · Built for coaching hubs in Prayagraj, Mukherjee Nagar &amp; Kota</span>
          <span className="mono">LOCAL-FIRST · {formatINR(state.payments.reduce((t, p) => t + p.amount, 0))} lifetime collections seeded</span>
        </footer>
      </div>
      {menuOpen && <button className="mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close"><X size={18} /></button>}
    </div>
  );
}