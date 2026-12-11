/* =========================================================
   Income & Expense Tracker
   Vanilla JavaScript (ES6+). No frameworks.
   ========================================================= */

'use strict';

/* ---------- Constants ---------- */
const STORAGE_KEY = 'tracker.transactions';
const THEME_KEY = 'tracker.theme';
const BASE_CURRENCY = 'INR';
const RATE_API = `https://open.er-api.com/v6/latest/${BASE_CURRENCY}`;

const CATEGORIES = {
  income: ['Salary', 'Pocket money', 'Scholarship', 'Freelance', 'Gift', 'Other'],
  expense: ['Food', 'Transport', 'Books & study', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Other'],
};

/* ---------- DOM references ---------- */
const $ = (selector) => document.querySelector(selector);

const form = $('#transaction-form');
const fields = {
  description: $('#description'),
  amount: $('#amount'),
  date: $('#date'),
  category: $('#category'),
};
const submitBtn = $('#submit-btn');
const txList = $('#tx-list');
const emptyState = $('#empty-state');
const emptyTitle = $('#empty-title');
const emptyText = $('#empty-text');
const breakdownList = $('#breakdown');
const filterType = $('#filter-type');
const filterCategory = $('#filter-category');
const statusEl = $('#status');
const themeToggle = $('#theme-toggle');
const currencySelect = $('#currency-select');
const convertedEl = $('#converted-balance');

/* ---------- State ---------- */
let transactions = loadTransactions();
let rates = null; // filled in by the exchange-rate API

/* =========================================================
   Helpers
   ========================================================= */

/** Format a number as Indian Rupees, e.g. ₹1,250.00 */
const formatMoney = (value, currency = BASE_CURRENCY) =>
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
  }).format(value);

/** Today's date as YYYY-MM-DD in the user's local time zone */
const todayISO = () => {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now - offsetMs).toISOString().slice(0, 10);
};

/** Turn "2026-12-07" into "7 Dec 2026" (parsed as a local date, avoids time-zone shifts) */
const formatDate = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/** Escape user text before putting it in innerHTML (prevents HTML injection) */
const escapeHTML = (text) =>
  text.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));

const announce = (message) => { statusEl.textContent = message; };

/* =========================================================
   Storage
   ========================================================= */

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return []; // corrupted or blocked storage: start fresh
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch {
    announce('Could not save to this browser. Your changes will be lost on refresh.');
  }
}

/* =========================================================
   Calculations
   ========================================================= */

const sumByType = (list, type) =>
  list.filter((t) => t.type === type).reduce((total, { amount }) => total + amount, 0);

/** Expense totals per category, largest first */
const expensesByCategory = (list) => {
  const totals = list
    .filter((t) => t.type === 'expense')
    .reduce((acc, { category, amount }) => {
      acc[category] = (acc[category] ?? 0) + amount;
      return acc;
    }, {});
  return Object.entries(totals).sort(([, a], [, b]) => b - a);
};

/* =========================================================
   Rendering
   ========================================================= */

function renderSummary() {
  const income = sumByType(transactions, 'income');
  const expense = sumByType(transactions, 'expense');
  const balance = income - expense;

  $('#total-income').textContent = formatMoney(income);
  $('#total-expense').textContent = formatMoney(expense);
  $('#total-balance').textContent = formatMoney(balance);

  renderMeter(income, expense);
  renderConverted(balance);
}

/** Bar showing how much of the income has been spent */
function renderMeter(income, expense) {
  const fill = $('#meter-fill');
  const track = $('#meter');
  const text = $('#meter-text');

  if (income === 0 && expense === 0) {
    fill.style.width = '0%';
    fill.classList.remove('over');
    track.setAttribute('aria-label', 'No spending yet');
    text.textContent = 'Add your first transaction to get started.';
    return;
  }

  if (income === 0) {
    fill.style.width = '100%';
    fill.classList.add('over');
    text.textContent = 'You have spent money but recorded no income yet.';
    track.setAttribute('aria-label', text.textContent);
    return;
  }

  const percent = (expense / income) * 100;
  fill.style.width = `${Math.min(percent, 100)}%`;
  fill.classList.toggle('over', percent > 100);

  text.textContent = percent > 100
    ? `Spending is ${Math.round(percent - 100)}% above your income.`
    : `You have spent ${Math.round(percent)}% of your income.`;
  track.setAttribute('aria-label', text.textContent);
}

