import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ClipboardList, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import AddLandlordTicketModal from "../../components/ui/AddLandlordTicketModal";
import { UnitsTableRowsSkeleton } from "../../components/ui/LandlordSkeleton";
import { ViewTabs } from "../../components/ui/ViewTabs";
import { TicketHistory } from "../../features/tickets/components/TicketHistory";
import type { LandlordOutletContext } from "../../types/landlord";
import {
  assignLandlordTicket,
  fetchLandlordTicketOptions,
  fetchLandlordTickets,
  type LandlordTicket,
} from "../../services/landlordTicketService";
import { parseApiError } from "../../services/apiError";
import {
  getTicketPriorityLabel,
  getTicketStatusLabel,
} from "../../utils/maintenancePayUtils";
import { formatPlace } from "../../utils/place";

function copy(isRtl: boolean, en: string, ar: string): string {
  return isRtl ? ar : en;
}

export function LandlordTicketsPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const queryClient = useQueryClient();
  const [view, setView] = useState<"open" | "history">("open");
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
      void queryClient.invalidateQueries({ queryKey: ["landlord", "menu-counts"] });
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
  const isFinished = (ticket: LandlordTicket) =>
    ticket.status === "resolved" || ticket.status === "closed";
  const openTickets = filteredTickets.filter((ticket) => !isFinished(ticket));
  const finishedTickets = filteredTickets.filter(isFinished);
  const visibleTickets = view === "open" ? openTickets : finishedTickets;
  const options = optionsQuery.data;

  return (
    <>
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {copy(isRtl, "Repair requests", "طلبات الصيانة")}
          </h1>
          <p className="ll-page-subtitle">
            {copy(
              isRtl,
              "Problems in your units. Choose a technician for each one, then follow the repair.",
              "الأعطال في وحداتك. اختر فنياً لكل طلب ثم تابع الإصلاح."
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
          {copy(isRtl, "Add a request", "إضافة طلب")}
        </button>
      </header>

      {optionsQuery.isError && (
        <div className="ll-alert-error" role="alert">
          {copy(
            isRtl,
            "The form for new requests could not be loaded.",
            "تعذّر تحميل نموذج الطلب الجديد."
          )}{" "}
          {parseApiError(optionsQuery.error).message}
          <button
            type="button"
            className="ms-2 underline"
            onClick={() => void optionsQuery.refetch()}
          >
            {copy(isRtl, "Try again", "إعادة المحاولة")}
          </button>
        </div>
      )}

      <section className="ll-surface-card">
        {options?.technicians.length === 0 && (
          <div className="ll-alert-row mb-4">
            <p className="ll-field-help">
              {copy(
                isRtl,
                "You have no technicians yet. Add one so you can give them repairs.",
                "ليس لديك فنيون بعد. أضف فنياً لتسند إليه الإصلاحات."
              )}
            </p>
            <Link to="/landlord/technicians" className="ll-btn-secondary">
              {copy(isRtl, "Add a technician", "إضافة فني")}
            </Link>
          </div>
        )}

        {ticketsQuery.isSuccess && (
          <div className="mb-4">
            <ViewTabs
              label={copy(isRtl, "Requests view", "عرض الطلبات")}
              value={view}
              onChange={setView}
              tabs={[
                {
                  id: "open",
                  label: copy(isRtl, "Open", "المفتوحة"),
                  count: openTickets.length,
                },
                {
                  id: "history",
                  label: copy(isRtl, "History", "السابقة"),
                  count: finishedTickets.length,
                },
              ]}
            />
          </div>
        )}

        {ticketsQuery.isLoading ? (
          <div
            role="status"
            aria-label={copy(isRtl, "Loading repair requests", "جارٍ تحميل الطلبات")}
          >
            <UnitsTableRowsSkeleton />
          </div>
        ) : ticketsQuery.isError ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <AlertCircle className="size-8 text-rose-600" aria-hidden="true" />
            <p className="m-0 text-sm ">
              {copy(isRtl, "The repair requests could not be loaded.", "تعذّر تحميل الطلبات.")}
              <span className="block text-xs ">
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
        ) : visibleTickets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="ll-empty-icon" aria-hidden="true">
              <ClipboardList size={24} />
            </span>
            <div>
              <h3 className="m-0 text-base font-semibold ">
                {tickets.length === 0
                  ? copy(isRtl, "No repair requests yet", "لا توجد طلبات صيانة بعد")
                  : normalizedSearch
                    ? copy(isRtl, "No matching requests", "لا توجد طلبات مطابقة")
                    : view === "open"
                      ? copy(isRtl, "No open requests", "لا توجد طلبات مفتوحة")
                      : copy(isRtl, "No finished repairs yet", "لا توجد طلبات منتهية بعد")}
              </h3>
              <p className="m-0 mt-1 text-sm ">
                {tickets.length === 0
                  ? copy(
                      isRtl,
                      "Tenants can report problems themselves, or you can add one here.",
                      "يمكن للمستأجرين الإبلاغ عن الأعطال، أو يمكنك إضافة طلب هنا."
                    )
                  : normalizedSearch && copy(
                      isRtl,
                      "Try another problem, tenant, unit or technician.",
                      "جرّب البحث بعنوان أو مستأجر أو وحدة أو فني آخر."
                    )}
              </p>
            </div>
          </div>
        ) : (
          <div className="ll-table-wrap">
            <table className="ll-leases-table">
              <thead>
                <tr>
                  <th scope="col">{copy(isRtl, "Problem", "المشكلة")}</th>
                  <th scope="col">{copy(isRtl, "Tenant and unit", "المستأجر والوحدة")}</th>
                  <th scope="col">{copy(isRtl, "Urgency", "الأولوية")}</th>
                  <th scope="col">{copy(isRtl, "Status", "الحالة")}</th>
                  <th scope="col">{copy(isRtl, "Technician", "الفني")}</th>
                </tr>
              </thead>
              <tbody>
                {visibleTickets.map((ticket) => {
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
                              aria-label={copy(isRtl, `Photo of the problem: ${ticket.title}`, `صورة المشكلة: ${ticket.title}`)}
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
                              aria-label={copy(isRtl, `Photo after the repair: ${ticket.title}`, `صورة بعد الإصلاح: ${ticket.title}`)}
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
                            <div className="ll-cell-primary">
                              <bdi>{ticket.title}</bdi>
                            </div>
                            <div className="ll-cell-secondary">
                              {isRtl ? ticket.categoryNameAr : ticket.categoryName}
                            </div>
                            {ticket.resolutionNote && (
                              <p className="ll-cell-secondary" dir="auto">
                                {ticket.resolutionNote}
                              </p>
                            )}
                            <TicketHistory
                              ticketId={ticket.id}
                              viewer="landlord"
                              isRtl={isRtl}
                            />
                          </div>
                        </div>
                      </td>
                      <td data-label={copy(isRtl, "Tenant", "المستأجر")}>
                        <div className="ll-cell-stack">
                          <bdi>{ticket.tenantName}</bdi>
                          <span className="ll-cell-secondary">
                            {formatPlace(ticket.buildingName, ticket.unitNumber, isRtl)}
                          </span>
                        </div>
                      </td>
                      <td data-label={copy(isRtl, "Urgency", "الأولوية")}>
                        {getTicketPriorityLabel(ticket.priority, isRtl)}
                      </td>
                      <td data-label={copy(isRtl, "Status", "الحالة")}>
                        <span className={`ll-ticket-pill is-${ticket.status}`}>
                          {getTicketStatusLabel(ticket.status, isRtl)}
                        </span>
                      </td>
                      <td data-label={copy(isRtl, "Technician", "الفني")}>
                        {assignable ? (
                          <div className="ll-assign">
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
                          <button
                            type="button"
                            className="ll-btn-secondary"
                            disabled={
                              !selectedTechnician ||
                              selectedTechnician === ticket.technicianId ||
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
                              ? copy(isRtl, "Change", "تغيير")
                              : copy(isRtl, "Assign", "إسناد")}
                          </button>
                          </div>
                        ) : (
                          <bdi>
                            {ticket.technicianName ?? copy(isRtl, "None", "لا يوجد")}
                          </bdi>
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
    </>
  );
}
