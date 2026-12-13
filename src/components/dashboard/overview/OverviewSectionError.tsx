import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface OverviewSectionErrorProps {
  message: string;
  onRetry?: () => void;
}

export function OverviewSectionError({ message, onRetry }: OverviewSectionErrorProps) {
  return (
    <div className="p-4 rounded-xl bg-red-500/[0.04] border border-red-500/20 flex items-center justify-between gap-3 text-xs text-red-300">
      <div className="flex items-center gap-2">
        <AlertCircle size={15} className="shrink-0 text-red-400" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-2.5 py-1 rounded bg-red-500/15 hover:bg-red-500/25 text-red-200 transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <RefreshCw size={12} />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