function getVisibleTransactions() {
  const type = filterType.value;
  const category = filterCategory.value;

  return transactions
    .filter((t) => type === 'all' || t.type === type)
    .filter((t) => category === 'all' || t.category === category)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

function renderList() {
  const visible = getVisibleTransactions();

  txList.innerHTML = visible
    .map(({ id, description, amount, type, category, date }) => {
      const sign = type === 'income' ? '+' : '−';
      return `
        <li class="tx ${type}">
          <span class="tx-icon" aria-hidden="true">${sign}</span>
          <span class="tx-title">${escapeHTML(description)}</span>
          <span class="tx-amount">
            <span class="visually-hidden">${type === 'income' ? 'Income' : 'Expense'}: </span>${sign}${formatMoney(amount)}
          </span>
          <span class="tx-meta">${escapeHTML(category)} · ${formatDate(date)}</span>
          <button type="button" class="tx-delete" data-id="${id}"
                  aria-label="Delete ${escapeHTML(description)}">Delete</button>
        </li>`;
    })
    .join('');

  // Empty state: either nothing recorded yet, or the filters hide everything
  const isEmpty = visible.length === 0;
  emptyState.hidden = !isEmpty;

  if (isEmpty) {
    const hasData = transactions.length > 0;
    emptyTitle.textContent = hasData ? 'No matching transactions' : 'No transactions yet';
    emptyText.textContent = hasData
      ? 'Try changing the filters to see more of your entries.'
      : 'Add your first income or expense using the form and it will show up here.';
  }
}

function renderBreakdown() {
  const rows = expensesByCategory(transactions);

  if (rows.length === 0) {
    breakdownList.innerHTML = '<li class="breakdown-empty">Your spending by category will appear here once you add an expense.</li>';
    return;
  }

  const [, largest] = rows[0];
  breakdownList.innerHTML = rows
    .map(([category, total]) => `
      <li>
        <div class="breakdown-top">
          <span>${escapeHTML(category)}</span>
          <span class="breakdown-amount">${formatMoney(total)}</span>
        </div>
        <div class="bar" aria-hidden="true"><span style="width:${(total / largest) * 100}%"></span></div>
      </li>`)
    .join('');
}

function render() {
  renderSummary();
  renderList();
  renderBreakdown();
}

/* =========================================================
   Category dropdowns
   ========================================================= */

const optionsHTML = (names) => names.map((n) => `<option value="${n}">${n}</option>`).join('');

function fillFormCategories() {
  const type = form.elements.type.value;
  fields.category.innerHTML = `<option value="">Choose a category</option>${optionsHTML(CATEGORIES[type])}`;
}

function fillFilterCategories() {
  const all = [...new Set([...CATEGORIES.income, ...CATEGORIES.expense])];
  filterCategory.innerHTML = `<option value="all">All</option>${optionsHTML(all)}`;
}

function updateSubmitLabel() {
  const type = form.elements.type.value;
  submitBtn.textContent = type === 'income' ? 'Add income' : 'Add expense';
}

/* =========================================================
   Form validation
   ========================================================= */

const setError = (name, message) => {
  const input = fields[name];
  const errorEl = $(`#${name}-error`);
  errorEl.textContent = message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
};

const clearErrors = () => Object.keys(fields).forEach((name) => setError(name, ''));

/** Returns { values, errors }. errors is empty when everything is valid. */
function validate() {
  const description = fields.description.value.trim();
  const amountRaw = fields.amount.value.trim();
  const amount = Number(amountRaw);
  const { date, category } = { date: fields.date.value, category: fields.category.value };
  const errors = {};

  if (!description) errors.description = 'Enter a description, for example "Pocket money".';

  if (!amountRaw) errors.amount = 'Enter an amount.';
  else if (!Number.isFinite(amount) || amount <= 0) errors.amount = 'Amount must be a number greater than 0.';
  else if (amount > 1_000_000_000) errors.amount = 'Amount is too large. Enter less than 1,000,000,000.';

  if (!date) errors.date = 'Pick a date.';
  if (!category) errors.category = 'Choose a category.';

  return {
    values: { description, amount: Math.round(amount * 100) / 100, date, category },
    errors,
  };
}

/* =========================================================
   Event handlers
   ========================================================= */

function handleSubmit(event) {
  event.preventDefault();
  clearErrors();

  const { values, errors } = validate();
  const errorNames = Object.keys(errors);

  if (errorNames.length > 0) {
    errorNames.forEach((name) => setError(name, errors[name]));
    fields[errorNames[0]].focus();
    return;
  }

  const type = form.elements.type.value;
  transactions.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
    type,
    ...values,
    createdAt: Date.now(),
  });

  saveTransactions();
  render();

  announce(`${type === 'income' ? 'Income' : 'Expense'} of ${formatMoney(values.amount)} added.`);

  // Reset the form but keep the chosen type and today's date
  fields.description.value = '';
  fields.amount.value = '';
  fields.category.value = '';
  fields.description.focus();
}

