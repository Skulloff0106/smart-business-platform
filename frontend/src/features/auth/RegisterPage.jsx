import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';

const blank = { name: '', email: '', password: '', confirm: '' };

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setError(null);
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="auth">
      <div className="auth-card">
        <h1>Create an account</h1>
        <p className="muted">Next you will set up your business.</p>
        <form onSubmit={onSubmit} className="stack">
          <label className="field"><span>Full name</span>
            <input required value={form.name} onChange={set('name')} autoComplete="name" /></label>
          <label className="field"><span>Email</span>
            <input type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></label>
          <label className="field"><span>Password</span>
            <input type="password" required minLength={8} value={form.password} onChange={set('password')} autoComplete="new-password" />
            <small className="muted">At least 8 characters.</small></label>
          <label className="field"><span>Confirm password</span>
            <input type="password" required value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></label>
          {error && <div className="alert" role="alert">{error}</div>}
          <button className="btn primary" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        </form>
        <p className="muted">Already have an account? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
