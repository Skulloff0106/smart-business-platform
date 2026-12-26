
import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getExpenses, createExpense } from '../../api/services.js';
import { money, shortDate, todayIso } from '../../lib/format.js';
import { EXPENSE_CATEGORIES } from '../../mocks/data.js';

const blank = () => ({
  category: EXPENSE_CATEGORIES[0] ?? 'Other',
  amount: '',
  date: todayIso(),
  note: '',
  paymentMethod: 'CASH',
  reference: '',
});

export default function ExpensesPage() {
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const state = useAsync(
    () => getExpenses({
      search,
      category,
      startDate,
      endDate,
      page,
      perPage: 10,
    }),
    [search, category, startDate, endDate, page]
  );

  const set = (key) => (event) => {
    setForm((current) => ({
      ...current,
      [key]: event.target.value,
    }));
  };

  async function onAdd(event) {
    event.preventDefault();

    if (!(Number(form.amount) > 0)) {
      setError('Enter an amount greater than zero.');
      return;
    }

    if (!form.category || !form.date) {
      setError('Category and date are required.');
      return;
    }

    setError('');
    setSaving(true);

    try {
      await createExpense(form);
      setForm(blank());
      setPage(1);
      state.reload();
    } catch (err) {
      setError(err.message || 'Unable to save expense.');
    } finally {
      setSaving(false);
    }
  }

  function resetFilters() {
    setSearch('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  }

  const expenses = state.data?.expenses ?? [];
  const total = state.data?.total ?? 0;
  const totalPages = Math.max(1, state.data?.totalPages ?? 1);

  const columns = [
    {
      key: 'date',
      label: 'Date',
      render: (row) => shortDate(row.date),
    },
    {
      key: 'category',
      label: 'Category',
    },
    {
      key: 'note',
      label: 'Description',
    },
    {
      key: 'paymentMethod',
      label: 'Payment',
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'right',
      render: (row) => money(row.amount),
    },
  ];

  return (
    <>
      <PageHeader
        title="Expenses"
        description="Record, search and review business expenses."
      />

      <div className="grid-2">
        <Panel title="Expense records" className="span-2">
          <div className="stack">
            <div className="grid-2">
              <label className="field">
                <span>Search description</span>
                <input
                  type="search"
                  placeholder="Search expenses..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </label>

              <label className="field">
                <span>Category</span>
                <select
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All categories</option>
                  {EXPENSE_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Start date</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    setPage(1);
                  }}
                />
              </label>

              <label className="field">
                <span>End date</span>
                <input
                  type="date"
                  min={startDate || undefined}
                  value={endDate}
                  onChange={(event) => {
                    setEndDate(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
            </div>

            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={resetFilters}
              >
                Clear filters
              </button>

              <span>
                {total} expense record{total === 1 ? '' : 's'}
              </span>
            </div>

            <AsyncBoundary
              status={state.status}
              error={state.error}
              onRetry={state.reload}
            >
              <DataTable
                columns={columns}
                rows={expenses}
                rowKey="id"
              />

              <div className="row">
                <button
                  type="button"
                  className="btn"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </button>

                <span>
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  className="btn"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </div>
            </AsyncBoundary>
          </div>
        </Panel>

        <Panel title="Record expense">
          <form onSubmit={onAdd} className="stack">
            <label className="field">
              <span>Category</span>
              <select
                required
                value={form.category}
                onChange={set('category')}
              >
                {EXPENSE_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Amount (₹)</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={set('amount')}
              />
            </label>

            <label className="field">
              <span>Date</span>
              <input
                type="date"
                required
                value={form.date}
                onChange={set('date')}
              />
            </label>

            <label className="field">
              <span>Description</span>
              <input
                value={form.note}
                onChange={set('note')}
                placeholder="Enter expense details"
              />
            </label>

            <label className="field">
              <span>Payment method</span>
              <select
                value={form.paymentMethod}
                onChange={set('paymentMethod')}
              >
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank transfer</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label className="field">
              <span>Reference (optional)</span>
              <input
                value={form.reference}
                onChange={set('reference')}
                placeholder="Receipt or transaction reference"
              />
            </label>

            {error && (
              <div className="alert" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save expense'}
            </button>
          </form>
        </Panel>
      </div>
    </>
  );
}

