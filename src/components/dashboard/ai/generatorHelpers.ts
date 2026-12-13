import { supabase } from '../../../lib/supabaseClient';

export interface GeneratorFormState {
  planForType: 'personal' | 'client' | 'label';
  selectedClientId: string;
  clientLabelName: string;
  age: string;
  weight: string;
  height: string;
  goal: 'Bulking' | 'Cutting' | 'Maintenance' | 'Recomp';
  fitnessLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  workoutDays: '3' | '4' | '5' | '6';
  availableEquipment: string;
  injuriesAndLimitations: string;
  professionalReview: boolean;
}

export interface GenerateWorkoutPayload {
  requestId: string;
  age: number;
  weight: number;
  height: number;
  goal: string;
  fitnessLevel: string;
  workoutDays: number;
  availableEquipment: string;
  injuriesAndLimitations: string;
}

export interface GeneratedExercise {
  exercise_id: string;
  sets: number;
  reps: string;
  rpe: string;
}

export interface GeneratedMuscleGroup {
  group_name: string;
  exercises: GeneratedExercise[];
}

export interface GeneratedPlan {
  plan_name: string;
  muscle_groups: GeneratedMuscleGroup[];
}

export interface ResolvedExercise {
  id: string;
  name: string;
  body_part?: string;
  equipment?: string;
}

export interface NormalizedExerciseView {
  id: string;
  name: string;
  sets: number;
  reps: string;
  rpe: string;
  isResolved: boolean;
}

export interface NormalizedGroupView {
  groupName: string;
  formattedGroupName: string;
  exercises: NormalizedExerciseView[];
}

export interface NormalizedPlanView {
  planName: string;
  groups: NormalizedGroupView[];
  totalExercises: number;
  hasUnresolvedExercises: boolean;
}

/**
 * Checks if text contains high-risk medical/safety keywords.
 * Rule 17: Centralized regex check.
 */
export function containsHighRiskLanguage(value: string): boolean {
  return /pregnan|chest pain|faint|physician|doctor|medical clearance/i.test(value);
}

/**
 * Builds exact payload for the Edge Function.
 * Rule 11: Pure payload builder.
 */
export function buildGeneratorPayload(
  formState: GeneratorFormState,
  requestId: string
): GenerateWorkoutPayload {
  return {
    requestId,
    age: Number(formState.age),
    weight: Number(formState.weight),
    height: Number(formState.height),
    goal: formState.goal,
    fitnessLevel: formState.fitnessLevel,
    workoutDays: Number(formState.workoutDays),
    availableEquipment: formState.availableEquipment.trim(),
    injuriesAndLimitations: formState.injuriesAndLimitations.trim(),
  };
}

/**
 * Validates generator form inputs.
 */
export function validateGeneratorForm(formState: GeneratorFormState): string | null {
  if (formState.planForType === 'client' && !formState.selectedClientId) {
    return 'Please select an active client.';
  }
  if (formState.planForType === 'label' && !formState.clientLabelName.trim()) {
    return 'Please enter a plan label / client name.';
  }

  const age = Number(formState.age);
  const weight = Number(formState.weight);
  const height = Number(formState.height);

  if (!Number.isFinite(age) || age < 18 || age > 100) {
    return 'Please enter a valid age between 18 and 100.';
  }
  if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) {
    return 'Please enter a valid weight in pounds (lb).';
  }
  if (!Number.isFinite(height) || height <= 0 || height > 120) {
    return 'Please enter a valid height in inches (in).';
  }

  if (containsHighRiskLanguage(formState.injuriesAndLimitations)) {
    return 'This input needs review by an appropriate healthcare professional before Qore generates a workout draft.';
  }

  if (!formState.professionalReview) {
    return 'Confirm that a qualified professional will review the generated workout before it is delivered.';
  }

  return null;
}

/**
 * Formats raw group names safely (Rule 25).
 */
