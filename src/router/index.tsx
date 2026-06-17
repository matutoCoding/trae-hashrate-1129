import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { Dashboard } from '@/pages/Dashboard';
import { Courts } from '@/pages/Courts';
import { Schedule } from '@/pages/Schedule';
import { PeriodRules } from '@/pages/PeriodRules';
import { Bookings } from '@/pages/Bookings';
import { Promotions } from '@/pages/Promotions';
import { Calculator } from '@/pages/Calculator';
import { Bills } from '@/pages/Bills';
import { Matching } from '@/pages/Matching';
import { MyBookings } from '@/pages/MyBookings';

export default function AppRouter() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/courts" element={<Courts />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/rules" element={<PeriodRules />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/promotions" element={<Promotions />} />
          <Route path="/calculator" element={<Calculator />} />
          <Route path="/bills" element={<Bills />} />
          <Route path="/matching" element={<Matching />} />
          <Route path="/my-bookings" element={<MyBookings />} />
        </Route>
      </Routes>
    </Router>
  );
}
