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

const ROLE_NAMES: Record<Role, readonly [english: string, arabic: string]> = {
  admin: ["Admin", "الإدارة"],
  landlord: ["Landlord", "مالك"],
  tenant: ["Tenant", "مستأجر"],
  technician: ["Technician", "فني"],
};

export function getRoleName(role: Role, isRtl: boolean): string {
  return ROLE_NAMES[role][isRtl ? 1 : 0];
}
