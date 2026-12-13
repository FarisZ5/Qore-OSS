import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import DashboardLayout from '../components/dashboard/DashboardLayout';

const OverviewPage = lazy(() => import('../components/dashboard/OverviewPage'));
const WorkoutBuilder = lazy(() => import('../components/dashboard/WorkoutBuilder'));
const ExerciseLibrary = lazy(() => import('../components/dashboard/ExerciseLibrary'));
const FitnessCalculator = lazy(() => import('../components/dashboard/FitnessCalculator'));
const ClientsPage = lazy(() => import('../components/dashboard/clients/ClientsPage'));
const AIGeneratorPage = lazy(() => import('../components/dashboard/ai/AIGeneratorPage'));
const SubscriptionPage = lazy(() => import('../components/dashboard/SubscriptionPage'));
const NutritionPage = lazy(() => import('../components/dashboard/NutritionPage'));
const SettingsPage = lazy(() => import('../components/dashboard/SettingsPage'));

// ─── Dashboard Page (Layout + Sub-Routes) ────────────────────────────────────

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <Suspense fallback={<div className="min-h-[40vh] grid place-items-center text-sm text-white/50">Loading workspace…</div>}>
        <Routes>
          <Route index element={<OverviewPage />} />
          <Route path="clients" element={<ClientsPage />} />
          <Route path="ai-generator" element={<AIGeneratorPage />} />
          <Route path="builder" element={<WorkoutBuilder />} />
          <Route path="library" element={<ExerciseLibrary />} />
          <Route path="nutrition" element={<NutritionPage />} />
          <Route path="calculators" element={<FitnessCalculatorPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="subscription" element={<SubscriptionPage />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}

// ─── Calculator Page Wrapper ─────────────────────────────────────────────────

function FitnessCalculatorPage() {
  return (
    <div>
      <div className="dashboard-title-area">
        <h1 className="dashboard-title font-instrument">Fitness Calculators</h1>
        <p className="dashboard-subtitle font-inter">
          Professional-grade tools to assess your clients' metrics and design evidence-based programs.
        </p>
      </div>
      <FitnessCalculator />
    </div>
  );
}
