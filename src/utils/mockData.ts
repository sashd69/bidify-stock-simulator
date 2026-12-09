// Shared shapes plus the only remaining sample data: leaderboard players.
// Phase 4 replaces the sample players with real rankings from portfolio snapshots.

export interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  industry: string;
  volume: number;
}

export interface LeaderboardUser {
  id: string;
  username: string;
  portfolioValue: number;
}

export const mockLeaderboard: LeaderboardUser[] = [
  { id: 'sample-101', username: 'dalal_street_pro', portfolioValue: 1524807.5 },
  { id: 'sample-102', username: 'stockguru', portfolioValue: 1439503.0 },
  { id: 'sample-103', username: 'nifty_ninja', portfolioValue: 1387206.0 },
  { id: 'sample-104', username: 'investorelite', portfolioValue: 1298402.5 },
  { id: 'sample-105', username: 'marketwhiz', portfolioValue: 1283501.0 },
  { id: 'sample-106', username: 'bullbearer', portfolioValue: 1245678.0 },
  { id: 'sample-107', username: 'wealthbuilder', portfolioValue: 1219805.0 },
  { id: 'sample-108', username: 'daytrader', portfolioValue: 967402.5 },
  { id: 'sample-109', username: 'steadysaver', portfolioValue: 1028907.5 },
  { id: 'sample-110', username: 'investmentninja', portfolioValue: 984503.0 },
];
