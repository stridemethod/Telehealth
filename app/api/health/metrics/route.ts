import { NextResponse } from 'next/server';
import { getRecentMetrics, getRecentActivities, readStore } from '@/lib/store';
import { calculateEnergyScore } from '@/lib/energy';

export async function GET() {
  const metrics = getRecentMetrics(30);
  const activities = getRecentActivities(20);
  const store = readStore();

  // Calculate today's energy score using the last 30 days as history baseline
  const today = metrics.at(-1);
  const history = metrics.slice(0, -1); // all except today
  const energyScore = today ? calculateEnergyScore(today, history) : null;

  return NextResponse.json({
    metrics,
    activities,
    energyScore,
    connected: {
      coros: !!store.corosToken,
      lastCorosSync: store.lastCorosSync ?? null,
      lastAppleHealthImport: store.lastAppleHealthImport ?? null,
    },
  });
}
