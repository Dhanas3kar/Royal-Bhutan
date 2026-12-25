import { NextRequest, NextResponse } from "next/server";
import { buildMonthlyChart } from "@/lib/excel-db";
import { getTodayYMD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const today = getTodayYMD();
    const defaultYear = Number(today.slice(0, 4));
    const defaultMonth = Number(today.slice(5, 7));

    const year = Number(searchParams.get("year") || defaultYear);
    const month = Number(searchParams.get("month") || defaultMonth);
    const drawSlotId = searchParams.get("drawSlotId")?.trim() || "ALL";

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

    const chart = await buildMonthlyChart(year, month, drawSlotId);
    return NextResponse.json(
      { success: true, ...chart },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/results/chart error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to build monthly result chart." },
      { status: 500 }
    );
  }
}
