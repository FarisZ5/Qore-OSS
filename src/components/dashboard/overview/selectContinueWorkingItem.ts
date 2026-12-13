import { DashboardPlanItem, DashboardClientItem } from '../../../hooks/useDashboardOverview';

export interface ContinueWorkingItem {
  type: 'plan' | 'client';
  id: string;
  sourceAttentionId?: string | null;
  meta: string;
  title: string;
  subtitle: string;
  timestamp?: string;
  primaryActionLabel: string;
  primaryActionRoute: string;
  /** Optional subtle text link beneath the primary action */
  tertiaryActionLabel?: string;
  tertiaryActionRoute?: string;
}

export function selectContinueWorkingItem(
  plans: DashboardPlanItem[],
  clients: DashboardClientItem[]
): ContinueWorkingItem | null {
  // Priority 1: Most recently created/updated workout plan
  if (plans.length > 0) {
    const latestPlan = plans[0];
    return {
      type: 'plan',
      id: latestPlan.id,
      sourceAttentionId: null,
      meta: 'CONTINUE WORKING',
      title: latestPlan.clientName ? `${latestPlan.clientName} — ${latestPlan.goal}` : latestPlan.goal,
      subtitle: `Client: ${latestPlan.clientName || 'Personal'} · ${latestPlan.totalExercises} exercises programmed`,
      timestamp: latestPlan.createdAt,
      primaryActionLabel: 'Continue Editing',
      primaryActionRoute: '/dashboard/builder',
    };
  }

  // Priority 2: Client needing a workout plan — single Create Plan action
  if (clients.length > 0) {
    const latestClient = clients[0];
    return {
      type: 'client',
      id: latestClient.id,
      sourceAttentionId: `client-no-plan-${latestClient.id}`,
      meta: 'NEXT STEP',
      title: `Create a workout plan for ${latestClient.fullName}`,
      subtitle: 'This client does not currently have a workout plan.',
      timestamp: latestClient.createdAt || new Date().toISOString(),
      primaryActionLabel: 'Create Plan',
      primaryActionRoute: '/dashboard/ai-generator',
      // No client-detail route exists — link opens the client list
      tertiaryActionLabel: 'Open client profile',
      tertiaryActionRoute: '/dashboard/clients',
    };
  }

  return null;
}
