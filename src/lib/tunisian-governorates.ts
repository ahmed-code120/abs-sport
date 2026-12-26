export const TUNISIAN_GOVERNORATES = [
  { id: "tunis", fr: "Tunis", ar: "تونس" },
  { id: "ariana", fr: "Ariana", ar: "أريانة" },
  { id: "ben_arous", fr: "Ben Arous", ar: "بن عروس" },
  { id: "manouba", fr: "Manouba", ar: "منوبة" },
  { id: "nabeul", fr: "Nabeul", ar: "نابل" },
  { id: "zaghouan", fr: "Zaghouan", ar: "زغوان" },
  { id: "bizerte", fr: "Bizerte", ar: "بنزرت" },
  { id: "beja", fr: "Béja", ar: "باجة" },
  { id: "jendouba", fr: "Jendouba", ar: "جندوبة" },
  { id: "kef", fr: "Le Kef", ar: "الكاف" },
  { id: "siliana", fr: "Siliana", ar: "سليانة" },
  { id: "sousse", fr: "Sousse", ar: "سوسة" },
  { id: "monastir", fr: "Monastir", ar: "المنستير" },
  { id: "mahdia", fr: "Mahdia", ar: "المهدية" },
  { id: "sfax", fr: "Sfax", ar: "صفاقس" },
  { id: "kairouan", fr: "Kairouan", ar: "القيروان" },
  { id: "kasserine", fr: "Kasserine", ar: "القصرين" },
  { id: "sidi_bouzid", fr: "Sidi Bouzid", ar: "سيدي بوزيد" },
  { id: "gabes", fr: "Gabès", ar: "قابس" },
  { id: "medenine", fr: "Médenine", ar: "مدنين" },
  { id: "tataouine", fr: "Tataouine", ar: "تطاوين" },
  { id: "gafsa", fr: "Gafsa", ar: "قفصة" },
  { id: "tozeur", fr: "Tozeur", ar: "توزر" },
  { id: "kebili", fr: "Kébili", ar: "قبلي" },
] as const;

export type TunisianGovernorateId =
  (typeof TUNISIAN_GOVERNORATES)[number]["id"];

const governorateIds = new Set<string>(
  TUNISIAN_GOVERNORATES.map(({ id }) => id),
);

export function isTunisianGovernorateId(
  value: unknown,
): value is TunisianGovernorateId {
  return typeof value === "string" && governorateIds.has(value);
}

export function getTunisianGovernorateLabel(
  id: unknown,
  locale: string,
): string | null {
  const governorate = TUNISIAN_GOVERNORATES.find(
    (item) => item.id === id,
  );
  if (!governorate) return null;
  return locale === "ar" ? governorate.ar : governorate.fr;
}
