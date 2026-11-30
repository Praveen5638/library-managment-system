export const BRAND = {
  product: 'StudyDesk Pro',
  tagline: 'Library & Reading Room OS',
  version: '3.0'
};

export const SHIFTS = [
  { id: 'Morning', label: 'Morning', time: '6 AM – 12 PM', start: 360, end: 720, rate: 800, desc: 'Early-bird focus slot' },
  { id: 'Afternoon', label: 'Afternoon', time: '12 PM – 6 PM', start: 720, end: 1080, rate: 800, desc: 'Day prep slot' },
  { id: 'Evening', label: 'Evening', time: '6 PM – 12 AM', start: 1080, end: 1440, rate: 750, desc: 'Post-coaching slot' },
  { id: 'Night', label: 'Night', time: '10 PM – 6 AM', start: 1320, end: 1800, rate: 700, desc: 'Late-night grind' },
  { id: 'Full Day', label: 'Full Day', time: '6 AM – 10 PM', start: 360, end: 1320, rate: 1400, desc: 'All-day dedicated desk' }
];

export const SHIFT_MAP = Object.fromEntries(SHIFTS.map((s) => [s.id, s]));

export const ZONE_DEFS = [
  {
    id: 'silent',
    name: 'Silent Zone',
    floor: 'Ground Floor',
    rows: 3,
    cols: 6,
    tone: 'emerald',
    desc: 'Pin-drop silence · Individual desks',
    icon: 'lamp'
  },
  {
    id: 'ac',
    name: 'AC Hall',
    floor: 'First Floor',
    rows: 3,
    cols: 6,
    tone: 'indigo',
    desc: 'Temperature controlled · Ergonomic chairs',
    icon: 'snow'
  },
  {
    id: 'discussion',
    name: 'Discussion Zone',
    floor: 'Ground Floor',
    rows: 2,
    cols: 6,
    tone: 'amber',
    desc: 'Group prep · Whiteboards & charging',
    icon: 'chat'
  }
];

export const EXAMS = [
  'UPSC CSE',
  'UPPSC / PCS',
  'SSC CGL / CHSL',
  'BPSC',
  'Judiciary (PCS-J)',
  'NEET',
  'JEE Main / Advanced',
  'CA / CS',
  'Banking (IBPS / SBI)',
  'Other Competitive'
];

export const ID_TYPES = ['Aadhaar Card', 'Voter ID', 'PAN Card', 'College ID', 'Driving Licence'];

export const PLANS = [
  { months: 1, label: '1 Month', discount: 0 },
  { months: 3, label: '3 Months', discount: 0.08 },
  { months: 6, label: '6 Months', discount: 0.14 },
  { months: 12, label: '12 Months', discount: 0.22 }
];

export const LOCKER_COUNT = 24;
export const LOCKER_RATE = 150;
export const WAITLIST_TOKEN = 200;

export const EXPENSE_CATEGORIES = [
  'Electricity / AC',
  'Wi-Fi / Internet',
  'RO Water',
  'Staff Salary',
  'Housekeeping',
  'Rent',
  'Repairs',
  'Miscellaneous'
];

export const TICKET_CATEGORIES = ['Wi-Fi', 'AC', 'Water', 'Lighting', 'Housekeeping', 'Other'];

export const FEE_STATES = {
  paid: { label: 'Paid', tone: 'green' },
  expiring: { label: 'Expiring soon', tone: 'amber' },
  overdue: { label: 'Overdue', tone: 'coral' },
  pending: { label: 'Pending', tone: 'indigo' }
};

export const NAV_ITEMS = [
  {
    group: 'Floor Operations',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
      { to: '/seats', label: 'Seat Map', icon: 'map' },
      { to: '/onboarding', label: 'New Admission', icon: 'userPlus' },
      { to: '/attendance', label: 'QR Attendance', icon: 'qr' }
    ]
  },
  {
    group: 'Revenue Desk',
    items: [
      { to: '/fees', label: 'Fees & Receipts', icon: 'wallet', badge: 'dues' },
      { to: '/operations', label: 'Lockers & P&L', icon: 'locker' },
      { to: '/waitlist', label: 'Waitlist & Tokens', icon: 'clock' }
    ]
  },
  {
    group: 'Workspace',
    items: [
      { to: '/admin', label: 'Multi-Branch Admin', icon: 'building' },
      { to: '/settings', label: 'Settings & API', icon: 'settings' }
    ]
  }
];

export const ROLE_META = {
  manager: { label: 'Branch Manager', short: 'Manager' },
  admin: { label: 'Super Admin', short: 'Super Admin' },
  student: { label: 'Student Portal', short: 'Student' }
};