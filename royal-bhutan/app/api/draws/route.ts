import { NextResponse } from "next/server";
import { listDrawSlots, loadSnapshot } from "@/lib/excel-db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("all") === "true";
    const [draws, snap] = await Promise.all([
      listDrawSlots(!includeInactive),
      loadSnapshot(),
    ]);
    return NextResponse.json(
      {
        success: true,
        draws,
        sourceInfo: snap.sourceInfo,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("GET /api/draws error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load draw schedule from Excel sheet." },
      { status: 500 }
    );
  }
}
