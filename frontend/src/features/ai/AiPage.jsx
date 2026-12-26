import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import {
  askAssistant,
  getAnomalies,
  getPredictions,
  getRecommendations,
} from '../../api/services.js';
import { money } from '../../lib/format.js';
import { config } from '../../config/env.js';

export default function AiPage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [assistantError, setAssistantError] = useState('');
  const [asking, setAsking] = useState(false);

  async function submitQuestion(event) {
    event.preventDefault();
    if (asking || question.trim().length < 3) return;
    setAsking(true);
    setAnswer('');
    setAssistantError('');
    try {
      setAnswer(await askAssistant(question));
    } catch (error) {
      setAssistantError(error.message || 'Unable to get an answer.');
    } finally {
      setAsking(false);
    }
  }

  const predictions = useAsync(getPredictions);
  const recommendations = useAsync(getRecommendations);
  const anomalies = useAsync(getAnomalies);

  const forecastColumns = [
    { key: 'month', label: 'Date' },
    {
      key: 'expected',
      label: 'Expected revenue',
      align: 'right',
      render: (row) => money(row.expected),
    },
    {
      key: 'range',
      label: 'Indicative range (±10%)',
      align: 'right',
      render: (row) => `${money(row.low)} – ${money(row.high)}`,
    },
  ];

  const anomalyColumns = [
    { key: 'date', label: 'Date' },
    {
      key: 'type',
      label: 'Finding',
      render: (row) => row.type.replaceAll('_', ' '),
    },
    { key: 'severity', label: 'Severity' },
    {
      key: 'revenue',
      label: 'Revenue',
      align: 'right',
      render: (row) => money(row.revenue),
    },
    {
      key: 'baseline_revenue',
      label: 'Baseline',
      align: 'right',
      render: (row) => money(row.baseline_revenue),
    },
  ];

  return (
    <>
      <PageHeader
        title="AI insights"
        description="Revenue forecasts, sales anomaly detection and inventory suggestions."
      />

      {config.useMocks && (
        <p className="note">
          Demo values are enabled. Live AI analysis requires the backend and AI service.
        </p>
      )}

      <div className="grid-2">
        <Panel title="Revenue forecast" className="span-2">
          <AsyncBoundary
            status={predictions.status}
            error={predictions.error}
            onRetry={predictions.reload}
          >
            <DataTable
              columns={forecastColumns}
              rows={predictions.data ?? []}
              rowKey="month"
            />
          </AsyncBoundary>
        </Panel>

        <Panel title="Sales anomalies">
          <AsyncBoundary
            status={anomalies.status}
            error={anomalies.error}
            onRetry={anomalies.reload}
          >
            <DataTable
              columns={anomalyColumns}
              rows={anomalies.data?.rows ?? []}
              rowKey="date"
              empty={
                <div className="state empty">
                  <h3>
                    {anomalies.data?.method === 'insufficient_positive_baseline'
                      ? 'Insufficient sales baseline'
                      : 'No sales anomalies detected'}
                  </h3>
                  <p>
                    {anomalies.data?.method === 'insufficient_positive_baseline'
                      ? 'The available history does not contain a positive median revenue baseline for reliable comparison.'
                      : 'No unusual daily revenue values were identified in the available history.'}
                  </p>
                </div>
              }
            />
            {anomalies.data?.note && (
              <p className="muted">{anomalies.data.note}</p>
            )}
          </AsyncBoundary>
        </Panel>

        <Panel title="Inventory recommendations">
          <AsyncBoundary
            status={recommendations.status}
            error={recommendations.error}
            onRetry={recommendations.reload}
          >
            <ul className="plain-list">
              {(recommendations.data ?? []).map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </AsyncBoundary>
        </Panel>

        <Panel title="Business assistant">
          <form onSubmit={submitQuestion}>
            <label htmlFor="assistant-question">Ask about your business</label>
            <textarea
              id="assistant-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={1000}
              rows={3}
              required
              placeholder="Which products need restocking?"
              disabled={asking || config.useMocks}
            />
            <button type="submit" disabled={asking || config.useMocks || question.trim().length < 3}>
              {asking ? 'Thinking…' : 'Ask assistant'}
            </button>
          </form>
          {assistantError && <p role="alert">{assistantError}</p>}
          {answer && <p style={{ whiteSpace: 'pre-wrap' }}>{answer}</p>}
        </Panel>
      </div>
    </>
  );
}
