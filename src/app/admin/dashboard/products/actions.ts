"use server";

import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/env";
import { validateImageFile } from "@/lib/image-upload";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";

const productSchema = z.object({
  name_ar: z.string().trim().min(2).max(160),
  name_fr: z.string().trim().min(2).max(160),
  sku: z.string().trim().min(2).max(80),
  price: z.coerce.number().finite().min(0).max(1000000),
  stock: z.coerce.number().int().min(0).max(1000000),
  low_stock_threshold: z.coerce.number().int().min(0).max(1000000),
  category_id: z.string().optional(),
  description_ar: z.string().max(3000).optional(),
  description_fr: z.string().max(3000).optional(),
});

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    redirect("/admin/login?error=unauthorized");
  }

  return { supabase, user };
}

function getManagedProductImagePath(imageUrl: string | null) {
  if (!imageUrl) return null;

  try {
    const { url } = getSupabasePublicConfig();
    const projectUrl = new URL(url);
    const publicUrl = new URL(imageUrl);
    const prefix = "/storage/v1/object/public/product-images/";

    if (
      publicUrl.origin !== projectUrl.origin ||
      !publicUrl.pathname.startsWith(prefix)
    ) {
      return null;
    }

    const path = publicUrl.pathname.slice(prefix.length);
    return /^products\/[0-9a-f-]{36}\.(?:jpg|png|webp|avif)$/i.test(path)
      ? path
      : null;
  } catch {
    return null;
  }
}

async function removeProductImage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  imageUrl: string | null,
) {
  const path = getManagedProductImagePath(imageUrl);
  if (!path) return;

  const { error } = await supabase.storage
    .from("product-images")
    .remove([path]);
  if (error) {
    console.error("Product image cleanup failed:", error.name);
  }
}

async function removeProductImageIfUnreferenced(
  supabase: Awaited<ReturnType<typeof createClient>>,
  imageUrl: string | null,
  excludedProductId?: string,
) {
  if (!getManagedProductImagePath(imageUrl) || !imageUrl) return;

  let query = supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("image_url", imageUrl);

  if (excludedProductId) query = query.neq("id", excludedProductId);

  const { count, error } = await query;
  if (error) {
    console.error("Product image reference check failed:", error.code);
    return;
  }

  if (count === 0) {
    await removeProductImage(supabase, imageUrl);
  }
}

async function valuesFrom(
  formData: FormData,
  supabase: Awaited<ReturnType<typeof createClient>>,
  existingImage: string | null,
) {
  const parsed = productSchema.safeParse({
    name_ar: formData.get("name_ar"),
    name_fr: formData.get("name_fr"),
    sku: formData.get("sku"),
    price: formData.get("price"),
    stock: formData.get("stock"),
    low_stock_threshold: formData.get("low_stock_threshold"),
    category_id: formData.get("category_id") || "",
    description_ar: formData.get("description_ar") || "",
    description_fr: formData.get("description_fr") || "",
  });

  if (!parsed.success) throw new Error("invalid");

  let imageUrl = existingImage;
  let uploadedImageUrl: string | null = null;
  const file = formData.get("image");

  if (file instanceof File && file.size > 0) {
    const image = await validateImageFile(
      file,
      ["image/jpeg", "image/png", "image/webp", "image/avif"],
      5 * 1024 * 1024,
    );
    if (!image) throw new Error("image_invalid");

    const path = `products/${randomUUID()}.${image.extension}`;
    const { error } = await supabase.storage
      .from("product-images")
      .upload(path, file, { contentType: image.mimeType, upsert: false });

    if (error) {
      console.error("Product image upload failed:", error.name);
      throw new Error("upload_failed");
    }

    imageUrl = supabase.storage.from("product-images").getPublicUrl(path)
      .data.publicUrl;
    uploadedImageUrl = imageUrl;
  }

  return {
    product: {
      ...parsed.data,
      category_id: parsed.data.category_id || null,
      description_ar: parsed.data.description_ar || null,
      description_fr: parsed.data.description_fr || null,
      image_url: imageUrl,
      is_active: formData.get("is_active") === "on",
    },
    uploadedImageUrl,
  };
}