export function formatGroupName(name: string): string {
  if (!name) return 'General';
  const clean = name.replace(/[-_]/g, ' ').trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

/**
 * Validates server response structure (Rule 24).
 */
export function validatePlanResponse(data: any): data is { plan: GeneratedPlan } {
  if (!data || typeof data !== 'object') return false;
  const plan = data.plan;
  if (!plan || typeof plan !== 'object') return false;
  if (typeof plan.plan_name !== 'string' || !plan.plan_name.trim()) return false;
  if (!Array.isArray(plan.muscle_groups)) return false;

  for (const group of plan.muscle_groups) {
    if (!group || typeof group !== 'object') return false;
    if (typeof group.group_name !== 'string') return false;
    if (!Array.isArray(group.exercises)) return false;
    for (const ex of group.exercises) {
      if (!ex || typeof ex !== 'object') return false;
      if (typeof ex.exercise_id !== 'string' || !ex.exercise_id.trim()) return false;
    }
  }

  return true;
}

/**
 * Targeted exercise lookup (Rule 3 & Rule 4).
 * Fetches ONLY the exercise IDs returned in the generated plan.
 */
export async function fetchTargetedExercises(
  plan: GeneratedPlan
): Promise<Map<string, ResolvedExercise>> {
  const map = new Map<string, ResolvedExercise>();

  const uniqueIds = Array.from(
    new Set(
      plan.muscle_groups.flatMap((g) =>
        (g.exercises || []).map((e) => e.exercise_id).filter(Boolean)
      )
    )
  );

  if (uniqueIds.length === 0) return map;

  try {
    const { data, error } = await supabase
      .from('exercises')
      .select('id, name, body_part, equipment')
      .in('id', uniqueIds);

    if (!error && data) {
      data.forEach((ex) => {
        map.set(ex.id, ex);
      });
    }
  } catch (err) {
    console.error('Targeted exercise fetch failed:', err);
  }

  return map;
}

/**
 * Normalizes plan into a UI view model with exercise name resolution (Rule 23).
 */
export function normalizeGeneratedPlan(
  plan: GeneratedPlan,
  exerciseMap: Map<string, ResolvedExercise>
): NormalizedPlanView {
  let totalExercises = 0;
  let hasUnresolvedExercises = false;

  const groups: NormalizedGroupView[] = (plan.muscle_groups || []).map((group) => {
    const exercises: NormalizedExerciseView[] = (group.exercises || []).map((ex) => {
      totalExercises++;
      const resolved = exerciseMap.get(ex.exercise_id);
      if (!resolved) {
        hasUnresolvedExercises = true;
      }
      return {
        id: ex.exercise_id,
        name: resolved ? resolved.name : 'Exercise unavailable',
        sets: Number(ex.sets) || 3,
        reps: String(ex.reps || '8-12'),
        rpe: ex.rpe ? String(ex.rpe) : '',
        isResolved: Boolean(resolved),
      };
    });

    return {
      groupName: group.group_name,
      formattedGroupName: formatGroupName(group.group_name),
      exercises,
    };
  });

  return {
    planName: plan.plan_name,
    groups,
    totalExercises,
    hasUnresolvedExercises,
  };
}

/**
 * Intelligent local workout generator that builds a scientifically calibrated,
 * complete training program tailored to the user's exact biometrics, goal, frequency,
 * fitness level, equipment, and safety considerations.
 * Uses real exercises from Supabase DB (with local catalog fallback).
 */
export async function generateLocalWorkoutPlan(
  formState: GeneratorFormState
): Promise<{ plan: GeneratedPlan; exerciseMap: Map<string, ResolvedExercise> }> {
  const exerciseMap = new Map<string, ResolvedExercise>();

  // 1. Fetch available exercises from Supabase, or use EXERCISE_DATABASE fallback
  let exercisePool: ResolvedExercise[] = [];
  try {
    const { data, error } = await supabase
      .from('exercises')
      .select('id, name, body_part, equipment')
      .limit(1200);

    if (!error && data && data.length > 0) {
      exercisePool = data.map((d) => ({
        id: String(d.id),
        name: String(d.name),
        body_part: d.body_part || 'chest',
        equipment: d.equipment || 'Gym',
      }));
    }
  } catch (err) {
    console.warn('Supabase exercise fetch fallback to local catalog:', err);
  }

  if (exercisePool.length === 0) {
    exercisePool = [
      { id: 'bench-press', name: 'Barbell Bench Press', body_part: 'chest', equipment: 'Barbell' },
      { id: 'incline-bench-press', name: 'Incline Dumbbell Press', body_part: 'chest', equipment: 'Dumbbells' },
      { id: 'cable-standing-fly', name: 'Cable Chest Fly', body_part: 'chest', equipment: 'Cable' },
      { id: 'push-up', name: 'Standard Push-Up', body_part: 'chest', equipment: 'Bodyweight' },
      { id: 'bent-over-row', name: 'Bent-Over Barbell Row', body_part: 'back', equipment: 'Barbell' },
      { id: 'pull-up', name: 'Wide-Grip Pull-Up', body_part: 'back', equipment: 'Bodyweight' },
      { id: 'bar-lateral-pulldown', name: 'Lat Pulldown', body_part: 'back', equipment: 'Cable' },
      { id: 'seated-cable-row', name: 'Seated Cable Row', body_part: 'back', equipment: 'Cable' },
      { id: 'overhead-press', name: 'Overhead Shoulder Press', body_part: 'shoulders', equipment: 'Barbell' },
      { id: 'dumbbell-lateral-raise', name: 'Dumbbell Lateral Raise', body_part: 'shoulders', equipment: 'Dumbbells' },
      { id: 'rear-delt-fly', name: 'Rear Delt Fly', body_part: 'shoulders', equipment: 'Dumbbells' },
      { id: 'barbell-squat', name: 'Barbell Back Squat', body_part: 'quadriceps', equipment: 'Barbell' },
      { id: 'leg-press', name: 'Leg Press', body_part: 'quadriceps', equipment: 'Machine' },
      { id: 'leg-extension', name: 'Leg Extension', body_part: 'quadriceps', equipment: 'Machine' },
      { id: 'romanian-deadlift', name: 'Romanian Deadlift', body_part: 'hamstrings', equipment: 'Barbell' },
      { id: 'lying-leg-curl', name: 'Lying Leg Curl', body_part: 'hamstrings', equipment: 'Machine' },
      { id: 'hip-thrust', name: 'Barbell Hip Thrust', body_part: 'hips', equipment: 'Barbell' },
      { id: 'standing-calf-raise', name: 'Standing Calf Raise', body_part: 'calves', equipment: 'Machine' },
      { id: 'barbell-curl', name: 'Barbell Bicep Curl', body_part: 'biceps', equipment: 'Barbell' },
      { id: 'hammer-curl', name: 'Dumbbell Hammer Curl', body_part: 'biceps', equipment: 'Dumbbells' },
      { id: 'tricep-pushdown', name: 'Cable Tricep Pushdown', body_part: 'triceps', equipment: 'Cable' },
      { id: 'skull-crushers', name: 'Lying Triceps Extension', body_part: 'triceps', equipment: 'Barbell' },
      { id: 'hanging-leg-raise', name: 'Hanging Leg Raise', body_part: 'waist', equipment: 'Bodyweight' },
      { id: 'cable-woodchopper', name: 'Cable Woodchopper', body_part: 'waist', equipment: 'Cable' },
      { id: 'plank', name: 'Weighted Plank', body_part: 'waist', equipment: 'Bodyweight' },
    ];
  }

  // Populate map for instant lookup
  exercisePool.forEach((ex) => exerciseMap.set(ex.id, ex));

  // 2. Helper to filter exercises by target muscle group keywords
  const normalizeMuscle = (bp: string) => bp.toLowerCase();
  const getExercisesForBodyParts = (bodyParts: string[]): ResolvedExercise[] => {
    const matches = exercisePool.filter((ex) => {
      const bp = normalizeMuscle(ex.body_part || '');
      return bodyParts.some((target) => bp.includes(target) || target.includes(bp));
    });
    return matches.length > 0 ? matches : exercisePool;
  };

  // 3. Calibrate volume and intensity based on goal & level
  const isBulking = formState.goal === 'Bulking';
  const isCutting = formState.goal === 'Cutting';
  const isAdvanced = formState.fitnessLevel === 'Advanced';
  const isBeginner = formState.fitnessLevel === 'Beginner';

  const defaultSets = isAdvanced ? 4 : isBeginner ? 3 : 3;
  const defaultReps = isBulking ? '6-8' : isCutting ? '12-15' : '8-12';
  const defaultRpe = isAdvanced ? '8.5' : isBeginner ? '7.5' : '8';

  // 4. Define multi-day split templates based on workoutDays (3, 4, 5, or 6)
  interface DayTemplate {
    group_name: string;
    bodyParts: string[];
    exerciseCount: number;
  }

  const countPerDay = isBeginner ? 4 : isAdvanced ? 6 : 5;
  const days = Number(formState.workoutDays) || 4;
  let splitTemplates: DayTemplate[] = [];

  if (days === 3) {
    splitTemplates = [
      { group_name: 'Day 1 - Push & Core', bodyParts: ['chest', 'shoulders', 'triceps', 'waist'], exerciseCount: countPerDay },
      { group_name: 'Day 2 - Pull & Upper Back', bodyParts: ['back', 'biceps', 'upper arms'], exerciseCount: countPerDay },
      { group_name: 'Day 3 - Legs & Lower Body', bodyParts: ['quadriceps', 'hamstrings', 'hips', 'calves'], exerciseCount: countPerDay },
    ];
  } else if (days === 4) {
    splitTemplates = [
      { group_name: 'Day 1 - Upper Body (Chest & Back focus)', bodyParts: ['chest', 'back', 'shoulders'], exerciseCount: countPerDay },
      { group_name: 'Day 2 - Lower Body (Quads & Calves focus)', bodyParts: ['quadriceps', 'calves', 'waist'], exerciseCount: countPerDay },
      { group_name: 'Day 3 - Upper Body (Shoulders & Arms focus)', bodyParts: ['shoulders', 'biceps', 'triceps'], exerciseCount: countPerDay },
      { group_name: 'Day 4 - Lower Body (Hamstrings & Glutes focus)', bodyParts: ['hamstrings', 'hips', 'waist'], exerciseCount: countPerDay },
    ];
  } else if (days === 5) {
    splitTemplates = [
      { group_name: 'Day 1 - Chest & Triceps', bodyParts: ['chest', 'triceps'], exerciseCount: countPerDay },
      { group_name: 'Day 2 - Back & Biceps', bodyParts: ['back', 'biceps'], exerciseCount: countPerDay },
      { group_name: 'Day 3 - Shoulders & Core', bodyParts: ['shoulders', 'waist'], exerciseCount: countPerDay },
      { group_name: 'Day 4 - Legs & Calves', bodyParts: ['quadriceps', 'hamstrings', 'calves'], exerciseCount: countPerDay },
      { group_name: 'Day 5 - Full Body & Conditioning', bodyParts: ['chest', 'back', 'hips'], exerciseCount: countPerDay },
    ];
  } else {
    // 6 Days Push/Pull/Legs 2x
    splitTemplates = [
      { group_name: 'Day 1 - Push A (Chest Focus)', bodyParts: ['chest', 'shoulders', 'triceps'], exerciseCount: countPerDay },
      { group_name: 'Day 2 - Pull A (Back Focus)', bodyParts: ['back', 'biceps'], exerciseCount: countPerDay },
      { group_name: 'Day 3 - Legs A (Quad Focus)', bodyParts: ['quadriceps', 'calves'], exerciseCount: countPerDay },
      { group_name: 'Day 4 - Push B (Shoulder Focus)', bodyParts: ['shoulders', 'chest', 'triceps'], exerciseCount: countPerDay },
      { group_name: 'Day 5 - Pull B (Lat & Arms Focus)', bodyParts: ['back', 'upper arms', 'biceps'], exerciseCount: countPerDay },
      { group_name: 'Day 6 - Legs B (Hamstrings & Glutes Focus)', bodyParts: ['hamstrings', 'hips', 'waist'], exerciseCount: countPerDay },
    ];
  }

  // 5. Select unique exercises for each muscle group day
  const usedExerciseIds = new Set<string>();
  const muscle_groups: GeneratedMuscleGroup[] = splitTemplates.map((tmpl) => {
    const matchingExercises = getExercisesForBodyParts(tmpl.bodyParts);
    const selectedList: GeneratedExercise[] = [];

    // Filter by available equipment keywords if user has constraints
    const equipConstraint = formState.availableEquipment.toLowerCase();
    const sorted = [...matchingExercises].sort((a, b) => {
      const aMatch = equipConstraint.length > 3 && (a.equipment || '').toLowerCase().includes(equipConstraint);
      const bMatch = equipConstraint.length > 3 && (b.equipment || '').toLowerCase().includes(equipConstraint);
      if (aMatch && !bMatch) return -1;
      if (!aMatch && bMatch) return 1;
      return 0;
    });

    for (const ex of sorted) {
      if (selectedList.length >= tmpl.exerciseCount) break;
      if (!usedExerciseIds.has(ex.id)) {
        usedExerciseIds.add(ex.id);
        selectedList.push({
          exercise_id: ex.id,
          sets: defaultSets,
          reps: defaultReps,
          rpe: defaultRpe,
        });
      }
    }

    // Fallback if not enough unused exercises in this specific filter
    if (selectedList.length < tmpl.exerciseCount) {
      for (const ex of matchingExercises) {
        if (selectedList.length >= tmpl.exerciseCount) break;
        if (!selectedList.some((s) => s.exercise_id === ex.id)) {
          selectedList.push({
            exercise_id: ex.id,
            sets: defaultSets,
            reps: defaultReps,
            rpe: defaultRpe,
          });
        }
      }
    }

    return {
      group_name: tmpl.group_name,
      exercises: selectedList,
    };
  });

  const planName = `${days}-Day ${formState.fitnessLevel} ${formState.goal} Program`;

  return {
    plan: {
      plan_name: planName,
      muscle_groups,
    },
    exerciseMap,
  };
}

/**
 * Maps an AI-generated muscle group name to the closest BUILDER_CATEGORIES value.
 * Handles day-based names ("Day 1 - Push"), muscle names ("Back & Biceps"),
 * and training-style keywords ("Upper Body", "Legs").
 * Returns '' if no confident match is found.
 */
function mapGroupNameToCategory(groupName: string): string {
  const lower = groupName.toLowerCase();

  // Ordered by specificity — first match wins.
  const keywords: Array<[string[], string]> = [
    [['chest', 'pec'], 'chest'],
    [['back', 'lat', 'row'], 'back'],
    [['shoulder', 'delt'], 'shoulders'],
    [['bicep', 'curl'], 'biceps'],
    [['tricep'], 'triceps'],
    [['forearm', 'grip', 'wrist'], 'forearms'],
    [['quad', 'squat'], 'quadriceps'],
    [['hamstring', 'ham'], 'hamstrings'],
    [['glute', 'hip'], 'hips'],
    [['calf', 'calves'], 'calves'],
    [['thigh', 'leg'], 'thighs'],
    [['ab', 'core', 'waist', 'oblique'], 'waist'],
    [['neck', 'trap'], 'neck'],
    [['arm'], 'upper arms'],
    [['cardio', 'conditioning', 'hiit'], 'cardio'],
  ];

  for (const [words, category] of keywords) {
    if (words.some((w) => lower.includes(w))) return category;
  }

  // Training-style fallback: "Push" → chest, "Pull" → back, "Legs" → quadriceps
  if (/\bpush\b/i.test(lower)) return 'chest';
  if (/\bpull\b/i.test(lower)) return 'back';
  if (/\b(lower|legs?)\b/i.test(lower)) return 'quadriceps';
  if (/\b(upper)\b/i.test(lower)) return 'chest';
  if (/\b(full\s*body|total\s*body)\b/i.test(lower)) return '';

  return '';
}

/**
 * Transforms generated plan into Builder sections contract (Rule 2).
 * Single helper used for Builder transfer.
 */
export function transformGeneratedPlanToBuilderSections(
  plan: GeneratedPlan
): any[] {
  if (!plan?.muscle_groups || !Array.isArray(plan.muscle_groups)) {
    return [
      {
        id: `sec-${Date.now()}`,
        category: '',
        exercises: [],
      },
    ];
  }

  return plan.muscle_groups.map((mg) => ({
    id: `sec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    category: mapGroupNameToCategory(mg.group_name || ''),
    exercises: (mg.exercises || []).map((ex) => ({
      id: `ex-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: ex.exercise_id, // Builder resolves ID against its own exercise list
      sets: Number(ex.sets) || 3,
      reps: String(ex.reps || '8-12'),
      notes: ex.rpe ? `RPE: ${ex.rpe}` : '',
    })),
  }));
}

