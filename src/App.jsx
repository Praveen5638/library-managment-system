import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './lib/store';
import { AuthProvider, useAuth } from './lib/auth';
import { ToastProvider } from './components/ui';
import { ManagerShell } from './components/layout';
import Dashboard from './pages/Dashboard';
import SeatMap from './pages/SeatMap';
import Onboarding from './pages/Onboarding';
import Attendance from './pages/Attendance';
import Fees from './pages/Fees';
import Operations from './pages/Operations';
import Waitlist from './pages/Waitlist';
import Admin from './pages/Admin';
import Settings from './pages/Settings';
import Portal from './pages/Portal';
import ManagerLogin from './pages/ManagerLogin';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function RequireManagerAuth({ children }) {
  const { user, loading, isManager } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="ml-auth-loading" role="status">
        <span className="ml-spinner dark" aria-hidden="true" />
        <span>Verifying manager session…</span>
      </div>
    );
  }

  if (!user || !isManager || user.mustChangePassword) {
    const target = `${location.pathname}${location.search}`;
    const q = target && target !== '/' ? `?redirect=${encodeURIComponent(target)}` : '';
    return <Navigate to={`/manager/login${q}`} replace />;
  }

  return children;
}

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route path="/manager/login" element={<ManagerLogin />} />
              <Route
                element={
                  <RequireManagerAuth>
                    <ManagerShell />
                  </RequireManagerAuth>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="seats" element={<SeatMap />} />
                <Route path="onboarding" element={<Onboarding />} />
                <Route path="attendance" element={<Attendance />} />
                <Route path="fees" element={<Fees />} />
                <Route path="operations" element={<Operations />} />
                <Route path="waitlist" element={<Waitlist />} />
                <Route path="admin" element={<Admin />} />
                <Route path="settings" element={<Settings />} />
              </Route>
              <Route path="/portal" element={<Portal />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </AppProvider>
  );
}
