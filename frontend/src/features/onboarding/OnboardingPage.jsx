import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext.jsx';
import * as services from '../../api/services.js';

export const BUSINESS_TYPES = [
  { id: 'retail', label: 'Retail store', hint: 'General merchandise and household goods' },
  { id: 'grocery', label: 'Grocery store', hint: 'Staples, dairy and daily essentials' },
  { id: 'restaurant', label: 'Restaurant', hint: 'Dine-in, takeaway and kitchen stock' },
  { id: 'pharmacy', label: 'Pharmacy', hint: 'Medicines with batch and expiry tracking' },
  { id: 'clothing', label: 'Clothing store', hint: 'Sizes, colours and seasonal stock' },
  { id: 'electronics', label: 'Electronics store', hint: 'Serial-tracked goods and warranties' },
];

export default function OnboardingPage() {
  const { setBusiness, user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.businessName ?? '');
  const [type, setType] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setError('Enter a business name.');
    if (!type) return setError('Choose the type that best fits your business.');
    setError(null);
    setBusy(true);
    try {
      const business = await services.createBusiness({ name: name.trim(), type, currency: 'INR' });
      setBusiness(business);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-card wide">
        <h1>Set up your business</h1>
        <p className="muted">This sets up the dashboard, inventory and reports for your business type.</p>
        <form onSubmit={onSubmit} className="stack">
          <label className="field"><span>Business name</span>
            <input required value={name} onChange={(e) => setName(e.target.value)} /></label>

          <fieldset className="field">
            <legend>Business type</legend>
            <div className="options">
              {BUSINESS_TYPES.map((t) => (
                <label key={t.id} className={`option ${type === t.id ? 'selected' : ''}`}>
                  <input type="radio" name="businessType" value={t.id} checked={type === t.id}
                    onChange={() => setType(t.id)} />
                  <span>
                    <strong>{t.label}</strong>
                    <small className="muted">{t.hint}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && <div className="alert" role="alert">{error}</div>}
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Continue to dashboard'}</button>
        </form>
      </div>
    </div>
  );
}
