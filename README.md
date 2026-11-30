# Bidify: stock market simulator

A gamified trading simulator. Practise buying and selling stocks with virtual money, track how your picks perform, and work through trading challenges, with no real money at risk.

**Live demo:** https://bidify-stock-simulator.vercel.app

## Features

- **Dashboard:** portfolio value, available cash, today's gain or loss, total return, and a portfolio performance chart, plus a market news panel.
- **Portfolio:** allocation chart and a holdings table with average price, current price, total value and profit or loss per stock.
- **Markets and trading:** a stock list with price, daily change and volume, and a detail page for each stock with buy and sell.
- **Challenges:** goals such as trading volume or risk management, with progress bars, deadlines and virtual-cash rewards.
- **Leaderboard:** rankings across players.
- **Trading assistant:** an in-app chat helper that answers common questions (keyword-based replies).
- **Accounts:** sign up and log in, with protected routes for the app pages.

## Project status

This version is a front-end prototype:

- Stock prices, news, holdings, challenges and the leaderboard come from a simulated dataset in [`src/utils/mockData.ts`](src/utils/mockData.ts).
- Sign-in is simulated in the browser (stored in `localStorage`).
- [`supabase/migrations`](supabase/migrations) contains the database schema for the backend: `profiles`, `transactions` and `holdings` tables with row-level security, so each user can only read and change their own data. It is not wired into the app yet.

Contributions toward a real backend and live market data are welcome.

## Tech stack

React 18, TypeScript, Vite, Tailwind CSS, Chart.js (react-chartjs-2), Framer Motion, React Router, Lucide icons. Supabase (PostgreSQL) schema for the planned backend.

## Getting started

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

Other scripts: `npm run build` (production build), `npm run preview` (serve the build), `npm run lint`.

## Project structure

```
src/
  components/   Layout (navbar, sidebar), auth route guard, chat assistant
  contexts/     AuthContext (sign-in state)
  pages/        Landing, Auth, Dashboard, Portfolio, Trading, Challenges, Leaderboard
  utils/        mockData.ts (simulated market data)
supabase/
  migrations/   database schema and row-level security policies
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
