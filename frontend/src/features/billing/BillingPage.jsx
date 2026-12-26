import { useMemo, useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import {
  getInvoices,
  getProducts,
  createInvoice,
  getInvoicePayments,
  recordInvoicePayment,
} from '../../api/services.js';
import { money, shortDate } from '../../lib/format.js';

const localDateIso = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const defaultDueDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  return localDateIso(date);
};

const statusLabel = (status) => ({
  paid: 'Paid',
  partially_paid: 'Partially paid',
  overdue: 'Overdue',
  unpaid: 'Pending',
  void: 'Cancelled',
}[status] || status);

const statusTone = (status) => ({
  paid: 'pos',
  partially_paid: 'warn',
  overdue: 'neg',
  unpaid: 'neutral',
  void: 'neutral',
}[status] || 'neutral');

export default function BillingPage() {
  const state = useAsync(getInvoices);
  const products = useAsync(getProducts);
  const [form, setForm] = useState({
    productId: '', quantity: '1', gstRate: '18', gstType: 'INTRA_STATE', dueDate: defaultDueDate(),
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [payment, setPayment] = useState({ method: 'CASH', amount: '', reference: '' });
  const [paymentError, setPaymentError] = useState(null);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  const set = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }));
  const invoices = state.data ?? [];
  const summary = useMemo(() => invoices.reduce((acc, invoice) => {
    acc.total += invoice.total;
    acc.paid += invoice.paid;
    acc.outstanding += invoice.balance;
    if (invoice.status === 'overdue') acc.overdue += 1;
    return acc;
  }, { total: 0, paid: 0, outstanding: 0, overdue: 0 }), [invoices]);

  async function onCreate(e) {
    e.preventDefault();
    if (!form.productId) return setError('Select a product.');
    if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 1) return setError('Quantity must be a positive whole number.');
    if (!form.dueDate) return setError('Select an invoice due date.');
    setError(null); setSaving(true);
    try {
      await createInvoice(form);
      setForm((current) => ({ ...current, quantity: '1', dueDate: defaultDueDate() }));
      state.reload();
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  }

  async function openPayment(invoice) {
    setActiveInvoice(invoice);
    setPayment({ method: 'CASH', amount: invoice.balance.toFixed(2), reference: '' });
    setPaymentError(null);
    setHistory(null);
    setHistoryError(null);
    setHistoryLoading(true);
    try {
      const result = await getInvoicePayments(invoice.id);
      setHistory(result);
    } catch (err) {
      setHistoryError(err.message || 'Unable to load payment history.');
    } finally { setHistoryLoading(false); }
  }

  async function onRecordPayment(e) {
    e.preventDefault();
    if (!activeInvoice) return;
    const amount = Number(payment.amount);
    if (!Number.isFinite(amount) || amount <= 0) return setPaymentError('Enter a payment amount greater than zero.');
    if (amount > activeInvoice.balance + 0.001) return setPaymentError(`Payment cannot exceed the outstanding balance of ${money(activeInvoice.balance)}.`);
    setPaymentError(null); setPaymentSaving(true);
    try {
      await recordInvoicePayment(activeInvoice.id, payment);
      await state.reload();
      const freshInvoices = await getInvoices();
      const freshInvoice = freshInvoices.find((row) => String(row.id) === String(activeInvoice.id));
      if (freshInvoice) setActiveInvoice(freshInvoice);
      const result = await getInvoicePayments(activeInvoice.id);
      setHistory(result);
      setPayment({ method: payment.method, amount: freshInvoice ? freshInvoice.balance.toFixed(2) : '', reference: '' });
    } catch (err) { setPaymentError(err.message || 'Unable to record payment.'); }
    finally { setPaymentSaving(false); }
  }

  const columns = [
    { key: 'number', label: 'Invoice' },
    { key: 'customer', label: 'Customer' },
    { key: 'date', label: 'Date', render: (r) => shortDate(r.date) },
    { key: 'dueDate', label: 'Due date', render: (r) => shortDate(r.dueDate) || '—' },
    { key: 'total', label: 'Total', align: 'right', render: (r) => money(r.total) },
    { key: 'paid', label: 'Paid', align: 'right', render: (r) => money(r.paid) },
    { key: 'balance', label: 'Balance', align: 'right', render: (r) => money(r.balance) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge tone={statusTone(r.status)}>{statusLabel(r.status)}</StatusBadge> },
    { key: 'action', label: 'Payments', render: (r) => r.status === 'void' ? '—' : <button type="button" className="btn small" onClick={() => openPayment(r)}>{r.paid > 0 ? 'View / Add' : 'Record payment'}</button> },
  ];

  return (
    <>
      <PageHeader title="Billing" description="Create invoices, record customer payments and track outstanding balances." />
      <div className="kpis" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="kpi"><span className="kpi-label">Invoice value</span><strong className="kpi-value">{money(summary.total)}</strong></div>
        <div className="kpi"><span className="kpi-label">Payments received</span><strong className="kpi-value">{money(summary.paid)}</strong></div>
        <div className="kpi"><span className="kpi-label">Outstanding</span><strong className="kpi-value">{money(summary.outstanding)}</strong></div>
        <div className="kpi"><span className="kpi-label">Overdue invoices</span><strong className="kpi-value">{summary.overdue}</strong></div>
      </div>
      <div className="grid-2">
        <Panel title="Invoices" className="span-2">
          <AsyncBoundary status={state.status} error={state.error} onRetry={state.reload}>
            <DataTable columns={columns} rows={invoices} rowKey="id" />
          </AsyncBoundary>
        </Panel>

        {activeInvoice && (
          <Panel title={`Payments · ${activeInvoice.number}`} className="span-2">
            <div className="summary" style={{ marginBottom: 'var(--space-4)' }}>
              <div><span className="muted">Invoice total</span><strong>{money(activeInvoice.total)}</strong></div>
              <div><span className="muted">Received</span><strong>{money(activeInvoice.paid)}</strong></div>
              <div><span className="muted">Remaining balance</span><strong>{money(activeInvoice.balance)}</strong></div>
              <div><span className="muted">Due date</span><strong>{shortDate(activeInvoice.dueDate) || '—'}</strong></div>
            </div>
            {activeInvoice.balance > 0.009 && (
              <form className="stack" onSubmit={onRecordPayment} style={{ maxWidth: 560, marginBottom: 'var(--space-5)' }}>
                <div className="row">
                  <label className="field"><span>Payment method</span>
                    <select value={payment.method} onChange={(e) => setPayment((v) => ({ ...v, method: e.target.value }))}>
                      <option value="CASH">Cash</option><option value="UPI">UPI</option><option value="CARD">Card</option>
                    </select>
                  </label>
                  <label className="field"><span>Amount (₹)</span>
                    <input type="number" min="0.01" max={activeInvoice.balance} step="0.01" required value={payment.amount} onChange={(e) => setPayment((v) => ({ ...v, amount: e.target.value }))} />
                  </label>
                </div>
                <label className="field"><span>Reference / transaction ID (optional)</span>
                  <input maxLength="255" value={payment.reference} onChange={(e) => setPayment((v) => ({ ...v, reference: e.target.value }))} placeholder="UPI transaction ID, card slip number, etc." />
                </label>
                {paymentError && <div className="alert" role="alert">{paymentError}</div>}
                <div className="row" style={{ gridTemplateColumns: 'auto auto', justifyContent: 'start' }}>
                  <button className="btn primary" disabled={paymentSaving}>{paymentSaving ? 'Recording…' : 'Record payment'}</button>
                  <button type="button" className="btn" onClick={() => setActiveInvoice(null)}>Close</button>
                </div>
              </form>
            )}
            {activeInvoice.balance <= 0.009 && <p className="note">This invoice is fully paid. Payment history is shown below.</p>}
            <h3 style={{ marginBottom: 'var(--space-2)' }}>Payment history</h3>
            {historyLoading && <p className="muted">Loading payment history…</p>}
            {historyError && <div className="alert" role="alert">{historyError}</div>}
            {!historyLoading && !historyError && (history?.payments?.length ? (
              <DataTable columns={[
                { key: 'payment_date', label: 'Date', render: (r) => shortDate(r.payment_date) },
                { key: 'payment_method', label: 'Method', render: (r) => ({ CASH: 'Cash', UPI: 'UPI', CARD: 'Card' }[r.payment_method] || r.payment_method) },
                { key: 'amount', label: 'Amount', align: 'right', render: (r) => money(Number(r.amount)) },
                { key: 'reference', label: 'Reference', render: (r) => r.reference || '—' },
              ]} rows={history.payments} rowKey="id" />
            ) : <p className="muted">No payments recorded for this invoice yet.</p>)}
            <div style={{ marginTop: 'var(--space-3)' }}><button type="button" className="btn" onClick={() => setActiveInvoice(null)}>Close payment panel</button></div>
          </Panel>
        )}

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
            <label className="field"><span>Payment due date</span><input type="date" min={localDateIso(new Date())} required value={form.dueDate} onChange={set('dueDate')} /></label>
            <p className="muted">Invoices default to a 30-day payment window. Record Cash, UPI or Card payments now or later.</p>
            {error && <div className="alert" role="alert">{error}</div>}
            <button className="btn primary" disabled={saving || products.status !== 'success' || !(products.data ?? []).length}>{saving ? 'Creating…' : 'Create invoice'}</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