function handleDelete(event) {
  const button = event.target.closest('.tx-delete');
  if (!button) return;

  const removed = transactions.find((t) => t.id === button.dataset.id);
  transactions = transactions.filter((t) => t.id !== button.dataset.id);

  saveTransactions();
  render();
  if (removed) announce(`Deleted ${removed.description}.`);
}

function handleTypeChange() {
  fillFormCategories();
  updateSubmitLabel();
  setError('category', '');
}

/* =========================================================
   Stretch: CSV export
   ========================================================= */

const csvCell = (value) => `"${String(value).replace(/"/g, '""')}"`;

function exportCSV() {
  if (transactions.length === 0) {
    announce('There is nothing to export yet.');
    return;
  }

  const header = ['Date', 'Type', 'Description', 'Category', 'Amount (INR)'];
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ date, type, description, category, amount }) => [date, type, description, category, amount]);

  const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'income-expense-transactions.csv';
  link.click();
  URL.revokeObjectURL(url);

  announce('Transactions exported as CSV.');
}

/* =========================================================
   Stretch: currency conversion (fetch + async/await)
   ========================================================= */

async function loadRates() {
  try {
    const response = await fetch(RATE_API);
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    const data = await response.json();
    rates = data.rates;
  } catch (error) {
    rates = null;
    console.error('Could not load exchange rates:', error);
  }
  renderConverted(sumByType(transactions, 'income') - sumByType(transactions, 'expense'));
}

function renderConverted(balance) {
  const currency = currencySelect.value;

  if (rates === null) {
    convertedEl.textContent = 'Rate unavailable right now. Check your connection.';
    return;
  }
  convertedEl.textContent = `≈ ${formatMoney(balance * rates[currency], currency)}`;
}

/* =========================================================
   Stretch: dark / light theme
   ========================================================= */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
}

function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* storage blocked */ }

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved ?? (prefersDark ? 'dark' : 'light'));
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY, next); } catch { /* storage blocked */ }
}

/* =========================================================
   Init
   ========================================================= */

function init() {
  initTheme();
  fillFormCategories();
  fillFilterCategories();
  updateSubmitLabel();
  fields.date.value = todayISO();
  render();
  loadRates();

  form.addEventListener('submit', handleSubmit);
  form.addEventListener('change', (e) => { if (e.target.name === 'type') handleTypeChange(); });
  txList.addEventListener('click', handleDelete);
  filterType.addEventListener('change', renderList);
  filterCategory.addEventListener('change', renderList);
  currencySelect.addEventListener('change', () =>
    renderConverted(sumByType(transactions, 'income') - sumByType(transactions, 'expense')));
  $('#export-btn').addEventListener('click', exportCSV);
  themeToggle.addEventListener('click', toggleTheme);
}

init();
