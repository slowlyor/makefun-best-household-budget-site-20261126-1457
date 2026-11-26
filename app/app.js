/* Dompet Rumah — app logic: routing, dashboard, transactions, budgets, goals.
   All state lives in localStorage; every control updates the figures live. */

let state = loadState() || defaultState();
if (!loadState()) saveState(state);

let currentMonth = '2026-11';
let editingId = null;

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'tx-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- routing ---------- */
const VIEWS = ['dashboard', 'transactions', 'budgets', 'goals'];
function route() {
  const name = (location.hash.replace('#/', '') || 'dashboard').split('?')[0];
  const view = VIEWS.includes(name) ? name : 'dashboard';
  VIEWS.forEach(v => { $('view-' + v).hidden = v !== view; });
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === view));
  if (view === 'dashboard') renderDashboard();
  if (view === 'transactions') renderTransactions();
  if (view === 'budgets') renderBudgets();
  if (view === 'goals') renderGoals();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---------- helpers ---------- */
function monthTx(key) {
  return state.transactions.filter(t => monthKey(t.date) === key);
}
function monthTotals(key) {
  const income = monthTx(key).filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = monthTx(key).filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense, balance: income - expense, rate: income > 0 ? (income - expense) / income * 100 : 0 };
}
function categorySpend(key) {
  const map = {};
  monthTx(key).filter(t => t.type === 'expense').forEach(t => { map[t.category] = (map[t.category] || 0) + t.amount; });
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
}
function budgetStatus(cat, spent) {
  const limit = state.budgets[cat] || 0;
  if (!limit) return { pct: 0, cls: 'ok', label: 'No limit set' };
  const pct = spent / limit * 100;
  if (pct >= 100) return { pct, cls: 'over', label: 'Over budget' };
  if (pct >= 80) return { pct, cls: 'warn', label: 'Almost there' };
  return { pct, cls: 'ok', label: 'On track' };
}

/* ---------- dashboard ---------- */
function renderDashboard() {
  const t = monthTotals(currentMonth);
  const spent = categorySpend(currentMonth);
  const totalSpent = t.expense;
  const tile = (label, value, hint, cls) =>
    `<div class="stat ${cls || ''}"><div class="label">${label}</div><div class="value">${value}</div><p class="hint">${hint}</p></div>`;
  $('statTiles').innerHTML =
    tile('Income · ' + monthLabel(currentMonth), money(t.income), state.transactions.filter(x => monthKey(x.date) === currentMonth && x.type === 'income').length + ' payments in', 'income') +
    tile('Spent', money(t.expense), totalSpent > 0 ? 'across ' + spent.length + ' categories' : 'nothing spent yet', 'expense') +
    tile('Left over', money(t.balance), t.balance >= 0 ? 'money still in the pot' : 'spent more than came in', t.balance >= 0 ? 'good' : 'bad') +
    tile('Savings rate', t.rate.toFixed(0) + '%', t.rate >= 20 ? 'healthy — above the 20% rule of thumb' : 'aim for 20% of income saved', t.rate >= 20 ? 'good' : '');

  $('categoryBars').innerHTML = spent.length ? spent.map(([cat, amt]) => {
    const pct = totalSpent ? amt / totalSpent * 100 : 0;
    const st = budgetStatus(cat, amt);
    return `<div class="bar-row"><span class="bar-name">${esc(cat)}</span>` +
      `<span class="bar-track"><span class="bar-fill ${st.cls}" style="display:block;width:${Math.min(100, pct)}%"></span></span>` +
      `<span class="bar-amt">${money(amt)}</span></div>`;
  }).join('') : '<p class="empty-note">No spending recorded this month yet.</p>';

  // Trend: last six months ending at the selected month.
  const months = [];
  const [y, m] = currentMonth.split('-').map(Number);
  for (let i = 5; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    const tot = monthTotals(key);
    months.push({ label: d.toLocaleDateString('en-US', { month: 'short' }), income: tot.income, expense: tot.expense });
  }
  drawTrendChart($('trendChart'), months);
  const best = months.reduce((a, b) => (b.income - b.expense > a.income - a.expense ? b : a), months[0]);
  $('trendNote').textContent = 'Best month so far: ' + best.label + ' — kept ' + money(best.income - best.expense) + ' of its income.';

  const watch = Object.keys(state.budgets).map(cat => {
    const spentAmt = (spent.find(([c]) => c === cat) || [cat, 0])[1];
    return { cat, spentAmt, st: budgetStatus(cat, spentAmt) };
  }).sort((a, b) => b.st.pct - a.st.pct).slice(0, 3);
  $('budgetWatch').innerHTML = watch.map(w =>
    `<div class="bar-row"><span class="bar-name">${esc(w.cat)}<span class="pill ${w.st.cls}">${w.st.label}</span></span>` +
    `<span class="bar-track"><span class="bar-fill ${w.st.cls}" style="display:block;width:${Math.min(100, w.st.pct)}%"></span></span>` +
    `<span class="bar-amt">${money(w.spentAmt)} / ${money(state.budgets[w.cat])}</span></div>` +
    `<p class="bar-sub">${w.st.pct.toFixed(0)}% of the ${money(state.budgets[w.cat])} limit used</p>`
  ).join('');

  const recent = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  $('recentList').innerHTML = recent.map(txRow).join('');
}

