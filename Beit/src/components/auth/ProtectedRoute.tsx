import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import Loader from "../common/Loader";
import { useAuth } from "../../features/auth/useAuth";
import { getRoleHomePath } from "../../features/auth/roleRoutes";
import type { Role } from "../../types/auth.types";

type Props = {
  allowedRoles: readonly Role[];
  forbiddenFallback?: ReactNode;
  children: ReactNode;
};

export default function ProtectedRoute({
  allowedRoles,
  forbiddenFallback,
  children,
}: Props) {
  const { user, ready } = useAuth();

  if (!ready) {
    return <Loader fullScreen label="Checking session..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    if (forbiddenFallback) {
      return <>{forbiddenFallback}</>;
    }
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <>{children}</>;
}
