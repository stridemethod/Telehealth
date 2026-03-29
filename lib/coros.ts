/**
 * Coros Open API client.
 *
 * Register your app and get credentials at: https://open.coros.com
 * OAuth2 docs: https://open.coros.com/docs
 */

import { DailyMetrics, Activity, CorosToken } from '@/types';
import { format, subDays } from 'date-fns';

const COROS_BASE = 'https://open.coros.com';

// ── OAuth helpers ──────────────────────────────────────────────────────────────

export function getCorosAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.COROS_CLIENT_ID!,
    redirect_uri: process.env.COROS_REDIRECT_URI!,
    response_type: 'code',
    state,
  });
  return `${COROS_BASE}/oauth2/authorize?${params}`;
}

export async function exchangeCorosCode(code: string): Promise<CorosToken> {
  const res = await fetch(`${COROS_BASE}/oauth2/accesstoken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.COROS_CLIENT_ID!,
      client_secret: process.env.COROS_CLIENT_SECRET!,
      code,
      grant_type: 'authorization_code',
      redirect_uri: process.env.COROS_REDIRECT_URI!,
    }),
  });

  if (!res.ok) {
    throw new Error(`Coros token exchange failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    userId: data.user_id ?? data.openId,
  };
}

export async function refreshCorosToken(token: CorosToken): Promise<CorosToken> {
  if (!token.refreshToken) throw new Error('No refresh token available');

  const res = await fetch(`${COROS_BASE}/oauth2/accesstoken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.COROS_CLIENT_ID!,
      client_secret: process.env.COROS_CLIENT_SECRET!,
      refresh_token: token.refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) throw new Error(`Coros refresh failed: ${res.status}`);
  const data = await res.json();

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? token.refreshToken,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    userId: token.userId,
  };
}

// ── API requests ───────────────────────────────────────────────────────────────

async function corosGet(
  path: string,
  token: CorosToken,
  params: Record<string, string> = {}
) {
  const url = new URL(`${COROS_BASE}${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token.accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Coros API error ${res.status} for ${path}: ${await res.text()}`);
  }
  return res.json();
}

// ── Data fetchers ──────────────────────────────────────────────────────────────

/** Fetch the last `days` days of daily health summary (HRV, resting HR, steps, sleep). */
export async function fetchCorosHealthMetrics(
  token: CorosToken,
  days = 30
): Promise<DailyMetrics[]> {
  const endDate = format(new Date(), 'yyyyMMdd');
  const startDate = format(subDays(new Date(), days), 'yyyyMMdd');

  // Fetch in parallel: sleep, daily activity, HRV
  const [sleepData, activityData, hrvData] = await Promise.allSettled([
    corosGet('/v2/coros/health/sleep', token, { startDay: startDate, endDay: endDate }),
    corosGet('/v2/coros/health/dailyActivity', token, { startDay: startDate, endDay: endDate }),
    corosGet('/v2/coros/health/hrv', token, { startDay: startDate, endDay: endDate }),
  ]);

  const byDate = new Map<string, Partial<DailyMetrics>>();

  function get(date: string) {
    if (!byDate.has(date)) byDate.set(date, { date, source: ['coros'] });
    return byDate.get(date)!;
  }

  // Sleep
  if (sleepData.status === 'fulfilled' && sleepData.value?.data) {
    for (const item of sleepData.value.data) {
      const date = String(item.date ?? item.day ?? '').replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3');
      if (!date) continue;
      const day = get(date);
      // Coros returns sleep duration in seconds or minutes depending on version
      if (item.totalSleepTime !== undefined) {
        day.sleepHours = Math.round((item.totalSleepTime / 3600) * 10) / 10;
      } else if (item.sleepDuration !== undefined) {
        day.sleepHours = Math.round((item.sleepDuration / 60) * 10) / 10;
      }
      if (item.sleepScore !== undefined) day.sleepScore = item.sleepScore;
    }
  }

  // Daily activity (steps, calories, resting HR)
  if (activityData.status === 'fulfilled' && activityData.value?.data) {
    for (const item of activityData.value.data) {
      const date = String(item.date ?? item.day ?? '').replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3');
      if (!date) continue;
      const day = get(date);
      if (item.step !== undefined) day.steps = item.step;
      if (item.calorie !== undefined) day.activeCalories = item.calorie;
      if (item.restingHeartRate !== undefined) day.restingHR = item.restingHeartRate;
    }
  }

  // HRV
  if (hrvData.status === 'fulfilled' && hrvData.value?.data) {
    for (const item of hrvData.value.data) {
      const date = String(item.date ?? item.day ?? '').replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3');
      if (!date) continue;
      const day = get(date);
      if (item.hrv !== undefined) day.hrv = item.hrv;
    }
  }

  return Array.from(byDate.values()) as DailyMetrics[];
}

/** Fetch recent sport activities from Coros. */
export async function fetchCorosActivities(
  token: CorosToken,
  pageSize = 20
): Promise<Activity[]> {
  const data = await corosGet('/v2/coros/sport/list', token, {
    size: String(pageSize),
    pageNumber: '1',
  });

  if (!data?.data?.list) return [];

  return data.data.list.map((item: Record<string, unknown>) => ({
    id: `coros_${item.labelId ?? item.sportId ?? Math.random()}`,
    startTime: item.startTime
      ? new Date(Number(item.startTime) * 1000).toISOString()
      : String(item.date ?? ''),
    type: corosSportLabel(Number(item.mode ?? item.sportType ?? 0)),
    name: (item.name as string) ?? undefined,
    duration: Number(item.totalTime ?? item.duration ?? 0),
    distance: item.distance ? Number(item.distance) : undefined,
    calories: item.calorie ? Number(item.calorie) : undefined,
    avgHR: item.avgHeartRate ? Number(item.avgHeartRate) : undefined,
    maxHR: item.maxHeartRate ? Number(item.maxHeartRate) : undefined,
    elevationGain: item.totalAscent ? Number(item.totalAscent) : undefined,
    trainingLoad: item.trainingLoad ? Number(item.trainingLoad) : undefined,
    source: 'coros',
  })) as Activity[];
}

function corosSportLabel(mode: number): string {
  const modes: Record<number, string> = {
    100: 'Run',
    101: 'Trail Run',
    102: 'Track Run',
    200: 'Ride',
    201: 'Mountain Bike',
    300: 'Swim',
    400: 'Walk',
    401: 'Hike',
    500: 'Triathlon',
    900: 'Strength',
    901: 'Yoga',
    902: 'Cardio',
  };
  return modes[mode] ?? 'Workout';
}
