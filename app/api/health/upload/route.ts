import { NextRequest, NextResponse } from 'next/server';
import { parseAppleHealthXML } from '@/lib/health-parser';
import { upsertMetrics, upsertActivities, readStore, writeStore } from '@/lib/store';

export const maxDuration = 60; // seconds – parsing large XML can take a while

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const name = file.name.toLowerCase();
    if (!name.endsWith('.xml') && !name.endsWith('.zip')) {
      return NextResponse.json(
        { error: 'Please upload export.xml from your Apple Health export ZIP' },
        { status: 400 }
      );
    }

    const text = await file.text();
    const { metrics, activities } = await parseAppleHealthXML(text);

    upsertMetrics(metrics);
    upsertActivities(activities);

    const store = readStore();
    store.lastAppleHealthImport = new Date().toISOString();
    writeStore(store);

    return NextResponse.json({
      ok: true,
      imported: { metrics: metrics.length, activities: activities.length },
    });
  } catch (err) {
    console.error('Apple Health upload error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
