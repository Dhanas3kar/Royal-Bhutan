// ---------------------------------------------------------------------------
// Royal Bhutan Lottery Results — Direct Excel & Google Sheets Database Layer
//
// NO ADMIN PAGE NEEDED:
//  - Default source: `data/royal-bhutan-results.xlsx` (or EXCEL_DB_PATH in .env.local).
//    Auto-created on first run with Text-formatted `Number` column so Excel
//    never drops leading zeros. Save the spreadsheet (Ctrl+S) and changes show
//    up IMMEDIATELY on the website (auto-detected via file mtime + size).
//  - Optional cloud source: set `GOOGLE_SHEET_ID` (or `GOOGLE_SHEET_URL`) in
//    `.env.local` to stream live results straight from Google Sheets.
//  - Official PDFs: drop `.pdf` files into `data/official-pdfs/` named like
//    `2026-12-25_1PM.pdf`, `2026-12-25_6PM.pdf`, `2026-12-25_8PM.pdf`, or
//    `2026-12-25.pdf`. They are auto-discovered and served with download links.
// ---------------------------------------------------------------------------

import fs from "fs";
import path from "path";
import crypto from "crypto";
import * as XLSX from "xlsx";
import type {
  DataSourceInfo,
  DrawSlot,
  EnrichedLotteryResult,
  LotteryResult,
  MonthlyChartRow,
  OfficialPdfInfo,
  VerificationStatus,
} from "./types";
import {
  buildDuplicateKey,
  matchDrawSlot,
  parseDateToYMD,
  parseTimeTo24h,
  parseVerificationStatus,
  validateSeries,
  validateWinningNumber,
} from "./validation";
import { getTodayYMD, shiftYMD } from "./utils";

/** Rolling 60-day retention window: returns earliest accessible YYYY-MM-DD (inclusive). */
export function getMinAccessibleDateYMD(): string {
  return shiftYMD(getTodayYMD(), -59);
}

export function getDataDir(): string {
  const custom = process.env.DATA_DIR?.trim();
  return custom ? path.resolve(custom) : path.join(process.cwd(), "data");
}

export function getExcelDbPath(): string {
  const custom = process.env.EXCEL_DB_PATH?.trim();
  return custom
    ? path.resolve(custom)
    : path.join(getDataDir(), "royal-bhutan-results.xlsx");
}

export function getOfficialPdfsDir(): string {
  const custom = process.env.OFFICIAL_PDFS_DIR?.trim();
  return custom
    ? path.resolve(custom)
    : path.join(getDataDir(), "official-pdfs");
}

function getGoogleSheetConfig(): string | null {
  return (
    process.env.GOOGLE_SHEET_ID?.trim() ||
    process.env.GOOGLE_SHEET_URL?.trim() ||
    null
  );
}

