import {
  GeneratorFormState,
  buildGeneratorPayload,
  validateGeneratorForm,
  containsHighRiskLanguage,
  formatGroupName,
  validatePlanResponse,
  normalizeGeneratedPlan,
  transformGeneratedPlanToBuilderSections,
  isTerminalStatusCode,
} from './generatorHelpers';

// Simple lightweight test suite runner for verification
export function runGeneratorHelpersTests() {
  const results: string[] = [];

  // Test 1: buildGeneratorPayload output matching contract exactly
  const mockForm: GeneratorFormState = {
    planForType: 'personal',
    selectedClientId: '',
    clientLabelName: '',
    age: '28',
    weight: '180',
    height: '72',
    goal: 'Bulking',
    fitnessLevel: 'Advanced',
    workoutDays: '5',
    availableEquipment: '  Full gym  ',
    injuriesAndLimitations: '  None  ',
    professionalReview: true,
  };

  const payload = buildGeneratorPayload(mockForm, 'test-uuid-123');

  if (
    payload.requestId === 'test-uuid-123' &&
    payload.age === 28 &&
    payload.weight === 180 &&
    payload.height === 72 &&
    payload.goal === 'Bulking' &&
    payload.fitnessLevel === 'Advanced' &&
    payload.workoutDays === 5 &&
    payload.availableEquipment === 'Full gym' &&
    payload.injuriesAndLimitations === 'None' &&
    Object.keys(payload).length === 9
  ) {
    results.push('✅ buildGeneratorPayload satisfies contract exactly');
  } else {
    results.push('❌ buildGeneratorPayload failed contract check');
  }

  // Test 2: containsHighRiskLanguage
  if (
    containsHighRiskLanguage('I had heart surgery and chest pain') &&
    containsHighRiskLanguage('Requires doctor clearance') &&
    !containsHighRiskLanguage('Slight knee soreness during heavy squats')
  ) {
    results.push('✅ containsHighRiskLanguage regex works correctly');
  } else {
    results.push('❌ containsHighRiskLanguage failed');
  }

  // Test 3: validateGeneratorForm
  const invalidForm = { ...mockForm, age: '15' };
  if (validateGeneratorForm(invalidForm) !== null) {
    results.push('✅ validateGeneratorForm catches invalid age');
  } else {
    results.push('❌ validateGeneratorForm failed age validation');
  }

  // Test 4: formatGroupName
  if (
    formatGroupName('upper_body') === 'Upper body' &&
    formatGroupName('legs') === 'Legs' &&
    formatGroupName('') === 'General'
  ) {
    results.push('✅ formatGroupName formats group names safely');
  } else {
    results.push('❌ formatGroupName failed');
  }

  // Test 5: validatePlanResponse
  const validResponse = {
    plan: {
      plan_name: 'Hypertrophy Split',
      muscle_groups: [
        {
          group_name: 'chest',
          exercises: [{ exercise_id: 'ex-1', sets: 3, reps: '8-10', rpe: '8' }],
        },
      ],
    },
  };
  if (validatePlanResponse(validResponse) && !validatePlanResponse({ plan: null })) {
    results.push('✅ validatePlanResponse validates structure');
  } else {
    results.push('❌ validatePlanResponse failed');
  }

  // Test 6: transformGeneratedPlanToBuilderSections
  const sections = transformGeneratedPlanToBuilderSections(validResponse.plan);
  if (
    Array.isArray(sections) &&
    sections.length === 1 &&
    sections[0].category === 'chest' &&
    sections[0].exercises[0].name === 'ex-1'
  ) {
    results.push('✅ transformGeneratedPlanToBuilderSections matches Builder state shape');
  } else {
    results.push('❌ transformGeneratedPlanToBuilderSections failed');
  }

  // Test 7: isTerminalStatusCode
  if (
    isTerminalStatusCode('generation_failed') &&
    isTerminalStatusCode('generation_expired') &&
    isTerminalStatusCode('generation_not_found') &&
    isTerminalStatusCode('generation_timeout') &&
    !isTerminalStatusCode('generation_pending') &&
    !isTerminalStatusCode('generation_succeeded')
  ) {
    results.push('✅ isTerminalStatusCode classifies terminal vs active states correctly');
  } else {
    results.push('❌ isTerminalStatusCode failed classification');
  }

  return results;
}

// Auto-run when executed directly in node/tsx
if (typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
  console.log('Running AI Generator Helper Unit Tests...');
  const logs = runGeneratorHelpersTests();
  logs.forEach((log) => console.log(log));
}
