import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getExpenses, createExpense } from '../../api/services.js';
import { money, shortDate, todayIso } from '../../lib/format.js';
import { EXPENSE_CATEGORIES } from '../../mocks/data.js';

// Category list is shown as a fallback. It should come from the backend once the contract is agreed.
const blank = () => ({ category: EXPENSE_CATEGORIES[0] ?? 'Other', amount: '', date: todayIso(), note: '' });

export default function ExpensesPage() {
  const state = useAsync(getExpenses);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function onAdd(e) {
    e.preventDefault();
    if (!(Number(form.amount) > 0)) return setError('Enter an amount greater than zero.');
    setError(null);
    setSaving(true);
    try {
      await createExpense(form);
      setForm(blank());
      state.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    { key: 'date', label: 'Date', render: (r) => shortDate(r.date) },
    { key: 'category', label: 'Category' },
    { key: 'note', label: 'Note' },
    { key: 'amount', label: 'Amount', align: 'right', render: (r) => money(r.amount) },
  ];

  return (
    <>
      <PageHeader title="Expenses" description="Record business spending by category." />
      <div className="grid-2">
        <Panel title="Recent expenses" className="span-2">
          <AsyncBoundary status={state.status} error={state.error} onRetry={state.reload}>
            <DataTable columns={columns} rows={state.data ?? []} rowKey="id" />
          </AsyncBoundary>
        </Panel>

        <Panel title="Record expense">
          <form onSubmit={onAdd} className="stack">
            <label className="field"><span>Category</span>
              <select value={form.category} onChange={set('category')}>
                {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select></label>
            <label className="field"><span>Amount (₹)</span>
              <input type="number" min="0" step="0.01" required value={form.amount} onChange={set('amount')} /></label>
            <label className="field"><span>Date</span>
              <input type="date" required value={form.date} onChange={set('date')} /></label>
            <label className="field"><span>Note</span>
              <input value={form.note} onChange={set('note')} /></label>
            {error && <div className="alert" role="alert">{error}</div>}
            <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save expense'}</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
