import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { createInitialState } from './seed';
import { addMonthsToKey, buildSeats, daysUntil, todayKey, uid } from './utils';

const STORAGE_KEY = 'studydesk_pro_v3';
const STATE_VERSION = 3;

const AppContext = createContext(null);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === STATE_VERSION && Array.isArray(parsed.members) && Array.isArray(parsed.branches)) {
        return parsed;
      }
    }
  } catch {
    /* corrupted local state — fall back to fresh demo data */
  }
  return createInitialState();
}

function closeOpenSession(state, memberId) {
  const today = todayKey();
  const open = state.attendance.find((a) => a.memberId === memberId && a.date === today && !a.outAt);
  if (!open) return null;
  return { ...open, outAt: new Date().toISOString() };
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_THEME':
      return { ...state, theme: action.theme };
    case 'SET_ROLE':
      return { ...state, role: action.role };
    case 'SET_BRANCH':
      return { ...state, activeBranchId: action.branchId };

    case 'ADD_MEMBER': {
      const { member, payment } = action.payload;
      let waitlist = state.waitlist;
      if (member.fromWaitlistId) {
        waitlist = waitlist.map((w) =>
          w.id === member.fromWaitlistId ? { ...w, status: 'converted', convertedAt: todayKey() } : w
        );
      }
      return {
        ...state,
        members: [member, ...state.members],
        payments: payment ? [payment, ...state.payments] : state.payments,
        waitlist,
        settings: {
          ...state.settings,
          memberSeq: state.settings.memberSeq + 1,
          receiptSeq: payment ? state.settings.receiptSeq + 1 : state.settings.receiptSeq
        }
      };
    }

    case 'UPDATE_MEMBER':
      return {
        ...state,
        members: state.members.map((m) => (m.id === action.id ? { ...m, ...action.patch } : m))
      };

    case 'DELETE_MEMBER':
      return { ...state, members: state.members.filter((m) => m.id !== action.id) };

    case 'TRANSFER_MEMBER':
      return {
        ...state,
        members: state.members.map((m) =>
          m.id === action.id ? { ...m, seat: action.seat, zoneId: action.zoneId, shift: action.shift } : m
        )
      };

    case 'ADD_PAYMENT': {
      const { payment, memberId } = action.payload;
      return {
        ...state,
        payments: [payment, ...state.payments],
        members: state.members.map((m) => {
          if (m.id !== memberId) return m;
          const end = daysUntil(m.validTill) > 0 ? m.validTill : todayKey();
          const months = payment.months || 1;
          return {
            ...m,
            status: 'paid',
            paymentMode: payment.mode,
            planMonths: months,
            monthlyFee: payment.monthlyFee || m.monthlyFee,
            validTill: addMonthsToKey(end, months),
            lastPaidAt: new Date().toISOString(),
            totalPaid: (m.totalPaid || 0) + payment.amount
          };
        }),
        settings: { ...state.settings, receiptSeq: state.settings.receiptSeq + 1 }
      };
    }

    case 'CHECK_ATTENDANCE': {
      const { memberId, branchId } = action.payload;
      const today = todayKey();
      const open = state.attendance.find((a) => a.memberId === memberId && a.date === today && !a.outAt);
      if (open) {
        return {
          ...state,
          attendance: state.attendance.map((a) =>
            a.id === open.id ? { ...a, outAt: new Date().toISOString() } : a
          )
        };
      }
      return {
        ...state,
        attendance: [
          {
            id: uid('att'),
            memberId,
            branchId,
            date: today,
            inAt: new Date().toISOString(),
            outAt: null,
            source: action.source || 'manual'
          },
          ...state.attendance
        ]
      };
    }

    case 'CHECK_OUT': {
      const closed = closeOpenSession(state, action.memberId);
      if (!closed) return state;
      return {
        ...state,
        attendance: state.attendance.map((a) => (a.id === closed.id ? closed : a))
      };
    }

    case 'ASSIGN_LOCKER': {
      const { memberId, code } = action.payload;
      const target = state.members.find((m) => m.id === memberId);
      return {
        ...state,
        members: state.members.map((m) => {
          if (code && m.branchId === target.branchId && m.locker === code && m.id !== memberId) {
            return { ...m, locker: '' };
          }
          if (m.id === memberId) return { ...m, locker: code || '' };
          return m;
        })
      };
    }

    case 'ADD_EXPENSE':
      return { ...state, expenses: [action.expense, ...state.expenses] };
    case 'DELETE_EXPENSE':
      return { ...state, expenses: state.expenses.filter((e) => e.id !== action.id) };

    case 'ADD_WAITLIST':
      return { ...state, waitlist: [action.entry, ...state.waitlist] };
    case 'UPDATE_WAITLIST':
      return {
        ...state,
        waitlist: state.waitlist.map((w) => (w.id === action.id ? { ...w, ...action.patch } : w))
      };

    case 'ADD_TICKET':
      return { ...state, tickets: [action.ticket, ...state.tickets] };
    case 'UPDATE_TICKET':
      return {
        ...state,
        tickets: state.tickets.map((t) => (t.id === action.id ? { ...t, ...action.patch } : t))
      };

    case 'ADD_BRANCH':
      return {
        ...state,
        branches: [...state.branches, action.branch],
        activeBranchId: action.branch.id
      };
    case 'UPDATE_BRANCH':
      return {
        ...state,
        branches: state.branches.map((b) => (b.id === action.id ? { ...b, ...action.patch } : b))
      };

    case 'SAVE_BRANCH_CAPACITY':
      return {
        ...state,
        branches: state.branches.map((b) =>
          b.id === action.branchId ? { ...b, zones: action.zones, seats: action.seats } : b
        )
      };

    case 'TOGGLE_SEAT_MAINTENANCE':
      return {
        ...state,
        branches: state.branches.map((b) => {
          if (b.id !== action.branchId) return b;
          const currentSeats = Array.isArray(b.seats) ? b.seats : buildSeats();
          return {
            ...b,
            seats: currentSeats.map((s) =>
              s.id === action.seatId
                ? { ...s, maintenance: action.maintenance, maintenanceNote: action.note || '' }
                : s
            )
          };
        })
      };

    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };

    case 'IMPORT_DATA':
      return { ...action.data, version: STATE_VERSION };

    case 'RESET_DATA': {
      const fresh = createInitialState();
      return { ...fresh, theme: state.theme, role: state.role };
    }

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage quota — ignore */
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#080e1c' : '#4f46e5');
  }, [state.theme]);

  const branch = useMemo(
    () => state.branches.find((b) => b.id === state.activeBranchId) || state.branches[0],
    [state.branches, state.activeBranchId]
  );

  const branchMembers = useMemo(() => state.members.filter((m) => m.branchId === branch?.id), [state.members, branch?.id]);

  const value = useMemo(() => ({ state, dispatch, branch, branchMembers }), [state, branch, branchMembers]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export { STORAGE_KEY };