export async function createProduct(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  let values: Awaited<ReturnType<typeof valuesFrom>>;

  try {
    values = await valuesFrom(formData, supabase, null);
  } catch (error) {
    redirect(
      `/admin/dashboard/products?error=${error instanceof Error ? error.message : "invalid"}`,
    );
  }

  const { product, uploadedImageUrl } = values;
  const { data: created, error } = await supabase
    .from("products")
    .insert(product)
    .select("id")
    .single();

  if (error || !created) {
    if (uploadedImageUrl) await removeProductImage(supabase, uploadedImageUrl);
    redirect(
      `/admin/dashboard/products?error=${error?.code === "23505" ? "duplicate_sku" : "save_failed"}`,
    );
  }

  if (product.stock > 0) {
    const { error: movementError } = await supabase
      .from("stock_movements")
      .insert({
        product_id: created.id,
        quantity_change: product.stock,
        movement_type: "initial_stock",
        reason: "Stock initial du produit",
        created_by: user.id,
      });

    if (movementError) {
      const { error: rollbackError } = await supabase
        .from("products")
        .delete()
        .eq("id", created.id);

      if (rollbackError) {
        console.error("Product creation rollback failed:", rollbackError.code);
      } else if (uploadedImageUrl) {
        await removeProductImage(supabase, uploadedImageUrl);
      }

      redirect("/admin/dashboard/products?error=save_failed");
    }
  }

  revalidatePath("/admin/dashboard/products");
  revalidatePath("/admin/dashboard/inventory");
  revalidatePath("/products");
  revalidatePath("/");
  revalidatePath("/admin/dashboard");
  redirect("/admin/dashboard/products?success=created");
}

export async function updateProduct(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    redirect("/admin/dashboard/products?error=invalid");
  }

  const { data: old, error: readError } = await supabase
    .from("products")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();
  if (readError || !old) {
    redirect("/admin/dashboard/products?error=invalid");
  }

  let values: Awaited<ReturnType<typeof valuesFrom>>;
  try {
    values = await valuesFrom(formData, supabase, old.image_url);
  } catch (error) {
    redirect(
      `/admin/dashboard/products?error=${error instanceof Error ? error.message : "invalid"}`,
    );
  }

  const { product, uploadedImageUrl } = values;
  const { stock, ...productDetails } = product;
  const { data: updated, error } = await supabase
    .from("products")
    .update(productDetails)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    if (uploadedImageUrl) await removeProductImage(supabase, uploadedImageUrl);
    redirect(
      `/admin/dashboard/products?error=${error?.code === "23505" ? "duplicate_sku" : "save_failed"}`,
    );
  }

  const { error: stockError } = await supabase.rpc("adjust_product_stock", {
    p_product_id: id,
    p_mode: "set",
    p_quantity: stock,
  });
  if (stockError) {
    console.error("Product stock update failed:", stockError.code);
    redirect("/admin/dashboard/products?error=save_failed");
  }

  if (uploadedImageUrl && old.image_url) {
    await removeProductImageIfUnreferenced(supabase, old.image_url, id);
  }

  revalidatePath("/admin/dashboard/products");
  revalidatePath("/admin/dashboard/inventory");
  revalidatePath("/products");
  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  redirect("/admin/dashboard/products?success=updated");
}

export async function deleteProduct(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    redirect("/admin/dashboard/products?error=invalid");
  }

  const { data: deleted, error } = await supabase
    .from("products")
    .delete()
    .eq("id", id)
    .select("id, image_url")
    .maybeSingle();

  if (error || !deleted) {
    redirect(
      `/admin/dashboard/products?error=${error?.code === "23503" ? "delete_related" : "delete_failed"}`,
    );
  }

  await removeProductImageIfUnreferenced(supabase, deleted.image_url);

  revalidatePath("/admin/dashboard/products");
  revalidatePath("/admin/dashboard/inventory");
  revalidatePath("/products");
  revalidatePath("/");
  revalidatePath(`/products/${id}`);
  revalidatePath("/admin/dashboard");
  redirect("/admin/dashboard/products?success=deleted");
}
