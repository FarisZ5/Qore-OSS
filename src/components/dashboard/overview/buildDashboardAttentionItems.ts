import { DashboardPlanItem, DashboardClientItem } from '../../../hooks/useDashboardOverview';

export interface DashboardAttentionItem {
  id: string;
  type: 'billing' | 'usage' | 'client';
  title: string;
  description: string;
  actionLabel: string;
  actionRoute: string;
  severity: 'critical' | 'warning' | 'info';
}

export interface AttentionInput {
  subscriptionStatus: string;
  aiGenerationsRemaining: number;
  aiGenerationLimit: number;
  clients: DashboardClientItem[];
  workoutPlans: DashboardPlanItem[];
}

export function buildDashboardAttentionItems(input: AttentionInput): DashboardAttentionItem[] {
  const items: DashboardAttentionItem[] = [];

  // Rule 0: Subscription expired or inactive — highest priority
  const isExpired = input.subscriptionStatus === 'expired' || input.subscriptionStatus === 'inactive';
  if (isExpired) {
    items.push({
      id: 'billing-expired',
      type: 'billing',
      title: 'Subscription expired',
      description: 'Choose a plan to restore access to AI workout generation.',
      actionLabel: 'View Plans',
      actionRoute: '/dashboard/subscription',
      severity: 'critical',
    });
  }

  // Rule 1: Billing past due
  if (input.subscriptionStatus === 'past_due') {
    items.push({
      id: 'billing-past-due',
      type: 'billing',
      title: 'Payment Action Required',
      description: 'Your last subscription payment was unsuccessful. Update your billing details to maintain uninterrupted access.',
      actionLabel: 'Update Billing',
      actionRoute: '/dashboard/subscription',
      severity: 'critical',
    });
  }

  // Rule 2: Low AI usage (< 15% or < 10 remaining) — only when subscription is active
  if (!isExpired && input.subscriptionStatus !== 'past_due') {
    const limit = input.aiGenerationLimit;
    const remaining = input.aiGenerationsRemaining;
    const isLowUsage = limit > 0 && remaining <= Math.min(10, Math.ceil(limit * 0.15));

    if (isLowUsage && items.length < 3) {
      items.push({
        id: 'ai-low-usage',
        type: 'usage',
        title: `${remaining} AI generation${remaining === 1 ? '' : 's'} remaining`,
        description: `You are approaching your plan limit (${remaining} of ${limit} remaining). Upgrade your plan for additional generations.`,
        actionLabel: 'View Plan Options',
        actionRoute: '/dashboard/subscription',
        severity: 'warning',
      });
    }
  }

  // Rule 3: Client without workout plan
  if (input.clients.length > 0 && input.workoutPlans.length === 0 && items.length < 3) {
    const unassignedClient = input.clients[0];
    items.push({
      id: `client-no-plan-${unassignedClient.id}`,
      type: 'client',
      title: 'No workout plan generated',
      description: `${unassignedClient.fullName} does not have an assigned workout program yet.`,
      actionLabel: 'Generate Plan',
      actionRoute: '/dashboard/ai-generator',
      severity: 'info',
    });
  }

  return items.slice(0, 3);
}
