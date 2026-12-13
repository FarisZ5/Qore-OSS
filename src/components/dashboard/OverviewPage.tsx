import React from 'react';
import { useDashboardOverview } from '../../hooks/useDashboardOverview';
import { usePlanUsage } from '../../hooks/usePlanUsage';

import { OverviewHeader } from './overview/OverviewHeader';
import { ContinueWorkingPanel } from './overview/ContinueWorkingPanel';
import { QuickActions } from './overview/QuickActions';
import { NeedsAttentionSection } from './overview/NeedsAttentionSection';
import { ClientOverviewSection } from './overview/ClientOverviewSection';
import { AIUsagePanel } from './overview/AIUsagePanel';
import { ExploreQoreSection } from './overview/ExploreQoreSection';
import { OverviewSkeleton } from './overview/OverviewSkeleton';
import { OverviewSectionError } from './overview/OverviewSectionError';

import { selectContinueWorkingItem } from './overview/selectContinueWorkingItem';
import { buildDashboardAttentionItems } from './overview/buildDashboardAttentionItems';

export default function OverviewPage() {
  const {
    userDisplayName,
    clients,
    workoutPlans,
    loading,
    error,
    refresh,
  } = useDashboardOverview();

  const {
    subscriptionStatus,
    aiGenerationsRemaining,
    aiGenerationLimit,
  } = usePlanUsage();

  if (loading) {
    return <OverviewSkeleton />;
  }

  // Derive feature items deterministically
  const continueItem = selectContinueWorkingItem(workoutPlans, clients);

  const attentionItems = buildDashboardAttentionItems({
    subscriptionStatus,
    aiGenerationsRemaining,
    aiGenerationLimit,
    clients,
    workoutPlans,
  });

  const hasActivity = clients.length > 0 || workoutPlans.length > 0;

  // Deduplicate: filter attention items that are already shown as primary workspace item
  const visibleAttentionItems = continueItem?.sourceAttentionId
    ? attentionItems.filter((item) => item.id !== continueItem.sourceAttentionId)
    : attentionItems;

  return (
    <div className="space-y-8 pb-12">
      {/* Error Alert */}
      {error && (
        <OverviewSectionError message={error} onRetry={refresh} />
      )}

      {/* 1. Page Header — single CTA */}
      <OverviewHeader
        displayName={userDisplayName}
        hasActivity={hasActivity}
      />

      {/* 2. Main Row: Next Step / Continue Working (2fr) + Plan & Usage (1fr) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2">
          <ContinueWorkingPanel item={continueItem} />
        </div>
        <div className="lg:col-span-1">
          <AIUsagePanel />
        </div>
      </div>

      {/* 3. Quick Actions — 3 compact shortcuts */}
      <QuickActions />

      {/* 4. Needs Attention — only when real items exist */}
      <NeedsAttentionSection
        items={visibleAttentionItems}
      />

      {/* 5. Clients — up to 3 rows + View all */}
      <ClientOverviewSection clients={clients} />

      {/* 6. Explore QORE — only unique features */}
      <ExploreQoreSection />
    </div>
  );
}
