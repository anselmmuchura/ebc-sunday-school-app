# Sunday School Volunteer Schedule

Emmanuel Baptist Church, Children's Ministry. A Next.js app for volunteers to sign up for one role per month, with a separate coordinator view.

| Who | Link | What they can do |
| --- | --- | --- |
| Volunteers | `https://YOUR-APP.vercel.app/volunteers` | See who serves where, sign up for a role, release their own role |
| Coordinator | `https://YOUR-APP.vercel.app/coordinator` | Everything volunteers can do, plus release anyone, add step-in notes, override the rules, and see the History tab |

Share the volunteers link in the WhatsApp group. Keep the coordinator link and passcode to yourselves. (`/` sends people to the volunteers page.)

## Put it online with Vercel (about 10 minutes)

1. **Put the code on GitHub.** Create a new private repository and upload this folder's contents (not `node_modules`).
2. **Import it in Vercel.** On vercel.com choose Add New, then Project, pick the repository and leave the defaults (Framework: Next.js). Click Deploy. The first deploy will load but show an error about the database until step 3.
3. **Add the database.** In the Vercel project open Storage, choose Neon (Postgres) from the Marketplace, create a free database and connect it to the project. Vercel adds `DATABASE_URL` automatically.
4. **Add two settings.** In the project open Settings, then Environment Variables, and add:
   - `COORDINATOR_PASSCODE`: the passcode the coordinator will type at `/coordinator`.
   - `SESSION_SECRET`: any long random text (30 or more characters).
5. **Redeploy.** In Deployments, open the latest one, choose Redeploy. Open `/volunteers` and `/coordinator`.

The tables are created automatically the first time the app runs. To add the two names already in your January to June 2027 document (Janet Njoroge and Gilbert Maneno, April), run `db/seed-april-2027.sql` in the Neon SQL editor.

Optional: in Vercel, Settings, Domains lets you use your own web address, for example `volunteers.yourchurch.org`.

## Run it on your computer

```
npm install
cp .env.example .env.local     # then fill in the three values
npm run dev
```

Open http://localhost:3000/volunteers.

## How it works

- **One role per month.** A volunteer serves every Sunday of the month they pick. The database refuses a second role for the same name in the same month.
- **Two Adult Rule and nursery rule** (`lib/rules.js` and `lib/config.js`). Checked in the browser for friendly messages, and checked again on the server, so they cannot be skipped. Married is treated as sharing a surname. The nursery is women only. Classes with several seats need at least one female and one male.
- **Seats.** `lib/config.js` lists every role and seat. Registration Desk has 1 seat and Hall Monitor has 1. Change `seats` there to add or remove seats, and `YEARS` to add years.
- **Releasing a role.** Volunteers have no accounts. A volunteer can release only a role signed up from the same phone and browser. If someone changes phones, the coordinator releases it for them.
- **Closed months.** Once a month has ended, volunteers can no longer sign up or release. It stays visible as a record. The coordinator can still edit it.
- **History.** Every sign-up and release is recorded with the date, and nothing is deleted. The coordinator sees it on the History tab. Each year is kept; use the Year menu to look back.
- **Step-ins.** Under Note on a filled role, the coordinator picks the Sunday the volunteer is away and who steps in. It appears on that role and in a "Step-ins this month" list that everyone sees.
- **Live updates.** The page refreshes by itself every 15 seconds.

## Changing the coordinator passcode

Change `COORDINATOR_PASSCODE` in Vercel and redeploy. Everyone signed in as coordinator is signed out.

## Later: check-in and check-out

The `signups` table and the shared rules are the base for class lists and child check-in and check-out. A natural next step is adding `children` and `check_ins` tables and a third route, for example `/checkin`, for the registration desk.
