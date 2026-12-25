import { NextRequest, NextResponse } from "next/server";
import { buildMonthlyChart } from "@/lib/excel-db";
import { generateMonthlyChartPdfBuffer } from "@/lib/pdf";
import { MONTH_NAMES, getTodayYMD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const today = getTodayYMD();
    const year = Number(searchParams.get("year") || today.slice(0, 4));
    const month = Number(searchParams.get("month") || today.slice(5, 7));

    if (Number.isNaN(year) || year < 2000 || year > 2100) {
      return NextResponse.json(
        { success: false, error: "Invalid year." },
        { status: 400 }
      );
    }
    if (Number.isNaN(month) || month < 1 || month > 12) {
      return NextResponse.json(
        { success: false, error: "Month must be between 1 and 12." },
        { status: 400 }
      );
    }

    // Always include ALL draws and ALL 5 prizes within the rolling 60-day window
    const chart = await buildMonthlyChart(year, month, "ALL");
    const monthLabel = MONTH_NAMES[month - 1] || String(month);
    const pdfBytes = await generateMonthlyChartPdfBuffer({
      monthLabel,
      year,
      slots: chart.slots,
      rows: chart.rows,
    });

    const filename = `RoyalBhutan_Chart_${year}-${String(month).padStart(2, "0")}.pdf`;
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBytes.byteLength),
        "X-Document-Type": "website_generated_chart",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/pdfs/chart error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to generate chart PDF." },
      { status: 500 }
    );
  }
}
