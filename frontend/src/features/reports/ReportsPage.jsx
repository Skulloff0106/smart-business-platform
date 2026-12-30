
import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import {
  getReports,
  getExpenseReport,
  getInventoryValuation,
  getProductPerformance,
  exportSalesCsv,
  exportExpensesCsv,
  exportInventoryValuationCsv,
  exportProductPerformanceCsv,
} from '../../api/services.js';
import { money, number } from '../../lib/format.js';

export default function ReportsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exporting, setExporting] = useState('');
  const [exportError, setExportError] = useState('');

  const state = useAsync(
    async () => {
      const filters = { startDate, endDate };

      const [
        financial,
        expenses,
        inventory,
        performance,
      ] = await Promise.all([
        getReports('all', filters),
        getExpenseReport(filters),
        getInventoryValuation(),
        getProductPerformance(filters),
      ]);

      return {
        financial: financial?.[0] ?? {},
        expenses,
        inventory,
        performance,
      };
    },
    [startDate, endDate]
  );

  const report = state.data ?? {};
  const summary = report.expenses?.summary ?? {};
  const inventorySummary = report.inventory?.summary ?? {};

  const expenseColumns = [
    { key: 'category', label: 'Category' },
    {
      key: 'total',
      label: 'Total amount',
      align: 'right',
      render: (row) => money(row.total),
    },
    {
      key: 'expense_count',
      label: 'Records',
      align: 'right',
      render: (row) => number(row.expense_count),
    },
  ];

  const monthlyColumns = [
    { key: 'month', label: 'Month' },
    {
      key: 'total',
      label: 'Expenses',
      align: 'right',
      render: (row) => money(row.total),
    },
    {
      key: 'expense_count',
      label: 'Records',
      align: 'right',
      render: (row) => number(row.expense_count),
    },
  ];

  const inventoryColumns = [
    { key: 'product_name', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    {
      key: 'quantity',
      label: 'Quantity',
      align: 'right',
      render: (row) => number(row.quantity),
    },
    {
      key: 'stock_value',
      label: 'Stock value',
      align: 'right',
      render: (row) => money(row.stock_value),
    },
    {
      key: 'is_low_stock',
      label: 'Stock status',
      render: (row) => row.is_low_stock ? 'Low stock' : 'Normal',
    },
  ];

  const performanceColumns = [
    { key: 'product_name', label: 'Product' },
    {
      key: 'units_sold',
      label: 'Units sold',
      align: 'right',
      render: (row) => number(row.units_sold),
    },
    {
      key: 'net_revenue',
      label: 'Net revenue',
      align: 'right',
      render: (row) => money(row.net_revenue),
    },
    {
      key: 'estimated_gross_profit',
      label: 'Estimated gross profit',
      align: 'right',
      render: (row) => money(row.estimated_gross_profit),
    },
  ];

  async function handleExport(name, action) {
    setExporting(name);
    setExportError('');

    try {
      await action();
    } catch (error) {
      setExportError(error.message || 'CSV export failed.');
    } finally {
      setExporting('');
    }
  }

  function resetDates() {
    setStartDate('');
    setEndDate('');
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Business financial and operational reports."
      />

      <Panel title="Report date range">
        <div className="grid-2">
          <label className="field">
            <span>Start date</span>
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>

          <label className="field">
            <span>End date</span>
            <input
              type="date"
              min={startDate || undefined}
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </label>
        </div>

        <button
          type="button"
          className="btn"
          onClick={resetDates}
        >
          Clear dates
        </button>
      </Panel>

      {exportError && (
        <div className="alert" role="alert">
          {exportError}
        </div>
      )}

      <AsyncBoundary
        status={state.status}
        error={state.error}
        onRetry={state.reload}
      >
        <div className="grid-2">
          <Panel title="Financial summary" className="span-2">
            <div className="grid-2">
              <div>
                <span>Revenue</span>
                <h3>{money(report.financial?.revenue ?? 0)}</h3>
              </div>

              <div>
                <span>Expenses</span>
                <h3>{money(report.financial?.expenses ?? 0)}</h3>
              </div>

              <div>
                <span>Estimated profit</span>
                <h3>{money(report.financial?.profit ?? 0)}</h3>
              </div>

              <div>
                <span>Orders</span>
                <h3>{number(report.financial?.orders ?? 0)}</h3>
              </div>
            </div>

            <button
              type="button"
              className="btn"
              disabled={Boolean(exporting)}
              onClick={() => handleExport(
                'sales',
                () => exportSalesCsv({ startDate, endDate })
              )}
            >
              {exporting === 'sales' ? 'Exporting...' : 'Export sales CSV'}
            </button>
          </Panel>

          <Panel title="Expense summary">
            <h3>{money(summary.total ?? 0)}</h3>
            <p>{number(summary.expense_count ?? 0)} expense records</p>

            <DataTable
              columns={expenseColumns}
              rows={report.expenses?.by_category ?? []}
              rowKey="category"
            />

            <button
              type="button"
              className="btn"
              disabled={Boolean(exporting)}
              onClick={() => handleExport(
                'expenses',
                () => exportExpensesCsv({ startDate, endDate })
              )}
            >
              {exporting === 'expenses' ? 'Exporting...' : 'Export expenses CSV'}
            </button>
          </Panel>

          <Panel title="Monthly expense summary">
            <DataTable
              columns={monthlyColumns}
              rows={report.expenses?.monthly_summary ?? []}
              rowKey="month"
            />
          </Panel>

          <Panel title="Inventory valuation" className="span-2">
            <div className="grid-2">
              <div>
                <span>Stock value</span>
                <h3>{money(inventorySummary.total_inventory_value ?? 0)}</h3>
              </div>

              <div>
                <span>Retail value</span>
                <h3>{money(inventorySummary.total_retail_value ?? 0)}</h3>
              </div>

              <div>
                <span>Products</span>
                <h3>{number(inventorySummary.product_count ?? 0)}</h3>
              </div>

              <div>
                <span>Low-stock products</span>
                <h3>{number(inventorySummary.low_stock_count ?? 0)}</h3>
              </div>
            </div>

            <DataTable
              columns={inventoryColumns}
              rows={report.inventory?.products ?? []}
              rowKey="product_id"
            />

            <button
              type="button"
              className="btn"
              disabled={Boolean(exporting)}
              onClick={() => handleExport(
                'inventory',
                exportInventoryValuationCsv
              )}
            >
              {exporting === 'inventory'
                ? 'Exporting...'
                : 'Export inventory CSV'}
            </button>
          </Panel>

          <Panel title="Product performance" className="span-2">
            <DataTable
              columns={performanceColumns}
              rows={report.performance?.products ?? []}
              rowKey="product_id"
            />

            <button
              type="button"
              className="btn"
              disabled={Boolean(exporting)}
              onClick={() => handleExport(
                'performance',
                () => exportProductPerformanceCsv({ startDate, endDate })
              )}
            >
              {exporting === 'performance'
                ? 'Exporting...'
                : 'Export product performance CSV'}
            </button>
          </Panel>
        </div>
      </AsyncBoundary>
    </>
  );
}
