import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getOfficialPdfsDir } from "@/lib/excel-db";
import { safeFilename } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: { id: string } }
) {
  try {
    const rawName = decodeURIComponent(context.params.id || "").trim();
    const safeBase = path.basename(rawName);
    if (!safeBase || !safeBase.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { success: false, error: "Invalid PDF filename." },
        { status: 400 }
      );
    }

    const storageDir = path.resolve(getOfficialPdfsDir());
    const resolvedPath = path.resolve(storageDir, safeBase);
    if (!resolvedPath.startsWith(storageDir + path.sep)) {
      return NextResponse.json(
        { success: false, error: "Invalid file path." },
        { status: 400 }
      );
    }

    if (!fs.existsSync(resolvedPath)) {
      return NextResponse.json(
        { success: false, error: "Official PDF file not found." },
        { status: 404 }
      );
    }

    const bytes = fs.readFileSync(resolvedPath);
    if (bytes.length < 5 || bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return NextResponse.json(
        { success: false, error: "File is not a valid PDF document." },
        { status: 400 }
      );
    }

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeFilename(safeBase)}"`,
        "Content-Length": String(bytes.byteLength),
        "X-Document-Type": "official_upload",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err) {
    console.error("GET /api/pdfs/[id] error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to download PDF document." },
      { status: 500 }
    );
  }
}
