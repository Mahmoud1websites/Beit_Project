import { Navigate, Route, Routes } from 'react-router-dom';
import { LandlordLayout } from '../components/layout/LandlordLayout';
import ForgotPassword from '../pages/auth/ForgotPassword';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ResetPassword from '../pages/auth/ResetPassword';
import { HomePage } from '../pages/HomePage';
import { LandlordBuildingsPage } from '../pages/landlord/LandlordBuildingsPage';
import { LandlordDashboardPage } from '../pages/landlord/LandlordDashboardPage';
import { LandlordFinancialReportPage } from '../pages/landlord/LandlordFinancialReportPage';
import { LandlordLeasesPage } from '../pages/landlord/LandlordLeasesPage';
import { LandlordMaintenancePayPage } from '../pages/landlord/LandlordMaintenancePayPage';
import { LandlordRentLedgerPage } from '../pages/landlord/LandlordRentLedgerPage';
import { LandlordSectionPlaceholderPage } from '../pages/landlord/LandlordSectionPlaceholderPage';
import { LandlordUnitsPage } from '../pages/landlord/LandlordUnitsPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Register />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route path="/landlord" element={<LandlordLayout />}>
        <Route index element={<LandlordDashboardPage />} />
        <Route path="buildings" element={<LandlordBuildingsPage />} />
        <Route path="units" element={<LandlordUnitsPage />} />
        <Route path="leases" element={<LandlordLeasesPage />} />
        {/* Monthly Rent Ledger & Receipts view */}
        <Route path="rent-ledger" element={<LandlordRentLedgerPage />} />
        <Route path="tickets" element={<LandlordSectionPlaceholderPage />} />
        <Route path="technicians" element={<LandlordSectionPlaceholderPage />} />
        <Route path="maintenance-pay" element={<LandlordMaintenancePayPage />} />
        <Route path="financial-report" element={<LandlordFinancialReportPage />} />
        <Route path="settings" element={<LandlordSectionPlaceholderPage />} />
        <Route path="*" element={<LandlordDashboardPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoutes;
