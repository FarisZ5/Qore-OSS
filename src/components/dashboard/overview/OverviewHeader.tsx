import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, ChevronDown, Dumbbell } from 'lucide-react';
import { Link } from 'react-router-dom';

interface OverviewHeaderProps {
  displayName: string;
  hasActivity: boolean;
}

export function OverviewHeader({ displayName, hasActivity }: OverviewHeaderProps) {
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const greeting = displayName ? `${timeGreeting}, ${displayName}.` : 'Welcome back.';

  const subtitle = hasActivity
    ? "Here's what needs your attention today."
    : 'Start building your first structured fitness plan.';

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
      {/* Greeting */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          {greeting}
        </h1>
        <p className="text-xs sm:text-sm text-white/60 font-normal">
          {subtitle}
        </p>
      </div>

      {/* Single Primary CTA — desktop shows dropdown, mobile goes straight to AI */}
      <div className="relative self-start sm:self-auto" ref={menuRef}>
        {/* Mobile: direct link */}
        <Link
          to="/dashboard/ai-generator"
          className="sm:hidden px-4 py-2 rounded-lg bg-[#D5F602] text-[#050505] font-semibold text-xs hover:bg-[#E5FF26] transition-colors flex items-center gap-1.5 shadow-sm"
        >
          <Sparkles size={14} className="shrink-0" />
          <span>Generate Workout</span>
        </Link>

        {/* Desktop: dropdown trigger */}
        <button
          onClick={() => setMenuOpen((prev) => !prev)}
          className="hidden sm:flex px-4 py-2 rounded-lg bg-[#D5F602] text-[#050505] font-semibold text-xs hover:bg-[#E5FF26] transition-colors items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Sparkles size={14} className="shrink-0" />
          <span>Create Workout</span>
          <ChevronDown
            size={13}
            className={`shrink-0 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {/* Dropdown menu */}
        {menuOpen && (
          <div className="absolute right-0 mt-1.5 w-48 rounded-lg bg-[#111111] border border-white/10 shadow-xl z-50 overflow-hidden">
            <Link
              to="/dashboard/ai-generator"
              onClick={() => setMenuOpen(false)}
              className="px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-medium text-white hover:bg-white/[0.06] transition-colors"
            >
              <Sparkles size={14} className="text-[#D5F602] shrink-0" />
              Generate with AI
            </Link>
            <Link
              to="/dashboard/builder"
              onClick={() => setMenuOpen(false)}
              className="px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-medium text-white hover:bg-white/[0.06] transition-colors border-t border-white/[0.06]"
            >
              <Dumbbell size={14} className="text-white/50 shrink-0" />
              Build Manually
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
