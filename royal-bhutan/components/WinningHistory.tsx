"use client";

import { useEffect, useState, useCallback } from "react";
import { CalendarDays, X } from "lucide-react";
import type { DrawSlot, EnrichedLotteryResult } from "@/lib/types";
import { PRIZE_TIERS, derivePrizeAllocations } from "@/lib/prizes";
import { formatShortDate, getTodayYMD, shiftYMD } from "@/lib/utils";
import { PDFDownloadButton } from "./PDFDownloadButton";
import { EmptyState, ErrorState, LoadingState } from "./StateViews";

export function WinningHistory({ pageSize = 25 }: { pageSize?: number }) {
  const today = getTodayYMD();
  const minDate = shiftYMD(today, -59);
  const [dateFilter, setDateFilter] = useState("");
  const [drawSlotId, setDrawSlotId] = useState("ALL");
  const [offset, setOffset] = useState(0);

  const [results, setResults] = useState<EnrichedLotteryResult[]>([]);
  const [total, setTotal] = useState(0);
  const [draws, setDraws] = useState<DrawSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        limit: String(pageSize),
        offset: String(offset),
      });
      if (dateFilter) qs.set("date", dateFilter);
      if (drawSlotId !== "ALL") qs.set("drawSlotId", drawSlotId);

      const res = await fetch(`/api/results?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load history.");
      }

      setResults(data.results || []);
      setTotal(data.total || 0);
      setDraws(data.draws || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not load history.");
    } finally {
      setLoading(false);
    }
  }, [pageSize, offset, dateFilter, drawSlotId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const hasFilters = Boolean(dateFilter || drawSlotId !== "ALL");
  const clearFilters = () => {
    setDateFilter("");
    setDrawSlotId("ALL");
    setOffset(0);
  };

  return (
    <section className="space-y-4 w-full">
      {/* Clean White & Navy Date + Draw Filter Bar */}
      <div className="rb-panel rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap">
          <label className="rb-input flex items-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium sm:w-48">
            <CalendarDays className="w-4 h-4 text-rb-navy shrink-0" />
            <input
              type="date"
              value={dateFilter}
              min={minDate}
              max={today}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setOffset(0);
              }}
              aria-label="Filter by date"
              className="bg-transparent outline-none text-rb-ink w-full"
            />
          </label>

          <select
            value={drawSlotId}
            onChange={(e) => {
              setDrawSlotId(e.target.value);
              setOffset(0);
            }}
            aria-label="Filter by draw timing"
            className="rb-input rounded-lg font-medium text-xs sm:text-sm px-3 py-2 outline-none sm:w-48"
          >
            <option value="ALL">All Draws (10 AM, 2 PM, 5 PM)</option>
            {draws.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label} ({d.name})
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-rb-royal-soft hover:bg-slate-200 text-rb-navy text-xs font-semibold transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>

        <span className="text-xs font-medium text-rb-muted">
          Last 60 days ({formatShortDate(minDate)} – {formatShortDate(today)})
        </span>
      </div>

      {/* Prize Pool Reference Strip */}
      <div className="rb-panel rounded-xl px-4 py-2.5 flex items-center justify-center flex-wrap gap-x-5 gap-y-1.5 text-xs">
        {PRIZE_TIERS.map((tier) => (
          <span key={tier.rank} className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-rb-navy">{tier.label} ({tier.digits}D):</span>
            <span className="font-bold text-rb-royal">{tier.amount}</span>
          </span>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading results..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadHistory} />
      ) : results.length === 0 ? (
        <EmptyState
          title="No published results found"
          description="Only published draws within the last 60 days are displayed here."
        />
      ) : (
        <div className="rb-panel rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#0b1f4d]/90 text-white text-xs uppercase tracking-wider">
                  <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Date</th>
                  <th className="text-left px-3 py-3 font-semibold whitespace-nowrap">Draw</th>
                  {PRIZE_TIERS.map((tier) => (
                    <th
                      key={tier.rank}
                      className="text-center px-3 py-3 font-semibold whitespace-nowrap"
                    >
                      <div>{tier.digits} Digit</div>
                      <div className="text-[11px] font-normal text-slate-200 normal-case">
                        {tier.amount}
                      </div>
                    </th>
                  ))}
                  <th className="text-right px-4 py-3 font-semibold whitespace-nowrap">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {results.map((r, idx) => {
                  const allocations = derivePrizeAllocations(r.winningNumber, r.prizeNumbers);
                  return (
                    <tr
                      key={r.id}
                      className={idx % 2 === 0 ? "bg-[#fffaf0]/[0.52] hover:bg-[#fffaf0]/80" : "bg-white/[0.38] hover:bg-[#fffaf0]/80"}
                    >
                      <td className="px-4 py-3 text-xs sm:text-sm font-semibold text-rb-navy whitespace-nowrap">
                        <div>{formatShortDate(r.resultDate)}</div>
                        {r.drawNumber && (
                          <div className="text-[11px] font-normal text-rb-muted">
                            #{r.drawNumber}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-xs sm:text-sm font-semibold text-rb-royal whitespace-nowrap">
                        {r.drawTimeLabel}
                      </td>
                      {allocations.map((tier) => (
                        <td
                          key={tier.rank}
                          className={`px-3 py-3 text-center tabular-nums whitespace-nowrap ${
                            tier.rank === 1
                              ? "font-bold text-base text-rb-navy tracking-[0.1em]"
                              : "font-semibold text-sm text-slate-700 tracking-[0.08em]"
                          }`}
                        >
                          {tier.number}
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <PDFDownloadButton
                          url={r.officialPdf ? r.officialPdf.url : r.summaryPdfUrl}
                          label={r.officialPdf ? "Official" : "PDF"}
                          documentType={
                            r.officialPdf
                              ? "official_upload"
                              : "website_generated_summary"
                          }
                          variant="compact"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {total > pageSize && (
            <div className="px-4 py-3 border-t border-slate-200/80 bg-white/60 flex items-center justify-between text-xs text-rb-muted">
              <span>
                Showing {offset + 1}–{Math.min(offset + pageSize, total)} of {total}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - pageSize))}
                  className="px-3 py-1.5 rounded-lg border border-rb-border bg-white hover:bg-rb-royal-soft text-rb-navy font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={offset + pageSize >= total}
                  onClick={() => setOffset(offset + pageSize)}
                  className="px-3 py-1.5 rounded-lg border border-rb-border bg-white hover:bg-rb-royal-soft text-rb-navy font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
