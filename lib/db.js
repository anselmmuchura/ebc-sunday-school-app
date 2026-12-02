import { neon } from '@neondatabase/serverless';

let ready = null;

async function init(sql) {
  await sql`CREATE TABLE IF NOT EXISTS signups (
    id SERIAL PRIMARY KEY,
    year INT NOT NULL,
    month INT NOT NULL,
    role TEXT NOT NULL,
    seat INT NOT NULL,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL,
    gender CHAR(1) NOT NULL,
    client_id TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (year, month, role, seat),
    UNIQUE (year, month, name_key)
  )`;
  await sql`CREATE TABLE IF NOT EXISTS notes (
    id SERIAL PRIMARY KEY,
    year INT NOT NULL,
    month INT NOT NULL,
    role TEXT NOT NULL,
    seat INT NOT NULL,
    for_name TEXT NOT NULL,
    date TEXT NOT NULL,
    cover TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS history (
    id SERIAL PRIMARY KEY,
    action TEXT NOT NULL,
    year INT NOT NULL,
    month INT NOT NULL,
    role TEXT NOT NULL,
    seat INT NOT NULL,
    name TEXT NOT NULL,
    gender CHAR(1) NOT NULL,
    by_name TEXT NOT NULL DEFAULT '',
    by_coordinator BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
}

// Returns the Neon SQL tag, creating the tables on first use.
export async function getDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Connect a Neon database in Vercel (see README).');
  }
  const sql = neon(process.env.DATABASE_URL);
  if (!ready) {
    ready = init(sql).catch((e) => {
      ready = null;
      throw e;
    });
  }
  await ready;
  return sql;
}

export async function logHistory(sql, { action, year, month, role, seat, name, gender, byName, byCoordinator }) {
  try {
    await sql`INSERT INTO history (action, year, month, role, seat, name, gender, by_name, by_coordinator)
      VALUES (${action}, ${year}, ${month}, ${role}, ${seat}, ${name}, ${gender}, ${byName || ''}, ${!!byCoordinator})`;
  } catch (e) {
    console.error('history write failed', e);
  }
}
