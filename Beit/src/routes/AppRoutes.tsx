import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import AdminLayout from "../components/layout/AdminLayout";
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
import LandlordPortal from "../pages/landlord/LandlordPortal";
import TechnicianPortal from "../pages/technician/TechnicianPortal";
import TenantPortal from "../pages/tenant/TenantPortal";

export default function AppRoutes() {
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
            <LandlordPortal />
          </ProtectedRoute>
        }
      />
      <Route
        path="/technician"
        element={
          <ProtectedRoute allowedRoles={["technician"]}>
            <TechnicianPortal />
          </ProtectedRoute>
        }
      />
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
    </Routes>
  );
}
