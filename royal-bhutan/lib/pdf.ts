// ---------------------------------------------------------------------------
// Royal Bhutan Lottery Results — Website-Generated Summary & Chart PDF Builder
// Uses formal White & Navy Blue styling and WinAnsi-safe "Rs." currency text.
// ---------------------------------------------------------------------------

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { DrawSlot, LotteryResult, MonthlyChartRow } from "./types";
import { PRIZE_TIERS, derivePrizeAllocations } from "./prizes";

function verificationLabel(status: LotteryResult["verificationStatus"]): string {
  switch (status) {
    case "official_confirmed":
      return "Official Confirmed";
    case "pending_verification":
      return "Pending Verification";
    default:
      return "Unverified";
  }
}

export async function generateSummaryPdfBuffer(params: {
  date: string;
  drawSlot?: DrawSlot | null;
  results: LotteryResult[];
}): Promise<Uint8Array> {
  const { date, drawSlot, results } = params;
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(
    `Royal Bhutan Results Summary - ${date}${drawSlot ? ` (${drawSlot.label})` : ""}`
  );
  pdfDoc.setAuthor("Royal Bhutan Lottery Results Platform");
  pdfDoc.setSubject("Website-generated lottery results summary");

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const navy = rgb(0.043, 0.122, 0.302); // #0B1F4D
  const slate = rgb(0.28, 0.33, 0.41);
  const lightBg = rgb(0.95, 0.965, 0.985);
  const border = rgb(0.8, 0.84, 0.89);
  const white = rgb(1, 1, 1);

  let page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const margin = 40;

  const drawHeader = (p: typeof page, pageNum: number) => {
    p.drawRectangle({ x: 0, y: height - 92, width, height: 92, color: navy });

    p.drawText("ROYAL BHUTAN", {
      x: margin,
      y: height - 40,
      size: 22,
      font: fontBold,
      color: white,
    });
    p.drawText("LOTTERY RESULTS SUMMARY (5-TIER PRIZE POOL)", {
      x: margin,
      y: height - 58,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.82, 0.87, 0.95),
    });
    p.drawText(
      `Date: ${date}   |   Draw: ${drawSlot ? `${drawSlot.label} (${drawSlot.name})` : "All Draws"}   |   Records: ${results.length}`,
      {
        x: margin,
        y: height - 78,
        size: 9,
        font: fontRegular,
        color: white,
      }
    );

    p.drawLine({
      start: { x: margin, y: 48 },
      end: { x: width - margin, y: 48 },
      thickness: 0.75,
      color: border,
    });
    p.drawText(
      "Website-generated summary. Verify winning numbers against the official published sheet before claiming any prize.",
      { x: margin, y: 32, size: 7.5, font: fontRegular, color: slate }
    );
    p.drawText(`Page ${pageNum}`, {
      x: width - margin - 34,
      y: 32,
      size: 7.8,
      font: fontBold,
      color: slate,
    });
  };

  let pageNum = 1;
  drawHeader(page, pageNum);
  let y = height - 122;

  if (results.length === 0) {
    page.drawRectangle({
      x: margin,
      y: y - 48,
      width: width - margin * 2,
      height: 48,
      color: lightBg,
      borderColor: border,
      borderWidth: 0.75,
    });
    page.drawText("No lottery result records are currently stored for this selection.", {
      x: margin + 14,
      y: y - 28,
      size: 10,
      font: fontRegular,
      color: slate,
    });
  } else {
    results.forEach((r) => {
      const cardH = 160;
      if (y - cardH < 68) {
        pageNum += 1;
        page = pdfDoc.addPage([595.28, 841.89]);
        drawHeader(page, pageNum);
        y = height - 122;
      }

      page.drawRectangle({
        x: margin,
        y: y - 24,
        width: width - margin * 2,
        height: 24,
        color: navy,
      });
      page.drawText(
        `${r.drawTimeLabel}   |   Draw No: ${r.drawNumber || "-"}`,
        {
          x: margin + 10,
          y: y - 16,
          size: 9.5,
          font: fontBold,
          color: white,
        }
      );
      page.drawText(verificationLabel(r.verificationStatus), {
        x: width - margin - 108,
        y: y - 16,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.86, 0.9, 0.96),
      });

      y -= 24;

      const allocations = derivePrizeAllocations(r.winningNumber, r.prizeNumbers);
      allocations.forEach((tier, idx) => {
        const rowH = 22;
        page.drawRectangle({
          x: margin,
          y: y - rowH,
          width: width - margin * 2,
          height: rowH,
          color: idx % 2 === 0 ? lightBg : white,
          borderColor: border,
          borderWidth: 0.4,
        });

        const ty = y - 14.5;
        page.drawText(`${tier.label} (${tier.digits} Digit)`, {
          x: margin + 12,
          y: ty,
          size: 9,
          font: tier.rank === 1 ? fontBold : fontRegular,
          color: navy,
        });
        page.drawText(tier.pdfAmount, {
          x: margin + 210,
          y: ty,
          size: 9,
          font: fontBold,
          color: slate,
        });
        page.drawText(tier.number, {
          x: width - margin - 82,
          y: ty,
          size: tier.rank === 1 ? 11.5 : 10,
          font: fontBold,
          color: navy,
        });

        y -= rowH;
      });

      y -= 18;
    });
  }

  return await pdfDoc.save();
}

