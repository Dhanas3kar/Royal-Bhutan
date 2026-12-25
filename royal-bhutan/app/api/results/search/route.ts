import { NextRequest, NextResponse } from "next/server";
import { queryResults } from "@/lib/excel-db";
import { validateSeries, validateWinningNumber } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawNumber = searchParams.get("number")?.trim() || "";
    const rawSeries = searchParams.get("series")?.trim() || "";
    const drawSlotId = searchParams.get("drawSlotId")?.trim() || undefined;

    if (!rawNumber && !rawSeries) {
      return NextResponse.json(
        {
          success: false,
          error: "Enter a 5-digit winning number or series code to search.",
        },
        { status: 400 }
      );
    }

    let validatedNumber: string | undefined;
    if (rawNumber) {
      const check = validateWinningNumber(rawNumber);
      if (!check.ok) {
        return NextResponse.json(
          { success: false, error: check.error },
          { status: 400 }
        );
      }
      validatedNumber = check.value;
    }

    let validatedSeries: string | undefined;
    if (rawSeries) {
      const check = validateSeries(rawSeries);
      if (!check.ok) {
        return NextResponse.json(
          { success: false, error: check.error },
          { status: 400 }
        );
      }
      validatedSeries = check.value;
    }

    const data = await queryResults({
      number: validatedNumber,
      series: validatedSeries,
      drawSlotId,
      limit: 200,
    });

    return NextResponse.json(
      {
        success: true,
        query: {
          number: validatedNumber || null,
          series: validatedSeries || null,
          drawSlotId: drawSlotId || null,
        },
        results: data.results,
        total: data.total,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/results/search error:", err);
    return NextResponse.json(
      { success: false, error: "Search failed." },
      { status: 500 }
    );
  }
}
