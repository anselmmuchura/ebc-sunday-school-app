import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { isCoordinator } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Coordinator only: every sign-up and release, newest first.
export async function GET(request) {
  try {
    if (!isCoordinator(request)) return NextResponse.json({ error: 'Coordinator sign-in required.' }, { status: 401 });
    const sql = await getDb();
    const rows = await sql`SELECT id, action, year, month, role, seat, name, gender, by_name, by_coordinator, created_at
      FROM history ORDER BY created_at DESC, id DESC LIMIT 500`;
    return NextResponse.json({ history: rows });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e.message || 'Could not load history.' }, { status: 500 });
  }
}
