import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import {
  createLandlordTicket,
  type CreateLandlordTicketPayload,
  type LandlordTicketOptions,
} from "../../services/landlordTicketService";
import type { TicketPriority } from "../../features/jobs/types";
import { parseApiError } from "../../services/apiError";

type Props = {
  isRtl: boolean;
  options: LandlordTicketOptions;
  onClose: () => void;
};

function copy(isRtl: boolean, en: string, ar: string): string {
  return isRtl ? ar : en;
}

export default function AddLandlordTicketModal({
  isRtl,
  options,
  onClose,
}: Props) {
  const queryClient = useQueryClient();
  const titleId = useId();
  const [unitId, setUnitId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [technicianId, setTechnicianId] = useState("");
  const [beforePhotos, setBeforePhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const mutation = useMutation({
    mutationFn: (input: CreateLandlordTicketPayload) =>
      createLandlordTicket(input),
    onSuccess: () => {
      toast.success(
        copy(isRtl, "Maintenance ticket created.", "تم إنشاء طلب الصيانة.")
      );
      void queryClient.invalidateQueries({
        queryKey: ["landlord", "tickets"],
      });
      onClose();
    },
    onError: (error) => {
      setSubmitError(parseApiError(error).message);
    },
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !mutation.isPending) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mutation.isPending, onClose]);

  function handlePhotoSelection(files: FileList | null) {
    const selected = Array.from(files ?? []);
    const invalidPhoto = selected.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
    );
    if (selected.length > 5 || invalidPhoto) {
      setBeforePhotos([]);
      setPhotoError(
        copy(
          isRtl,
          "Choose up to 5 JPEG, PNG, or WebP images, each no larger than 5 MB.",
          "اختر حتى 5 صور بصيغة JPEG أو PNG أو WebP، لا يتجاوز حجم كل منها 5 ميغابايت."
        )
      );
      return;
    }
    setPhotoError("");
    setBeforePhotos(selected);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    const unit = options.units.find((item) => item.unitId === unitId);
    if (!unit) {
      setSubmitError(
        copy(isRtl, "Select a unit with an active tenant.", "اختر وحدة مؤجرة لمستأجر نشط.")
      );
      return;
    }
    mutation.mutate({
      unitId,
      tenantId: unit.tenantId,
      categoryId,
      title: title.trim(),
      description: description.trim(),
      priority,
      ...(technicianId ? { technicianId } : {}),
      beforePhotos,
    });
  }

  const unavailable =
    options.units.length === 0 || options.categories.length === 0;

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
              {copy(isRtl, "Create maintenance ticket", "إنشاء طلب صيانة")}
            </h2>
            <p className="ll-modal-subtitle">
              {copy(
                isRtl,
                "Create a request for a tenant with an active lease in one of your units.",
                "أنشئ طلباً لمستأجر لديه عقد نشط في إحدى وحداتك."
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
          {(submitError || unavailable) && (
            <div className="ll-alert-error" role="alert">
              {submitError ||
                copy(
                  isRtl,
                  "Add an active leased unit and an active ticket category before creating a request.",
                  "أضف وحدة مؤجرة نشطة وفئة طلب نشطة قبل إنشاء الطلب."
                )}
            </div>
          )}

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="ticket-unit">
              {copy(isRtl, "Unit and tenant", "الوحدة والمستأجر")}
            </label>
            <select
              id="ticket-unit"
              className="ll-select"
              required
              value={unitId}
              onChange={(event) => setUnitId(event.target.value)}
            >
              <option value="">
                {copy(isRtl, "Select a leased unit", "اختر وحدة مؤجرة")}
              </option>
              {options.units.map((unit) => (
                <option key={`${unit.unitId}-${unit.tenantId}`} value={unit.unitId}>
                  {unit.buildingName} · {copy(isRtl, "Unit", "وحدة")}{" "}
                  {unit.unitNumber} — {unit.tenantName}
                </option>
              ))}
            </select>
          </div>

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="ticket-category">
              {copy(isRtl, "Category", "الفئة")}
            </label>
            <select
              id="ticket-category"
              className="ll-select"
              required
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">
                {copy(isRtl, "Select a category", "اختر فئة")}
              </option>
              {options.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {isRtl ? category.nameAr : category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="ticket-title">
              {copy(isRtl, "Issue title", "عنوان المشكلة")}
            </label>
            <input
              id="ticket-title"
              className="ll-input"
              required
              minLength={4}
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="ticket-description">
              {copy(isRtl, "Description", "الوصف")}
            </label>
            <textarea
              id="ticket-description"
              className="ll-textarea"
              required
              minLength={5}
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="ll-form-grid">
            <div className="ll-field">
              <label className="ll-field-label" htmlFor="ticket-priority">
                {copy(isRtl, "Priority", "الأولوية")}
              </label>
              <select
                id="ticket-priority"
                className="ll-select"
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as TicketPriority)
                }
              >
                <option value="low">{copy(isRtl, "Low", "منخفضة")}</option>
                <option value="medium">{copy(isRtl, "Medium", "متوسطة")}</option>
                <option value="high">{copy(isRtl, "High", "مرتفعة")}</option>
                <option value="urgent">{copy(isRtl, "Urgent", "عاجلة")}</option>
              </select>
            </div>

            <div className="ll-field">
              <label className="ll-field-label" htmlFor="ticket-technician">
                {copy(isRtl, "Assign technician (optional)", "إسناد إلى فني (اختياري)")}
              </label>
              <select
                id="ticket-technician"
                className="ll-select"
                value={technicianId}
                onChange={(event) => setTechnicianId(event.target.value)}
              >
                <option value="">
                  {copy(isRtl, "Leave unassigned", "بدون إسناد")}
                </option>
                {options.technicians.map((technician) => (
                  <option key={technician.id} value={technician.id}>
                    {technician.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="ticket-before-photos">
              {copy(isRtl, "Before photos (optional)", "صور قبل الإصلاح (اختياري)")}
            </label>
            <input
              id="ticket-before-photos"
              className="ll-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => handlePhotoSelection(event.target.files)}
            />
            <span className="ll-field-error">
              {photoError ||
                copy(
                  isRtl,
                  "Up to 5 images, 5 MB each.",
                  "حتى 5 صور، 5 ميغابايت للصورة."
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
              disabled={mutation.isPending || unavailable || Boolean(photoError)}
            >
              {mutation.isPending
                ? copy(isRtl, "Creating...", "جارٍ الإنشاء...")
                : copy(isRtl, "Create ticket", "إنشاء الطلب")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
