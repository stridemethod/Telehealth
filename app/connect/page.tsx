'use client';

import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

interface ConnectionStatus {
  coros: boolean;
  lastCorosSync: string | null;
  lastAppleHealthImport: string | null;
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

function StatusBadge({ connected, label }: { connected: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full ${
        connected ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-green-500' : 'bg-slate-400'}`} />
      {label}
    </span>
  );
}

function ConnectPageInner() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<ConnectionStatus | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const [disconnecting, setDisconnecting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const successParam = searchParams.get('success');
  const errorParam = searchParams.get('error');

  async function loadStatus() {
    const res = await fetch('/api/health/metrics');
    if (res.ok) {
      const json = await res.json();
      setStatus(json.connected);
    }
  }

  useEffect(() => { loadStatus(); }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadMsg('');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/health/upload', { method: 'POST', body: form });
      const json = await res.json();
      if (res.ok) {
        setUploadMsg(`Imported ${json.imported.metrics} days of data & ${json.imported.activities} activities.`);
        await loadStatus();
      } else {
        setUploadMsg(`Error: ${json.error}`);
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function disconnectCoros() {
    if (!confirm('Disconnect Coros? Your synced data will remain.')) return;
    setDisconnecting(true);
    await fetch('/api/coros/disconnect', { method: 'POST' });
    await loadStatus();
    setDisconnecting(false);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-800">Connect Your Apps</h1>

      {/* Banner messages */}
      {successParam === 'coros_connected' && (
        <div className="bg-green-50 border border-green-200 text-green-800 text-sm rounded-lg px-4 py-3">
          Coros connected successfully! Go to the dashboard and click &ldquo;Sync Coros&rdquo; to import your data.
        </div>
      )}
      {errorParam && (
        <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-3">
          Error: {errorParam.replace(/_/g, ' ')}. Please try again.
        </div>
      )}

      {/* Coros card */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center text-white font-bold text-sm">
              C
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">Coros</h2>
              <p className="text-xs text-slate-500">GPS sports watch & health data</p>
            </div>
          </div>
          <StatusBadge connected={status?.coros ?? false} label={status?.coros ? 'Connected' : 'Not connected'} />
        </div>

        <p className="text-sm text-slate-600 mt-3">
          Syncs workouts, HRV, resting heart rate, sleep, steps and training load directly from your Coros account via OAuth2.
        </p>

        {status?.lastCorosSync && (
          <p className="text-xs text-slate-400 mt-1">Last synced {timeAgo(status.lastCorosSync)}</p>
        )}

        <div className="flex gap-2 mt-4">
          {!status?.coros ? (
            <a
              href="/api/auth/coros"
              className="px-4 py-2 bg-slate-900 text-white text-sm rounded-lg hover:bg-slate-700 transition-colors"
            >
              Connect Coros
            </a>
          ) : (
            <button
              onClick={disconnectCoros}
              disabled={disconnecting}
              className="px-4 py-2 bg-red-50 text-red-600 text-sm rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
            >
              {disconnecting ? 'Disconnecting…' : 'Disconnect'}
            </button>
          )}
        </div>

        <div className="mt-4 p-3 bg-slate-50 rounded-lg text-xs text-slate-500 space-y-1">
          <p className="font-medium text-slate-600">Setup required:</p>
          <p>1. Register a developer app at <span className="font-mono">open.coros.com</span></p>
          <p>2. Copy <span className="font-mono">.env.example</span> to <span className="font-mono">.env.local</span></p>
          <p>3. Fill in your <span className="font-mono">COROS_CLIENT_ID</span> and <span className="font-mono">COROS_CLIENT_SECRET</span></p>
        </div>
      </div>

      {/* Apple Health card */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500 flex items-center justify-center text-xl">
              ❤️
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">Apple Health</h2>
              <p className="text-xs text-slate-500">iPhone health & fitness data</p>
            </div>
          </div>
          <StatusBadge
            connected={!!status?.lastAppleHealthImport}
            label={status?.lastAppleHealthImport ? 'Data imported' : 'Not imported'}
          />
        </div>

        <p className="text-sm text-slate-600 mt-3">
          Import HRV, sleep, resting heart rate, steps, and workouts from an Apple Health XML export.
        </p>

        {status?.lastAppleHealthImport && (
          <p className="text-xs text-slate-400 mt-1">
            Last imported {timeAgo(status.lastAppleHealthImport)}
          </p>
        )}

        <div className="mt-4">
          <label
            htmlFor="health-upload"
            className={`inline-block px-4 py-2 text-sm rounded-lg cursor-pointer transition-colors ${
              uploading
                ? 'bg-slate-100 text-slate-400 cursor-wait'
                : 'bg-red-500 text-white hover:bg-red-400'
            }`}
          >
            {uploading ? 'Importing…' : 'Upload export.xml'}
          </label>
          <input
            id="health-upload"
            ref={fileInputRef}
            type="file"
            accept=".xml"
            className="hidden"
            onChange={handleFileUpload}
            disabled={uploading}
          />
        </div>

        {uploadMsg && (
          <p className={`text-sm mt-2 ${uploadMsg.startsWith('Error') ? 'text-red-600' : 'text-green-600'}`}>
            {uploadMsg}
          </p>
        )}

        <div className="mt-4 p-3 bg-slate-50 rounded-lg text-xs text-slate-500 space-y-1">
          <p className="font-medium text-slate-600">How to export:</p>
          <p>1. Open the Health app on your iPhone</p>
          <p>2. Tap your profile picture → Export All Health Data</p>
          <p>3. Unzip the file and upload <span className="font-mono">export.xml</span> here</p>
        </div>
      </div>

      {/* What data we use */}
      <div className="bg-slate-50 rounded-xl p-5 text-sm text-slate-600">
        <h3 className="font-semibold text-slate-700 mb-2">What data is used?</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[
            ['💓', 'HRV (heart rate variability)'],
            ['❤️', 'Resting heart rate'],
            ['😴', 'Sleep duration & quality'],
            ['👣', 'Daily step count'],
            ['🔥', 'Active calories burned'],
            ['🏃', 'Workouts & activities'],
            ['📊', 'Training load & recovery'],
            ['💨', 'VO2 max'],
          ].map(([icon, label]) => (
            <div key={label} className="flex items-center gap-2">
              <span>{icon}</span>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          All data is stored locally on your machine and never sent to any third party.
        </p>
      </div>
    </div>
  );
}

export default function ConnectPage() {
  return (
    <Suspense>
      <ConnectPageInner />
    </Suspense>
  );
}
