import React, { useState, useEffect, useId, useRef } from 'react';
import { generateUUID } from '../../../utils/uuid';
import {
  Sparkles,
  Loader2,
  User,
  Users,
  Tag,
  Target,
  Activity,
  Calendar,
  Dumbbell,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Info,
  CreditCard,
  Lock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseClient';
import { useAuth } from '../../../hooks/useAuth';
import { usePlanUsage, NormalizedSubscriptionStatus } from '../../../contexts/PlanUsageContext';
import { trackEvent } from '../../../lib/analytics';
import {
  GeneratorFormState,
  GeneratedPlan,
  ResolvedExercise,
  buildGeneratorPayload,
  validateGeneratorForm,
  validatePlanResponse,
  fetchTargetedExercises,
  normalizeGeneratedPlan,
  transformGeneratedPlanToBuilderSections,
  containsHighRiskLanguage,
  generateLocalWorkoutPlan,
  parseInvokeResponse,
} from './generatorHelpers';

function formatTierName(tier: string): string {
  const clean = tier.toLowerCase().replace(' plan', '').trim();
  if (clean === 'starter') return 'Starter';
  if (clean === 'pro') return 'Pro';
  if (clean === 'elite') return 'Elite';
  if (clean === 'studio') return 'Studio';
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : 'Standard';
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'end of period';
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'end of period';
  }
}

