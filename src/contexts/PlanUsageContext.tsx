import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getAIPlanLimit } from '../config/billing';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabaseClient';

export type NormalizedSubscriptionStatus =
  | 'loading'
  | 'error'
  | 'none'
  | 'trial'
  | 'active'
  | 'canceling'
  | 'expired'
  | 'past_due'
  | 'paused';

export interface PlanUsageContextType {
  subscriptionTier: string;
  subscriptionStatus: string;
  effectiveTier: string;
  accessSource: 'none' | 'subscription' | 'appsumo';
  appSumoTier: string | null;
  appSumoStatus: string | null;
  appSumoLinkedAt: string | null;
  aiResetsAt: string | null;
  normalizedSubscriptionStatus: NormalizedSubscriptionStatus;
  currentPeriodEnd: string | null;
  billingInterval: 'monthly' | 'annual' | null;
  trialEndsAt: string | null;
  trialUsedAt: string | null;
  trialEligibilityKnown: boolean;
  aiGenerationsUsed: number;
  aiGenerationLimit: number;
  aiGenerationsRemaining: number;
  hasPaidAccess: boolean;
  canGenerateAI: boolean;
  usagePercent: number;
  loading: boolean;
  isLoading: boolean;
  error: string | null;
  customerPortalUrl: string | null;
  lemonSqueezySubscriptionId: string | null;
  setTier: (tier: string, status?: string) => void;
  refresh: () => void;
  incrementAiUsage: () => void;
}

const PlanUsageContext = createContext<PlanUsageContextType | null>(null);

/**
 * Centralized subscription status normalization helper (Rule 3).
 */
export function normalizeSubscriptionStatus(
  status: string | null,
  currentPeriodEnd: string | null,
  trialEndsAt: string | null = null,
  tier: string | null = null,
): NormalizedSubscriptionStatus {
  if (!status) return 'none';
  const cleanStatus = status.toLowerCase().trim();
  const cleanTier = tier ? tier.toLowerCase().trim() : null;

  // A free tier user is never in an active paid subscription state
  if (cleanTier === 'free') {
    if (cleanStatus === 'on_trial' || cleanStatus === 'trial') {
      return trialEndsAt && Date.parse(trialEndsAt) <= Date.now() ? 'expired' : 'trial';
    }
    if (cleanStatus === 'expired') return 'expired';
    return 'none';
  }

  if (cleanStatus === 'active') return 'active';
  if (cleanStatus === 'on_trial' || cleanStatus === 'trial') {
    return trialEndsAt && Date.parse(trialEndsAt) <= Date.now() ? 'expired' : 'trial';
  }

  if (cleanStatus === 'cancelled' || cleanStatus === 'canceled') {
    if (currentPeriodEnd && new Date(currentPeriodEnd).getTime() > Date.now()) {
      return 'canceling';
    }
    return 'expired';
  }

  if (cleanStatus === 'expired') return 'expired';
  if (cleanStatus === 'past_due' || cleanStatus === 'unpaid') return 'past_due';
  if (cleanStatus === 'paused') return 'paused';

  return 'none';
}

