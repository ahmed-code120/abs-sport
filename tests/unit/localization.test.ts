import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";

import arabicMessages from "../../messages/ar.json";
import frenchMessages from "../../messages/fr.json";
import { POST } from "@/app/api/locale/route";

function messagePaths(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return [prefix];
  }

  return Object.entries(value).flatMap(([key, child]) =>
    messagePaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

function placeholders(value: unknown, prefix = ""): Map<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    if (typeof value !== "string") return new Map();
    return new Map([
      [
        prefix,
        [...value.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]).sort(),
      ],
    ]);
  }

  return new Map(
    Object.entries(value).flatMap(([key, child]) =>
      [...placeholders(child, prefix ? `${prefix}.${key}` : key)],
    ),
  );
}

describe("locale preference route", () => {
  it("persists only supported locales in a secure, HttpOnly preference cookie", async () => {
    const request = new NextRequest("http://localhost/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: "ar" }),
    });

    const response = await POST(request);
    const cookie = response.cookies.get("NEXT_LOCALE");

    expect(response.status).toBe(200);
    expect(cookie?.value).toBe("ar");
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("lax");
  });

  it("rejects unsupported locale values", async () => {
    const request = new NextRequest("http://localhost/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: "en" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "invalid_locale" });
  });
});

describe("French and Arabic catalogs", () => {
  it("contain the same message paths and interpolation placeholders", () => {
    expect(messagePaths(arabicMessages).sort()).toEqual(
      messagePaths(frenchMessages).sort(),
    );
    expect(placeholders(arabicMessages)).toEqual(placeholders(frenchMessages));
  });
});
