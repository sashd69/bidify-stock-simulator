import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, ShoppingCart, PieChart, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Modal } from '../ui/Modal';
import { DISCLAIMER } from '../ui/Disclaimer';

const steps = [
  {
    icon: Wallet,
    title: 'You start with ₹10,00,000 of virtual money',
    body: (
      <>
        <p>It isn’t real money, so you can experiment, make mistakes and learn without any risk.</p>
        <p className="text-muted text-sm">{DISCLAIMER}</p>
      </>
    ),
  },
  {
    icon: ShoppingCart,
    title: 'Buy shares on the Trade page',
    body: (
      <>
        <p>
          Pick a company, choose how many <strong>shares</strong> (small pieces of the company) you want, and check the
          total before you confirm.
        </p>
        <p>The cost comes out of your cash. When you sell, the money goes back in.</p>
        <p className="text-muted text-sm">
          You’ll trade well-known NSE companies like Reliance, TCS and HDFC Bank. Prices are simulated, so you can practise
          any time, not just during market hours.
        </p>
      </>
    ),
  },
  {
    icon: PieChart,
    title: 'Watch how your picks do',
    body: (
      <>
        <p>
          Your <strong>Portfolio</strong> shows what you own and whether each stock is up (green ▲) or down (red ▼) since
          you bought it.
        </p>
        <p>
          Not sure what a word means? Look for the <span className="text-neon-cyan">ⓘ</span> next to it.
        </p>
      </>
    ),
  },
];

/** A short 3-step introduction shown once after sign-up. Reopen it any time from “How Bidify works”. */
export default function Onboarding() {
  const { user, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const nextBtn = useRef<HTMLButtonElement>(null);

  if (!user || user.onboarded) return null;

  const finish = (goTrade: boolean) => {
    completeOnboarding();
    setStep(0);
    if (goTrade) navigate('/trading');
  };

  const { icon: Icon, title, body } = steps[step];
  const last = step === steps.length - 1;

  return (
    <Modal open onClose={() => finish(false)} title={`Welcome to Bidify${user.username ? `, ${user.username}` : ''}`} initialFocus={nextBtn}>
      <div aria-live="polite">
        <p className="text-sm text-muted mb-4">
          Step {step + 1} of {steps.length}
        </p>
        <div className="flex gap-4 items-start mb-6">
          <div className="shrink-0 w-12 h-12 rounded-full bg-neon-blue/15 text-neon-cyan flex items-center justify-center" aria-hidden="true">
            <Icon size={24} />
          </div>
          <div className="space-y-2 text-white/90">
            <h3 className="text-lg font-semibold text-white">{title}</h3>
            {body}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mb-5" aria-hidden="true">
        {steps.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-neon-cyan' : 'bg-grid-blue'}`} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => finish(false)} className="text-sm text-muted hover:text-white underline underline-offset-4 rounded">
          Skip intro
        </button>
        <div className="flex gap-2">
          {step > 0 && (
            <button type="button" onClick={() => setStep(s => s - 1)} className="neon-button px-4">
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </button>
          )}
          <button
            ref={nextBtn}
            type="button"
            onClick={() => (last ? finish(true) : setStep(s => s + 1))}
            className="neon-button-filled px-5"
          >
            {last ? 'Make my first trade' : 'Next'} <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
