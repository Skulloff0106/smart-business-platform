export default function Panel({ title, actions, className = '', children }) {
  return (
    <section className={`panel ${className}`.trim()}>
      <header className="panel-head">
        <h2>{title}</h2>
        {actions && <div className="panel-actions">{actions}</div>}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}
