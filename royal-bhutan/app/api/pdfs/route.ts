import { NextRequest, NextResponse } from "next/server";
import { loadSnapshot, queryResults, scanOfficialPdfs } from "@/lib/excel-db";
import { ISO_DATE_REGEX } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date")?.trim() || undefined;
    const drawSlotId = searchParams.get("drawSlotId")?.trim() || undefined;

    if (date && !ISO_DATE_REGEX.test(date)) {
      return NextResponse.json(
        { success: false, error: "date must be YYYY-MM-DD." },
        { status: 400 }
      );
    }

    const snap = await loadSnapshot();
    const officialDocs = scanOfficialPdfs(snap.drawSlots).filter((doc) => {
      if (date && doc.resultDate !== date) return false;
      if (drawSlotId && drawSlotId !== "ALL" && doc.drawSlotId !== drawSlotId && doc.drawSlotId !== "ALL") {
        return false;
      }
      return true;
    });

    const resultData = await queryResults({ date, drawSlotId, limit: 500 });
    const summaryMap = new Map<
      string,
      {
        resultDate: string;
        drawSlotId: string;
        drawTimeLabel: string;
        recordCount: number;
        summaryPdfUrl: string;
      }
    >();

    for (const r of resultData.results) {
      const key = `${r.resultDate}|${r.drawSlotId}`;
      const existing = summaryMap.get(key);
      if (existing) {
        existing.recordCount += 1;
      } else {
        summaryMap.set(key, {
          resultDate: r.resultDate,
          drawSlotId: r.drawSlotId,
          drawTimeLabel: r.drawTimeLabel,
          recordCount: 1,
          summaryPdfUrl: `/api/pdfs/summary?date=${encodeURIComponent(
            r.resultDate
          )}&drawSlotId=${encodeURIComponent(r.drawSlotId)}`,
        });
      }
    }

    return NextResponse.json(
      {
        success: true,
        officialDocuments: officialDocs,
        summaryDocuments: Array.from(summaryMap.values()),
        availableDates: resultData.availableDates,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("GET /api/pdfs error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load PDF documents." },
      { status: 500 }
    );
  }
}
