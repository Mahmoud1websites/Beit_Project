import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { AlertCircle, GitFork, Pencil, Plus, Search } from "lucide-react";
import CategoryDeactivateModal from "../../components/admin/CategoryDeactivateModal";
import CategoryFormModal from "../../components/admin/CategoryFormModal";
import { fetchCategories, updateCategory } from "../../features/admin/categoryApi";
import type { TicketCategory } from "../../features/admin/categoryApi";
import { useLanguage } from "../../features/i18n/useLanguage";
import { parseApiError } from "../../services/apiError";

export default function AdminCategoriesPage() {
  const { lang, t } = useLanguage();
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  // undefined = closed, null = new category, object = edit that category
  const [formTarget, setFormTarget] = useState<TicketCategory | null | undefined>(undefined);
  const [deactivateTarget, setDeactivateTarget] = useState<TicketCategory | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "categories", { search }],
    queryFn: () => fetchCategories(search),
    placeholderData: keepPreviousData,
  });

  const toggle = useMutation({
    mutationFn: (category: TicketCategory) =>
      updateCategory(category.id, { is_active: !category.is_active }),
    onSuccess: (updated) => {
      toast.success(
        t(updated.is_active ? "admin.categories.toastActivated" : "admin.categories.toastDeactivated")
      );
      setDeactivateTarget(null);
      return queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  function handleToggle(category: TicketCategory) {
    if (category.is_active) setDeactivateTarget(category);
    else toggle.mutate(category);
  }

  const items = data ?? [];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="m-0 text-xl font-bold text-slate-900">
            {t("admin.categories.title")}
          </h2>
          <p className="m-0 mt-1 text-sm text-slate-500">
            {t("admin.categories.subtitle")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormTarget(null)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0d7a6c] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0a6357]"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>{t("admin.categories.addButton")}</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t("admin.categories.searchPlaceholder")}
            aria-label={t("admin.categories.searchPlaceholder")}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 ps-9 pe-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0a1f44] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {isLoading ? (
          <div className="space-y-3 p-5" role="status" aria-label={t("common.loading")}>
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="h-8 animate-pulse rounded bg-slate-100" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertCircle className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="m-0 text-sm font-semibold text-slate-900">
                {t("admin.categories.loadError")}
              </p>
              <p className="m-0 mt-1 text-xs text-slate-500">
                {parseApiError(error).message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="cursor-pointer rounded-lg bg-[#0a1f44] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#132f63]"
            >
              {t("common.retry")}
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2.5 p-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <GitFork className="size-5" aria-hidden="true" />
            </div>
            <p className="m-0 text-sm font-semibold text-slate-900">
              {t("admin.categories.emptyTitle")}
            </p>
            <p className="m-0 text-xs text-slate-500">
              {t("admin.categories.emptyDesc")}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-5 py-3.5 text-start">{t("admin.categories.colNameEn")}</th>
                  <th scope="col" className="px-5 py-3.5 text-start">{t("admin.categories.colNameAr")}</th>
                  <th scope="col" className="px-5 py-3.5 text-start">{t("admin.categories.colStatus")}</th>
                  <th scope="col" className="px-5 py-3.5 text-end">{t("admin.categories.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((category) => {
                  const name = lang === "ar" ? category.name_ar : category.name_en;
                  return (
                    <tr key={category.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        <bdi>{category.name_en}</bdi>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        <bdi lang="ar">{category.name_ar}</bdi>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={category.is_active}
                            aria-label={`${t("common.active")}: ${name}`}
                            disabled={toggle.isPending}
                            onClick={() => handleToggle(category)}
                            className={[
                              "flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition disabled:cursor-wait disabled:opacity-60",
                              category.is_active ? "justify-end bg-[#0d7a6c]" : "justify-start bg-slate-300",
                            ].join(" ")}
                          >
                            <span className="size-4 rounded-full bg-white shadow-sm" />
                          </button>
                          <span className="text-xs text-slate-600">
                            {t(category.is_active ? "common.active" : "common.inactive")}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-end">
                        <button
                          type="button"
                          onClick={() => setFormTarget(category)}
                          aria-label={`${t("admin.categories.edit")}: ${name}`}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          <span>{t("admin.categories.edit")}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formTarget !== undefined && (
        <CategoryFormModal category={formTarget} onClose={() => setFormTarget(undefined)} />
      )}
      {deactivateTarget && (
        <CategoryDeactivateModal
          name={lang === "ar" ? deactivateTarget.name_ar : deactivateTarget.name_en}
          pending={toggle.isPending}
          onConfirm={() => toggle.mutate(deactivateTarget)}
          onClose={() => setDeactivateTarget(null)}
        />
      )}
    </section>
  );
}