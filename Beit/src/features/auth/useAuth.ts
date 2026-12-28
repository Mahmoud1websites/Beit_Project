import { createContext, useContext } from "react";
import type { AuthData, User } from "../../types/auth.types";

export type AuthContextValue = {
  user: User | null;
  ready: boolean;
  setSession: (data: AuthData) => void;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
