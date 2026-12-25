import { NextRequest, NextResponse } from "next/server";
import { listDrawSlots, queryResults } from "@/lib/excel-db";
import { generateSummaryPdfBuffer } from "@/lib/pdf";
import { ISO_DATE_REGEX } from "@/lib/validation";
import { safeFilename } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date")?.trim() || "";
    const drawSlotId = searchParams.get("drawSlotId")?.trim() || undefined;

    if (!ISO_DATE_REGEX.test(date)) {
      return NextResponse.json(
        { success: false, error: "Valid date (YYYY-MM-DD) is required." },
        { status: 400 }
      );
    }

    const slots = await listDrawSlots(false);
    const selectedSlot =
      drawSlotId && drawSlotId !== "ALL"
        ? slots.find((s) => s.id === drawSlotId) || null
        : null;

    const { results } = await queryResults({
      date,
      drawSlotId: selectedSlot ? selectedSlot.id : undefined,
      limit: 500,
    });

    const pdfBytes = await generateSummaryPdfBuffer({
      date,
      drawSlot: selectedSlot,
      results,
    });

    const slotTag = selectedSlot
      ? `_${safeFilename(selectedSlot.label)}`
      : "_ALL";
    const filename = `RoyalBhutan_${date}${slotTag}_website-summary.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBytes.byteLength),
        "X-Document-Type": "website_generated_summary",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/pdfs/summary error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to generate summary PDF." },
      { status: 500 }
    );
  }
}