function defaultDrawSlots(nowIso = new Date().toISOString()): DrawSlot[] {
  return [
    {
      id: "slot_1000",
      label: "10 AM",
      name: "Morning Draw",
      time24: "10:00",
      displayTime: "10:00 AM",
      authority: null,
      location: null,
      ticketPrice: null,
      sequence: 1,
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "slot_1400",
      label: "2 PM",
      name: "Afternoon Draw",
      time24: "14:00",
      displayTime: "02:00 PM",
      authority: null,
      location: null,
      ticketPrice: null,
      sequence: 2,
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "slot_1700",
      label: "5 PM",
      name: "Evening Draw",
      time24: "17:00",
      displayTime: "05:00 PM",
      authority: null,
      location: null,
      ticketPrice: null,
      sequence: 3,
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

/** Auto-create a clean, properly formatted Royal Bhutan Excel workbook on first run. */
export function ensureExcelWorkbookExists(): string {
  const excelPath = getExcelDbPath();
  fs.mkdirSync(path.dirname(excelPath), { recursive: true });
  fs.mkdirSync(getOfficialPdfsDir(), { recursive: true });

  if (!fs.existsSync(excelPath)) {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Results (starts EMPTY — zero fabricated numbers!)
    const headers = [
      "Series",
      "Number",
      "Draw Date",
      "Draw Time",
      "Draw No",
      "Prize Tier",
      "Prize Amount",
      "Status",
      "Notes",
    ];
    const wsResults = XLSX.utils.aoa_to_sheet([headers]);
    // Pre-format rows 2..5000 Column B ("Number") as Text '@' to preserve leading zeros
    for (let r = 1; r <= 200; r++) {
      const addr = XLSX.utils.encode_cell({ r, c: 1 });
      wsResults[addr] = { t: "s", v: "", z: "@" };
    }
    wsResults["!ref"] = "A1:I201";
    wsResults["!cols"] = [
      { wch: 10 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 16 },
      { wch: 14 },
      { wch: 14 },
      { wch: 20 },
      { wch: 24 },
    ];
    XLSX.utils.book_append_sheet(wb, wsResults, "Results");

    // Sheet 2: Draw_Schedule (configurable daily draw timings)
    const scheduleAoa = [
      [
        "Label",
        "Name",
        "Time 24h",
        "Display Time",
        "Authority",
        "Location",
        "Ticket Price",
        "Active",
      ],
      ["10 AM", "Morning Draw", "10:00", "10:00 AM", "", "", "", "YES"],
      ["2 PM", "Afternoon Draw", "14:00", "02:00 PM", "", "", "", "YES"],
      ["5 PM", "Evening Draw", "17:00", "05:00 PM", "", "", "", "YES"],
    ];
    const wsSchedule = XLSX.utils.aoa_to_sheet(scheduleAoa);
    wsSchedule["!cols"] = [
      { wch: 10 },
      { wch: 18 },
      { wch: 10 },
      { wch: 14 },
      { wch: 24 },
      { wch: 20 },
      { wch: 14 },
      { wch: 8 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSchedule, "Draw_Schedule");

    // Sheet 3: Instructions
    const instructionsAoa = [
      ["ROYAL BHUTAN — LIVE EXCEL DATABASE GUIDE"],
      [""],
      ["1. Enter winning records in the 'Results' sheet below row 1."],
      ["2. IMPORTANT: Keep the 'Number' column formatted as TEXT so leading zeros (e.g. 01234) are preserved."],
      ["3. Every winning number MUST be strictly 5 digits (0-9). Invalid rows are automatically skipped."],
      ["4. Supported date formats: 2026-12-25, 25-12-2026, 25/12/2026, or '25 Dec 2026'."],
      ["5. Draw Time must match a timing in 'Draw_Schedule' (default: 10 AM, 2 PM, 5 PM)."],
      ["6. Status values: Official Confirmed, Pending Verification, or Unverified."],
      ["7. Save the file (Ctrl+S). The website picks up changes automatically with no restart needed!"],
      ["8. Official PDFs: drop PDF files in data/official-pdfs/ named YYYY-MM-DD_10AM.pdf (or 2PM / 5PM)."],
      [""],
      ["Example row format (DO NOT leave fake rows in Results):"],
      ["Series: KRX | Number: '01234 | Draw Date: 2026-12-25 | Draw Time: 10 AM | Status: Official Confirmed"],
    ];
    const wsHelp = XLSX.utils.aoa_to_sheet(instructionsAoa);
    wsHelp["!cols"] = [{ wch: 96 }];
    XLSX.utils.book_append_sheet(wb, wsHelp, "Instructions");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    fs.writeFileSync(excelPath, buffer);
  }

  return excelPath;
}

/** Read SheetJS cell strictly as string without numeric coercion of zero-padded text. */
function readCellAsExactString(cell: XLSX.CellObject | undefined): string {
  if (!cell) return "";
  if (typeof cell.w === "string") return cell.w.trim();
  if (cell.v === null || cell.v === undefined) return "";
  return String(cell.v).trim();
}

function sheetToRows(sheet: XLSX.WorkSheet): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const ref = sheet["!ref"];
  if (!ref) return { headers: [], rows: [] };
  const range = XLSX.utils.decode_range(ref);

  // Auto-detect header row (supports summary banners above row 1, like rows 1..4 in Google Sheets)
  let headerRowIdx = range.s.r;
  const maxScan = Math.min(range.s.r + 15, range.e.r);
  for (let r = range.s.r; r <= maxScan; r++) {
    const cells: string[] = [];
    for (let c = range.s.c; c <= range.e.c; c++) {
      cells.push(readCellAsExactString(sheet[XLSX.utils.encode_cell({ r, c })]).toLowerCase());
    }
    const hasDate = cells.some((v) => v === "date" || v.includes("draw date") || v.includes("result date"));
    const hasTime = cells.some((v) => v === "time" || v.includes("draw time"));
    if (hasDate && hasTime) {
      headerRowIdx = r;
      break;
    }
  }

  const headers: string[] = [];
  for (let c = range.s.c; c <= range.e.c; c++) {
    const addr = XLSX.utils.encode_cell({ r: headerRowIdx, c });
    headers.push(readCellAsExactString(sheet[addr]) || `Column_${c + 1}`);
  }

  const rows: Record<string, string>[] = [];
  for (let r = headerRowIdx + 1; r <= range.e.r; r++) {
    const obj: Record<string, string> = {};
    let hasValue = false;
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const val = readCellAsExactString(sheet[addr]);
      obj[headers[c - range.s.c]] = val;
      if (val !== "") hasValue = true;
    }
    if (hasValue) rows.push(obj);
  }

  return { headers, rows };
}

function findHeader(
  headers: string[],
  matchers: ((norm: string) => boolean)[]
): string {
  const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const fn of matchers) {
    const found = headers.find((h) => fn(norm(h)));
    if (found) return found;
  }
  return "";
}

function parseScheduleSheet(
  sheet: XLSX.WorkSheet | undefined,
  nowIso: string
): DrawSlot[] {
  if (!sheet) return defaultDrawSlots(nowIso);
  const { headers, rows } = sheetToRows(sheet);
  if (rows.length === 0) return defaultDrawSlots(nowIso);

  const labelCol = findHeader(headers, [(n) => n === "label" || n.includes("label")]);
  const nameCol = findHeader(headers, [(n) => n === "name" || n.includes("drawname")]);
  const t24Col = findHeader(headers, [(n) => n.includes("24") || n === "time24"]);
  const dispCol = findHeader(headers, [(n) => n.includes("display") || n === "time"]);
  const authCol = findHeader(headers, [(n) => n.includes("authority")]);
  const locCol = findHeader(headers, [(n) => n.includes("location")]);
  const priceCol = findHeader(headers, [(n) => n.includes("price") || n.includes("ticket")]);
  const activeCol = findHeader(headers, [(n) => n.includes("active") || n.includes("enable")]);

  const parsed: DrawSlot[] = [];
  rows.forEach((row, idx) => {
    const label = (labelCol ? row[labelCol] : "") || "";
    if (!label.trim()) return;
    const rawT24 = (t24Col ? row[t24Col] : "") || label;
    const time24 = parseTimeTo24h(rawT24) || "13:00";
    const activeRaw = (activeCol ? row[activeCol] : "YES").toLowerCase();
    const active = !["no", "false", "0", "disabled"].includes(activeRaw);

    parsed.push({
      id: `slot_${time24.replace(":", "")}`,
      label: label.trim(),
      name: (nameCol ? row[nameCol] : "") || `${label.trim()} Draw`,
      time24,
      displayTime: (dispCol ? row[dispCol] : "") || label.trim(),
      authority: authCol ? row[authCol] || null : null,
      location: locCol ? row[locCol] || null : null,
      ticketPrice: priceCol ? row[priceCol] || null : null,
      sequence: idx + 1,
      active,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  });

  return parsed.length > 0 ? parsed : defaultDrawSlots(nowIso);
}

function parseResultsFromRows(params: {
  headers: string[];
  rows: Record<string, string>[];
  drawSlots: DrawSlot[];
  source: "excel_file" | "google_sheet";
  updatedAtIso: string;
}): {
  results: LotteryResult[];
  skippedInvalidRows: number;
  skippedDuplicateRows: number;
} {
  const { headers, rows, drawSlots, source, updatedAtIso } = params;

  const seriesCol = findHeader(headers, [
    (n) => n === "series",
    (n) => n.includes("series"),
    (n) => n === "code",
  ]);
  const numberCol = findHeader(headers, [
    (n) => n === "number" || n === "winningnumber" || n === "resultnumber",
    (n) => n.includes("winning") && n.includes("num"),
    (n) => n.includes("ticket") && n.includes("num"),
    (n) => n === "result" || n === "num",
  ]);
  const p1Col = findHeader(headers, [(n) => n.includes("1stprize") || n.includes("1stprice") || n === "p1"]);
  const p2Col = findHeader(headers, [(n) => n.includes("2ndprize") || n.includes("2ndprice") || n === "p2"]);
  const p3Col = findHeader(headers, [(n) => n.includes("3rdprize") || n.includes("3rdprice") || n === "p3"]);
  const p4Col = findHeader(headers, [(n) => n.includes("4thprize") || n.includes("4thprice") || n === "p4"]);
  const p5Col = findHeader(headers, [(n) => n.includes("5thprize") || n.includes("5thprice") || n === "p5"]);
  const dateCol = findHeader(headers, [
    (n) => n === "drawdate" || n === "resultdate" || n === "date",
    (n) => n.includes("date"),
  ]);
  const timeCol = findHeader(headers, [
    (n) => n === "drawtime" || n === "time" || n === "timeslot" || n === "slot",
    (n) => n.includes("time"),
  ]);
  const drawNoCol = findHeader(headers, [
    (n) => n === "drawno" || n === "drawnumber" || n === "drawid",
  ]);
  const tierCol = findHeader(headers, [
    (n) => n === "prizetier" || n === "prize" || n === "tier" || n === "category",
  ]);
  const amountCol = findHeader(headers, [
    (n) => n === "prizeamount" || n === "amount",
  ]);
  const statusCol = findHeader(headers, [
    (n) => n === "status" || n === "verificationstatus" || n === "verified",
  ]);
  const notesCol = findHeader(headers, [
    (n) => n === "notes" || n === "note" || n === "remarks",
  ]);

  const results: LotteryResult[] = [];
  const seenKeys = new Set<string>();
  let skippedInvalidRows = 0;
  let skippedDuplicateRows = 0;

  const cleanDigits = (raw: string, expectedLen: number): string | undefined => {
    const v = raw.trim();
    if (!v || v === "-") return undefined;
    return /^\d+$/.test(v) && v.length === expectedLen ? v : undefined;
  };

  for (const row of rows) {
    const rawDate = dateCol ? row[dateCol] ?? "" : "";
    const rawTime = timeCol ? row[timeCol] ?? "" : "";
    const dateCheck = parseDateToYMD(rawDate);
    const slot = matchDrawSlot(rawTime, drawSlots);

    if (!dateCheck.ok || !slot) {
      skippedInvalidRows++;
      continue;
    }

    const rawNum =
      (numberCol ? row[numberCol] ?? "" : "") ||
      (p1Col ? row[p1Col] ?? "" : "");

    // Scheduled / awaiting rows with empty prize numbers are simply not published yet
    if (!rawNum.trim()) {
      continue;
    }

    const numCheck = validateWinningNumber(rawNum);
    if (!numCheck.ok) {
      skippedInvalidRows++;
      continue;
    }

    const rawSeries = seriesCol ? row[seriesCol] ?? "" : "";
    const serCheck = rawSeries.trim()
      ? validateSeries(rawSeries)
      : { ok: true, value: "RB" };
    if (!serCheck.ok) {
      skippedInvalidRows++;
      continue;
    }

    // Read explicit 2nd..5th prize digits if filled in the sheet (preserves leading zeros)
    const prizeNumbers: Partial<Record<1 | 2 | 3 | 4 | 5, string>> = {
      1: numCheck.value,
    };
    const n2 = p2Col ? cleanDigits(row[p2Col] ?? "", 4) : undefined;
    const n3 = p3Col ? cleanDigits(row[p3Col] ?? "", 3) : undefined;
    const n4 = p4Col ? cleanDigits(row[p4Col] ?? "", 2) : undefined;
    const n5 = p5Col ? cleanDigits(row[p5Col] ?? "", 1) : undefined;
    if (n2) prizeNumbers[2] = n2;
    if (n3) prizeNumbers[3] = n3;
    if (n4) prizeNumbers[4] = n4;
    if (n5) prizeNumbers[5] = n5;

    const prizeTier = (
      (tierCol ? row[tierCol] : "") || "1ST PRIZE"
    )
      .trim()
      .toUpperCase();

    const dupKey = buildDuplicateKey({
      resultDate: dateCheck.value,
      drawSlotId: slot.id,
      series: serCheck.value,
      prizeTier,
      winningNumber: numCheck.value,
    });

    if (seenKeys.has(dupKey)) {
      skippedDuplicateRows++;
      continue;
    }
    seenKeys.add(dupKey);

    const stableId = crypto
      .createHash("sha1")
      .update(dupKey)
      .digest("hex")
      .slice(0, 16);

    const statusRaw = statusCol ? row[statusCol] : "";

    results.push({
      id: stableId,
      lotteryName: "Royal Bhutan",
      resultDate: dateCheck.value,
      drawSlotId: slot.id,
      drawTimeLabel: slot.label,
      drawNumber: drawNoCol ? row[drawNoCol]?.trim() || null : null,
      series: serCheck.value,
      prizeTier,
      prizeAmount: amountCol ? row[amountCol]?.trim() || null : null,
      winningNumber: numCheck.value,
      prizeNumbers,
      verificationStatus: statusRaw
        ? parseVerificationStatus(statusRaw)
        : "pending_verification",
      source,
      notes: notesCol ? row[notesCol]?.trim() || null : null,
      updatedAt: updatedAtIso,
    });
  }

  return { results, skippedInvalidRows, skippedDuplicateRows };
}

interface Snapshot {
  drawSlots: DrawSlot[];
  results: LotteryResult[];
  sourceInfo: DataSourceInfo;
}

// Local file cache keyed by mtime + size (instant refresh on Ctrl+S!)
let localCache: { key: string; snapshot: Snapshot } | null = null;

// Google Sheet cache (3s TTL) + in-flight request deduplication
let gSheetCache: { ts: number; snapshot: Snapshot } | null = null;
let gSheetInFlight: Promise<Snapshot> | null = null;

function readLocalExcelSnapshot(): Snapshot {
  const excelPath = ensureExcelWorkbookExists();
  const stat = fs.statSync(excelPath);
  const cacheKey = `${excelPath}|${stat.mtimeMs}|${stat.size}`;

  if (localCache && localCache.key === cacheKey) {
    return localCache.snapshot;
  }

  const updatedAtIso = stat.mtime.toISOString();
  const ext = path.extname(excelPath).toLowerCase();
  const wb =
    ext === ".csv"
      ? XLSX.read(fs.readFileSync(excelPath, "utf8"), {
          type: "string",
          raw: true,
          cellDates: false,
        })
      : XLSX.read(fs.readFileSync(excelPath), {
          type: "buffer",
          raw: false,
          cellText: true,
          cellDates: false,
        });

  const scheduleSheet =
    wb.Sheets["Draw_Schedule"] || wb.Sheets["Schedule"] || undefined;
  const drawSlots = parseScheduleSheet(scheduleSheet, updatedAtIso);

  const resultsSheetName =
    wb.SheetNames.find((n) => n.toLowerCase() === "results") || wb.SheetNames[0];
  const resultsSheet = wb.Sheets[resultsSheetName];
  const { headers, rows } = resultsSheet
    ? sheetToRows(resultsSheet)
    : { headers: [], rows: [] };

  const parsed = parseResultsFromRows({
    headers,
    rows,
    drawSlots,
    source: "excel_file",
    updatedAtIso,
  });

  const snapshot: Snapshot = {
    drawSlots,
    results: parsed.results,
    sourceInfo: {
      type: "excel_file",
      location: path.relative(process.cwd(), excelPath) || excelPath,
      lastSyncedAt: updatedAtIso,
      validRowCount: parsed.results.length,
      skippedInvalidRows: parsed.skippedInvalidRows,
      skippedDuplicateRows: parsed.skippedDuplicateRows,
    },
  };

  localCache = { key: cacheKey, snapshot };
  return snapshot;
}

/** Optional historical seed archive (data/december-2026-seed.json).
 *  Cached in memory by file mtime+size to avoid repeated disk reads.
 *  Live Google Sheet rows ALWAYS override seed rows for the same date + draw slot. */
let seedCache: { key: string; rows: LotteryResult[] } | null = null;

function loadSeedArchive(): LotteryResult[] {
  const seedPath = path.join(getDataDir(), "december-2026-seed.json");
  if (!fs.existsSync(seedPath)) return [];
  try {
    const stat = fs.statSync(seedPath);
    const key = `${seedPath}|${stat.mtimeMs}|${stat.size}`;
    if (seedCache && seedCache.key === key) {
      return seedCache.rows;
    }
    const raw = fs.readFileSync(seedPath, "utf8");
    const parsed = JSON.parse(raw);
    const rows = Array.isArray(parsed) ? (parsed as LotteryResult[]) : [];
    seedCache = { key, rows };
    return rows;
  } catch {
    return [];
  }
}

/** Live Google Sheet owns all dates from 2026-12-25 onward; seed only fills earlier dates. */
const SEED_CUTOFF_DATE = "2026-12-25";

function mergeWithSeed(liveResults: LotteryResult[]): LotteryResult[] {
  const seed = loadSeedArchive();
  if (seed.length === 0) return liveResults;
  const liveKeys = new Set(liveResults.map((r) => `${r.resultDate}|${r.drawSlotId}`));
  const fill = seed.filter(
    (s) => s.resultDate < SEED_CUTOFF_DATE && !liveKeys.has(`${s.resultDate}|${s.drawSlotId}`)
  );
  return [...liveResults, ...fill];
}

async function fetchGoogleSheetSnapshot(sheetIdOrUrl: string): Promise<Snapshot> {
  if (gSheetCache && Date.now() - gSheetCache.ts < 3000) {
    return gSheetCache.snapshot;
  }
  if (gSheetInFlight) return gSheetInFlight;

  gSheetInFlight = (async () => {
    try {
      const raw = sheetIdOrUrl.trim();
      const idMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      const sheetId = idMatch
        ? idMatch[1]
        : raw.replace(/^https?:\/\/[^/]+\//, "").split("/")[0].trim();

      const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&id=${sheetId}&t=${Date.now()}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, {
        cache: "no-store",
        signal: controller.signal,
        headers: {
          Accept: "text/csv,text/plain,*/*",
          "Cache-Control": "no-cache",
        },
      });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`Google Sheet HTTP ${res.status}`);
      }
      const csvText = await res.text();
      if (csvText.includes("<!DOCTYPE html>")) {
        throw new Error("Google Sheet must be shared as 'Anyone with the link can view'.");
      }

      const nowIso = new Date().toISOString();
      const wb = XLSX.read(csvText, {
        type: "string",
        raw: true,
        cellDates: false,
      });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const { headers, rows } = sheet ? sheetToRows(sheet) : { headers: [], rows: [] };
      const drawSlots = defaultDrawSlots(nowIso);
      const parsed = parseResultsFromRows({
        headers,
        rows,
        drawSlots,
        source: "google_sheet",
        updatedAtIso: nowIso,
      });

      const mergedResults = mergeWithSeed(parsed.results);

      const snapshot: Snapshot = {
        drawSlots,
        results: mergedResults,
        sourceInfo: {
          type: "google_sheet",
          location: `Google Sheet (${sheetId})`,
          lastSyncedAt: nowIso,
          validRowCount: mergedResults.length,
          skippedInvalidRows: parsed.skippedInvalidRows,
          skippedDuplicateRows: parsed.skippedDuplicateRows,
        },
      };
      gSheetCache = { ts: Date.now(), snapshot };
      return snapshot;
    } catch (err) {
      if (gSheetCache) return gSheetCache.snapshot;
      console.warn("Google Sheet unavailable, falling back to local Excel:", err);
      return readLocalExcelSnapshot();
    } finally {
      gSheetInFlight = null;
    }
  })();

  return gSheetInFlight;
}

/** Load live snapshot from Google Sheets (if configured) or local Excel workbook. */
export async function loadSnapshot(): Promise<Snapshot> {
  const gSheet = getGoogleSheetConfig();
  if (gSheet) {
    return fetchGoogleSheetSnapshot(gSheet);
  }
  return readLocalExcelSnapshot();
}

// ── Official PDF Auto-Discovery (data/official-pdfs/) ────────────────────────

export function scanOfficialPdfs(drawSlots: DrawSlot[]): OfficialPdfInfo[] {
  const dir = getOfficialPdfsDir();
  fs.mkdirSync(dir, { recursive: true });
  const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".pdf"));
  const docs: OfficialPdfInfo[] = [];

  for (const filename of files) {
    const fullPath = path.join(dir, filename);
    const stat = fs.statSync(fullPath);
    if (!stat.isFile() || stat.size === 0) continue;

    // Parse optional date & draw time from filename, e.g. 2026-12-25_1PM.pdf or 2026-12-25.pdf
    const dateMatch = filename.match(/(\d{4}-\d{2}-\d{2})/);
    const resultDate = dateMatch ? dateMatch[1] : stat.mtime.toISOString().slice(0, 10);

    const lower = filename.toLowerCase().replace(/[\s\-_]+/g, "");
    const matchedSlot = drawSlots.find((s) => {
      const compactLabel = s.label.toLowerCase().replace(/[\s\-_]+/g, "");
      return lower.includes(compactLabel);
    });

    docs.push({
      id: encodeURIComponent(filename),
      originalName: filename,
      sizeBytes: stat.size,
      resultDate,
      drawSlotId: matchedSlot ? matchedSlot.id : "ALL",
      drawTimeLabel: matchedSlot ? matchedSlot.label : "All Draws",
      uploadedAt: stat.mtime.toISOString(),
      url: `/api/pdfs/${encodeURIComponent(filename)}`,
      documentType: "official_upload",
    });
  }

  return docs.sort((a, b) => b.resultDate.localeCompare(a.resultDate));
}

