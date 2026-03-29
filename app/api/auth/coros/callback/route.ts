import { NextRequest, NextResponse } from 'next/server';
import { exchangeCorosCode } from '@/lib/coros';
import { readStore, writeStore } from '@/lib/store';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  if (error) {
    return NextResponse.redirect(
      new URL(`/connect?error=${encodeURIComponent(error)}`, request.url)
    );
  }

  if (!code) {
    return NextResponse.redirect(new URL('/connect?error=no_code', request.url));
  }

  // Verify state
  const storedState = request.cookies.get('coros_oauth_state')?.value;
  if (!storedState || storedState !== state) {
    return NextResponse.redirect(new URL('/connect?error=state_mismatch', request.url));
  }

  try {
    const token = await exchangeCorosCode(code);
    const store = readStore();
    store.corosToken = token;
    writeStore(store);

    const response = NextResponse.redirect(
      new URL('/connect?success=coros_connected', request.url)
    );
    response.cookies.delete('coros_oauth_state');
    return response;
  } catch (err) {
    console.error('Coros token exchange error:', err);
    return NextResponse.redirect(
      new URL('/connect?error=token_exchange_failed', request.url)
    );
  }
}
