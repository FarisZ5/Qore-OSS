import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ContinueWorkingItem } from './selectContinueWorkingItem';

interface ContinueWorkingPanelProps {
  item: ContinueWorkingItem | null;
}

export function ContinueWorkingPanel({ item }: ContinueWorkingPanelProps) {
  if (!item) {
    // Getting-started state for new users — single CTA
    return (
      <div className="p-5 sm:p-6 rounded-xl bg-[#0B0B0B] border border-white/[0.07] space-y-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono text-[#D5F602] uppercase tracking-wider font-semibold">
            GETTING STARTED
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-white">
            Create your first workout plan
          </h2>
          <p className="text-xs text-white/50 font-normal max-w-xl">
            Use the Create Workout button above to generate a plan with AI or build one manually.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <Link
            to="/dashboard/ai-generator"
            className="px-4 py-2 rounded-lg bg-[#D5F602] text-[#050505] font-semibold text-xs hover:bg-[#E5FF26] transition-colors flex items-center gap-1.5"
          >
            <Sparkles size={14} />
            <span>Create Plan</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-6 rounded-xl bg-[#0B0B0B] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <div className="text-[11px] font-mono text-[#D5F602] uppercase tracking-wider font-semibold">
          {item.meta}
        </div>
        <h2 className="text-base sm:text-lg font-semibold text-white">
          {item.title}
        </h2>
        <p className="text-xs text-white/50 font-normal">
          {item.subtitle}
        </p>
      </div>

      {/* Max two interactive elements: primary CTA + optional text link */}
      <div className="flex items-center gap-4 self-start sm:self-auto shrink-0">
        {item.tertiaryActionLabel && item.tertiaryActionRoute && (
          <Link
            to={item.tertiaryActionRoute}
            className="text-xs text-white/40 hover:text-white/70 transition-colors underline underline-offset-2 hidden sm:inline"
          >
            {item.tertiaryActionLabel}
          </Link>
        )}
        <Link
          to={item.primaryActionRoute}
          className="px-4 py-2 rounded-lg bg-[#D5F602] text-[#050505] font-semibold text-xs hover:bg-[#E5FF26] transition-colors flex items-center gap-1.5"
        >
          <span>{item.primaryActionLabel}</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
