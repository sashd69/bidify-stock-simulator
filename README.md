# Bidify: stock market simulator

A gamified stock market simulator for India. Practise buying and selling NSE stocks with ₹10,00,000 of virtual money, track how your picks perform, and work through trading challenges, with no real money at risk.

**Live demo:** https://bidify-stock-simulator.vercel.app

## Features

- **Dashboard:** portfolio value, available cash, today's gain or loss, total return, and a portfolio performance chart, plus a learning corner.
- **Portfolio:** allocation chart and a holdings table with average price, current price, total value and profit or loss per stock.
- **Markets and trading:** a stock list with price, daily change and volume, and a detail page for each stock with buy and sell.
- **Challenges:** goals such as trading volume or risk management, with progress bars, deadlines and virtual-cash rewards.
- **Leaderboard:** rankings across players.
- **Trading assistant:** an in-app chat helper that answers common questions (keyword-based replies).
- **Accounts:** sign up and log in, with protected routes for the app pages.

## Project status

- **Accounts:** real sign-up, sign-in, email confirmation and password reset (Supabase Auth).
- **Trading:** every order runs through one database function, `place_order`, which checks cash and shares and updates the wallet, holdings, order history and cash ledger in a single transaction.
- **Market:** 20 NSE stocks across 11 sectors, priced in rupees. Prices are **simulated** by the database (small moves every few seconds, about 1–2% a day) and labelled as such. Showing real NSE/BSE prices to the public needs an exchange data licence through an authorised vendor; the price layer is separate so a licensed feed can be added later.
- **Trading hours:** practise any time. The app explains real NSE/BSE hours (9:15 AM–3:30 PM IST).
- **Leaderboard:** your real portfolio value, ranked among sample players until real rankings arrive.

## Tech stack

React 18, TypeScript, Vite, Tailwind CSS, Chart.js (react-chartjs-2), Framer Motion, React Router, Lucide icons. Supabase (PostgreSQL, Auth, row-level security).

## Getting started

You need Node 18+ and a free [Supabase](https://supabase.com) project. Full step-by-step instructions are in [docs/SETUP.md](docs/SETUP.md). In short:

1. Create a Supabase project and run the four files in [`supabase/migrations`](supabase/migrations) in order.
2. Copy `.env.example` to `.env.local` and fill in your project URL and anon key.
3. Install and run:

```bash
npm install
npm run dev
```

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run test:db` | Runs the migrations on an in-memory Postgres (PGlite) and tests the trading and security rules. No Supabase needed. |

## Project structure

```
src/
  components/   layout, onboarding, chat helper, shared UI (dialogs, tooltips, states)
  contexts/     Auth, Market (prices) and Portfolio (wallet, trades) state
  lib/          Supabase client, formatting, validation, glossary
  pages/        Landing, Auth, Dashboard, Portfolio, Trading, Challenges, Leaderboard
supabase/
  migrations/   schema, row-level security, trading functions, seed stocks
tests/
  db.test.mjs   database tests
```

## Contributing

Issues and pull requests are welcome. For a larger change, please open an issue first to discuss it.

1. Fork the repository and create a branch.
2. Make your change and run `npm run lint` and `npm run build`.
3. Open a pull request describing what changed and why.

## License

[MIT](LICENSE) © 2025 Sashank Datta

---

The first version was scaffolded with [Bolt](https://bolt.new/~/sb1-d3v7go4m).
