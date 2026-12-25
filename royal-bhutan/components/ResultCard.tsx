"use client";

import { useState } from "react";
import { Check, Printer, Share2 } from "lucide-react";
import type { EnrichedLotteryResult } from "@/lib/types";
import { PRIZE_TIERS, derivePrizeAllocations } from "@/lib/prizes";

interface ResultCardProps {
  result?: EnrichedLotteryResult | null;
  fallbackDate?: string; // YYYY-MM-DD
  fallbackTime?: string; // e.g., "2 PM"
  fallbackDrawNumber?: string | null;
  highlighted?: boolean;
  featured?: boolean;
}

function toDMY(ymd: string): string {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : ymd;
}

function placeholderFor(digits: number): string {
  return Array(digits).fill("—").join(" ");
}

function ordinalLabel(rank: number): string {
  if (rank === 1) return "1st Prize";
  if (rank === 2) return "2nd Prize";
  if (rank === 3) return "3rd Prize";
  return `${rank}th Prize`;
}

export function ResultCard({
  result,
  fallbackDate = "",
  fallbackTime = "",
  fallbackDrawNumber = null,
  highlighted = false,
  featured = false,
}: ResultCardProps) {
  const [copied, setCopied] = useState(false);

  const isPublished = Boolean(result?.winningNumber);
  const drawTime = result?.drawTimeLabel || fallbackTime;
  const drawDateYMD = result?.resultDate || fallbackDate;
  const drawDateDMY = toDMY(drawDateYMD);
  const drawNumber = result?.drawNumber || fallbackDrawNumber;

  const allocations = result?.winningNumber
    ? derivePrizeAllocations(result.winningNumber, result.prizeNumbers)
    : [];

  const handleShare = async () => {
    const lines = PRIZE_TIERS.map((tier) => {
      const match = allocations.find((a) => a.rank === tier.rank);
      const val = match ? match.number : placeholderFor(tier.digits);
      return `${ordinalLabel(tier.rank)} (${tier.pdfAmount}): ${val}`;
    });
    const text = [
      `ROYAL BHUTAN — ${drawTime}`,
      `${drawNumber ? `Draw No: #${drawNumber} | ` : ""}Draw Date: ${drawDateDMY}`,
      "",
      ...lines,
    ].join("\n");

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `Royal Bhutan ${drawTime} Result`, text });
        return;
      } catch {
        // user cancelled — fall through to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // ignore clipboard permission errors
      }
    }
  };

  return (
    <article
      className={`rb-panel rounded-xl overflow-hidden transition-shadow ${
        highlighted ? "ring-2 ring-rb-navy" : ""
      } ${featured ? "max-w-xl mx-auto" : ""}`}
    >
      {/* Navy Blue Header */}
      <div
        className={`bg-[#0b1f4d]/90 text-white flex items-center justify-between gap-3 ${
          featured ? "px-6 sm:px-7 py-4" : "px-5 py-3.5"
        }`}
      >
        <h2 className="font-heading font-bold text-lg sm:text-xl tracking-wide">
          ROYAL BHUTAN
        </h2>
        {drawTime && (
          <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-md bg-white/15 border border-white/20">
            {drawTime}
          </span>
        )}
      </div>

      {/* White Body */}
      <div className={featured ? "p-6 sm:p-7" : "p-5"}>
        {/* Metadata row: Draw No & Draw Date */}
        <div className="pb-3.5 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap text-xs sm:text-sm">
          <div>
            <span className="text-rb-muted font-medium">Draw No:</span>{" "}
            <strong className="text-rb-navy font-bold">
              {drawNumber ? `#${drawNumber.replace(/^#/, "")}` : "—"}
            </strong>
          </div>
          <div>
            <span className="text-rb-muted font-medium">Draw Date:</span>{" "}
            <strong className="text-rb-navy font-bold">{drawDateDMY || "—"}</strong>
          </div>
        </div>

        {/* Clean 5-Tier Prize List */}
        <ul className="divide-y divide-slate-200 my-1">
          {PRIZE_TIERS.map((tier) => {
            const match = allocations.find((a) => a.rank === tier.rank);
            const value = match ? match.number : placeholderFor(tier.digits);

            return (
              <li
                key={tier.rank}
                className={`flex items-center justify-between gap-3 py-3 sm:py-3.5 px-2 ${
                  tier.rank === 1 ? "bg-[#0b1f4d]/[0.07] rounded-lg my-1" : ""
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                  <span
                    className={`font-semibold text-rb-navy ${
                      tier.rank === 1 ? "text-sm sm:text-base font-bold" : "text-xs sm:text-sm"
                    }`}
                  >
                    {ordinalLabel(tier.rank)}
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-rb-muted">
                    {tier.amount} ({tier.digits} Digit)
                  </span>
                </div>
                <span
                  className={`tabular-nums text-right ${
                    !isPublished
                      ? "text-base sm:text-lg font-medium text-slate-400 tracking-[0.14em]"
                      : tier.rank === 1
                      ? "text-2xl sm:text-3xl font-bold text-rb-navy tracking-[0.16em]"
                      : "text-lg sm:text-xl font-bold text-rb-royal tracking-[0.14em]"
                  }`}
                >
                  {value}
                </span>
              </li>
            );
          })}
        </ul>

        {/* Prompt helper line when draw is awaiting announcement */}
        {!isPublished && (
          <p className="text-xs text-rb-muted text-center pt-3 pb-1">
            Results for {drawTime || "this draw"} will appear here promptly when announced.
          </p>
        )}

        {/* Bottom Actions: Print result & Share result */}
        <div className="mt-3 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-rb-navy hover:text-rb-royal transition-colors print:hidden"
          >
            <Printer className="w-4 h-4" />
            <span>Print result</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-rb-navy hover:text-rb-royal transition-colors print:hidden"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-rb-navy" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>Share result</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
