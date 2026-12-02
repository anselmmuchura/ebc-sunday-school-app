import { NextResponse } from 'next/server';
import { COOKIE, authConfigured, makeToken, passcodeOk } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!authConfigured()) {
    return NextResponse.json({ error: 'COORDINATOR_PASSCODE and SESSION_SECRET are not set on the server.' }, { status: 500 });
  }
  const body = await request.json().catch(() => ({}));
  if (!passcodeOk(String(body.passcode || ''))) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return NextResponse.json({ error: 'That passcode is not right.' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, makeToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
