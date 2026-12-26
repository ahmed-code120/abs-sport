import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  getTunisianGovernorateLabel,
  isTunisianGovernorateId,
  TUNISIAN_GOVERNORATES,
} from "@/lib/tunisian-governorates";

const governorateSchema = z.string().refine(isTunisianGovernorateId);

describe("Tunisian governorates", () => {
  it("defines 24 unique canonical IDs with French and Arabic names", () => {
    expect(TUNISIAN_GOVERNORATES).toHaveLength(24);
    expect(new Set(TUNISIAN_GOVERNORATES.map(({ id }) => id)).size).toBe(24);

    for (const governorate of TUNISIAN_GOVERNORATES) {
      expect(governorateSchema.safeParse(governorate.id).success).toBe(true);
      expect(governorate.fr.length).toBeGreaterThan(0);
      expect(governorate.ar.length).toBeGreaterThan(0);
    }
  });

  it("requires a selected allowlisted ID and rejects translated/arbitrary values", () => {
    const checkoutSchema = z.object({
      customer_governorate: governorateSchema,
    });

    expect(checkoutSchema.safeParse({}).success).toBe(false);
    expect(
      checkoutSchema.safeParse({ customer_governorate: "Tunis" }).success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({ customer_governorate: "not-a-governorate" })
        .success,
    ).toBe(false);
  });

  it("returns all requested names in French and Arabic", () => {
    expect(TUNISIAN_GOVERNORATES.map(({ id }) => id)).toEqual([
      "tunis",
      "ariana",
      "ben_arous",
      "manouba",
      "nabeul",
      "zaghouan",
      "bizerte",
      "beja",
      "jendouba",
      "kef",
      "siliana",
      "sousse",
      "monastir",
      "mahdia",
      "sfax",
      "kairouan",
      "kasserine",
      "sidi_bouzid",
      "gabes",
      "medenine",
      "tataouine",
      "gafsa",
      "tozeur",
      "kebili",
    ]);
    expect(TUNISIAN_GOVERNORATES.map(({ fr }) => fr)).toEqual([
      "Tunis",
      "Ariana",
      "Ben Arous",
      "Manouba",
      "Nabeul",
      "Zaghouan",
      "Bizerte",
      "Béja",
      "Jendouba",
      "Le Kef",
      "Siliana",
      "Sousse",
      "Monastir",
      "Mahdia",
      "Sfax",
      "Kairouan",
      "Kasserine",
      "Sidi Bouzid",
      "Gabès",
      "Médenine",
      "Tataouine",
      "Gafsa",
      "Tozeur",
      "Kébili",
    ]);
    expect(TUNISIAN_GOVERNORATES.map(({ ar }) => ar)).toEqual([
      "تونس",
      "أريانة",
      "بن عروس",
      "منوبة",
      "نابل",
      "زغوان",
      "بنزرت",
      "باجة",
      "جندوبة",
      "الكاف",
      "سليانة",
      "سوسة",
      "المنستير",
      "المهدية",
      "صفاقس",
      "القيروان",
      "القصرين",
      "سيدي بوزيد",
      "قابس",
      "مدنين",
      "تطاوين",
      "قفصة",
      "توزر",
      "قبلي",
    ]);
  });

  it("localizes canonical IDs and leaves unknown values unmapped", () => {
    expect(getTunisianGovernorateLabel("tunis", "fr")).toBe("Tunis");
    expect(getTunisianGovernorateLabel("tunis", "ar")).toBe("تونس");
    expect(getTunisianGovernorateLabel("unknown", "fr")).toBeNull();
  });

  it("keeps the migration constraint and RPC allowlist in sync", () => {
    const migration = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/20261226162143_readiness_hardening.sql",
      ),
      "utf8",
    );
    const allowlists = [
      ...migration.matchAll(
        /governorate\s+(?:not\s+)?in\s*\(([\s\S]*?)\)/gi,
      ),
    ];
    const expectedIds = TUNISIAN_GOVERNORATES.map(({ id }) => id);

    expect(allowlists).toHaveLength(2);
    for (const match of allowlists) {
      expect([...match[1].matchAll(/'([a-z_]+)'/g)].map((item) => item[1])).toEqual(
        expectedIds,
      );
    }
  });
});
