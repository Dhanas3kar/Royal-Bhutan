// ---------------------------------------------------------------------------
// Royal Bhutan Lottery Results — Downloadable Excel / CSV Template Generator
// Updated to official draw slots (10 AM, 2 PM, 5 PM) & 5-tier prize pool.
// ---------------------------------------------------------------------------

import * as XLSX from "xlsx";

/** Generate a real downloadable Excel (.xlsx) template with Text-formatted Number column. */
export function generateTemplateWorkbookBuffer(): Buffer {
  const headers = [
    "Date",
    "Time",
    "Series",
    "Number",
    "Draw No",
    "Status",
  ];
  const sampleRows = [
    ["2026-12-25", "10 AM", "KRX", "01234", "RB-01", "Official Confirmed"],
    ["2026-12-25", "2 PM", "DRJ", "48271", "RB-02", "Official Confirmed"],
    ["2026-12-25", "5 PM", "KLX", "92736", "RB-03", "Pending Verification"],
  ];

  const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  // Force Column D (Number) to Text format '@' so Excel preserves leading zeros
  for (let r = 1; r <= sampleRows.length; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 3 });
    if (ws[addr]) {
      ws[addr].t = "s";
      ws[addr].z = "@";
    }
  }
  ws["!cols"] = [
    { wch: 14 },
    { wch: 10 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 22 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Results");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

/** Generate a downloadable CSV template with clear headers. */
export function generateTemplateCsv(): string {
  return [
    "Date,Time,Series,Number,Draw No,Status",
    '2026-12-25,10 AM,KRX,"01234",RB-01,Official Confirmed',
    '2026-12-25,2 PM,DRJ,"48271",RB-02,Official Confirmed',
    '2026-12-25,5 PM,KLX,"92736",RB-03,Pending Verification',
  ].join("\r\n");
}
