"use client";

import { useEffect, useState, useCallback } from "react";
import { BarChart3 } from "lucide-react";
import type { DrawSlot, MonthlyChartRow } from "@/lib/types";
import { PRIZE_TIERS, derivePrizeAllocations } from "@/lib/prizes";
import { MONTH_NAMES, formatShortDate, getTodayYMD, shiftYMD } from "@/lib/utils";
import { PDFDownloadButton } from "./PDFDownloadButton";
import { EmptyState, ErrorState, LoadingState } from "./StateViews";

export function MonthlyChart() {
  const today = getTodayYMD();
  const minDate = shiftYMD(today, -59);

  // Determine the valid months within the rolling 60-day window
  const validMonths: Array<{ year: number; month: number; label: string }> = [];
  const seenMonth = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const ymd = shiftYMD(today, -i);
    const y = Number(ymd.slice(0, 4));
    const m = Number(ymd.slice(5, 7));
    const key = `${y}-${m}`;
    if (!seenMonth.has(key)) {
      seenMonth.add(key);
      validMonths.push({ year: y, month: m, label: `${MONTH_NAMES[m - 1]} ${y}` });
    }
  }

  const [selectedPeriod, setSelectedPeriod] = useState(
    `${validMonths[0].year}-${validMonths[0].month}`
  );
  const [year, month] = selectedPeriod.split("-").map(Number);

  const [slots, setSlots] = useState<DrawSlot[]>([]);
  const [rows, setRows] = useState<MonthlyChartRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadChart = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        year: String(year),
        month: String(month),
        drawSlotId: "ALL",
      });
      const res = await fetch(`/api/results/chart?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load monthly chart.");
      }
      setSlots(data.slots || []);
      setRows(data.rows || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not load chart.");
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadChart();
  }, [loadChart]);

  // Always: ALL draws, ALL 5 prizes, NO empty rows, strictly within 60-day window
  const nonEmptyRows = rows.filter(
    (r) =>
      r.date >= minDate &&
      r.date <= today &&
      Object.values(r.slots).some(Boolean)
  );

  const pdfUrl = `/api/pdfs/chart?year=${year}&month=${month}`;
  const pdfFilename = `RoyalBhutan_Chart_${year}-${String(month).padStart(2, "0")}.pdf`;

  return (
    <section className="space-y-4">
      {/* Formal White & Navy Header Bar: Month Selector + 60-Day Note + Download PDF */}
      <div className="rb-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="w-9 h-9 rounded-lg bg-rb-navy text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-base sm:text-lg text-rb-navy leading-tight">
              Monthly Result Chart
            </h1>
            <p className="text-xs text-rb-muted">
              All draws · All 5 prizes · Rolling 60-day archive ({formatShortDate(minDate)} – {formatShortDate(today)})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            aria-label="Select month"
            className="rb-input rounded-lg font-semibold text-xs sm:text-sm px-3 py-2 outline-none"
          >
            {validMonths.map((vm) => (
              <option key={`${vm.year}-${vm.month}`} value={`${vm.year}-${vm.month}`}>
                {vm.label}
              </option>
            ))}
          </select>

          <PDFDownloadButton
            url={pdfUrl}
            label="Download PDF"
            documentType="website_generated_summary"
            filename={pdfFilename}
            variant="solid"
          />
        </div>
      </div>

      {/* Prize Pool Legend */}
      <div className="rb-panel rounded-xl px-4 py-2.5 flex items-center justify-center flex-wrap gap-x-5 gap-y-1.5 text-xs">
        {PRIZE_TIERS.map((tier) => (
          <span key={tier.rank} className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-rb-navy">{tier.label} ({tier.digits}D):</span>
            <span className="font-bold text-rb-royal">{tier.amount}</span>
          </span>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading monthly chart..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadChart} />
      ) : nonEmptyRows.length === 0 ? (
        <EmptyState
          title={`No published records for ${MONTH_NAMES[month - 1]} ${year}`}
          description="Only published draws within the last 60 days are listed in the chart."
        />
      ) : (
        <div className="rb-panel rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#0b1f4d]/90 text-white">
                  <th className="sticky left-0 z-10 bg-[#0b1f4d]/[0.92] backdrop-blur-sm text-left px-4 py-3.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap border-r border-white/20 min-w-[122px]">
                    Date
                  </th>
                  {slots.map((s) => (
                    <th
                      key={s.id}
                      className="text-center px-5 py-3.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap border-r last:border-r-0 border-white/20 min-w-[172px]"
                    >
                      <div className="text-sm font-bold">{s.label}</div>
                      <div className="text-[11px] font-normal text-slate-200 normal-case mt-0.5">
                        {s.name}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {nonEmptyRows.map((row, rIdx) => {
                  const rowBg = rIdx % 2 === 0 ? "bg-[#fffaf0]/[0.52]" : "bg-white/[0.38]";
                  const stickyBg = rIdx % 2 === 0 ? "bg-[#fffaf0]/[0.82]" : "bg-white/[0.78]";
                  return (
                    <tr key={row.date} className={rowBg}>
                      <td
                        className={`sticky left-0 z-10 ${stickyBg} backdrop-blur-sm px-4 py-4 text-xs sm:text-sm font-bold text-rb-navy whitespace-nowrap border-r border-slate-200/80 align-top`}
                      >
                        {formatShortDate(row.date)}
                      </td>
                      {slots.map((s) => {
                        const cell = row.slots[s.id];
                        if (!cell) {
                          return (
                            <td
                              key={s.id}
                              className="px-5 py-4 text-center align-middle border-r last:border-r-0 border-slate-200 text-slate-400"
                            >
                              —
                            </td>
                          );
                        }

                        const allocs = derivePrizeAllocations(
                          cell.winningNumber,
                          cell.prizeNumbers
                        );
                        return (
                          <td
                            key={s.id}
                            className="px-5 py-3.5 align-top border-r last:border-r-0 border-slate-200"
                          >
                            <ul className="space-y-1 max-w-[136px] mx-auto">
                              {allocs.map((a) => (
                                <li
                                  key={a.rank}
                                  className={`flex items-center justify-between gap-3 ${
                                    a.rank === 1
                                      ? "pb-1 mb-1 border-b border-slate-200"
                                      : ""
                                  }`}
                                >
                                  <span
                                    className={
                                      a.rank === 1
                                        ? "text-xs font-bold text-rb-navy"
                                        : "text-xs font-medium text-rb-muted"
                                    }
                                  >
                                    {a.digits}D
                                  </span>
                                  <span
                                    className={`tabular-nums ${
                                      a.rank === 1
                                        ? "text-base font-bold text-rb-navy tracking-[0.1em]"
                                        : "text-xs font-semibold text-slate-700 tracking-[0.08em]"
                                    }`}
                                  >
                                    {a.number}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
