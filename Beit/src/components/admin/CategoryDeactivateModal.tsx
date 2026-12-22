import { useEffect, useId } from "react";
import { Ban } from "lucide-react";
import { useLanguage } from "../../features/i18n/useLanguage";

type Props = {
  name: string;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export default function CategoryDeactivateModal({
  name,
  pending,
  onConfirm,
  onClose,
}: Props) {
  const { t } = useLanguage();
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [pending, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!pending) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <Ban className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 id={titleId} className="m-0 text-base font-semibold text-slate-900">
              {t("admin.categories.confirmDeactivateTitle")}
            </h3>
            <p className="m-0 mt-1 text-sm leading-relaxed text-slate-600">
              {t("admin.categories.confirmDeactivateDesc", { name })}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            disabled={pending}
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending && (
              <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}
            <span>{t("admin.categories.deactivate")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}