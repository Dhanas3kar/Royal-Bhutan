"use client";

import { AlertTriangle, Inbox, Loader2, RefreshCw } from "lucide-react";

export function LoadingState({ label = "Loading results..." }: { label?: string }) {
  return (
    <div
      role="status"
      className="rb-panel rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center"
    >
      <Loader2 className="w-6 h-6 text-rb-navy animate-spin" />
      <p className="text-sm font-semibold text-rb-navy">{label}</p>
    </div>
  );
}

export function ResultCardSkeleton() {
  return (
    <div className="max-w-xl mx-auto">
      <div className="rb-panel rounded-xl p-6 sm:p-8 animate-pulse space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200">
          <div className="h-6 w-36 rounded bg-slate-200" />
          <div className="h-5 w-16 rounded bg-slate-200" />
        </div>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-8 w-full rounded bg-slate-100" />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  title = "Unable to load results",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rb-panel rounded-xl border-l-4 border-l-rb-navy p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-rb-navy shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold text-sm text-rb-navy">{title}</h3>
          <p className="text-xs text-rb-muted mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rb-navy hover:bg-rb-royal text-white text-xs font-semibold shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rb-panel rounded-xl p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-2.5">
      <div className="w-11 h-11 rounded-full bg-rb-royal-soft flex items-center justify-center text-rb-navy">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="font-heading font-bold text-base text-rb-navy">{title}</h3>
      <p className="text-sm text-rb-muted max-w-md leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
