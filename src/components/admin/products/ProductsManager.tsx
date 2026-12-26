"use client";

import Image from "next/image";
import { useState } from "react";
import { Edit2, Package, Plus, Search, Trash2, UploadCloud, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from "@/app/admin/dashboard/products/actions";

type Product = {
  id: string;
  category_id: string | null;
  name_ar: string;
  name_fr: string;
  description_ar: string | null;
  description_fr: string | null;
  sku: string;
  price: number | string;
  stock: number;
  low_stock_threshold: number;
  image_url: string | null;
  is_active: boolean;
};

type Category = { id: string; name_ar: string; name_fr: string };

const input =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-orange-500";

export default function ProductsManager({
  products,
  categories,
  error,
  success,
  notice,
  query,
}: {
  products: Product[];
  categories: Category[];
  error: string | null;
  success: string | null;
  notice: string | null;
  query: string;
}) {
  const locale = useLocale();
  const t = useTranslations("admin.products");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [imageName, setImageName] = useState("");
  const errorMessages: Record<string, string> = {
    invalid: t("invalid"),
    duplicate_sku: t("duplicateSku"),
    save_failed: t("saveFailed"),
    delete_failed: t("deleteFailed"),
    delete_related: t("deleteRelated"),
    image_invalid: t("imageInvalid"),
    upload_failed: t("uploadFailed"),
  };
  const productName = (product: Product) =>
    locale === "ar" ? product.name_ar || product.name_fr : product.name_fr;

  function closeForm() {
    setOpen(false);
    setEditing(null);
    setImageName("");
  }

  function deleteForm(product: Product) {
    return (
      <form
        action={deleteProduct}
        onSubmit={(event) => {
          if (!window.confirm(t("confirmDelete", { product: productName(product) }))) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="id" value={product.id} />
        <button
          type="submit"
          className="rounded-lg border border-[var(--border)] p-2 text-red-500 transition hover:bg-red-500/10"
          aria-label={`${t("delete")} ${productName(product)}`}
          title={t("delete")}
        >
          <Trash2 size={16} />
        </button>
      </form>
    );
  }

  function editButton(product: Product) {
    return (
      <button
        type="button"
        onClick={() => {
          setEditing(product);
          setOpen(true);
        }}
        className="rounded-lg border border-[var(--border)] p-2 transition hover:text-orange-500"
        aria-label={`${t("modify")} ${productName(product)}`}
        title={t("modify")}
      >
        <Edit2 size={16} />
      </button>
    );
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="admin-muted text-xs font-bold uppercase tracking-[.2em]">
            {t("catalog")}
          </p>
          <h1 className="mt-2 text-3xl font-black">{t("title")}</h1>
          <p className="admin-muted mt-2 text-sm">
            {t("description")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-white transition hover:bg-orange-600"
        >
          <Plus size={18} />
          {t("add")}
        </button>
      </header>

      {success && (
        <p
          role="status"
          className="rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-600"
        >
          {success === "created"
            ? t("created")
            : success === "updated"
              ? t("updated")
              : t("deleted")}
        </p>
      )}
      {notice && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-500"
        >
          {errorMessages[notice] || t("unknownError")}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"
        >
          {t("loadError")}
        </p>
      )}

      <form className="flex w-full max-w-xl gap-2" method="GET">
        <div className="relative min-w-0 flex-1">
          <Search
            className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            size={17}
          />
          <input
            name="q"
            defaultValue={query}
            aria-label={t("searchPlaceholder")}
            placeholder={t("searchPlaceholder")}
            className={`${input} ps-10`}
          />
        </div>
        <button className="shrink-0 rounded-xl border border-[var(--border)] px-4 text-sm font-bold sm:px-5">
          {common("search")}
        </button>
      </form>

      <section className="admin-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border)] p-5">
          <div>
            <h2 className="font-black">{t("catalogTitle")}</h2>
            <p className="admin-muted mt-1 text-xs">
              {t("count", { count: products.length })}
            </p>
          </div>
          <Package className="text-orange-500" />
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] text-start text-sm">
            <thead className="admin-table-header text-xs uppercase">
              <tr>
                {                ["product", "reference", "price", "stock", "status", "actions"].map(
                  (heading) => (
                    <th key={heading} className="p-4">
                      {heading === "status" || heading === "actions"
                        ? common(heading)
                        : t(heading)}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr
                  key={product.id}
                  className="admin-table-row border-t border-[var(--border)]"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt=""
                          width={48}
                          height={48}
                          unoptimized
                          className="h-12 w-12 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-lg bg-[var(--surface-hover)]" />
                      )}
                      <div>
                        <p className="font-bold">                        {locale === "ar" ? product.name_ar || product.name_fr : product.name_fr}</p>
                        <p className="admin-muted text-xs" dir="rtl">
                          {product.name_ar}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-xs">{product.sku}</td>
                  <td className="p-4 font-bold">
                    {Number(product.price).toFixed(3)} TND
                  </td>
                  <td className="p-4">
                    <span
                      className={
                        product.stock <= product.low_stock_threshold
                          ? "text-amber-500"
                          : "text-[var(--text-secondary)]"
                      }
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        product.is_active
                          ? "bg-green-500/10 text-green-600"
                          : "bg-zinc-500/10 text-zinc-500"
                      }`}
                    >
                      {product.is_active ? t("online") : t("hidden")}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      {editButton(product)}
                      {deleteForm(product)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 p-3 md:hidden">
          {products.map((product) => (
            <article
              key={product.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                {product.image_url ? (
                  <Image
                    src={product.image_url}
                    alt=""
                    width={56}
                    height={56}
                    unoptimized
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="h-14 w-14 shrink-0 rounded-lg bg-[var(--surface-hover)]" />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-bold">
                    {locale === "ar" ? product.name_ar || product.name_fr : product.name_fr}
                  </h3>
                  <p className="admin-muted truncate text-xs">{product.sku}</p>
                  <p className="mt-1 text-sm font-bold">
                    {Number(product.price).toFixed(3)} TND
                    <span className="admin-muted ms-2 font-normal">
                      · {t("stockUnits", { count: product.stock })}
                    </span>
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
                    product.is_active
                      ? "bg-green-500/10 text-green-600"
                      : "bg-zinc-500/10 text-zinc-500"
                  }`}
                >
                  {product.is_active ? t("online") : t("hidden")}
                </span>
              </div>
              <div className="mt-3 flex justify-end gap-2 border-t border-[var(--border)] pt-3">
                {editButton(product)}
                {deleteForm(product)}
              </div>
            </article>
          ))}
        </div>

        {!products.length && (
          <p className="admin-muted p-10 text-center sm:p-12">
            {t("empty")}
          </p>
        )}
      </section>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div className="max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black">
                  {editing ? t("edit") : t("add")}
                </h2>
                <p className="admin-muted mt-1 text-xs">
                  {t("formHint")}
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                aria-label={common("close")}
                className="rounded-lg p-2 hover:bg-[var(--surface-hover)]"
              >
                <X />
              </button>
            </div>

            <form
              action={editing ? updateProduct : createProduct}
              className="grid gap-4 md:grid-cols-2"
            >
              <input type="hidden" name="id" value={editing?.id || ""} />
              <label className="text-sm font-semibold">
                {t("nameFr")}
                <input
                  name="name_fr"
                  required
                  minLength={2}
                  defaultValue={editing?.name_fr || ""}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="text-sm font-semibold">
                {t("nameAr")}
                <input
                  name="name_ar"
                  required
                  minLength={2}
                  defaultValue={editing?.name_ar || ""}
                  dir="rtl"
                  className={`${input} mt-2`}
                />
              </label>
              <label className="text-sm font-semibold">
                {t("reference")}
                <input
                  name="sku"
                  required
                  defaultValue={editing?.sku || ""}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="text-sm font-semibold">
                {t("category")}
                <select
                  name="category_id"
                  defaultValue={editing?.category_id || ""}
                  className={`${input} mt-2`}
                >
                  <option value="">{t("noCategory")}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {locale === "ar" ? category.name_ar || category.name_fr : category.name_fr}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold">
                {t("price")} (TND)
                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.001"
                  required
                  defaultValue={editing?.price ?? ""}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="text-sm font-semibold">
                {t("stockQuantity")}
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  defaultValue={editing?.stock ?? 0}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="text-sm font-semibold">
                {t("lowStock")}
                <input
                  name="low_stock_threshold"
                  type="number"
                  min="0"
                  step="1"
                  required
                  defaultValue={editing?.low_stock_threshold ?? 5}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="text-sm font-semibold">
                {t("image")}{" "}
                <span className="admin-muted font-normal">
                  ({t("imageFormats")})
                </span>
                <span className="mt-2 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[var(--border)] p-3">
                  <UploadCloud className="shrink-0 text-orange-500" />
                  <span className="min-w-0 truncate text-xs text-[var(--text-muted)]">
                    {imageName || t("chooseImage")}
                  </span>
                  <input
                    type="file"
                    name="image"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(event) =>
                      setImageName(event.target.files?.[0]?.name || "")
                    }
                    className="sr-only"
                  />
                </span>
              </label>
              <label className="text-sm font-semibold md:col-span-2">
                {t("descriptionFr")}
                <textarea
                  name="description_fr"
                  rows={3}
                  defaultValue={editing?.description_fr || ""}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="text-sm font-semibold md:col-span-2">
                {t("descriptionAr")}
                <textarea
                  name="description_ar"
                  rows={3}
                  dir="rtl"
                  defaultValue={editing?.description_ar || ""}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="flex items-center gap-3 text-sm md:col-span-2">
                <input
                  type="checkbox"
                  name="is_active"
                  defaultChecked={editing ? editing.is_active : true}
                  className="accent-orange-500"
                />
                {t("showInStore")}
              </label>
              <div className="flex justify-end gap-3 pt-2 md:col-span-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-[var(--border)] px-5 py-3 text-sm font-bold"
                >
                  {common("cancel")}
                </button>
                <button className="rounded-xl bg-orange-500 px-6 py-3 text-sm font-black text-white">
                  {editing ? common("save") : t("create")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
