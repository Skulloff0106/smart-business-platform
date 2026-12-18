import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getPredictions, getRecommendations } from '../../api/services.js';
import { money, shortDate } from '../../lib/format.js';
import { config } from '../../config/env.js';

export default function AiPage() {
  const predictions = useAsync(getPredictions);
  const recommendations = useAsync(getRecommendations);

  const columns = [
    { key: 'date', label: 'Forecast date', render: (r) => shortDate(r.date) },
    { key: 'expected', label: 'Predicted revenue', align: 'right', render: (r) => money(r.expected) },
  ];

  return (
    <>
      <PageHeader
        title="AI insights"
        description="Seven-day revenue forecast from the NEXORA AI service."
      />

      {config.useMocks && (
        <p className="note">Demo values. Live forecasts require the backend and AI service to be running.</p>
      )}

      {!config.useMocks && (
        <p className="note">The current forecast is a statistical linear-trend baseline, not a trained machine-learning model.</p>
      )}

      <div className="grid-2">
        <Panel title="Seven-day revenue forecast" className="span-2">
          <AsyncBoundary status={predictions.status} error={predictions.error} onRetry={predictions.reload}>
            <DataTable columns={columns} rows={predictions.data ?? []} rowKey="date" />
          </AsyncBoundary>
        </Panel>

        <Panel title="Recommendations">
          <AsyncBoundary status={recommendations.status} error={recommendations.error} onRetry={recommendations.reload}>
            {recommendations.data?.length ? (
              <ul className="plain-list">
                {recommendations.data.map((text) => <li key={text}>{text}</li>)}
              </ul>
            ) : (
              <p className="muted">Business recommendations are not available from the current backend API.</p>
            )}
          </AsyncBoundary>
        </Panel>

        <Panel title="Business assistant">
          <p className="muted">The business assistant endpoint has not yet been implemented in the PHP or Python service. This feature is not connected to live data.</p>
        </Panel>
      </div>
    </>
  );
}
