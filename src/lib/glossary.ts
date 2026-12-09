// Plain-language explanations shown in the (i) tooltips. Keep each one to a sentence or two.

export const glossary = {
  portfolioValue: {
    term: 'Portfolio value',
    text: 'Everything you have: your cash plus what all your shares are worth at today’s prices.',
  },
  cash: {
    term: 'Cash',
    text: 'Virtual money you haven’t spent yet. You use it to buy shares. Selling shares adds cash back.',
  },
  invested: {
    term: 'Invested',
    text: 'What the shares you own are worth right now.',
  },
  totalReturn: {
    term: 'Total return',
    text: 'How much your portfolio has grown or shrunk since you started with ₹10,00,000.',
  },
  dayChange: {
    term: 'Today’s change',
    text: 'How much the shares you own moved since the market’s previous close.',
  },
  shares: {
    term: 'Shares',
    text: 'A share is a small piece of a company. Its price goes up and down as people buy and sell it.',
  },
  avgCost: {
    term: 'Average cost',
    text: 'The average price you paid per share, across all the times you bought this stock.',
  },
  marketValue: {
    term: 'Market value',
    text: 'Number of shares × today’s price. It’s what you’d get if you sold them all now.',
  },
  profitLoss: {
    term: 'Profit / loss',
    text: 'Market value minus what you paid. Positive means you’re up, negative means you’re down. It’s only “real” once you sell.',
  },
  change: {
    term: 'Change',
    text: 'How much the price moved today compared with yesterday’s closing price.',
  },
  volume: {
    term: 'Volume',
    text: 'How many shares were traded today. High volume means lots of people are buying and selling.',
  },
  marketOrder: {
    term: 'Market order',
    text: 'Buy or sell right away at the current price. The final price can differ slightly from what you see if it moves.',
  },
  marketHours: {
    term: 'Market hours',
    text: 'In real life, India’s stock exchanges (NSE and BSE) are open 9:15 AM–3:30 PM IST, Monday to Friday, except exchange holidays. Bidify’s prices are simulated, so you can practise any time.',
  },
  allocation: {
    term: 'Allocation',
    text: 'How your invested money is split between stocks. Spreading it out (diversifying) lowers the risk of one bad stock hurting you a lot.',
  },
} as const;

export type GlossaryKey = keyof typeof glossary;
