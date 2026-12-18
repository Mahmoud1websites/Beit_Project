import type { ReactNode } from "react";

type Props = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

// The centered card used by login, register, forgot and reset password
export default function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <p className="auth-brand">Beit</p>
        <h1 className="auth-title">{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        {children}
        {footer && <div className="auth-footer">{footer}</div>}
      </div>
    </main>
  );
}
