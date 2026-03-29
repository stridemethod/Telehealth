import { NextResponse } from 'next/server';
import { getCorosAuthUrl } from '@/lib/coros';

export async function GET() {
  if (!process.env.COROS_CLIENT_ID || !process.env.COROS_REDIRECT_URI) {
    return NextResponse.json(
      { error: 'Coros credentials not configured. Copy .env.example to .env.local and fill in your API keys.' },
      { status: 503 }
    );
  }

  const state = Math.random().toString(36).slice(2);
  const url = getCorosAuthUrl(state);

  // Store state in a short-lived cookie for CSRF verification
  const response = NextResponse.redirect(url);
  response.cookies.set('coros_oauth_state', state, {
    httpOnly: true,
    maxAge: 600,
    path: '/',
    sameSite: 'lax',
  });
  return response;
}
