import { getExercisePlaceholderDataUri } from '../lib/placeholders';

export interface ExerciseData {
  id: string;
  name: string;
  category: 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'compound';
  equipment: string;
  primaryMuscle: string;
  videoUrl?: string;
  imageUrl?: string;
  thumbnailColor: string;
  description?: string;
  instructions?: string[];
  alternatives?: string[];
}

/** Generate a Qore video URL from an exercise ID */
export function getExerciseVideoUrl(exercise: ExerciseData): string {
  return exercise.videoUrl || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${exercise.name} exercise tutorial`)}`;
}

/** Detailed instructions map for common exercises */
const DETAILED_INSTRUCTIONS: Record<string, string[]> = {
  'bench-press': [
    'Lie flat on the bench with feet planted firmly on the floor. Grip the bar slightly wider than shoulder-width apart.',
    'Unrack the bar and lower it slowly to your mid-chest, keeping elbows at a 45° angle to your torso.',
    'Press the bar upward explosively until arms are fully extended. Squeeze your chest at the top, then repeat.',
  ],
  'incline-bench-press': [
    'Set the bench to a 30-45° incline. Lie back and grip the bar just outside shoulder width.',
    'Unrack and lower the bar to your upper chest, keeping your shoulder blades pinched together.',
    'Drive the bar up in a slight arc until lockout. Focus on squeezing the upper chest fibers.',
  ],
  'dumbbell-bench-press': [
    'Sit on a flat bench holding dumbbells on your thighs. Kick them up as you lie back, pressing them above your chest.',
    'Lower the dumbbells with control until they are level with your chest, elbows at roughly 45°.',
    'Press up and slightly inward, bringing the dumbbells together at the top for peak contraction.',
  ],
  'dumbbell-incline-bench-press': [
    'Set the bench to 30-45° incline. Press dumbbells up from shoulder height with palms facing forward.',
    'Lower the weights in a controlled arc until you feel a deep stretch in the upper chest.',
    'Press back up, squeezing at the top. Avoid clanging the dumbbells together.',
  ],
  'cable-standing-fly': [
    'Set the pulleys to shoulder height. Grab each handle and step forward into a staggered stance.',
    'With a slight bend in your elbows, bring your hands together in front of your chest in a hugging motion.',
    'Slowly return to the starting position, feeling the stretch across your chest. Control the negative.',
  ],
  'push-up': [
    'Place your hands shoulder-width apart on the floor. Extend your legs back, forming a straight line from head to heels.',
    'Lower your body by bending your elbows until your chest nearly touches the floor. Keep your core tight.',
    'Push through your palms to return to the start position. Fully extend your arms without locking out.',
  ],
  'pull-up': [
    'Hang from the bar with an overhand grip, hands slightly wider than shoulder-width. Engage your core.',
    'Pull yourself up by driving your elbows down and back until your chin clears the bar.',
    'Lower yourself with control back to a full hang. Avoid swinging or using momentum.',
  ],
  'bent-over-row': [
    'Hinge at the hips with a slight knee bend, keeping your back flat. Grip the bar at shoulder width.',
    'Pull the bar toward your lower ribcage, squeezing your shoulder blades together at the top.',
    'Lower the bar with control. Keep your torso angle consistent throughout the set.',
  ],
  'bar-lateral-pulldown': [
    'Sit at the lat pulldown station and grip the bar wider than shoulder-width. Lean back slightly.',
    'Pull the bar down to your upper chest, focusing on driving your elbows down and back.',
    'Slowly return the bar to the starting position with a controlled eccentric. Feel the lats stretch.',
  ],
  'lever-seated-fly': [
    'Adjust the seat height so the handles are at chest level. Sit with your back flat against the pad.',
    'Push the handles together in front of you using your chest muscles, squeezing at the peak.',
    'Release slowly back to the start, feeling the stretch across your pecs. Maintain control throughout.',
  ],
};

/** Detailed alternatives map for common exercises */
const DETAILED_ALTERNATIVES: Record<string, string[]> = {
  'bench-press': ['Dumbbell Bench Press', 'Push-ups', 'Machine Chest Press'],
  'incline-bench-press': ['Dumbbell Incline Press', 'Incline Push-ups', 'Cable Incline Fly'],
  'dumbbell-bench-press': ['Barbell Bench Press', 'Floor Press', 'Cable Crossover'],
  'dumbbell-incline-bench-press': ['Barbell Incline Press', 'Landmine Press', 'Low Cable Fly'],
  'cable-standing-fly': ['Dumbbell Fly', 'Pec Deck Machine', 'Resistance Band Fly'],
  'push-up': ['Knee Push-ups', 'Bench Press', 'Incline Push-ups'],
  'pull-up': ['Assisted Pull-up', 'Lat Pulldown', 'Band-Assisted Pull-up'],
  'bent-over-row': ['Seated Cable Row', 'T-Bar Row', 'Dumbbell Row'],
  'bar-lateral-pulldown': ['Pull-ups', 'Close-Grip Pulldown', 'Straight-Arm Pulldown'],
  'lever-seated-fly': ['Dumbbell Fly', 'Cable Fly', 'Band Chest Fly'],
};

