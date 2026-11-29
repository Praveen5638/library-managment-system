import { EXAMS, ID_TYPES, PLANS, SHIFT_MAP, WAITLIST_TOKEN } from './constants';
import {
  SEATS,
  addDaysToKey,
  dateKey,
  daysUntil,
  isoAt,
  seatById,
  todayKey,
  uid
} from './utils';

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  'Ankit', 'Priya', 'Rohit', 'Neha', 'Saurabh', 'Kajal', 'Vivek', 'Shreya', 'Aman', 'Pooja',
  'Rahul', 'Sneha', 'Arjun', 'Divya', 'Harsh', 'Ritika', 'Nikhil', 'Anjali', 'Shivam', 'Tanvi',
  'Abhishek', 'Ishita', 'Manish', 'Garima', 'Pranav', 'Sakshi', 'Deepak', 'Kavya', 'Sandeep', 'Nidhi',
  'Yash', 'Preeti', 'Gaurav', 'Ananya', 'Vikram', 'Swati', 'Aditya', 'Megha', 'Suresh', 'Rupali'
];

const LAST_NAMES = [
  'Mishra', 'Srivastava', 'Yadav', 'Verma', 'Pandey', 'Singh', 'Patel', 'Gupta', 'Shukla', 'Tiwari',
  'Dwivedi', 'Chaturvedi', 'Agarwal', 'Saxena', 'Tripathi', 'Kashyap', 'Maurya', 'Dubey', 'Chauhan', 'Rathore'
];

const FATHERS = [
  'Rajesh', 'Suresh', 'Manoj', 'Vinod', 'Anil', 'Rakesh', 'Dinesh', 'Sunil', 'Mahesh', 'Pramod',
  'Ashok', 'Ramesh', 'Sanjay', 'Vijay', 'Naresh'
];

const BRANCH_SEEDS = [
  {
    id: 'br-pry',
    name: 'Prayagraj Scholars',
    city: 'Prayagraj',
    address: '2nd Floor, Sardar Patel Marg, Civil Lines, Prayagraj, UP 211001',
    phone: '9839100100',
    upiId: 'prayagrajscholars@okaxis',
    gstin: '09ABCDE1234F1Z5',
    gstEnabled: true,
    memberCount: 30,
    seed: 11
  },
  {
    id: 'br-del',
    name: 'Mukherjee Nagar Study Hub',
    city: 'New Delhi',
    address: 'B-14, Batra Cinema Road, Mukherjee Nagar, Delhi 110009',
    phone: '9871100200',
    upiId: 'mukherjeenagar.hub@okhdfcbank',
    gstin: '07PQRSX5678G1Z2',
    gstEnabled: true,
    memberCount: 21,
    seed: 27
  },
  {
    id: 'br-kota',
    name: 'Kota Aspire Library',
    city: 'Kota',
    address: 'Plot 21, Talwandi Main Road, Kota, Rajasthan 324005',
    phone: '9414100300',
    upiId: 'kota.aspire@okicici',
    gstin: '08LMNOP9012H1Z8',
    gstEnabled: false,
    memberCount: 13,
    seed: 43
  }
];

const SHIFT_WEIGHTS = [
  ['Morning', 3],
  ['Afternoon', 2.2],
  ['Evening', 2],
  ['Full Day', 1.8],
  ['Night', 0.7]
];

function weightedShift(rand) {
  const total = SHIFT_WEIGHTS.reduce((t, [, w]) => t + w, 0);
  let r = rand() * total;
  for (const [shift, w] of SHIFT_WEIGHTS) {
    r -= w;
    if (r <= 0) return shift;
  }
  return 'Morning';
}

function overlapsShift(existing, shift) {
  const A = SHIFT_MAP[existing];
  const B = SHIFT_MAP[shift];
  return A.start < B.end && B.start < A.end;
}

