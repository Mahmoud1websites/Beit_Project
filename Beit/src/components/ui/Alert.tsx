import type { ReactNode } from "react";

type Props = {
  variant: "error" | "success" | "info";
  children: ReactNode;
};

export default function Alert({ variant, children }: Props) {
  return (
    <div
      className={`ui-alert ui-alert--${variant}`}
      role={variant === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}
