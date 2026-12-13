import React from 'react';

export function OverviewSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div className="space-y-2">
          <div className="h-8 w-56 bg-white/10 rounded-md" />
          <div className="h-4 w-72 bg-white/5 rounded-md" />
        </div>
        <div className="h-9 w-36 bg-white/10 rounded-lg" />
      </div>

      {/* Main Row Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-xl bg-[#0B0B0B] border border-white/[0.07] space-y-3">
          <div className="h-3 w-20 bg-white/10 rounded" />
          <div className="h-5 w-64 bg-white/10 rounded" />
          <div className="h-3 w-48 bg-white/5 rounded" />
        </div>
        <div className="p-5 rounded-xl bg-[#0B0B0B] border border-white/[0.07] space-y-3">
          <div className="h-4 w-16 bg-white/10 rounded" />
          <div className="h-6 w-24 bg-white/10 rounded" />
        </div>
      </div>

      {/* Quick Actions Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="px-3.5 py-3 rounded-lg bg-[#0B0B0B] border border-white/[0.07] h-11" />
        ))}
      </div>
    </div>
  );
}
