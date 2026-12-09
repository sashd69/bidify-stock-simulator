import { useNavigate } from 'react-router-dom';
import { Menu, X, Wallet, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePortfolio } from '../../contexts/PortfolioContext';
import { formatMoney } from '../../lib/format';
import { InfoTip } from '../ui/InfoTip';
import { Logo } from './Logo';

interface NavbarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const Navbar: React.FC<NavbarProps> = ({ sidebarOpen, setSidebarOpen }) => {
  const { user, logout } = useAuth();
  const { cash } = usePortfolio();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="fixed top-0 left-0 right-0 bg-dark-blue/90 backdrop-blur-md border-b border-grid-blue/40 h-16 z-30">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={sidebarOpen}
            aria-controls="app-sidebar"
            className="md:hidden p-2 -ml-2 rounded-md text-neon-blue hover:bg-grid-blue/30"
          >
            {sidebarOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>
          <Logo to="/dashboard" />
          <span className="hidden sm:inline-block text-[11px] uppercase tracking-wide px-2 py-0.5 rounded border border-neon-cyan/40 text-neon-cyan">
            Virtual money
          </span>
        </div>

        {user && (
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-grid-blue/40 rounded-md border border-grid-blue">
              <Wallet size={16} className="text-success" aria-hidden="true" />
              <span className="text-xs text-muted hidden sm:inline">Cash</span>
              <span className="text-success font-semibold num text-sm">{formatMoney(cash)}</span>
              <span className="hidden sm:inline-flex">
                <InfoTip term="cash" />
              </span>
            </div>
            <span className="hidden lg:block text-sm text-white" title={user.email}>
              {user.username}
            </span>
            {/* On phones, Log out lives in the menu so the header fits a 320px screen. */}
            <button type="button" onClick={handleLogout} className="hidden sm:inline-flex neon-button text-sm py-1.5 px-3">
              <LogOut size={16} aria-hidden="true" />
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
