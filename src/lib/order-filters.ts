import { z } from "zod";
import { ORDER_STATUSES } from "@/types/orders";

const filterStatusSchema = z.union([
  z.literal("all"),
  z.enum(ORDER_STATUSES),
]);

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  });

function validateDateRange(
  value: { date_from?: string; date_to?: string },
  context: z.RefinementCtx,
) {
  if (value.date_from && value.date_to && value.date_from > value.date_to) {
    context.addIssue({
      code: "custom",
      path: ["date_to"],
      message: "La date de fin doit être postérieure à la date de début.",
    });
  }
}

export const orderFiltersSchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    status: filterStatusSchema.optional(),
    date_from: isoDateSchema.optional(),
    date_to: isoDateSchema.optional(),
  })
  .superRefine(validateDateRange);

export const orderPageQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    q: z.string().trim().max(100).default(""),
    status: filterStatusSchema.default("all"),
    date_from: isoDateSchema.optional(),
    date_to: isoDateSchema.optional(),
  })
  .superRefine(validateDateRange);

export const orderPaginationSchema = z.object({
  page: z.number().int().min(1).max(100000),
  pageSize: z.number().int().min(1).max(100),
});
