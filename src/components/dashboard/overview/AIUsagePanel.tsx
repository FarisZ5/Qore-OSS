import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlanUsage } from '../../../hooks/usePlanUsage';

export function AIUsagePanel() {
  const {
    effectiveTier: subscriptionTier,
    subscriptionStatus,
    hasPaidAccess,
    accessSource,
    aiGenerationsUsed,
    aiGenerationsRemaining,
    aiGenerationLimit,
    loading,
  } = usePlanUsage();

  const isExpired = !hasPaidAccess && ['expired', 'inactive'].includes(subscriptionStatus);
  const isPastDue = !hasPaidAccess && subscriptionStatus === 'past_due';

  // Resolve tier display name — never show "Free Plan" as unsupported fallback
  const formatTierName = (rawTier: string): string | null => {
    const clean = rawTier.toLowerCase().replace(' plan', '').trim();
    if (clean === 'starter') return 'Starter';
    if (clean === 'elite') return 'Elite';
    if (clean === 'pro') return 'Pro';
    if (clean === 'studio') return 'Studio';
    // No real plan identified — omit the name
    return null;
  };

  const tierName = formatTierName(subscriptionTier);

  return (
    <div className="p-5 rounded-xl bg-[#0B0B0B] border border-white/[0.07] space-y-3 h-full flex flex-col">
      {/* Tier & Status Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-white/80">
          {tierName ? `${tierName}` : 'Plan & usage'}
        </span>
        <span className={`text-[11px] font-mono ${
          isExpired || isPastDue ? 'text-[#F87171]' : 'text-white/50'
        }`}>
          {isExpired ? 'Inactive' : accessSource === 'appsumo' ? 'Lifetime' : isPastDue ? 'Past Due' : subscriptionStatus === 'on_trial' ? 'Trial' : 'Active'}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1">
        {loading ? (
          <div className="space-y-2 py-1">
            <div className="h-5 w-24 bg-white/10 rounded animate-pulse" />
            <div className="h-3 w-32 bg-white/5 rounded animate-pulse" />
          </div>
        ) : isExpired ? (
          <p className="text-xs text-white/42 font-normal leading-relaxed">
            Your subscription is no longer active.
          </p>
        ) : isPastDue ? (
          <p className="text-xs text-[#F87171] font-normal leading-relaxed">
            Payment action required.
          </p>
        ) : (
          <div className="space-y-1">
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-xl font-bold text-white">
                {aiGenerationsUsed}
              </span>
              <span className="text-xs text-white/42">
                / {aiGenerationLimit} used
              </span>
            </div>
            <p className={`text-xs font-mono font-medium ${
              aiGenerationLimit > 0 && aiGenerationsRemaining <= 0 ? 'text-[#F87171]' : 'text-[#D5F602]'
            }`}>
              {aiGenerationLimit > 0
                ? aiGenerationsRemaining > 0
                  ? `${aiGenerationsRemaining} remaining`
                  : '0 credits remaining'
                : '0 credits remaining'}
            </p>
          </div>
        )}
      </div>

      {/* Single action link */}
      <div className="pt-2 border-t border-white/[0.06]">
        <Link
          to="/dashboard/subscription"
          className={`text-xs font-semibold transition-colors flex items-center gap-1 ${
            aiGenerationLimit > 0 && aiGenerationsRemaining <= 0
              ? 'text-[#D5F602] hover:text-[#e4ff1a]'
              : 'text-white/60 hover:text-white'
          }`}
        >
          <span>
            {isExpired
              ? 'View Plans'
              : aiGenerationLimit > 0 && aiGenerationsRemaining <= 0
              ? 'Upgrade Plan'
              : 'Manage Plan'}
          </span>
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}
