'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BAND_ORDER, BANDS, DEFAULT_YEAR, MN, MS, MS3, ROLES, RULE_TEXT, TOTAL, YEARS, roleById } from '@/lib/config';
import { checkSeat, isPast, nkey, pad, sundays, validatePerson } from '@/lib/rules';

const fmtDate = (s) => {
  const p = s.split('-');
  return `Sun ${parseInt(p[2], 10)} ${MS3[parseInt(p[1], 10) - 1]}`;
};
const shortName = (n) => {
  const p = String(n).trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0];
};

export default function Schedule({ coordinator }) {
  const router = useRouter();
  const clientId = useRef('');
  const toastTimer = useRef(null);

  const [mounted, setMounted] = useState(false);
  const [year, setYear] = useState(DEFAULT_YEAR);
  const [month, setMonth] = useState(0);
  const [view, setView] = useState('month');
  const [data, setData] = useState({ signups: [], notes: [] });
  const [history, setHistory] = useState([]);
  const [ready, setReady] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [me, setMe] = useState({ name: '', gender: '' });
  const [modal, setModal] = useState(null); // { month, role, seat }
  const [draft, setDraft] = useState({ name: '', gender: '', override: false });
  const [modalErr, setModalErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [noteFor, setNoteFor] = useState(null); // signup id
  const [note, setNote] = useState({ date: '', cover: '', text: '' });
  const [toast, setToast] = useState('');

  const say = useCallback((t) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3800);
  }, []);

  const api = useCallback(async (path, opts = {}) => {
    const res = await fetch(path, {
      ...opts,
      cache: 'no-store',
      headers: { 'content-type': 'application/json', 'x-client-id': clientId.current, ...(opts.headers || {}) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'Something went wrong. Try again.');
    return body;
  }, []);

  /* ---- start: device id, saved name, which month to show ---- */
  useEffect(() => {
    try {
      let id = localStorage.getItem('ssv-client');
      if (!id) {
        id = (crypto.randomUUID && crypto.randomUUID()) || 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem('ssv-client', id);
      }
      clientId.current = id;
      const saved = JSON.parse(localStorage.getItem('ssv-me') || 'null');
      if (saved && saved.name && saved.gender) setMe(saved);
    } catch (e) {
      clientId.current = clientId.current || 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    if (!applyHash()) {
      const now = new Date();
      const idx = now.getFullYear() * 12 + now.getMonth() + 1; // the next month is the one being filled
      const y = Math.floor(idx / 12);
      if (YEARS.includes(y)) {
        setYear(y);
        setMonth(idx % 12);
      } else {
        setYear(DEFAULT_YEAR);
        setMonth(0);
      }
    }
    setMounted(true);
    const onHash = () => applyHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyHash() {
    const h = (window.location.hash || '').replace('#', '').toLowerCase();
    const x = /^(\d{4})-([a-z]{3})$/.exec(h);
    if (x && YEARS.includes(+x[1]) && MS.includes(x[2])) {
      setYear(+x[1]);
      setMonth(MS.indexOf(x[2]));
      setView('month');
      return true;
    }
    if (/^\d{4}$/.test(h) && YEARS.includes(+h)) {
      setYear(+h);
      setView('year');
      return true;
    }
    if (h === 'history' && coordinator) {
      setView('history');
      return true;
    }
    return false;
  }
  const setHash = (h) => {
    try {
      window.history.replaceState(null, '', '#' + h);
    } catch (e) {}
  };

  /* ---- live data: load now, then every 15 seconds while the page is visible ---- */
  const load = useCallback(async () => {
    try {
      const d = await api('/api/schedule?year=' + year);
      setData(d);
      setReady(true);
      setLoadErr('');
    } catch (e) {
      setLoadErr(e.message);
    }
  }, [api, year]);

  useEffect(() => {
    if (!mounted) return undefined;
    load();
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 15000);
    return () => clearInterval(t);
  }, [mounted, load]);

  const loadHistory = useCallback(async () => {
    if (!coordinator) return;
    try {
      const d = await api('/api/history');
      setHistory(d.history || []);
    } catch (e) {
      say(e.message);
    }
  }, [api, coordinator, say]);

  useEffect(() => {
    if (mounted && view === 'history') loadHistory();
  }, [mounted, view, loadHistory]);

  useEffect(() => {
    if (!modal) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modal]);

  /* ---- derived ---- */
  const seatMap = useMemo(() => {
    const m = new Map();
    data.signups.forEach((s) => m.set(`${s.month}|${s.role}|${s.seat}`, s));
    return m;
  }, [data.signups]);
  const occ = (m, r, i) => seatMap.get(`${m}|${r.id}|${i}`) || null;
  const monthFilled = (m) => data.signups.filter((s) => s.month === m).length;
  const notesFor = (m, r, i, s) => data.notes.filter((n) => n.month === m && n.role === r.id && n.seat === i && s && nkey(n.for_name) === nkey(s.name));

  /* ---- actions ---- */
  function openModal(m, r, i) {
    setDraft({ name: me.name, gender: me.gender, override: false });
    setModalErr('');
    setModal({ month: m, role: r, seat: i });
  }
  function closeModal() {
    setModal(null);
    setModalErr('');
  }

  async function submitModal(e) {
    e.preventDefault();
    const person = validatePerson(draft.name, draft.gender);
    if (person.error) {
      setModalErr(person.error);
      return;
    }
    const { month: m, role, seat } = modal;
    if (!(coordinator && draft.override)) {
      const why = checkSeat({ role, seat, person, monthSignups: data.signups.filter((s) => s.month === m), month: m });
      if (why) {
        setModalErr(why.text);
        return;
      }
    }
    setSaving(true);
    try {
      await api('/api/signup', {
        method: 'POST',
        body: JSON.stringify({ year, month: m, role: role.id, seat, name: person.name, gender: person.gender, override: coordinator && draft.override }),
      });
      if (!(coordinator && draft.override) || !me.name) {
        const mine = { name: person.name, gender: person.gender };
        setMe(mine);
        try {
          localStorage.setItem('ssv-me', JSON.stringify(mine));
        } catch (err) {}
      }
      setModal(null);
      say(`${person.name} is down for ${role.name} (${role.seats[seat]}) in ${MN[m]} ${year}.`);
      load();
    } catch (err) {
      setModalErr(err.message);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function release(s) {
    const key = 'rel:' + s.id;
    if (confirm !== key) {
      setConfirm(key);
      return;
    }
    setConfirm('');
    try {
      await api('/api/signup/' + s.id, { method: 'DELETE' });
      say('Role released.');
    } catch (err) {
      say(err.message);
    }
    load();
  }

  async function saveNote(s, m, r, i) {
    try {
      await api('/api/notes', { method: 'POST', body: JSON.stringify({ year, month: m, role: r.id, seat: i, date: note.date, cover: note.cover, text: note.text }) });
      setNoteFor(null);
      setNote({ date: '', cover: '', text: '' });
      say('Note saved.');
    } catch (err) {
      say(err.message);
    }
    load();
  }

  async function delNote(n) {
    const key = 'nd:' + n.id;
    if (confirm !== key) {
      setConfirm(key);
      return;
    }
    setConfirm('');
    try {
      await api('/api/notes/' + n.id, { method: 'DELETE' });
    } catch (err) {
      say(err.message);
    }
    load();
  }

  async function signOut() {
    await fetch('/api/coordinator/logout', { method: 'POST' });
    router.refresh();
  }

  const go = (m) => {
    setView('month');
    setMonth(m);
    setConfirm('');
    setNoteFor(null);
    setHash(`${year}-${MS[m]}`);
    window.scrollTo(0, 0);
  };
  const changeView = (v) => {
    setView(v);
    setConfirm('');
    setHash(v === 'year' ? String(year) : v === 'history' ? 'history' : `${year}-${MS[month]}`);
  };

  /* ---- pieces ---- */
  function seatRow(m, r, i) {
    const s = occ(m, r, i);
    const past = isPast(year, m);
    const mine = s && s.mine;
    let right = null;
    let extra = null;
    if (s) {
      const canRelease = coordinator || (mine && !past);
      const notes = notesFor(m, r, i, s);
      right = (
        <div className="acts">
          {coordinator && (
            <button className="btn ghost sm" onClick={() => {
              const first = sundays(year, m)[0];
              setNoteFor(s.id);
              setNote({ date: `${year}-${pad(m + 1)}-${pad(first)}`, cover: '', text: '' });
            }}>Note</button>
          )}
          {canRelease && (
            <button className={'btn sm ' + (confirm === 'rel:' + s.id ? 'danger' : 'ghost')} onClick={() => release(s)}>
              {confirm === 'rel:' + s.id ? 'Confirm' : 'Release'}
            </button>
          )}
        </div>
      );
      extra = (
        <>
          {notes.map((n) => (
            <div className="note" key={n.id}>
              <span>
                <b>{fmtDate(n.date)}</b> · {n.cover ? `${n.cover} steps in` : 'away, cover needed'}
                {n.body ? ` · ${n.body}` : ''}
              </span>
              {coordinator && (
                <button className="btn ghost sm" onClick={() => delNote(n)}>{confirm === 'nd:' + n.id ? 'Confirm' : 'Remove'}</button>
              )}
            </div>
          ))}
          {coordinator && noteFor === s.id && (
            <div className="nform">
              <label>Sunday away
                <select id="nf-date" value={note.date} onChange={(e) => setNote({ ...note, date: e.target.value })}>
                  {sundays(year, m).map((d) => {
                    const v = `${year}-${pad(m + 1)}-${pad(d)}`;
                    return <option key={v} value={v}>{fmtDate(v)}</option>;
                  })}
                </select>
              </label>
              <label>Stepping in
                <input id="nf-cover" value={note.cover} placeholder="Name" onChange={(e) => setNote({ ...note, cover: e.target.value })} />
              </label>
              <label>Note
                <input id="nf-text" value={note.text} placeholder="Optional" onChange={(e) => setNote({ ...note, text: e.target.value })} />
              </label>
              <button className="btn sm" onClick={() => saveNote(s, m, r, i)}>Save note</button>
              <button className="btn ghost sm" onClick={() => setNoteFor(null)}>Cancel</button>
            </div>
          )}
        </>
      );
    } else if (ready) {
      right = past && !coordinator ? <span className="why">Closed</span> : <button className="btn sm" onClick={() => openModal(m, r, i)}>Sign up</button>;
    }
    const hasExtra = s && (notesFor(m, r, i, s).length > 0 || (coordinator && noteFor === s.id));
    return (
      <div className={'seat' + (mine ? ' me-seat' : '')} key={i}>
        <span className="lbl">{r.seats[i]}</span>
        <div>
          {s ? (
            <>
              <span className="who">{s.name}</span>
              <span className="g" title={s.gender === 'F' ? 'Female' : 'Male'}>{s.gender}</span>
              {mine && <span className="muted"> (you)</span>}
            </>
          ) : (
            <span className="open">{ready ? 'Open' : '…'}</span>
          )}
        </div>
        {right}
        {hasExtra && <div className="extra">{extra}</div>}
      </div>
    );
  }

  function roleCard(m, r) {
    const n = r.seats.filter((_, i) => occ(m, r, i)).length;
    const full = n === r.seats.length;
    return (
      <section className="card" key={r.id}>
        <div className="card-h">
          <div>
            <h3>{r.name}</h3>
            {r.when && <div className="when">{r.when}</div>}
          </div>
          <span className={'count' + (full ? ' full' : '')}>{full ? 'Full' : `${n} of ${r.seats.length}`}</span>
        </div>
        {RULE_TEXT[r.rule] && <span className="pill">{RULE_TEXT[r.rule]}</span>}
        {r.seats.map((_, i) => seatRow(m, r, i))}
      </section>
    );
  }

  function monthView() {
    const f = monthFilled(month);
    const stepins = data.notes
      .filter((n) => {
        if (n.month !== month) return false;
        const r = roleById(n.role);
        const s = r && occ(month, r, n.seat);
        return s && nkey(s.name) === nkey(n.for_name);
      })
      .sort((a, b) => (a.date < b.date ? -1 : 1));
    return (
      <>
        <div className="mhead">
          <div>
            <div className="eyebrow">Sundays: {sundays(year, month).join(' · ')}</div>
            <h2>{MN[month]} {year}</h2>
          </div>
          <div className="prog">
            {f} of {TOTAL} roles filled
            <div className="bar"><i style={{ width: `${Math.round((f / TOTAL) * 100)}%` }} /></div>
          </div>
        </div>
        {isPast(year, month) && (
          <div className="banner">This month has passed. The record is kept here for reference{coordinator ? '. As coordinator you can still edit it.' : '.'}</div>
        )}
        {stepins.length > 0 && (
          <div className="stepins">
            <h3>Step-ins this month</h3>
            <ul>
              {stepins.map((n) => {
                const r = roleById(n.role);
                return (
                  <li key={n.id}>
                    <span className="d">{fmtDate(n.date)}</span>
                    <span>
                      {n.for_name} is away from {r.name} ({r.seats[n.seat]}). {n.cover ? <b>{n.cover} steps in.</b> : 'Cover needed.'}
                      {n.body ? ` ${n.body}` : ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {BAND_ORDER.map((b) => (
          <div className="band" key={b}>
            {BANDS[b] && <div className="eyebrow">{BANDS[b]}</div>}
            <div className="grid">{ROLES.filter((r) => r.band === b).map((r) => roleCard(month, r))}</div>
          </div>
        ))}
      </>
    );
  }

  function yearView() {
    return (
      <>
        <div className="mhead">
          <h2>{year} at a glance</h2>
          <span className="muted">Tap a month to see details.</span>
        </div>
        <div className="tablewrap">
          <table className="year">
            <thead>
              <tr>
                <th className="first">Role</th>
                {MS3.map((m, i) => <th key={m}><button onClick={() => go(i)}>{m}</button></th>)}
              </tr>
            </thead>
            <tbody>
              {ROLES.flatMap((r) =>
                r.seats.map((label, i) => (
                  <tr key={`${r.id}-${i}`} className={i === 0 ? 'rolestart' : ''}>
                    <th className="first">
                      {i === 0 && (<><b>{r.name}</b>{r.when && r.id !== 'hall' && r.id !== 'reg' ? <> <span className="muted">{r.when}</span></> : null}<br /></>)}
                      <span className="muted">{label}</span>
                    </th>
                    {MN.map((_, m) => {
                      const s = occ(m, r, i);
                      return <td key={m} className={s ? '' : 'openc'}>{s ? shortName(s.name) : ready ? 'Open' : '…'}</td>;
                    })}
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  function historyView() {
    return (
      <>
        <div className="mhead">
          <h2>History</h2>
          <span className="muted">Every sign-up and release, newest first.</span>
        </div>
        {history.length === 0 ? (
          <div className="banner">No history yet. Sign-ups and releases from now on are recorded here.</div>
        ) : (
          <div className="tablewrap">
            <table className="hist">
              <thead><tr><th>When</th><th>Volunteer</th><th>Action</th><th>Role</th><th>Month</th><th>Done by</th></tr></thead>
              <tbody>
                {history.map((x) => {
                  const r = roleById(x.role);
                  return (
                    <tr key={x.id}>
                      <td>{new Date(x.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                      <td>{x.name} <span className="g">{x.gender}</span></td>
                      <td>{x.action === 'signed-up' ? 'Signed up' : 'Released'}</td>
                      <td>{r ? `${r.name} (${r.seats[x.seat]})` : x.role}</td>
                      <td>{MS3[x.month]} {x.year}</td>
                      <td>{x.by_name}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  }

  if (!mounted) {
    return <div className="wrap"><p className="muted">Loading the schedule…</p></div>;
  }

  return (
    <div className="wrap">
      <header className="hero">
        <div>
          <div className="eyebrow">Emmanuel Baptist Church · Children’s Ministry</div>
          <h1>Sunday School Volunteer Schedule</h1>
          <p>Pick one role for a month. You serve every Sunday in that month.</p>
        </div>
        <div className="hero-r">
          {coordinator && <span className="badge">Coordinator view</span>}
          <label className="eyebrow" htmlFor="yr">Year</label>
          <select id="yr" value={year} onChange={(e) => {
            const y = +e.target.value;
            setYear(y);
            setReady(false);
            setNoteFor(null);
            setConfirm('');
            if (view !== 'history') setHash(view === 'year' ? String(y) : `${y}-${MS[month]}`);
          }}>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          {coordinator && <button className="btn ghost sm" onClick={signOut}>Sign out</button>}
        </div>
      </header>

      {loadErr && <div className="banner">{loadErr}{ready ? ' The page will keep trying.' : ''}</div>}

      <section className="points">
        <h2>POINTS TO NOTE:</h2>
        <ol>
          <li><b>Two Adult Rule</b>: At least two approved Volunteers and/or Employees will be present at activities involving children. Two adults who are married to each other do not satisfy the Two Adult Rule. For activities involving children of mixed gender, there should be at least one female and one male volunteer to satisfy the two-adult rule. For activities involving girls-only children, at least one volunteer should be female to satisfy the two-adult rule.</li>
          <li>
            <b>Nursery Area</b>: Neither young (16-18 years) nor adult, male person is ordinarily allowed to be involved in activities in the nursery area (0-6 months’ children).<br />
            Exceptions include;
            <ul>
              <li>when the presence is required for purposes of sign-in or sign-off for the child to the adult responsible for the nursery care.</li>
              <li>when the presence is required for purposes of attending to the child at the request of the adult responsible for the nursery care.</li>
              <li>a bonafide emergency</li>
            </ul>
          </li>
        </ol>
      </section>

      <details className="how">
        <summary>How sign-up works</summary>
        <ul>
          <li>Tap Sign up on an open role and enter your name and gender. Choose one role per month.</li>
          <li>Cannot make a Sunday? Ask in the WhatsApp group for someone to step in, then tell the coordinator. The coordinator adds a note here with who is covering.</li>
          <li>You can release your own role from the phone you signed up on. For any other change, ask the coordinator.</li>
          <li>Past months stay on the page as a record.</li>
        </ul>
      </details>

      <div className="views">
        <button className="tab" aria-pressed={view === 'month'} onClick={() => changeView('month')}>Month</button>
        <button className="tab" aria-pressed={view === 'year'} onClick={() => changeView('year')}>Whole year</button>
        {coordinator && <button className="tab" aria-pressed={view === 'history'} onClick={() => changeView('history')}>History</button>}
      </div>

      {view !== 'history' && (
        <div className="rail">
          <div className="rail-in">
            {MS3.map((m, i) => (
              <button key={m} className="chip" aria-current={view === 'month' && month === i ? 'true' : undefined} onClick={() => go(i)}>
                <b>{m}</b>
                <small>{ready ? `${monthFilled(i)}/${TOTAL}` : '–'}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {view === 'year' ? yearView() : view === 'history' ? historyView() : monthView()}

      {modal && (
        <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
          <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t" onSubmit={submitModal}>
            <div>
              <h2 id="dlg-t">Sign up: {modal.role.name}</h2>
              <p className="muted">
                {modal.role.seats[modal.seat]}{modal.role.when ? ` · ${modal.role.when}` : ''}<br />
                {MN[modal.month]} {year}, every Sunday ({sundays(year, modal.month).join(', ')})
              </p>
            </div>
            <label className="f" htmlFor="me-name">Your first and last name
              <input id="me-name" autoFocus autoComplete="name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </label>
            <fieldset>
              <legend>Gender</legend>
              <label className="radio"><input type="radio" name="g" value="F" checked={draft.gender === 'F'} onChange={() => setDraft({ ...draft, gender: 'F' })} />Female</label>
              <label className="radio"><input type="radio" name="g" value="M" checked={draft.gender === 'M'} onChange={() => setDraft({ ...draft, gender: 'M' })} />Male</label>
            </fieldset>
            <div className="hint">Your surname and gender are used to check the Two Adult Rule. They are saved on this device so you only type them once.</div>
            {coordinator && (
              <label className="radio">
                <input type="checkbox" checked={draft.override} onChange={(e) => setDraft({ ...draft, override: e.target.checked })} />
                Coordinator: override the Two Adult Rule and one-role-per-month checks
              </label>
            )}
            {modalErr && <div className="dlg-err" role="alert">{modalErr}</div>}
            <div className="dlg-btns">
              <button type="button" className="btn ghost" onClick={closeModal}>Cancel</button>
              <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving…' : 'Sign up'}</button>
            </div>
          </form>
        </div>
      )}

      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </div>
  );
}
