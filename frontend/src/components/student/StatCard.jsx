export default function StatCard({
  icon,
  label,
  value,
  hint,
  tone = "violet",
}) {
  return (
    <article className="qa-stat-card">
      <div className={`qa-stat-icon ${tone}`} aria-hidden="true">
        {icon}
      </div>
      <div className="qa-stat-body">
        <span className="qa-stat-label">{label}</span>
        <strong className="qa-stat-value">{value}</strong>
        {hint && <span className="qa-stat-hint">{hint}</span>}
      </div>
    </article>
  );
}
