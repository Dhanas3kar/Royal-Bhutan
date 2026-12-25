import { NextRequest, NextResponse } from "next/server";
import { queryResults } from "@/lib/excel-db";
import { ISO_DATE_REGEX, FIVE_DIGIT_REGEX } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date")?.trim() || undefined;
    const from = searchParams.get("from")?.trim() || undefined;
    const to = searchParams.get("to")?.trim() || undefined;
    const drawSlotId = searchParams.get("drawSlotId")?.trim() || undefined;
    const series = searchParams.get("series")?.trim() || undefined;
    const number = searchParams.get("number")?.trim() || undefined;
    const monthParam = searchParams.get("month");
    const yearParam = searchParams.get("year");
    const limitParam = Number(searchParams.get("limit") || "100");
    const offsetParam = Number(searchParams.get("offset") || "0");

    if (date && !ISO_DATE_REGEX.test(date)) {
      return NextResponse.json(
        { success: false, error: "date must be formatted as YYYY-MM-DD." },
        { status: 400 }
      );
    }
    if (from && !ISO_DATE_REGEX.test(from)) {
      return NextResponse.json(
        { success: false, error: "from must be formatted as YYYY-MM-DD." },
        { status: 400 }
      );
    }
    if (to && !ISO_DATE_REGEX.test(to)) {
      return NextResponse.json(
        { success: false, error: "to must be formatted as YYYY-MM-DD." },
        { status: 400 }
      );
    }
    if (number && !FIVE_DIGIT_REGEX.test(number)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Search number must be strictly 5 numerical digits (0-9), preserving leading zeros.",
        },
        { status: 400 }
      );
    }

    const month = monthParam ? Number(monthParam) : undefined;
    const year = yearParam ? Number(yearParam) : undefined;
    if (month !== undefined && (Number.isNaN(month) || month < 1 || month > 12)) {
      return NextResponse.json(
        { success: false, error: "month must be between 1 and 12." },
        { status: 400 }
      );
    }
    if (year !== undefined && (Number.isNaN(year) || year < 2000 || year > 2100)) {
      return NextResponse.json(
        { success: false, error: "year must be between 2000 and 2100." },
        { status: 400 }
      );
    }

    const data = await queryResults({
      date,
      from,
      to,
      drawSlotId,
      month,
      year,
      series,
      number,
      limit: Math.min(Math.max(1, Number.isNaN(limitParam) ? 100 : limitParam), 500),
      offset: Math.max(0, Number.isNaN(offsetParam) ? 0 : offsetParam),
    });

    return NextResponse.json(
      { success: true, ...data },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("GET /api/results error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to read lottery results from Excel sheet." },
      { status: 500 }
    );
  }
}