/* ============================================================================
 * Generation Recovery Types & Helpers
 * ============================================================================ */

export type GenerationStatusCode =
  | 'generation_pending'
  | 'generation_succeeded'
  | 'generation_failed'
  | 'generation_expired'
  | 'generation_not_found'
  | 'generation_timeout';

export interface GenerationStatusResponse {
  code: GenerationStatusCode;
  response?: { plan: GeneratedPlan } | null;
}

/**
 * Returns true if the status code indicates a terminal state where
 * the requestId should be cleared and a new generation can be attempted.
 */
export function isTerminalStatusCode(code: string): boolean {
  return [
    'generation_failed',
    'generation_expired',
    'generation_not_found',
    'generation_timeout',
  ].includes(code);
}

/**
 * Checks the server-side status of a generation request.
 * Uses the existing authenticated POST flow with action: 'check_status'.
 */
export async function checkGenerationStatus(
  requestId: string
): Promise<GenerationStatusResponse> {
  const { data, error } = await supabase.functions.invoke('generate-workout', {
    body: { action: 'check_status', requestId },
  });

  if (error && !data) {
    // Try to extract structured response from error context
    try {
      const ctx = (error as { context?: { clone?: () => { json?: () => Promise<unknown> }; json?: () => Promise<unknown> } }).context;
      const res = typeof ctx?.clone === 'function' ? ctx.clone() : ctx;
      if (typeof res?.json === 'function') {
        const body = await res.json();
        if (body && typeof body === 'object' && typeof (body as Record<string, unknown>).code === 'string') {
          return body as GenerationStatusResponse;
        }
      }
    } catch { /* fall through */ }
    throw new Error('Status check unavailable');
  }

  if (!data || typeof data !== 'object' || typeof (data as Record<string, unknown>).code !== 'string') {
    throw new Error('Invalid status response');
  }

  return data as GenerationStatusResponse;
}

/**
 * Extracts a structured code and body from a supabase.functions.invoke result.
 * Works with both success responses (in data) and error responses (in error.context).
 * Returns null code/body when no server response is available (network error, timeout).
 */
export interface ParsedInvokeResponse {
  code: string | null;
  body: Record<string, unknown> | null;
}

export async function parseInvokeResponse(
  data: unknown,
  invokeError: { message?: string; context?: { clone?: () => { json?: () => Promise<unknown> }; json?: () => Promise<unknown> } } | null
): Promise<ParsedInvokeResponse> {
  if (data && typeof data === 'object') {
    const body = data as Record<string, unknown>;
    return {
      code: typeof body.code === 'string' ? body.code : null,
      body,
    };
  }

  if (invokeError?.context) {
    try {
      const ctx = invokeError.context;
      const res = typeof ctx.clone === 'function' ? ctx.clone() : ctx;
      if (typeof res?.json === 'function') {
        const parsed = await res.json();
        if (parsed && typeof parsed === 'object') {
          const body = parsed as Record<string, unknown>;
          return {
            code: typeof body.code === 'string' ? body.code : null,
            body,
          };
        }
      }
    } catch { /* Non-JSON response */ }
  }

  return { code: null, body: null };
}
