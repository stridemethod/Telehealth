import { NextResponse } from 'next/server';
import { fetchCorosHealthMetrics, fetchCorosActivities, refreshCorosToken } from '@/lib/coros';
import { readStore, writeStore, upsertMetrics, upsertActivities } from '@/lib/store';

export async function POST() {
  const store = readStore();

  if (!store.corosToken) {
    return NextResponse.json({ error: 'Coros not connected' }, { status: 401 });
  }

  let token = store.corosToken;

  // Refresh token if expired (with 5-minute buffer)
  if (token.expiresAt < Date.now() + 5 * 60 * 1000) {
    try {
      token = await refreshCorosToken(token);
      store.corosToken = token;
      writeStore(store);
    } catch (err) {
      console.error('Token refresh failed:', err);
      return NextResponse.json({ error: 'Token refresh failed. Please reconnect Coros.' }, { status: 401 });
    }
  }

  try {
    const [metrics, activities] = await Promise.all([
      fetchCorosHealthMetrics(token, 30),
      fetchCorosActivities(token, 30),
    ]);

    upsertMetrics(metrics);
    upsertActivities(activities);

    const updatedStore = readStore();
    updatedStore.lastCorosSync = new Date().toISOString();
    writeStore(updatedStore);

    return NextResponse.json({
      ok: true,
      synced: { metrics: metrics.length, activities: activities.length },
    });
  } catch (err) {
    console.error('Coros sync error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Sync failed' },
      { status: 500 }
    );
  }
}
