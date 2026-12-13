import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Search, Plus, AlertTriangle } from 'lucide-react';
import { usePlanUsage } from '../../hooks/usePlanUsage';
import { PlanUsageProvider } from '../../contexts/PlanUsageContext';
import CommandPaletteModal from './CommandPaletteModal';
import DashboardSidebar from './DashboardSidebar';
import MobileDashboardHeader from './MobileDashboardHeader';
import MobileBottomNavigation from './MobileBottomNavigation';
import MobileMoreSheet from './MobileMoreSheet';
import { supabase } from '../../lib/supabaseClient';

function TrialNotice() {
  const navigate = useNavigate();
  const { subscriptionStatus, trialEndsAt } = usePlanUsage();
  if (subscriptionStatus !== 'on_trial' || !trialEndsAt) return null;
  const endDate = new Date(trialEndsAt);
  const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / 86_400_000));
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0b0b0b] p-3.5 text-xs text-white/80 sm:flex-row sm:items-center sm:justify-between" role="status">
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#d5f602]" />
        <p>
          <strong className="font-medium text-white">{daysRemaining} day{daysRemaining === 1 ? '' : 's'} remaining in trial.</strong> Ends {endDate.toLocaleDateString(undefined, { dateStyle: 'long' })}.
        </p>
      </div>
      <button onClick={() => navigate('/dashboard/subscription')} className="shrink-0 rounded-lg bg-[#d5f602] px-3.5 py-1.5 font-medium text-black hover:bg-[#e2fa36] transition-colors cursor-pointer">
        Manage Billing
      </button>
    </div>
  );
}

// ─── Workspace Header (Desktop Greeting & Search Bar) ─────────────────────────

function DashboardHeader({ onOpenCommand }: { onOpenCommand: () => void }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { aiGenerationsRemaining } = usePlanUsage();
  const [clientCount, setClientCount] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from('clients')
      .select('metadata')
      .eq('coach_id', user.id)
      .then(({ data }) => {
        if (data) setClientCount(data.filter(row => String(row.metadata?.status ?? 'active').toLowerCase() === 'active').length);
      });
  }, [user]);

  const displayName = user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Coach';

  // Time-aware greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <header className="hidden lg:flex w-full mb-8 pb-6 border-b border-white/[0.07] flex-col md:flex-row md:items-end justify-between gap-4">
      {/* Greeting & Real Meta */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          {greeting}, {displayName}.
        </h1>
        <p className="text-xs sm:text-sm text-white/50 font-light">
          {clientCount} active client{clientCount === 1 ? '' : 's'} · {aiGenerationsRemaining} AI generations remaining
        </p>
      </div>

      {/* Header Controls */}
      <div className="flex items-center gap-3 self-start md:self-auto">
        <button
          onClick={onOpenCommand}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0b0b0b] border border-white/10 text-xs text-white/50 hover:text-white transition-colors cursor-pointer"
        >
          <Search size={14} className="text-white/40" />
          <span className="hidden sm:inline">Search...</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-white/10 text-white/50">⌘K</kbd>
        </button>

        {/* Primary Action Button */}
        <button
          onClick={() => navigate('/dashboard/builder')}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#d5f602] text-black font-semibold text-xs hover:bg-[#e2fa36] transition-colors cursor-pointer shadow-sm"
        >
          <Plus size={15} strokeWidth={2} />
          <span>New Workout</span>
        </button>
      </div>
    </header>
  );
}

// ─── Dashboard Layout Wrapper ────────────────────────────────────────────────

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const location = useLocation();

  const isSubscriptionPage = location.pathname === '/dashboard/subscription';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <PlanUsageProvider>
      <div className="dashboard-layout min-h-[100dvh] bg-[#050505] text-white flex flex-col lg:flex-row font-sans selection:bg-[#d5f602] selection:text-black relative" id="dashboard-layout">

        {/* Desktop Sidebar (lg:flex fixed left-0 w-[248px]) */}
        <DashboardSidebar />

        {/* Mobile Top Header (lg:hidden sticky top-0) */}
        <MobileDashboardHeader onOpenCommand={() => setCommandPaletteOpen(true)} />

        {/* Mobile Bottom Navigation Bar (lg:hidden fixed bottom-0) */}
        <MobileBottomNavigation
          isMoreOpen={isMoreOpen}
          onToggleMore={() => setIsMoreOpen(!isMoreOpen)}
        />

        {/* Mobile More Sheet */}
        <MobileMoreSheet
          isOpen={isMoreOpen}
          onClose={() => setIsMoreOpen(false)}
        />

        {/* Command Palette Modal */}
        <CommandPaletteModal
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />

        {/* Main Content Viewport with Responsive Bottom Safe-Area Padding */}
        <div className="flex-1 flex flex-col min-w-0 ml-0 lg:ml-[248px]">
          <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-[1400px] w-full mx-auto pb-[calc(80px+env(safe-area-inset-bottom))] lg:pb-10">
            {!isSubscriptionPage && <TrialNotice />}
            {children}
          </main>
        </div>
      </div>
    </PlanUsageProvider>
  );
}
