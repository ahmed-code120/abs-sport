"use server";

import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/env";
import { validateImageFile } from "@/lib/image-upload";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";

const categorySchema = z.object({
  name_ar: z.string().trim().min(1).max(120),
  name_fr: z.string().trim().min(1).max(120),
  slug: z.string().trim().min(1).max(160),
});

const categoryImageTypes = ["image/jpeg", "image/png", "image/webp"] as const;
const maxCategoryImageBytes = 5 * 1024 * 1024;

async function getAdminClient() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Unauthorized: Please login.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    throw new Error("Forbidden: Admin access required.");
  }

  return supabase;
}

function validateCategory(formData: FormData) {
  const parsed = categorySchema.safeParse({
    name_ar: formData.get("name_ar"),
    name_fr: formData.get("name_fr"),
    slug: formData.get("slug"),
  });

  if (!parsed.success) {
    throw new Error("Veuillez vérifier les informations de la catégorie.");
  }

  const slug = parsed.data.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!slug) {
    throw new Error("L’identifiant URL de la catégorie est invalide.");
  }

  return {
    name_ar: parsed.data.name_ar,
    name_fr: parsed.data.name_fr,
    slug,
  };
}

async function uploadCategoryImage(
  supabase: Awaited<ReturnType<typeof getAdminClient>>,
  formData: FormData,
) {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return null;

  const image = await validateImageFile(
    file,
    categoryImageTypes,
    maxCategoryImageBytes,
  );
  if (!image) {
    throw new Error("L’image doit être un fichier JPG, PNG ou WEBP valide de moins de 5 Mo.");
  }

  const path = `${randomUUID()}.${image.extension}`;
  const { error } = await supabase.storage
    .from("categories")
    .upload(path, file, { contentType: image.mimeType, upsert: false });

  if (error) {
    console.error("Category image upload failed:", error.name);
    throw new Error("Impossible de téléverser l’image de la catégorie.");
  }

  return {
    path,
    url: supabase.storage.from("categories").getPublicUrl(path).data.publicUrl,
  };
}

function getManagedCategoryImagePath(imageUrl: string | null) {
  if (!imageUrl) return null;

  try {
    const { url } = getSupabasePublicConfig();
    const projectUrl = new URL(url);
    const publicUrl = new URL(imageUrl);
    const prefix = "/storage/v1/object/public/categories/";

    if (
      publicUrl.origin !== projectUrl.origin ||
      !publicUrl.pathname.startsWith(prefix)
    ) {
      return null;
    }

    const path = publicUrl.pathname.slice(prefix.length);
    return /^[0-9a-f-]{36}\.(?:jpg|png|webp)$/i.test(path) ? path : null;
  } catch {
    return null;
  }
}

async function removeCategoryImage(
  supabase: Awaited<ReturnType<typeof getAdminClient>>,
  imageUrl: string | null,
) {
  const path = getManagedCategoryImagePath(imageUrl);
  if (!path) return;

  const { error } = await supabase.storage.from("categories").remove([path]);
  if (error) {
    console.error("Category image cleanup failed:", error.name);
  }
}

async function removeIfUnreferenced(
  supabase: Awaited<ReturnType<typeof getAdminClient>>,
  imageUrl: string | null,
  excludedCategoryId?: string,
) {
  const path = getManagedCategoryImagePath(imageUrl);
  if (!path || !imageUrl) return;

  let query = supabase
    .from("categories")
    .select("id", { count: "exact", head: true })
    .eq("image_url", imageUrl);

  if (excludedCategoryId) query = query.neq("id", excludedCategoryId);

  const { count, error } = await query;
  if (error) {
    console.error("Category image reference check failed:", error.code);
    return;
  }

  if (count === 0) {
    await removeCategoryImage(supabase, imageUrl);
  }
}

export async function createCategory(formData: FormData) {
  const supabase = await getAdminClient();
  const values = validateCategory(formData);
  const uploadedImage = await uploadCategoryImage(supabase, formData);

  const { error } = await supabase
    .from("categories")
    .insert({
      id: randomUUID(),
      ...values,
      image_url: uploadedImage?.url ?? null,
      is_active: true,
      created_at: new Date().toISOString(),
    });

  if (error) {
    if (uploadedImage) await removeCategoryImage(supabase, uploadedImage.url);
    console.error("Category creation failed:", error.code);
    throw new Error("Impossible de créer la catégorie.");
  }

  revalidatePath("/admin/dashboard/categories");
  revalidatePath("/");

  return { success: true };
}

export async function updateCategory(
  id: string,
  formData: FormData,
) {
  const supabase = await getAdminClient();
  if (!z.string().uuid().safeParse(id).success) {
    throw new Error("Identifiant de catégorie invalide.");
  }

  const values = validateCategory(formData);
  const { data: current, error: readError } = await supabase
    .from("categories")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();

  if (readError || !current) {
    console.error("Category lookup failed:", readError?.code);
    throw new Error("Catégorie introuvable.");
  }

  const uploadedImage = await uploadCategoryImage(supabase, formData);

  const { error } = await supabase
    .from("categories")
    .update({
      ...values,
      image_url: uploadedImage?.url ?? current.image_url,
    })
    .eq("id", id);

  if (error) {
    if (uploadedImage) await removeCategoryImage(supabase, uploadedImage.url);
    console.error("Category update failed:", error.code);
    throw new Error("Impossible de modifier la catégorie.");
  }

  if (uploadedImage && current.image_url) {
    await removeIfUnreferenced(supabase, current.image_url, id);
  }

  revalidatePath("/admin/dashboard/categories");
  revalidatePath("/");

  return { success: true };
}

export async function deleteCategory(id: string) {
  const supabase = await getAdminClient();
  if (!z.string().uuid().safeParse(id).success) {
    throw new Error("Identifiant de catégorie invalide.");
  }

  const { data: deleted, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .select("image_url")
    .maybeSingle();

  if (error || !deleted) {
    console.error("Category deletion failed:", error?.code);
    throw new Error("Impossible de supprimer la catégorie.");
  }

  await removeIfUnreferenced(supabase, deleted.image_url);

  revalidatePath("/admin/dashboard/categories");
  revalidatePath("/");

  return { success: true };
}

export async function toggleCategoryStatus(
  id: string,
  is_active: boolean
) {
  const supabase = await getAdminClient();
  if (!z.string().uuid().safeParse(id).success || typeof is_active !== "boolean") {
    throw new Error("Données de catégorie invalides.");
  }

  const { error } = await supabase
    .from("categories")
    .update({ is_active })
    .eq("id", id);

  if (error) {
    console.error("Category status update failed:", error.code);
    throw new Error("Impossible de modifier le statut de la catégorie.");
  }

  revalidatePath("/admin/dashboard/categories");
  revalidatePath("/");

  return { success: true };
}