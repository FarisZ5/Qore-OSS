import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpCircle,
  ArrowDownCircle,
  Check,
  ExternalLink,
  Loader2,
  ChevronDown,
  ChevronUp,
  X,
  CreditCard,
  RefreshCw,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BILLING_PLANS, BillingInterval, formatPrice, PaidPlanId, PLAN_BY_ID } from '../../config/billing';
import { usePlanUsage } from '../../hooks/usePlanUsage';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabaseClient';
import { edgeFunctionErrorMessage } from '../../lib/edgeFunctionError';
import { hasTrackingConsent } from '../../lib/trackingConsent';

// ─── 1. Normalized UI State Model ──────────────────────────────────────────

export type SubscriptionUiState =
  | 'none'
  | 'trial'
  | 'active'
  | 'canceling'
  | 'expired'
  | 'past_due'
  | 'paused'
  | 'loading'
  | 'error';

function formatDate(value: string | null) {
  if (!value) return null;
  try {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
  } catch {
    return null;
  }
}

function verifiedBillingUrl(value: unknown) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    const isAllowedHost =
      host === 'lemonsqueezy.com' ||
      host.endsWith('.lemonsqueezy.com') ||
      host === 'lmsqueezy.com' ||
      host.endsWith('.lmsqueezy.com');
    return isAllowedHost ? url.href : null;
  } catch {
    return null;
  }
}

// Compute dynamic annual savings from configuration
function getAnnualSavingsPercent(monthlyPrice: number, annualPrice: number): number {
  if (!monthlyPrice || !annualPrice) return 0;
  const yearlyMonthly = monthlyPrice * 12;
  if (annualPrice >= yearlyMonthly) return 0;
  return Math.round((1 - annualPrice / yearlyMonthly) * 100);
}

// ─── 2. Main Subscription Page Component ───────────────────────────────────

