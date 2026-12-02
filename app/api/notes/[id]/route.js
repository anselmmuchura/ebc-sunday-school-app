import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { isCoordinator } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function DELETE(request, { params }) {
  try {
    if (!isCoordinator(request)) return NextResponse.json({ error: 'Coordinator sign-in required.' }, { status: 401 });
    const id = Number(params.id);
    if (!Number.isInteger(id)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    const sql = await getDb();
    await sql`DELETE FROM notes WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e.message || 'Could not remove the note.' }, { status: 500 });
  }
}
