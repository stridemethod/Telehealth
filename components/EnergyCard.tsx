'use client';

import { EnergyScore } from '@/types';

const levelStyles: Record<EnergyScore['level'], { ring: string; bg: string; text: string; label: string }> = {
  high:     { ring: 'ring-cyan-400',   bg: 'bg-cyan-50',   text: 'text-cyan-700',   label: 'High' },
  good:     { ring: 'ring-green-400',  bg: 'bg-green-50',  text: 'text-green-700',  label: 'Good' },
  moderate: { ring: 'ring-yellow-400', bg: 'bg-yellow-50', text: 'text-yellow-700', label: 'Moderate' },
  low:      { ring: 'ring-red-400',    bg: 'bg-red-50',    text: 'text-red-700',    label: 'Low' },
};

function CircleScore({ score, level }: { score: number; level: EnergyScore['level'] }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  const strokeColors: Record<EnergyScore['level'], string> = {
    high: '#06b6d4',
    good: '#22c55e',
    moderate: '#f59e0b',
    low: '#ef4444',
  };

  return (
    <div className="relative w-36 h-36">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={strokeColors[level]}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-slate-800">{score}</span>
        <span className="text-xs text-slate-500 mt-0.5">/ 100</span>
      </div>
    </div>
  );
}

function FactorBar({ label, score, max }: { label: string; score: number; max: number }) {
  const pct = Math.round((score / max) * 100);
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-20 text-slate-500 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-slate-400 rounded-full transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-8 text-right text-slate-600 font-medium">{score}</span>
    </div>
  );
}

export default function EnergyCard({ energy }: { energy: EnergyScore }) {
  const style = levelStyles[energy.level];

  return (
    <div className={`rounded-2xl p-6 ring-2 ${style.ring} ${style.bg}`}>
      <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
        Today&apos;s Energy Score
      </h2>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <CircleScore score={energy.score} level={energy.level} />

        <div className="flex-1 space-y-3 w-full">
          <div className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${style.text} ${style.bg} ring-1 ${style.ring}`}>
            {style.label} Energy
          </div>
          <p className="text-sm text-slate-600">{energy.recommendation}</p>

          <div className="space-y-1.5 pt-1">
            {energy.factors.hrv && (
              <FactorBar label="HRV" score={energy.factors.hrv.score} max={35} />
            )}
            {energy.factors.sleep && (
              <FactorBar label="Sleep" score={energy.factors.sleep.score} max={30} />
            )}
            {energy.factors.restingHR && (
              <FactorBar label="Resting HR" score={energy.factors.restingHR.score} max={20} />
            )}
            {energy.factors.activity && (
              <FactorBar label="Activity" score={energy.factors.activity.score} max={15} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
