"use client";

import type { EnrichedLotteryResult } from "@/lib/types";
import { ResultCard } from "./ResultCard";
import { ResultCardSkeleton } from "./StateViews";

interface ResultListProps {
  results: EnrichedLotteryResult[];
  loading?: boolean;
  fallbackDate?: string;
  fallbackTime?: string;
  highlightNumber?: string;
}

export function ResultList({
  results,
  loading = false,
  fallbackDate = "",
  fallbackTime = "",
  highlightNumber,
}: ResultListProps) {
  if (loading) return <ResultCardSkeleton />;

  // When not yet announced, render the exact same clean Royal Bhutan box with "—" placeholders
  if (results.length === 0) {
    return (
      <ResultCard
        result={null}
        fallbackDate={fallbackDate}
        fallbackTime={fallbackTime}
        featured
      />
    );
  }

  // Single result → centered featured box
  if (results.length === 1) {
    return (
      <ResultCard
        result={results[0]}
        featured
        highlighted={
          Boolean(highlightNumber) && results[0].winningNumber === highlightNumber
        }
      />
    );
  }

  // Two results → centered 2-column grid
  if (results.length === 2) {
    return (
      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
        {results.map((result) => (
          <ResultCard
            key={result.id}
            result={result}
            highlighted={
              Boolean(highlightNumber) && result.winningNumber === highlightNumber
            }
          />
        ))}
      </div>
    );
  }

  // Three or more → 3-column grid
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {results.map((result) => (
        <ResultCard
          key={result.id}
          result={result}
          highlighted={
            Boolean(highlightNumber) && result.winningNumber === highlightNumber
          }
        />
      ))}
    </div>
  );
}