function attachPdfs(
  results: LotteryResult[],
  pdfs: OfficialPdfInfo[]
): EnrichedLotteryResult[] {
  return results.map((r) => {
    const exact = pdfs.find(
      (p) => p.resultDate === r.resultDate && p.drawSlotId === r.drawSlotId
    );
    const dayWide = pdfs.find(
      (p) => p.resultDate === r.resultDate && p.drawSlotId === "ALL"
    );
    const matched = exact || dayWide || null;

    return {
      ...r,
      officialPdf: matched
        ? {
            id: matched.id,
            originalName: matched.originalName,
            sizeBytes: matched.sizeBytes,
            url: matched.url,
            documentType: "official_upload",
          }
        : null,
      summaryPdfUrl: `/api/pdfs/summary?date=${encodeURIComponent(
        r.resultDate
      )}&drawSlotId=${encodeURIComponent(r.drawSlotId)}`,
    };
  });
}

// ── Public Query API ─────────────────────────────────────────────────────────

export async function listDrawSlots(activeOnly = true): Promise<DrawSlot[]> {
  const snap = await loadSnapshot();
  const slots = activeOnly ? snap.drawSlots.filter((s) => s.active) : snap.drawSlots;
  return [...slots].sort(
    (a, b) => a.sequence - b.sequence || a.time24.localeCompare(b.time24)
  );
}

