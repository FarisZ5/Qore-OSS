import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { usePlanUsage } from '../../hooks/usePlanUsage';
import { LogOut, Zap, Sparkles } from 'lucide-react';
import { DASHBOARD_NAVIGATION, isNavItemActive } from '../../config/dashboardNavigation';
import { getLocalAvatarDataUri } from '../../lib/placeholders';

export default function DashboardSidebar() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const {
    effectiveTier: subscriptionTier,
    subscriptionStatus,
    hasPaidAccess,
    aiGenerationsUsed,
    aiGenerationLimit,
    aiGenerationsRemaining,
    usagePercent,
  } = usePlanUsage();

  const isFree = subscriptionTier === 'free';
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Coach';
  const displayEmail = user?.email || '';

  const avatarSeed = user?.user_metadata?.avatar_seed || displayName;
  const avatarUrl = getLocalAvatarDataUri(avatarSeed, 64);

  // Group items by category for desktop layout
  const workspaceItems = DASHBOARD_NAVIGATION.filter(i => i.group === 'workspace');
  const createItems = DASHBOARD_NAVIGATION.filter(i => i.group === 'create');
  const toolsItems = DASHBOARD_NAVIGATION.filter(i => i.group === 'tools');
  const accountItems = DASHBOARD_NAVIGATION.filter(i => i.group === 'account');

  const groups = [
    { group: 'WORKSPACE', items: workspaceItems },
    { group: 'CREATE', items: createItems },
    { group: 'TOOLS', items: toolsItems },
    { group: 'ACCOUNT', items: accountItems },
  ];

  return (
    <aside 
      className="hidden lg:flex fixed top-0 bottom-0 left-0 z-50 w-[248px] bg-[#070707] border-r border-white/[0.07] flex-col"
      aria-label="Desktop Sidebar Navigation"
    >
      {/* Logo Header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/[0.07]">
        <a href="/" className="flex items-center gap-2">
          <img src="/qore2.png" alt="QORE Logo" className="h-6 w-auto object-contain" />
        </a>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto custom-scrollbar">
        {groups.map((g) => (
          <div key={g.group} className="space-y-1">
            <p className="px-3 text-[10px] font-semibold text-white/35 uppercase tracking-wider font-mono">
              {g.group}
            </p>
            {g.items.map((item) => (
              <NavLink
                key={item.id}
                to={item.href}
                end={item.exact}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-white/10 text-white font-semibold'
                      : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                  }`
                }
              >
                <item.icon size={16} className="shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* AI Generations Credit Usage Widget */}
      <div className="p-4 border-t border-white/[0.07] space-y-3">
        <div className="p-3 rounded-xl bg-[#0b0b0b] border border-white/[0.07] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white flex items-center gap-1.5">
              <Zap size={13} className="text-[#d5f602]" /> AI Generations
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/70 capitalize font-mono">
              {subscriptionTier}
            </span>
          </div>

          {!hasPaidAccess && subscriptionStatus === 'past_due' ? (
            <div className="space-y-2">
              <p className="text-[11px] text-[#F87171] leading-relaxed font-light">
                Payment action required.
              </p>
              <button
                onClick={() => navigate('/dashboard/subscription')}
                className="w-full py-1.5 text-xs font-semibold rounded-lg bg-[#d5f602] text-black hover:bg-[#e2fa36] transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                Manage Billing
              </button>
            </div>
          ) : !hasPaidAccess || isFree ? (
            <div className="space-y-2">
              <p className="text-[11px] text-white/45 leading-relaxed font-light">
                Upgrade for AI workout generation.
              </p>
              <button
                onClick={() => navigate('/dashboard/subscription')}
                className="w-full py-1.5 text-xs font-semibold rounded-lg bg-[#d5f602] text-black hover:bg-[#e2fa36] transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                View Plans
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d5f602] rounded-full transition-all duration-300"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] font-mono">
                <span className={aiGenerationsRemaining > 0 ? 'text-white/70' : 'text-[#F87171]'}>
                  <strong className={aiGenerationsRemaining > 0 ? 'text-white font-medium' : 'text-[#F87171] font-semibold'}>
                    {aiGenerationsRemaining}
                  </strong>{' '}
                  remaining
                </span>
                <span className="text-white/50">{aiGenerationsUsed} / {aiGenerationLimit} used</span>
              </div>
              <button
                onClick={() => navigate('/dashboard/subscription')}
                className={`w-full mt-1 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                  aiGenerationsRemaining <= 0
                    ? 'bg-[#d5f602] text-black font-semibold hover:bg-[#e2fa36] border-[#d5f602]'
                    : 'text-white/70 hover:text-white bg-white/5 hover:bg-white/10 border-white/10'
                }`}
              >
                {aiGenerationsRemaining <= 0 ? 'Upgrade Plan' : 'Manage Plan'}
              </button>
            </div>
          )}
        </div>

        {/* User Profile Footer */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={avatarUrl}
              alt="Profile"
              className="w-7 h-7 rounded-full border border-white/10 shrink-0 bg-white/5"
            />
            <div className="min-w-0 overflow-hidden">
              <p className="text-xs font-medium text-white truncate">{displayName}</p>
              <p className="text-[10px] text-white/40 truncate font-mono">{displayEmail}</p>
            </div>
          </div>
          <button
            onClick={async () => {
              await signOut();
              navigate('/login');
            }}
            className="p-1.5 text-white/40 hover:text-white transition-colors cursor-pointer"
            title="Logout"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
