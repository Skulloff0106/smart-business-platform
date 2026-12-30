import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import { useAuth } from '../../auth/AuthContext.jsx';
import { changeMyPassword } from '../../api/services.js';
import { homeFor } from '../../lib/permissions.js';

const blank = { current: '', next: '', confirm: '' };

export default function ChangePasswordPage() {
  const { user, clearMustChangePassword } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const forced = Boolean(user?.mustChangePassword);

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (form.next.length < 8) return setError('The new password must be at least 8 characters.');
    if (form.next !== form.confirm) return setError('The new passwords do not match.');
    if (form.next === form.current) return setError('Choose a password that is different from the current one.');

    setBusy(true);
    try {
      await changeMyPassword(form.current, form.next);
      clearMustChangePassword();
      setForm(blank);
      setSuccess('Password changed. You can now use NEXORA.');
      if (forced) navigate(homeFor(user?.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Could not change the password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Change password"
        description={forced
          ? 'You signed in with a temporary password. Set a new password to continue.'
          : 'Use a password you do not use anywhere else.'}
      />

      <Panel title="New password">
        <form className="stack account-form" onSubmit={onSubmit}>
          <label className="field"><span>Current password</span>
            <input type="password" required autoComplete="current-password" value={form.current} onChange={set('current')} /></label>
          <label className="field"><span>New password</span>
            <input type="password" required minLength={8} autoComplete="new-password" value={form.next} onChange={set('next')} />
            <small className="field-hint">At least 8 characters.</small></label>
          <label className="field"><span>Confirm new password</span>
            <input type="password" required minLength={8} autoComplete="new-password" value={form.confirm} onChange={set('confirm')} /></label>

          {error && <div className="alert" role="alert">{error}</div>}
          {success && <p className="note" role="status">{success}</p>}

          <div className="form-actions">
            <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
          </div>
        </form>
      </Panel>
    </>
  );
}
