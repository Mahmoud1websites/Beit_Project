import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { logoutRequest, refreshRequest } from "./api";
import { AuthContext } from "./useAuth";
import { setAccessToken } from "../../services/api";
import type { AuthData, User } from "../../types/auth.types";

// Deduplicate initial refresh across StrictMode double-mounts (refresh tokens rotate on use)
let initialRefreshPromise: Promise<AuthData | null> | null = null;

function restoreInitialSession(): Promise<AuthData | null> {
  if (!initialRefreshPromise) {
    initialRefreshPromise = refreshRequest()
      .then((res) => {
        setAccessToken(res.data.accessToken);
        return res.data;
      })
      .catch(() => null);
  }
  return initialRefreshPromise;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const setSession = useCallback((data: AuthData) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // Clear local session even if the network call fails
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;

    restoreInitialSession().then((data) => {
      if (!active) return;
      if (data) setUser(data.user);
      setReady(true);
    });

    function onAuthenticated(event: Event) {
      const detail = (event as CustomEvent<User>).detail;
      if (detail) setUser(detail);
    }

    window.addEventListener("beit:authenticated", onAuthenticated);
    return () => {
      active = false;
      window.removeEventListener("beit:authenticated", onAuthenticated);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
