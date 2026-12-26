"use server";

import { createClient } from "@/lib/supabase/server";
import { DEFAULT_STORE_SETTINGS } from "@/types/settings";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const settingsPath = "/admin/dashboard/settings";

async function requireAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    redirect("/admin/login?error=unauthorized");
  }

  return { supabase, user };
}

export async function getStoreSettings() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("store_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.error("Store settings lookup failed:", error.code);
    throw new Error("Impossible de charger les paramètres de la boutique.");
  }

  return {
    ...DEFAULT_STORE_SETTINGS,
    ...(data ?? {}),
  };
}

export async function getAccountSettings() {
  const { supabase, user } = await requireAdmin();

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  if (error) {
    console.error("Account settings lookup failed:", error.code);
    throw new Error("Impossible de charger les paramètres du compte.");
  }

  return {
    full_name: profile?.full_name ?? "",
    email: user.email ?? "",
  };
}

const storeSchema = z.object({
  store_name_ar: z.string().trim().min(2).max(120),
  store_name_fr: z.string().trim().min(2).max(120),
  store_description_ar: z.string().max(1000),
  store_description_fr: z.string().max(1000),
  support_email: z.union([z.literal(""), z.string().email()]),
  support_phone: z.string().max(30),
  address: z.string().max(300),
});

export async function saveStoreSettings(formData: FormData) {
  const { supabase } = await requireAdmin();

  const parsed = storeSchema.safeParse({
    store_name_ar: formData.get("store_name_ar"),
    store_name_fr: formData.get("store_name_fr"),
    store_description_ar: formData.get("store_description_ar"),
    store_description_fr: formData.get("store_description_fr"),
    support_email: formData.get("support_email"),
    support_phone: formData.get("support_phone"),
    address: formData.get("address"),
  });

  if (!parsed.success) {
    redirect(`${settingsPath}?section=store&error=validation`);
  }

  const { error } = await supabase
    .from("store_settings")
    .upsert(
      {
        id: 1,
        ...parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    console.error("Store settings update failed:", error.code);
    throw new Error("Impossible d’enregistrer les paramètres de la boutique.");
  }

  revalidatePath(settingsPath);
  redirect(`${settingsPath}?section=store&saved=1`);
}

const localizationSchema = z.object({
  default_locale: z.enum(["ar", "fr"]),
});

export async function saveLocalizationSettings(formData: FormData) {
  const { supabase } = await requireAdmin();

  const parsed = localizationSchema.safeParse({
    default_locale: formData.get("default_locale"),
  });

  if (!parsed.success) {
    redirect(`${settingsPath}?section=localization&error=validation`);
  }

  const { error } = await supabase
    .from("store_settings")
    .upsert(
      {
        id: 1,
        ...parsed.data,
        currency: "TND",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    console.error("Localization settings update failed:", error.code);
    throw new Error("Impossible d’enregistrer la langue par défaut.");
  }

  revalidatePath(settingsPath);
  redirect(`${settingsPath}?section=localization&saved=1`);
}

const deliverySchema = z.object({
  delivery_fee: z.coerce.number().min(0).max(10000),
  free_delivery_threshold: z.union([
    z.literal(""),
    z.coerce.number().min(0).max(1000000),
  ]),
});

export async function saveDeliverySettings(formData: FormData) {
  const { supabase } = await requireAdmin();

  const parsed = deliverySchema.safeParse({
    delivery_fee: formData.get("delivery_fee"),
    free_delivery_threshold: formData.get("free_delivery_threshold"),
  });

  if (!parsed.success) {
    redirect(`${settingsPath}?section=delivery&error=validation`);
  }

  const { error } = await supabase
    .from("store_settings")
    .upsert(
      {
        id: 1,
        delivery_fee: parsed.data.delivery_fee,
        free_delivery_threshold:
          parsed.data.free_delivery_threshold === ""
            ? null
            : parsed.data.free_delivery_threshold,
        delivery_enabled: formData.get("delivery_enabled") === "on",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    console.error("Delivery settings update failed:", error.code);
    throw new Error("Impossible d’enregistrer les paramètres de livraison.");
  }

  revalidatePath(settingsPath);
  redirect(`${settingsPath}?section=delivery&saved=1`);
}

export async function savePaymentSettings(formData: FormData) {
  const { supabase } = await requireAdmin();

  const codEnabled = formData.get("cod_enabled") === "on";

  if (!codEnabled) {
    redirect(`${settingsPath}?section=payment&error=cod_required`);
  }

  const { error } = await supabase
    .from("store_settings")
    .upsert(
      {
        id: 1,
        cod_enabled: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    console.error("Payment settings update failed:", error.code);
    throw new Error("Impossible d’enregistrer les paramètres de paiement.");
  }

  revalidatePath(settingsPath);
  redirect(`${settingsPath}?section=payment&saved=1`);
}

const orderSchema = z.object({
  min_order_amount: z.coerce.number().min(0).max(1000000),
});

export async function saveOrderSettings(formData: FormData) {
  const { supabase } = await requireAdmin();

  const parsed = orderSchema.safeParse({
    min_order_amount: formData.get("min_order_amount"),
  });

  if (!parsed.success) {
    redirect(`${settingsPath}?section=orders&error=validation`);
  }

  const { error } = await supabase
    .from("store_settings")
    .upsert(
      {
        id: 1,
        min_order_amount: parsed.data.min_order_amount,
        auto_confirm_orders: formData.get("auto_confirm_orders") === "on",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

  if (error) {
    console.error("Order settings update failed:", error.code);
    throw new Error("Impossible d’enregistrer les paramètres de commande.");
  }

  revalidatePath(settingsPath);
  redirect(`${settingsPath}?section=orders&saved=1`);
}

const accountSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  new_password: z.union([
    z.literal(""),
    z.string().min(8).max(72),
  ]),
});

export async function saveAccountSettings(formData: FormData) {
  const { supabase, user } = await requireAdmin();

  const parsed = accountSchema.safeParse({
    full_name: formData.get("full_name"),
    new_password: formData.get("new_password") ?? "",
  });

  if (!parsed.success) {
    redirect(`${settingsPath}?section=account&error=validation`);
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.full_name })
    .eq("id", user.id);

  if (profileError) {
    console.error("Admin profile update failed:", profileError.code);
    throw new Error("Impossible de mettre à jour le profil.");
  }

  if (parsed.data.new_password) {
    const { error: passwordError } = await supabase.auth.updateUser({
      password: parsed.data.new_password,
    });

    if (passwordError) {
      console.error("Admin password update failed:", passwordError.code);
      throw new Error("Impossible de mettre à jour le mot de passe.");
    }
  }

  revalidatePath(settingsPath);
  redirect(`${settingsPath}?section=account&saved=1`);
}