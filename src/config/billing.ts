export type PaidPlanId = 'starter' | 'pro' | 'elite';
export type LegacyPlanId = 'studio';
export type InternalPlanId = PaidPlanId | LegacyPlanId;
export type PublicPlanId = PaidPlanId;
export type BillingInterval = 'monthly' | 'annual';

export type BillingPlan = {
  id: PublicPlanId;
  name: 'Starter' | 'Pro' | 'Elite';
  subtitle: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  clientLimit: number;
  aiGenerationLimit: number;
  features: string[];
  popular?: boolean;
  purchasable: true;
};

export const BILLING_PLANS: BillingPlan[] = [
  {
    id: 'starter', name: 'Starter', subtitle: 'Start Coaching Professionally',
    description: 'For new coaches managing their first clients and creating professional workout programs with AI.',
    monthlyPrice: 9.99, annualPrice: 99.99, clientLimit: 20, aiGenerationLimit: 20, purchasable: true,
    features: ['Up to 20 active clients', '20 successful AI workout generations per monthly usage period', 'Unlimited manual workout editing', 'Qore PDF exports with coach name', 'Exercise tutorial QR codes', 'Fitness calculators'],
  },
  {
    id: 'pro', name: 'Pro', subtitle: 'Grow Your Client Roster',
    description: 'For growing coaches who need more client capacity and AI workout generations.',
    monthlyPrice: 24.99, annualPrice: 249.99, clientLimit: 50, aiGenerationLimit: 75, purchasable: true, popular: true,
    features: ['Up to 50 active clients', '75 successful AI workout generations per monthly usage period', 'Everything currently available in Starter', 'Client progress tracking', 'Program history'],
  },
  {
    id: 'elite', name: 'Elite', subtitle: 'Create More. Coach More.',
    description: 'For established online coaches who want to serve more clients and deliver consistently professional programs.',
    monthlyPrice: 49.99, annualPrice: 499.99, clientLimit: 100, aiGenerationLimit: 200, purchasable: true,
    features: ['Up to 100 active clients', '200 successful AI workout generations per monthly usage period', 'Everything currently available in Pro', 'Client progress tracking', 'Program history'],
  },
];

export const PAID_PLAN_IDS: PaidPlanId[] = ['starter', 'pro', 'elite'];
export const PLAN_BY_ID = Object.fromEntries(BILLING_PLANS.map(plan => [plan.id, plan])) as Record<PublicPlanId, BillingPlan>;
export const TRIAL_DAYS = 7;

// Studio is intentionally not public or purchasable. These values preserve access
// for any legacy Studio subscriptions already related to the existing internal key.
const LEGACY_LIMITS: Record<LegacyPlanId, { ai: number; clients: number }> = {
  studio: { ai: 200, clients: 75 },
};

export function formatPrice(value: number) { return value.toFixed(2); }
export function getAIPlanLimit(tier: string) {
  const normalized = tier.toLowerCase().replace(/ (plan|annual|yearly)/gi, '').replace(/(plan|annual|yearly)/gi, '').trim() as InternalPlanId;
  if (normalized === 'studio') return LEGACY_LIMITS.studio.ai;
  return PLAN_BY_ID[normalized as PublicPlanId]?.aiGenerationLimit ?? 0;
}
export function getClientPlanLimit(tier: string) {
  const normalized = tier.toLowerCase().replace(/ (plan|annual|yearly)/gi, '').replace(/(plan|annual|yearly)/gi, '').trim() as InternalPlanId;
  if (normalized === 'studio') return LEGACY_LIMITS.studio.clients;
  return PLAN_BY_ID[normalized as PublicPlanId]?.clientLimit ?? 0;
}
