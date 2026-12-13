import React from 'react';
import { AlertCircle, AlertTriangle, Info, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardAttentionItem } from './buildDashboardAttentionItems';

interface NeedsAttentionSectionProps {
  items: DashboardAttentionItem[];
  excludeId?: string | null;
}

export function NeedsAttentionSection({ items, excludeId }: NeedsAttentionSectionProps) {
  // Filter out any item already featured in the primary workspace panel
  const displayItems = excludeId ? items.filter((item) => item.id !== excludeId) : items;

  // Hide entire section when nothing needs attention
  if (displayItems.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold text-white/90">
        Needs attention
      </h2>

      <div className="space-y-2">
        {displayItems.map((item) => {
          const isCritical = item.severity === 'critical';
          const isWarning = item.severity === 'warning';

          return (
            <div
              key={item.id}
              className={`px-4 py-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                isCritical
                  ? 'bg-red-500/[0.04] border-red-500/25'
                  : isWarning
                  ? 'bg-amber-500/[0.04] border-amber-500/20'
                  : 'bg-[#0B0B0B] border-white/[0.07]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {isCritical ? (
                  <AlertCircle size={15} className="text-red-400 shrink-0" />
                ) : isWarning ? (
                  <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                ) : (
                  <Info size={15} className="text-white/50 shrink-0" />
                )}
                <div className="min-w-0">
                  <h3 className="text-xs font-semibold text-white">{item.title}</h3>
                  <p className="text-[11px] text-white/50 font-normal mt-0.5 leading-relaxed truncate">
                    {item.description}
                  </p>
                </div>
              </div>

              <Link
                to={item.actionRoute}
                className={`text-xs font-semibold shrink-0 flex items-center gap-1 transition-colors ${
                  isCritical
                    ? 'text-red-300 hover:text-red-200'
                    : isWarning
                    ? 'text-amber-300 hover:text-amber-200'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <span>{item.actionLabel}</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