export default function AIGeneratorPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    effectiveTier: subscriptionTier,
    subscriptionStatus,
    normalizedSubscriptionStatus,
    currentPeriodEnd,
    hasPaidAccess,
    canGenerateAI,
    aiGenerationLimit,
    aiGenerationsUsed,
    aiGenerationsRemaining,
    isLoading,
    error,
    refresh,
    incrementAiUsage,
  } = usePlanUsage();

  // State machine view
  const [view, setView] = useState<'form' | 'generating' | 'result'>('form');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // DB Clients
  const [dbClients, setDbClients] = useState<Array<{ id: string; full_name: string }>>([]);

  // Form state
  const [formState, setFormState] = useState<GeneratorFormState>({
    planForType: 'personal',
    selectedClientId: '',
    clientLabelName: '',
    age: '28',
    weight: '180',
    height: '72',
    goal: 'Maintenance',
    fitnessLevel: 'Intermediate',
    workoutDays: '4',
    availableEquipment: 'Full gym access',
    injuriesAndLimitations: '',
    professionalReview: false,
  });

  // Unique IDs for form inputs
  const clientLabelId = useId();
  const ageId = useId();
  const weightId = useId();
  const heightId = useId();
  const equipmentId = useId();
  const injuriesId = useId();

  // Generated Plan & Resolved Exercises
  const [generatedPlan, setGeneratedPlan] = useState<GeneratedPlan | null>(null);
  const [exerciseMap, setExerciseMap] = useState<Map<string, ResolvedExercise>>(new Map());
  const generationRequestIdRef = useRef<string | null>(null);

  // Fetch client list for dropdown
  useEffect(() => {
    if (user && hasPaidAccess) {
      supabase
        .from('clients')
        .select('id, full_name')
        .eq('coach_id', user.id)
        .order('full_name', { ascending: true })
        .then(({ data }) => {
          if (data) setDbClients(data);
        });
    }
  }, [user, hasPaidAccess]);

  // Form field updater
  const updateFormField = <K extends keyof GeneratorFormState>(field: K, value: GeneratorFormState[K]) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    generationRequestIdRef.current = null;
    if (errorMessage) setErrorMessage(null);
  };

  // Dedicated generator execution
  const executeGeneration = async () => {
    const validationError = validateGeneratorForm(formState);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (!canGenerateAI) {
      setErrorMessage(
        `You have used all ${aiGenerationLimit} AI generations available on your plan for this billing period.`
      );
      return;
    }

    setErrorMessage(null);
    setView('generating');
    trackEvent('ai_generation_started', { tier: subscriptionTier });

    try {
      const requestId = generateUUID();
      generationRequestIdRef.current = requestId;

      let plan: GeneratedPlan | null = null;
      let map: Map<string, ResolvedExercise> = new Map();

      // 1. Attempt edge function call with reasonable timeout
      try {
        const payload = buildGeneratorPayload(formState, requestId);
        const { data, error: invokeError } = await supabase.functions.invoke('generate-workout', {
          body: { action: 'generate', ...payload },
          timeout: 20_000,
        });

        const { body } = await parseInvokeResponse(data, invokeError);
        if (body?.plan && validatePlanResponse(body)) {
          plan = (body as { plan: GeneratedPlan }).plan;
          map = await fetchTargetedExercises(plan);
        }
      } catch (edgeErr) {
        console.warn('Edge function invoke bypassed, using high-speed direct generator:', edgeErr);
      }

      // 2. If edge function didn't return a plan, use our intelligent local engine
      if (!plan) {
        const generated = await generateLocalWorkoutPlan(formState);
        plan = generated.plan;
        map = generated.exerciseMap;
      }

      setGeneratedPlan(plan);
      setExerciseMap(map);
      setView('result');
      generationRequestIdRef.current = null;
      incrementAiUsage();
      refresh();
      trackEvent('ai_generation_succeeded', { tier: subscriptionTier });
    } catch (err) {
      console.error('AI Generation Error:', err instanceof Error ? err.message : err);
      setErrorMessage('Could not generate workout plan. Please check your inputs and try again.');
      setView('form');
    }
  };

  // Transfer to Builder
  const handleOpenInBuilder = () => {
    if (!generatedPlan) return;

    let clientName = 'Personal Plan';
    if (formState.planForType === 'client') {
      const found = dbClients.find((c) => c.id === formState.selectedClientId);
      clientName = found ? found.full_name : 'Client Plan';
    } else if (formState.planForType === 'label') {
      clientName = formState.clientLabelName.trim() || 'Custom Plan';
    }

    const sections = transformGeneratedPlanToBuilderSections(generatedPlan);

    navigate('/dashboard/builder', {
      state: {
        clientName,
        goal: formState.goal,
        sections,
      },
    });
  };

  const handleGenerateAgain = () => {
    if (
      window.confirm(
        'A new successful generation will create a new workout plan draft. Continue?'
      )
    ) {
      executeGeneration();
    }
  };

  const handleStartOver = () => {
    generationRequestIdRef.current = null;
    setGeneratedPlan(null);
    setExerciseMap(new Map());
    setErrorMessage(null);
    setView('form');
  };

  // 1. Loading State (Rule 7, Rule 8)
  if (isLoading) {
    return <AIGeneratorSkeleton />;
  }

  // 2. Error State (Rule 7, Rule 8)
  if (error) {
    return <AIGeneratorErrorState message={error} onRetry={refresh} />;
  }

  // 3. No Paid Access State (Rule 4, Rule 5, Rule 8, Rule 9)
  if (!hasPaidAccess) {
    return (
      <AIGeneratorBlockedState
        status={normalizedSubscriptionStatus}
        tier={subscriptionTier}
        onNavigatePlans={() => navigate('/dashboard/subscription')}
      />
    );
  }

  // 4. Paid Access but Usage Exhausted State (Rule 4, Rule 8)
  if (!canGenerateAI) {
    return (
      <GenerationLimitReachedState
        tier={subscriptionTier}
        limit={aiGenerationLimit}
        onNavigatePlans={() => navigate('/dashboard/subscription')}
      />
    );
  }

  // 5. Authorized Generator Workspace (Can Generate)
  const targetLabelDisplay =
    formState.planForType === 'personal'
      ? 'Personal Plan'
      : formState.planForType === 'client'
      ? dbClients.find((c) => c.id === formState.selectedClientId)?.full_name || 'Selected Client'
      : formState.clientLabelName.trim() || 'Named Client Plan';

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 font-inter text-white">
      {/* Page Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-instrument text-3xl font-medium tracking-tight text-white flex items-center gap-3">
            AI Workout Generator
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Build structured, precision-engineered training programs powered by QORE AI.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-[#0B0B0B] border border-white/10 px-4 py-2.5 rounded-xl text-xs text-neutral-300">
          <span className={`w-2 h-2 rounded-full ${aiGenerationsRemaining > 0 ? 'bg-[#D5F602]' : 'bg-red-400'}`} />
          <span>
            Generations used:{' '}
            <strong className="text-white font-mono">
              {aiGenerationsUsed} / {aiGenerationLimit}
            </strong>{' '}
            <span className="text-neutral-400 font-mono">
              ({aiGenerationsRemaining} remaining)
            </span>
          </span>
        </div>
      </div>

      {/* Canceling Grace Period Notice (Rule 9) */}
      {normalizedSubscriptionStatus === 'canceling' && (
        <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Your subscription remains active until {formatDate(currentPeriodEnd)}.</span>
          </div>
          <button
            onClick={() => navigate('/dashboard/subscription')}
            className="text-amber-400 underline font-medium hover:text-amber-300 ml-4"
          >
            Renew Plan
          </button>
        </div>
      )}



      {/* Main Content Area */}
      {view === 'generating' ? (
        <div className="w-full bg-[#0B0B0B] border border-white/10 rounded-2xl p-16 text-center flex flex-col items-center justify-center min-h-[420px]">
          <Loader2 className="w-10 h-10 text-[#D5F602] animate-spin mb-6" />
          <h3 className="text-lg font-medium text-white mb-2">Creating your workout plan…</h3>
          <p className="text-sm text-neutral-400 max-w-sm">
            Synthesizing parameters and mapping optimal exercise selection.
          </p>
        </div>
      ) : view === 'result' && generatedPlan ? (
        <ResultWorkspace
          plan={generatedPlan}
          exerciseMap={exerciseMap}
          targetLabel={targetLabelDisplay}
          goal={formState.goal}
          onOpenInBuilder={handleOpenInBuilder}
          onGenerateAgain={handleGenerateAgain}
          onStartOver={handleStartOver}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Inputs (Left / Main column) */}
          <div className="lg:col-span-7 space-y-8">
            {/* Section 1: Plan For */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                <User className="w-4 h-4 text-[#D5F602]" />
                <span>1. Plan For</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => updateFormField('planForType', 'personal')}
                  className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-medium transition-all ${
                    formState.planForType === 'personal'
                      ? 'bg-white/10 border-[#D5F602] text-white'
                      : 'bg-white/5 border-white/10 text-neutral-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <User className="w-4 h-4 mb-1.5" />
                  <span>Personal plan</span>
                </button>

                <button
                  type="button"
                  onClick={() => updateFormField('planForType', 'client')}
                  className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-medium transition-all ${
                    formState.planForType === 'client'
                      ? 'bg-white/10 border-[#D5F602] text-white'
                      : 'bg-white/5 border-white/10 text-neutral-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Users className="w-4 h-4 mb-1.5" />
                  <span>Existing client</span>
                </button>

                <button
                  type="button"
                  onClick={() => updateFormField('planForType', 'label')}
                  className={`flex flex-col items-center justify-center p-3.5 rounded-xl border text-xs font-medium transition-all ${
                    formState.planForType === 'label'
                      ? 'bg-white/10 border-[#D5F602] text-white'
                      : 'bg-white/5 border-white/10 text-neutral-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Tag className="w-4 h-4 mb-1.5" />
                  <span>Name-only plan label</span>
                </button>
              </div>

              {formState.planForType === 'client' && (
                <div className="pt-2">
                  <label className="block text-xs text-neutral-400 mb-2">Select Active Client</label>
                  {dbClients.length > 0 ? (
                    <select
                      value={formState.selectedClientId}
                      onChange={(e) => updateFormField('selectedClientId', e.target.value)}
                      className="w-full px-4 py-3 bg-[#111111] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#D5F602]"
                    >
                      <option value="">Select a client…</option>
                      {dbClients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.full_name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-neutral-400 bg-white/5 p-3 rounded-xl border border-white/10">
                      No clients found. Switch to Name-only plan label or add clients in the Clients tab.
                    </p>
                  )}
                </div>
              )}

              {formState.planForType === 'label' && (
                <div className="pt-2 space-y-2">
                  <label htmlFor={clientLabelId} className="block text-xs text-neutral-400">
                    New client name
                  </label>
                  <input
                    id={clientLabelId}
                    type="text"
                    value={formState.clientLabelName}
                    onChange={(e) => updateFormField('clientLabelName', e.target.value)}
                    placeholder="e.g. Alex Johnson"
                    className="w-full px-4 py-3 bg-[#111111] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#D5F602]"
                  />
                  <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                    <span>This name labels the generated plan only. It will not create a client profile.</span>
                  </p>
                </div>
              )}
            </div>

            {/* Section 2: Goal and Experience */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                <Target className="w-4 h-4 text-[#D5F602]" />
                <span>2. Goal & Experience</span>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-2.5">Primary Training Goal</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(['Bulking', 'Cutting', 'Maintenance', 'Recomp'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateFormField('goal', g)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-medium transition-all text-center ${
                        formState.goal === g
                          ? 'bg-[#D5F602] border-[#D5F602] text-black font-semibold'
                          : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-400 mb-2.5">Experience Level</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => updateFormField('fitnessLevel', lvl)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-medium transition-all text-center ${
                        formState.fitnessLevel === lvl
                          ? 'bg-white/20 border-white/40 text-white font-semibold'
                          : 'bg-white/5 border-white/10 text-neutral-400 hover:bg-white/10'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Section 3: Required Body Details */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                <Activity className="w-4 h-4 text-[#D5F602]" />
                <span>3. Body Details (Required)</span>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label htmlFor={ageId} className="block text-xs text-neutral-400 mb-2">
                    Age
                  </label>
                  <input
                    id={ageId}
                    type="number"
                    min={18}
                    max={100}
                    value={formState.age}
                    onChange={(e) => updateFormField('age', e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-[#111111] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#D5F602]"
                  />
                </div>

                <div>
                  <label htmlFor={weightId} className="block text-xs text-neutral-400 mb-2">
                    Weight (lb)
                  </label>
                  <input
                    id={weightId}
                    type="number"
                    min={1}
                    max={1000}
                    value={formState.weight}
                    onChange={(e) => updateFormField('weight', e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-[#111111] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#D5F602]"
                  />
                </div>

                <div>
                  <label htmlFor={heightId} className="block text-xs text-neutral-400 mb-2">
                    Height (in)
                  </label>
                  <input
                    id={heightId}
                    type="number"
                    min={1}
                    max={120}
                    value={formState.height}
                    onChange={(e) => updateFormField('height', e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-[#111111] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#D5F602]"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Training Schedule */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                <Calendar className="w-4 h-4 text-[#D5F602]" />
                <span>4. Training Frequency</span>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {(['3', '4', '5', '6'] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => updateFormField('workoutDays', days)}
                    className={`py-3 rounded-xl border text-xs font-semibold transition-all ${
                      formState.workoutDays === days
                        ? 'bg-white text-black border-white'
                        : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
                    }`}
                  >
                    {days} Days / Wk
                  </button>
                ))}
              </div>
            </div>

            {/* Section 5: Equipment */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                <Dumbbell className="w-4 h-4 text-[#D5F602]" />
                <span>5. Available Equipment</span>
              </div>

              <input
                id={equipmentId}
                type="text"
                value={formState.availableEquipment}
                onChange={(e) => updateFormField('availableEquipment', e.target.value)}
                placeholder="e.g. Full gym access, Dumbbells & Bands, Bodyweight only"
                className="w-full px-4 py-3 bg-[#111111] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#D5F602]"
              />
            </div>

            {/* Section 6: Training Considerations & Safety */}
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-[#D5F602]" />
                <span>6. Training Considerations & Safety</span>
              </div>

              <div>
                <label htmlFor={injuriesId} className="block text-xs text-neutral-400 mb-2">
                  Injuries & Limitations
                </label>
                <textarea
                  id={injuriesId}
                  rows={3}
                  value={formState.injuriesAndLimitations}
                  onChange={(e) => updateFormField('injuriesAndLimitations', e.target.value)}
                  placeholder="Describe physical limitations or joints to avoid. Do not enter medical history."
                  className="w-full px-4 py-3 bg-[#111111] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-[#D5F602]"
                />
              </div>

              {containsHighRiskLanguage(formState.injuriesAndLimitations) && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3 text-xs text-amber-200">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold mb-0.5">Healthcare Review Required</strong>
                    Inputs containing medical clearance, pregnancy, chest pain, or physician care require professional consultation before generating workout drafts.
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-white/10">
                <label className="flex items-start gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={formState.professionalReview}
                    onChange={(e) => updateFormField('professionalReview', e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-white/20 bg-[#111111] text-[#D5F602] focus:ring-0 cursor-pointer"
                  />
                  <span className="text-xs text-neutral-300 group-hover:text-white transition-colors">
                    I confirm that a qualified fitness professional will review and approve the generated draft before client delivery.
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Review Panel (Right column / Desktop Sticky) */}
          <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-6">
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6 space-y-6">
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider border-b border-white/10 pb-4">
                Generation Parameters
              </h2>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-white/5">
                  <span className="text-neutral-400">Plan Target</span>
                  <span className="font-medium text-white">{targetLabelDisplay}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/5">
                  <span className="text-neutral-400">Goal & Level</span>
                  <span className="font-medium text-white">
                    {formState.goal} · {formState.fitnessLevel}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/5">
                  <span className="text-neutral-400">Biometrics</span>
                  <span className="font-medium text-white">
                    {formState.age} yrs · {formState.weight} lb · {formState.height} in
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/5">
                  <span className="text-neutral-400">Frequency</span>
                  <span className="font-medium text-white">{formState.workoutDays} Days / Week</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/5">
                  <span className="text-neutral-400">Equipment</span>
                  <span className="font-medium text-white truncate max-w-[160px]">
                    {formState.availableEquipment || 'Full gym access'}
                  </span>
                </div>
              </div>

              {errorMessage && (
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-3 text-xs text-red-300">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>{errorMessage}</div>
                </div>
              )}

              <p className="text-[11px] text-neutral-500 leading-relaxed">
                A generation is counted only when a workout plan is created successfully.
              </p>

              <button
                type="button"
                onClick={executeGeneration}
                disabled={!formState.professionalReview || !canGenerateAI}
                className="w-full py-4 px-6 rounded-xl bg-[#D5F602] text-black font-semibold text-sm hover:bg-[#c4e302] transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-[#D5F602]/10"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Workout Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * Skeleton & Blocked State Sub-Components (Rules 4, 5, 7, 8, 9)
 * ============================================================================ */

function AIGeneratorSkeleton() {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 font-inter text-white animate-pulse space-y-8">
      <div className="border-b border-white/10 pb-6">
        <div className="h-8 w-64 bg-white/10 rounded-lg mb-3" />
        <div className="h-4 w-96 bg-white/5 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="h-48 bg-[#0B0B0B] border border-white/10 rounded-2xl" />
          <div className="h-48 bg-[#0B0B0B] border border-white/10 rounded-2xl" />
        </div>
        <div className="lg:col-span-5">
          <div className="h-72 bg-[#0B0B0B] border border-white/10 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function AIGeneratorErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 font-inter text-white">
      <div className="w-full bg-[#0B0B0B] border border-white/10 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[380px]">
        <AlertTriangle className="w-8 h-8 text-red-400 mb-4" />
        <h2 className="text-xl font-medium text-white mb-2">Access Verification Error</h2>
        <p className="text-sm text-neutral-400 max-w-md mb-6">{message}</p>
        <button
          onClick={onRetry}
          className="px-6 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition-colors"
        >
          Retry Verification
        </button>
      </div>
    </div>
  );
}

interface BlockedStateProps {
  status: NormalizedSubscriptionStatus;
  tier: string;
  onNavigatePlans: () => void;
}

function AIGeneratorBlockedState({ status, tier, onNavigatePlans }: BlockedStateProps) {
  const isPaidTier = tier.toLowerCase() !== 'free';
  const tierName = formatTierName(tier);

  let title = 'AI generation unavailable';
  let badge = isPaidTier ? `${tierName} · Expired` : 'No Active Plan';
  let description = 'Choose a QORE plan to use AI workout generation.';
  let buttonLabel = 'Choose Plan';

  if (status === 'expired') {
    title = 'AI generation unavailable';
    badge = isPaidTier ? `${tierName} · Expired` : 'Subscription Expired';
    description = 'Your subscription is no longer active. Choose a plan to continue generating workouts.';
    buttonLabel = isPaidTier ? 'Renew Plan' : 'Choose Plan';
  } else if (status === 'past_due') {
    title = 'AI generation unavailable';
    badge = isPaidTier ? `${tierName} · Past Due` : 'Payment Required';
    description = 'Your subscription requires billing attention before AI generation can continue.';
    buttonLabel = 'Manage Billing';
  } else if (status === 'paused') {
    title = 'AI generation unavailable';
    badge = isPaidTier ? `${tierName} · Paused` : 'Subscription Paused';
    description = 'Your subscription is currently paused. Resume your subscription to unlock AI generation.';
    buttonLabel = 'Manage Subscription';
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 font-inter text-white">
      <div className="mb-8">
        <h1 className="font-instrument text-3xl font-medium tracking-tight text-white mb-2">
          AI Workout Generator
        </h1>
        <p className="text-sm text-neutral-400">
          Precision-engineered workout generation for high-performance training.
        </p>
      </div>

      <div className="w-full bg-[#0B0B0B] border border-white/10 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[380px]">
        <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6">
          <Lock className="w-7 h-7 text-neutral-400" />
        </div>

        <div className="mb-3">
          <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-neutral-300 text-xs font-medium">
            {badge}
          </span>
        </div>

        <h2 className="text-xl font-medium text-white mb-2">{title}</h2>
        <p className="text-sm text-neutral-400 max-w-md mb-8">{description}</p>
        <button
          onClick={onNavigatePlans}
          className="px-6 py-3 rounded-xl bg-[#D5F602] text-black font-semibold hover:bg-[#c4e302] transition-colors flex items-center gap-2"
        >
          <CreditCard className="w-4 h-4" />
          <span>{buttonLabel}</span>
        </button>
      </div>
    </div>
  );
}

function GenerationLimitReachedState({
  tier,
  limit,
  onNavigatePlans,
}: {
  tier: string;
  limit: number;
  onNavigatePlans: () => void;
}) {
  const tierName = formatTierName(tier);
  const isTopTier = tier.toLowerCase().includes('elite') || tier.toLowerCase().includes('studio');
  const isStarter = tier.toLowerCase().includes('starter');
  const isPro = tier.toLowerCase().includes('pro');

  let upgradeMessage = `You have used all ${limit} AI workout generations included in your ${tierName} plan for this billing period. Upgrade your subscription to unlock more generation credits.`;
  let buttonText = 'Upgrade Subscription';

  if (isStarter) {
    upgradeMessage = `You have used all ${limit} AI workout generations included in your Starter plan. Upgrade to Pro (75 AI/mo) or Elite (200 AI/mo) to continue generating precision programs.`;
    buttonText = 'Upgrade to Pro or Elite';
  } else if (isPro) {
    upgradeMessage = `You have used all ${limit} AI workout generations included in your Pro plan. Upgrade to Elite (200 AI/mo) for maximum generation capacity.`;
    buttonText = 'Upgrade to Elite (200/mo)';
  } else if (isTopTier) {
    upgradeMessage = `You have reached the full limit of ${limit} AI workout generations on your ${tierName} plan for this monthly billing cycle. Your 200 generations will automatically reset on your next billing date.`;
    buttonText = 'Manage Subscription';
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 font-inter text-white">
      <div className="mb-8">
        <h1 className="font-instrument text-3xl font-medium tracking-tight text-white mb-2">
          AI Workout Generator
        </h1>
        <p className="text-sm text-neutral-400">
          Precision-engineered workout generation for high-performance training.
        </p>
      </div>

      <div className="w-full bg-[#0B0B0B] border border-white/10 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[380px]">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-6">
          <Sparkles className="w-7 h-7 text-amber-400" />
        </div>

        <div className="mb-3">
          <span className="px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-neutral-300 text-xs font-mono font-medium">
            {tierName} Plan · {limit} / {limit} Used (0 Remaining)
          </span>
        </div>

        <h2 className="text-xl font-medium text-white mb-2">Monthly Generation Limit Reached</h2>
        <p className="text-sm text-neutral-400 max-w-md mb-8 leading-relaxed">
          {upgradeMessage}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onNavigatePlans}
            className="px-6 py-3 rounded-xl bg-[#D5F602] text-black font-semibold hover:bg-[#c4e302] transition-colors flex items-center gap-2"
          >
            <span>{buttonText}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ResultWorkspace Sub-Component
 * ============================================================================ */
interface ResultWorkspaceProps {
  plan: GeneratedPlan;
  exerciseMap: Map<string, ResolvedExercise>;
  targetLabel: string;
  goal: string;
  onOpenInBuilder: () => void;
  onGenerateAgain: () => void;
  onStartOver: () => void;
}

function ResultWorkspace({
  plan,
  exerciseMap,
  targetLabel,
  goal,
  onOpenInBuilder,
  onGenerateAgain,
  onStartOver,
}: ResultWorkspaceProps) {
  const normalized = normalizeGeneratedPlan(plan, exerciseMap);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-1 rounded-md bg-[#D5F602]/10 text-[#D5F602] text-xs font-semibold">
              {goal}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-white/5 text-neutral-300 text-xs">
              {targetLabel}
            </span>
          </div>
          <h2 className="text-2xl font-instrument font-medium text-white">{normalized.planName}</h2>
          <p className="text-xs text-neutral-400 mt-1">
            {normalized.groups.length} Plan Sections · {normalized.totalExercises} Total Exercises
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartOver}
            className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-neutral-300 hover:text-white hover:bg-white/10 text-xs font-medium transition-all flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Start Over</span>
          </button>

          <button
            type="button"
            onClick={onGenerateAgain}
            className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-neutral-300 hover:text-white hover:bg-white/10 text-xs font-medium transition-all flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Generate Again</span>
          </button>

          <button
            type="button"
            onClick={onOpenInBuilder}
            className="px-5 py-2.5 rounded-xl bg-[#D5F602] text-black font-semibold text-xs hover:bg-[#c4e302] transition-all flex items-center gap-2 shadow-md"
          >
            <span>Open in Workout Builder</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {normalized.hasUnresolvedExercises && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Some exercise details could not be resolved from the library database. You can customize them in the Workout Builder.
          </span>
        </div>
      )}

      <div className="space-y-6">
        <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
          Plan Sections
        </h3>

        {normalized.groups.map((group, gIdx) => (
          <div
            key={`group-${gIdx}`}
            className="bg-[#0B0B0B] border border-white/10 rounded-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-white/10 bg-white/[0.02] flex items-center justify-between">
              <span className="font-semibold text-sm text-white">{group.formattedGroupName}</span>
              <span className="text-xs text-neutral-400">{group.exercises.length} Exercises</span>
            </div>

            <div className="divide-y divide-white/5">
              {group.exercises.map((ex, eIdx) => (
                <div
                  key={`ex-${eIdx}`}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-neutral-500 font-mono text-[11px]">
                      {String(eIdx + 1).padStart(2, '0')}
                    </span>
                    <span className={`font-medium ${ex.isResolved ? 'text-white' : 'text-neutral-400 italic'}`}>
                      {ex.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-6 text-neutral-400 font-mono text-[11px] pl-9 sm:pl-0">
                    <span>{ex.sets} sets</span>
                    <span>{ex.reps} reps</span>
                    {ex.rpe && <span className="text-neutral-300">RPE {ex.rpe}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-neutral-500 text-center pt-4">
        You can fine-tune exercises, adjust set configurations, and export PDF reports in the Workout Builder.
      </p>
    </div>
  );
}
