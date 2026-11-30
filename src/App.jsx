import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './lib/store';
import { ToastProvider } from './components/ui';
import { ManagerShell } from './components/layout';
import Home from './pages/Home';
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

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route index element={<Home />} />
            <Route element={<ManagerShell />}>
              <Route path="dashboard" element={<Dashboard />} />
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
    </AppProvider>
  );
}