export function PlanUsageProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [subscriptionTier, setSubscriptionTier] = useState('free');
  const [subscriptionStatus, setSubscriptionStatus] = useState('inactive');
  const [effectiveTier, setEffectiveTier] = useState('free');
  const [accessSource, setAccessSource] = useState<'none' | 'subscription' | 'appsumo'>('none');
  const [appSumoTier, setAppSumoTier] = useState<string | null>(null);
  const [appSumoStatus, setAppSumoStatus] = useState<string | null>(null);
  const [appSumoLinkedAt, setAppSumoLinkedAt] = useState<string | null>(null);
  const [aiResetsAt, setAiResetsAt] = useState<string | null>(null);
  const [currentPeriodEnd, setCurrentPeriodEnd] = useState<string | null>(null);
  const [billingInterval, setBillingInterval] = useState<'monthly' | 'annual' | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [trialUsedAt, setTrialUsedAt] = useState<string | null>(null);
  const [trialEligibilityKnown, setTrialEligibilityKnown] = useState(false);
  const [aiGenerationsUsed, setAiGenerationsUsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customerPortalUrl, setCustomerPortalUrl] = useState<string | null>(null);
  const [lemonSqueezySubscriptionId, setLemonSqueezySubscriptionId] = useState<string | null>(null);
  const pendingTierRef = useRef<string | null>(null);
  const pendingStatusRef = useRef<string | null>(null);
  const pendingExpiresRef = useRef(0);

  const normalizedSubscriptionStatus = normalizeSubscriptionStatus(
    subscriptionStatus,
    currentPeriodEnd,
    trialEndsAt,
    subscriptionTier,
  );
  const hasPaidAccess = effectiveTier !== 'free';
  const aiGenerationLimit = hasPaidAccess ? getAIPlanLimit(effectiveTier) : 0;
  const aiGenerationsRemaining = Math.max(0, aiGenerationLimit - aiGenerationsUsed);
  const canGenerateAI = hasPaidAccess && aiGenerationsRemaining > 0;
  const usagePercent = aiGenerationLimit > 0 ? Math.min(100, (aiGenerationsUsed / aiGenerationLimit) * 100) : 0;

  const fetchProfile = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [profileResult, entitlementResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('subscription_tier, subscription_status, current_period_end, customer_portal_url, lemon_squeezy_subscription_id, ai_generations_used, billing_interval, trial_ends_at, trial_used_at')
          .eq('id', user.id)
          .single(),
        supabase.rpc('get_my_effective_entitlement'),
      ]);
      const { data, error: profileErr } = profileResult;

      if (profileErr) {
        throw new Error(profileErr.message || 'Failed to load user profile');
      }
      if (entitlementResult.error) {
        throw new Error(entitlementResult.error.message || 'Failed to load plan entitlement');
      }

      if (data) {
        const normalizedTier = String(data.subscription_tier ?? 'free')
          .toLowerCase()
          .replace(/ (plan|annual|yearly)/gi, '')
          .replace(/(plan|annual|yearly)/gi, '')
          .trim();
        const dbStatus = String(data.subscription_status ?? 'inactive');
        const guardActive = Date.now() <= pendingExpiresRef.current;
        const tierMatches = pendingTierRef.current === null || pendingTierRef.current === normalizedTier;
        const statusMatches = pendingStatusRef.current === null || pendingStatusRef.current === dbStatus;

        if (!guardActive || (tierMatches && statusMatches)) {
          pendingTierRef.current = null;
          pendingStatusRef.current = null;
          pendingExpiresRef.current = 0;
          setSubscriptionTier(normalizedTier);
          setSubscriptionStatus(dbStatus);
        }
        setCurrentPeriodEnd(data.current_period_end ?? null);
        setCustomerPortalUrl(data.customer_portal_url ?? null);
        setLemonSqueezySubscriptionId(data.lemon_squeezy_subscription_id ?? null);
        const cachedUsage = Number(localStorage.getItem(`qore_ai_generations_used_${user.id}`) || 0);
        const dbUsage = Number(data.ai_generations_used ?? 0);
        const effectiveUsage = Math.max(dbUsage, cachedUsage);
        setAiGenerationsUsed(effectiveUsage);
        setBillingInterval(data.billing_interval === 'annual' ? 'annual' : data.billing_interval === 'monthly' ? 'monthly' : null);
        setTrialEndsAt(data.trial_ends_at ?? null);
        setTrialUsedAt(data.trial_used_at ?? null);
        setTrialEligibilityKnown(true);
        const entitlement = entitlementResult.data as Record<string, unknown> | null;
        setEffectiveTier(String(entitlement?.effective_tier ?? 'free'));
        setAccessSource(
          entitlement?.access_source === 'appsumo'
            ? 'appsumo'
            : entitlement?.access_source === 'subscription' ? 'subscription' : 'none',
        );
        setAppSumoTier(typeof entitlement?.appsumo_tier === 'string' ? entitlement.appsumo_tier : null);
        setAppSumoStatus(typeof entitlement?.appsumo_status === 'string' ? entitlement.appsumo_status : null);
        setAppSumoLinkedAt(typeof entitlement?.appsumo_linked_at === 'string' ? entitlement.appsumo_linked_at : null);
        setAiResetsAt(typeof entitlement?.ai_resets_at === 'string' ? entitlement.ai_resets_at : null);
      }
    } catch (err) {
      console.error('PlanUsageContext fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to verify subscription status');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { void fetchProfile(); }, [fetchProfile]);

  const setTier = useCallback((tier: string, status = 'active') => {
    setSubscriptionTier(tier);
    setSubscriptionStatus(status);
    setEffectiveTier((current) => getAIPlanLimit(tier) >= getAIPlanLimit(current) ? tier : current);
    setAccessSource((current) => getAIPlanLimit(tier) >= getAIPlanLimit(appSumoTier ?? 'free') ? 'subscription' : current);
    pendingTierRef.current = tier;
    pendingStatusRef.current = status;
    pendingExpiresRef.current = Date.now() + 90_000;
  }, [appSumoTier]);

  const refresh = useCallback(() => { void fetchProfile(); }, [fetchProfile]);

  const incrementAiUsage = useCallback(() => {
    setAiGenerationsUsed((prev) => {
      const next = prev + 1;
      if (user?.id) {
        try {
          localStorage.setItem(`qore_ai_generations_used_${user.id}`, String(next));
        } catch {
          // ignore
        }
        supabase
          .from('profiles')
          .update({ ai_generations_used: next })
          .eq('id', user.id)
          .then(({ error: updateErr }) => {
            if (updateErr) {
              console.warn('Could not update ai_generations_used in profiles:', updateErr);
            }
          });
      }
      return next;
    });
  }, [user?.id]);

  return (
    <PlanUsageContext.Provider value={{
      subscriptionTier,
      subscriptionStatus,
      effectiveTier,
      accessSource,
      appSumoTier,
      appSumoStatus,
      appSumoLinkedAt,
      aiResetsAt,
      normalizedSubscriptionStatus,
      currentPeriodEnd,
      billingInterval,
      trialEndsAt,
      trialUsedAt,
      trialEligibilityKnown,
      aiGenerationsUsed,
      aiGenerationLimit,
      aiGenerationsRemaining,
      hasPaidAccess,
      canGenerateAI,
      usagePercent,
      loading,
      isLoading: loading,
      error,
      customerPortalUrl,
      lemonSqueezySubscriptionId,
      setTier,
      refresh,
      incrementAiUsage,
    }}>
      {children}
    </PlanUsageContext.Provider>
  );
}

export function usePlanUsage() {
  const context = useContext(PlanUsageContext);
  if (!context) throw new Error('usePlanUsage must be used within a PlanUsageProvider');
  return context;
}
