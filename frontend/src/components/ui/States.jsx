export function Loading({ label = 'Loading…' }) {
  return <div className="state loading" role="status">{label}</div>;
}

export function EmptyState({ title, body, action }) {
  return (
    <div className="state empty">
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state error" role="alert">
      <p>{message}</p>
      {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
    </div>
  );
}

// Renders loading and error states; renders children only when data is ready.
export function AsyncBoundary({ status, error, onRetry, children }) {
  if (status === 'loading') return <Loading />;
  if (status === 'error') return <ErrorState message={error} onRetry={onRetry} />;
  return children;
}
