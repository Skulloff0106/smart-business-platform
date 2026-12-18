import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getInvoices, createInvoice, getProducts } from '../../api/services.js';
import { money, shortDate, withGst } from '../../lib/format.js';

const STATUS = {
  paid: { tone: 'pos', label: 'Paid' },
  pending: { tone: 'warn', label: 'Pending' },
  overdue: { tone: 'neg', label: 'Overdue' },
};
const METHODS = ['Cash', 'UPI', 'Card', 'Bank transfer'];
const blank = { customer: '', productId: '', quantity: '1', method: 'UPI' };

export default function BillingPage() {
  const state = useAsync(getInvoices);
  const productsState = useAsync(getProducts);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const selectedProduct = (productsState.data ?? []).find(
    p => String(p.id) === String(form.productId)
  );
  const subtotal = (Number(selectedProduct?.price) || 0) * Number(form.quantity || 0);
  const preview = withGst(subtotal);

  async function onCreate(e) {
    e.preventDefault();
    if (!form.customer.trim()) return setError('Enter the customer name.');
    if (!form.productId) return setError('Select a product.');
    if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) <= 0) {
      return setError('Enter a valid quantity greater than zero.');
    }
    if (Number(form.quantity) > Number(selectedProduct?.stock ?? 0)) {
      return setError(`Only ${selectedProduct?.stock ?? 0} units are available.`);
    }

    setError(null);
    setSaving(true);
    try {
      await createInvoice({
        ...form,
        gstType: 'INTRA_STATE',
        gstRate: 18,
      });
      setForm(blank);
      state.reload();
      productsState.reload();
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
    { key: 'total', label: 'Total', align: 'right', render: (r) => money(r.total) },
    { key: 'method', label: 'Method' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge tone={STATUS[r.status]?.tone}>{STATUS[r.status]?.label ?? r.status}</StatusBadge>,
    },
  ];

  return (
    <>
      <PageHeader title="Billing" description="Create customer invoices with GST and automatic stock deduction." />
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

            <label className="field"><span>Product</span>
              <select required value={form.productId} onChange={set('productId')}>
                <option value="">Select a product</option>
                {(productsState.data ?? []).map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.stock} available
                  </option>
                ))}
              </select>
            </label>
            {productsState.error && <p className="muted">{productsState.error.message}</p>}

            <label className="field"><span>Quantity</span>
              <input type="number" min="1" step="1" required value={form.quantity} onChange={set('quantity')} /></label>

            {selectedProduct && (
              <p className="muted">Unit price: {money(selectedProduct.price)} · Available stock: {selectedProduct.stock}</p>
            )}

            <label className="field"><span>Payment method</span>
              <select value={form.method} onChange={set('method')}>
                {METHODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>

            <dl className="summary">
              <div><dt>Subtotal before GST</dt><dd>{money(subtotal, 2)}</dd></div>
              <div><dt>GST (18%)</dt><dd>{money(preview.tax, 2)}</dd></div>
              <div><dt>Total</dt><dd>{money(preview.total, 2)}</dd></div>
            </dl>

            {error && <div className="alert" role="alert">{error}</div>}
            <button className="btn primary" disabled={saving || !selectedProduct}>
              {saving ? 'Creating…' : 'Create and record payment'}
            </button>
          </form>
        </Panel>
      </div>
    </>
  );
}
