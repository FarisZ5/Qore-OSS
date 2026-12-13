import React from 'react';
import { Dumbbell, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardPlanItem } from '../../../hooks/useDashboardOverview';
import { formatRelativeTime } from '../../../utils/formatRelativeTime';

interface RecentWorkSectionProps {
  plans: DashboardPlanItem[];
}

export function RecentWorkSection({ plans }: RecentWorkSectionProps) {
  if (plans.length === 0) {
    // Hide section completely when empty to avoid empty cards
    return null;
  }

  const displayPlans = plans.slice(0, 5);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-white/90">
          Recently updated
        </h2>
        <Link
          to="/dashboard/builder"
          className="text-xs text-white/50 hover:text-white transition-colors flex items-center gap-1"
        >
          <span>View all</span>
          <ArrowRight size={12} />
        </Link>
      </div>

      <div className="rounded-xl bg-[#0B0B0B] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
        {displayPlans.map((plan) => (
          <Link
            key={plan.id}
            to="/dashboard/builder"
            className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#151515] transition-colors group block"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-lg bg-white/5 text-white/50 group-hover:text-white shrink-0">
                <Dumbbell size={15} />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-medium text-white truncate">
                  {plan.clientName} — <span className="text-white/60">{plan.goal}</span>
                </h3>
                <p className="text-[11px] text-white/42 font-normal mt-0.5">
                  {plan.totalExercises} exercises · {plan.totalSets} total sets
                  {plan.score !== null && ` · ${plan.score}% Score`}
                </p>
              </div>
            </div>

            <span className="text-[11px] font-mono text-white/42 shrink-0">
              {formatRelativeTime(plan.createdAt)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