export interface QueryResultsOptions {
  date?: string;
  from?: string;
  to?: string;
  drawSlotId?: string;
  month?: number;
  year?: number;
  series?: string;
  number?: string;
  status?: VerificationStatus;
  limit?: number;
  offset?: number;
}

export async function queryResults(opts: QueryResultsOptions = {}) {
  const snap = await loadSnapshot();
  const pdfs = scanOfficialPdfs(snap.drawSlots);

  const dateSet = new Set<string>();
  const yearSet = new Set<number>();
  const seriesSet = new Set<string>();
  for (const r of snap.results) {
    dateSet.add(r.resultDate);
    const y = Number(r.resultDate.slice(0, 4));
    if (!Number.isNaN(y)) yearSet.add(y);
    seriesSet.add(r.series);
  }

  const minDate = getMinAccessibleDateYMD();
  const today = getTodayYMD();

  let filtered = snap.results.filter((r) => {
    // Enforce 60-day rolling accessibility window from posted date
    if (r.resultDate < minDate || r.resultDate > today) return false;
    if (opts.date && r.resultDate !== opts.date) return false;
    if (opts.from && r.resultDate < opts.from) return false;
    if (opts.to && r.resultDate > opts.to) return false;
    if (opts.drawSlotId && opts.drawSlotId !== "ALL" && r.drawSlotId !== opts.drawSlotId) {
      return false;
    }
    if (opts.year && !r.resultDate.startsWith(`${opts.year}-`)) return false;
    if (opts.month) {
      const mStr = String(opts.month).padStart(2, "0");
      if (r.resultDate.slice(5, 7) !== mStr) return false;
    }
    if (opts.series && r.series.toUpperCase() !== opts.series.trim().toUpperCase()) {
      return false;
    }
    if (opts.number && r.winningNumber !== opts.number.trim()) return false;
    if (opts.status && r.verificationStatus !== opts.status) return false;
    return true;
  });

  const slotOrder = new Map(snap.drawSlots.map((s) => [s.id, s.sequence]));
  filtered = filtered.sort((a, b) => {
    const dCmp = b.resultDate.localeCompare(a.resultDate);
    if (dCmp !== 0) return dCmp;
    const sA = slotOrder.get(a.drawSlotId) ?? 99;
    const sB = slotOrder.get(b.drawSlotId) ?? 99;
    if (sA !== sB) return sA - sB;
    const tCmp = a.prizeTier.localeCompare(b.prizeTier);
    if (tCmp !== 0) return tCmp;
    return a.series.localeCompare(b.series);
  });

  const total = filtered.length;
  const offset = Math.max(0, opts.offset ?? 0);
  const limit = opts.limit && opts.limit > 0 ? opts.limit : total || 50;
  const sliced = filtered.slice(offset, offset + limit);

  return {
    results: attachPdfs(sliced, pdfs),
    total,
    availableDates: Array.from(dateSet).sort((a, b) => b.localeCompare(a)),
    availableYears: Array.from(yearSet).sort((a, b) => b - a),
    availableSeries: Array.from(seriesSet).sort(),
    draws: snap.drawSlots.filter((s) => s.active),
    sourceInfo: snap.sourceInfo,
  };
}

