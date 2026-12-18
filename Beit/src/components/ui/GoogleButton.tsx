import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { googleRequest } from "../../features/auth/googleApi";
import { parseApiError } from "../../services/apiError";
import type { AuthData } from "../../types/auth.types";
import { GoogleIcon } from "./Icons";

// Put your Google Client ID in the frontend .env file: VITE_GOOGLE_CLIENT_ID=...
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

// The few parts of Google's script that we use
type GoogleCredentialResponse = { credential: string };
type GoogleIdentity = {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    element: HTMLElement,
    options: Record<string, string | number>
  ) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

// Loads Google's sign-in script once
function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google) {
      resolve();
      return;
    }
    const existing = document.querySelector(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("load failed")));
      return;
    }
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("load failed"));
    document.head.appendChild(script);
  });
}

type Props = {
  role?: "landlord" | "tenant" | undefined; // sent to the backend for new accounts
  onSuccess: (data: AuthData) => void;
  onError: (message: string) => void;
};

export default function GoogleButton({ role, onSuccess, onError }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef(role); // always the latest role, even after the button is drawn
  const [ready, setReady] = useState(false); // Google's own button is drawn
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  const mutation = useMutation({
    mutationFn: googleRequest,
    onSuccess: (response) => onSuccess(response.data),
    onError: (error) => onError(parseApiError(error).message),
  });
  const { mutate } = mutation;

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        const box = boxRef.current;
        if (cancelled || !window.google || !box) return;

        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) =>
            mutate({ credential: response.credential, role: roleRef.current }),
        });

        const isDark =
          document.documentElement.classList.contains("dark") ||
          document.documentElement.dataset.theme === "dark";

        window.google.accounts.id.renderButton(box, {
          type: "standard",
          theme: isDark ? "filled_black" : "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          width: Math.min(400, Math.max(200, box.offsetWidth)),
        });
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [mutate]);

  // Shown while Google loads, or when Google sign-in is not set up
  function handleFallbackClick() {
    onError(
      !CLIENT_ID
        ? "Google sign-in is not set up yet. Add VITE_GOOGLE_CLIENT_ID to the frontend .env file."
        : loadFailed
          ? "Could not load Google sign-in. Check your connection and try again."
          : "Google sign-in is still loading. Try again in a moment."
    );
  }

  return (
    <div className={`google-box${mutation.isPending ? " google-box--busy" : ""}`}>
      <div ref={boxRef} className="google-slot" />
      {!ready && (
        <button type="button" className="google-btn" onClick={handleFallbackClick}>
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>
      )}
    </div>
  );
}
