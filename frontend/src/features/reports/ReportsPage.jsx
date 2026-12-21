import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getReports, exportSalesCsv } from '../../api/services.js';
import { money, number } from '../../lib/format.js';
import { useAuth } from '../../auth/AuthContext.jsx';

const PERIODS = [
  { id: 'daily', label: 'Daily (last 7 days)' },
  { id: 'weekly', label: 'Weekly (last 4 weeks)' },
  { id: 'monthly', label: 'Monthly (2026)' },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState('monthly');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const handleExport = async () => {
    setExporting(true);
    setExportError('');
    try {
      await exportSalesCsv(user?.businessId);
    } catch (error) {
      setExportError(error.message || 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };
  const state = useAsync(() => getReports(period), [period]);

  const columns = [
    { key: 'period', label: 'Period' },
    { key: 'revenue', label: 'Revenue', align: 'right', render: (r) => money(r.revenue) },
    { key: 'expenses', label: 'Expenses', align: 'right', render: (r) => money(r.expenses) },
    { key: 'profit', label: 'Profit', align: 'right', render: (r) => money(r.profit) },
    { key: 'orders', label: 'Orders', align: 'right', render: (r) => number(r.orders) },
  ];

  return (
    <>
      <PageHeader
        title="Reports"
        description="Revenue, expenses and profit by period."
        actions={
          <>
            <label className="field inline">
              <span className="sr-only">Period</span>
              <select value={period} onChange={(e) => setPeriod(e.target.value)}>
                {PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <button className="btn" onClick={handleExport} disabled={exporting}>
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </>
        }
      />
      {exportError && <p role="alert">{exportError}</p>}
      <Panel title="Summary">
        <AsyncBoundary status={state.status} error={state.error} onRetry={state.reload}>
          <DataTable columns={columns} rows={state.data ?? []} rowKey="period" />
        </AsyncBoundary>
      </Panel>
    </>
  );
}
