import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ClipboardList, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import AddLandlordTicketModal from "../../components/ui/AddLandlordTicketModal";
import type { LandlordOutletContext } from "../../types/landlord";
import {
  assignLandlordTicket,
  fetchLandlordTicketOptions,
  fetchLandlordTickets,
  type LandlordTicket,
} from "../../services/landlordTicketService";
import { parseApiError } from "../../services/apiError";

function copy(isRtl: boolean, en: string, ar: string): string {
  return isRtl ? ar : en;
}

function statusLabel(status: LandlordTicket["status"], isRtl: boolean): string {
  const labels: Record<LandlordTicket["status"], [string, string]> = {
    open: ["Open", "مفتوح"],
    assigned: ["Assigned", "مسند"],
    in_progress: ["In progress", "قيد التنفيذ"],
    resolved: ["Resolved", "تم الإصلاح"],
    closed: ["Closed", "مغلق"],
    reopened: ["Reopened", "أعيد فتحه"],
  };
  const [en, ar] = labels[status];
  return copy(isRtl, en, ar);
}

function priorityLabel(
  priority: LandlordTicket["priority"],
  isRtl: boolean
): string {
  const labels: Record<LandlordTicket["priority"], [string, string]> = {
    low: ["Low", "منخفضة"],
    medium: ["Medium", "متوسطة"],
    high: ["High", "مرتفعة"],
    urgent: ["Urgent", "عاجلة"],
  };
  const [en, ar] = labels[priority];
  return copy(isRtl, en, ar);
}

