
import { useState } from 'react';

import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary, EmptyState } from '../../components/ui/States.jsx';

import { useAsync } from '../../lib/useAsync.js';

import {
  askAssistant,
  getAnomalies,
  getPredictions,
  getRecommendations,
} from '../../api/services.js';

import { money } from '../../lib/format.js';
import { config } from '../../config/env.js';

import AssistantResponse from './AssistantResponse.jsx';

export default function AiPage() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [assistantError, setAssistantError] = useState('');
  const [asking, setAsking] = useState(false);

  async function submitQuestion(event) {
    event.preventDefault();

    const cleanQuestion = question.trim();

    if (asking || cleanQuestion.length < 3) {
      return;
    }

    setAsking(true);
    setAnswer('');
    setAssistantError('');

    try {
      const result = await askAssistant(cleanQuestion);

      setAnswer(result);
    } catch (error) {
      setAssistantError(
        error.message || 'Unable to get an answer.'
      );
    } finally {
      setAsking(false);
    }
  }

  // AI data
  const predictions = useAsync(getPredictions);
  const recommendations = useAsync(getRecommendations);
  const anomalies = useAsync(getAnomalies);

  // Revenue forecast columns
  const forecastColumns = [
    {
      key: 'month',
      label: 'Date',
    },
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
      render: (row) =>
        `${money(row.low)} – ${money(row.high)}`,
    },
  ];

  // Sales anomaly columns
  const anomalyColumns = [
    {
      key: 'date',
      label: 'Date',
    },
    {
      key: 'type',
      label: 'Finding',
      render: (row) =>
        String(row.type ?? '').replaceAll('_', ' '),
    },
    {
      key: 'severity',
      label: 'Severity',
    },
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
          Demo values are enabled. Live AI analysis requires
          the backend and AI service.
        </p>
      )}

      <div className="grid-2 is-equal">

        {/* Revenue Forecast */}
        <Panel
          title="Revenue forecast"
          className="span-2"
        >
          <AsyncBoundary
            status={predictions.status}
            error={predictions.error}
            onRetry={predictions.reload}
          >
            <DataTable
              columns={forecastColumns}
              rows={predictions.data ?? []}
              rowKey="month"
              empty={
                <EmptyState
                  title="No forecast yet"
                  body="A forecast appears once there is enough recorded sales history."
                />
              }
            />
          </AsyncBoundary>
        </Panel>

        {/* Sales Anomalies */}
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
                <EmptyState
                  title={
                    anomalies.data?.method ===
                    'insufficient_positive_baseline'
                      ? 'Insufficient sales baseline'
                      : 'No sales anomalies detected'
                  }
                  body={
                    anomalies.data?.method ===
                    'insufficient_positive_baseline'
                      ? 'The available history does not contain a positive median revenue baseline for reliable comparison.'
                      : 'No unusual daily revenue values were identified in the available history.'
                  }
                />
              }
            />

            {anomalies.data?.note && (
              <p className="muted">
                {anomalies.data.note}
              </p>
            )}
          </AsyncBoundary>
        </Panel>

        {/* Inventory Recommendations */}
        <Panel title="Inventory recommendations">
          <AsyncBoundary
            status={recommendations.status}
            error={recommendations.error}
            onRetry={recommendations.reload}
          >
            {(recommendations.data ?? []).length === 0 ? (
              <EmptyState
                title="No suggestions right now"
                body="Recommendations appear once products and sales history are recorded."
              />
            ) : (
              <ul className="insight-list">
                {(recommendations.data ?? []).map(
                  (recommendation, index) => (
                    <li key={`${index}-${recommendation}`}>
                      <span>{recommendation}</span>
                    </li>
                  )
                )}
              </ul>
            )}
          </AsyncBoundary>
        </Panel>

        {/* Business Assistant */}
        <Panel
          title="Business assistant"
          className="span-2"
        >
          <form
            className="assistant-form"
            onSubmit={submitQuestion}
          >
            <div className="field">
              <label htmlFor="assistant-question">
                Ask about your business
              </label>

              <textarea
                id="assistant-question"
                value={question}
                onChange={(event) =>
                  setQuestion(event.target.value)
                }
                maxLength={1000}
                rows={4}
                required
                placeholder="Which products need restocking?"
                disabled={asking || config.useMocks}
                aria-describedby="assistant-question-hint"
              />

              <p id="assistant-question-hint" className="field-hint">
                Answers use the business data recorded in NEXORA.
              </p>
            </div>

            <div className="form-actions">
              <span className="field-hint" aria-live="off">
                {question.length} / 1000
              </span>

              <button
                type="submit"
                className="btn primary"
                disabled={
                  asking ||
                  config.useMocks ||
                  question.trim().length < 3
                }
              >
                {asking
                  ? 'Thinking…'
                  : 'Ask assistant'}
              </button>
            </div>
          </form>

          {asking && (
            <p className="assistant-status" role="status">
              Analyzing your business data. This can take up to a minute.
            </p>
          )}

          {assistantError && (
            <div
              className="state error assistant-error"
              role="alert"
            >
              <p>{assistantError}</p>
            </div>
          )}

          {answer && (
            <div className="answer" aria-live="polite">
              <AssistantResponse content={answer} />
            </div>
          )}

        </Panel>
      </div>
    </>
  );
}
