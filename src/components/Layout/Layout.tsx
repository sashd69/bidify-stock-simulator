import { Outlet, useLocation } from 'react-router-dom';
import { Suspense, useEffect, useRef, useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import Onboarding from '../Onboarding/Onboarding';
import { Disclaimer } from '../ui/Disclaimer';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Spinner } from '../ui/States';

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const main = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // On navigation, move focus to the new page so keyboard and screen-reader users start at the top,
  // and close the mobile menu.
  useEffect(() => {
    setSidebarOpen(false);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-bg-dark grid-bg">
      <a
        href="#main"
        className="sr-only-focusable fixed top-2 left-2 z-[70] neon-button-filled bg-dark-blue"
      >
        Skip to main content
      </a>
      <Navbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="flex">
        <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main id="main" ref={main} tabIndex={-1} className="flex-1 min-w-0 px-4 py-6 sm:p-6 md:p-8 mt-16 focus:outline-none">
          <div className="max-w-7xl mx-auto space-y-8">
            <ErrorBoundary key={location.pathname}>
              <Suspense fallback={<Spinner />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
            <footer className="border-t border-grid-blue/40 pt-6 pb-20">
              <Disclaimer compact />
            </footer>
          </div>
        </main>
      </div>
      <Onboarding />
    </div>
  );
};

export default Layout;
