# Income & Expense Tracker

A responsive, browser-based income and expense tracker built with **HTML5, CSS3 and vanilla JavaScript (ES6+)** only. Record money coming in and going out, and see your balance update instantly. Your data is saved in your browser, so it is still there when you come back.

**Live link:** _add your GitHub Pages / Netlify / Vercel URL here_

---

## Screenshots

Take these after you deploy and replace the placeholders. Save the images in the `screenshots/` folder.

| Desktop | Mobile | Dark mode |
|---|---|---|
| ![Desktop view](screenshots/desktop.png) | ![Mobile view](screenshots/mobile.png) | ![Dark mode](screenshots/dark.png) |

---

## Features

### Core (required)
- **Add a transaction** with description, amount, type (Income / Expense), category and date
- **Summary cards** for Total Income, Total Expenses and Current Balance, updated instantly
- **Transaction history** with income (green) and expenses (red) visually distinct, newest first
- **Delete a transaction**; the summary updates automatically
- **Form validation** with clear messages: no empty fields, and the amount must be a positive number
- **Friendly empty state** when there are no transactions
- **localStorage** saves your data, so it survives a page refresh
- **Filters** by type and by category

### Bonus (stretch)
- **Dark / light mode** toggle (follows your system setting at first, then remembers your choice)
- **Category-wise summary**: spending per category with simple CSS bars (the "Where your money went" chart)
- **Export to CSV** of all transactions
- **Second currency**: your balance in USD, EUR, GBP or AED, using `fetch` and `async/await` with a free exchange-rate API (no key needed)

### Responsive and accessible
- Works on mobile, tablet and laptop (CSS Grid and Flexbox, with breakpoints at 640px and 1024px)
- Semantic HTML (`header`, `main`, `section`, `form`, `footer`), a `<label>` for every input, a proper heading order and a descriptive page title
- Visible hover and keyboard focus states, a skip link, and screen-reader announcements when you add or delete

---

## Tech stack
- HTML5
- CSS3 (custom properties, Grid, Flexbox, media queries)
- Vanilla JavaScript (ES6+): arrow functions, `const`/`let`, template literals, destructuring, array methods, `async/await`
- No frameworks or libraries

## Project structure
```
income-expense-tracker/
├── index.html      page structure
├── style.css       layout, light/dark themes, responsive rules
├── script.js       app logic (add, delete, validate, save, filter, CSV, API)
├── README.md
├── .gitignore
└── screenshots/    put your screenshots here
```

## Setup and run

No install or build step is needed.

1. Unzip the project.
2. Open `index.html` in any modern browser (double-click it).

**Optional: run with a local server**
```bash
# Python
python -m http.server 8000
# then open http://localhost:8000
```
(VS Code's "Live Server" extension also works.)

> The page loads Google Fonts and the exchange-rate API from the internet. Without a connection the app still works fully; it just uses a fallback font and shows "Rate unavailable" for the second currency.

## Deploying (GitHub Pages)
1. Push the project to a public GitHub repository.
2. Go to **Settings → Pages**, choose the `main` branch and the `/ (root)` folder, then save.
3. Copy the live link into this README.

## How the code is organised (`script.js`)
| Section | What it does |
|---|---|
| Helpers | `formatMoney`, `formatDate`, `escapeHTML` |
| Storage | `loadTransactions`, `saveTransactions` (localStorage) |
| Calculations | `sumByType`, `expensesByCategory` |
| Rendering | `renderSummary`, `renderList`, `renderBreakdown` |
| Validation | `validate`, `setError` |
| Event handlers | `handleSubmit`, `handleDelete`, `handleTypeChange` |
| Stretch features | `exportCSV`, `loadRates`, `toggleTheme` |

## Testing
I ran an automated browser test that covers: adding income and expenses, all validation errors, the summary totals, delete, filters, saving after a refresh, dark mode, CSV export, the empty state, HTML-injection safety, and no horizontal scrolling at 375px, 768px and 1280px. All 35 checks passed with no console errors.

## AI usage note
AI (Claude) helped generate the first version of this project's code and README, and helped test it. _Edit this note to describe what you changed or learned yourself._ Make sure you understand every line before you submit, because you may be asked to explain it in a viva.

## Author
_Your name_
