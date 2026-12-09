import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, PieChart, LineChart, Trophy, Award, HelpCircle, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const navItems = [
  { path: '/dashboard', name: 'Dashboard', hint: 'Your overview', icon: Home },
  { path: '/trading', name: 'Trade', hint: 'Buy and sell stocks', icon: LineChart },
  { path: '/portfolio', name: 'Portfolio', hint: 'What you own', icon: PieChart },
  { path: '/challenges', name: 'Challenges', hint: 'Goals to practise', icon: Award },
  { path: '/leaderboard', name: 'Leaderboard', hint: 'Compare with others', icon: Trophy },
];

/*
 * Mobile: slides in from the left with a backdrop. Desktop: always visible.
 * Previously Framer Motion set an inline translateX(-100%) that overrode `md:translate-x-0`,
 * so on desktop the sidebar was pushed off-screen and left an empty column. Plain CSS classes fix it.
 */
const Sidebar: React.FC<SidebarProps> = ({ sidebarOpen, setSidebarOpen }) => {
  const { user, logout, restartOnboarding } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSidebarOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sidebarOpen, setSidebarOpen]);

  return (
    <>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-20 md:hidden" aria-hidden="true" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        id="app-sidebar"
        className={`fixed md:sticky top-0 left-0 z-20 h-screen w-64 md:w-60 shrink-0 flex flex-col
                    bg-dark-blue/95 md:bg-dark-blue/70 backdrop-blur-md border-r border-grid-blue/40 pt-20
                    transition-transform duration-300 md:translate-x-0
                    ${sidebarOpen ? 'translate-x-0' : '-translate-x-full invisible md:visible'}`}
      >
        <nav aria-label="Main" className="flex-1 overflow-y-auto">
          <ul className="px-3 space-y-1">
            {navItems.map(({ path, name, hint, icon: Icon }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-md ${
                      isActive
                        ? 'bg-neon-blue/20 text-white border border-neon-blue/60'
                        : 'text-white/85 border border-transparent hover:bg-grid-blue/50 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={20} aria-hidden="true" className={isActive ? 'text-neon-cyan' : 'text-muted'} />
                      <span className="flex flex-col leading-tight">
                        <span className="font-medium">{name}</span>
                        <span className="text-xs text-muted">{hint}</span>
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-3 border-t border-grid-blue/40">
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              restartOnboarding();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-white/85 hover:bg-grid-blue/50 hover:text-white"
          >
            <HelpCircle size={20} aria-hidden="true" className="text-muted" />
            <span className="font-medium">How Bidify works</span>
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="sm:hidden w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-white/85 hover:bg-grid-blue/50 hover:text-white"
          >
            <LogOut size={20} aria-hidden="true" className="text-muted" />
            <span className="font-medium">Log out{user ? ` (${user.username})` : ''}</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
