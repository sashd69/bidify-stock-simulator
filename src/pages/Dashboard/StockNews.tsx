import { BookOpen } from 'lucide-react';

/*
 * Short, evergreen lessons about how the Indian market works. Real news needs a licensed feed,
 * and made-up headlines about real companies could mislead, so the dashboard teaches instead.
 */
const lessons = [
  {
    id: 1,
    title: 'NSE and BSE: India’s two stock exchanges',
    text: 'Most large companies are listed on both. Prices are almost the same; the NIFTY 50 tracks 50 big NSE stocks and the SENSEX tracks 30 on the BSE.',
  },
  {
    id: 2,
    title: 'Why results season moves prices',
    text: 'Companies report earnings every quarter. When profits beat or miss what people expected, the share price can jump or fall quickly.',
  },
  {
    id: 3,
    title: 'Don’t put all your eggs in one basket',
    text: 'Owning stocks from different sectors, like IT, banking and FMCG, means one bad quarter in a single industry hurts you less.',
  },
  {
    id: 4,
    title: 'Real market hours',
    text: 'NSE and BSE trade 9:15 AM–3:30 PM IST on weekdays. Bidify’s prices are simulated, so you can practise any time.',
  },
];

const StockNews = () => (
  <section aria-labelledby="learn-heading" className="card">
    <div className="flex items-center justify-between gap-2 mb-4">
      <h2 id="learn-heading" className="text-xl">
        Learning corner
      </h2>
    </div>
    <ul className="divide-y divide-grid-blue/60">
      {lessons.map(l => (
        <li key={l.id} className="flex items-start gap-3 py-3">
          <BookOpen size={18} className="text-neon-cyan shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-white font-medium">{l.title}</h3>
            <p className="text-muted text-sm mt-0.5">{l.text}</p>
          </div>
        </li>
      ))}
    </ul>
  </section>
);

export default StockNews;
