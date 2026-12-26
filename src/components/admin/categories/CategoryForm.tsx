"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  createCategory,
  updateCategory,
} from "@/app/admin/dashboard/categories/actions";

import {
  X,
  Upload,
  Image as ImageIcon,
  Loader2,
  Save,
} from "lucide-react";

export type Category = {
  id: string;
  name_ar: string;
  name_fr: string;
  slug: string;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
};

type Props = {
  category?: Category | null;
  onClose: () => void;
};

function generateSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function CategoryForm({
  category,
  onClose,
}: Props) {
  const t = useTranslations("admin.categories");
  const errors = useTranslations("admin.categoryErrors");
  const common = useTranslations("common");
  const [nameFr, setNameFr] = useState(category?.name_fr ?? "");
  const [nameAr, setNameAr] = useState(category?.name_ar ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState(
    category?.image_url ?? ""
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const values = new FormData();
      values.set("name_fr", nameFr);
      values.set("name_ar", nameAr);
      values.set("slug", slug);
      if (image) values.set("image", image);

      if (category) {
        await updateCategory(category.id, values);
      } else {
        await createCategory(values);
      }

      onClose();
    } catch (err) {
      const code = err instanceof Error ? err.message : "unknown";
      const messages: Record<string, string> = {
        validation: errors("validation"),
        slug_invalid: errors("slugInvalid"),
        image_invalid: errors("imageInvalid"),
        upload_failed: errors("uploadFailed"),
        create_failed: errors("saveFailed"),
        update_failed: errors("saveFailed"),
        id_invalid: errors("validation"),
        not_found: errors("notFound"),
        unknown: t("error"),
      };
      setError(messages[code] ?? t("error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="category-dialog-title"
      aria-describedby="category-dialog-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 z-50 m-0 flex h-full w-full max-h-none max-w-none items-center justify-center border-0 bg-transparent p-4 backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#141414] shadow-2xl">

        <div className="flex items-center justify-between border-b border-white/10 p-6">
          <div>
            <h2 id="category-dialog-title" className="text-xl font-bold text-white">
              {category ? t("edit") : t("add")}
            </h2>
            <p id="category-dialog-description" className="mt-1 text-sm text-gray-400">
              {t("formHint")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={common("close")}
            className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <X size={21} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-gray-300">
                {t("nameFr")}
              </label>

              <input
                required
                value={nameFr}
                onChange={(e) => {
                  setNameFr(e.target.value);
                  if (!category) {
                    setSlug(generateSlug(e.target.value));
                  }
                }}
                placeholder={t("example")}
                className="w-full rounded-xl border border-white/10 bg-[#0b0b0b] px-4 py-3 text-white outline-none transition focus:border-orange-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                {t("nameAr")}
              </label>

              <input
                required
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: أحذية"
                className="w-full rounded-xl border border-white/10 bg-[#0b0b0b] px-4 py-3 text-white outline-none transition focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              {t("slug")}
            </label>

            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="chaussures"
              className="w-full rounded-xl border border-white/10 bg-[#0b0b0b] px-4 py-3 text-white outline-none focus:border-orange-500"
            />

            <p className="mt-2 text-xs text-gray-500">
              {t("urlHint")}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              {t("image")}
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-[#0b0b0b] p-6 transition hover:border-orange-500">

              {preview ? (
                <Image
                  src={preview}
                  alt={t("imagePreview")}
                  width={560}
                  height={144}
                  unoptimized
                  className="mb-3 h-36 w-full rounded-lg object-cover"
                />
              ) : (
                <ImageIcon size={35} className="mb-3 text-gray-500" />
              )}

              <Upload className="mb-2 text-orange-500" size={20} />

              <span className="text-sm text-gray-300">
                {t("chooseImage")}
              </span>

              <span className="mt-1 text-xs text-gray-500">
                {t("imageLimit")}
              </span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={t("image")}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];

                  if (file) {
                    setImage(file);
                    setPreview(URL.createObjectURL(file));
                  }
                }}
              />
            </label>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 hover:bg-white/5"
            >
              {common("cancel")}
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}

              {loading ? common("loading") : t("saveCategory")}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}