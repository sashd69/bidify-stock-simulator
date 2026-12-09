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
  { id: 'sample-101', username: 'tradingmaster', portfolioValue: 152480.75 },
  { id: 'sample-102', username: 'stockguru', portfolioValue: 143950.3 },
  { id: 'sample-103', username: 'wallstreetpro', portfolioValue: 138720.6 },
  { id: 'sample-104', username: 'investorelite', portfolioValue: 129840.25 },
  { id: 'sample-105', username: 'marketwhiz', portfolioValue: 128350.1 },
  { id: 'sample-106', username: 'bullbearer', portfolioValue: 124567.8 },
  { id: 'sample-107', username: 'wealthbuilder', portfolioValue: 121980.5 },
  { id: 'sample-108', username: 'daytrader', portfolioValue: 96740.25 },
  { id: 'sample-109', username: 'steadysaver', portfolioValue: 102890.75 },
  { id: 'sample-110', username: 'investmentninja', portfolioValue: 98450.3 },
];
