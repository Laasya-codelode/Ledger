# The Ledger — Expense Tracker

A personal expense tracker with authentication, interactive charts, and local persistence. Built with React, Vite, and Recharts, styled with a custom "deep pine ink & receipt paper" theme.

![tech](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white) ![tech](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white) ![tech](https://img.shields.io/badge/Recharts-2-8884d8)

## Features

- **Authentication** — create an account and sign in with a username + passphrase
- **Charts** — a category breakdown donut chart for the current month, and a 6-month income vs. expense bar chart (Recharts)
- **Database** — all accounts and entries persist locally via the browser's `localStorage`
- Add income and expense entries with category, amount, date, and notes
- Full transaction history with filtering (all / income / expense)
- Delete entries
- Dashboard with balance, income, and expense summary cards
- Responsive layout down to mobile

## Getting started

```bash
# install dependencies
npm install

# start the dev server
npm run dev

# build for production
npm run build

# preview the production build
npm run preview
```

The app runs at `http://localhost:5173` by default.

## Tech stack

- [React 18](https://react.dev/)
- [Vite 5](https://vitejs.dev/)
- [Recharts](https://recharts.org/) for the pie and bar charts
- [lucide-react](https://lucide.dev/) for icons
- No CSS framework — all styling is hand-written, scoped CSS (see `src/App.jsx`)

## Project structure

```
the-ledger/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   └── receipt.svg
└── src/
    ├── main.jsx        # React entry point
    ├── App.jsx          # All UI + app logic
    ├── index.css        # Global reset
    └── lib/
        └── storage.js   # localStorage persistence layer
```

## About persistence & auth

Data is stored per-browser in `localStorage` under the `ledger:*` namespace — there's no server, so accounts and entries won't sync across devices, and clearing site data will erase them.

The authentication here is intentionally simple (plaintext passphrase comparison against `localStorage`) and is meant as a UI/UX layer, **not real security**. If you want this to be production-ready:

- Swap `src/lib/storage.js` for calls to a real backend (e.g. [Supabase](https://supabase.com/), [Firebase](https://firebase.google.com/), or your own API)
- Hash and salt passwords server-side, never compare them in the client
- Consider a proper auth provider (Clerk, Auth0, NextAuth, Supabase Auth, etc.)

## License

MIT — do whatever you'd like with this.
