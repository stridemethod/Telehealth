'use client';

import { DailyMetrics } from '@/types';

interface MetricTileProps {
  label: string;
  value: string | number | undefined;
  unit?: string;
  icon: string;
  hint?: string;
}

function MetricTile({ label, value, unit, icon, hint }: MetricTileProps) {
  const hasValue = value !== undefined && value !== null;
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</span>
        <span className="text-lg">{icon}</span>
      </div>
      {hasValue ? (
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-slate-800">{value}</span>
          {unit && <span className="text-sm text-slate-400">{unit}</span>}
        </div>
      ) : (
        <span className="text-slate-300 text-sm">No data</span>
      )}
      {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}

export default function MetricsGrid({ today }: { today: DailyMetrics | undefined }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <MetricTile
        label="HRV"
        value={today?.hrv}
        unit="ms"
        icon="💓"
        hint="Heart rate variability"
      />
      <MetricTile
        label="Resting HR"
        value={today?.restingHR}
        unit="bpm"
        icon="❤️"
        hint="Beats per minute"
      />
      <MetricTile
        label="Sleep"
        value={today?.sleepHours}
        unit="hrs"
        icon="😴"
        hint="Last night"
      />
      <MetricTile
        label="Steps"
        value={today?.steps?.toLocaleString()}
        icon="👣"
        hint="Today"
      />
    </div>
  );
}
