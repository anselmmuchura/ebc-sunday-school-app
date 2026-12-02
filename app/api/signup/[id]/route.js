import { NextResponse } from 'next/server';
import { getDb, logHistory } from '@/lib/db';
import { isCoordinator } from '@/lib/auth';
import { isPast } from '@/lib/rules';

export const dynamic = 'force-dynamic';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

// Release a role. A volunteer can release only the role signed up from their own device; the coordinator can release any.
export async function DELETE(request, { params }) {
  try {
    const id = Number(params.id);
    if (!Number.isInteger(id)) return fail('Invalid request.');
    const sql = await getDb();
    const found = await sql`SELECT id, year, month, role, seat, name, gender, client_id FROM signups WHERE id = ${id}`;
    if (!found.length) return fail('That role is already open.', 404);
    const row = found[0];

    const coordinator = isCoordinator(request);
    const clientId = request.headers.get('x-client-id') || '';
    const owner = !!clientId && row.client_id === clientId;
    if (!coordinator) {
      if (!owner) return fail('Only the person who signed up, or the coordinator, can release this role.', 403);
      if (isPast(row.year, row.month)) return fail('This month has passed. Ask the coordinator.', 403);
    }

    await sql`DELETE FROM signups WHERE id = ${id}`;
    await logHistory(sql, {
      action: 'released',
      year: row.year,
      month: row.month,
      role: row.role,
      seat: row.seat,
      name: row.name,
      gender: row.gender,
      byName: coordinator ? 'Coordinator' : row.name,
      byCoordinator: coordinator,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return fail(e.message || 'Could not release.', 500);
  }
}
