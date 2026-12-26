"use client";

import { Clock3 } from "lucide-react";
import type { DrawSlot } from "@/lib/types";
import { cn } from "@/lib/utils";

interface DrawTimeTabsProps {
  draws: DrawSlot[];
  selectedDrawId: string;
  onSelectDraw: (id: string) => void;
  includeAll?: boolean;
}

export function DrawTimeTabs({
  draws,
  selectedDrawId,
  onSelectDraw,
  includeAll = false,
}: DrawTimeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Draw timing selector"
      className="flex items-center justify-center gap-2 flex-wrap"
    >
      {includeAll && (
        <button
          type="button"
          role="tab"
          aria-selected={selectedDrawId === "ALL"}
          onClick={() => onSelectDraw("ALL")}
          className={cn(
            "shrink-0 px-4 py-2 rounded-lg text-sm font-semibold border transition-colors",
            selectedDrawId === "ALL"
              ? "bg-rb-navy text-white border-rb-navy shadow-sm"
              : "bg-white text-rb-navy border-rb-border hover:bg-rb-royal-soft"
          )}
        >
          All Draws
        </button>
      )}
      {draws.map((slot) => {
        const active = selectedDrawId === slot.id;

        return (
          <button
            key={slot.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectDraw(slot.id)}
            className={cn(
              "shrink-0 flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-lg border font-semibold text-sm transition-colors whitespace-nowrap backdrop-blur-[3px]",
              active
                ? "bg-[#0b1f4d]/[0.92] text-white border-[#0b1f4d] shadow-nav"
                : "bg-[#fffaf0]/[0.74] text-rb-navy border-white/75 hover:bg-[#fffaf0]/[0.92]"
            )}
          >
            <Clock3 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{slot.label}</span>
          </button>
        );
      })}
    </div>
  );
}
