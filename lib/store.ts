import fs from 'fs';
import path from 'path';
import { HealthStore, DailyMetrics, Activity } from '@/types';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'health-store.json');

const defaultStore: HealthStore = {
  metrics: [],
  activities: [],
};

export function readStore(): HealthStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
      writeStore(defaultStore);
      return structuredClone(defaultStore);
    }
    const data = fs.readFileSync(STORE_FILE, 'utf-8');
    return JSON.parse(data) as HealthStore;
  } catch {
    return structuredClone(defaultStore);
  }
}

export function writeStore(store: HealthStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

/** Upsert daily metrics by date, merging fields from multiple sources */
export function upsertMetrics(incoming: DailyMetrics[]): void {
  const store = readStore();
  const byDate = new Map(store.metrics.map((m) => [m.date, m]));

  for (const m of incoming) {
    const existing = byDate.get(m.date);
    if (existing) {
      // Merge: prefer incoming non-null values, combine sources
      const merged: DailyMetrics = {
        ...existing,
        ...Object.fromEntries(
          Object.entries(m).filter(([, v]) => v !== undefined && v !== null)
        ),
        source: Array.from(new Set([...existing.source, ...m.source])),
      };
      byDate.set(m.date, merged);
    } else {
      byDate.set(m.date, m);
    }
  }

  store.metrics = Array.from(byDate.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  writeStore(store);
}

/** Upsert activities by id */
export function upsertActivities(incoming: Activity[]): void {
  const store = readStore();
  const byId = new Map(store.activities.map((a) => [a.id, a]));
  for (const a of incoming) {
    byId.set(a.id, a);
  }
  store.activities = Array.from(byId.values()).sort((a, b) =>
    b.startTime.localeCompare(a.startTime)
  );
  writeStore(store);
}

/** Return the most recent N days of metrics */
export function getRecentMetrics(days = 30): DailyMetrics[] {
  const store = readStore();
  return store.metrics.slice(-days);
}

/** Return the most recent N activities */
export function getRecentActivities(limit = 20): Activity[] {
  const store = readStore();
  return store.activities.slice(0, limit);
}
