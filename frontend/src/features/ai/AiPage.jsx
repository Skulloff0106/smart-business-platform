import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getPredictions, getRecommendations, askAssistant } from '../../api/services.js';
import { money } from '../../lib/format.js';
import { config } from '../../config/env.js';

export default function AiPage() {
  const predictions = useAsync(getPredictions);
  const recommendations = useAsync(getRecommendations);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState(null);

  async function onAsk(e) {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    setAskError(null);
    try {
      setAnswer({ question, text: await askAssistant(question.trim()) });
    } catch (err) {
      setAskError(err.message);
    } finally {
      setAsking(false);
    }
  }

  const columns = [
    { key: 'month', label: 'Month' },
    { key: 'expected', label: 'Expected revenue', align: 'right', render: (r) => money(r.expected) },
    { key: 'range', label: 'Likely range (80%)', align: 'right', render: (r) => `${money(r.low)} – ${money(r.high)}` },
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

        <Panel title="Ask about your business">
          <form onSubmit={onAsk} className="stack">
            <label className="field"><span>Your question</span>
              <input value={question} onChange={(e) => setQuestion(e.target.value)}
                placeholder="For example: What is my profit this year?" /></label>
            <button className="btn primary" disabled={asking || !question.trim()}>
              {asking ? 'Thinking…' : 'Ask'}
            </button>
          </form>
          {askError && <div className="alert" role="alert">{askError}</div>}
          {answer && (
            <div className="answer">
              <p className="muted">{answer.question}</p>
              <p>{answer.text}</p>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
