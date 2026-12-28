import { useState } from "react";
import { useTransitionJob } from "../hooks";
import type { JobDetail, JobTransition } from "../types";
import { useLanguage } from "../../i18n/useLanguage";
import { parseApiError } from "../../../services/apiError";
import type { FormEvent } from "react";
import { ModalBackdrop } from "../../modal/ModalBackdrop";

type Props = {
  job: JobDetail;
};

export default function JobTransitionActions({ job }: Props) {
  const { isRtl, t } = useLanguage();
  const mutation = useTransitionJob(job.id);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [repairCost, setRepairCost] = useState("");
  const [completionNote, setCompletionNote] = useState("");
  const [afterPhotos, setAfterPhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState("");
  if (job.allowedTransitions.length === 0) return null;

  const labels: Record<JobTransition, string> = {
    in_progress: t("technician.actions.start"),
    resolved: t("technician.actions.resolve"),
  };

  function handlePhotoSelection(files: FileList | null) {
    const selected = Array.from(files ?? []);
    const invalidPhoto = selected.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
    );
    if (selected.length > 5 || invalidPhoto) {
      setAfterPhotos([]);
      setPhotoError(
        isRtl
          ? "اختر ما يصل إلى 5 صور بصيغة JPEG أو PNG أو WebP، لا يتجاوز حجم كل منها 5 ميغابايت."
          : "Select up to 5 JPEG, PNG, or WebP images, each no larger than 5 MB."
      );
      return;
    }
    setPhotoError("");
    setAfterPhotos(selected);
  }

  function handleResolve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate(
      {
        status: "resolved",
        repairCost: Number(repairCost),
        afterPhotos,
        ...(completionNote.trim() ? { note: completionNote.trim() } : {}),
      },
      {
        onSuccess: () => {
          setResolveDialogOpen(false);
          setRepairCost("");
          setCompletionNote("");
          setAfterPhotos([]);
        },
      }
    );
  }

  return (
    <>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <h3 className="m-0 text-sm font-semibold text-slate-900">
          {t("technician.actions.title")}
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {job.allowedTransitions.map((status) => (
            <button
              key={status}
              type="button"
              disabled={mutation.isPending}
              onClick={() => {
                if (status === "resolved") {
                  setResolveDialogOpen(true);
                } else {
                  mutation.mutate({ status });
                }
              }}
              className="min-h-11 cursor-pointer rounded-lg bg-[#0a1f44] px-4 text-sm font-semibold text-white transition hover:bg-[#132f63] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mutation.isPending ? t("common.loading") : labels[status]}
            </button>
          ))}
        </div>
        {mutation.isError && (
          <p role="alert" className="mb-0 mt-3 text-sm text-rose-700">
            {parseApiError(mutation.error).message}
          </p>
        )}
      </section>

      {resolveDialogOpen && (
        <ModalBackdrop
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resolve-job-title"
          onClose={() => setResolveDialogOpen(false)}
          busy={mutation.isPending}
        >
          <form
            onSubmit={handleResolve}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6"
          >
            <div>
              <h2
                id="resolve-job-title"
                className="m-0 text-lg font-semibold text-slate-900"
              >
                {isRtl ? "تأكيد إتمام المهمة" : "Complete this job"}
              </h2>
              <p className="m-0 mt-1 text-sm text-slate-500">
                {isRtl
                  ? "أدخل تكلفة الإصلاح وأرفق صوراً بعد الإصلاح إن وجدت."
                  : "Record the repair cost and add after-repair photos if available."}
              </p>
            </div>

            <div>
              <label
                htmlFor="job-repair-cost"
                className="block text-sm font-medium text-slate-700"
              >
                {isRtl ? "تكلفة الإصلاح" : "Repair cost"}
              </label>
              <input
                id="job-repair-cost"
                type="number"
                min="0.01"
                max="99999999"
                step="0.01"
                required
                value={repairCost}
                onChange={(event) => setRepairCost(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 focus:border-[#0a1f44] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="job-completion-note"
                className="block text-sm font-medium text-slate-700"
              >
                {isRtl
                  ? "ملاحظة الإصلاح (اختيارية)"
                  : "Completion note (optional)"}
              </label>
              <textarea
                id="job-completion-note"
                maxLength={1000}
                rows={3}
                value={completionNote}
                onChange={(event) => setCompletionNote(event.target.value)}
                placeholder={
                  isRtl
                    ? "أضف تفاصيل عن الإصلاح المنجز"
                    : "Describe the repair for the tenant and landlord"
                }
                className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0a1f44] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="job-after-photos"
                className="block text-sm font-medium text-slate-700"
              >
                {isRtl ? "صور بعد الإصلاح (اختياري)" : "After photos (optional)"}
              </label>
              <input
                id="job-after-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(event) => handlePhotoSelection(event.target.files)}
                className="mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 file:me-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-semibold"
              />
              <p className="m-0 mt-1 text-xs text-slate-500">
                {isRtl
                  ? "حتى 5 صور، بحد أقصى 5 ميغابايت للصورة."
                  : "Up to 5 photos, with a 5 MB maximum per photo."}
              </p>
              {photoError && (
                <p role="alert" className="m-0 mt-1 text-xs text-rose-700">
                  {photoError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => setResolveDialogOpen(false)}
                className="min-h-11 cursor-pointer rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 disabled:opacity-60"
              >
                {isRtl ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={
                  mutation.isPending ||
                  Boolean(photoError) ||
                  completionNote.length > 1000
                }
                className="min-h-11 cursor-pointer rounded-lg bg-[#0a1f44] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {mutation.isPending
                  ? t("common.loading")
                  : isRtl
                    ? "تأكيد الإتمام"
                    : "Confirm completion"}
              </button>
            </div>
          </form>
        </ModalBackdrop>
      )}
    </>
  );
}
