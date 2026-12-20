import { useState } from 'react';
import Shell from './Shell.jsx';
import { api } from '../api.js';

// Step 1: email + password, then app-based MFA
export default function Login({ onDone }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ email: import.meta.env.DEV ? 'staff@clinic.org' : '', password: '', code: '' });
  const [pending, setPending] = useState(null);
  const [demoCode, setDemoCode] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const login = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const { pendingToken } = await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } });
      setPending(pendingToken);
      api('/auth/dev-totp', { auth: pendingToken }).then((d) => setDemoCode(d.code)).catch(() => {});
      setStep(2);
    } catch (x) { setError(x.message); }
    setBusy(false);
  };

  const verify = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const { token } = await api('/auth/mfa', { method: 'POST', auth: pending, body: { code: form.code } });
      onDone(token);
    } catch (x) { setError(x.message); setBusy(false); }
  };

  return (
    <Shell title="Staff sign in" step={1}>
      <div className="card shadow-sm">
        <div className="card-body">
          {step === 1 ? (
            <form onSubmit={login} className="d-grid gap-3">
              <div>
                <label className="form-label fw-semibold">Email</label>
                <input type="email" className="form-control" value={form.email} onChange={set('email')} autoComplete="username" required />
              </div>
              <div>
                <label className="form-label fw-semibold">Password</label>
                <input type="password" className="form-control" value={form.password} onChange={set('password')} autoComplete="current-password" required />
              </div>
              <button className="btn btn-primary btn-lg" disabled={busy}>Continue</button>
            </form>
          ) : (
            <form onSubmit={verify} className="d-grid gap-3">
              <div>
                <label className="form-label fw-semibold">Authenticator code</label>
                <div className="form-text mb-2">Enter the 6-digit code from your authenticator app (no SMS).</div>
                <input className="form-control form-control-lg otp" inputMode="numeric" maxLength={6} pattern="\d{6}" value={form.code} onChange={set('code')} required autoFocus />
              </div>
              {demoCode && <div className="alert alert-info py-2 mb-0 small">Demo mode, current code: <b>{demoCode}</b></div>}
              <button className="btn btn-success btn-lg" disabled={busy}>Verify &amp; open scanner</button>
            </form>
          )}
        </div>
      </div>
      {error && <div className="alert alert-danger py-2 mb-0">{error}</div>}
    </Shell>
  );
}
