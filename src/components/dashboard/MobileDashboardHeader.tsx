import React from 'react';
import { useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getPageTitle } from '../../config/dashboardNavigation';

interface MobileDashboardHeaderProps {
  onOpenCommand: () => void;
}

export default function MobileDashboardHeader({ onOpenCommand }: MobileDashboardHeaderProps) {
  const location = useLocation();
  const title = getPageTitle(location.pathname);

  return (
    <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#070707] border-b border-white/[0.07] sticky top-0 z-40">
      {/* Left: QORE Logo */}
      <div className="flex items-center min-w-[80px]">
        <img src="/qore2.png" alt="QORE Logo" className="h-5 w-auto object-contain shrink-0" />
      </div>

      {/* Center: Current Page Title */}
      <div className="flex-1 text-center min-w-0 px-2">
        <h2 className="text-xs font-semibold text-white/90 tracking-tight truncate">{title}</h2>
      </div>

      {/* Right: Search / Command Palette Button */}
      <div className="flex items-center justify-end min-w-[80px]">
        <button
          onClick={onOpenCommand}
          className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
          aria-label="Search QORE"
        >
          <Search size={15} />
        </button>
      </div>
    </header>
  );
}
