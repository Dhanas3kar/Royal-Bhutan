// ---------------------------------------------------------------------------
// Royal Bhutan Lottery Results — Shared Utilities
// ---------------------------------------------------------------------------

import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/** Today's date in Asia/Kolkata (IST) as YYYY-MM-DD. */
export function getTodayYMD(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(new Date());
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  return `${y}-${m}-${d}`;
}

/** Shift a YYYY-MM-DD string by N days safely in UTC. */
export function shiftYMD(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = String(dt.getUTCFullYear());
  return `${yyyy}-${mm}-${dd}`;
}

/** Format YYYY-MM-DD as "16 Dec 2026". */
export function formatShortDate(ymd: string): string {
  const dt = new Date(`${ymd}T12:00:00+05:30`);
  if (Number.isNaN(dt.getTime())) return ymd;
  return dt.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Format YYYY-MM-DD as "Friday, 25 December 2026". */
export function formatLongDate(ymd: string): string {
  const dt = new Date(`${ymd}T12:00:00+05:30`);
  if (Number.isNaN(dt.getTime())) return ymd;
  return dt.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Format YYYY-MM-DD as compact chip day/month ("25 Dec", "Fri"). */
export function formatDateChipParts(ymd: string): {
  weekday: string;
  day: string;
  month: string;
} {
  const dt = new Date(`${ymd}T12:00:00+05:30`);
  if (Number.isNaN(dt.getTime())) {
    return { weekday: "", day: ymd.slice(-2), month: "" };
  }
  return {
    weekday: dt.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
    }),
    day: String(dt.getDate()).padStart(2, "0"),
    month: dt.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      month: "short",
    }),
  };
}

/** Format ISO timestamp safely for UI display. */
export function formatTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Human-readable byte size. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Safe download filename sanitizer. */
export function safeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");
}

/** Label + style descriptor for verification status (never fabricates official status). */
export function getVerificationMeta(status: string): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case "official_confirmed":
      return {
        label: "Official Confirmed",
        badgeClass:
          "bg-emerald-100 text-emerald-800 border border-emerald-300",
      };
    case "pending_verification":
      return {
        label: "Pending Verification",
        badgeClass: "bg-amber-100 text-amber-800 border border-amber-300",
      };
    default:
      return {
        label: "Unverified",
        badgeClass: "bg-slate-200 text-slate-700 border border-slate-300",
      };
  }
}
