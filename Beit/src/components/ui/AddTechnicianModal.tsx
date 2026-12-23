import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { createLandlordTechnician } from "../../services/technicianService";
import type { CreateTechnicianPayload } from "../../services/technicianService";
import { parseApiError } from "../../services/apiError";

type Props = {
  isRtl: boolean;
  onClose: () => void;
};

function copy(isRtl: boolean, en: string, ar: string): string {
  return isRtl ? ar : en;
}

export default function AddTechnicianModal({ isRtl, onClose }: Props) {
  const queryClient = useQueryClient();
  const titleId = useId();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: (payload: CreateTechnicianPayload) =>
      createLandlordTechnician(payload),
    onSuccess: () => {
      toast.success(
        copy(isRtl, "Technician account created.", "تم إنشاء حساب الفني.")
      );
      void queryClient.invalidateQueries({
        queryKey: ["landlord", "technicians"],
      });
      onClose();
    },
    onError: (cause) => {
      const parsed = parseApiError(cause);
      setError(
        parsed.status === 409
          ? copy(
              isRtl,
              "An account with this email already exists.",
              "يوجد حساب مسجل بهذا البريد الإلكتروني."
            )
          : parsed.message
      );
    },
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !mutation.isPending) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mutation.isPending, onClose]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const trimmedPhone = phone.trim();
    mutation.mutate({
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      password,
    });
  }

  return (
    <div
      className="ll-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!mutation.isPending) onClose();
      }}
    >
      <section className="ll-modal" onClick={(event) => event.stopPropagation()}>
        <div className="ll-modal-head">
          <div>
            <h2 id={titleId} className="ll-modal-title">
              {copy(isRtl, "Add technician", "إضافة فني")}
            </h2>
            <p className="ll-modal-subtitle">
              {copy(
                isRtl,
                "Create a sign-in account for a technician assigned to your properties.",
                "أنشئ حساب دخول لفني يعمل في عقاراتك."
              )}
            </p>
          </div>
          <button
            type="button"
            className="ll-modal-close"
            aria-label={copy(isRtl, "Close", "إغلاق")}
            disabled={mutation.isPending}
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form className="ll-form" onSubmit={handleSubmit}>
          {error && (
            <div className="ll-alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="technician-full-name">
              {copy(isRtl, "Full name", "الاسم الكامل")}
            </label>
            <input
              id="technician-full-name"
              className="ll-input"
              autoFocus
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </div>

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="technician-email">
              {copy(isRtl, "Email address", "البريد الإلكتروني")}
            </label>
            <input
              id="technician-email"
              className="ll-input"
              type="email"
              required
              maxLength={255}
              autoComplete="email"
              dir="ltr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="technician-phone">
              {copy(isRtl, "Phone (optional)", "الهاتف (اختياري)")}
            </label>
            <input
              id="technician-phone"
              className="ll-input"
              type="tel"
              inputMode="tel"
              minLength={7}
              maxLength={20}
              pattern="[0-9+ -]{7,20}"
              dir="ltr"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="technician-password">
              {copy(isRtl, "Temporary password", "كلمة مرور مؤقتة")}
            </label>
            <input
              id="technician-password"
              className="ll-input"
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,72}"
              title={copy(
                isRtl,
                "Use 8–72 characters with uppercase, lowercase, and a number.",
                "استخدم 8 إلى 72 حرفاً مع حرف كبير وحرف صغير ورقم."
              )}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <span className="ll-field-error">
              {copy(
                isRtl,
                "At least 8 characters, including uppercase, lowercase, and a number.",
                "8 أحرف على الأقل، تشمل حرفاً كبيراً وحرفاً صغيراً ورقماً."
              )}
            </span>
          </div>

          <div className="ll-header-actions">
            <button
              type="button"
              className="ll-btn-secondary"
              disabled={mutation.isPending}
              onClick={onClose}
            >
              {copy(isRtl, "Cancel", "إلغاء")}
            </button>
            <button
              type="submit"
              className="ll-btn-primary"
              disabled={mutation.isPending}
            >
              {mutation.isPending
                ? copy(isRtl, "Creating...", "جارٍ الإنشاء...")
                : copy(isRtl, "Create technician", "إنشاء حساب الفني")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