export default function SubscriptionPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const {
    subscriptionTier,
    subscriptionStatus,
    effectiveTier,
    hasPaidAccess,
    appSumoTier,
    appSumoStatus,
    aiResetsAt,
    normalizedSubscriptionStatus,
    currentPeriodEnd,
    billingInterval,
    trialEndsAt,
    trialUsedAt,
    trialEligibilityKnown,
    aiGenerationsUsed,
    aiGenerationLimit,
    loading: hookLoading,
    error: planUsageError,
    customerPortalUrl,
    lemonSqueezySubscriptionId,
    refresh,
    setTier,
  } = usePlanUsage();

  const [interval, setInterval] = useState<BillingInterval>(
    location.state?.interval === 'annual' ? 'annual' : billingInterval ?? 'monthly'
  );
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const actionLockRef = useRef(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isChangeModalOpen, setIsChangeModalOpen] = useState(false);
  const [pendingChange, setPendingChange] = useState<{ planId: PaidPlanId; interval: BillingInterval } | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const [realClientCount, setRealClientCount] = useState<number>(0);

  // Message banner state
  const [message, setMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(
    new URLSearchParams(location.search).get('checkout') === 'complete'
      ? { kind: 'success', text: 'Checkout returned successfully. Your workspace access will update shortly.' }
      : null
  );

  // Fetch real client count from Supabase
  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from('clients')
      .select('metadata')
      .eq('coach_id', user.id)
      .then(({ data }) => setRealClientCount(
        (data ?? []).filter(row => String(row.metadata?.status ?? 'active').toLowerCase() === 'active').length
      ));
  }, [user?.id]);

  const hasProviderSubscription = Boolean(
    lemonSqueezySubscriptionId && subscriptionTier !== 'free' && subscriptionStatus !== 'expired'
  );

  // Poll for webhook confirmation after return from checkout
  useEffect(() => {
    if (new URLSearchParams(location.search).get('checkout') !== 'complete' || hasProviderSubscription) return;
    const intervalId = window.setInterval(refresh, 3000);
    const timeoutId = window.setTimeout(() => window.clearInterval(intervalId), 30_000);
    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
    };
  }, [location.search, hasProviderSubscription, refresh]);

  const uiState: SubscriptionUiState = hookLoading ? 'loading' : planUsageError ? 'error' : normalizedSubscriptionStatus;
  const periodDate = formatDate(currentPeriodEnd);
  const trialDate = formatDate(trialEndsAt);
  const aiResetDate = formatDate(aiResetsAt);
  const effectiveClientLimit = PLAN_BY_ID[effectiveTier as PaidPlanId]?.clientLimit ?? 0;

  // ─── API Edge Function Invocations ───────────────────────────────────────

  const getFreshToken = async (): Promise<string | null> => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      let session = sessionData?.session;

      const isExpiring = session?.expires_at
        ? session.expires_at * 1000 < Date.now() + 60000
        : !session;

      if (isExpiring) {
        const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
        if (!refreshErr && refreshed?.session) {
          session = refreshed.session;
        }
      }

      return session?.access_token ?? null;
    } catch {
      return null;
    }
  };

  const invoke = async (functionName: string, body?: Record<string, unknown>) => {
    let token = await getFreshToken();
    if (!token) {
      navigate('/login', {
        state: {
          returnTo: '/dashboard/subscription',
          message: 'Please sign in to manage your subscription.',
        },
      });
      throw new Error('Please sign in to continue.');
    }

    let { data, error } = await supabase.functions.invoke(functionName, {
      body,
      headers: { Authorization: `Bearer ${token}` },
    });

    if (error || data?.error === 'Authentication required.' || data?.message === 'Authentication required.') {
      try {
        const { data: refreshed, error: refErr } = await supabase.auth.refreshSession();
        if (!refErr && refreshed?.session?.access_token) {
          token = refreshed.session.access_token;
          const retry = await supabase.functions.invoke(functionName, {
            body,
            headers: { Authorization: `Bearer ${token}` },
          });
          data = retry.data;
          error = retry.error;
        }
      } catch {
        // Fall through to error check below
      }
    }

    if (error || data?.error || data?.success === false) {
      const msg = await edgeFunctionErrorMessage(functionName, data, error);
      if (msg.toLowerCase().includes('authentication required')) {
        navigate('/login', {
          state: {
            returnTo: '/dashboard/subscription',
            message: 'Your session has expired. Please sign in again.',
          },
        });
        throw new Error('Your session has expired. Please sign in again.');
      }
      throw new Error(msg);
    }
    return data;
  };

  const choosePlan = async (planId: PaidPlanId) => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setPendingAction(planId);
    setMessage(null);
    try {
      const result = await invoke('create-checkout', {
        planId,
        interval,
        metaTrackingConsent: hasTrackingConsent(),
      });
      const checkout = verifiedBillingUrl(result?.url);
      if (!checkout) {
        console.error('Checkout URL verification failed. Raw result:', result);
        throw new Error('The secure checkout URL could not be verified.');
      }
      window.location.assign(checkout);
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'The request could not be completed.' });
    } finally {
      actionLockRef.current = false;
      setPendingAction(null);
    }
  };

  const handleUpdateSubscription = async (planId: PaidPlanId, targetInterval: BillingInterval) => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setIsChangeModalOpen(false);
    setPendingChange(null);
    setPendingAction(planId);
    setMessage(null);
    try {
      await invoke('update-subscription', { planId, interval: targetInterval });
      const targetPlan = PLAN_BY_ID[planId];
      setMessage({ kind: 'success', text: `Plan updated to ${targetPlan?.name || planId} (${targetInterval}). Changes apply to your next billing cycle.` });
      // Optimistically update tier in context so the UI reflects the change
      // immediately while the Lemon Squeezy webhook propagates to the DB.
      setTier(planId, 'active');
      // Poll several times to pick up the webhook-confirmed DB update.
      [3000, 8000, 15000, 25000].forEach((delay) => window.setTimeout(refresh, delay));
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Plan change failed.' });
    } finally {
      actionLockRef.current = false;
      setPendingAction(null);
    }
  };

  const requestPlanChange = (planId: PaidPlanId, targetInterval: BillingInterval) => {
    setPendingChange({ planId, interval: targetInterval });
    setIsChangeModalOpen(true);
  };

  const handleCancelSubscription = async () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setIsCancelModalOpen(false);
    setPendingAction('cancel');
    setMessage(null);
    try {
      await invoke('cancel-subscription');
      setMessage({ kind: 'success', text: 'Cancellation accepted. Access remains active until the end of your billing cycle.' });
      window.setTimeout(refresh, 2500);
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Cancellation failed.' });
    } finally {
      actionLockRef.current = false;
      setPendingAction(null);
    }
  };

  const handleResumeSubscription = async () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    setPendingAction('resume');
    setMessage(null);
    try {
      await invoke('resume-subscription');
      setMessage({ kind: 'success', text: 'Resumption accepted. Subscription is active.' });
      window.setTimeout(refresh, 2500);
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : 'Resumption failed.' });
    } finally {
      actionLockRef.current = false;
      setPendingAction(null);
    }
  };

  // Compute maximum dynamic annual savings across public plans
  const maxSavingsPercent = Math.max(
    ...BILLING_PLANS.map(p => getAnnualSavingsPercent(p.monthlyPrice, p.annualPrice))
  );

  // ─── CTA Matrix Handler ──────────────────────────────────────────────────

  // Plan tier ordering for upgrade vs downgrade detection
  const TIER_ORDER: Record<string, number> = { starter: 0, pro: 1, elite: 2 };

  const getPlanAction = (planId: PaidPlanId) => {
    const isExactCurrent =
      (uiState === 'active' || uiState === 'trial' || uiState === 'canceling') &&
      subscriptionTier === planId &&
      billingInterval === interval;

    const isSameTierDifferentInterval =
      (uiState === 'active' || uiState === 'trial' || uiState === 'canceling') &&
      subscriptionTier === planId &&
      billingInterval !== interval;

    const isUpgrade = (TIER_ORDER[planId] ?? 0) > (TIER_ORDER[subscriptionTier] ?? 0);
    const isDowngrade = (TIER_ORDER[planId] ?? 0) < (TIER_ORDER[subscriptionTier] ?? 0);

    if (isExactCurrent) {
      return {
        label: 'Current plan',
        disabled: true,
        variant: 'current',
        handler: () => {},
      };
    }

    if (uiState === 'canceling' && subscriptionTier === planId) {
      return {
        label: 'Resume subscription',
        disabled: pendingAction !== null,
        variant: 'primary',
        handler: handleResumeSubscription,
      };
    }

    if (uiState === 'past_due' && customerPortalUrl) {
      return {
        label: 'Update payment method',
        disabled: pendingAction !== null,
        variant: 'primary',
        handler: () => {
          const portal = verifiedBillingUrl(customerPortalUrl);
          if (portal) window.location.assign(portal);
        },
      };
    }

    // Same tier, different billing interval — update in-app
    if (isSameTierDifferentInterval && hasProviderSubscription) {
      return {
        label: `Switch to ${interval === 'annual' ? 'Annual' : 'Monthly'}`,
        disabled: pendingAction !== null,
        variant: 'secondary',
        handler: () => requestPlanChange(planId, interval),
      };
    }

    // Existing subscriber selecting a different tier — upgrade or downgrade in-app
    if (hasProviderSubscription && (isUpgrade || isDowngrade)) {
      const targetPlanName = PLAN_BY_ID[planId]?.name || planId;
      return {
        label: isUpgrade ? `Upgrade to ${targetPlanName}` : `Downgrade to ${targetPlanName}`,
        disabled: pendingAction !== null,
        variant: isUpgrade ? 'primary' : 'secondary',
        handler: () => requestPlanChange(planId, interval),
      };
    }

    // Default: new checkout (no existing subscription)
    const starterTrial =
      planId === 'starter' &&
      interval === 'monthly' &&
      trialEligibilityKnown &&
      !trialUsedAt &&
      !hasProviderSubscription;

    const label = starterTrial
      ? 'Start 7-Day Free Trial'
      : `Choose ${PLAN_BY_ID[planId]?.name || planId}`;

    return {
      label,
      disabled: pendingAction !== null,
      variant: planId === 'pro' ? 'primary' : 'secondary',
      handler: () => void choosePlan(planId),
    };
  };

  // ─── FAQ Data ─────────────────────────────────────────────────────────────

  const FAQ_ITEMS = [
    {
      q: 'Can I change my plan later?',
      a: 'Yes, you can upgrade or downgrade your plan at any time directly from this page. Access changes apply immediately.',
    },
    {
      q: 'What happens when I reach my monthly AI limit?',
      a: 'You can continue manually building, editing, and exporting unlimited workouts. AI generation credits reset at the start of your next billing cycle, or you can upgrade to a higher tier anytime.',
    },
    {
      q: 'Can I cancel my subscription anytime?',
      a: 'Yes. You can cancel anytime with one click. Your workspace access remains active through the end of your paid billing period.',
    },
    {
      q: 'When do my AI generations reset?',
      a: 'AI credits reset monthly on your subscription renewal date. You can check your exact reset date in your account billing status.',
    },
    {
      q: 'What happens to my client data if I downgrade?',
      a: 'All client profiles, workout plans, and exercise histories remain safe in your workspace database.',
    },
  ];

  return (
    <div className="max-w-[1180px] w-full mx-auto px-4 sm:px-6 pb-20 font-inter text-white space-y-8">

      {/* ─── 1. PAGE HEADER ────────────────────────────────────────────────── */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          Plans & Billing
        </h1>
        <p className="text-xs sm:text-sm text-white/50 font-light">
          Choose the right plan for your coaching business.
        </p>
      </div>

      {/* Message / Error Notification */}
      {message && (
        <div className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed ${
          message.kind === 'error'
            ? 'border-red-500/20 bg-red-500/10 text-red-300'
            : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
        }`}>
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      {/* ─── 2. STATE-AWARE SUBSCRIPTION NOTICE BANNERS ─────────────────────── */}
      {uiState === 'trial' && trialDate && (
        <div className="p-4 rounded-xl bg-[#0b0b0b] border border-white/[0.07] flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#d5f602]" />
            <span className="text-white/80">
              Your 7-day free trial ends on <strong className="text-white font-medium">{trialDate}</strong>. Choose a plan to keep your workspace active.
            </span>
          </div>
        </div>
      )}

      {uiState === 'active' && subscriptionTier !== 'free' && (
        <div className="p-4 rounded-xl bg-[#0b0b0b] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-white/80">
              Current plan: <strong className="text-white font-semibold capitalize">{subscriptionTier}</strong> • ${formatPrice(PLAN_BY_ID[subscriptionTier as PaidPlanId]?.monthlyPrice || 24.99)} per month
              {periodDate && ` • Renews ${periodDate}`}
            </span>
          </div>
        </div>
      )}

      {appSumoStatus === 'active' && appSumoTier && (
        <div className="p-4 rounded-xl bg-[#d5f602]/[0.07] border border-[#d5f602]/25 flex items-center gap-3 text-xs">
          <Check size={16} className="text-[#d5f602] shrink-0" />
          <span className="text-white/80">
            AppSumo lifetime access: <strong className="text-white font-semibold capitalize">{appSumoTier}</strong>
            {' • '}No expiration{aiResetDate ? ` • AI allowance resets ${aiResetDate}` : ''}
          </span>
        </div>
      )}

      {uiState === 'canceling' && (
        <div className="p-4 rounded-xl bg-[#0b0b0b] border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertCircle size={15} className="shrink-0" />
            <span>
              Your <strong className="capitalize font-semibold">{subscriptionTier}</strong> plan remains active until {periodDate || 'the end of your billing cycle'}.
            </span>
          </div>
          <button
            onClick={handleResumeSubscription}
            disabled={pendingAction !== null}
            className="px-3.5 py-1.5 rounded-lg bg-[#d5f602] text-black font-semibold hover:bg-[#e2fa36] transition-colors shrink-0 disabled:opacity-50"
          >
            Resume subscription
          </button>
        </div>
      )}

      {uiState === 'expired' && appSumoStatus !== 'active' && (
        <div className="p-4 rounded-xl bg-[#0b0b0b] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-white/80">
            <span className="w-2 h-2 rounded-full bg-white/40" />
            <span>
              Your <strong className="capitalize text-white">{subscriptionTier}</strong> subscription has ended. Choose a plan to restore paid features and continue using QORE.
            </span>
          </div>
        </div>
      )}

      {uiState === 'past_due' && (
        <div className="p-4 rounded-xl bg-[#0b0b0b] border border-red-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-red-300">
            <AlertCircle size={15} className="shrink-0" />
            <span>
              Payment for your subscription could not be processed. Update your payment method
              {appSumoStatus === 'active' ? '; your AppSumo lifetime access remains active.' : ' to keep your workspace active.'}
            </span>
          </div>
          {customerPortalUrl && (
            <a
              href={customerPortalUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-1.5 rounded-lg bg-[#d5f602] text-black font-semibold hover:bg-[#e2fa36] transition-colors shrink-0"
            >
              Update payment method
            </a>
          )}
        </div>
      )}

      {uiState === 'error' && (
        <div className="p-4 rounded-xl bg-[#0b0b0b] border border-red-500/20 flex items-center justify-between gap-3 text-xs text-red-300">
          <span>We couldn't load your subscription details.</span>
          <button onClick={refresh} className="px-3 py-1 rounded bg-white/10 text-white font-medium hover:bg-white/15">
            Try again
          </button>
        </div>
      )}

      {/* ─── 3. BILLING SELECTOR & PRICING PLANS (FIRST VIEWPORT) ───────────── */}
      <div className="space-y-5">
        {/* Compact Monthly / Annual Selector */}
        <div className="flex items-center justify-center">
          <div className="inline-flex rounded-lg border border-white/[0.07] bg-[#0b0b0b] p-1">
            <button
              onClick={() => setInterval('monthly')}
              className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${
                interval === 'monthly' ? 'bg-white/10 text-white font-semibold' : 'text-white/50 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setInterval('annual')}
              className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5 ${
                interval === 'annual' ? 'bg-[#d5f602] text-black font-semibold' : 'text-white/50 hover:text-white'
              }`}
            >
              <span>Annual</span>
              {maxSavingsPercent > 0 && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/20 font-mono font-bold">
                  Save {maxSavingsPercent}%
                </span>
              )}
            </button>
          </div>
        </div>

        {/* 3 Pricing Cards Grid (Starter, Pro, Elite) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {BILLING_PLANS.map((plan) => {
            const price = interval === 'monthly' ? plan.monthlyPrice : plan.annualPrice;
            const action = getPlanAction(plan.id as PaidPlanId);
            const isPopular = Boolean(plan.popular);

            return (
              <article
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-xl p-6 transition-all ${
                  isPopular
                    ? 'bg-[#0b0b0b] border-2 border-white/20 shadow-lg'
                    : 'bg-[#0b0b0b] border border-white/[0.07]'
                }`}
              >
                {/* Popular Badge */}
                {isPopular && (
                  <span className="absolute top-4 right-4 text-[10px] px-2 py-0.5 rounded bg-[#d5f602] text-black font-semibold uppercase tracking-wider">
                    Most popular
                  </span>
                )}

                <div>
                  <h3 className="text-xl font-semibold text-white tracking-tight">{plan.name}</h3>
                  <p className="mt-1 text-xs text-white/50 font-light min-h-[32px] leading-relaxed">
                    {plan.description}
                  </p>

                  {/* Price */}
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-bold text-white font-sans">${formatPrice(price)}</span>
                    <span className="text-xs text-white/40 font-light">/{interval === 'monthly' ? 'mo' : 'yr'}</span>
                  </div>

                  {/* Feature Checklist */}
                  <div className="my-5 border-t border-white/[0.05] pt-4">
                    <ul className="space-y-2.5">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-xs text-white/80 leading-snug">
                          <Check size={14} className="text-white/60 shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Plan Action CTA Button */}
                <div className="space-y-2 pt-2">
                  <button
                    disabled={action.disabled}
                    onClick={action.handler}
                    className={`w-full py-2.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      action.variant === 'current'
                        ? 'bg-white/10 text-white/40 cursor-not-allowed border border-white/10'
                        : action.variant === 'primary'
                        ? 'bg-[#d5f602] hover:bg-[#e2fa36] text-black shadow-sm'
                        : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
                    }`}
                  >
                    {pendingAction === plan.id && <Loader2 size={14} className="animate-spin" />}
                    <span>{action.label}</span>
                  </button>

                  <p className="text-[10px] text-center text-white/40 font-light">
                    Secure checkout • Cancel anytime
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* ─── 4. CONCISE PLAN COMPARISON TABLE ───────────────────────────────── */}
      <section className="space-y-4 pt-6">
        <h3 className="text-sm font-semibold text-white">Compare Plan Features</h3>

        <div className="rounded-xl bg-[#0b0b0b] border border-white/[0.07] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.02]">
                  <th className="py-3 px-4 text-white/50 font-medium">Feature</th>
                  <th className="py-3 px-4 text-white font-medium text-center">Starter</th>
                  <th className="py-3 px-4 text-[#d5f602] font-semibold text-center bg-[#d5f602]/5">Pro</th>
                  <th className="py-3 px-4 text-white font-medium text-center">Elite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                <tr>
                  <td className="py-3 px-4 text-white/80">Active client limit</td>
                  <td className="py-3 px-4 text-center font-mono text-white/70">20 clients</td>
                  <td className="py-3 px-4 text-center font-mono text-[#d5f602] font-semibold bg-[#d5f602]/5">50 clients</td>
                  <td className="py-3 px-4 text-center font-mono text-white/70">100 clients</td>
                </tr>

                <tr>
                  <td className="py-3 px-4 text-white/80">Monthly AI workout generations</td>
                  <td className="py-3 px-4 text-center font-mono text-white/70">20 / mo</td>
                  <td className="py-3 px-4 text-center font-mono text-[#d5f602] font-semibold bg-[#d5f602]/5">75 / mo</td>
                  <td className="py-3 px-4 text-center font-mono text-white/70">200 / mo</td>
                </tr>

                <tr>
                  <td className="py-3 px-4 text-white/80">Manual workout creation</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium">Included</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium bg-[#d5f602]/5">Included</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium">Included</td>
                </tr>

                <tr>
                  <td className="py-3 px-4 text-white/80">Nutrition & macro planning</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium">Included</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium bg-[#d5f602]/5">Included</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium">Included</td>
                </tr>

                <tr>
                  <td className="py-3 px-4 text-white/80">Client progress tracking</td>
                  <td className="py-3 px-4 text-center text-white/40">Basic</td>
                  <td className="py-3 px-4 text-center text-[#d5f602] font-semibold bg-[#d5f602]/5">Full Analytics</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium">Full Analytics</td>
                </tr>

                <tr>
                  <td className="py-3 px-4 text-white/80">PDF & QR tutorial exports</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium">Included</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium bg-[#d5f602]/5">Included</td>
                  <td className="py-3 px-4 text-center text-white/80 font-medium">Included</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ─── 5. CONDITIONAL CURRENT SUBSCRIPTION & BILLING MANAGEMENT ────────── */}
      {hasPaidAccess && (
        <section className="rounded-xl border border-white/[0.07] bg-[#0b0b0b] p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">{hasProviderSubscription ? 'Subscription Management' : 'Plan Usage'}</h3>

          {/* Usage Summary Rows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-[#101010] border border-white/[0.07]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-white/50">AI generations used</span>
                <span className="font-mono text-white font-medium">
                  {aiGenerationsUsed} used of {aiGenerationLimit || 20}
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d5f602] transition-all duration-300"
                  style={{ width: `${Math.min(100, (aiGenerationsUsed / (aiGenerationLimit || 20)) * 100)}%` }}
                />
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#101010] border border-white/[0.07]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-white/50">Active clients</span>
                <span className="font-mono text-white font-medium">
                  {realClientCount} used of {effectiveClientLimit}
                </span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d5f602] transition-all duration-300"
                  style={{ width: `${effectiveClientLimit > 0 ? Math.min(100, (realClientCount / effectiveClientLimit) * 100) : 0}%` }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs text-white/40 font-light">
            {hasProviderSubscription
              ? 'Payments are securely processed through Lemon Squeezy.'
              : `Your AppSumo lifetime access does not expire. AI usage resets monthly${aiResetDate ? ` on ${aiResetDate}` : ''}.`}
          </p>

          {/* Valid Action Controls */}
          {hasProviderSubscription && <div className="flex flex-wrap items-center gap-3 pt-2">
            {uiState === 'past_due' && customerPortalUrl && (
              <a
                href={customerPortalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#d5f602] text-black text-xs font-semibold hover:bg-[#e2fa36] transition-colors"
              >
                <CreditCard size={13} />
                <span>Update payment method</span>
                <ExternalLink size={11} />
              </a>
            )}

            {uiState === 'canceling' ? (
              <button
                onClick={handleResumeSubscription}
                disabled={pendingAction !== null}
                className="px-4 py-2 rounded-lg bg-[#d5f602] text-black text-xs font-semibold hover:bg-[#e2fa36] transition-colors disabled:opacity-50"
              >
                Resume subscription
              </button>
            ) : (
              <button
                onClick={() => setIsCancelModalOpen(true)}
                disabled={pendingAction !== null}
                className="text-xs text-white/40 hover:text-white underline transition-colors cursor-pointer ml-auto"
              >
                Cancel subscription
              </button>
            )}
          </div>}
        </section>
      )}

      {/* ─── 6. FREQUENTLY ASKED QUESTIONS (ACCORDION) ──────────────────────── */}
      <section className="space-y-4 pt-4">
        <h3 className="text-sm font-semibold text-white">Frequently Asked Questions</h3>

        <div className="rounded-xl bg-[#0b0b0b] border border-white/[0.07] divide-y divide-white/[0.05]">
          {FAQ_ITEMS.map((item, index) => {
            const isOpen = openFaqIndex === index;
            return (
              <div key={index} className="p-4">
                <button
                  onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                  className="w-full flex items-center justify-between text-left text-xs font-medium text-white hover:text-[#d5f602] transition-colors cursor-pointer"
                >
                  <span>{item.q}</span>
                  {isOpen ? <ChevronUp size={14} className="shrink-0 text-[#d5f602]" /> : <ChevronDown size={14} className="shrink-0 text-white/40" />}
                </button>
                {isOpen && (
                  <p className="mt-2.5 text-xs text-white/50 leading-relaxed font-light">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── 7. CANCELLATION CONFIRMATION MODAL ─────────────────────────────── */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setIsCancelModalOpen(false)} />

          <div className="relative w-full max-w-md rounded-xl bg-[#0b0b0b] border border-white/10 shadow-2xl p-6 z-10 space-y-4">
            <button
              onClick={() => setIsCancelModalOpen(false)}
              className="absolute top-4 right-4 text-white/40 hover:text-white"
            >
              <X size={16} />
            </button>

            <h3 className="text-lg font-semibold text-white">Cancel Subscription?</h3>

            <p className="text-xs text-white/60 leading-relaxed font-light">
              {periodDate
                ? `Your ${subscriptionTier} subscription will remain active until ${periodDate}. Afterwards, ${appSumoStatus === 'active' ? `your ${appSumoTier} AppSumo lifetime access will continue` : 'your account will revert to free access'}.`
                : 'Your cancellation will follow the billing terms associated with your subscription.'}
            </p>

            <div className="pt-3 flex flex-col sm:flex-row gap-2 justify-end">
              <button
                onClick={() => setIsCancelModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors"
              >
                Keep My Plan
              </button>
              <button
                onClick={handleCancelSubscription}
                disabled={pendingAction !== null}
                className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs font-semibold transition-colors border border-red-500/30"
              >
                {pendingAction === 'cancel' ? 'Canceling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 8. PLAN CHANGE CONFIRMATION MODAL ──────────────────────────────── */}
      {isChangeModalOpen && pendingChange && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => { setIsChangeModalOpen(false); setPendingChange(null); }} />

          <div className="relative w-full max-w-md rounded-xl bg-[#0b0b0b] border border-white/10 shadow-2xl p-6 z-10 space-y-4">
            <button
              onClick={() => { setIsChangeModalOpen(false); setPendingChange(null); }}
              className="absolute top-4 right-4 text-white/40 hover:text-white"
            >
              <X size={16} />
            </button>

            {(() => {
              const targetPlan = PLAN_BY_ID[pendingChange.planId];
              const currentOrder = TIER_ORDER[subscriptionTier] ?? 0;
              const targetOrder = TIER_ORDER[pendingChange.planId] ?? 0;
              const isUpgrade = targetOrder > currentOrder;
              const isSameTier = pendingChange.planId === subscriptionTier;
              const title = isSameTier
                ? `Switch to ${pendingChange.interval === 'annual' ? 'Annual' : 'Monthly'} billing?`
                : isUpgrade
                ? `Upgrade to ${targetPlan?.name || pendingChange.planId}?`
                : `Downgrade to ${targetPlan?.name || pendingChange.planId}?`;
              const description = isSameTier
                ? `Your billing interval will change to ${pendingChange.interval}. The new rate applies on your next billing cycle.`
                : isUpgrade
                ? `You'll be upgraded to the ${targetPlan?.name || pendingChange.planId} plan (${pendingChange.interval}). Any price difference is prorated automatically.`
                : `You'll be moved to the ${targetPlan?.name || pendingChange.planId} plan (${pendingChange.interval}). Your current features will adjust at the next billing cycle.`;
              const Icon = isUpgrade ? ArrowUpCircle : ArrowDownCircle;

              return (
                <>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isUpgrade ? 'bg-[#d5f602]/10' : 'bg-white/5'
                    }`}>
                      <Icon size={20} className={isUpgrade ? 'text-[#d5f602]' : 'text-white/60'} />
                    </div>
                    <h3 className="text-lg font-semibold text-white">{title}</h3>
                  </div>

                  <div className="p-3 rounded-lg bg-[#101010] border border-white/[0.07] text-xs space-y-1.5">
                    <div className="flex justify-between text-white/50">
                      <span>Current</span>
                      <span className="text-white font-medium capitalize">{subscriptionTier} ({billingInterval})</span>
                    </div>
                    <div className="flex justify-between text-white/50">
                      <span>New plan</span>
                      <span className="text-[#d5f602] font-medium">{targetPlan?.name || pendingChange.planId} ({pendingChange.interval})</span>
                    </div>
                    {targetPlan && (
                      <div className="flex justify-between text-white/50">
                        <span>New price</span>
                        <span className="text-white font-medium">
                          ${formatPrice(pendingChange.interval === 'monthly' ? targetPlan.monthlyPrice : targetPlan.annualPrice)}/{pendingChange.interval === 'monthly' ? 'mo' : 'yr'}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-white/50 leading-relaxed font-light">{description}</p>
                </>
              );
            })()}

            <div className="pt-3 flex flex-col sm:flex-row gap-2 justify-end">
              <button
                onClick={() => { setIsChangeModalOpen(false); setPendingChange(null); }}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleUpdateSubscription(pendingChange.planId, pendingChange.interval)}
                disabled={pendingAction !== null}
                className="px-4 py-2 rounded-lg bg-[#d5f602] hover:bg-[#e2fa36] text-black text-xs font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {pendingAction ? <Loader2 size={13} className="animate-spin" /> : null}
                <span>Confirm Change</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
