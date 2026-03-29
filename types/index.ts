export interface DailyMetrics {
  date: string; // YYYY-MM-DD
  hrv?: number; // ms (SDNN)
  restingHR?: number; // bpm
  sleepHours?: number; // hours
  sleepScore?: number; // 0-100
  steps?: number;
  activeCalories?: number;
  vo2max?: number; // ml/kg/min
  trainingLoad?: number; // arbitrary units
  source: string[]; // e.g. ['coros', 'apple_health']
}

export interface Activity {
  id: string;
  startTime: string; // ISO string
  type: string; // e.g. 'Run', 'Ride', 'Swim'
  name?: string;
  duration: number; // seconds
  distance?: number; // meters
  calories?: number;
  avgHR?: number; // bpm
  maxHR?: number; // bpm
  elevationGain?: number; // meters
  trainingLoad?: number;
  source: string;
}

export interface CorosToken {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // unix timestamp ms
  userId?: string;
}

export interface HealthStore {
  corosToken?: CorosToken;
  metrics: DailyMetrics[];
  activities: Activity[];
  lastCorosSync?: string; // ISO string
  lastAppleHealthImport?: string; // ISO string
}

export interface EnergyScore {
  score: number; // 0-100
  level: 'low' | 'moderate' | 'good' | 'high';
  color: string; // tailwind color class
  factors: {
    hrv?: { score: number; value?: number };
    sleep?: { score: number; value?: number };
    restingHR?: { score: number; value?: number };
    activity?: { score: number; value?: number };
  };
  recommendation: string;
}
