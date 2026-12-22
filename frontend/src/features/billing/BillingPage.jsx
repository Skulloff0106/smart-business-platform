import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getInvoices, getProducts, createInvoice } from '../../api/services.js';
import { money, shortDate } from '../../lib/format.js';

export default function BillingPage() {
  const state = useAsync(getInvoices);
  const products = useAsync(getProducts);
  const [form, setForm] = useState({ productId: '', quantity: '1', gstRate: '18', gstType: 'INTRA_STATE' });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }));

  async function onCreate(e) {
    e.preventDefault();
    if (!form.productId) return setError('Select a product.');
    if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 1) return setError('Quantity must be a positive whole number.');
    setError(null); setSaving(true);
    try {
      await createInvoice(form);
      setForm((current) => ({ ...current, quantity: '1' }));
      state.reload();
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  }

  const columns = [
    { key: 'number', label: 'Invoice' },
    { key: 'customer', label: 'Customer' },
    { key: 'date', label: 'Date', render: (r) => shortDate(r.date) },
    { key: 'amount', label: 'Subtotal', align: 'right', render: (r) => money(r.amount) },
    { key: 'total', label: 'Total incl. GST', align: 'right', render: (r) => money(r.total) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge tone={r.status === 'paid' ? 'pos' : 'warn'}>{r.status}</StatusBadge> },
  ];

  return (
    <>
      <PageHeader title="Billing" description="Create invoices from your business products. GST is selected per invoice item." />
      <div className="grid-2">
        <Panel title="Invoices" className="span-2">
          <AsyncBoundary status={state.status} error={state.error} onRetry={state.reload}>
            <DataTable columns={columns} rows={state.data ?? []} rowKey="id" />
          </AsyncBoundary>
        </Panel>
        <Panel title="New invoice">
          <form onSubmit={onCreate} className="stack">
            <AsyncBoundary status={products.status} error={products.error} onRetry={products.reload}>
              <label className="field"><span>Product</span>
                <select required value={form.productId} onChange={set('productId')}>
                  <option value="">Select a product</option>
                  {(products.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name} · {money(p.price)}</option>)}
                </select>
              </label>
            </AsyncBoundary>
            <label className="field"><span>Quantity</span><input type="number" min="1" step="1" required value={form.quantity} onChange={set('quantity')} /></label>
            <label className="field"><span>GST rate</span>
              <select value={form.gstRate} onChange={set('gstRate')}>
                {[0, 5, 12, 18, 28].map((rate) => <option key={rate} value={rate}>{rate}%</option>)}
              </select>
            </label>
            <label className="field"><span>GST type</span>
              <select value={form.gstType} onChange={set('gstType')}>
                <option value="INTRA_STATE">Intra-state (CGST + SGST)</option>
                <option value="INTER_STATE">Inter-state (IGST)</option>
              </select>
            </label>
            <p className="muted">This creates a walk-in customer invoice. Customer selection and payment collection can be added in a later iteration.</p>
            {error && <div className="alert" role="alert">{error}</div>}
            <button className="btn primary" disabled={saving || products.status !== 'success' || !(products.data ?? []).length}>{saving ? 'Creating…' : 'Create invoice'}</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
