import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import AdminLayout from "../components/layout/AdminLayout";
import TechnicianLayout from "../components/layout/TechnicianLayout";
import { LandlordLayout } from "../components/layout/LandlordLayout";
import AdminCategoriesPage from "../pages/admin/AdminCategoriesPage";
import AdminLandlordsPage from "../pages/admin/AdminLandlordsPage";
import AdminNotFoundPage from "../pages/admin/AdminNotFoundPage";
import AdminStatsPage from "../pages/admin/AdminStatsPage";
import ForbiddenPage from "../pages/admin/ForbiddenPage";
import ForgotPassword from "../pages/auth/ForgotPassword";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ResetPassword from "../pages/auth/ResetPassword";
import { DiscoverPage } from "../pages/DiscoverPage";
import { FeaturesPage } from "../pages/FeaturesPage";
import { HomePage } from "../pages/HomePage";
import { LandlordBuildingsPage } from "../pages/landlord/LandlordBuildingsPage";
import { LandlordDashboardPage } from "../pages/landlord/LandlordDashboardPage";
import { LandlordFinancialReportPage } from "../pages/landlord/LandlordFinancialReportPage";
import { LandlordLeasesPage } from "../pages/landlord/LandlordLeasesPage";
import { LandlordMaintenancePayPage } from "../pages/landlord/LandlordMaintenancePayPage";
import { LandlordRentLedgerPage } from "../pages/landlord/LandlordRentLedgerPage";
import { LandlordRentalRequestsPage } from "../pages/landlord/LandlordRentalRequestsPage";
import { LandlordSectionPlaceholderPage } from "../pages/landlord/LandlordSectionPlaceholderPage";
import { LandlordTechniciansPage } from "../pages/landlord/LandlordTechniciansPage";
import { LandlordTicketsPage } from "../pages/landlord/LandlordTicketsPage";
import { LandlordUnitsPage } from "../pages/landlord/LandlordUnitsPage";
import AssignedJobs from "../pages/technician/AssignedJobs";
import JobDetails from "../pages/technician/JobDetails";
import TenantPortal from "../pages/tenant/TenantPortal";
import { useLanguage } from "../features/i18n/useLanguage";

export function AppRoutes() {
  const { t } = useLanguage();

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/discover" element={<DiscoverPage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Register />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route
        path="/landlord"
        element={
          <ProtectedRoute allowedRoles={["landlord"]}>
            <LandlordLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<LandlordDashboardPage />} />
        <Route path="buildings" element={<LandlordBuildingsPage />} />
        <Route path="units" element={<LandlordUnitsPage />} />
        <Route path="rental-requests" element={<LandlordRentalRequestsPage />} />
        <Route path="leases" element={<LandlordLeasesPage />} />
        <Route path="rent-ledger" element={<LandlordRentLedgerPage />} />
        <Route path="tickets" element={<LandlordTicketsPage />} />
        <Route path="technicians" element={<LandlordTechniciansPage />} />
        <Route path="maintenance-pay" element={<LandlordMaintenancePayPage />} />
        <Route path="financial-report" element={<LandlordFinancialReportPage />} />
        <Route path="settings" element={<LandlordSectionPlaceholderPage />} />
        <Route path="*" element={<LandlordDashboardPage />} />
      </Route>

      <Route
        path="/technician"
        element={
          <ProtectedRoute
            allowedRoles={["technician"]}
            forbiddenFallback={
              <ForbiddenPage
                code={t("technician.errors.forbiddenCode")}
                title={t("technician.errors.forbiddenTitle")}
                message={t("technician.errors.forbiddenMessage")}
              />
            }
          >
            <TechnicianLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="jobs" replace />} />
        <Route path="jobs" element={<AssignedJobs />} />
        <Route path="jobs/:id" element={<JobDetails />} />
      </Route>
      <Route
        path="/tenant"
        element={
          <ProtectedRoute allowedRoles={["tenant"]}>
            <TenantPortal />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute
            allowedRoles={["admin"]}
            forbiddenFallback={<ForbiddenPage />}
          >
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminStatsPage />} />
        <Route path="landlords" element={<AdminLandlordsPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="*" element={<AdminNotFoundPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoutes;
