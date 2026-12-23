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
  const activeCount = technicians.filter(
    (technician) => technician.is_active
  ).length;

  return (
    <section className="space-y-5">
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {copy(isRtl, "Technicians", "الفنيون")}
          </h1>
          <p className="ll-page-subtitle">
            {copy(
              isRtl,
              "Create and manage the technicians who handle maintenance for your properties.",
              "أنشئ حسابات الفنيين الذين يتولون أعمال الصيانة في عقاراتك وأدرها."
            )}
          </p>
        </div>
        <button
          type="button"
          className="ll-btn-primary"
          onClick={() => setFormOpen(true)}
        >
          <Plus size={17} aria-hidden="true" />
          {copy(isRtl, "Add technician", "إضافة فني")}
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="ll-surface-card">
          <p className="m-0 text-sm text-slate-500">
            {copy(isRtl, "Total technicians", "إجمالي الفنيين")}
          </p>
          <p className="mb-0 mt-2 text-2xl font-bold text-slate-900">
            {techniciansQuery.isLoading ? "—" : technicians.length}
          </p>
        </article>
        <article className="ll-surface-card">
          <p className="m-0 text-sm text-slate-500">
            {copy(isRtl, "Active technicians", "الفنيون النشطون")}
          </p>
          <p className="mb-0 mt-2 text-2xl font-bold text-slate-900">
            {techniciansQuery.isLoading ? "—" : activeCount}
          </p>
        </article>
      </div>

      <section className="ll-surface-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="m-0 text-lg font-semibold text-slate-900">
              {copy(isRtl, "Your technicians", "الفنيون لديك")}
            </h2>
            <p className="m-0 mt-1 text-sm text-slate-500">
              {copy(
                isRtl,
                "Technician login accounts are private to your landlord account.",
                "حسابات الدخول للفنيين خاصة بحساب المالك الخاص بك."
              )}
            </p>
          </div>
        </div>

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
            <p className="m-0 text-sm text-slate-700">
              {copy(
                isRtl,
                "Could not load technicians.",
                "تعذر تحميل قائمة الفنيين."
              )}
              <span className="block text-xs text-slate-500">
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
              <h3 className="m-0 text-base font-semibold text-slate-900">
                {technicians.length === 0
                  ? copy(isRtl, "No technicians yet", "لا يوجد فنيون بعد")
                  : copy(isRtl, "No matching technicians", "لا يوجد فنيون مطابقون")}
              </h3>
              <p className="m-0 mt-1 text-sm text-slate-500">
                {technicians.length === 0
                  ? copy(
                      isRtl,
                      "Add a technician to give them an account for the technician portal.",
                      "أضف فنياً لإنشاء حساب يتيح له الدخول إلى بوابة الفني."
                    )
                  : copy(
                      isRtl,
                      "Try a different name, email, or phone number.",
                      "جرّب البحث باسم أو بريد إلكتروني أو رقم هاتف آخر."
                    )}
              </p>
            </div>
            {technicians.length === 0 && (
              <button
                type="button"
                className="ll-btn-primary"
                onClick={() => setFormOpen(true)}
              >
                <Plus size={17} aria-hidden="true" />
                {copy(isRtl, "Add your first technician", "أضف أول فني")}
              </button>
            )}
          </div>
        ) : (
          <div className="ll-table-wrap">
            <table className="ll-units-table">
              <thead>
                <tr>
                  <th scope="col" className="text-start">
                    {copy(isRtl, "Technician", "الفني")}
                  </th>
                  <th scope="col" className="text-start">
                    {copy(isRtl, "Phone", "الهاتف")}
                  </th>
                  <th scope="col" className="text-start">
                    {copy(isRtl, "Status", "الحالة")}
                  </th>
                  <th scope="col" className="text-start">
                    {copy(isRtl, "Added", "تاريخ الإضافة")}
                  </th>
                  <th scope="col" className="text-end">
                    {copy(isRtl, "Actions", "الإجراءات")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTechnicians.map((technician) => (
                  <tr key={technician.id}>
                    <td>
                      <div className="font-semibold">{technician.full_name}</div>
                      <div className="text-xs text-slate-500" dir="ltr">
                        {technician.email}
                      </div>
                    </td>
                    <td dir="ltr">{technician.phone || "—"}</td>
                    <td>
                      <span
                        className={[
                          "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                          technician.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600",
                        ].join(" ")}
                      >
                        {technician.is_active
                          ? copy(isRtl, "Active", "نشط")
                          : copy(isRtl, "Inactive", "غير نشط")}
                      </span>
                    </td>
                    <td>
                      {new Intl.DateTimeFormat(isRtl ? "ar" : "en", {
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
    </section>
  );
}
