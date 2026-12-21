import type { Role } from "../../types/auth.types";

export function getRoleHomePath(role: Role): string {
  switch (role) {
    case "landlord":
      return "/landlord";
    case "technician":
      return "/technician";
    case "admin":
      return "/admin";
    case "tenant":
    default:
      return "/discover";
  }
}

export function getRoleDashboardPath(role: Role): string {
  switch (role) {
    case "landlord":
      return "/landlord";
    case "technician":
      return "/technician";
    case "admin":
      return "/admin";
    case "tenant":
    default:
      return "/tenant";
  }
}