export async function buildMonthlyChart(
  year: number,
  month: number,
  drawSlotIdFilter?: string
) {
  const snap = await loadSnapshot();
  const activeSlots = [...snap.drawSlots]
    .filter((s) => s.active)
    .sort((a, b) => a.sequence - b.sequence);

  const visibleSlots =
    drawSlotIdFilter && drawSlotIdFilter !== "ALL"
      ? activeSlots.filter((s) => s.id === drawSlotIdFilter)
      : activeSlots;

  const minDate = getMinAccessibleDateYMD();
  const today = getTodayYMD();
  const prefix = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-`;
  const monthResults = snap.results.filter(
    (r) =>
      r.resultDate.startsWith(prefix) &&
      r.resultDate >= minDate &&
      r.resultDate <= today
  );

  const yearSet = new Set<number>([year]);
  for (const r of snap.results) {
    const y = Number(r.resultDate.slice(0, 4));
    if (!Number.isNaN(y)) yearSet.add(y);
  }

  const byDate = new Map<string, Map<string, LotteryResult[]>>();
  for (const r of monthResults) {
    let slotMap = byDate.get(r.resultDate);
    if (!slotMap) {
      slotMap = new Map();
      byDate.set(r.resultDate, slotMap);
    }
    const list = slotMap.get(r.drawSlotId) || [];
    list.push(r);
    slotMap.set(r.drawSlotId, list);
  }

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const rows: MonthlyChartRow[] = [];

  for (let day = daysInMonth; day >= 1; day--) {
    const date = `${prefix}${String(day).padStart(2, "0")}`;
    const slotMap = byDate.get(date);
    const slotCells: MonthlyChartRow["slots"] = {};
    for (const slot of visibleSlots) {
      const entries = slotMap?.get(slot.id);
      if (entries && entries.length > 0) {
        const top = [...entries].sort((a, b) =>
          a.prizeTier.localeCompare(b.prizeTier)
        )[0];
        slotCells[slot.id] = {
          winningNumber: top.winningNumber,
          prizeNumbers: top.prizeNumbers,
          drawNumber: top.drawNumber,
          series: top.series,
          count: entries.length,
          verificationStatus: top.verificationStatus,
        };
      } else {
        slotCells[slot.id] = null;
      }
    }
    rows.push({ date, day, slots: slotCells });
  }

  return {
    year,
    month,
    slots: visibleSlots,
    rows,
    totalResults: monthResults.length,
    availableYears: Array.from(yearSet).sort((a, b) => b - a),
    sourceInfo: snap.sourceInfo,
  };
}
