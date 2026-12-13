import React, { useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { usePlanUsage } from '../../hooks/usePlanUsage';
import { LogOut, Zap, Sparkles, X } from 'lucide-react';
import { DASHBOARD_NAVIGATION, isNavItemActive } from '../../config/dashboardNavigation';
import { getLocalAvatarDataUri } from '../../lib/placeholders';

interface MobileMoreSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileMoreSheet({ isOpen, onClose }: MobileMoreSheetProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { effectiveTier: subscriptionTier, aiGenerationLimit, aiGenerationsRemaining, usagePercent } = usePlanUsage();
  const sheetRef = useRef<HTMLDivElement>(null);

  const isFree = subscriptionTier === 'free';
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Coach';
  const displayEmail = user?.email || '';

  const avatarSeed = user?.user_metadata?.avatar_seed || displayName;
  const avatarUrl = getLocalAvatarDataUri(avatarSeed, 64);

  // Secondary items for More sheet
  const createToolsItems = DASHBOARD_NAVIGATION.filter(
    i => i.mobilePlacement === 'more' && (i.group === 'create' || i.group === 'tools')
  );
  const accountItems = DASHBOARD_NAVIGATION.filter(
    i => i.mobilePlacement === 'more' && i.group === 'account'
  );

  // Body Scroll Locking & Event Cleanup
  useEffect(() => {
    if (!isOpen) return;

    // Lock body scroll
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Keyboard Escape listener
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    // Auto-close on resize to desktop
    const desktopMediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    desktopMediaQuery.addEventListener('change', handleMediaChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      desktopMediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, [isOpen, onClose]);

  // Close when route changes
  useEffect(() => {
    if (isOpen) onClose();
  }, [location.pathname]);

  if (!isOpen) return null;

  return (
    <div className="lg:hidden fixed inset-0 z-[70]">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet Dialog */}
      <section
        ref={sheetRef}
        id="mobile-more-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="More navigation"
        className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-[#0B0B0B] border-t border-white/10 p-5 font-inter text-white pb-[calc(1.5rem+env(safe-area-inset-bottom))] custom-scrollbar animate-fade-rise"
      >
        {/* Drag Indicator Handle */}
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4" />

        <div className="flex items-center justify-between mb-5">
          <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider font-mono">
            Navigation & Account
          </h3>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
            aria-label="Close sheet"
          >
            <X size={16} />
          </button>
        </div>

        {/* ─── 1. CREATE & TOOLS ─────────────────────────────────────────────── */}
        <div className="space-y-1 mb-6">
          <p className="px-2 text-[10px] font-semibold text-white/35 uppercase tracking-wider font-mono mb-2">
            CREATE & TOOLS
          </p>
          {createToolsItems.map(item => {
            const isActive = isNavItemActive(location.pathname, item);
            return (
              <NavLink
                key={item.id}
                to={item.href}
                onClick={onClose}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive ? 'bg-white/10 text-[#d5f602] font-semibold' : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon size={18} className="shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>

        {/* ─── 2. ACCOUNT DESTINATIONS ──────────────────────────────────────── */}
        <div className="space-y-1 mb-6">
          <p className="px-2 text-[10px] font-semibold text-white/35 uppercase tracking-wider font-mono mb-2">
            ACCOUNT
          </p>
          {accountItems.map(item => {
            const isActive = isNavItemActive(location.pathname, item);
            return (
              <NavLink
                key={item.id}
                to={item.href}
                onClick={onClose}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive ? 'bg-white/10 text-[#d5f602] font-semibold' : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon size={18} className="shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>

        {/* ─── 3. WORKSPACE USAGE ───────────────────────────────────────────── */}
        <div className="mb-6 p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-white flex items-center gap-1.5">
              <Zap size={14} className="text-[#d5f602]" /> AI Generations
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white/70 capitalize font-mono">
              {subscriptionTier}
            </span>
          </div>

          {isFree ? (
            <div className="space-y-2">
              <p className="text-xs text-white/50 leading-relaxed font-light">
                Upgrade for AI workout generation.
              </p>
              <button
                onClick={() => {
                  onClose();
                  navigate('/dashboard/subscription');
                }}
                className="w-full py-2 text-xs font-semibold rounded-lg bg-[#d5f602] text-black hover:bg-[#e2fa36] transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Sparkles size={13} /> View Plans
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d5f602] rounded-full transition-all duration-300"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span className={aiGenerationsRemaining > 0 ? 'text-white/70' : 'text-[#F87171]'}>
                  <strong className={aiGenerationsRemaining > 0 ? 'text-white font-medium' : 'text-[#F87171] font-semibold'}>
                    {aiGenerationsRemaining}
                  </strong>{' '}
                  of {aiGenerationLimit} remaining
                </span>
                <span className="text-white/50">{Math.round(usagePercent)}%</span>
              </div>
              <button
                onClick={() => {
                  onClose();
                  navigate('/dashboard/subscription');
                }}
                className={`w-full mt-1 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  aiGenerationsRemaining <= 0
                    ? 'bg-[#d5f602] text-black font-semibold hover:bg-[#e2fa36] border-[#d5f602]'
                    : 'text-white/80 hover:text-white bg-white/5 hover:bg-white/10 border-white/10'
                }`}
              >
                {aiGenerationsRemaining <= 0 ? 'Upgrade Plan' : 'Manage Plan'}
              </button>
            </div>
          )}
        </div>

        {/* ─── 4. PROFILE & LOGOUT ───────────────────────────────────────────── */}
        <div className="flex items-center justify-between pt-2 border-t border-white/[0.07]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={avatarUrl}
              alt="Profile"
              className="w-8 h-8 rounded-full border border-white/10 shrink-0 bg-white/5"
            />
            <div className="min-w-0 overflow-hidden">
              <p className="text-xs font-medium text-white truncate">{displayName}</p>
              <p className="text-[10px] text-white/40 truncate font-mono">{displayEmail}</p>
            </div>
          </div>

          <button
            onClick={async () => {
              onClose();
              await signOut();
              navigate('/login');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium transition-colors border border-red-500/20 cursor-pointer"
          >
            <LogOut size={14} />
            <span>Logout</span>
          </button>
        </div>
      </section>
    </div>
  );
}
