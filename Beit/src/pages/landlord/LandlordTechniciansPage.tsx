import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Plus, Wrench } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import AddTechnicianModal from "../../components/ui/AddTechnicianModal";
import type { LandlordOutletContext } from "../../types/landlord";
import type { User } from "../../types/auth.types";
import {
  fetchLandlordTechnicians,
  setLandlordTechnicianStatus,
} from "../../services/technicianService";
import { parseApiError } from "../../services/apiError";
import { getLocale } from "../../utils/locale";

function copy(isRtl: boolean, en: string, ar: string): string {
  return isRtl ? ar : en;
}

export function LandlordTechniciansPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);

  const techniciansQuery = useQuery({
    queryKey: ["landlord", "technicians"],
    queryFn: fetchLandlordTechnicians,
  });

  const statusMutation = useMutation({
    mutationFn: ({ technician, isActive }: { technician: User; isActive: boolean }) =>
      setLandlordTechnicianStatus(technician.id, isActive),
    onSuccess: (technician) => {
      toast.success(
        copy(
          isRtl,
          technician.is_active ? "Technician activated." : "Technician deactivated.",
          technician.is_active ? "تم تفعيل الفني." : "تم إيقاف الفني."
        )
      );
      void queryClient.invalidateQueries({
        queryKey: ["landlord", "technicians"],
      });
    },
    onError: (error) => toast.error(parseApiError(error).message),
  });

  const technicians = techniciansQuery.data ?? [];
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const filteredTechnicians = technicians.filter((technician) =>
    [technician.full_name, technician.email, technician.phone ?? ""].some(
      (value) => value.toLocaleLowerCase().includes(normalizedSearch)
    )
  );

  return (
    <>
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {copy(isRtl, "Technicians", "الفنيون")}
          </h1>
          <p className="ll-page-subtitle">
            {copy(
              isRtl,
              "The people who do repairs in your buildings. Each one signs in to see their jobs.",
              "من يتولون الإصلاحات في مبانيك. لكل فني حساب يرى فيه مهامه."
            )}
          </p>
        </div>
        <button
          type="button"
          className="ll-btn-primary"
          onClick={() => setFormOpen(true)}
        >
          <Plus size={17} aria-hidden="true" />
          {copy(isRtl, "Add a technician", "إضافة فني")}
        </button>
      </header>

      <section className="ll-surface-card">
        {techniciansQuery.isLoading ? (
          <div
            className="space-y-3"
            role="status"
            aria-label={copy(isRtl, "Loading technicians", "جارٍ تحميل الفنيين")}
          >
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="h-14 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : techniciansQuery.isError ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <AlertCircle className="size-8 text-rose-600" aria-hidden="true" />
            <p className="m-0 text-sm">
              {copy(
                isRtl,
                "Could not load technicians.",
                "تعذّر تحميل قائمة الفنيين."
              )}
              <span className="block text-xs">
                {parseApiError(techniciansQuery.error).message}
              </span>
            </p>
            <button
              type="button"
              className="ll-btn-secondary"
              onClick={() => void techniciansQuery.refetch()}
            >
              {copy(isRtl, "Try again", "إعادة المحاولة")}
            </button>
          </div>
        ) : filteredTechnicians.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <span className="ll-empty-icon" aria-hidden="true">
              <Wrench size={24} />
            </span>
            <div>
              <h3 className="m-0 text-base font-semibold">
                {technicians.length === 0
                  ? copy(isRtl, "No technicians yet", "لا يوجد فنيون بعد")
                  : copy(isRtl, "No matching technicians", "لا يوجد فنيون مطابقون")}
              </h3>
              <p className="m-0 mt-1 text-sm">
                {technicians.length === 0
                  ? copy(
                      isRtl,
                      "Add one, then you can give them repair requests.",
                      "أضف فنياً ثم أسند إليه طلبات الصيانة."
                    )
                  : copy(
                      isRtl,
                      "Try a different name, email, or phone number.",
                      "جرّب البحث باسم أو بريد إلكتروني أو رقم هاتف آخر."
                    )}
              </p>
            </div>
          </div>
        ) : (
          <div className="ll-table-wrap">
            <table className="ll-leases-table">
              <thead>
                <tr>
                  <th scope="col">
                    {copy(isRtl, "Technician", "الفني")}
                  </th>
                  <th scope="col">
                    {copy(isRtl, "Phone", "الهاتف")}
                  </th>
                  <th scope="col">
                    {copy(isRtl, "Status", "الحالة")}
                  </th>
                  <th scope="col">
                    {copy(isRtl, "Added", "تاريخ الإضافة")}
                  </th>
                  <th scope="col" className="is-end">
                    {copy(isRtl, "Actions", "الإجراءات")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTechnicians.map((technician) => (
                  <tr key={technician.id}>
                    <td>
                      <div className="ll-cell-stack">
                        <bdi className="ll-cell-primary">{technician.full_name}</bdi>
                        <bdi className="ll-cell-secondary" dir="ltr">
                          {technician.email}
                        </bdi>
                      </div>
                    </td>
                    <td data-label={copy(isRtl, "Phone", "الهاتف")}>
                      <bdi dir="ltr">{technician.phone || "—"}</bdi>
                    </td>
                    <td data-label={copy(isRtl, "Status", "الحالة")}>
                      <span
                        className={`ll-ledger-badge ${technician.is_active ? "is-paid" : "is-pending"}`}
                      >
                        {technician.is_active
                          ? copy(isRtl, "Active", "نشط")
                          : copy(isRtl, "Can't sign in", "لا يمكنه الدخول")}
                      </span>
                    </td>
                    <td data-label={copy(isRtl, "Added", "تاريخ الإضافة")}>
                      {new Intl.DateTimeFormat(getLocale(isRtl), {
                        dateStyle: "medium",
                      }).format(new Date(technician.created_at))}
                    </td>
                    <td className="is-end">
                      <button
                        type="button"
                        className="ll-btn-secondary"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            technician,
                            isActive: !technician.is_active,
                          })
                        }
                      >
                        {technician.is_active
                          ? copy(isRtl, "Deactivate", "إيقاف")
                          : copy(isRtl, "Activate", "تفعيل")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <AddTechnicianModal
          isRtl={isRtl}
          onClose={() => setFormOpen(false)}
        />
      )}
    </>
  );
}
