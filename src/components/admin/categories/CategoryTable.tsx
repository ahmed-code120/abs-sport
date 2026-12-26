"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import CategoryForm, { type Category } from "./CategoryForm";

import {
  deleteCategory,
  toggleCategoryStatus,
} from "@/app/admin/dashboard/categories/actions";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Loader2,
  Tags,
  ImageIcon,
  RefreshCw,
  X,
  AlertCircle,
  FolderOpen,
} from "lucide-react";

type Props = {
  categories: Category[];
};

function formatDate(date: string | null | undefined, locale: string): string {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : "fr-TN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsedDate);
}

export default function CategoryTable({ categories }: Props) {
  const locale = useLocale();
  const t = useTranslations("admin.categories");
  const admin = useTranslations("admin");
  const actionErrors = useTranslations("admin.categoryErrors");
  const common = useTranslations("common");
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const safeCategories = categories;

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale);

    if (!query) return safeCategories;

    return safeCategories.filter((category) => {
      const searchableValues = [
        category.name_fr,
        category.name_ar,
        category.slug,
      ];

      return searchableValues.some((value) =>
        String(value ?? "")
          .toLocaleLowerCase(locale)
          .includes(query)
      );
    });
  }, [safeCategories, search, locale]);

  const activeCount = safeCategories.filter(
    (category) => category.is_active
  ).length;

  const inactiveCount = safeCategories.length - activeCount;

  function refreshData() {
    startTransition(() => {
      router.refresh();
    });
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    refreshData();
  }

  function openCreateForm() {
    setEditing(null);
    setShowForm(true);
    setError("");
  }

  function openEditForm(category: Category) {
    setEditing(category);
    setShowForm(true);
    setError("");
  }

  async function handleDelete(category: Category) {
    if (processingId || isPending) return;

    const confirmed = window.confirm(
      admin("confirmDeleteCategory", {
        category: locale === "ar" ? category.name_ar || category.name_fr : category.name_fr,
      })
    );

    if (!confirmed) return;

    setProcessingId(category.id);
    setError("");

    try {
      await deleteCategory(category.id);
      refreshData();
    } catch (err) {
      const code = err instanceof Error ? err.message : "delete_failed";
      setError(
        code === "delete_failed"
          ? actionErrors("deleteFailed")
          : admin("deleteCategoryFailed"),
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleToggle(category: Category) {
    if (processingId || isPending) return;

    setProcessingId(category.id);
    setError("");

    try {
      await toggleCategoryStatus(
        category.id,
        !category.is_active
      );

      refreshData();
    } catch (err) {
      const code = err instanceof Error ? err.message : "status_failed";
      setError(
        code === "status_failed"
          ? actionErrors("statusFailed")
          : admin("toggleCategoryFailed"),
      );
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-8">

      {/* PAGE HEADER */}
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-gray-500">
            <span>ABS SPORT</span>
            <span>/</span>
            <span>{t("admin")}</span>
            <span>/</span>
            <span className="text-orange-500">{t("all")}</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
            {t("all")}
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            {t("description")}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          disabled={Boolean(processingId)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-black shadow-lg shadow-orange-500/10 transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={19} />
          {t("add")}
        </button>
      </header>

      {/* ERROR MESSAGE */}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <p className="text-sm text-red-400">
              {error}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label={admin("closeError")}
            className="text-red-400 transition hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {/* TOTAL */}
        <div className="rounded-2xl border border-white/10 bg-[#141414] p-5 transition hover:border-orange-500/30">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">
              {t("count")}
            </p>

            <div className="rounded-xl bg-orange-500/10 p-2.5">
              <Tags size={21} className="text-orange-500" />
            </div>
          </div>

          <p className="mt-5 text-3xl font-bold text-white">
            {safeCategories.length}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {t("saved")}
          </p>
        </div>

        {/* ACTIVE */}
        <div className="rounded-2xl border border-white/10 bg-[#141414] p-5 transition hover:border-green-500/30">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">
              {t("active")}
            </p>

            <div className="rounded-xl bg-green-500/10 p-2.5">
              <Package size={21} className="text-green-400" />
            </div>
          </div>

          <p className="mt-5 text-3xl font-bold text-white">
            {activeCount}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {t("visible")}
          </p>
        </div>

        {/* INACTIVE */}
        <div className="rounded-2xl border border-white/10 bg-[#141414] p-5 transition hover:border-yellow-500/30">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">
              {t("inactive")}
            </p>

            <div className="rounded-xl bg-yellow-500/10 p-2.5">
              <RefreshCw size={21} className="text-yellow-400" />
            </div>
          </div>

          <p className="mt-5 text-3xl font-bold text-white">
            {inactiveCount}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {t("disabled")}
          </p>
        </div>

      </section>

      {/* CATEGORY TABLE */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#141414]">

        {/* TABLE HEADER */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 p-5 md:flex-row md:items-center md:p-6">
          <div>
            <h2 className="text-lg font-bold text-white">
              {t("all")}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {t("found", { count: filteredCategories.length })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={refreshData}
              disabled={isPending || Boolean(processingId)}
              title={t("refresh")}
              aria-label={t("refresh")}
              className="rounded-xl border border-white/10 p-3 text-gray-400 transition hover:border-orange-500/40 hover:text-orange-500 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={isPending ? "animate-spin" : ""}
              />
            </button>

            <span className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-gray-400">
              {t("total", { count: safeCategories.length })}
            </span>
          </div>
        </div>

        {/* SEARCH */}
        <div className="border-b border-white/10 p-5 md:px-6">
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d0d0d] px-4 py-3 transition focus-within:border-orange-500/50">
            <Search
              size={19}
              className="shrink-0 text-gray-500"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchPlaceholder")}
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-600"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={common("clear")}
                className="text-gray-500 transition hover:text-orange-500"
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-start">

            <thead className="bg-white/[0.025] text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-4 font-semibold">
                  {t("category")}
                </th>

                <th className="px-6 py-4 font-semibold">
                  {t("nameAr")}
                </th>

                <th className="px-6 py-4 font-semibold">
                  {t("slug")}
                </th>

                <th className="px-6 py-4 font-semibold">
                  {common("status")}
                </th>

                <th className="px-6 py-4 font-semibold">
                  {t("createdAt")}
                </th>

                <th className="px-6 py-4 text-end font-semibold">
                  {common("actions")}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/5">

              {filteredCategories.map((category) => {
                const isProcessing = processingId === category.id;

                return (
                  <tr
                    key={category.id}
                    className="transition hover:bg-white/[0.025]"
                  >

                    {/* CATEGORY */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">

                        {category.image_url ? (
                          <Image
                            src={category.image_url}
                            alt={locale === "ar" ? category.name_ar || category.name_fr : category.name_fr}
                            width={48}
                            height={48}
                            loading="lazy"
                            unoptimized
                            className="h-12 w-12 shrink-0 rounded-xl border border-white/10 bg-white/5 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                            <ImageIcon
                              size={20}
                              className="text-gray-500"
                            />
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {(locale === "ar" ? category.name_ar : category.name_fr) || t("unnamed")}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {category.id
                              ? category.id.slice(0, 8)
                              : t("noId")}
                          </p>
                        </div>

                      </div>
                    </td>

                    {/* ARABIC NAME */}
                    <td className="px-6 py-4 text-sm text-gray-300">
                      <span dir="rtl">
                        {category.name_ar || "—"}
                      </span>
                    </td>

                    {/* SLUG */}
                    <td className="px-6 py-4">
                      <code className="rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-gray-400">
                        {category.slug || "—"}
                      </code>
                    </td>

                    {/* STATUS */}
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        disabled={Boolean(processingId) || isPending}
                        onClick={() => handleToggle(category)}
                        aria-label={t("editStatus", {
                          category: locale === "ar" ? category.name_ar || category.name_fr : category.name_fr,
                        })}
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          category.is_active
                            ? "bg-green-500/10 text-green-400 hover:bg-green-500/20"
                            : "bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        }`}
                      >
                        {isProcessing ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        )}

                        {category.is_active ? t("activeStatus") : t("inactiveStatus")}
                      </button>
                    </td>

                    {/* DATE */}
                    <td className="px-6 py-4 text-xs text-gray-500">
                      {formatDate(category.created_at, locale)}
                    </td>

                    {/* ACTIONS */}
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">

                        <button
                          type="button"
                          title={t("edit")}
                          aria-label={`${t("edit")} ${locale === "ar" ? category.name_ar || category.name_fr : category.name_fr}`}
                          disabled={Boolean(processingId) || isPending}
                          onClick={() => openEditForm(category)}
                          className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:border-orange-500/40 hover:bg-orange-500/10 hover:text-orange-500 disabled:opacity-50"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title={t("delete")}
                          aria-label={`${t("delete")} ${locale === "ar" ? category.name_ar || category.name_fr : category.name_fr}`}
                          disabled={Boolean(processingId) || isPending}
                          onClick={() => handleDelete(category)}
                          className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                        >
                          {isProcessing ? (
                            <Loader2
                              size={16}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>

                      </div>
                    </td>

                  </tr>
                );
              })}

            </tbody>
          </table>
        </div>

        {/* EMPTY STATE */}
        {filteredCategories.length === 0 && (
          <div className="flex flex-col items-center justify-center px-5 py-20 text-center">

            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
              {search ? (
                <Search size={28} className="text-gray-500" />
              ) : (
                <FolderOpen size={28} className="text-gray-500" />
              )}
            </div>

            <h3 className="text-lg font-semibold text-white">
              {search
                ? t("matchingEmpty")
                : t("empty")}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-gray-500">
              {search
                ? t("searchHint")
                : t("createHint")}
            </p>

            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-5 rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/5 hover:text-white"
              >
                {t("clearSearch")}
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-orange-400"
              >
                <Plus size={18} />
                {t("createFirst")}
              </button>
            )}

          </div>
        )}

        {/* FOOTER */}
        {filteredCategories.length > 0 && (
          <div className="flex flex-col justify-between gap-2 border-t border-white/10 px-6 py-4 text-xs text-gray-500 sm:flex-row sm:items-center">
            <p>
              {t("showing", {
                shown: filteredCategories.length,
                total: safeCategories.length,
              })}
            </p>

            <p>
              {t("admin")}
            </p>
          </div>
        )}

      </section>

      {/* CATEGORY FORM MODAL */}
      {showForm && (
        <CategoryForm
          category={editing}
          onClose={closeForm}
        />
      )}

    </div>
  );
}