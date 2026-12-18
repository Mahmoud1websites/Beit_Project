import type { ReactNode } from "react";
import BuildingImage from "../common/BuildingImage";

type Props = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

// Split layout used by login, register, forgot and reset password:
// a building picture on the left (desktop only) and the form on the right.
export default function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <main className="auth-page">
      <div className="auth-shell">
        <aside className="auth-visual">
          <BuildingImage />
          <div className="auth-visual-overlay" />
          <div className="auth-visual-text">
            <p className="auth-visual-brand">Beit</p>
            <p className="auth-visual-tagline">
              Buildings, rent and repairs in one place.
            </p>
          </div>
        </aside>

        <section className="auth-panel">
          <div className="auth-content">
            <p className="auth-brand">Beit</p>
            <h1 className="auth-title">{title}</h1>
            {subtitle && <p className="auth-subtitle">{subtitle}</p>}
            {children}
            {footer && <div className="auth-footer">{footer}</div>}
          </div>
        </section>
      </div>
    </main>
  );
}
