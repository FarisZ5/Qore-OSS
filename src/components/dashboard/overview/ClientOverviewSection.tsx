import React from 'react';
import { UserPlus, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardClientItem } from '../../../hooks/useDashboardOverview';

interface ClientOverviewSectionProps {
  clients: DashboardClientItem[];
}

export function ClientOverviewSection({ clients }: ClientOverviewSectionProps) {
  const displayClients = clients.slice(0, 3);

  if (clients.length === 0) {
    return (
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-white/90">
          Clients
        </h2>
        <div className="px-4 py-5 rounded-xl bg-[#0B0B0B] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xs font-semibold text-white">No clients added yet</h3>
            <p className="text-xs text-white/50 font-normal">
              Add a client to start organizing workout plans.
            </p>
          </div>
          <Link
            to="/dashboard/clients"
            className="px-3.5 py-2 rounded-lg bg-[#101010] border border-white/10 hover:bg-[#151515] text-white font-medium text-xs transition-colors flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
          >
            <UserPlus size={14} className="text-[#D5F602]" />
            <span>Add Client</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-white/90">
          Clients
        </h2>
        <Link
          to="/dashboard/clients"
          className="text-xs text-white/50 hover:text-white transition-colors flex items-center gap-1"
        >
          <span>View all</span>
          <ArrowRight size={12} />
        </Link>
      </div>

      <div className="rounded-xl bg-[#0B0B0B] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
        {displayClients.map((cli) => {
          const rawName = cli.fullName || 'Client';
          const initials = rawName
            .trim()
            .split(/\s+/)
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || 'C';

          return (
            <div
              key={cli.id}
              className="px-3.5 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-7 h-7 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-[10px] font-semibold text-white/70 shrink-0 font-mono">
                  {initials}
                </div>
                <h3 className="text-xs font-medium text-white truncate max-w-[200px]">
                  {rawName}
                </h3>
              </div>

              {cli.currentProgram?.name && (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 text-white/50 shrink-0">
                  {cli.currentProgram.name}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
