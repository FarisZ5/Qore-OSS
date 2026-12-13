import { supabase } from './supabaseClient';
import type { Client } from '../components/dashboard/clients/ClientsPage';
import { getProgressPhotoPlaceholderDataUri } from './placeholders';

// Helper to generate dates relative to today
const getDaysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
};

const DUMMY_CLIENTS: Omit<Client, 'id'>[] = [
  {
    fullName: 'Sarah Jenkins', email: 'sarah.j@example.com', phone: '(555) 123-4567',
    age: 28, gender: 'Female', currentWeight: 142, previousWeight: 144, targetWeight: 135,
    bodyFatPercentage: 22, height: 65, goal: 'Cutting', status: 'Active',
    tags: ['VIP', 'Online', 'Weight Loss'],
    currentProgram: { name: 'Hypertrophy Phase 2 (4-Day Split)', assignedAt: getDaysAgo(14), status: 'Active' },
    currentNutrition: { name: 'Macro Cut 1,800', calories: 1800, protein: 145, carbs: 160, fats: 55, waterTarget: '3.5L', foodPreferences: ['High Protein', 'Dairy Free'] },
    measurements: { waist: 27.5, chest: 34, arms: 11.5, legs: 21.5, neck: 12.5 },
    progressPhotos: [
      {
        beforeUrl: getProgressPhotoPlaceholderDataUri('DAY 1', getDaysAgo(45)),
        beforeDate: getDaysAgo(45),
        currentUrl: getProgressPhotoPlaceholderDataUri('CURRENT', getDaysAgo(3)),
        currentDate: getDaysAgo(3)
      }
    ],
    workoutCompliance: 92,
    aiRecommendation: 'Client has maintained steady fat loss for 4 weeks. Consider keeping current deficit.',
    lastUpdated: getDaysAgo(3),
    progressHistory: [
      { date: getDaysAgo(45), weight: 148, bodyFat: 24 },
      { date: getDaysAgo(30), weight: 146, bodyFat: 23 },
      { date: getDaysAgo(15), weight: 144, bodyFat: 22.5 },
      { date: getDaysAgo(3), weight: 142, bodyFat: 22 },
    ],
    notes: ['Started new macro split 40/30/30. Feeling energetic.', 'Slight knee pain during squats. Subbing with leg press.']
  },
  {
    fullName: 'Michael Chen', email: 'mchen@example.com', phone: '(555) 987-6543',
    age: 34, gender: 'Male', currentWeight: 175, previousWeight: 173, targetWeight: 190,
    bodyFatPercentage: 14, height: 70, goal: 'Bulking', status: 'Active',
    tags: ['Athlete', 'In Person', 'Muscle Gain'],
    currentProgram: { name: 'Strength & Mass Peak', assignedAt: getDaysAgo(20), status: 'Active' },
    currentNutrition: { name: 'Clean Bulk 3,200', calories: 3200, protein: 200, carbs: 400, fats: 80, waterTarget: '4.0L', foodPreferences: ['Gluten Free'] },
    measurements: { waist: 31, chest: 41, arms: 15.5, legs: 24, neck: 15.5 },
    progressPhotos: [
      {
        beforeUrl: getProgressPhotoPlaceholderDataUri('DAY 1', getDaysAgo(60)),
        beforeDate: getDaysAgo(60),
        currentUrl: getProgressPhotoPlaceholderDataUri('CURRENT', getDaysAgo(10)),
        currentDate: getDaysAgo(10)
      }
    ],
    workoutCompliance: 85,
    aiRecommendation: 'Weight gain slowed down slightly over past 10 days. Consider adding +150 kcal daily.',
    lastUpdated: getDaysAgo(10),
    progressHistory: [
      { date: getDaysAgo(60), weight: 168, bodyFat: 13.5 },
      { date: getDaysAgo(40), weight: 170, bodyFat: 13.8 },
      { date: getDaysAgo(20), weight: 173, bodyFat: 14.0 },
      { date: getDaysAgo(10), weight: 175, bodyFat: 14.0 },
    ],
    notes: ['Struggling to hit caloric surplus on weekends.', 'Hit PR on bench press: 225 lbs!']
  },
  {
    fullName: 'Emma Roberts', email: 'eroberts@example.com', phone: '(555) 456-7890',
    age: 41, gender: 'Female', currentWeight: 160, previousWeight: 163, targetWeight: 155,
    bodyFatPercentage: 28, height: 64, goal: 'Recomp', status: 'Inactive',
    tags: ['Beginner'],
    currentProgram: undefined,
    currentNutrition: undefined,
    measurements: { waist: 30, chest: 36, arms: 12, legs: 22, neck: 13 },
    workoutCompliance: 40,
    aiRecommendation: 'Client inactive for 20 days. Consider sending a friendly check-in.',
    lastUpdated: getDaysAgo(20),
    progressHistory: [
      { date: getDaysAgo(80), weight: 165 },
      { date: getDaysAgo(50), weight: 163 },
      { date: getDaysAgo(20), weight: 160 },
    ],
    notes: ['Taking a break for a month due to travel.']
  },
  {
    fullName: 'David Miller', email: 'dmiller@example.com', phone: '(555) 222-3333',
    age: 25, gender: 'Male', currentWeight: 185, previousWeight: 185, targetWeight: 185,
    bodyFatPercentage: 12, height: 72, goal: 'Maintenance', status: 'Active',
    tags: ['Athlete', 'VIP'],
    currentProgram: { name: 'Powerlifting Maintenance', assignedAt: getDaysAgo(5), status: 'Active' },
    currentNutrition: { name: 'Baseline Maintenance 2,600', calories: 2600, protein: 185, carbs: 280, fats: 75, waterTarget: '3.8L' },
    measurements: { waist: 31.5, chest: 43, arms: 16, legs: 24.5, neck: 16 },
    workoutCompliance: 96,
    aiRecommendation: 'Excellent 96% compliance. Strength and weight are perfectly stable.',
    lastUpdated: getDaysAgo(1),
    progressHistory: [
      { date: getDaysAgo(30), weight: 184 },
      { date: getDaysAgo(15), weight: 186 },
      { date: getDaysAgo(1), weight: 185 },
    ],
    notes: ['Form on deadlifts looks perfect.']
  },
  {
    fullName: 'Jessica Taylor', email: 'jtaylor@example.com', phone: '(555) 345-6789',
    age: 31, gender: 'Female', currentWeight: 155, previousWeight: 158, targetWeight: 140,
    bodyFatPercentage: 26, height: 66, goal: 'Cutting', status: 'Active',
    tags: ['Online', 'Weight Loss'],
    currentProgram: { name: 'HIIT & Circuit Conditioning', assignedAt: getDaysAgo(12), status: 'Active' },
    currentNutrition: { name: 'Aggressive Fat Loss 1,600', calories: 1600, protein: 140, carbs: 140, fats: 50, waterTarget: '3.0L' },
    measurements: { waist: 29, chest: 35, arms: 12, legs: 22.5, neck: 13 },
    workoutCompliance: 88,
    aiRecommendation: 'Workout compliance is strong (88%). Progressing as expected.',
    lastUpdated: getDaysAgo(5),
    progressHistory: [
      { date: getDaysAgo(25), weight: 160 },
      { date: getDaysAgo(15), weight: 158 },
      { date: getDaysAgo(5), weight: 155 },
    ],
    notes: ['Loves HIIT, hates steady-state cardio.']
  },
  {
    fullName: 'James Wilson', email: 'jwilson@example.com', phone: '(555) 876-5432',
    age: 45, gender: 'Male', currentWeight: 210, previousWeight: 215, targetWeight: 185,
    bodyFatPercentage: 30, height: 71, goal: 'Cutting', status: 'Active',
    tags: ['In Person', 'Rehab'],
    currentProgram: { name: 'Joint-Friendly Fat Loss', assignedAt: getDaysAgo(15), status: 'Active' },
    currentNutrition: { name: 'Heart Healthy 2,100', calories: 2100, protein: 175, carbs: 210, fats: 65, waterTarget: '3.5L' },
    measurements: { waist: 37, chest: 44, arms: 15, legs: 25, neck: 16.5 },
    workoutCompliance: 78,
    aiRecommendation: 'Consider reducing overall volume if joint discomfort returns.',
    lastUpdated: getDaysAgo(2),
    progressHistory: [
      { date: getDaysAgo(30), weight: 220 },
      { date: getDaysAgo(15), weight: 215 },
      { date: getDaysAgo(2), weight: 210 },
    ],
    notes: ['Doctor advised lowering cholesterol. Focusing on diet adherence.']
  },
  {
    fullName: 'Olivia Brown', email: 'obrown@example.com', phone: '(555) 111-2222',
    age: 22, gender: 'Female', currentWeight: 130, previousWeight: 128, targetWeight: 140,
    bodyFatPercentage: 18, height: 63, goal: 'Bulking', status: 'Active',
    tags: ['Athlete', 'Muscle Gain'],
    currentProgram: { name: 'Powerlifting Strength Phase 1', assignedAt: getDaysAgo(8), status: 'Active' },
    currentNutrition: { name: 'Surplus 2,400', calories: 2400, protein: 150, carbs: 290, fats: 70, waterTarget: '3.2L' },
    measurements: { waist: 25.5, chest: 33, arms: 11.5, legs: 21, neck: 12 },
    workoutCompliance: 95,
    aiRecommendation: 'Consistent weight gain (+0.5 lbs/week). Perfect pace.',
    lastUpdated: getDaysAgo(7),
    progressHistory: [
      { date: getDaysAgo(20), weight: 125 },
      { date: getDaysAgo(14), weight: 128 },
      { date: getDaysAgo(7), weight: 130 },
    ],
    notes: ['Building strength for powerlifting meet.']
  },
  {
    fullName: 'William Davis', email: 'wdavis@example.com', phone: '(555) 999-8888',
    age: 38, gender: 'Male', currentWeight: 195, previousWeight: 195, targetWeight: 190,
    bodyFatPercentage: 16, height: 69, goal: 'Recomp', status: 'Active',
    tags: ['Online'],
    currentProgram: { name: 'Mobility & Recomp', assignedAt: getDaysAgo(18), status: 'Active' },
    currentNutrition: undefined,
    measurements: { waist: 34, chest: 42, arms: 15, legs: 23.5, neck: 16 },
    workoutCompliance: 65,
    aiRecommendation: 'Workout compliance dropped to 65%. Consider simplifying training schedule.',
    lastUpdated: getDaysAgo(12),
    progressHistory: [
      { date: getDaysAgo(40), weight: 196 },
      { date: getDaysAgo(12), weight: 195 },
    ],
    notes: ['Working on shoulder mobility before pressing heavy.']
  },
  {
    fullName: 'Sophia Martinez', email: 'smartinez@example.com', phone: '(555) 777-6666',
    age: 29, gender: 'Female', currentWeight: 148, previousWeight: 148, targetWeight: 148,
    bodyFatPercentage: 20, height: 67, goal: 'Maintenance', status: 'Active',
    tags: ['VIP', 'In Person'],
    currentProgram: { name: 'Full Body Conditioning', assignedAt: getDaysAgo(10), status: 'Active' },
    currentNutrition: { name: 'TDEE Match 2,000', calories: 2000, protein: 135, carbs: 215, fats: 60, waterTarget: '3.0L' },
    measurements: { waist: 27, chest: 34.5, arms: 12, legs: 21.5, neck: 12.5 },
    workoutCompliance: 90,
    aiRecommendation: 'Weight maintained for 3 weeks as desired.',
    lastUpdated: getDaysAgo(4),
    progressHistory: [
      { date: getDaysAgo(10), weight: 148 },
      { date: getDaysAgo(4), weight: 148 },
    ],
    notes: ['Maintaining current physique for upcoming wedding.']
  },
  {
    fullName: 'Benjamin Clark', email: 'bclark@example.com', phone: '(555) 444-5555',
    age: 52, gender: 'Male', currentWeight: 230, previousWeight: 235, targetWeight: 200,
    bodyFatPercentage: 32, height: 74, goal: 'Cutting', status: 'Inactive',
    tags: ['Rehab'],
    currentProgram: undefined,
    currentNutrition: undefined,
    measurements: { waist: 40, chest: 46, arms: 15.5, legs: 26, neck: 17 },
    workoutCompliance: 0,
    aiRecommendation: 'Paused due to lower back injury. Reach out when PT clears.',
    lastUpdated: getDaysAgo(25),
    progressHistory: [
      { date: getDaysAgo(50), weight: 240 },
      { date: getDaysAgo(25), weight: 235 },
    ],
    notes: ['Injured lower back, pausing sessions until cleared by PT.']
  },
  {
    fullName: 'Mia Rodriguez', email: 'mrodriguez@example.com', phone: '(555) 333-2222',
    age: 26, gender: 'Female', currentWeight: 125, previousWeight: 126, targetWeight: 120,
    bodyFatPercentage: 21, height: 62, goal: 'Cutting', status: 'Active',
    tags: ['Contest Prep', 'VIP'],
    currentProgram: { name: 'Bikini Competition Prep Phase 3', assignedAt: getDaysAgo(15), status: 'Active' },
    currentNutrition: { name: 'Stage Cut 1,450', calories: 1450, protein: 140, carbs: 120, fats: 45, waterTarget: '4.0L' },
    measurements: { waist: 24.5, chest: 33, arms: 11, legs: 20.5, neck: 12 },
    progressPhotos: [
      {
        beforeUrl: getProgressPhotoPlaceholderDataUri('DAY 1', getDaysAgo(45)),
        beforeDate: getDaysAgo(45),
        currentUrl: getProgressPhotoPlaceholderDataUri('CURRENT', getDaysAgo(1)),
        currentDate: getDaysAgo(1)
      }
    ],
    workoutCompliance: 98,
    aiRecommendation: 'Peak condition timeline on track for competition.',
    lastUpdated: getDaysAgo(1),
    progressHistory: [
      { date: getDaysAgo(15), weight: 128 },
      { date: getDaysAgo(8), weight: 126 },
      { date: getDaysAgo(1), weight: 125 },
    ],
    notes: ['Preparing for bikini competition.']
  },
  {
    fullName: 'Lucas Garcia', email: 'lgarcia@example.com', phone: '(555) 666-7777',
    age: 33, gender: 'Male', currentWeight: 180, previousWeight: 178, targetWeight: 195,
    bodyFatPercentage: 15, height: 68, goal: 'Bulking', status: 'Active',
    tags: ['Online', 'Muscle Gain'],
    currentProgram: { name: 'Hypertrophy Upper/Lower Split', assignedAt: getDaysAgo(10), status: 'Active' },
    currentNutrition: { name: 'Hypertrophy Surplus 3,000', calories: 3000, protein: 190, carbs: 360, fats: 75, waterTarget: '3.5L' },
    measurements: { waist: 32, chest: 42, arms: 15, legs: 24, neck: 15.5 },
    workoutCompliance: 90,
    aiRecommendation: 'Solid 90% compliance. Gaining steady muscle mass.',
    lastUpdated: getDaysAgo(6),
    progressHistory: [
      { date: getDaysAgo(20), weight: 175 },
      { date: getDaysAgo(10), weight: 178 },
      { date: getDaysAgo(6), weight: 180 },
    ],
    notes: ['Gaining strength steadily, sleep is improving.']
  }
];

export async function seed12Clients(coachId: string) {
  // Format them for Supabase
  const rowsToInsert = DUMMY_CLIENTS.map((client) => {
    // Extract standard columns
    const { fullName, email, ...metadata } = client;
    
    return {
      coach_id: coachId,
      full_name: fullName,
      email: email,
      metadata: metadata, // store all the UI-specific stuff in JSONB
    };
  });

  const { error } = await supabase.from('clients').insert(rowsToInsert);
  
  if (error) {
    console.error('Failed to seed clients:', error);
    throw error;
  }
}
