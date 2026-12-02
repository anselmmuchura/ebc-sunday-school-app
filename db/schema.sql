-- The app creates these tables by itself the first time it runs.
-- This file is only here for reference, or if you want to create them by hand in the Neon SQL editor.

CREATE TABLE IF NOT EXISTS signups (
  id SERIAL PRIMARY KEY,
  year INT NOT NULL,
  month INT NOT NULL,            -- 0 = January ... 11 = December
  role TEXT NOT NULL,
  seat INT NOT NULL,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  gender CHAR(1) NOT NULL,
  client_id TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (year, month, role, seat),
  UNIQUE (year, month, name_key)
);

CREATE TABLE IF NOT EXISTS notes (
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
);

CREATE TABLE IF NOT EXISTS history (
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
);
