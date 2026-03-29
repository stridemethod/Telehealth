import { DailyMetrics, EnergyScore } from '@/types';

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function average(values: number[]): number | undefined {
  if (!values.length) return undefined;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function baseline<K extends keyof DailyMetrics>(
  history: DailyMetrics[],
  key: K
): number | undefined {
  const values = history
    .map((m) => m[key])
    .filter((v): v is number => typeof v === 'number');
  return average(values);
}

/**
 * Calculate an energy/readiness score for a given day.
 *
 * Scoring breakdown (100 pts total):
 *   HRV:        0-35 pts  (compared to personal 30-day baseline)
 *   Sleep:      0-30 pts  (7-9 hrs optimal)
 *   Resting HR: 0-20 pts  (compared to personal 30-day baseline)
 *   Activity:   0-15 pts  (1,000-10,000 steps is positive)
 */
export function calculateEnergyScore(
  today: DailyMetrics,
  history: DailyMetrics[]
): EnergyScore {
  let total = 0;
  const factors: EnergyScore['factors'] = {};

  // --- HRV (0-35 points) ---
  if (today.hrv !== undefined) {
    const base = baseline(history, 'hrv') ?? 50;
    const ratio = today.hrv / base;
    // ratio 1.0 = 17.5 pts (neutral), scales linearly, capped 0-35
    const pts = clamp(Math.round(ratio * 17.5), 0, 35);
    factors.hrv = { score: pts, value: today.hrv };
    total += pts;
  } else {
    // No data – assume neutral half-score
    total += 17;
  }

  // --- Sleep (0-30 points) ---
  if (today.sleepHours !== undefined) {
    const hours = today.sleepHours;
    let pts: number;
    if (hours >= 7 && hours <= 9) {
      pts = 30;
    } else if (hours >= 6 && hours < 7) {
      pts = 22;
    } else if (hours > 9 && hours <= 10) {
      pts = 24;
    } else if (hours >= 5 && hours < 6) {
      pts = 12;
    } else if (hours > 10) {
      pts = 15;
    } else {
      pts = 0;
    }
    factors.sleep = { score: pts, value: hours };
    total += pts;
  } else {
    total += 15;
  }

  // --- Resting HR (0-20 points) ---
  if (today.restingHR !== undefined) {
    const base = baseline(history, 'restingHR') ?? 65;
    // Lower than baseline = better; ratio < 1 means good
    const ratio = base / today.restingHR;
    const pts = clamp(Math.round(ratio * 10), 0, 20);
    factors.restingHR = { score: pts, value: today.restingHR };
    total += pts;
  } else {
    total += 10;
  }

  // --- Steps / Activity (0-15 points) ---
  if (today.steps !== undefined) {
    const steps = today.steps;
    let pts: number;
    if (steps >= 7500) {
      pts = 15;
    } else if (steps >= 5000) {
      pts = 10;
    } else if (steps >= 2500) {
      pts = 6;
    } else {
      pts = 2;
    }
    factors.activity = { score: pts, value: steps };
    total += pts;
  } else {
    total += 7;
  }

  const score = clamp(total, 0, 100);

  let level: EnergyScore['level'];
  let color: string;
  let recommendation: string;

  if (score >= 80) {
    level = 'high';
    color = 'cyan';
    recommendation =
      'Excellent readiness! Great day for high-intensity training or a long effort.';
  } else if (score >= 65) {
    level = 'good';
    color = 'green';
    recommendation =
      'Good energy. Moderate to hard training is well-supported today.';
  } else if (score >= 45) {
    level = 'moderate';
    color = 'yellow';
    recommendation =
      'Moderate readiness. Stick to easy-to-moderate intensity and listen to your body.';
  } else {
    level = 'low';
    color = 'red';
    recommendation =
      'Low readiness. Prioritise recovery – a walk, stretch, or rest day is recommended.';
  }

  return { score, level, color, factors, recommendation };
}
