export default function Panel({ title, actions, className = '', flush = false, children }) {
  return (
    <section className={`panel ${className}`.trim()}>
      <header className="panel-head">
        <h2>{title}</h2>
        {actions && <div className="panel-actions">{actions}</div>}
      </header>
      <div className={flush ? 'panel-body flush' : 'panel-body'}>{children}</div>
    </section>
  );
}