export function LandlordTicketsPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [selectedTechnicians, setSelectedTechnicians] = useState<
    Record<string, string>
  >({});

  const ticketsQuery = useQuery({
    queryKey: ["landlord", "tickets"],
    queryFn: fetchLandlordTickets,
  });
  const optionsQuery = useQuery({
    queryKey: ["landlord", "ticket-options"],
    queryFn: fetchLandlordTicketOptions,
  });

  const assignMutation = useMutation({
    mutationFn: ({
      ticketId,
      technicianId,
    }: {
      ticketId: string;
      technicianId: string;
    }) => assignLandlordTicket(ticketId, technicianId),
    onSuccess: () => {
      toast.success(copy(isRtl, "Technician assigned.", "تم إسناد المهمة للفني."));
      void queryClient.invalidateQueries({ queryKey: ["landlord", "tickets"] });
      setSelectedTechnicians({});
    },
    onError: (error) => toast.error(parseApiError(error).message),
  });

  const tickets = ticketsQuery.data ?? [];
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const filteredTickets = tickets.filter((ticket) =>
    [
      ticket.title,
      ticket.description,
      ticket.buildingName,
      ticket.unitNumber,
      ticket.tenantName,
      ticket.technicianName ?? "",
    ].some((value) => value.toLocaleLowerCase().includes(normalizedSearch))
  );
  const options = optionsQuery.data;

  return (
    <section className="space-y-5">
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {copy(isRtl, "Maintenance tickets", "طلبات الصيانة")}
          </h1>
          <p className="ll-page-subtitle">
            {copy(
              isRtl,
              "Create requests for active tenants and assign them to your technicians.",
              "أنشئ طلبات للمستأجرين الحاليين وأسندها إلى الفنيين لديك."
            )}
          </p>
        </div>
        <button
          type="button"
          className="ll-btn-primary"
          disabled={optionsQuery.isLoading || optionsQuery.isError}
          onClick={() => setFormOpen(true)}
        >
          <Plus size={17} aria-hidden="true" />
          {copy(isRtl, "Create ticket", "إنشاء طلب")}
        </button>
      </header>

      {optionsQuery.isError && (
        <div className="ll-alert-error" role="alert">
          {copy(
            isRtl,
            "Ticket creation options could not be loaded.",
            "تعذر تحميل بيانات إنشاء الطلب."
          )}{" "}
          {parseApiError(optionsQuery.error).message}
          <button
            type="button"
            className="ms-2 underline"
            onClick={() => void optionsQuery.refetch()}
          >
            {copy(isRtl, "Retry", "إعادة المحاولة")}
          </button>
        </div>
      )}

      <section className="ll-surface-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="m-0 text-lg font-semibold text-slate-900">
              {copy(isRtl, "Tickets for your properties", "طلبات عقاراتك")}
            </h2>
            <p className="m-0 mt-1 text-sm text-slate-500">
              {copy(
                isRtl,
                "Open or reopened tickets can be assigned or reassigned.",
                "يمكن إسناد الطلبات المفتوحة أو المعاد فتحها أو تغيير الفني."
              )}
            </p>
          </div>
          {!optionsQuery.isLoading &&
            options?.technicians.length === 0 &&
            optionsQuery.isSuccess && (
              <Link to="/landlord/technicians" className="ll-btn-secondary">
                {copy(isRtl, "Add a technician first", "أضف فنياً أولاً")}
              </Link>
            )}
        </div>

        {ticketsQuery.isLoading ? (
          <div
            className="space-y-3"
            role="status"
            aria-label={copy(isRtl, "Loading tickets", "جارٍ تحميل الطلبات")}
          >
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="h-16 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : ticketsQuery.isError ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <AlertCircle className="size-8 text-rose-600" aria-hidden="true" />
            <p className="m-0 text-sm text-slate-700">
              {copy(isRtl, "Could not load tickets.", "تعذر تحميل الطلبات.")}
              <span className="block text-xs text-slate-500">
                {parseApiError(ticketsQuery.error).message}
              </span>
            </p>
            <button
              type="button"
              className="ll-btn-secondary"
              onClick={() => void ticketsQuery.refetch()}
            >
              {copy(isRtl, "Try again", "إعادة المحاولة")}
            </button>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="ll-empty-icon" aria-hidden="true">
              <ClipboardList size={24} />
            </span>
            <div>
              <h3 className="m-0 text-base font-semibold text-slate-900">
                {tickets.length === 0
                  ? copy(isRtl, "No maintenance tickets yet", "لا توجد طلبات صيانة بعد")
                  : copy(isRtl, "No matching tickets", "لا توجد طلبات مطابقة")}
              </h3>
              <p className="m-0 mt-1 text-sm text-slate-500">
                {tickets.length === 0
                  ? copy(
                      isRtl,
                      "Create a request for a tenant with an active lease, then assign a technician.",
                      "أنشئ طلباً لمستأجر بعقد نشط ثم أسنده إلى فني."
                    )
                  : copy(
                      isRtl,
                      "Try a different ticket, tenant, unit, or technician name.",
                      "جرّب البحث بعنوان أو مستأجر أو وحدة أو فني آخر."
                    )}
              </p>
            </div>
            {tickets.length === 0 && (
              <button
                type="button"
                className="ll-btn-primary"
                onClick={() => setFormOpen(true)}
              >
                <Plus size={17} aria-hidden="true" />
                {copy(isRtl, "Create your first ticket", "أنشئ أول طلب")}
              </button>
            )}
          </div>
        ) : (
          <div className="ll-table-wrap">
            <table className="ll-units-table">
              <thead>
                <tr>
                  <th scope="col" className="text-start">
                    {copy(isRtl, "Ticket", "الطلب")}
                  </th>
                  <th scope="col" className="text-start">
                    {copy(isRtl, "Property / tenant", "العقار / المستأجر")}
                  </th>
                  <th scope="col" className="text-start">
                    {copy(isRtl, "Priority / status", "الأولوية / الحالة")}
                  </th>
                  <th scope="col" className="text-start">
                    {copy(isRtl, "Technician", "الفني")}
                  </th>
                  <th scope="col" className="text-end">
                    {copy(isRtl, "Assignment", "الإسناد")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((ticket) => {
                  const assignable = ["open", "assigned", "reopened"].includes(
                    ticket.status
                  );
                  const selectedTechnician =
                    selectedTechnicians[ticket.id] ??
                    ticket.technicianId ??
                    "";
                  return (
                    <tr key={ticket.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          {ticket.imageUrls[0] && (
                            <a
                              href={ticket.imageUrls[0]}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open maintenance photo for ${ticket.title}`}
                              className="shrink-0"
                            >
                              <img
                                src={ticket.imageUrls[0]}
                                alt=""
                                className="size-12 rounded-md object-cover"
                                loading="lazy"
                              />
                            </a>
                          )}
                          {ticket.afterImageUrls[0] && (
                            <a
                              href={ticket.afterImageUrls[0]}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open repair photo for ${ticket.title}`}
                              className="shrink-0"
                            >
                              <img
                                src={ticket.afterImageUrls[0]}
                                alt=""
                                className="size-12 rounded-md object-cover"
                                loading="lazy"
                              />
                            </a>
                          )}
                          <div>
                            <div className="font-semibold">{ticket.title}</div>
                            <div className="text-xs text-slate-500">
                              {ticket.categoryName}
                              {ticket.imageUrls.length +
                                ticket.afterImageUrls.length >
                                1 &&
                                ` · ${ticket.imageUrls.length + ticket.afterImageUrls.length} photos`}
                            </div>
                            {ticket.resolutionNote && (
                              <p className="m-0 mt-1 max-w-xs text-xs text-slate-600">
                                {ticket.resolutionNote}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{ticket.buildingName} · {ticket.unitNumber}</div>
                        <div className="text-xs text-slate-500">
                          {ticket.tenantName}
                        </div>
                      </td>
                      <td>
                        <div className="font-medium">
                          {priorityLabel(ticket.priority, isRtl)}
                        </div>
                        <div className="text-xs text-slate-500">
                          {statusLabel(ticket.status, isRtl)}
                        </div>
                      </td>
                      <td>
                        {assignable ? (
                          <select
                            className="ll-select min-w-40"
                            aria-label={copy(
                              isRtl,
                              `Technician for ${ticket.title}`,
                              `الفني المسؤول عن ${ticket.title}`
                            )}
                            value={selectedTechnician}
                            onChange={(event) =>
                              setSelectedTechnicians((current) => ({
                                ...current,
                                [ticket.id]: event.target.value,
                              }))
                            }
                          >
                            <option value="">
                              {copy(isRtl, "Select technician", "اختر فنيّاً")}
                            </option>
                            {options?.technicians.map((technician) => (
                              <option key={technician.id} value={technician.id}>
                                {technician.fullName}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span>{ticket.technicianName ?? "—"}</span>
                        )}
                      </td>
                      <td className="is-end">
                        {assignable && (
                          <button
                            type="button"
                            className="ll-btn-secondary"
                            disabled={
                              !selectedTechnician ||
                              assignMutation.isPending ||
                              !optionsQuery.isSuccess
                            }
                            onClick={() =>
                              assignMutation.mutate({
                                ticketId: ticket.id,
                                technicianId: selectedTechnician,
                              })
                            }
                          >
                            {ticket.technicianId
                              ? copy(isRtl, "Reassign", "تغيير الفني")
                              : copy(isRtl, "Assign", "إسناد")}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && options && (
        <AddLandlordTicketModal
          isRtl={isRtl}
          options={options}
          onClose={() => setFormOpen(false)}
        />
      )}
    </section>
  );
}
