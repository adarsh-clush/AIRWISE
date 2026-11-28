import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "Unavailable";
  }
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

export function formatCurrencyINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatTimestamp(isoString: string | null | undefined, timeZone?: string): string {
  if (!isoString) return "Timestamp unavailable";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Invalid timestamp";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timeZone || "Asia/Kolkata",
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function computeAgeMinutes(isoString: string | null | undefined, nowMs = Date.now()): number | null {
  if (!isoString) return null;
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return null;
  return Math.max(0, Math.round((nowMs - ts) / 60000));
}