/* ---------- transactions ---------- */
function txRow(t) {
  return `<li><span class="tx-dot ${t.type}" aria-hidden="true"></span>` +
    `<span class="tx-main"><span class="tx-note">${esc(t.note)}</span>` +
    `<span class="tx-meta">${esc(t.category)} · ${t.date}</span></span>` +
    `<span class="tx-amt ${t.type}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</span>` +
    `<span class="tx-actions"><button class="icon-btn" type="button" data-edit="${t.id}">Edit</button>` +
    `<button class="icon-btn danger" type="button" data-del="${t.id}">Delete</button></span></li>`;
}

function fillCategorySelects() {
  const cats = [...CATEGORIES.income, ...CATEGORIES.expense];
  $('fCategory').innerHTML = cats.map(c => `<option>${c}</option>`).join('');
  $('filterCategory').innerHTML = '<option value="all">All categories</option>' + cats.map(c => `<option>${c}</option>`).join('');
}

function renderTransactions() {
  const typeF = $('filterType').value, catF = $('filterCategory').value;
  const q = $('filterSearch').value.trim().toLowerCase();
  let list = [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  if (typeF !== 'all') list = list.filter(t => t.type === typeF);
  if (catF !== 'all') list = list.filter(t => t.category === catF);
  if (q) list = list.filter(t => (t.note + ' ' + t.category).toLowerCase().includes(q));
  $('txList').innerHTML = list.map(txRow).join('');
  $('txEmpty').hidden = list.length > 0;
  $('filterCount').textContent = list.length + ' of ' + state.transactions.length + ' transactions';
}

function openTxForm(editTx) {
  editingId = editTx ? editTx.id : null;
  $('txFormTitle').textContent = editTx ? 'Edit transaction' : 'Add transaction';
  $('txForm').hidden = false;
  $('txFormError').hidden = true;
  if (editTx) {
    $('fType').value = editTx.type; $('fAmount').value = editTx.amount;
    $('fCategory').value = editTx.category; $('fDate').value = editTx.date; $('fNote').value = editTx.note;
  } else {
    $('fType').value = 'expense'; $('fAmount').value = '';
    $('fCategory').value = 'Groceries'; $('fDate').value = '2026-11-26'; $('fNote').value = '';
  }
  $('fAmount').focus();
  $('txForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

$('addTxBtn').addEventListener('click', () => openTxForm(null));
$('txCancelBtn').addEventListener('click', () => { $('txForm').hidden = true; editingId = null; });
$('fType').addEventListener('change', () => {
  const cats = CATEGORIES[$('fType').value];
  $('fCategory').innerHTML = cats.map(c => `<option>${c}</option>`).join('');
});
$('txForm').addEventListener('submit', e => {
  e.preventDefault();
  const amount = parseFloat($('fAmount').value);
  const err = $('txFormError');
  if (!amount || amount <= 0) { err.textContent = 'Enter an amount greater than $0.'; err.hidden = false; return; }
  if (!$('fDate').value) { err.textContent = 'Pick a date for the transaction.'; err.hidden = false; return; }
  const tx = { id: editingId || uid(), type: $('fType').value, category: $('fCategory').value,
    amount: Math.round(amount * 100) / 100, date: $('fDate').value, note: $('fNote').value.trim() || $('fCategory').value };
  if (editingId) {
    const i = state.transactions.findIndex(t => t.id === editingId);
    if (i >= 0) state.transactions[i] = tx;
  } else state.transactions.push(tx);
  saveState(state); editingId = null; $('txForm').hidden = true;
  renderTransactions();
});
['filterType', 'filterCategory', 'filterSearch'].forEach(id => $(id).addEventListener('input', renderTransactions));

document.addEventListener('click', e => {
  const editBtn = e.target.closest('[data-edit]');
  const delBtn = e.target.closest('[data-del]');
  if (editBtn) {
    const tx = state.transactions.find(t => t.id === editBtn.dataset.edit);
    if (tx) openTxForm(tx);
  }
  if (delBtn) {
    const tx = state.transactions.find(t => t.id === delBtn.dataset.del);
    if (tx && confirm('Delete "' + tx.note + '" (' + money(tx.amount) + ')?')) {
      state.transactions = state.transactions.filter(t => t.id !== tx.id);
      saveState(state); renderTransactions();
    }
  }
});

/* ---------- budgets ---------- */
function renderBudgets() {
  const spent = Object.fromEntries(categorySpend(currentMonth));
  const rows = Object.keys(state.budgets).sort((a, b) => {
    const pa = budgetStatus(a, spent[a] || 0).pct, pb = budgetStatus(b, spent[b] || 0).pct;
    return pb - pa;
  }).map(cat => {
    const amt = spent[cat] || 0, limit = state.budgets[cat], st = budgetStatus(cat, amt);
    const left = limit - amt;
    return `<div class="bar-row" style="margin-bottom:4px"><span class="bar-name">${esc(cat)}<span class="pill ${st.cls}">${st.label}</span></span>` +
      `<span class="bar-track"><span class="bar-fill ${st.cls}" style="display:block;width:${Math.min(100, st.pct)}%"></span></span>` +
      `<span class="bar-amt">${money(amt)} / ${money(limit)}</span></div>` +
      `<p class="bar-sub" style="margin:0 0 14px">${st.pct.toFixed(0)}% used · ${left >= 0 ? money(left) + ' left this month' : money(-left) + ' over the limit'} · ` +
      `<label style="display:inline;font-weight:400;white-space:nowrap">Limit $<input type="number" min="0" step="10" value="${limit}" data-budget="${esc(cat)}" style="width:90px;padding:2px 6px;display:inline-block" aria-label="Monthly limit for ${esc(cat)}"></label></p>`;
  }).join('');
  $('budgetList').innerHTML = rows;
}
$('budgetList').addEventListener('change', e => {
  const input = e.target.closest('[data-budget]');
  if (!input) return;
  const v = parseFloat(input.value);
  if (!isNaN(v) && v >= 0) { state.budgets[input.dataset.budget] = Math.round(v); saveState(state); renderBudgets(); }
});

/* ---------- goals ---------- */
function renderGoals() {
  $('goalGrid').innerHTML = state.goals.map(g => {
    const pct = Math.min(100, g.saved / g.target * 100);
    const done = g.saved >= g.target;
    return `<article class="card goal-card ${done ? 'goal-done' : ''}"><h3>${esc(g.name)}</h3>` +
      `<p class="goal-amt">${money(g.saved)} <small>of ${money(g.target)}</small></p>` +
      `<div class="bar-track goal-bar"><div class="bar-fill ${done ? '' : 'warn'}" style="width:${pct}%"></div></div>` +
      `<p class="goal-pct">${pct.toFixed(0)}% saved · ${done ? 'Goal reached — well done!' : money(g.target - g.saved) + ' to go'}</p>` +
      `<div class="goal-actions">` +
      `<button class="btn ghost small" type="button" data-addfunds="${g.id}">+ Add $50</button>` +
      `<button class="btn ghost small" type="button" data-addfunds100="${g.id}">+ Add $100</button>` +
      `<button class="btn ghost small" type="button" data-delgoal="${g.id}">Remove</button>` +
      `</div></article>`;
  }).join('') || '<p class="empty-note">No goals yet — add your first one above.</p>';
}
$('addGoalBtn').addEventListener('click', () => { $('goalForm').hidden = false; $('gName').focus(); });
$('goalCancelBtn').addEventListener('click', () => { $('goalForm').hidden = true; });
$('goalForm').addEventListener('submit', e => {
  e.preventDefault();
  const target = parseFloat($('gTarget').value), saved = parseFloat($('gSaved').value) || 0;
  const err = $('goalFormError');
  if (!$('gName').value.trim()) { err.textContent = 'Give the goal a name.'; err.hidden = false; return; }
  if (!target || target <= 0) { err.textContent = 'Enter a target greater than $0.'; err.hidden = false; return; }
  if (saved < 0 || saved > target) { err.textContent = 'Already saved must be between $0 and the target.'; err.hidden = false; return; }
  state.goals.push({ id: uid(), name: $('gName').value.trim(), target: Math.round(target), saved: Math.round(saved) });
  saveState(state); $('goalForm').hidden = true; $('gName').value = ''; $('gTarget').value = ''; $('gSaved').value = '0';
  renderGoals();
});
$('goalGrid').addEventListener('click', e => {
  const add = e.target.closest('[data-addfunds], [data-addfunds100]');
  const del = e.target.closest('[data-delgoal]');
  if (add) {
    const g = state.goals.find(x => x.id === (add.dataset.addfunds || add.dataset.addfunds100));
    if (g) { g.saved = Math.min(g.target, g.saved + (add.dataset.addfunds100 ? 100 : 50)); saveState(state); renderGoals(); }
  }
  if (del) {
    const g = state.goals.find(x => x.id === del.dataset.delgoal);
    if (g && confirm('Remove the goal "' + g.name + '"?')) {
      state.goals = state.goals.filter(x => x.id !== g.id); saveState(state); renderGoals();
    }
  }
});

/* ---------- month picker & reset ---------- */
function initMonthPicker() {
  const keys = [...new Set(state.transactions.map(t => monthKey(t.date)))].sort().reverse();
  if (!keys.includes(currentMonth)) keys.unshift(currentMonth);
  $('monthSelect').innerHTML = keys.map(k => `<option value="${k}"${k === currentMonth ? ' selected' : ''}>${monthLabel(k)}</option>`).join('');
  $('monthSelect').addEventListener('change', () => { currentMonth = $('monthSelect').value; renderDashboard(); renderBudgets(); });
}
$('resetBtn').addEventListener('click', () => {
  if (confirm('Reset all data back to the sample household figures? Your changes will be lost.')) {
    state = defaultState(); saveState(state); currentMonth = '2026-11'; initMonthPicker(); route();
  }
});

/* ---------- boot ---------- */
fillCategorySelects();
initMonthPicker();
route();