/** Generate a formal White & Navy Blue A4 Monthly Result Chart PDF (all draws, all 5 prizes, no empty rows). */
export async function generateMonthlyChartPdfBuffer(params: {
  monthLabel: string;
  year: number;
  slots: DrawSlot[];
  rows: MonthlyChartRow[];
}): Promise<Uint8Array> {
  const { monthLabel, year, slots, rows } = params;
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Royal Bhutan Monthly Chart - ${monthLabel} ${year}`);
  pdfDoc.setAuthor("Royal Bhutan Lottery Results Platform");
  pdfDoc.setSubject("60-day rolling monthly result chart PDF");

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const navy = rgb(0.043, 0.122, 0.302); // #0B1F4D
  const slate = rgb(0.3, 0.36, 0.44);
  const lightBg = rgb(0.955, 0.968, 0.988);
  const border = rgb(0.79, 0.83, 0.89);
  const white = rgb(1, 1, 1);

  const nonEmptyRows = rows.filter((r) => Object.values(r.slots).some(Boolean));

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 36;
  const tableWidth = pageWidth - margin * 2;
  const dateColW = 92;
  const slotColW = slots.length > 0 ? (tableWidth - dateColW) / slots.length : tableWidth - dateColW;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let pageNum = 1;

  const drawPageChrome = (p: typeof page, num: number) => {
    p.drawRectangle({ x: 0, y: pageHeight - 92, width: pageWidth, height: 92, color: navy });
    p.drawText("ROYAL BHUTAN", {
      x: margin,
      y: pageHeight - 38,
      size: 21,
      font: fontBold,
      color: white,
    });
    p.drawText(`MONTHLY RESULT CHART — ${monthLabel.toUpperCase()} ${year}`, {
      x: margin,
      y: pageHeight - 57,
      size: 10,
      font: fontBold,
      color: rgb(0.84, 0.89, 0.96),
    });
    p.drawText(
      `Prize Pool: 5D ${PRIZE_TIERS[0].pdfAmount}  |  4D ${PRIZE_TIERS[1].pdfAmount}  |  3D ${PRIZE_TIERS[2].pdfAmount}  |  2D ${PRIZE_TIERS[3].pdfAmount}  |  1D ${PRIZE_TIERS[4].pdfAmount}`,
      {
        x: margin,
        y: pageHeight - 77,
        size: 7.8,
        font: fontRegular,
        color: white,
      }
    );

    p.drawLine({
      start: { x: margin, y: 44 },
      end: { x: pageWidth - margin, y: 44 },
      thickness: 0.6,
      color: border,
    });
    p.drawText(
      "Rolling 60-day chart (published draws only). Verify numbers against the official published document.",
      { x: margin, y: 30, size: 7.2, font: fontRegular, color: slate }
    );
    p.drawText(`Page ${num}`, {
      x: pageWidth - margin - 32,
      y: 30,
      size: 7.5,
      font: fontBold,
      color: slate,
    });
  };

  const drawTableHeader = (p: typeof page, topY: number) => {
    const hdrH = 26;
    p.drawRectangle({
      x: margin,
      y: topY - hdrH,
      width: tableWidth,
      height: hdrH,
      color: navy,
    });
    p.drawText("DATE", {
      x: margin + 10,
      y: topY - 16.5,
      size: 8.5,
      font: fontBold,
      color: white,
    });
    slots.forEach((slot, idx) => {
      const x = margin + dateColW + idx * slotColW;
      p.drawText(`${slot.label} (${slot.name})`, {
        x: x + 10,
        y: topY - 16.5,
        size: 8.2,
        font: fontBold,
        color: white,
      });
    });
    return topY - hdrH;
  };

  drawPageChrome(page, pageNum);
  let y = drawTableHeader(page, pageHeight - 108);

  if (nonEmptyRows.length === 0) {
    page.drawRectangle({
      x: margin,
      y: y - 42,
      width: tableWidth,
      height: 42,
      color: lightBg,
      borderColor: border,
      borderWidth: 0.5,
    });
    page.drawText("No published results available within the 60-day window for this month.", {
      x: margin + 12,
      y: y - 25,
      size: 9,
      font: fontRegular,
      color: slate,
    });
  } else {
    nonEmptyRows.forEach((row, rIdx) => {
      const rowH = 68;
      if (y - rowH < 58) {
        pageNum += 1;
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        drawPageChrome(page, pageNum);
        y = drawTableHeader(page, pageHeight - 108);
      }

      const bg = rIdx % 2 === 0 ? lightBg : white;
      page.drawRectangle({
        x: margin,
        y: y - rowH,
        width: tableWidth,
        height: rowH,
        color: bg,
        borderColor: border,
        borderWidth: 0.5,
      });

      // Date cell
      page.drawText(row.date, {
        x: margin + 10,
        y: y - 22,
        size: 8.8,
        font: fontBold,
        color: navy,
      });

      // Draw slot cells (all 5 prizes cleanly stacked)
      slots.forEach((slot, sIdx) => {
        const x = margin + dateColW + sIdx * slotColW;
        page.drawLine({
          start: { x, y },
          end: { x, y: y - rowH },
          thickness: 0.5,
          color: border,
        });

        const cell = row.slots[slot.id];
        if (!cell) {
          page.drawText("—", {
            x: x + slotColW / 2 - 4,
            y: y - rowH / 2 - 2,
            size: 10,
            font: fontRegular,
            color: slate,
          });
          return;
        }

        const allocs = derivePrizeAllocations(cell.winningNumber, cell.prizeNumbers);
        allocs.forEach((a, aIdx) => {
          const lineY = y - 14 - aIdx * 11.8;
          page.drawText(`${a.digits}D`, {
            x: x + 10,
            y: lineY,
            size: a.rank === 1 ? 8.2 : 7.5,
            font: fontBold,
            color: slate,
          });
          page.drawText(a.number, {
            x: x + 44,
            y: lineY,
            size: a.rank === 1 ? 9.5 : 8.2,
            font: a.rank === 1 ? fontBold : fontRegular,
            color: navy,
          });
        });
      });

      y -= rowH;
    });
  }

  return await pdfDoc.save();
}
