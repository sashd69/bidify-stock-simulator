import { Newspaper } from 'lucide-react';

/*
 * PHASE 1: sample headlines, clearly labelled. The old version linked every headline to "#",
 * which looked clickable but went nowhere. PHASE 3 replaces this with real company news from the
 * market data provider (with working links to the source).
 */
const sampleNews = [
  { id: 1, title: 'How earnings reports can move a stock’s price', symbol: 'AAPL' },
  { id: 2, title: 'Why electric-vehicle makers’ shares swing more than most', symbol: 'TSLA' },
  { id: 3, title: 'Cloud computing: what investors watch in tech results', symbol: 'MSFT' },
  { id: 4, title: 'Retail stocks and the holiday shopping season', symbol: 'AMZN' },
];

const StockNews = () => (
  <section aria-labelledby="news-heading" className="card">
    <div className="flex items-center justify-between gap-2 mb-4">
      <h2 id="news-heading" className="text-xl">
        Market news
      </h2>
      <span className="text-xs px-2 py-0.5 rounded border border-warning/50 text-warning">Sample headlines</span>
    </div>
    <ul className="divide-y divide-grid-blue/60">
      {sampleNews.map(n => (
        <li key={n.id} className="flex items-start gap-3 py-3">
          <Newspaper size={18} className="text-muted shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="inline-block px-1.5 py-0.5 text-xs font-semibold rounded bg-neon-blue/15 text-neon-blue mr-2">{n.symbol}</span>
            <span className="text-white">{n.title}</span>
          </div>
        </li>
      ))}
    </ul>
    <p className="text-xs text-muted mt-3">Live news from real sources arrives with live market data.</p>
  </section>
);

export default StockNews;
