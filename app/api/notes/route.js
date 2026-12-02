import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { isCoordinator } from '@/lib/auth';
import { YEARS, roleById } from '@/lib/config';
import { pad, sundays } from '@/lib/rules';

export const dynamic = 'force-dynamic';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

// Coordinator only: record that a volunteer is away on a Sunday and who is stepping in.
export async function POST(request) {
  try {
    if (!isCoordinator(request)) return fail('Coordinator sign-in required.', 401);
    const b = await request.json().catch(() => null);
    if (!b) return fail('Invalid request.');
    const year = Number(b.year);
    const month = Number(b.month);
    const seat = Number(b.seat);
    const role = roleById(b.role);
    if (!YEARS.includes(year) || !Number.isInteger(month) || month < 0 || month > 11 || !role || !Number.isInteger(seat) || seat < 0 || seat >= role.seats.length) {
      return fail('That role does not exist.');
    }
    const okDates = sundays(year, month).map((d) => `${year}-${pad(month + 1)}-${pad(d)}`);
    if (!okDates.includes(b.date)) return fail('Pick one of the Sundays in that month.');

    const sql = await getDb();
    const found = await sql`SELECT name FROM signups WHERE year = ${year} AND month = ${month} AND role = ${role.id} AND seat = ${seat}`;
    if (!found.length) return fail('Nobody is signed up for that role.', 404);

    const cover = String(b.cover || '').trim().slice(0, 80);
    const text = String(b.text || '').trim().slice(0, 300);
    await sql`INSERT INTO notes (year, month, role, seat, for_name, date, cover, body)
      VALUES (${year}, ${month}, ${role.id}, ${seat}, ${found[0].name}, ${b.date}, ${cover}, ${text})`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return fail(e.message || 'Could not save the note.', 500);
  }
}
