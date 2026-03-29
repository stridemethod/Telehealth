import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/store';

export async function POST() {
  const store = readStore();
  delete store.corosToken;
  delete store.lastCorosSync;
  writeStore(store);
  return NextResponse.json({ ok: true });
}
