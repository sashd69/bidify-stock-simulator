import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './contexts/AuthContext';
import { MarketProvider } from './contexts/MarketContext';
import { PortfolioProvider } from './contexts/PortfolioContext';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import Layout from './components/Layout/Layout';
import ChatBot from './components/Chat/ChatBot';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { Spinner } from './components/ui/States';
import LandingPage from './pages/LandingPage/LandingPage';

// Each page loads on demand, so the landing page doesn't download Chart.js and every other screen.
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const Portfolio = lazy(() => import('./pages/Portfolio/Portfolio'));
const Trading = lazy(() => import('./pages/Trading/Trading'));
const Leaderboard = lazy(() => import('./pages/Leaderboard/Leaderboard'));
const Challenges = lazy(() => import('./pages/Challenges/Challenges'));
const Login = lazy(() => import('./pages/Auth/Login'));
const Register = lazy(() => import('./pages/Auth/Register'));
const ForgotPassword = lazy(() => import('./pages/Auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/Auth/ResetPassword'));
const NotFound = lazy(() => import('./pages/NotFound'));

function App() {
  return (
    // reducedMotion="user": Framer Motion skips movement for people who ask their OS for less motion.
    <MotionConfig reducedMotion="user">
      <Router>
        <AuthProvider>
          <MarketProvider>
            <PortfolioProvider>
              <div className="scanline" aria-hidden="true" />
              <ErrorBoundary>
                <Suspense fallback={<Spinner className="min-h-screen" />}>
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />

                    <Route
                      element={
                        <ProtectedRoute>
                          <Layout />
                        </ProtectedRoute>
                      }
                    >
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/portfolio" element={<Portfolio />} />
                      <Route path="/trading" element={<Trading />} />
                      <Route path="/leaderboard" element={<Leaderboard />} />
                      <Route path="/challenges" element={<Challenges />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </ErrorBoundary>
              <ChatBot />
            </PortfolioProvider>
          </MarketProvider>
        </AuthProvider>
      </Router>
    </MotionConfig>
  );
}

export default App;
