/* Dompet Rumah — seed data and storage.
   Realistic sample household figures in USD for Sep–Nov 2026. The app stores
   the user's own data in localStorage under DOMPET_KEY; the seed is only the
   starting point and "Reset sample data" restores it. */

const DOMPET_KEY = 'dompet-rumah-v1';

const CATEGORIES = {
  income: ['Salary', 'Freelance', 'Refund', 'Other income'],
  expense: ['Housing', 'Groceries', 'Utilities', 'Transport', 'Dining out', 'Entertainment', 'Health', 'Shopping', 'Other']
};

const DEFAULT_BUDGETS = {
  'Housing': 1500,
  'Groceries': 650,
  'Utilities': 220,
  'Transport': 280,
  'Dining out': 240,
  'Entertainment': 150,
  'Health': 180,
  'Shopping': 200,
  'Other': 120
};

const DEFAULT_GOALS = [
  { id: 'g1', name: 'Emergency fund', target: 6000, saved: 3850 },
  { id: 'g2', name: 'Family holiday — Bali', target: 2400, saved: 1150 },
  { id: 'g3', name: 'New washing machine', target: 700, saved: 700 }
];

function seedTransactions() {
  // [date, type, category, amount, note] — a typical two-income household.
  const rows = [
    // September 2026
    ['2026-09-01', 'income', 'Salary', 4800, 'Monthly salary — Maya'],
    ['2026-09-01', 'income', 'Salary', 2900, 'Monthly salary — Dan'],
    ['2026-09-02', 'expense', 'Housing', 1450, 'Monthly rent'],
    ['2026-09-03', 'expense', 'Groceries', 132.40, 'Weekly shop at Green Mart'],
    ['2026-09-04', 'expense', 'Transport', 48, 'Bus pass top-up'],
    ['2026-09-06', 'expense', 'Utilities', 96.20, 'Electricity bill'],
    ['2026-09-07', 'expense', 'Dining out', 54.75, 'Dinner at Sari Rasa'],
    ['2026-09-10', 'expense', 'Groceries', 118.90, 'Weekly shop at Green Mart'],
    ['2026-09-12', 'income', 'Freelance', 420, 'Weekend design project'],
    ['2026-09-13', 'expense', 'Entertainment', 38, 'Cinema tickets'],
    ['2026-09-15', 'expense', 'Health', 64.50, 'Pharmacy — vitamins'],
    ['2026-09-17', 'expense', 'Groceries', 141.25, 'Weekly shop at Green Mart'],
    ['2026-09-18', 'expense', 'Transport', 62.30, 'Fuel'],
    ['2026-09-20', 'expense', 'Shopping', 89.99, 'Kids school shoes'],
    ['2026-09-22', 'expense', 'Dining out', 41.20, 'Lunch with colleagues'],
    ['2026-09-24', 'expense', 'Groceries', 126.80, 'Weekly shop at Green Mart'],
    ['2026-09-26', 'expense', 'Utilities', 58.40, 'Water bill'],
    ['2026-09-28', 'expense', 'Entertainment', 24.99, 'Streaming subscription'],
    // October 2026
    ['2026-10-01', 'income', 'Salary', 4800, 'Monthly salary — Maya'],
    ['2026-10-01', 'income', 'Salary', 2900, 'Monthly salary — Dan'],
    ['2026-10-02', 'expense', 'Housing', 1450, 'Monthly rent'],
    ['2026-10-03', 'expense', 'Groceries', 148.60, 'Weekly shop at Green Mart'],
    ['2026-10-05', 'expense', 'Utilities', 112.75, 'Electricity bill'],
    ['2026-10-06', 'expense', 'Transport', 55, 'Bus pass top-up'],
    ['2026-10-08', 'expense', 'Health', 145, 'Dental check-up'],
    ['2026-10-10', 'expense', 'Groceries', 129.40, 'Weekly shop at Green Mart'],
    ['2026-10-11', 'expense', 'Dining out', 68.50, 'Birthday dinner'],
    ['2026-10-14', 'income', 'Freelance', 380, 'Logo refresh for a local cafe'],
    ['2026-10-15', 'expense', 'Shopping', 112.40, 'Winter jackets for the kids'],
    ['2026-10-17', 'expense', 'Groceries', 155.10, 'Weekly shop at Green Mart'],
    ['2026-10-19', 'expense', 'Transport', 58.90, 'Fuel'],
    ['2026-10-21', 'expense', 'Entertainment', 42, 'Family movie night'],
    ['2026-10-24', 'expense', 'Groceries', 138.25, 'Weekly shop at Green Mart'],
    ['2026-10-26', 'expense', 'Utilities', 61.10, 'Water bill'],
    ['2026-10-27', 'expense', 'Dining out', 47.80, 'Takeaway — pizza night'],
    ['2026-10-29', 'expense', 'Other', 35, 'School fundraiser'],
    // November 2026 (current month)
    ['2026-11-01', 'income', 'Salary', 4800, 'Monthly salary — Maya'],
    ['2026-11-01', 'income', 'Salary', 2900, 'Monthly salary — Dan'],
    ['2026-11-02', 'expense', 'Housing', 1450, 'Monthly rent'],
    ['2026-11-03', 'expense', 'Groceries', 152.30, 'Weekly shop at Green Mart'],
    ['2026-11-04', 'expense', 'Transport', 48, 'Bus pass top-up'],
    ['2026-11-05', 'expense', 'Utilities', 104.60, 'Electricity bill'],
    ['2026-11-07', 'expense', 'Groceries', 127.85, 'Weekly shop at Green Mart'],
    ['2026-11-09', 'income', 'Freelance', 650, 'Website for a neighbourhood bakery'],
    ['2026-11-10', 'expense', 'Dining out', 72.40, 'Dinner at Sari Rasa'],
    ['2026-11-12', 'expense', 'Health', 58.25, 'Pharmacy — cold medicine'],
    ['2026-11-14', 'expense', 'Groceries', 143.55, 'Weekly shop at Green Mart'],
    ['2026-11-15', 'expense', 'Entertainment', 39.99, 'Concert tickets'],
    ['2026-11-17', 'expense', 'Transport', 64.10, 'Fuel'],
    ['2026-11-18', 'expense', 'Shopping', 76.50, 'New kettle and towels'],
    ['2026-11-20', 'expense', 'Groceries', 118.70, 'Weekly shop at Green Mart'],
    ['2026-11-21', 'expense', 'Dining out', 58.90, 'Lunch with friends'],
    ['2026-11-23', 'expense', 'Utilities', 59.80, 'Water bill'],
    ['2026-11-24', 'expense', 'Other', 28.50, 'Gift wrap and cards'],
    ['2026-11-25', 'expense', 'Groceries', 96.40, 'Market run — fruit and veg']
  ];
  return rows.map((r, i) => ({
    id: 'seed-' + (i + 1),
    date: r[0], type: r[1], category: r[2], amount: r[3], note: r[4]
  }));
}

function defaultState() {
  return {
    transactions: seedTransactions(),
    budgets: { ...DEFAULT_BUDGETS },
    goals: DEFAULT_GOALS.map(g => ({ ...g }))
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(DOMPET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.transactions)) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

function saveState(state) {
  localStorage.setItem(DOMPET_KEY, JSON.stringify(state));
}

function money(n) {
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function monthKey(dateStr) { return dateStr.slice(0, 7); } // "2026-11"

function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}
