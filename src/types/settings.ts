export type SettingsSectionKey =
  | "store"
  | "localization"
  | "delivery"
  | "payment"
  | "orders"
  | "account";

export interface StoreSettingsRecord {
  id: number;
  store_name_ar: string;
  store_name_fr: string;
  store_description_ar: string;
  store_description_fr: string;
  support_email: string;
  support_phone: string;
  address: string;
  default_locale: "ar" | "fr";
  currency: "TND";
  delivery_fee: number;
  free_delivery_threshold: number | null;
  delivery_enabled: boolean;
  cod_enabled: boolean;
  min_order_amount: number;
  auto_confirm_orders: boolean;
  updated_at: string;
}

export interface AccountSettingsData {
  full_name: string;
  email: string;
}

export const DEFAULT_STORE_SETTINGS: StoreSettingsRecord = {
  id: 1,
  store_name_ar: "ABS SPORT",
  store_name_fr: "ABS SPORT",
  store_description_ar: "",
  store_description_fr: "",
  support_email: "",
  support_phone: "",
  address: "",
  default_locale: "fr",
  currency: "TND",
  delivery_fee: 7,
  free_delivery_threshold: null,
  delivery_enabled: true,
  cod_enabled: true,
  min_order_amount: 0,
  auto_confirm_orders: false,
  updated_at: "",
};