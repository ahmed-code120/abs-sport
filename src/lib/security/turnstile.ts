import { z } from "zod";

const turnstileResponseSchema = z.object({
  success: z.boolean(),
  action: z.string().optional(),
  hostname: z.string().optional(),
});

export class TurnstileUnavailableError extends Error {
  constructor() {
    super("Bot verification is unavailable.");
    this.name = "TurnstileUnavailableError";
  }
}

export async function verifyCheckoutTurnstileToken(token: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const expectedHostname = process.env.TURNSTILE_EXPECTED_HOSTNAME?.trim();

  if (!secret || !expectedHostname) {
    if (process.env.NODE_ENV !== "production") return true;
    throw new TurnstileUnavailableError();
  }

  if (!token || token.length > 2048) return false;

  let response: Response;
  try {
    response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ secret, response: token }),
        cache: "no-store",
      },
    );
  } catch {
    throw new TurnstileUnavailableError();
  }

  if (!response.ok) throw new TurnstileUnavailableError();

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new TurnstileUnavailableError();
  }

  const parsed = turnstileResponseSchema.safeParse(payload);
  return (
    parsed.success &&
    parsed.data.success &&
    parsed.data.action === "checkout" &&
    parsed.data.hostname === expectedHostname
  );
}