/** Get enriched instructions for an exercise (detailed if available, else generic) */
export function getExerciseInstructions(exercise: ExerciseData): string[] {
  return DETAILED_INSTRUCTIONS[exercise.id] || exercise.instructions || [
    'Set up in the correct starting position with proper form.',
    'Execute the movement in a controlled manner through the full range of motion.',
    'Return to the starting position and repeat for the prescribed number of reps.',
  ];
}

/** Get alternatives for an exercise (detailed if available, else generic) */
export function getExerciseAlternatives(exercise: ExerciseData): string[] {
  return DETAILED_ALTERNATIVES[exercise.id] || exercise.alternatives || [];
}

export const EXERCISE_DATABASE: ExerciseData[] = [
  {
    id: 'bench-press',
    name: 'Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-seated-fly',
    name: 'Lever Seated Fly',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Seated Fly', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Seated Fly is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'incline-bench-press',
    name: 'Incline Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Incline Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Incline Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'dumbbell-incline-bench-press',
    name: 'Dumbbell Incline Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Dumbbells',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Dumbbell Incline Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Dumbbell Incline Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'dumbbell-bench-press',
    name: 'Dumbbell Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Dumbbells',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Dumbbell Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Dumbbell Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'cable-standing-fly',
    name: 'Cable Standing Fly',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Cable',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Cable Standing Fly', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Cable Standing Fly is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'push-up',
    name: 'Push-up',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Push-up', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Push-up is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'smith-incline-bench-press',
    name: 'Smith Incline Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Smith Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Smith Incline Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Smith Incline Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'barbell-incline-bench-press',
    name: 'Barbell Incline Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Barbell',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Barbell Incline Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Barbell Incline Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-chest-press-plate-loaded',
    name: 'Lever Chest Press (Plate Loaded)',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Chest Press (Plate Loaded)', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Chest Press (Plate Loaded) is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-chest-press',
    name: 'Lever Chest Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Chest Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Chest Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-pec-deck-fly',
    name: 'Lever Pec Deck Fly',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Pec Deck Fly', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Pec Deck Fly is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'chest-dip',
    name: 'Chest Dip',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Chest Dip', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Chest Dip is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-incline-chest-press',
    name: 'Lever Incline Chest Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Incline Chest Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Incline Chest Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'cable-low-fly',
    name: 'Cable Low Fly',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Cable',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Cable Low Fly', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Cable Low Fly is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'dumbbell-fly',
    name: 'Dumbbell Fly',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Dumbbells',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Dumbbell Fly', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Dumbbell Fly is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-chest-press-v2',
    name: 'Lever Chest Press V2',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Chest Press V2', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Chest Press V2 is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'dumbbell-incline-fly',
    name: 'Dumbbell Incline Fly',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Dumbbells',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Dumbbell Incline Fly', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Dumbbell Incline Fly is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-lying-chest-press',
    name: 'Lever Lying Chest Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Lying Chest Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Lying Chest Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'smith-bench-press',
    name: 'Smith Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Smith Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Smith Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Smith Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'cable-middle-fly',
    name: 'Cable Middle Fly',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Cable',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Cable Middle Fly', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Cable Middle Fly is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'cable-seated-chest-fly',
    name: 'Cable Seated Chest Fly',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Cable',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Cable Seated Chest Fly', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Cable Seated Chest Fly is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'barbell-bench-press-alt',
    name: 'Barbell Bench Press (Alt)',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Barbell',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Barbell Bench Press (Alt)', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Barbell Bench Press (Alt) is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-decline-chest-press',
    name: 'Lever Decline Chest Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Decline Chest Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Decline Chest Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'decline-push-up',
    name: 'Decline Push-Up',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Decline Push-Up', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Decline Push-Up is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'barbell-decline-bench-press',
    name: 'Barbell Decline Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Barbell',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Barbell Decline Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Barbell Decline Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'dumbbell-pullover',
    name: 'Dumbbell Pullover',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Dumbbells',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Dumbbell Pullover', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Dumbbell Pullover is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'assisted-chest-dip',
    name: 'Assisted Chest Dip',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Assisted Chest Dip', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Assisted Chest Dip is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'machine-inner-chest-press',
    name: 'Machine Inner Chest Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Machine Inner Chest Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Machine Inner Chest Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lying-hammer-press',
    name: 'Lying Hammer Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lying Hammer Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lying Hammer Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'dumbbell-squeeze-bench-press',
    name: 'Dumbbell Squeeze Bench Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Dumbbells',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Dumbbell Squeeze Bench Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Dumbbell Squeeze Bench Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'dumbbell-lying-on-floor-chest-press',
    name: 'Dumbbell Lying on Floor Chest Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Dumbbells',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Dumbbell Lying on Floor Chest Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Dumbbell Lying on Floor Chest Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'wide-hand-push-up',
    name: 'Wide Hand Push up',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Wide Hand Push up', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Wide Hand Push up is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-incline-hammer-chest-press',
    name: 'Lever Incline Hammer Chest Press',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Lever Incline Hammer Chest Press', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Lever Incline Hammer Chest Press is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'incline-push-up',
    name: 'Incline Push-Up',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Incline Push-Up', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Incline Push-Up is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'deep-push-up',
    name: 'Deep Push Up',
    category: 'chest' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Chest',
    imageUrl: getExercisePlaceholderDataUri('Deep Push Up', 'Chest', '#E63946'),
    thumbnailColor: '#E63946',
    description: 'Deep Push Up is a chest exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'straight-back-seated-row',
    name: 'Straight Back Seated Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Straight Back Seated Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Straight Back Seated Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'bar-lateral-pulldown',
    name: 'Bar Lateral Pulldown',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Bar Lateral Pulldown', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Bar Lateral Pulldown is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'pull-up',
    name: 'Pull-up',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Pull-up', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Pull-up is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'cable-wide-grip-lat-pulldown',
    name: 'Cable Wide-Grip Lat Pulldown',
    category: 'back' as ExerciseData['category'],
    equipment: 'Cable',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Cable Wide-Grip Lat Pulldown', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Cable Wide-Grip Lat Pulldown is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'bent-over-row',
    name: 'Bent Over Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Bent Over Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Bent Over Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'cable-standing-lat-pushdown',
    name: 'Cable Standing Lat Pushdown',
    category: 'back' as ExerciseData['category'],
    equipment: 'Cable',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Cable Standing Lat Pushdown', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Cable Standing Lat Pushdown is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'cable-lateral-pulldown-with-v-bar',
    name: 'Cable Lateral Pulldown with V-bar',
    category: 'back' as ExerciseData['category'],
    equipment: 'Cable',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Cable Lateral Pulldown with V-bar', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Cable Lateral Pulldown with V-bar is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-seated-row',
    name: 'Lever Seated Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Lever Seated Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Lever Seated Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'shrug',
    name: 'Shrug',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Shrug', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Shrug is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-lying-t-bar-row',
    name: 'Lever Lying T-bar Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Lever Lying T-bar Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Lever Lying T-bar Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'one-arm-bent-over-row',
    name: 'One Arm Bent-over Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('One Arm Bent-over Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'One Arm Bent-over Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'pulldown',
    name: 'Pulldown',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Pulldown', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Pulldown is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'pulldown-pro-lat-bar',
    name: 'Pulldown (Pro Lat Bar)',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Pulldown (Pro Lat Bar)', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Pulldown (Pro Lat Bar) is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'lever-narrow-grip-seated-row',
    name: 'Lever Narrow Grip Seated Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Machine',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Lever Narrow Grip Seated Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Lever Narrow Grip Seated Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'dumbbell-shrug',
    name: 'Dumbbell Shrug',
    category: 'back' as ExerciseData['category'],
    equipment: 'Dumbbells',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Dumbbell Shrug', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Dumbbell Shrug is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'assisted-pull-up',
    name: 'Assisted Pull-up',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Assisted Pull-up', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Assisted Pull-up is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'barbell-bent-over-row',
    name: 'Barbell Bent Over Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Barbell',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Barbell Bent Over Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Barbell Bent Over Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: '45-degree-hyperextension',
    name: '45 Degree Hyperextension',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('45 Degree Hyperextension', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: '45 Degree Hyperextension is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'cable-straight-back-seated-row',
    name: 'Cable Straight Back Seated Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Cable',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Cable Straight Back Seated Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Cable Straight Back Seated Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
  {
    id: 'low-seated-row',
    name: 'Low Seated Row',
    category: 'back' as ExerciseData['category'],
    equipment: 'Bodyweight',
    primaryMuscle: 'Back',
    imageUrl: getExercisePlaceholderDataUri('Low Seated Row', 'Back', '#457B9D'),
    thumbnailColor: '#457B9D',
    description: 'Low Seated Row is a back exercise designed to build strength and muscle mass.',
    instructions: [
      'Assume the correct starting position.',
      'Perform the movement with control.',
      'Return to the starting position.'
    ],
    alternatives: []
  },
];

export function getExerciseById(id: string): ExerciseData | undefined {
  return EXERCISE_DATABASE.find((ex) => ex.id === id);
}

export function getExercisesByCategory(category: ExerciseData['category']): ExerciseData[] {
  return EXERCISE_DATABASE.filter((ex) => ex.category === category);
}

export const CATEGORIES: { value: ExerciseData['category']; label: string }[] = [
  { value: 'chest', label: 'Chest' },
  { value: 'back', label: 'Back' },
  { value: 'legs', label: 'Legs' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'arms', label: 'Arms' },
  { value: 'core', label: 'Core' },
  { value: 'compound', label: 'Compound' },
];

export const GOAL_OPTIONS = [
  { value: '', label: 'Select goal…' },
  { value: 'strength', label: 'Strength' },
  { value: 'hypertrophy', label: 'Hypertrophy' },
  { value: 'endurance', label: 'Endurance' },
  { value: 'fat-loss', label: 'Fat Loss' },
  { value: 'mobility', label: 'Mobility & Recovery' },
  { value: 'athletic', label: 'Athletic Performance' },
  { value: 'general', label: 'General Fitness' },
];
