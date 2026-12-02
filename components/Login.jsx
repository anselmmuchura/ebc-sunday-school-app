'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login({ configured }) {
  const router = useRouter();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/coordinator/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not sign in.');
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="wrap">
      <header className="hero">
        <div>
          <div className="eyebrow">Emmanuel Baptist Church · Children’s Ministry</div>
          <h1>Coordinator sign-in</h1>
          <p>Enter the coordinator passcode to manage the Sunday School volunteer schedule.</p>
        </div>
      </header>
      {!configured && (
        <div className="banner">
          The server has no passcode yet. Add COORDINATOR_PASSCODE and SESSION_SECRET in Vercel (Settings, Environment Variables), then redeploy.
        </div>
      )}
      <form className="login card" onSubmit={submit}>
        <label className="f" htmlFor="passcode">
          Passcode
          <input id="passcode" type="password" autoComplete="current-password" value={passcode} onChange={(e) => setPasscode(e.target.value)} autoFocus />
        </label>
        {error && <div className="dlg-err" role="alert">{error}</div>}
        <button className="btn" type="submit" disabled={busy || !passcode}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
