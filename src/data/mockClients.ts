export type FitnessGoal = 'Bulking' | 'Cutting' | 'Maintenance' | 'Recomp';
export type ClientStatus = 'Active' | 'Inactive';

export interface ProgressLog {
  date: string;
  weight: number;
}

export interface Client {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  age: number;
  gender: string;
  currentWeight: number; // in lbs
  previousWeight: number; // in lbs
  targetWeight: number;
  bodyFatPercentage?: number;
  height?: number; // in inches or cm
  goal: FitnessGoal;
  status: ClientStatus;
  progressHistory: ProgressLog[];
  notes: string[];
  lastUpdated: string;
}

// Generate dates relative to today for Traffic Light status
const today = new Date();
const getDaysAgo = (days: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
};

export const mockClients: Client[] = [
  {
    id: '1',
    fullName: 'Sarah Jenkins',
    email: 'sarah.j@example.com',
    phone: '(555) 123-4567',
    age: 28,
    gender: 'Female',
    currentWeight: 142,
    previousWeight: 144, // Lost weight (Good for Cutting)
    targetWeight: 135,
    bodyFatPercentage: 22,
    height: 65,
    goal: 'Cutting',
    status: 'Active',
    lastUpdated: getDaysAgo(3), // Green (< 7 days)
    progressHistory: [
      { date: '2026-04-01', weight: 148 },
      { date: '2026-04-15', weight: 146 },
      { date: '2026-05-01', weight: 144 },
      { date: '2026-05-15', weight: 142 },
    ],
    notes: [
      'Started new macro split 40/30/30. Feeling energetic.',
      'Slight knee pain during squats. Subbing with leg press for 2 weeks.',
    ]
  },
  {
    id: '2',
    fullName: 'Michael Chen',
    email: 'mchen@example.com',
    phone: '(555) 987-6543',
    age: 34,
    gender: 'Male',
    currentWeight: 175,
    previousWeight: 173, // Gained weight (Good for Bulking)
    targetWeight: 190,
    bodyFatPercentage: 14,
    height: 70,
    goal: 'Bulking',
    status: 'Active',
    lastUpdated: getDaysAgo(10), // Yellow (8-14 days)
    progressHistory: [
      { date: '2026-03-01', weight: 168 },
      { date: '2026-04-01', weight: 170 },
      { date: '2026-05-01', weight: 173 },
      { date: '2026-05-15', weight: 175 },
    ],
    notes: [
      'Struggling to hit caloric surplus on weekends.',
      'Hit PR on bench press: 225 lbs!',
    ]
  },
  {
    id: '3',
    fullName: 'Emma Roberts',
    email: 'eroberts@example.com',
    phone: '(555) 456-7890',
    age: 41,
    gender: 'Female',
    currentWeight: 160,
    previousWeight: 163,
    targetWeight: 155,
    bodyFatPercentage: 28,
    height: 64,
    goal: 'Recomp',
    status: 'Inactive',
    lastUpdated: getDaysAgo(20), // Red (> 15 days)
    progressHistory: [
      { date: '2026-01-01', weight: 165 },
      { date: '2026-02-01', weight: 163 },
      { date: '2026-03-01', weight: 160 },
    ],
    notes: [
      'Taking a break for a month due to travel.',
    ]
  },
  {
    id: '4',
    fullName: 'David Miller',
    email: 'dmiller@example.com',
    phone: '(555) 222-3333',
    age: 25,
    gender: 'Male',
    currentWeight: 185,
    previousWeight: 185, // Same weight
    targetWeight: 185,
    bodyFatPercentage: 12,
    height: 72,
    goal: 'Maintenance',
    status: 'Active',
    lastUpdated: getDaysAgo(1), // Green (< 7 days)
    progressHistory: [
      { date: '2026-04-01', weight: 184 },
      { date: '2026-04-15', weight: 186 },
      { date: '2026-05-01', weight: 185 },
      { date: '2026-05-15', weight: 185 },
    ],
    notes: [
      'Form on deadlifts looks perfect.',
    ]
  }
];
