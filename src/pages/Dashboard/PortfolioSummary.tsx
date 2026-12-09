import { Layers, Wallet, BarChart3, TrendingUp } from 'lucide-react';
import { usePortfolio } from '../../contexts/PortfolioContext';
import { formatMoney } from '../../lib/format';
import { Change } from '../../components/ui/Change';
import { InfoTip } from '../../components/ui/InfoTip';
import { GlossaryKey } from '../../lib/glossary';

function StatCard({
  label,
  term,
  icon,
  value,
  footer,
}: {
  label: string;
  term: GlossaryKey;
  icon: React.ReactNode;
  value: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="card p-5 flex flex-col justify-between gap-3 min-h-[8.5rem]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-muted text-sm flex items-center gap-1.5">
          {label} <InfoTip term={term} />
        </p>
        <span className="text-neon-blue" aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className="text-2xl font-semibold num">{value}</p>
      <div className="text-sm">{footer}</div>
    </div>
  );
}

const PortfolioSummary = () => {
  const { totalValue, cash, investedValue, totalReturn, totalReturnPercent, dayChange, dayChangePercent, holdings } = usePortfolio();
  const cashShare = totalValue ? (cash / totalValue) * 100 : 100;

  return (
    <section aria-label="Summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard
        label="Portfolio value"
        term="portfolioValue"
        icon={<Layers size={22} />}
        value={formatMoney(totalValue)}
        footer={<span className="text-muted">Cash + {holdings.length} stock{holdings.length === 1 ? '' : 's'}</span>}
      />
      <StatCard
        label="Cash"
        term="cash"
        icon={<Wallet size={22} />}
        value={formatMoney(cash)}
        footer={<span className="text-muted">{cashShare.toFixed(1)}% of your portfolio</span>}
      />
      <StatCard
        label="Today’s change"
        term="dayChange"
        icon={<BarChart3 size={22} />}
        value={<Change value={dayChange} percent={dayChangePercent} size={18} className="text-xl" />}
        footer={<span className="text-muted">{holdings.length ? `On ${formatMoney(investedValue)} invested` : 'Buy a stock to see this move'}</span>}
      />
      <StatCard
        label="Total return"
        term="totalReturn"
        icon={<TrendingUp size={22} />}
        value={<Change value={totalReturn} size={18} className="text-xl" />}
        footer={
          <span className="text-muted">
            <Change value={totalReturn} percent={totalReturnPercent} showMoney={false} /> since you started with ₹10,00,000
          </span>
        }
      />
    </section>
  );
};

export default PortfolioSummary;
