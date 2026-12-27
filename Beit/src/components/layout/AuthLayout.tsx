import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { LanguageSwitch } from "../common/LanguageSwitch";
import { useLanguage } from "../../features/i18n/useLanguage";
import BuildingImage from "../common/BuildingImage";

type Props = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

// Split layout used by login, register, forgot and reset password:
// a building picture (desktop only) next to the form.
export default function AuthLayout({ title, subtitle, children, footer }: Props) {
  const { tx } = useLanguage();

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <aside className="auth-visual">
          <BuildingImage />
          <div className="auth-visual-overlay" />
          <div className="auth-visual-text">
            <p className="auth-visual-brand">{tx("Beit", "بيت")}</p>
            <p className="auth-visual-tagline">
              {tx("Buildings, rent and repairs in one place.", "المباني والإيجار والصيانة في مكان واحد.")}
            </p>
          </div>
        </aside>

        <section className="auth-panel">
          <div className="auth-content">
            <div className="auth-topline">
              <Link to="/" className="auth-brand">
                {tx("Beit", "بيت")}
              </Link>
              <LanguageSwitch />
            </div>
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
