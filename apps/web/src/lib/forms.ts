// Zod helpers for reading HTML form fields (always strings) into typed values.
import { z } from "zod";
import { fromLocalDateTime, isDateKey } from "./dates";
import { nairaToKobo } from "./money";

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

export const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `Enter ${label}.`).max(max);

export const optionalUuid = z
  .string()
  .transform((v) => (v === "" ? null : v))
  .pipe(z.uuid().nullable());

export const requiredUuid = (message: string) => z.uuid(message);

export const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || isDateKey(v), "Enter a valid date.")
  .transform((v) => (v === "" ? null : v));

export const requiredDate = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => isDateKey(v), `Enter ${label}.`);

export const optionalDateTime = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    try {
      return fromLocalDateTime(v);
    } catch {
      ctx.addIssue({ code: "custom", message: "Enter a valid date and time." });
      return z.NEVER;
    }
  });

export const optionalMoney = z
  .string()
  .trim()
  .transform((v, ctx) => {
    try {
      return nairaToKobo(v);
    } catch (error) {
      ctx.addIssue({ code: "custom", message: error instanceof Error ? error.message : "Invalid amount." });
      return z.NEVER;
    }
  });

export const requiredMoney = (label: string) =>
  optionalMoney.refine((v): v is bigint => v !== null && v > BigInt(0), `Enter ${label}.`).transform((v) => v as bigint);

export const optionalPercent = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > 100) {
      ctx.addIssue({ code: "custom", message: "Percentages must be whole numbers from 0 to 100." });
      return z.NEVER;
    }
    return n;
  });

export const optionalPositiveInt = (label: string, max: number) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > max) {
        ctx.addIssue({ code: "custom", message: `${label} must be a whole number from 1 to ${max}.` });
        return z.NEVER;
      }
      return n;
    });

/** Reads the named fields from FormData as strings (missing fields become ""). */
export function fields<K extends string>(formData: FormData, keys: readonly K[]): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const k of keys) out[k] = String(formData.get(k) ?? "");
  return out;
}
