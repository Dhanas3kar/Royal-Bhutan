"use client";

import { useEffect, useState, useCallback } from "react";
import type { DrawSlot, EnrichedLotteryResult } from "@/lib/types";
import { formatLongDate } from "@/lib/utils";
import { DrawTimeTabs } from "./DrawTimeTabs";
import { ResultList } from "./ResultList";
import { ErrorState } from "./StateViews";

interface HomeClientProps {
  initialDate: string;
  initialDraws: DrawSlot[];
  initialResults: EnrichedLotteryResult[];
}

export function HomeClient({
  initialDate,
  initialDraws,
  initialResults,
}: HomeClientProps) {
  const [draws, setDraws] = useState<DrawSlot[]>(initialDraws);
  const [selectedDrawId, setSelectedDrawId] = useState<string>(
    initialDraws[0]?.id || ""
  );
  const [results, setResults] = useState<EnrichedLotteryResult[]>(initialResults);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchToday = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/results?date=${encodeURIComponent(initialDate)}&limit=200&_t=${Date.now()}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Failed to load today's results.");
        }
        setResults(data.results || []);
        const nextDraws: DrawSlot[] = data.draws || [];
        setDraws(nextDraws);
        setSelectedDrawId((prev) =>
          nextDraws.some((d) => d.id === prev) ? prev : nextDraws[0]?.id || ""
        );
      } catch (err: unknown) {
        if (showSpinner) {
          setError(err instanceof Error ? err.message : "Network error loading results.");
        }
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [initialDate]
  );

  // Live auto-sync every 5 seconds while tab is visible (Google Sheet / Excel)
  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      fetchToday(false);
    }, 5000);
    const onVisible = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        fetchToday(false);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetchToday]);

  const activeSlot = draws.find((d) => d.id === selectedDrawId) || draws[0] || null;
  const activeResults = activeSlot
    ? results.filter((r) => r.drawSlotId === activeSlot.id)
    : results;

  return (
    <div className="space-y-5 sm:space-y-6 max-w-5xl mx-auto">
      {/* Centered date pill + Draw Tabs aligned with Header & HeroNav */}
      <div className="flex flex-col items-center gap-3 text-center">
        <p className="inline-flex items-center px-4 py-1.5 rounded-full bg-[#fffaf0]/[0.76] backdrop-blur-[3px] border border-white/75 shadow-sm text-xs font-semibold uppercase tracking-[0.12em] text-rb-navy">
          {formatLongDate(initialDate)}
        </p>
        <DrawTimeTabs
          draws={draws}
          selectedDrawId={selectedDrawId}
          onSelectDraw={setSelectedDrawId}
        />
      </div>

      {/* Today's 5-Digit Result Cards */}
      {error ? (
        <div className="max-w-lg mx-auto">
          <ErrorState message={error} onRetry={() => fetchToday(true)} />
        </div>
      ) : (
        <ResultList
          results={activeResults}
          loading={loading}
          fallbackDate={initialDate}
          fallbackTime={activeSlot ? activeSlot.label : ""}
        />
      )}
    </div>
  );
}