export function createInitialState() {
  const state = {
    version: 3,
    theme: 'light',
    role: 'manager',
    activeBranchId: 'br-pry',
    branches: [],
    members: [],
    payments: [],
    attendance: [],
    waitlist: [],
    expenses: [],
    tickets: [],
    settings: {
      receiptSeq: 1001,
      memberSeq: 1001,
      reminderDays: 3,
      autoReminder: true,
      parentAlerts: false,
      rfid: {
        enabled: false,
        endpoint: 'https://api.studydesk.pro/v1/door-events',
        apiKey: '',
        lastEventAt: null
      }
    }
  };

  const now = new Date();
  const today = todayKey();

  BRANCH_SEEDS.forEach((seed, bIdx) => {
    const rand = mulberry32(seed.seed);
    const branch = {
      id: seed.id,
      name: seed.name,
      city: seed.city,
      address: seed.address,
      phone: seed.phone,
      upiId: seed.upiId,
      gstin: seed.gstin,
      gstEnabled: seed.gstEnabled,
      rates: { Morning: 800, Afternoon: 800, Evening: 750, Night: 700, 'Full Day': 1400 },
      createdAt: addDaysToKey(today, -420 - bIdx * 60)
    };
    state.branches.push(branch);

    const branchMembers = [];
    const usedLockers = new Set();
    let lockerCursor = 1 + bIdx * 5;

    for (let i = 0; i < seed.memberCount; i++) {
      const shift = weightedShift(rand);

      let seat = null;
      for (let attempt = 0; attempt < 90; attempt++) {
        const candidate = 1 + Math.floor(rand() * SEATS.length);
        const clash = branchMembers.find(
          (m) => m.seat === candidate && overlapsShift(m.shift, shift)
        );
        if (!clash) {
          seat = candidate;
          break;
        }
      }
      if (!seat) continue;

      const seatMeta = seatById(seat);
      const planMonths = [1, 3, 6, 12][Math.floor(rand() * 4)];
      const startedAt = addDaysToKey(today, -Math.floor(rand() * 200) - 4);

      const bucket = rand();
      let validTill;
      if (bucket < 0.6) validTill = addDaysToKey(today, 6 + Math.floor(rand() * 42));
      else if (bucket < 0.79) validTill = addDaysToKey(today, 1 + Math.floor(rand() * 3));
      else validTill = addDaysToKey(today, -1 - Math.floor(rand() * 16));

      const past = daysUntil(validTill) < 0;
      const status = past || rand() < 0.14 ? 'due' : 'paid';

      let locker = '';
      if (rand() < 0.34 && lockerCursor <= 24) {
        let code = `L-${String(lockerCursor).padStart(2, '0')}`;
        while (usedLockers.has(code) && lockerCursor < 24) {
          lockerCursor += 1;
          code = `L-${String(lockerCursor).padStart(2, '0')}`;
        }
        usedLockers.add(code);
        locker = code;
        lockerCursor += 1;
      }

      const member = {
        id: uid('m'),
        memberId: `SDP-${state.settings.memberSeq++}`,
        branchId: seed.id,
        name: `${FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)]}`,
        fatherName: `${FATHERS[Math.floor(rand() * FATHERS.length)]} ${LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)]}`,
        phone: String(9300000000 + seed.seed * 1000000 + i * 7919).slice(0, 10),
        exam: EXAMS[Math.floor(rand() * EXAMS.length)],
        idType: ID_TYPES[Math.floor(rand() * ID_TYPES.length)],
        idLast4: String(1000 + Math.floor(rand() * 9000)),
        photo: null,
        seat,
        zoneId: seatMeta.zoneId,
        shift,
        locker,
        planMonths,
        monthlyFee: branch.rates[shift],
        startedAt,
        validTill,
        status,
        paymentMode: rand() < 0.7 ? 'UPI' : 'Cash',
        createdAt: isoAt(startedAt, 10, 30),
        rfid: `RF-${(seed.seed * 1000 + i).toString(16).toUpperCase()}`
      };
      branchMembers.push(member);
      state.members.push(member);

      /* — attendance history — */
      for (let dayOffset = 24; dayOffset >= 0; dayOffset--) {
        const key = addDaysToKey(today, -dayOffset);
        if (key < startedAt) continue;
        if (rand() > 0.78) continue;

        const shiftDef = SHIFT_MAP[shift];
        let inAt;
        let outAt = null;

        if (dayOffset === 0) {
          const minsAgo = 35 + Math.floor(rand() * 200);
          inAt = new Date(now.getTime() - minsAgo * 60000).toISOString();
          if (rand() < 0.4) {
            outAt = new Date(new Date(inAt).getTime() + (150 + Math.floor(rand() * 240)) * 60000).toISOString();
          }
        } else {
          const jitter = Math.floor(rand() * 55);
          inAt = isoAt(key, Math.floor(shiftDef.start / 60), jitter);
          const duration = 150 + Math.floor(rand() * 260);
          outAt = new Date(new Date(inAt).getTime() + duration * 60000).toISOString();
        }

        state.attendance.push({
          id: uid('att'),
          memberId: member.id,
          branchId: seed.id,
          date: key,
          inAt,
          outAt
        });
      }

      /* — payment history — */
      const payCount = status === 'paid' ? 1 + Math.floor(rand() * 3) : rand() < 0.45 ? 1 : 0;
      for (let p = 0; p < payCount; p++) {
        const ago = p === 0 ? Math.floor(rand() * 8) : 35 + Math.floor(rand() * 150);
        const payDate = addDaysToKey(today, -ago);
        const amount = member.monthlyFee + (member.locker ? 150 : 0);
        state.payments.push({
          id: uid('pay'),
          receiptNo: `SD-${state.settings.receiptSeq++}`,
          branchId: seed.id,
          memberId: member.id,
          amount,
          mode: rand() < 0.7 ? 'UPI' : 'Cash',
          months: planMonths,
          note: p === 0 ? 'Fee renewal' : 'Monthly fee',
          date: payDate,
          createdAt: isoAt(payDate, 11, Math.floor(rand() * 50))
        });
      }
    }

    /* — expenses — */
    for (let mOff = 0; mOff < 6; mOff++) {
      const base = new Date(now.getFullYear(), now.getMonth() - mOff, 1);
      const key = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}`;
      const entries = [
        ['Rent', 16000 + Math.round(rand() * 9000)],
        ['Electricity / AC', 5200 + Math.round(rand() * 3800)],
        ['Wi-Fi / Internet', 1499],
        ['RO Water', 1200],
        ['Staff Salary', 13000 + Math.round(rand() * 6000)],
        ['Housekeeping', 2200 + Math.round(rand() * 900)]
      ];
      entries.forEach(([category, amount], idx) => {
        state.expenses.push({
          id: uid('exp'),
          branchId: seed.id,
          category,
          title: category,
          amount,
          date: `${key}-${String(5 + idx * 3).padStart(2, '0')}`,
          createdAt: isoAt(`${key}-05`, 9, 0)
        });
      });
    }
  });

  /* — waitlist — */
  const waitSeed = [
    { branchId: 'br-pry', name: 'Shalini Rastogi', phone: '9839001201', exam: 'UPSC CSE', zoneId: 'ac', shift: 'Full Day', days: 2, status: 'waiting' },
    { branchId: 'br-pry', name: 'Imran Khan', phone: '9839001202', exam: 'SSC CGL / CHSL', zoneId: 'silent', shift: 'Morning', days: 1, status: 'waiting' },
    { branchId: 'br-del', name: 'Aarti Bansal', phone: '9871001203', exam: 'Judiciary (PCS-J)', zoneId: 'discussion', shift: 'Evening', days: 3, status: 'waiting' }
  ];
  waitSeed.forEach((w) => {
    state.waitlist.push({
      id: uid('wl'),
      branchId: w.branchId,
      name: w.name,
      phone: w.phone,
      exam: w.exam,
      zoneId: w.zoneId,
      shift: w.shift,
      note: 'Advance token paid, awaiting seat',
      token: WAITLIST_TOKEN,
      tokenMode: 'UPI',
      status: w.status,
      createdAt: addDaysToKey(today, -w.days)
    });
  });

  /* — maintenance tickets — */
  const pryMembers = state.members.filter((m) => m.branchId === 'br-pry');
  const delMembers = state.members.filter((m) => m.branchId === 'br-del');
  if (pryMembers[2]) {
    state.tickets.push({
      id: uid('tk'),
      branchId: 'br-pry',
      memberId: pryMembers[2].id,
      category: 'AC',
      description: 'AC vent in Silent Zone row 2 is not cooling properly.',
      status: 'open',
      createdAt: new Date(now.getTime() - 26 * 3600000).toISOString()
    });
  }
  if (pryMembers[6]) {
    state.tickets.push({
      id: uid('tk'),
      branchId: 'br-pry',
      memberId: pryMembers[6].id,
      category: 'Wi-Fi',
      description: 'Wi-Fi drops every evening around 7 PM on the first floor.',
      status: 'in-progress',
      createdAt: new Date(now.getTime() - 52 * 3600000).toISOString()
    });
  }
  if (delMembers[1]) {
    state.tickets.push({
      id: uid('tk'),
      branchId: 'br-del',
      memberId: delMembers[1].id,
      category: 'Water',
      description: 'RO water dispenser needs servicing.',
      status: 'open',
      createdAt: new Date(now.getTime() - 8 * 3600000).toISOString()
    });
  }

  state.payments.sort((a, b) => (a.date < b.date ? 1 : -1));
  return state;
}

export const DEMO_BRANCH_NAMES = BRANCH_SEEDS.map((b) => b.name);