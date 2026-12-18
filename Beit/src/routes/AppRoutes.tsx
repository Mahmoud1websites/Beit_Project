import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LandlordLayout } from '../components/layout/LandlordLayout';
import { HomePage } from '../pages/HomePage';
import { LandlordBuildingsPage } from '../pages/landlord/LandlordBuildingsPage';
import { LandlordDashboardPage } from '../pages/landlord/LandlordDashboardPage';
import { LandlordLeasesPage } from '../pages/landlord/LandlordLeasesPage';
import { LandlordUnitsPage } from '../pages/landlord/LandlordUnitsPage';

/** Top-level application routes including the nested Landlord portal tabs. */
export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/landlord" element={<LandlordLayout />}>
          <Route index element={<LandlordDashboardPage />} />
          <Route path="buildings" element={<LandlordBuildingsPage />} />
          <Route path="units" element={<LandlordUnitsPage />} />
          <Route path="leases" element={<LandlordLeasesPage />} />
          <Route path="*" element={<LandlordDashboardPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
