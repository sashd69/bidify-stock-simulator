import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, ShieldCheck, Trophy, Wallet, ShoppingCart, PieChart } from 'lucide-react';
import { motion } from 'framer-motion';
import CandlestickAnimation from './CandlestickAnimation';
import { useAuth } from '../../contexts/AuthContext';
import { Logo } from '../../components/Layout/Logo';
import { Disclaimer } from '../../components/ui/Disclaimer';
import { useDocumentTitle } from '../../lib/useDocumentTitle';

const features = [
  {
    icon: GraduationCap,
    title: 'Learn by doing',
    description: 'Buy and sell shares of well-known NSE companies as simulated prices move, and see what happens to your money.',
  },
  {
    icon: ShieldCheck,
    title: 'Zero risk',
    description: 'Everything uses virtual money. Make mistakes here instead of with your savings.',
  },
  {
    icon: Trophy,
    title: 'Challenges',
    description: 'Practice goals like diversifying across industries teach good habits step by step.',
  },
  {
    icon: PieChart,
    title: 'Plain-language help',
    description: 'Every trading term has a short explanation one tap away. No jargon required.',
  },
];

const steps = [
  { icon: Wallet, title: 'Get ₹10 lakh', text: 'Create a free account and receive ₹10,00,000 of virtual cash.' },
  { icon: ShoppingCart, title: 'Make a trade', text: 'Pick a company, choose how many shares, and confirm.' },
  { icon: PieChart, title: 'Track and learn', text: 'Watch your portfolio change and see what worked.' },
];

const LandingPage = () => {
  const { isAuthenticated } = useAuth();
  useDocumentTitle('Learn to trade with virtual money');

  return (
    <div className="min-h-screen grid-bg overflow-x-hidden">
      <header className="fixed top-0 left-0 right-0 z-20 bg-dark-blue/85 backdrop-blur-md h-16 border-b border-grid-blue/40">
        <div className="container-app h-full flex items-center justify-between gap-3">
          <Logo />
          <nav aria-label="Account" className="flex gap-2 sm:gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="neon-button-filled px-4">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="neon-button px-4">
                  Sign in
                </Link>
                <Link to="/register" className="neon-button-filled px-4">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="pt-28 pb-16 relative">
          <div className="container-app relative z-[1]">
            <div className="flex flex-col md:flex-row items-center justify-between gap-10">
              <motion.div className="max-w-xl" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
                <p className="inline-block text-xs uppercase tracking-wider px-2.5 py-1 rounded border border-neon-cyan/50 text-neon-cyan mb-4">
                  Virtual money · Free
                </p>
                <h1 className="text-gradient text-4xl md:text-5xl font-bold mb-4 leading-tight">Learn the stock market without risking a rupee</h1>
                <p className="text-white/90 mb-8 text-lg">
                  Bidify gives you ₹10,00,000 of virtual money to practise buying and selling Indian stocks like Reliance, TCS and
                  HDFC Bank, with simple explanations along the way.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link to={isAuthenticated ? '/dashboard' : '/register'} className="neon-button-filled py-3 px-7">
                    {isAuthenticated ? 'Go to dashboard' : 'Start practising'} <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                  <a href="#how-it-works" className="neon-button py-3 px-7">
                    How it works
                  </a>
                </div>
              </motion.div>

              <motion.div
                className="w-full md:w-1/2 flex justify-center"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6 }}
              >
                <CandlestickAnimation />
              </motion.div>
            </div>
          </div>
          <div className="absolute top-1/4 left-1/3 w-72 h-72 bg-neon-blue/20 rounded-full blur-[100px]" aria-hidden="true" />
          <div className="absolute bottom-1/4 right-1/3 w-72 h-72 bg-neon-cyan/20 rounded-full blur-[100px]" aria-hidden="true" />
        </section>

        <section id="how-it-works" aria-labelledby="how-heading" className="py-16 scroll-mt-16">
          <div className="container-app">
            <h2 id="how-heading" className="text-3xl font-bold text-center mb-10 text-gradient">
              How it works
            </h2>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="card flex gap-4 items-start">
                  <span className="shrink-0 w-10 h-10 rounded-full bg-neon-blue/15 text-neon-cyan flex items-center justify-center font-semibold" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <Icon size={18} className="text-neon-cyan" aria-hidden="true" /> {title}
                    </h3>
                    <p className="text-muted mt-1">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="features-heading" className="py-16 bg-gradient-to-b from-transparent to-dark-blue/60">
          <div className="container-app">
            <h2 id="features-heading" className="text-3xl font-bold text-center mb-10 text-gradient">
              Built for beginners
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map(({ icon: Icon, title, description }) => (
                <li key={title} className="card flex flex-col items-center text-center">
                  <span className="w-14 h-14 rounded-full glassmorphism flex items-center justify-center mb-4 text-neon-cyan" aria-hidden="true">
                    <Icon size={26} />
                  </span>
                  <h3 className="text-lg font-semibold mb-2 text-white">{title}</h3>
                  <p className="text-muted">{description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="cta-heading" className="py-16">
          <div className="container-app">
            <div className="card max-w-3xl mx-auto p-8 border-neon-blue/40 text-center">
              <h2 id="cta-heading" className="text-3xl font-bold mb-4 text-gradient">
                Ready for your first trade?
              </h2>
              <p className="text-white/90 mb-8">It takes a minute to sign up. No card, no UPI, no real money, ever.</p>
              <Link to={isAuthenticated ? '/trading' : '/register'} className="neon-button-filled py-3 px-8">
                {isAuthenticated ? 'Make a trade' : 'Create free account'} <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 border-t border-grid-blue/40 bg-dark-blue/60">
        <div className="container-app flex flex-col md:flex-row gap-4 md:items-center justify-between">
          <Logo />
          <div className="md:max-w-2xl">
            <Disclaimer compact />
            <p className="text-xs text-muted mt-2">© {new Date().getFullYear()} Bidify. For educational use.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
