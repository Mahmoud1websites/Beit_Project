import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Ban, CheckCircle2, RotateCcw, X } from "lucide-react";
import {
  setLandlordStatus,
  verifyLandlord,
} from "../../features/admin/api";
import { useLanguage } from "../../features/i18n/useLanguage";
import type { TranslationKey } from "../../features/i18n/useLanguage";
import { parseApiError } from "../../services/apiError";
import type { User } from "../../types/auth.types";

export type LandlordActionType = "verify" | "suspend" | "reactivate";

export type LandlordActionTarget = {
  landlord: User;
  action: LandlordActionType;
};

type Props = {
  target: LandlordActionTarget | null;
  onClose: () => void;
  onCompleted?: (updated: User) => void;
};

type ActionCopy = {
  titleKey: TranslationKey;
  descKey: TranslationKey;
  confirmKey: TranslationKey;
  toastKey: TranslationKey;
  icon: typeof CheckCircle2;
  iconClass: string;
  buttonClass: string;
};

const ACTION_CONFIG: Record<LandlordActionType, ActionCopy> = {
  verify: {
    titleKey: "admin.landlords.confirmVerifyTitle",
    descKey: "admin.landlords.confirmVerifyDesc",
    confirmKey: "admin.landlords.verifyAction",
    toastKey: "admin.landlords.toastVerified",
    icon: CheckCircle2,
    iconClass: "bg-emerald-50 text-emerald-700",
    buttonClass: "bg-[#0d7a6c] text-white hover:bg-[#0a6357]",
  },
  suspend: {
    titleKey: "admin.landlords.confirmSuspendTitle",
    descKey: "admin.landlords.confirmSuspendDesc",
    confirmKey: "admin.landlords.suspendAction",
    toastKey: "admin.landlords.toastSuspended",
    icon: Ban,
    iconClass: "bg-rose-50 text-rose-600",
    buttonClass: "bg-rose-600 text-white hover:bg-rose-700",
  },
  reactivate: {
    titleKey: "admin.landlords.confirmReactivateTitle",
    descKey: "admin.landlords.confirmReactivateDesc",
    confirmKey: "admin.landlords.reactivateAction",
    toastKey: "admin.landlords.toastReactivated",
    icon: RotateCcw,
    iconClass: "bg-[#0a1f44]/10 text-[#0a1f44]",
    buttonClass: "bg-[#0a1f44] text-white hover:bg-[#132f63]",
  },
};

function LandlordActionDialog({
  target,
  onClose,
  onCompleted,
}: {
  target: LandlordActionTarget;
  onClose: () => void;
  onCompleted?: ((updated: User) => void) | undefined;
}) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const titleId = useId();
  const reasonId = useId();

  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const { landlord, action } = target;
  const config = ACTION_CONFIG[action];
  const Icon = config.icon;

  const mutation = useMutation({
    mutationFn: async (trimmedReason: string) => {
      if (action === "verify") {
        return verifyLandlord(landlord.id, true);
      }
      if (action === "suspend") {
        return setLandlordStatus(landlord.id, {
          is_active: false,
          reason: trimmedReason,
        });
      }
      return setLandlordStatus(landlord.id, { is_active: true });
    },
    onSuccess: (updated) => {
      toast.success(t(config.toastKey));
      void queryClient.invalidateQueries({ queryKey: ["admin", "landlords"] });
      void queryClient.invalidateQueries({
        queryKey: ["admin", "pending-landlords-count"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["admin", "landlord", landlord.id],
      });
      onCompleted?.(updated);
      onClose();
    },
    onError: (error) => {
      const parsed = parseApiError(error);
      if (parsed.fieldErrors.reason) {
        setReasonError(parsed.fieldErrors.reason);
      } else {
        setSubmitError(parsed.message);
      }
      toast.error(parsed.message);
    },
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !mutation.isPending) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mutation.isPending, onClose]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");

    const trimmed = reason.trim();
    if (action === "suspend" && trimmed.length < 3) {
      setReasonError(t("admin.landlords.suspendReasonRequired"));
      return;
    }
    setReasonError("");
    mutation.mutate(trimmed);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!mutation.isPending) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${config.iconClass}`}
            >
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h3
                id={titleId}
                className="m-0 text-base font-semibold text-slate-900"
              >
                {t(config.titleKey)}
              </h3>
              <p className="m-0 mt-1 text-sm leading-relaxed text-slate-600">
                {t(config.descKey, { name: landlord.full_name })}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            aria-label={t("common.close")}
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-45"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {submitError}
            </div>
          )}

          {action === "suspend" && (
            <div>
              <label
                htmlFor={reasonId}
                className="block text-xs font-semibold text-slate-700"
              >
                {t("admin.landlords.suspendReasonLabel")}
              </label>
              <textarea
                id={reasonId}
                rows={3}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  if (reasonError) setReasonError("");
                }}
                placeholder={t("admin.landlords.suspendReasonPlaceholder")}
                aria-invalid={Boolean(reasonError)}
                className={[
                  "mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none",
                  reasonError
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-[#0a1f44]",
                ].join(" ")}
              />
              {reasonError && (
                <p role="alert" className="m-0 mt-1 text-xs text-rose-600">
                  {reasonError}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {t("common.cancel")}
            </button>

            <button
              type="submit"
              disabled={mutation.isPending}
              className={[
                "inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
                config.buttonClass,
              ].join(" ")}
            >
              {mutation.isPending && (
                <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              )}
              <span>{t(config.confirmKey)}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function LandlordActionModal({
  target,
  onClose,
  onCompleted,
}: Props) {
  if (!target) return null;

  return (
    <LandlordActionDialog
      key={`${target.landlord.id}-${target.action}`}
      target={target}
      onClose={onClose}
      onCompleted={onCompleted}
    />
  );
}
