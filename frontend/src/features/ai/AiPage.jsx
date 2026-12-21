import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getPredictions, getRecommendations } from '../../api/services.js';
import { money } from '../../lib/format.js';
import { config } from '../../config/env.js';

export default function AiPage() {
  const predictions = useAsync(getPredictions);
  const recommendations = useAsync(getRecommendations);
  const columns = [
    { key: 'month', label: 'Month' },
    { key: 'expected', label: 'Expected revenue', align: 'right', render: (r) => money(r.expected) },
    { key: 'range', label: 'Indicative range (±10%)', align: 'right', render: (r) => `${money(r.low)} – ${money(r.high)}` },
  ];

  return (
    <>
      <PageHeader
        title="AI insights"
        description="Forecasts and suggestions from the AI service."
      />
      {config.useMocks && (
        <p className="note">Demo values. Live forecasts need the AI service connected.</p>
      )}
      <div className="grid-2">
        <Panel title="Revenue forecast" className="span-2">
          <AsyncBoundary status={predictions.status} error={predictions.error} onRetry={predictions.reload}>
            <DataTable columns={columns} rows={predictions.data ?? []} rowKey="month" />
          </AsyncBoundary>
        </Panel>

        <Panel title="Recommendations">
          <AsyncBoundary status={recommendations.status} error={recommendations.error} onRetry={recommendations.reload}>
            <ul className="plain-list">
              {(recommendations.data ?? []).map((text) => <li key={text}>{text}</li>)}
            </ul>
          </AsyncBoundary>
        </Panel>

        <Panel title="Business assistant">
          <p className="muted">Natural-language business questions are not enabled yet. This feature will be connected after a grounded API contract is implemented.</p>
        </Panel>
      </div>
    </>
  );
}
