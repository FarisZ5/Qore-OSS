import React from 'react';
import { UserPlus, Utensils, Calculator, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function QuickActions() {
  const actions = [
    {
      title: 'Add Client',
      icon: UserPlus,
      route: '/dashboard/clients',
    },
    {
      title: 'Nutrition',
      icon: Utensils,
      route: '/dashboard/nutrition',
    },
    {
      title: 'Calculators',
      icon: Calculator,
      route: '/dashboard/calculators',
    },
  ];

  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold text-white/90">
        Quick actions
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.title}
              to={act.route}
              className="px-3.5 py-3 rounded-lg bg-[#0B0B0B] border border-white/[0.07] hover:bg-[#151515] transition-colors group flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon size={15} className="text-white/50 group-hover:text-white shrink-0 transition-colors" />
                <span className="text-xs font-medium text-white">
                  {act.title}
                </span>
              </div>
              <ArrowRight size={12} className="text-white/20 group-hover:text-white/60 shrink-0 transition-colors" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
