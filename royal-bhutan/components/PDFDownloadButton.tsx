"use client";

import { useState } from "react";
import { FileDown, FileText, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface PDFDownloadButtonProps {
  url: string;
  label: string;
  documentType: "official_upload" | "website_generated_summary";
  filename?: string;
  variant?: "solid" | "outline" | "compact";
  className?: string;
}

export function PDFDownloadButton({
  url,
  label,
  documentType,
  filename,
  variant = "solid",
  className,
}: PDFDownloadButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    setError(null);
    setDownloading(true);
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        const maybeJson = await res.json().catch(() => null);
        throw new Error(maybeJson?.error || `Download failed (HTTP ${res.status}).`);
      }

      const blob = await res.blob();
      const disp = res.headers.get("Content-Disposition") || "";
      const match = disp.match(/filename="([^"]+)"/i);
      const resolvedName = match?.[1] || filename || "royal-bhutan-result.pdf";

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = resolvedName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not download PDF.");
    } finally {
      setDownloading(false);
    }
  };

  const Icon = downloading
    ? Loader2
    : documentType === "official_upload"
    ? FileText
    : FileDown;

  return (
    <div className={cn("inline-flex flex-col items-start gap-1", className)}>
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        title={
          documentType === "official_upload"
            ? "Download official result PDF"
            : "Download PDF document"
        }
        className={cn(
          "inline-flex items-center justify-center gap-1.5 font-semibold rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap",
          variant === "solid" &&
            "bg-[#0b1f4d]/90 hover:bg-[#17377a] text-white px-4 py-2 text-xs shadow-sm",
          variant === "outline" &&
            "border border-[#0b1f4d]/70 bg-white/80 hover:bg-rb-royal-soft text-rb-navy px-3.5 py-2 text-xs",
          variant === "compact" &&
            "border border-[#0b1f4d]/70 bg-white/80 hover:bg-[#0b1f4d] hover:text-white text-rb-navy px-2.5 py-1.5 text-[11px]"
        )}
      >
        <Icon
          className={cn("w-3.5 h-3.5 shrink-0", downloading && "animate-spin")}
          aria-hidden="true"
        />
        <span>{downloading ? "Preparing..." : label}</span>
      </button>
      {error && (
        <span className="inline-flex items-center gap-1 text-[11px] text-red-700 font-medium">
          <AlertCircle className="w-3 h-3 shrink-0" />
          {error}
        </span>
      )}
    </div>
  );
}
