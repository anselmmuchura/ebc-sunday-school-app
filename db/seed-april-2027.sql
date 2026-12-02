-- Optional. The two names that were already in the January - June 2027 document.
-- Run this in the Neon SQL editor after the app has loaded once (so the tables exist).
-- Month 3 = April. Seat 1 is the first Assistant.
INSERT INTO signups (year, month, role, seat, name, name_key, gender, client_id) VALUES
  (2027, 3, 'n2',  1, 'Janet Njoroge',  'janet njoroge',  'F', 'imported'),
  (2027, 3, 'c56', 1, 'Gilbert Maneno', 'gilbert maneno', 'M', 'imported')
ON CONFLICT DO NOTHING;
