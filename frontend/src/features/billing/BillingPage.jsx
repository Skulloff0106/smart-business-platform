import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getInvoices, createInvoice } from '../../api/services.js';
import { money, shortDate, withGst } from '../../lib/format.js';

const STATUS = {
  paid: { tone: 'pos', label: 'Paid' },
  pending: { tone: 'warn', label: 'Pending' },
  overdue: { tone: 'neg', label: 'Overdue' },
};
const METHODS = ['Cash', 'UPI', 'Card', 'Bank transfer'];
const blank = { customer: '', amount: '', method: 'UPI' };

export default function BillingPage() {
  const state = useAsync(getInvoices);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const preview = withGst(Number(form.amount) || 0);

  async function onCreate(e) {
    e.preventDefault();
    if (!form.customer.trim()) return setError('Enter the customer name.');
    if (!(Number(form.amount) > 0)) return setError('Enter an amount greater than zero.');
    setError(null);
    setSaving(true);
    try {
      await createInvoice(form);
      setForm(blank);
      state.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    { key: 'number', label: 'Invoice' },
    { key: 'customer', label: 'Customer' },
    { key: 'date', label: 'Date', render: (r) => shortDate(r.date) },
    { key: 'amount', label: 'Before GST', align: 'right', render: (r) => money(r.amount) },
    { key: 'total', label: 'Total', align: 'right', render: (r) => money(withGst(r.amount).total) },
    { key: 'method', label: 'Method' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge tone={STATUS[r.status]?.tone}>{STATUS[r.status]?.label ?? r.status}</StatusBadge>,
    },
  ];

  return (
    <>
      <PageHeader title="Billing" description="Customer invoices with 18% GST added." />
      <div className="grid-2">
        <Panel title="Invoices" className="span-2">
          <AsyncBoundary status={state.status} error={state.error} onRetry={state.reload}>
            <DataTable columns={columns} rows={state.data ?? []} rowKey="id" />
          </AsyncBoundary>
        </Panel>

        <Panel title="New invoice">
          <form onSubmit={onCreate} className="stack">
            <label className="field"><span>Customer</span>
              <input required value={form.customer} onChange={set('customer')} /></label>
            <label className="field"><span>Amount before GST (₹)</span>
              <input type="number" min="0" step="0.01" required value={form.amount} onChange={set('amount')} /></label>
            <label className="field"><span>Payment method</span>
              <select value={form.method} onChange={set('method')}>
                {METHODS.map((m) => <option key={m}>{m}</option>)}
              </select></label>
            <dl className="summary">
              <div><dt>GST (18%)</dt><dd>{money(preview.tax, 2)}</dd></div>
              <div><dt>Total</dt><dd>{money(preview.total, 2)}</dd></div>
            </dl>
            {error && <div className="alert" role="alert">{error}</div>}
            <button className="btn primary" disabled={saving}>{saving ? 'Creating…' : 'Create invoice'}</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
