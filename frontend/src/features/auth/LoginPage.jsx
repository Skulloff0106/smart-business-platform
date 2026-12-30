import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import { config } from '../../config/env.js';
import { homeFor } from '../../lib/permissions.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      // Emails are stored in lowercase, so match that here.
      const u = await login(form.email.trim().toLowerCase(), form.password);
      navigate(
        u.mustChangePassword
          ? '/account/password'
          : u.businessId ? homeFor(u.role) : '/onboarding',
        { replace: true }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <h1>Sign in</h1>
        <p className="muted">Sign in to see your business numbers.</p>
        {config.useMocks && (
          <p className="note">
            Demo mode: any email and password will sign in. Put “manager” or “employee” in the email to try other roles.
          </p>
        )}
        <form onSubmit={onSubmit} className="stack">
          <label className="field">
            <span>Email</span>
            <input type="email" required autoComplete="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" required autoComplete="current-password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
          {error && <div className="alert" role="alert">{error}</div>}
          <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <p className="muted">New to the platform? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}
