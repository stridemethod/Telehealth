'use client';

import {
  ResponsiveContainer,
  LineChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { DailyMetrics } from '@/types';
import { format, parseISO } from 'date-fns';

interface Props {
  metrics: DailyMetrics[];
}

function shortDate(dateStr: string) {
  try {
    return format(parseISO(dateStr), 'MMM d');
  } catch {
    return dateStr.slice(5);
  }
}

function HRVChart({ data }: { data: Array<{ date: string; hrv: number }> }) {
  const avg = data.length ? Math.round(data.reduce((s, d) => s + d.hrv, 0) / data.length) : 0;
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
        HRV Trend (ms)
      </h3>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
          <Tooltip
            formatter={(v: number) => [`${v} ms`, 'HRV']}
            labelFormatter={shortDate}
          />
          <ReferenceLine y={avg} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: `avg ${avg}`, fontSize: 10 }} />
          <Line type="monotone" dataKey="hrv" stroke="#06b6d4" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function SleepChart({ data }: { data: Array<{ date: string; sleepHours: number }> }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
        Sleep (hours)
      </h3>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11 }} domain={[0, 12]} />
          <Tooltip formatter={(v: number) => [`${v} hrs`, 'Sleep']} labelFormatter={shortDate} />
          <ReferenceLine y={8} stroke="#22c55e" strokeDasharray="4 4" label={{ value: 'goal 8h', fontSize: 10 }} />
          <Bar dataKey="sleepHours" fill="#818cf8" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function RestingHRChart({ data }: { data: Array<{ date: string; restingHR: number }> }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
        Resting Heart Rate (bpm)
      </h3>
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
          <Tooltip formatter={(v: number) => [`${v} bpm`, 'Resting HR']} labelFormatter={shortDate} />
          <Line type="monotone" dataKey="restingHR" stroke="#f43f5e" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function TrendChart({ metrics }: Props) {
  const hrvData = metrics.filter((m) => m.hrv !== undefined).map((m) => ({ date: m.date, hrv: m.hrv! }));
  const sleepData = metrics.filter((m) => m.sleepHours !== undefined).map((m) => ({ date: m.date, sleepHours: m.sleepHours! }));
  const hrData = metrics.filter((m) => m.restingHR !== undefined).map((m) => ({ date: m.date, restingHR: m.restingHR! }));

  if (!hrvData.length && !sleepData.length && !hrData.length) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-slate-700">30-Day Trends</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {hrvData.length > 1 && <HRVChart data={hrvData} />}
        {sleepData.length > 1 && <SleepChart data={sleepData} />}
        {hrData.length > 1 && <RestingHRChart data={hrData} />}
      </div>
    </div>
  );
}
