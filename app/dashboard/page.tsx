'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import EnergyCard from '@/components/EnergyCard';
import MetricsGrid from '@/components/MetricsGrid';
import TrendChart from '@/components/TrendChart';
import ActivityList from '@/components/ActivityList';
import { DailyMetrics, Activity, EnergyScore } from '@/types';

interface DashboardData {
  metrics: DailyMetrics[];
  activities: Activity[];
  energyScore: EnergyScore | null;
  connected: {
    coros: boolean;
    lastCorosSync: string | null;
    lastAppleHealthImport: string | null;
  };
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/health/metrics');
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function syncCoros() {
    setSyncing(true);
    setSyncMsg('');
    try {
      const res = await fetch('/api/coros/sync', { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        setSyncMsg(`Synced ${json.synced.metrics} days & ${json.synced.activities} activities`);
        await load();
      } else {
        setSyncMsg(json.error ?? 'Sync failed');
      }
    } finally {
      setSyncing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        Loading...
      </div>
    );
  }

  const today = data?.metrics.at(-1);
  const hasAnyData = (data?.metrics.length ?? 0) > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Health Dashboard</h1>
        <div className="flex items-center gap-2">
          {data?.connected.coros && (
            <button
              onClick={syncCoros}
              disabled={syncing}
              className="text-sm px-3 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-700 disabled:opacity-50 transition-colors"
            >
              {syncing ? 'Syncing…' : 'Sync Coros'}
            </button>
          )}
          {!data?.connected.coros && (
            <Link
              href="/connect"
              className="text-sm px-3 py-1.5 bg-cyan-600 text-white rounded-lg hover:bg-cyan-500 transition-colors"
            >
              Connect apps
            </Link>
          )}
        </div>
      </div>

      {syncMsg && (
        <div className="text-sm text-slate-600 bg-slate-100 px-3 py-2 rounded-lg">{syncMsg}</div>
      )}

      {/* Sync status */}
      {(data?.connected.lastCorosSync || data?.connected.lastAppleHealthImport) && (
        <div className="flex gap-4 text-xs text-slate-400">
          {data.connected.lastCorosSync && (
            <span>Coros synced {timeAgo(data.connected.lastCorosSync)}</span>
          )}
          {data.connected.lastAppleHealthImport && (
            <span>Apple Health imported {timeAgo(data.connected.lastAppleHealthImport)}</span>
          )}
        </div>
      )}

      {/* No data state */}
      {!hasAnyData && (
        <div className="rounded-xl border-2 border-dashed border-slate-200 p-10 text-center">
          <p className="text-slate-500 text-sm mb-3">No health data yet.</p>
          <Link
            href="/connect"
            className="inline-block px-4 py-2 bg-cyan-600 text-white text-sm rounded-lg hover:bg-cyan-500"
          >
            Connect your apps to get started
          </Link>
        </div>
      )}

      {/* Energy score */}
      {data?.energyScore && <EnergyCard energy={data.energyScore} />}

      {/* Key metrics */}
      {hasAnyData && <MetricsGrid today={today} />}

      {/* Trend charts */}
      {hasAnyData && data?.metrics && <TrendChart metrics={data.metrics} />}

      {/* Activities */}
      {hasAnyData && data?.activities && <ActivityList activities={data.activities} />}
    </div>
  );
}
