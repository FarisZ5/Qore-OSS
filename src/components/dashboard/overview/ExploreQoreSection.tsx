import React from 'react';
import { Library, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function ExploreQoreSection() {
  // Only show features not already present in Quick Actions.
  // Nutrition and Calculators are in Quick Actions — Exercise Library is the only unique feature.
  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold text-white/90">
        Explore QORE
      </h2>

      <div className="rounded-xl bg-[#0B0B0B] border border-white/[0.07] overflow-hidden">
        <Link
          to="/dashboard/library"
          className="px-3.5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#151515] transition-colors group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Library size={15} className="text-white/50 group-hover:text-white shrink-0 transition-colors" />
            <span className="text-xs font-medium text-white">
              Exercise Library
            </span>
          </div>
          <ArrowRight size={13} className="text-white/25 group-hover:text-white/60 shrink-0 transition-colors" />
        </Link>
      </div>
    </div>
  );
}
