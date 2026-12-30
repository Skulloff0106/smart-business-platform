import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import SalesChart from '../../components/charts/SalesChart.jsx';
import ExpenseChart from '../../components/charts/ExpenseChart.jsx';
import StockChart from '../../components/charts/StockChart.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getDashboard } from '../../api/services.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { money, percent } from '../../lib/format.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const state = useAsync(getDashboard);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`${user?.businessName || "Your business"} · Year to date`}
        actions={<button className="btn" onClick={state.reload}>Refresh</button>}
      />
      <AsyncBoundary status={state.status} error={state.error} onRetry={state.reload}>
        <DashboardBody data={state.data} />
      </AsyncBoundary>
    </>
  );
}

function DashboardBody({ data }) {
  const k = data.kpis;
  const kpis = [
    { label: 'Revenue', value: money(k.revenue) },
    { label: 'Expenses', value: money(k.expenses) },
    { label: 'Profit', value: money(k.profit), note: `${percent(k.margin)} margin`, tone: k.profit >= 0 ? 'pos' : 'neg' },
    {
      label: 'Inventory value',
      value: money(k.inventoryValue),
      note: `${k.lowStockCount} items at or below reorder level`,
      tone: k.lowStockCount ? 'warn' : '',
    },
  ];

  return (
    <>
      <div className="kpis" role="list">
        {kpis.map((item) => (
          <div className="kpi" role="listitem" key={item.label}>
            <span className="kpi-label">{item.label}</span>
            <span className="kpi-value">{item.value}</span>
            {item.note && <span className={`kpi-note ${item.tone ?? ''}`}>{item.note}</span>}
          </div>
        ))}
      </div>

      <div className="grid-2">
        <Panel title="Revenue and expenses by month" className="span-2">
          <SalesChart data={data.series} />
        </Panel>
        <Panel title="Expenses by category">
          <ExpenseChart data={data.expenseByCategory} />
        </Panel>
        <Panel title="Stock against reorder level">
          <StockChart data={data.stock} />
        </Panel>
      </div>
    </>
  );
}
