import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { YEARS } from '@/lib/config';

export const dynamic = 'force-dynamic';

// Public: who serves where in a year, plus step-in notes. Never exposes device ids, only a "mine" flag.
export async function GET(request) {
  try {
    const year = Number(new URL(request.url).searchParams.get('year'));
    if (!YEARS.includes(year)) return NextResponse.json({ error: 'Unknown year.' }, { status: 400 });
    const clientId = request.headers.get('x-client-id') || '';
    const sql = await getDb();
    const rows = await sql`SELECT id, month, role, seat, name, gender, client_id FROM signups WHERE year = ${year} ORDER BY month, role, seat`;
    const notes = await sql`SELECT id, month, role, seat, for_name, date, cover, body FROM notes WHERE year = ${year} ORDER BY date, id`;
    const signups = rows.map((r) => ({
      id: r.id,
      month: r.month,
      role: r.role,
      seat: r.seat,
      name: r.name,
      gender: r.gender,
      mine: !!clientId && r.client_id === clientId,
    }));
    return NextResponse.json({ signups, notes });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e.message || 'Could not load the schedule.' }, { status: 500 });
  }
}
