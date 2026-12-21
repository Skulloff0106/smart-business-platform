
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

  async function onSubmit(event) {
    event.preventDefault();

    if (busy) return;

    if (!name.trim()) {
      setError('Enter a business name.');
      return;
    }

    if (!type) {
      setError('Choose the type that best fits your business.');
      return;
    }

    setError(null);
    setBusy(true);

    try {
      // Creates the business and retrieves its confirmed membership.
      const business = await services.createBusiness({
        name: name.trim(),
        type,
        currency: 'INR',
      });

      if (!business?.id || business.role !== 'owner') {
        throw new Error(
          'Business was created, but owner membership could not be confirmed. Please sign in again.'
        );
      }

      // Save owner role and business details before redirecting.
      setBusiness(business);

      // Verify the session was saved.
      const savedUser = JSON.parse(
        localStorage.getItem('sbp_user') || 'null'
      );

      if (
        !savedUser ||
        String(savedUser.businessId) !== String(business.id) ||
        String(savedUser.role).toLowerCase() !== 'owner'
      ) {
        throw new Error('Could not save your owner session. Please sign in again.');
      }

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Business setup failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-card wide">
        <h1>Set up your business</h1>
        <p className="muted">
          This sets up the dashboard, inventory and reports for your business type.
        </p>

        <form onSubmit={onSubmit} className="stack">
          <label className="field">
            <span>Business name</span>
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>

          <fieldset className="field">
            <legend>Business type</legend>

            <div className="options">
              {BUSINESS_TYPES.map((businessType) => (
                <label
                  key={businessType.id}
                  className={`option ${type === businessType.id ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="businessType"
                    value={businessType.id}
                    checked={type === businessType.id}
                    onChange={() => setType(businessType.id)}
                  />

                  <span>
                    <strong>{businessType.label}</strong>
                    <small className="muted">{businessType.hint}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <div className="alert" role="alert">
              {error}
            </div>
          )}

          <button className="btn primary" disabled={busy}>
            {busy ? 'Creating your business...' : 'Continue to dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
