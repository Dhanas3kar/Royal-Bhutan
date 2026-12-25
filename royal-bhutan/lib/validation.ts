// ---------------------------------------------------------------------------
// Royal Bhutan Lottery Results — Strict Validation Layer
// Enforces the non-negotiable 5-digit string rule across UI, API, and imports.
// NEVER convert winning numbers to integers or strip leading zeros.
// ---------------------------------------------------------------------------

import type { DrawSlot, VerificationStatus } from "./types";

/** Exact five ASCII digits (0-9), preserving leading zeros. */
export const FIVE_DIGIT_REGEX = /^\d{5}$/;

/** Valid series code (letters/digits, 1-16 chars). */
export const SERIES_REGEX = /^[A-Z0-9]{1,16}$/;

/** Valid ISO date YYYY-MM-DD. */
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Valid 24-hour time HH:MM. */
export const TIME_24_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Returns true strictly when value is a 5-digit ASCII numeric string. */
export function isValidWinningNumber(value: unknown): value is string {
  return typeof value === "string" && FIVE_DIGIT_REGEX.test(value);
}

/**
 * Validates and returns the trimmed winning number string.
 * Rejects numbers that are not already strings of exactly 5 digits,
 * preventing accidental numeric coercion or silent zero-stripping.
 */
export function validateWinningNumber(raw: unknown): {
  ok: boolean;
  value: string;
  error?: string;
} {
  if (raw === null || raw === undefined) {
    return { ok: false, value: "", error: "Winning number is required." };
  }
  if (typeof raw !== "string") {
    return {
      ok: false,
      value: String(raw),
      error: "Winning number must be provided as text (string), not a number.",
    };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, value: "", error: "Winning number is required." };
  }
  if (/\s/.test(trimmed)) {
    return {
      ok: false,
      value: trimmed,
      error: "Winning number cannot contain spaces (expected 5 digits, e.g. 01234).",
    };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      value: trimmed,
      error: "Winning number must contain digits 0-9 only.",
    };
  }
  if (trimmed.length !== 5) {
    return {
      ok: false,
      value: trimmed,
      error:
        trimmed.length < 5
          ? `Must be exactly 5 digits (got ${trimmed.length}). If Excel stripped leading zeros, format the column as Text.`
          : `Must be exactly 5 digits (got ${trimmed.length}).`,
    };
  }
  return { ok: true, value: trimmed };
}

/** Validates and normalizes series code (e.g., "krx" -> "KRX"). */
export function validateSeries(raw: unknown): {
  ok: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== "string") {
    return { ok: false, value: "", error: "Series/code is required." };
  }
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) {
    return { ok: false, value: "", error: "Series/code is required." };
  }
  if (!SERIES_REGEX.test(cleaned)) {
    return {
      ok: false,
      value: cleaned,
      error: "Series must be 1-16 uppercase letters or digits (no spaces or symbols).",
    };
  }
  return { ok: true, value: cleaned };
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

