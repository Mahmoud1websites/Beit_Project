import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, ImagePlus, Wrench } from "lucide-react";
import toast from "react-hot-toast";
import { parseApiError } from "../../services/apiError";
import {
  createTenantTicket,
  fetchTenantTicketOptions,
  fetchTenantTickets,
} from "../../services/tenantTicketService";
import { formatCurrency } from "../../utils/format";
import { useLanguage } from "../../features/i18n/useLanguage";

function statusLabel(status: string): string {
  return status.replaceAll("_", " ");
}

function statusTone(status: string): string {
  if (status === "resolved" || status === "closed") return "success";
  if (status === "open" || status === "reopened") return "pending";
  return "neutral";
}

export default function TenantMaintenanceTickets() {
  const { lang } = useLanguage();
  const queryClient = useQueryClient();
  const imageInput = useRef<HTMLInputElement>(null);
  const [leaseId, setLeaseId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [imageError, setImageError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const ticketsQuery = useQuery({
    queryKey: ["tenant", "tickets"],
    queryFn: fetchTenantTickets,
  });
  const optionsQuery = useQuery({
    queryKey: ["tenant", "ticket-options"],
    queryFn: fetchTenantTicketOptions,
  });

  const createMutation = useMutation({
    mutationFn: createTenantTicket,
    onSuccess: () => {
      toast.success("Maintenance request sent to your landlord.");
      setTitle("");
      setDescription("");
      setImages([]);
      setImageError("");
      setSubmitError("");
      if (imageInput.current) imageInput.current.value = "";
      void queryClient.invalidateQueries({ queryKey: ["tenant", "tickets"] });
    },
    onError: (error) => setSubmitError(parseApiError(error).message),
  });

  const options = optionsQuery.data;
  const selectedLeaseId = options?.leases.some((lease) => lease.id === leaseId)
    ? leaseId
    : options?.leases[0]?.id || "";
  const selectedCategoryId = options?.categories.some(
    (category) => category.id === categoryId
  )
    ? categoryId
    : options?.categories[0]?.id || "";

  function handleImageSelection(files: FileList | null) {
    const selected = Array.from(files ?? []);
    const invalidImage = selected.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
    );
    if (selected.length > 5 || invalidImage) {
      setImages([]);
      setImageError(
        "Choose up to 5 JPEG, PNG, or WebP images, each no larger than 5 MB."
      );
      return;
    }
    setImages(selected);
    setImageError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    createMutation.mutate({
      leaseId: selectedLeaseId,
      categoryId: selectedCategoryId,
      title: title.trim(),
      description: description.trim(),
      priority: "medium",
      images,
    });
  }

  return (
    <section
      id="maintenance-tickets"
      className="card tenant-panel tenant-ticket-panel"
    >
      <div className="tenant-panel-header">
        <div>
          <p className="tenant-section-label">MAINTENANCE</p>
          <h2>Maintenance requests</h2>
          <p>Report an issue to your landlord and follow its progress.</p>
        </div>
        <span className="tenant-count">
          {ticketsQuery.data?.length ?? 0} total
        </span>
      </div>

      {optionsQuery.isLoading ? (
        <div className="tenant-feedback" role="status">
          Loading your lease and maintenance options...
        </div>
      ) : optionsQuery.isError ? (
        <div className="tenant-feedback is-error" role="alert">
          <span>
            We couldn’t load your maintenance options.{" "}
            {parseApiError(optionsQuery.error).message}
          </span>
          <button
            type="button"
            className="ui-button ui-button--secondary"
            onClick={() => void optionsQuery.refetch()}
          >
            Try again
          </button>
        </div>
      ) : options?.leases.length ? (
        options.categories.length ? (
          <form className="tenant-ticket-form" onSubmit={handleSubmit}>
            {submitError && (
              <div className="tenant-feedback is-error" role="alert">
                {submitError}
              </div>
            )}
            <label className="tenant-ticket-field">
              <span>Rental unit</span>
              <select
                required
                value={selectedLeaseId}
                onChange={(event) => setLeaseId(event.target.value)}
              >
                {options.leases.map((lease) => (
                  <option key={lease.id} value={lease.id}>
                    {lease.buildingName} · Unit {lease.unitNumber}
                  </option>
                ))}
              </select>
            </label>
            <label className="tenant-ticket-field">
              <span>Issue category</span>
              <select
                required
                value={selectedCategoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                {options.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="tenant-ticket-field">
              <span>Subject</span>
              <input
                required
                minLength={4}
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Briefly describe the issue"
              />
            </label>
            <label className="tenant-ticket-field">
              <span>Description</span>
              <textarea
                required
                minLength={5}
                maxLength={2000}
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Tell your landlord what needs attention"
              />
            </label>
            <label className="tenant-ticket-field">
              <span>
                <ImagePlus size={16} aria-hidden="true" />
                Add photos (optional)
              </span>
              <input
                ref={imageInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(event) => handleImageSelection(event.target.files)}
              />
              <small>
                {imageError ||
                  "Up to 5 JPEG, PNG, or WebP images, 5 MB each."}
              </small>
            </label>
            <div className="tenant-ticket-submit">
              <span>Requests are sent to your landlord as medium priority.</span>
              <button
                type="submit"
                className="ui-button ui-button--primary"
                disabled={
                  createMutation.isPending ||
                  Boolean(imageError) ||
                  !selectedLeaseId ||
                  !selectedCategoryId
                }
              >
                <Wrench size={16} aria-hidden="true" />
                {createMutation.isPending ? "Sending..." : "Send request"}
              </button>
            </div>
          </form>
        ) : (
          <div className="tenant-feedback is-error" role="alert">
            Maintenance requests are temporarily unavailable because there are
            no active issue categories.
          </div>
        )
      ) : (
        <div className="tenant-empty-state tenant-empty-state--compact">
          <span className="tenant-empty-icon">
            <Wrench size={22} aria-hidden="true" />
          </span>
          <h3>Tickets are available with an active lease</h3>
          <p>
            Once your landlord approves a rental and its lease starts, you can
            report maintenance issues here.
          </p>
        </div>
      )}

      <div className="tenant-ticket-list">
        <h3>
          <ClipboardList size={18} aria-hidden="true" />
          Your requests
        </h3>
        {ticketsQuery.isLoading ? (
          <div className="tenant-feedback" role="status">
            Loading your maintenance requests...
          </div>
        ) : ticketsQuery.isError ? (
          <div className="tenant-feedback is-error" role="alert">
            <span>
              We couldn’t load your requests.{" "}
              {parseApiError(ticketsQuery.error).message}
            </span>
            <button
              type="button"
              className="ui-button ui-button--secondary"
              onClick={() => void ticketsQuery.refetch()}
            >
              Try again
            </button>
          </div>
        ) : !ticketsQuery.data?.length ? (
          <p className="tenant-ticket-empty">You haven’t sent any requests yet.</p>
        ) : (
          ticketsQuery.data.map((ticket) => (
            <article key={ticket.id} className="tenant-ticket-item">
              <div className="tenant-ticket-item-heading">
                <div>
                  <strong>{ticket.title}</strong>
                  <span>
                    {ticket.buildingName} · Unit {ticket.unitNumber} ·{" "}
                    {ticket.categoryName}
                  </span>
                </div>
                <span
                  className={`tenant-status tenant-status--${statusTone(ticket.status)}`}
                >
                  {statusLabel(ticket.status)}
                </span>
              </div>
              <p>{ticket.description}</p>
              {ticket.resolutionNote && (
                <p className="tenant-ticket-resolution-note">
                  <strong>Technician’s note:</strong> {ticket.resolutionNote}
                </p>
              )}
              {ticket.repairCost !== null && (
                <p className="tenant-ticket-repair-cost">
                  Repair cost: {formatCurrency(ticket.repairCost, lang)}
                </p>
              )}
              {ticket.imageUrls.length > 0 && (
                <div className="tenant-ticket-images">
                  {ticket.imageUrls.map((url, index) => (
                    <a
                      key={`${ticket.id}-${url}`}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open photo ${index + 1} for ${ticket.title}`}
                    >
                      <img src={url} alt="" loading="lazy" />
                    </a>
                  ))}
                </div>
              )}
              {ticket.afterImageUrls.length > 0 && (
                <div>
                  <strong className="tenant-ticket-photo-label">
                    Repair photos
                  </strong>
                  <div className="tenant-ticket-images">
                    {ticket.afterImageUrls.map((url, index) => (
                      <a
                        key={`${ticket.id}-after-${url}`}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open repair photo ${index + 1} for ${ticket.title}`}
                      >
                        <img src={url} alt="" loading="lazy" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
              <small>
                Sent {new Date(ticket.createdAt).toLocaleDateString()}
              </small>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
