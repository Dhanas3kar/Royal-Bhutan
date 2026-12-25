// ---------------------------------------------------------------------------
// Royal Bhutan Lottery Results — Shared Data Models (Excel-Driven)
// CRITICAL: Winning numbers are ALWAYS stored and transmitted as 5-digit strings
// (e.g., "01234", "48271") to strictly preserve leading zeros.
// ---------------------------------------------------------------------------

export type VerificationStatus =
  | "official_confirmed"
  | "pending_verification"
  | "unverified";

/** Configurable daily draw timing slot (loaded from Draw_Schedule sheet). */
export interface DrawSlot {
  id: string;
  label: string; // e.g., "1 PM"
  name: string; // e.g., "Afternoon Draw"
  time24: string; // e.g., "13:00"
  displayTime: string; // e.g., "01:00 PM"
  authority?: string | null;
  location?: string | null;
  ticketPrice?: string | null;
  sequence: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Official PDF file discovered in data/official-pdfs/. */
export interface OfficialPdfInfo {
  id: string; // URL-safe filename identifier
  originalName: string;
  sizeBytes: number;
  resultDate: string; // YYYY-MM-DD
  drawSlotId: string; // slot id or "ALL"
  drawTimeLabel: string;
  uploadedAt: string; // file mtime ISO
  url: string;
  documentType: "official_upload";
}

/** Single lottery result record parsed from the live Excel / Google Sheet. */
export interface LotteryResult {
  id: string;
  lotteryName: string; // "Royal Bhutan"
  resultDate: string; // YYYY-MM-DD
  drawSlotId: string;
  drawTimeLabel: string; // e.g., "1 PM"
  drawNumber?: string | null;
  series: string; // e.g., "KRX"
  prizeTier: string; // e.g., "1ST PRIZE"
  prizeAmount?: string | null;
  winningNumber: string; // STRICT: 5-digit string /^\d{5}$/
  /** Optional explicit per-tier winning digits when entered separately in Google Sheet. */
  prizeNumbers?: Partial<Record<1 | 2 | 3 | 4 | 5, string>>;
  verificationStatus: VerificationStatus;
  source: "excel_file" | "google_sheet";
  notes?: string | null;
  updatedAt: string;
}

/** Enriched result returned by public APIs. */
export interface EnrichedLotteryResult extends LotteryResult {
  officialPdf?: {
    id: string;
    originalName: string;
    sizeBytes: number;
    url: string;
    documentType: "official_upload";
  } | null;
  summaryPdfUrl: string;
}

/** Monthly chart matrix row (date-wise across draw slots). */
export interface MonthlyChartRow {
  date: string; // YYYY-MM-DD
  day: number;
  slots: Record<
    string,
    {
      winningNumber: string;
      prizeNumbers?: Partial<Record<1 | 2 | 3 | 4 | 5, string>>;
      drawNumber?: string | null;
      series: string;
      count: number;
      verificationStatus: VerificationStatus;
    } | null
  >;
}

/** Validation summary for the live Excel/Google Sheet source. */
export interface DataSourceInfo {
  type: "excel_file" | "google_sheet";
  location: string;
  lastSyncedAt: string;
  validRowCount: number;
  skippedInvalidRows: number;
  skippedDuplicateRows: number;
}