/** Checks that (year, month, day) represents an actual calendar date. */
function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function formatYMD(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(
    day
  ).padStart(2, "0")}`;
}

/**
 * Parses a date string into strict YYYY-MM-DD format.
 * Supports:
 * - "2026-12-16"
 * - "16-12-2026" / "16/12/2026" / "16.12.2026"
 * - "16 Dec 2026" / "16 December 2026"
 * - "Dec 16, 2026"
 * - Excel serial numbers passed as numeric strings (e.g. "46372")
 */
export function parseDateToYMD(raw: unknown): {
  ok: boolean;
  value: string;
  error?: string;
} {
  if (raw === null || raw === undefined) {
    return { ok: false, value: "", error: "Draw date is required." };
  }
  const text = String(raw).trim();
  if (!text) {
    return { ok: false, value: "", error: "Draw date is required." };
  }

  // Case 1: YYYY-MM-DD
  let m = text.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/);
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (!isRealCalendarDate(y, mo, d)) {
      return { ok: false, value: text, error: `Invalid calendar date: ${text}` };
    }
    return { ok: true, value: formatYMD(y, mo, d) };
  }

  // Case 2: DD-MM-YYYY / DD/MM/YYYY / DD.MM.YYYY
  m = text.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    const rawY = Number(m[3]);
    const y = m[3].length === 2 ? 2000 + rawY : rawY;
    if (!isRealCalendarDate(y, mo, d)) {
      return { ok: false, value: text, error: `Invalid calendar date: ${text}` };
    }
    return { ok: true, value: formatYMD(y, mo, d) };
  }

  // Case 3: "16 Dec 2026" or "16-Dec-2026"
  m = text.match(/^(\d{1,2})[\s\-,.]+([A-Za-z]+)[\s\-,.]+(\d{2,4})$/);
  if (m) {
    const d = Number(m[1]);
    const mo = MONTH_MAP[m[2].toLowerCase()];
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    if (!mo || !isRealCalendarDate(y, mo, d)) {
      return { ok: false, value: text, error: `Invalid calendar date: ${text}` };
    }
    return { ok: true, value: formatYMD(y, mo, d) };
  }

  // Case 4: "Dec 16, 2026"
  m = text.match(/^([A-Za-z]+)[\s\-,.]+(\d{1,2})[\s\-,.]+(\d{2,4})$/);
  if (m) {
    const mo = MONTH_MAP[m[1].toLowerCase()];
    const d = Number(m[2]);
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    if (!mo || !isRealCalendarDate(y, mo, d)) {
      return { ok: false, value: text, error: `Invalid calendar date: ${text}` };
    }
    return { ok: true, value: formatYMD(y, mo, d) };
  }

  // Case 5: Excel serial date number (e.g., 46372)
  if (/^\d{5}$/.test(text)) {
    const serial = Number(text);
    if (serial > 30000 && serial < 70000) {
      const utcEpoch = Date.UTC(1899, 11, 30);
      const dt = new Date(utcEpoch + serial * 86400000);
      return {
        ok: true,
        value: formatYMD(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()),
      };
    }
  }

  return {
    ok: false,
    value: text,
    error: `Unrecognized date format "${text}". Use YYYY-MM-DD, DD-MM-YYYY, or "16 Dec 2026".`,
  };
}

/** Normalize human draw time text (e.g. "1 PM", "01:00 PM", "13:00") to HH:MM (24h). */
export function parseTimeTo24h(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/\./g, ":");
  if (!cleaned) return null;

  // Match "1 PM", "1:00 PM", "01:00PM", "13:00", "13"
  const m = cleaned.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(AM|PM)?$/);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = m[2] ? Number(m[2]) : 0;
  const meridiem = m[3];

  if (minute < 0 || minute > 59) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === "PM" && hour !== 12) hour += 12;
    if (meridiem === "AM" && hour === 12) hour = 0;
  } else {
    if (hour < 0 || hour > 23) return null;
  }

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Match a raw draw time string against configured draw slots. */
export function matchDrawSlot(
  rawTime: string,
  slots: DrawSlot[]
): DrawSlot | null {
  const cleaned = rawTime.trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();

  // Direct match on id, label, or displayTime
  const exact = slots.find(
    (s) =>
      s.id.toLowerCase() === lower ||
      s.label.toLowerCase() === lower ||
      s.displayTime.toLowerCase() === lower ||
      s.name.toLowerCase() === lower
  );
  if (exact) return exact;

  // Normalized 24-hour comparison
  const t24 = parseTimeTo24h(cleaned);
  if (t24) {
    const byTime = slots.find((s) => s.time24 === t24);
    if (byTime) return byTime;
  }

  return null;
}

/** Parse verification status string safely. */
export function parseVerificationStatus(raw: unknown): VerificationStatus {
  const s = String(raw || "")
    .trim()
    .toLowerCase();
  if (
    s.includes("official") ||
    s.includes("confirm") ||
    s === "verified" ||
    s === "published"
  ) {
    return "official_confirmed";
  }
  if (s.includes("unverif") || s.includes("draft")) {
    return "unverified";
  }
  return "pending_verification";
}

/** Duplicate key used consistently for manual entry, edit, and spreadsheet imports. */
export function buildDuplicateKey(params: {
  resultDate: string;
  drawSlotId: string;
  series: string;
  prizeTier: string;
  winningNumber: string;
}): string {
  return [
    params.resultDate.trim(),
    params.drawSlotId.trim(),
    params.series.trim().toUpperCase(),
    params.prizeTier.trim().toUpperCase(),
    params.winningNumber.trim(),
  ].join("|");
}
