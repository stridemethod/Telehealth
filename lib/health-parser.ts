/**
 * Parser for Apple Health XML exports.
 *
 * To export: iOS Health app → profile icon → Export All Health Data
 * The ZIP contains export.xml which is parsed here.
 */

import { parseString } from 'xml2js';
import { DailyMetrics, Activity } from '@/types';
import { format, parseISO } from 'date-fns';

interface AppleRecord {
  $: {
    type: string;
    unit?: string;
    value?: string;
    startDate: string;
    endDate: string;
    sourceName?: string;
  };
}

interface AppleWorkout {
  $: {
    workoutActivityType: string;
    duration?: string;
    durationUnit?: string;
    startDate: string;
    endDate: string;
    totalDistance?: string;
    totalDistanceUnit?: string;
    totalEnergyBurned?: string;
    totalEnergyBurnedUnit?: string;
  };
  WorkoutStatistics?: Array<{
    $: {
      type: string;
      average?: string;
      maximum?: string;
    };
  }>;
}

interface AppleHealthData {
  HealthData: {
    Record?: AppleRecord[];
    Workout?: AppleWorkout[];
  };
}

function toDate(dateStr: string): string {
  // Apple Health dates: "2024-01-14 23:30:00 +0800"
  try {
    const normalized = dateStr.replace(' ', 'T').replace(/\s([+-]\d{2})(\d{2})$/, '$1:$2');
    return format(new Date(normalized), 'yyyy-MM-dd');
  } catch {
    return dateStr.slice(0, 10);
  }
}

function activityTypeLabel(appleType: string): string {
  const map: Record<string, string> = {
    HKWorkoutActivityTypeRunning: 'Run',
    HKWorkoutActivityTypeCycling: 'Ride',
    HKWorkoutActivityTypeSwimming: 'Swim',
    HKWorkoutActivityTypeWalking: 'Walk',
    HKWorkoutActivityTypeHiking: 'Hike',
    HKWorkoutActivityTypeTraditionalStrengthTraining: 'Strength',
    HKWorkoutActivityTypeYoga: 'Yoga',
    HKWorkoutActivityTypeElliptical: 'Elliptical',
    HKWorkoutActivityTypeRowing: 'Row',
    HKWorkoutActivityTypeCrossTraining: 'Cross Training',
  };
  return map[appleType] ?? appleType.replace('HKWorkoutActivityType', '');
}

export async function parseAppleHealthXML(xmlContent: string): Promise<{
  metrics: DailyMetrics[];
  activities: Activity[];
}> {
  return new Promise((resolve, reject) => {
    parseString(xmlContent, { explicitArray: true }, (err, result: AppleHealthData) => {
      if (err) return reject(err);

      const records = result.HealthData.Record ?? [];
      const workouts = result.HealthData.Workout ?? [];

      // Aggregate records by date
      const byDate = new Map<string, Partial<DailyMetrics> & { _sleepMinutes?: number[] }>();

      function getOrCreate(date: string) {
        if (!byDate.has(date)) {
          byDate.set(date, { date, source: ['apple_health'] });
        }
        return byDate.get(date)!;
      }

      for (const rec of records) {
        const { type, value, startDate } = rec.$;
        const date = toDate(startDate);
        if (!value) continue;
        const num = parseFloat(value);
        if (isNaN(num)) continue;

        const day = getOrCreate(date);

        switch (type) {
          case 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN':
            // Take the max HRV reading of the day (overnight readings are most meaningful)
            if (!day.hrv || num > day.hrv) day.hrv = Math.round(num * 10) / 10;
            break;
          case 'HKQuantityTypeIdentifierRestingHeartRate':
            day.restingHR = Math.round(num);
            break;
          case 'HKQuantityTypeIdentifierStepCount':
            day.steps = (day.steps ?? 0) + Math.round(num);
            break;
          case 'HKQuantityTypeIdentifierActiveEnergyBurned':
            day.activeCalories = Math.round((day.activeCalories ?? 0) + num);
            break;
          case 'HKQuantityTypeIdentifierVO2Max':
            day.vo2max = Math.round(num * 10) / 10;
            break;
          case 'HKCategoryTypeIdentifierSleepAnalysis': {
            // value: HKCategoryValueSleepAnalysisAsleep or InBed
            if (value === 'HKCategoryValueSleepAnalysisAsleep' ||
                value === 'HKCategoryValueSleepAnalysisAsleepCore' ||
                value === 'HKCategoryValueSleepAnalysisAsleepDeep' ||
                value === 'HKCategoryValueSleepAnalysisAsleepREM') {
              const start = new Date(startDate.replace(' ', 'T'));
              const end = new Date(rec.$.endDate.replace(' ', 'T'));
              const mins = (end.getTime() - start.getTime()) / 60000;
              if (!day._sleepMinutes) day._sleepMinutes = [];
              day._sleepMinutes.push(mins);
            }
            break;
          }
        }
      }

      // Convert sleep minutes to hours
      const metrics: DailyMetrics[] = [];
      for (const [date, day] of byDate.entries()) {
        if (day._sleepMinutes?.length) {
          day.sleepHours = Math.round((day._sleepMinutes.reduce((a, b) => a + b, 0) / 60) * 10) / 10;
        }
        const { _sleepMinutes: _, ...clean } = day;
        metrics.push({ date, source: ['apple_health'], ...clean } as DailyMetrics);
      }

      // Parse workouts into activities
      const activities: Activity[] = workouts.map((w, i) => {
        const $ = w.$;
        const durationSec = $.durationUnit === 'min'
          ? Math.round((parseFloat($.duration ?? '0')) * 60)
          : Math.round(parseFloat($.duration ?? '0'));

        const distanceM = $.totalDistance
          ? $.totalDistanceUnit === 'km'
            ? parseFloat($.totalDistance) * 1000
            : $.totalDistanceUnit === 'mi'
            ? parseFloat($.totalDistance) * 1609.34
            : parseFloat($.totalDistance)
          : undefined;

        const stats = w.WorkoutStatistics ?? [];
        const hrStat = stats.find((s) =>
          s.$.type === 'HKQuantityTypeIdentifierHeartRate'
        );

        return {
          id: `apple_${i}_${$.startDate}`,
          startTime: $.startDate,
          type: activityTypeLabel($.workoutActivityType),
          duration: durationSec,
          distance: distanceM ? Math.round(distanceM) : undefined,
          calories: $.totalEnergyBurned ? Math.round(parseFloat($.totalEnergyBurned)) : undefined,
          avgHR: hrStat?.$?.average ? Math.round(parseFloat(hrStat.$.average)) : undefined,
          maxHR: hrStat?.$?.maximum ? Math.round(parseFloat(hrStat.$.maximum)) : undefined,
          source: 'apple_health',
        } as Activity;
      });

      resolve({ metrics, activities });
    });
  });
}
