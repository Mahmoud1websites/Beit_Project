import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { createCategory, updateCategory } from "../../features/admin/categoryApi";
import type { TicketCategory } from "../../features/admin/categoryApi";
import { useLanguage } from "../../features/i18n/useLanguage";
import { parseApiError } from "../../services/apiError";

type Props = {
  category: TicketCategory | null; // null = create a new one
  onClose: () => void;
};

export default function CategoryFormModal({ category, onClose }: Props) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const titleId = useId();
  const nameEnId = useId();
  const nameArId = useId();

  const [nameEn, setNameEn] = useState(category?.name_en ?? "");
  const [nameAr, setNameAr] = useState(category?.name_ar ?? "");
  const [errors, setErrors] = useState({ name_en: "", name_ar: "" });
  const [submitError, setSubmitError] = useState("");

  const mutation = useMutation({
    mutationFn: (names: { name_en: string; name_ar: string }) =>
      category
        ? updateCategory(category.id, names)
        : createCategory({ ...names, is_active: true }),
    onSuccess: () => {
      toast.success(
        t(category ? "admin.categories.toastUpdated" : "admin.categories.toastCreated")
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      onClose();
    },
    onError: (error) => {
      const parsed = parseApiError(error);
      const message =
        parsed.status === 409
          ? t("admin.categories.duplicateName")
          : parsed.message;
      setSubmitError(message);
      toast.error(message);
    },
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !mutation.isPending) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mutation.isPending, onClose]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");

    const names = { name_en: nameEn.trim(), name_ar: nameAr.trim() };
    const nextErrors = {
      name_en:
        names.name_en.length < 2 ? t("admin.categories.nameEnRequired") : "",
      name_ar:
        names.name_ar.length < 2 ? t("admin.categories.nameArRequired") : "",
    };
    setErrors(nextErrors);
    if (nextErrors.name_en || nextErrors.name_ar) return;
    mutation.mutate(names);
  }

  const fields = [
    {
      id: nameEnId,
      dir: "ltr",
      label: t("admin.categories.nameEnLabel"),
      placeholder: t("admin.categories.nameEnPlaceholder"),
      value: nameEn,
      setValue: setNameEn,
      error: errors.name_en,
    },
    {
      id: nameArId,
      dir: "rtl",
      label: t("admin.categories.nameArLabel"),
      placeholder: t("admin.categories.nameArPlaceholder"),
      value: nameAr,
      setValue: setNameAr,
      error: errors.name_ar,
    },
  ];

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
        <div className="flex items-center justify-between gap-3">
          <h3 id={titleId} className="m-0 text-base font-semibold text-slate-900">
            {t(category ? "admin.categories.editTitle" : "admin.categories.createTitle")}
          </h3>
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

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {submitError}
            </div>
          )}

          {fields.map((field, index) => (
            <div key={field.id}>
              <label
                htmlFor={field.id}
                className="block text-xs font-semibold text-slate-700"
              >
                {field.label}
              </label>
              <input
                id={field.id}
                dir={field.dir}
                autoFocus={index === 0}
                maxLength={100}
                value={field.value}
                onChange={(event) => field.setValue(event.target.value)}
                placeholder={field.placeholder}
                aria-invalid={Boolean(field.error)}
                className={[
                  "mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none",
                  field.error
                    ? "border-rose-400 focus:border-rose-500"
                    : "border-slate-200 focus:border-[#0a1f44]",
                ].join(" ")}
              />
              {field.error && (
                <p role="alert" className="m-0 mt-1 text-xs text-rose-600">
                  {field.error}
                </p>
              )}
            </div>
          ))}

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
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0a1f44] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#132f63] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mutation.isPending && (
                <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              )}
              <span>{t(category ? "common.save" : "common.create")}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}