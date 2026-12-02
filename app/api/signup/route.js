import { NextResponse } from 'next/server';
import { getDb, logHistory } from '@/lib/db';
import { isCoordinator } from '@/lib/auth';
import { YEARS, roleById } from '@/lib/config';
import { checkSeat, isPast, nkey, validatePerson } from '@/lib/rules';

export const dynamic = 'force-dynamic';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

// Take a role. All rules are enforced here, whatever the browser sent.
export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return fail('Invalid request.');

    const year = Number(body.year);
    const month = Number(body.month);
    const seat = Number(body.seat);
    const role = roleById(body.role);
    if (!YEARS.includes(year) || !Number.isInteger(month) || month < 0 || month > 11 || !role || !Number.isInteger(seat) || seat < 0 || seat >= role.seats.length) {
      return fail('That role does not exist.');
    }
    const person = validatePerson(body.name, body.gender);
    if (person.error) return fail(person.error);

    const clientId = String(request.headers.get('x-client-id') || '').slice(0, 64);
    if (!clientId) return fail('Missing device id. Refresh the page and try again.');

    const coordinator = isCoordinator(request);
    const override = coordinator && body.override === true;
    if (isPast(year, month) && !coordinator) return fail('This month has passed. Ask the coordinator to make changes.', 403);

    const sql = await getDb();
    const rows = await sql`SELECT role, seat, name, gender FROM signups WHERE year = ${year} AND month = ${month}`;
    if (rows.some((r) => r.role === role.id && r.seat === seat)) {
      return fail('That role was just taken by someone else. Refresh to see what is open.', 409);
    }
    if (!override) {
      const why = checkSeat({ role, seat, person, monthSignups: rows, month });
      if (why) return fail(why.text, 409);
    }

    // The unique indexes make the claim safe even when two people tap at the same moment.
    const key = override ? `${nkey(person.name)}#${Date.now()}` : nkey(person.name);
    const inserted = await sql`INSERT INTO signups (year, month, role, seat, name, name_key, gender, client_id)
      VALUES (${year}, ${month}, ${role.id}, ${seat}, ${person.name}, ${key}, ${person.gender}, ${clientId})
      ON CONFLICT DO NOTHING RETURNING id`;
    if (!inserted.length) {
      return fail('Someone else just took that role, or you already serve this month. Refresh and try again.', 409);
    }

    await logHistory(sql, {
      action: 'signed-up',
      year,
      month,
      role: role.id,
      seat,
      name: person.name,
      gender: person.gender,
      byName: coordinator ? 'Coordinator' : person.name,
      byCoordinator: coordinator,
    });
    return NextResponse.json({ ok: true, id: inserted[0].id });
  } catch (e) {
    console.error(e);
    return fail(e.message || 'Could not save.', 500);
  }
}
