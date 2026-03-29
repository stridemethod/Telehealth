'use client';

import { Activity } from '@/types';
import { format, parseISO } from 'date-fns';

const typeIcons: Record<string, string> = {
  Run: '🏃',
  'Trail Run': '🏔️',
  Ride: '🚴',
  'Mountain Bike': '🚵',
  Swim: '🏊',
  Walk: '🚶',
  Hike: '🥾',
  Strength: '🏋️',
  Yoga: '🧘',
  Cardio: '💪',
  Row: '🚣',
  Triathlon: '🏅',
};

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s > 0 ? `${s}s` : ''}`.trim();
  return `${s}s`;
}

function formatDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${meters} m`;
}

export default function ActivityList({ activities }: { activities: Activity[] }) {
  if (!activities.length) return null;

  return (
    <div>
      <h2 className="text-base font-semibold text-slate-700 mb-3">Recent Activities</h2>
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm divide-y divide-slate-50">
        {activities.map((a) => (
          <div key={a.id} className="flex items-center gap-3 px-4 py-3">
            <span className="text-2xl" title={a.type}>
              {typeIcons[a.type] ?? '🏅'}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-800 text-sm">{a.name ?? a.type}</span>
                <span className="text-xs text-slate-400">
                  {format(new Date(a.startTime), 'MMM d')}
                </span>
              </div>
              <div className="flex gap-3 text-xs text-slate-500 mt-0.5">
                <span>{formatDuration(a.duration)}</span>
                {a.distance && <span>{formatDistance(a.distance)}</span>}
                {a.avgHR && <span>{a.avgHR} bpm avg</span>}
                {a.calories && <span>{a.calories} kcal</span>}
              </div>
            </div>
            <span className="text-xs text-slate-300 uppercase">{a.source.replace('_', ' ')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
